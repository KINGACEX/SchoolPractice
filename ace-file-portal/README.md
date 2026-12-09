# ACE File Portal

A mobile-first private file portal for educational materials. This project lives in its own directory and branch; it must not modify the existing Juaben QUIZFORGE application.

## Current status

- Branch: `ace-file-portal`
- Stage: initial project scaffold and architecture
- Deployment: **not deployed**
- Cloud services: **not provisioned**
- Charges: **not authorized**
- Authentication and upload API: **not yet configured**

## Product requirements

- Private sign-in and per-user file access.
- Upload, list, preview, download, organize, and delete supported learning files.
- Show file name, type, size, and upload date.
- Responsive Android-first interface with progress and clear error states.
- Enforce file size/type limits on the server, not only in the browser.
- Keep uploaded content in private object storage; never commit uploads to Git.
- Keep credentials and environment secrets out of source control.

## Proposed architecture (not yet provisioned)

- Frontend: React + TypeScript + Vite.
- Hosting/API: Cloudflare Pages and Workers.
- Metadata: Cloudflare D1.
- File objects: private Cloudflare R2 bucket.
- Identity: Cloudflare Access or another reviewed authentication provider.

All services remain proposals until account availability, current free-tier limits, authentication design, and data handling have been verified. No paid plan or deployment is authorized.

## Security requirements

1. Deny access by default; every file operation must be authenticated and scoped to the owning user.
2. Never trust a user ID, object key, MIME type, or file size supplied only by the browser.
3. Validate extensions, declared MIME type, file signatures where practical, and maximum size on the server.
4. Use opaque object keys; do not use the original filename as a storage path.
5. Keep the bucket private. Use short-lived authorized download links or authenticated streaming.
6. Apply upload rate limits and safe filename handling.
7. Do not store passwords or session tokens in localStorage.
8. Do not log file contents, credentials, access tokens, or signed URLs.
9. Provide explicit delete behavior for both metadata and stored objects.
10. Do not deploy or enable billable resources without separate user approval.

## ChatGPT sharing limitation

A portal link does not automatically attach a file to ChatGPT. The user may share a link only if the portal is configured to make that specific file accessible to the intended recipient and the ChatGPT session can retrieve it. Private links, sign-in walls, and short-lived links may not be accessible to ChatGPT. Do not make the entire library public to work around this limitation.

## Development rules

- Keep all portal source under `ace-file-portal/`.
- Preserve the existing QUIZFORGE branch and files.
- Do not commit real learning files, personal documents, credentials, API keys, or service-account JSON.
- Do not run deployment workflows.
- Mark features as implemented only after tests verify them.
