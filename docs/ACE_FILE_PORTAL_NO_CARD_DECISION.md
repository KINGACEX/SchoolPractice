# ACE File Portal — No-Card Architecture Decision

**Status:** Proposed; implementation not yet started  
**Date:** 2026-12-10  
**Scope:** Isolated `ace-file-portal` branch only

## Decision

Do not activate Cloudflare R2 or Cloudflare Zero Trust for this project while their onboarding requires payment-card checkout. Keep the Cloudflare account on its current Free plan and do not add payment details, opt into paid tiers, or deploy billable resources.

Evaluate a no-card architecture using:

- **Frontend:** existing React + TypeScript + Vite application.
- **Compute/API:** Cloudflare Workers Free, subject to its published daily request and CPU limits.
- **Metadata:** existing Cloudflare D1 database `ace-file-portal-db`.
- **File bytes:** the signed-in user's Google Drive, accessed through the Google Drive REST API using OAuth 2.0. Files should live in a dedicated application folder and remain private in Drive.
- **Authentication:** Google OAuth sign-in with server-side verification of identity tokens or authorization-code flow. Do not treat client-supplied email addresses as authenticated identity.
- **Sharing:** initially keep sharing private to the owner. Do not implement public bearer links until token security, revocation, expiry, and Drive permissions are fully designed and tested.

## Why this direction

Google's published Workspace API Standard Tier documentation says the standard tier is available at no cost and does not require a Google Cloud Billing account or credit card to get started. Google Drive API quotas still apply; the documented Standard Tier daily allowance is 5,000 requests per day per project/product. Do not opt into the Scaled Tier or link a billing account.

Cloudflare Workers Free currently documents 100,000 requests/day and 10 ms CPU time per request. D1 remains subject to free-plan read/write/storage limits. These are service limits, not a guarantee of unlimited capacity.

## Important trade-offs

1. Storage consumes the user's own Google Drive quota. The app must show that clearly and must not imply that it provides independent storage capacity.
2. OAuth consent-screen configuration and app verification requirements must be checked before any public release. Keep the app in a restricted testing configuration until an adult account owner has reviewed the setup and the consent flow.
3. Use the narrowest possible Drive scope. Prefer application-created files and an app-specific folder; avoid broad access to the user's entire Drive where possible.
4. Never store Google refresh tokens in browser storage. If server-side token storage is required, encrypt tokens at rest and restrict access. If this cannot be implemented safely on the current free stack, use a browser-only OAuth flow with the corresponding security limitations and do not claim server-side protection.
5. Drive API request quotas, file-size constraints, upload behavior, and OAuth policies must be tested before release.
6. The current app's former R2 assumptions (private object keys, R2 bindings, object deletion, and download streaming) require a deliberate adapter layer. Do not perform a superficial R2-to-Drive string replacement.

## Current Cloudflare account state (verified 2026-12-10)

- Workers scripts: none deployed.
- D1: `ace-file-portal-db` exists in WEUR; zero tables; no migrations applied.
- R2: not enabled; API reports that R2 must be enabled through the dashboard.
- Cloudflare Access: not enabled; API reports that Access must be enabled through the dashboard.
- No live application exists.

## Implementation gates

Before coding the Drive adapter:

- Confirm the Google Cloud project and Drive API can remain on the no-billing Standard Tier.
- Review OAuth consent-screen mode, test-user restrictions, scopes, and verification requirements.
- Decide whether this portal is strictly single-user or multi-user. Do not assume a single-user design can safely be generalized.
- Define token storage and revocation behavior.
- Write integration tests for upload, list, download, delete, quota errors, and revoked authorization.
- Keep sharing disabled until its permission model is proven.

Before deployment:

- Verify the Worker remains on the Free plan and configure spending controls where available.
- Run unit and integration tests.
- Confirm no secret, token, or private file URL is exposed in client code or logs.
- Obtain adult review for any account ownership, OAuth consent, or payment-related decision that requires it.

## Explicitly not done

- No R2 subscription or bucket created.
- No Zero Trust plan or Access application enabled.
- No payment method added.
- No Worker deployed.
- No migrations applied.
- No Google Cloud project, OAuth client, or Drive integration created.
- No public share links enabled.

## Official references

- Google Workspace API usage tiers: https://developers.google.com/workspace/guides/quota-usage-tiers
- Google Drive API quotas: https://developers.google.com/workspace/drive/api/guides/quotas
- Cloudflare Workers limits: https://developers.cloudflare.com/workers/platform/limits/
- Cloudflare D1 FAQ: https://developers.cloudflare.com/d1/reference/faq/
