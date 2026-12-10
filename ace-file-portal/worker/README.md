> **LEGACY IMPLEMENTATION — DO NOT DEPLOY.** This Worker belongs to the earlier Cloudflare Access + D1 + R2 design. The current approved product direction is a single-user, browser-only Google Drive portal hosted as a static site. No Worker, D1 migration, R2 bucket, Cloudflare Access app, or deployment is needed for that MVP. This documentation is retained only for historical reference.

# Worker API (legacy implementation draft)

The API was designed for a same-origin deployment behind Cloudflare Access. It rejects all file operations unless a valid Cloudflare Access JWT is present and verified against the configured team issuer, signing keys, and application audience.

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
| POST | `/api/files/:id/share` | Create a 24-hour share link (revokes the previous link) |
| DELETE | `/api/files/:id/share` | Revoke the active share link |
| GET | `/api/share/:token` | Download a file using a valid share token |

## Upload request

Send the raw file bytes as the request body, not multipart form data:

- `Content-Type`: exact MIME type for the supported extension
- `X-File-Name`: URL-encoded original filename
- Request body: file bytes

The Worker enforces a 20 MiB per-file maximum, a 250 MiB per-account storage cap, a 30-upload rolling 24-hour per-account limit, a 1 GiB global storage cap, and a 10,000-file global cap. It checks the extension/MIME pair and common file signatures. DOCX is checked as a ZIP container and DOC as an OLE container; this is not malware scanning or deep document validation.

## Share-link security

Share links are bearer links: anyone who possesses the URL can download that one file until expiry or revocation. Tokens contain 256 bits of random data; only a SHA-256 hash is stored in D1. A newly created link revokes the previous active link for that file. Links expire after 24 hours, are served as downloads, and use no-store/no-referrer/noindex headers.

This share-link design is out of scope for the current personal-use MVP. Do not enable or deploy it.

## Required bindings and configuration

- D1 binding `DB` with migrations `0001_create_files.sql`, `0002_create_share_tokens.sql`, and `0003_one_active_share_per_file.sql` applied in order.
- Private R2 bucket binding `FILES`.
- `ACCESS_TEAM_DOMAIN` and `ACCESS_AUD` for Cloudflare Access JWT verification.

No database or bucket has been created for this Worker. The placeholder database ID in `wrangler.toml` is intentionally unusable. Do not deploy this Worker.

## Security and known limitations

- Every file query includes the verified identity's `sub` claim; callers cannot choose an owner ID.
- State-changing POST/DELETE requests must carry a same-origin `Origin` header; cross-origin browser form submissions are rejected.
- Objects use random UUID keys and the bucket is expected to remain private.
- Downloads are streamed through the authenticated Worker; no public object URL is returned.
- Responses are marked no-store; file responses use nosniff and a safe ASCII download filename.
- Upload bodies are read through a bounded stream reader; the Worker stops reading once the configured maximum is exceeded, then buffers at most 20 MiB before writing to R2.
- Quota checks are best-effort under concurrent requests; they are not a substitute for account-level billing controls.
- No end-to-end tests against real Cloudflare Access, D1, or R2 bindings have been performed.

## Local checks for the archived source

From this directory, install dependencies and run:

```sh
npm install
npm run typecheck
npm test
```

These tests validate the archived Worker source only. They do not indicate that the Worker is deployed or part of the current product.
