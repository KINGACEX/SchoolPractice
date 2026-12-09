# ACE File Portal

A mobile-first private file portal for educational materials. This project lives in its own directory and branch; it must not modify the existing Juaben QUIZFORGE application.

## Current status

- Branch: `ace-file-portal`
- Frontend: dashboard and authenticated-library UI implemented; GitHub Actions frontend typecheck and production build passed.
- API: Cloudflare Worker source, D1 migrations, bounded upload reader, atomic share-link rotation, one-active-share database constraint, and unit tests added; Worker typecheck and unit tests passed in GitHub Actions.
- Authentication: Cloudflare Access JWT verification implemented in source; account/hostname configuration not provisioned.
- Storage: private R2 binding specified; bucket not created or connected.
- Database: D1 schema committed; database not created or connected.
- CI: frontend typecheck/build and Worker typecheck/unit-test workflow passed in GitHub Actions run #45 after the latest database migration and documentation updates. Worker validation: 12 unit tests passed.
- Deployment: **not deployed**.
- Charges: **not authorized**.

## Product requirements

- Private sign-in and per-user file access.
- Upload, list, preview, download, organize, and delete supported learning files.
- Show file name, type, size, and upload date.
- Responsive Android-first interface with progress and clear error states.
- Enforce file size/type limits on the server, not only in the browser.
- Keep uploaded content in private object storage; never commit uploads to Git.
- Keep credentials and environment secrets out of source control.

## Proposed architecture

- Frontend: React + TypeScript + Vite.
- API: Cloudflare Workers.
- Identity: Cloudflare Access JWT validation.
- Metadata: Cloudflare D1.
- File objects: private Cloudflare R2 bucket.

This architecture is implemented as source/configuration only. No Cloudflare resources have been provisioned. Confirm current account eligibility, service limits, privacy settings, and any billing implications before provisioning.

## Implemented API draft

See [Worker API documentation](worker/README.md) and [pre-test security review](SECURITY_REVIEW.md).

- `GET /api/health` — non-sensitive readiness status.
- `GET /api/me` — authenticated session check.
- `GET /api/files` — list files owned by the authenticated identity.
- `POST /api/files` — upload a file (20 MiB maximum).
- `GET /api/files/:id` — download an owned file.
- `GET /api/files/:id?preview=1` — preview PDF/images.
- `DELETE /api/files/:id` — delete an owned file.

Supported formats in the current API draft: PDF, DOCX, DOC, TXT, PNG, JPG and JPEG. Folder management, malware scanning, fine-grained IP rate limiting, account recovery and audit logging are not implemented. Share links are time-limited bearer links and require a narrowly scoped Cloudflare Access path exception at deployment.

## Security requirements

1. Deny access by default; every file operation must be authenticated and scoped to the owning user.
2. Never trust a user ID, object key, MIME type, or file size supplied only by the browser.
3. Validate extensions, declared MIME type, file signatures where practical, and maximum size on the server.
4. Use opaque object keys; do not use the original filename as a storage path.
5. Keep the bucket private. Use authenticated downloads; do not expose public object URLs.
6. Keep the current account/global quotas in place and add fine-grained rate limiting before enabling additional users.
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
- The Worker deployment script is present for future maintainers; it must not be run without separate approval.
