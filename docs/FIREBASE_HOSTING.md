# Firebase Hosting — Juaben QUIZFORGE

## Target
- Firebase project ID: `juaben-quizforge`
- Hosting source: Vite production output in `dist/`
- Build command: `npm ci && npm run build`
- SPA fallback: all routes rewrite to `/index.html`

## Current deployment status
Configuration is prepared in the repository. No public deployment has been performed.

## Local verification
1. Install Node.js (LTS) and Firebase CLI.
2. Run `npm ci`.
3. Run `npm test`.
4. Run `npm run build`.
5. Run `firebase login` using the Google account that owns the Firebase project.
6. Run `firebase use juaben-quizforge`.
7. Preview locally with `firebase emulators:start --only hosting` or `firebase hosting:channel:deploy preview`.

## Production deployment gate
Firebase Hosting publishes a public website. Do not run `firebase deploy --only hosting` until the owner explicitly approves the public launch and the production build has been reviewed.

## Security and data scope
This initial Hosting configuration does not enable Firestore, Authentication, Analytics, or any cloud data collection. Keep learner profiles, scores, and study history local until a separate cloud-sync design and security rules are reviewed.

## CI/CD
A GitHub Actions deployment workflow is not enabled yet. Before enabling it, configure a least-privilege deployment identity through GitHub Actions secrets or workload identity federation. Never commit service-account JSON, private keys, passwords, or access tokens.
