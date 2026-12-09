# Worker API (implementation draft)

The API is designed for a same-origin deployment behind Cloudflare Access. It rejects all file operations unless a valid Cloudflare Access JWT is present and verified against the configured team issuer, signing keys, and application audience.

## Routes

| Method | Route | Purpose |
| --- | --- | --- |
| GET | `/api/health` | Non-sensitive readiness/configuration indicator |
| GET | `/api/me` | Verify the authenticated session |
| GET | `/api/files?q=` | List the signed-in user's files |
| POST | `/api/files` | Upload one raw file body |
| GET | `/api/files/:id` | Download an owned file |
| GET | `/api/files/:id?preview=1` | Inline preview for PDF and images |
| DELETE | `/api/files/:id` | Delete an owned file and its object |

## Upload request

Send the raw file bytes as the request body, not multipart form data:

- `Content-Type`: exact MIME type for the supported extension
- `X-File-Name`: URL-encoded original filename
- Request body: file bytes

The Worker enforces a 20 MiB per-file maximum, a 250 MiB per-account storage cap, a 30-upload rolling 24-hour per-account limit, a 1 GiB global storage cap, and a 10,000-file global cap. It checks the extension/MIME pair and common file signatures. DOCX is checked as a ZIP container and DOC as an OLE container; this is not malware scanning or deep document validation.

## Required bindings and configuration

- D1 binding `DB` with the schema in `migrations/0001_create_files.sql`.
- Private R2 bucket binding `FILES`.
- `ACCESS_TEAM_DOMAIN` and `ACCESS_AUD` for Cloudflare Access JWT verification.

No database or bucket has been created. The placeholder database ID in `wrangler.toml` is intentionally unusable until a separately approved provisioning step. Do not deploy this Worker before replacing it and configuring Access.

## Security and known limitations

- Every file query includes the verified identity's `sub` claim; callers cannot choose an owner ID.
- Objects use random UUID keys and the bucket is expected to remain private.
- Downloads are streamed through the authenticated Worker; no public object URL is returned.
- Responses are marked no-store; file responses use nosniff and a safe ASCII download filename.
- Uploads are buffered up to 20 MiB in the Worker before writing to R2.
- A basic rolling 24-hour per-account upload cap and storage quotas are implemented. Fine-grained IP rate limiting, malware scanning, account recovery, user-facing sign-in, folder support, and audit logging are not implemented yet.
- Cloudflare Access must be configured to protect the hostname and restrict access to intended users before the API is usable.
- Do not place tokens, secrets, private files, or account exports in this repository.

## Local checks

From this directory, install dependencies and run:

```sh
npm install
npm run typecheck
npm test
```

The validation tests cover filename sanitisation, extension handling, basic file signatures, and the hard upload-size cap. They do not replace end-to-end tests against real Cloudflare Access, D1, or R2 bindings.
