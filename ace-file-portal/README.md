# ACE File Portal

A mobile-first, single-user utility for staging personal attachments in the user's own Google Drive, then retrieving them to attach to ChatGPT when uploads are available. This project lives in its own directory and branch; it must not modify the existing Juaben QUIZFORGE application.

## Current status

- Branch: `ace-file-portal`
- Existing UI: dashboard built against the former Cloudflare Worker API.
- Existing API source: Cloudflare Worker + D1 + R2 + Cloudflare Access draft; **legacy design only, not deployed**.
- New target: browser-only Google Drive integration with GitHub Pages static hosting; implementation not started.
- Hosting: no live deployment.
- Storage: no Drive integration configured.
- CI: previous frontend typecheck/build and Worker typecheck/unit tests passed; this validates source only.
- Billing: no payment method added; no paid resources authorized.

## Authoritative product scope

This is a personal utility, not a commercial service or public SaaS.

- One owner only; no public registration or multi-user support.
- No subscriptions, payment processing, advertising, or public file discovery.
- Store the user's files in a dedicated folder in their own Google Drive; Drive quota is consumed.
- Upload, list, search, download, and delete files created by the app.
- Keep files private. No public share links in the MVP.
- Provide a download-to-device path so the user can attach the file to ChatGPT when uploads are available.

**ChatGPT limitation:** this portal cannot reset, extend, or bypass ChatGPT usage or upload limits. A private Drive link does not automatically grant ChatGPT access. The portal is a staging and retrieval tool, not an alternate ChatGPT upload channel.

## Target architecture

- Frontend: React + TypeScript + Vite.
- Hosting: GitHub Pages via GitHub Actions. The existing repository is public, so the static site will also be public. Only static application code may be published; never publish user files, credentials, tokens, or private metadata.
- Auth/API: browser-based Google OAuth with the narrowest practical scope (prefer `drive.file`) and Google Picker where needed.
- File bytes: the user's own Google Drive, in a dedicated app folder.
- Metadata: Drive file metadata/app properties where practical; avoid adding a database unless required.
- Token handling: access tokens in memory only; never persist tokens in browser storage, URLs, logs, or source control.
- Backend: none for the MVP.

The Cloudflare Worker, D1, R2 and Access implementation currently in the repository is retained as legacy source for reference. Do not deploy or provision it as part of the new design. The D1 database already created in the Cloudflare account remains unused and must not be deleted automatically.

## MVP features

1. Authorize the owner's Google Drive.
2. Upload a file into the ACE File Portal folder.
3. List and search portal-managed files.
4. Download a selected file to the device.
5. Delete a selected portal-managed file after confirmation.
6. Show filename, file type, size, upload date, and Drive-storage notice.
7. Sign out and provide a clear way to revoke the app's Google access.
8. Work well on Android screens and handle upload progress, interruptions, and quota errors.

Do not implement public share links or additional users in the MVP.

## Privacy and safety requirements

- Use the narrowest Drive scope and explain the permission in plain language.
- Only manage files created by the app or explicitly selected by the owner.
- Never make the entire Drive public.
- Never create public links automatically.
- Never store access/refresh tokens in localStorage or sessionStorage.
- Never commit user files, OAuth credentials, client secrets, or service-account JSON.
- Do not add billing, a payment method, or a paid quota tier.
- Do not bypass age, identity, consent, or adult-review requirements. Any account ownership or consent decision requiring an adult must be reviewed by a parent/guardian.
- If a required API or OAuth flow cannot be used safely without billing or broad Drive permissions, stop and report the blocker.

## Development rules

- Keep all portal source under `ace-file-portal/`.
- Preserve existing QUIZFORGE work and all unrelated repository content.
- Inspect current source before changing implementation.
- Keep deployment separate from CI; no automatic production deployment until the static app and OAuth flow are tested.
- Mark features complete only after tests verify them.

## Documentation

- [Personal no-card architecture decision](../docs/ACE_FILE_PORTAL_NO_CARD_DECISION.md)
- [Legacy Worker API draft](worker/README.md)
- [Security review and migration notes](SECURITY_REVIEW.md)
