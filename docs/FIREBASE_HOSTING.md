# Firebase Hosting — Juaben QUIZFORGE

## Target
- Firebase project ID: `juaben-quizforge`
- Hosting source: Vite production output in `dist/`
- Build command: `npm ci && npm run build`
- SPA fallback: all routes rewrite to `/index.html`

## Current deployment status
Firebase Hosting configuration and a manually triggered deployment workflow are committed. No public deployment has been performed.

## One-time GitHub setup
The repository owner must configure a GitHub Actions secret named:

`FIREBASE_SERVICE_ACCOUNT_JUABEN_QUIZFORGE`

The secret value must be the JSON key for a dedicated Google Cloud service account in project `juaben-quizforge`, granted only the Firebase Hosting deployment permissions needed for this task (start with the Firebase Hosting Admin role; avoid Owner/Editor). Create and store the key directly in GitHub repository Settings → Secrets and variables → Actions. Never paste it into chat, commit it to Git, or place it in an app's frontend environment.

Also ensure the Firebase Hosting API is enabled for the project.

## Deploy only after review and explicit approval
The workflow `.github/workflows/firebase-hosting.yml` is manual-only. It runs tests and a production build, then deploys the Hosting site to the live channel. Since this makes the website public, do not run the workflow until the owner explicitly approves public launch.

Workflow page:
https://github.com/KINGACEX/SchoolPractice/actions/workflows/firebase-hosting.yml

## Local verification
1. Install Node.js (LTS) and Firebase CLI.
2. Run `npm ci`.
3. Run `npm test`.
4. Run `npm run build`.
5. Run `firebase login` using the Google account that owns the Firebase project.
6. Run `firebase use juaben-quizforge`.
7. Preview locally with `firebase emulators:start --only hosting` or `firebase hosting:channel:deploy preview`.

## Security and data scope
This initial Hosting configuration does not enable Firestore, Authentication, Analytics, or any cloud data collection. Keep learner profiles, scores, and study history local until a separate cloud-sync design and security rules are reviewed.

## CI/CD
Production deployment is manual-only. The GitHub Actions workflow expects the secret above. No credential is stored in the repository.
