# ACE File Portal — Personal No-Card Architecture Decision

**Status:** Personal-use architecture selected; implementation and deployment still pending  
**Date:** 2026-12-10  
**Scope:** Isolated `ace-file-portal` branch only

## Purpose (authoritative)

ACE File Portal is a private, single-user utility for temporarily staging and organizing the user's own attachments so they can retrieve and attach them to ChatGPT when the ChatGPT Free-plan upload allowance or another usage limit prevents an immediate upload.

It is **not** a commercial service, public SaaS, multi-user product, or public file-sharing platform. Do not add registration for other users, subscriptions, payment processing, advertising, public file discovery, or public bearer links.

The portal does not bypass ChatGPT plan limits. Storing a file externally does not make ChatGPT automatically able to read it. A private Drive URL is not sufficient unless an explicitly supported Drive connection grants access. The normal fallback is to retrieve the file and attach it in ChatGPT when uploads are available again. Any link-sharing workflow must be opt-in, limited to non-sensitive files, and clearly explain who can access the link and how to revoke it.

## Architecture decision

Prefer the smallest architecture that meets the personal-use requirement:

- **Frontend:** existing React + TypeScript + Vite single-page application.
- **Static hosting:** Cloudflare Pages Free, provided project creation and deployment are available without adding payment details. Pages is a static hosting option; do not enable Workers paid features, R2, Access, or other card-gated services for this project.
- **Source and CI:** GitHub branch `ace-file-portal`; GitHub Actions may build and validate the app. GitHub remains the source-code host, not the attachment store.
- **Identity and Drive access:** Google OAuth using the narrowest practical scope, preferably `drive.file`, with the Google Picker where needed. The app should only manage files it creates or files the user explicitly selects for it.
- **File storage:** the user's own Google Drive, in a dedicated app folder. The user's Drive quota is used.
- **Metadata:** use Drive file metadata and app properties for portal-managed files where practical. Do not introduce Firestore or a custom API unless a concrete requirement cannot be met client-side.
- **Runtime:** browser-only Google Drive API calls. Keep access tokens in memory only; do not put access or refresh tokens in localStorage, sessionStorage, source control, URLs, or logs. Re-authenticate when a token expires.
- **Backend:** none for the first version. No Cloudflare Worker, D1, R2, Cloudflare Access, Firebase Functions, or Cloud Run is required for the personal-use MVP.

## Why not GitHub Pages as the default host

GitHub Pages on GitHub Free requires a public repository, and published Pages sites are publicly accessible. This would make the app source and site public. The app must never contain secrets or user files, but Cloudflare Pages is the preferred static host if its Free-plan setup works without card checkout. GitHub can still host the source and CI. If Cloudflare Pages turns out to require payment details, stop and reassess rather than adding a card or changing repository visibility.

Official GitHub documentation:
- https://docs.github.com/en/pages/getting-started-with-github-pages/creating-a-github-pages-site
- https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages

Cloudflare Pages documentation:
- https://developers.cloudflare.com/pages/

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
2. Confirm the existing frontend can be built and tested independently.
3. Verify Cloudflare Pages project creation is available on the existing Free account without payment-card checkout. If not, stop and report the exact blocker.
4. Confirm Google Drive API and OAuth can be configured without billing or broad Drive permissions.
5. Implement the browser-only Drive adapter and personal-use UI.
6. Add tests for authorization state, upload/list/download/delete, expired/revoked access, quota errors, and interrupted transfers.
7. Deploy only after the build and security checks pass. Do not make the app public in a way that exposes files or credentials.

## Explicitly not done

- No Firebase project or Firebase service created for ACE File Portal.
- No Google Cloud project, Drive API configuration, OAuth client, or consent screen created.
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
- Cloudflare Pages: https://developers.cloudflare.com/pages/
- GitHub Pages availability and visibility: https://docs.github.com/en/pages/getting-started-with-github-pages/creating-a-github-pages-site
