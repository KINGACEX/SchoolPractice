# ACE File Portal — security review and migration notes

**Status:** Existing Cloudflare Worker security review is historical source review only. The personal-use Google Drive frontend is implemented and passes GitHub Actions typecheck/build, but real OAuth and Drive integration tests have not yet been performed.

## Product security boundary

ACE File Portal is intended for one owner and the owner's own attachments. It is not a public file-sharing service. The portal must not expose the user's Drive contents or credentials to other visitors.

The app's static website may be publicly reachable, but all file operations must require explicit Google authorization in the owner's browser. A public website must never imply that its files or Drive library are public.

## Legacy Cloudflare Worker controls (not deployed)

The repository retains an earlier Cloudflare Worker design. Its source included:
- Cloudflare Access JWT verification.
- Owner-scoped D1 queries.
- Private R2 object access through the Worker.
- Bounded upload reading and file signature checks.
- Hashed, expiring share tokens and revocation.
- Same-origin checks for state-changing requests.

These controls were only reviewed at source level. No live Cloudflare Access, D1, R2, or Worker integration tests were performed. The old public share-link feature is out of scope for the personal-use MVP. Do not deploy this legacy Worker or enable R2/Access as part of the new architecture.

## Target Google Drive architecture — required controls

1. Use the narrowest practical OAuth scope, preferably `drive.file`; do not request full Drive access.
2. Manage only files created by the app or explicitly selected by the owner through a supported picker flow.
3. Keep access tokens in memory only. Do not put access tokens, refresh tokens, or authorization codes in localStorage, sessionStorage, URLs, logs, analytics, or Git.
4. Do not ship a Google OAuth client secret in browser code. A browser app is a public OAuth client; use the provider-supported browser authorization flow and PKCE where supported.
5. Verify OAuth state/nonce as required by the chosen flow; reject mismatched redirect origins and unexpected callback state.
6. Use HTTPS for deployed origin and exact authorized origins/redirect URIs.
7. Treat filenames, MIME types, file metadata, and Drive API responses as untrusted data. Render filenames as text, not HTML.
8. Keep uploads bounded and show clear errors for size limits, quota errors, revoked access, expired tokens, and interrupted transfers.
9. Do not make files public or create anyone-with-link permissions automatically.
10. Do not log file bytes, private download URLs, tokens, or authorization codes.
11. Make deletion explicit and confirm the selected file before deleting it from Drive.
12. Provide sign-out and a documented way to revoke the app's Google authorization.

## ChatGPT integration limitation

A private Google Drive URL does not automatically grant ChatGPT access. The portal cannot increase or bypass ChatGPT Free-plan upload or usage limits. Its safe baseline behavior is to download a selected file to the user's device so it can be attached through ChatGPT when available. Do not make files public just to work around an upload limit.

## Account and billing safeguards

- Do not add a payment method or link a billing account.
- Do not opt into paid/scaled API tiers.
- Review Google OAuth consent-screen and test-user requirements before configuration.
- Do not bypass age, identity, consent, or adult-review requirements. Any account ownership or consent decision requiring an adult must be reviewed by a parent/guardian.
- If safe use requires a paid service, broad Drive scope, or an age/consent workaround, stop and report the blocker.

## Legacy deployment state

As verified on 2026-12-10:
- Cloudflare account remains on Free plan.
- D1 database `ace-file-portal-db` exists but has zero tables and no migrations.
- No Worker deployed.
- R2 not enabled.
- Cloudflare Access / Zero Trust not enabled.
- No payment method added.

Leave the existing D1 database untouched. Do not enable R2 or Access for the new design.

## Test plan before personal use

- OAuth: authorization success, cancelled consent, invalid state, expired token, revoked authorization, sign-out.
- Scope: verify the app cannot list unrelated Drive files outside its granted scope.
- Upload: small supported file, empty file, oversized file, unsupported type, interrupted upload, quota error.
- File lifecycle: list, search, download, delete, and verify deleted files are no longer available to the app.
- Privacy: confirm no public permissions are added; inspect browser storage, network requests, console output, and logs for tokens or private URLs.
- Android: verify file picker, progress feedback, network interruption, download destination, refresh, and reauthorization.
- Deployment: confirm no payment details or paid services are required; verify the public static page contains no secrets or user data.

## Release gate

Do not call the portal ready until the Google OAuth flow, Drive operations, Android behavior, privacy checks, and hosting configuration pass. No public share-link feature is included in this release.
