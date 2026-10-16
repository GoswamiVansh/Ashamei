# Production QA — 2026-10-13

Latest follow-up: **295 automated cases pass**, production Docker builds pass, and admin-created stories publish immediately. See `artifacts/performance/verification-report.html` for the final desktop/mobile audits and browser evidence. The checks and limits below describe earlier verification stages; SMTP is now configured and separately verified, while actual public inbox delivery remains a release check.

Latest expanded admin acceptance pass: [ADMIN-QA-REPORT.md](ADMIN-QA-REPORT.md), with individual procedures in [ADMIN-TEST-CASES.md](ADMIN-TEST-CASES.md). The 39-case results below describe the earlier baseline; the latest report includes the additional admin regressions and browser checks.

## Verified

- Server TypeScript and client production builds pass. The deferred rich-text editor chunk remains about 618 kB minified (195 kB gzip); it is loaded only for editing.
- 39 isolated automated tests pass: user/admin login, role checks, CSRF/CORS, session refresh/revocation, password changes, admin CRUD, public/private story access, moderation, legacy/new HTML sanitization, uploads/PDF privacy, comments, likes, public forms and database retry/shutdown behavior.
- Frontend and backend dependency audits report zero known vulnerabilities at the time of this run. This is not a penetration-test guarantee.
- Browser QA against an isolated database: user registration/login, unauthorized admin-route rejection, profile persistence, story submission, admin login, review creation/editing, story approval and public visibility.
- Actual Docker Linux images build with clean `npm ci`; a Node type dependency mismatch discovered during this check was fixed.
- All three containers become healthy. The isolated Docker stack verifies initial admin creation, user/admin login, Secure/HttpOnly/SameSite cookies, access restrictions, admin changes, image uploads and SPA routes through nginx.
- Database records, sessions and uploaded images survive a container restart.
- HTTPS Compose configuration validates. Real DNS/certificate issuance remains a deployment check.
- Follow-up local recovery: the Vite page on port 5174 had been calling a separate API whose Atlas connection was unavailable. Its ignored local environment now targets the healthy Docker API on port 8080, with the development origin explicitly allowed. Browser signup, sign-out, fresh login and profile persistence pass on port 5174. Atlas configuration/data remain untouched; accounts are stored in Docker's persistent database.

## Reproduce Docker QA

Use a separate `ashamei-qa` project and `tests/artifacts/docker-qa.env` with random secrets, `CLIENT_PORT=18080`, `CORS_ORIGINS=http://localhost:18080` and `PUBLIC_URL=http://localhost:18080`. The artifacts directory is ignored by Git. Never point these tests at a real deployment.

```sh
docker compose --env-file tests/artifacts/docker-qa.env -p ashamei-qa up -d --build
# Set ALLOW_DOCKER_QA=true in your shell.
node tests/docker-smoke.cjs
docker compose --env-file tests/artifacts/docker-qa.env -p ashamei-qa restart mongo server client
# Wait for readiness before the next command.
node tests/docker-smoke.cjs --after-restart
```

The smoke test creates disposable users/content and records temporary credentials in ignored artifacts. Stop the QA project after testing. Deployment and operational requirements are documented in `DEPLOYMENT.md`.

## Limits

No load/soak test, independent penetration test, real-domain TLS test or backup restore drill has been performed. This deployment is configured for one API instance. Third-party payments/email integrations are inactive. Static placeholder content and policy destinations need owner review before public launch. Existing designs were retained.
