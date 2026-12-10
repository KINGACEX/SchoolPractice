# ACE File Portal

A mobile-first, single-user utility for staging personal attachments in the owner's Google Drive, then downloading them to a phone or computer to attach to ChatGPT when uploads are available. This project lives in its own directory and branch; it must not modify the existing Juaben QUIZFORGE application.

## Current status

- Branch: `ace-file-portal`
- Frontend: React + TypeScript + Vite; now uses Google Drive API directly from the browser.
- Storage: owner's Google Drive, in an app-created `ACE File Portal` folder.
- Authentication: Google Identity Services OAuth token flow with `drive.file` scope.
- Hosting: GitHub Pages deployment workflow added, but deployment is gated until the OAuth client ID is configured.
- No Google OAuth client, Google Cloud project, or Drive API configuration has been created yet.
- CI validates the frontend build and typecheck; this is not a live deployment.
- No payment method added; no paid resources authorized.

## Product scope

This is a personal utility, not a commercial service or public SaaS.

- One owner only; no public registration or multi-user support.
- No subscriptions, payment processing, advertising, or public file discovery.
- Files are stored in the owner's own Google Drive and consume that Drive quota.
- Upload, list, search, download, and delete files created by this app in its dedicated folder.
- Files remain private; the app does not create public share links.
- Download selected files to the device so the owner can attach them to ChatGPT when uploads are available.

**ChatGPT limitation:** this portal cannot reset, extend, or bypass ChatGPT usage or upload limits. A private Drive link does not automatically grant ChatGPT access. The portal is a staging and retrieval tool, not an alternate ChatGPT upload channel.

## Architecture

- Frontend: React + TypeScript + Vite.
- Hosting: GitHub Pages via a manually triggered GitHub Actions workflow.
- Auth/API: browser-based Google Identity Services OAuth with the narrow `drive.file` scope.
- File bytes: owner's Google Drive, in the app-created folder.
- Metadata: Google Drive file metadata; no custom database.
- Token handling: access tokens held in React memory only; never persisted to localStorage/sessionStorage, URLs, logs, or source control.
- Backend: none.

The legacy Cloudflare Worker, D1, R2 and Access source remains in the repository for historical reference only. Do not deploy or provision it. The existing Cloudflare D1 database remains unused and must not be deleted automatically.

## Google OAuth configuration — required before deployment

1. An account owner/parent or guardian should review the Google Cloud and OAuth setup requirements before creating or configuring a developer project. Do not bypass age, identity, consent, or adult-review requirements.
2. Create or select a Google Cloud project specifically for ACE File Portal; do not reuse another project's credentials without explicit approval.
3. Enable the Google Drive API.
4. Configure the OAuth consent screen for the intended personal-use/testing arrangement and add only the owner's account as a test user if the project is in testing mode.
5. Create an OAuth Client ID of type **Web application**.
6. Add the exact GitHub Pages origin to Authorized JavaScript origins once the repository's Pages URL is known. For this repository it is expected to be `https://kingacex.github.io`; verify the actual owner Pages hostname before saving.
7. Add the same origin as an authorized origin only; this app uses the browser token flow and does not use a client secret or server redirect URI.
8. In GitHub repository Settings → Secrets and variables → Actions → Variables, add `VITE_GOOGLE_CLIENT_ID` with the OAuth client ID. A client ID is public configuration, not a client secret. Never add a client secret to this frontend.
9. Do not link a billing account, add a payment method, or opt into paid/scaled quotas. If the Google setup requires any of those or broad Drive access, stop.

Use the narrow `drive.file` scope only. The app must not request full Drive access. The owner should review the consent screen wording and understand that this permission lets the app create and manage files selected/created through it.

## Build and test

From `ace-file-portal/`:

```sh
npm install
npm run typecheck
npm run build
npm run dev
```

GitHub Actions CI runs the typecheck and production build on changes to the portal source.

## Deploy

After the OAuth client is configured and the exact Pages origin is authorized:

1. Open the repository's Actions tab.
2. Select **Deploy ACE File Portal to GitHub Pages**.
3. Run workflow on branch `ace-file-portal`.
4. The workflow refuses to deploy if `VITE_GOOGLE_CLIENT_ID` is missing.
5. Verify the Pages site loads over HTTPS and Google OAuth works for the authorized account.

The static website is public because this repository is public. It contains app code only. User files remain in the owner's private Google Drive and are never published as Pages artifacts.

## Privacy and safety requirements

- Use only `drive.file`; do not request full Drive access.
- Never make the Drive folder or its files public.
- Never create public share links.
- Never store access/refresh tokens in localStorage or sessionStorage.
- Never commit user files, OAuth credentials, client secrets, or service-account JSON.
- Do not add billing, a payment method, or a paid quota tier.
- Do not bypass age, identity, consent, or adult-review requirements.
- If a required API or OAuth flow cannot be used safely without billing or broad Drive permissions, stop and report the blocker.

## Development rules

- Keep all portal source under `ace-file-portal/`.
- Preserve existing QUIZFORGE work and all unrelated repository content.
- Keep deployment manual and separate from CI.
- Mark features complete only after tests verify them.

## Documentation

- [Personal no-card architecture decision](../docs/ACE_FILE_PORTAL_NO_CARD_DECISION.md)
- [Security review and migration notes](SECURITY_REVIEW.md)
- [Legacy Worker API draft — do not deploy](worker/README.md)
