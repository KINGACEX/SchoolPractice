# ACE File Portal — pre-test security review

**Review status:** source review only; not a production security certification.

## Controls present in source

- Cloudflare Access JWT verification checks issuer, signing keys, RS256 algorithm, configured audience, and a non-empty subject.
- Authenticated file list, download, preview, delete, upload, and share-management queries are scoped to the verified subject.
- Share downloads use high-entropy random bearer tokens; only SHA-256 token hashes are stored.
- Share tokens expire after 24 hours; token rotation revokes the prior active token in the same D1 batch, and a partial unique D1 index enforces at most one active share token per file.
- Uploads are constrained by an application hard maximum and a bounded stream reader; extension, declared MIME type, non-empty body, and common file signatures are checked.
- Object keys are random UUIDs; original filenames are not used as R2 keys.
- R2 objects are accessed through the Worker; no public bucket URLs are returned by the API.
- State-changing browser requests require a same-origin Origin header.
- Responses use no-store; file responses use nosniff; share responses additionally use no-referrer and noindex.
- GitHub Actions CI contains no deployment step.

## Known gaps — resolve before real personal documents are stored

1. No malware scanning, content disarm/reconstruction, or deep parsing of PDF/DOC/DOCX files. Signature checks are not malware protection.
2. No dedicated IP/device rate limiting or abuse detection. Account quotas are best-effort under concurrent requests and are not billing controls.
3. No audit trail, administrator recovery process, or documented data-retention/backup policy.
4. No end-to-end tests against a real Cloudflare Access application, D1 database, or private R2 bucket.
5. The Access application and exact /api/share/* bypass exception are not configured. Do not bypass Access for any other path.
6. The new `0003_one_active_share_per_file.sql` migration must be applied before enabling sharing on a live database.
6. The R2 bucket privacy, D1 database, Worker route, hostname, CORS policy, and Cloudflare account billing/usage controls have not been verified operationally.
7. DOCX validation currently checks only a ZIP container signature; DOC checks only an OLE signature. Neither validates document structure.
8. Quota checks are not atomic with object creation and may be exceeded by simultaneous uploads.
9. The app currently displays at most 200 files and does not implement pagination or folders.
10. Public share links are bearer credentials: anyone with the URL can download that file until expiry or revocation. Link forwarding cannot be prevented.

## Required deployment gate

Do not provision or deploy until the owner separately approves the resource/billing step. Before enabling uploads, configure and verify Access, D1, private R2, Worker bindings, domain routing, and the share-path exception; run the manual test plan against non-sensitive sample files; and confirm quotas and billing controls in the Cloudflare account.

## Manual test plan for the owner

- Access: signed-out visitor is blocked; approved account signs in; unapproved account is denied.
- Isolation: account A cannot list, preview, download, delete, or share account B's file, even when given its file ID.
- Upload: valid supported samples succeed; unsupported extension/MIME/signature, empty file, oversized file, and malformed filename fail safely.
- Limits: per-file, per-account, daily, and global limits behave as documented.
- File lifecycle: list, search, preview, download, delete; deleted objects and share tokens become unavailable.
- Sharing: link downloads only the intended file, expires, and stops working after revoke or replacement.
- Browser: Android viewport, upload progress, network interruption, clipboard fallback, refresh, and sign-out.
- Operations: verify no public R2 access, no secrets in repository, no sensitive data in logs, and no unexpected billing.
