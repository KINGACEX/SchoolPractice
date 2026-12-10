# ACE File Portal — Personal No-Card Architecture Decision

**Status:** Personal-use frontend implemented; CI build/typecheck passed on 2026-12-10; OAuth configuration and deployment pending  
**Date:** 2026-12-10  
**Scope:** Isolated `ace-file-portal` branch only

## Purpose (authoritative)

ACE File Portal is a private, single-user utility for temporarily staging and organizing the user's own attachments so they can retrieve and attach them to ChatGPT when the ChatGPT Free-plan upload allowance or another usage limit prevents an immediate upload.

It is **not** a commercial service, public SaaS, multi-user product, or public file-sharing platform. Do not add registration for other users, subscriptions, payment processing, advertising, public file discovery, or public bearer links.

The portal does not bypass ChatGPT plan limits. Storing a file externally does not make ChatGPT automatically able to read it. A private Drive URL is not sufficient unless an explicitly supported Drive connection grants access. The normal fallback is to retrieve the file and attach it in ChatGPT when uploads are available again. Any link-sharing workflow must be opt-in, limited to non-sensitive files, and clearly explain who can access the link and how to revoke it.

## Architecture decision

Prefer the smallest architecture that meets the personal-use requirement:

- **Frontend:** existing React + TypeScript + Vite single-page application.
- **Static hosting:** GitHub Pages using GitHub Actions, subject to confirming Pages can be enabled on the existing public repository. GitHub Free supports Pages for public repositories. The site itself is publicly reachable, so only application code may be published; never publish user files, secrets, tokens, or private metadata.
- **Source and CI:** GitHub branch `ace-file-portal`; GitHub Actions builds and publishes only the compiled static app from `ace-file-portal/dist`.
- **Identity and Drive access:** Google OAuth using the narrowest practical scope, preferably `drive.file`, with the Google Picker where needed. The app should only manage files it creates or files the user explicitly selects for it.
- **File storage:** the user's own Google Drive, in a dedicated app folder. The user's Drive quota is used.
- **Metadata:** use Drive file metadata and app properties for portal-managed files where practical. Do not introduce Firestore or a custom API unless a concrete requirement cannot be met client-side.
- **Runtime:** browser-only Google Drive API calls. Keep access tokens in memory only; do not put access or refresh tokens in localStorage, sessionStorage, source control, URLs, or logs. Re-authenticate when a token expires.
- **Backend:** none for the first version. No Cloudflare Worker, D1, R2, Cloudflare Access, Firebase Functions, or Cloud Run is required for the personal-use MVP.

### Hosting privacy boundary

GitHub Pages publishes a public website. This is acceptable only because the current repository is already public and the planned site contains static app code, not user data. Google authorization must remain required before any Drive operation. The app must never contain a client secret, access token, user file, or private Drive link. If the owner does not want the app/site public, do not use GitHub Pages; reassess Cloudflare Pages or another static host without changing repository visibility.

Official references:
- https://docs.github.com/en/pages/getting-started-with-github-pages/creating-a-github-pages-site
- https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site

## Personal-use MVP features

1. Google sign-in / authorization for the owner's Drive.
2. Upload a file into a dedicated ACE File Portal folder.
3. List portal-managed files with filename, type, size, and upload date.
4. Search/filter the user's portal-managed files.
5. Download a selected file back to the device so it can be attached to ChatGPT.
6. Delete a selected portal-managed file after confirmation.
7. Show clear storage and permission information, including that files consume the user's Drive quota.
8. Provide sign-out and a way to revoke the app's Google access.

Do not build public sharing in the MVP. A future one-file sharing action, if genuinely needed, must default to private, require explicit confirmation, clearly describe the exposure, and provide a revocation path. Never create public links automatically.

## Important ChatGPT limitation

The portal cannot raise, reset, or circumvent ChatGPT Free-plan upload limits or message limits. It is a staging/retrieval tool. ChatGPT can read a Drive file only when the user provides it through a supported connection or another supported access path. Do not claim that copying a private Drive URL is enough. Do not make a file public just to work around a ChatGPT limit.

## Google API and account safeguards

- Confirm Google Drive API usage tier, OAuth consent-screen behavior, and test-user requirements before implementation.
- Use the narrowest Drive scope and explain the permission in plain language.
- Do not bypass age, identity, consent, or adult-review requirements. Any account ownership or consent decision that requires an adult must be reviewed by a parent/guardian.
- Do not add a Google Cloud billing account or payment method. Do not opt into a paid or scaled quota tier.
- If a required Google API or OAuth flow cannot be used safely without billing, broad Drive access, or an age/consent workaround, stop and report the blocker.
- Handle upload failures, revoked access, expired tokens, quota responses, and interrupted transfers without losing the user's original local file.
- Never log file contents, OAuth tokens, or private download URLs.

## Existing infrastructure — preserve, do not expand

Verified Cloudflare state as of 2026-12-10:
- Cloudflare account remains on its Free plan.
- D1 database `ace-file-portal-db` exists in WEUR but has zero tables and no migrations.
- No Worker is deployed.
- R2 is not enabled; dashboard activation previously required card checkout.
- Cloudflare Access / Zero Trust is not enabled; activation previously required card checkout.

The existing D1 database is currently unused. Leave it in place; do not delete it automatically. Do not activate R2 or Access, add payment details, upgrade plans, or create billable resources.

## Implementation sequence

1. Inspect the actual branch source tree and current app before changing code. Preserve existing unrelated QuizForge work.
2. Refactor the existing UI away from Cloudflare Worker endpoints and public share-link controls.
3. Implement and test the browser-only Google Drive adapter using a narrow OAuth scope.
4. Add a GitHub Pages workflow that builds and publishes only the static frontend. Keep it separate from the CI workflow.
5. Confirm Google Drive API and OAuth can be configured without billing or broad Drive permissions.
6. Test upload, list, download, delete, expired/revoked access, quota errors, and interrupted transfers.
7. Deploy only after the build and security checks pass. The public site must not expose files or credentials.

## Explicitly not done

- No Firebase project or Firebase service created for ACE File Portal.
- No Google Cloud project, Drive API configuration, OAuth client, or consent screen created.
- Browser frontend now implements the Google Identity Services token flow, private Drive folder creation, upload/list/search/download/delete, and disconnect. It has not yet been tested against a real Google account.
- No GitHub Pages site enabled or deployed.
- No Cloudflare Pages project created or deployed.
- No Worker deployed and no D1 migrations applied.
- No R2 or Cloudflare Access enabled.
- No payment method added and no paid plan selected.
- No public share links created.
- No ChatGPT limit bypass implemented or claimed.

## Official references

- Google Drive API scopes: https://developers.google.com/workspace/drive/api/guides/api-specific-auth
- Google Drive API usage tiers: https://developers.google.com/workspace/guides/quota-usage-tiers
- Google Drive API quotas: https://developers.google.com/workspace/drive/api/guides/quotas
- GitHub Pages availability and visibility: https://docs.github.com/en/pages/getting-started-with-github-pages/creating-a-github-pages-site
