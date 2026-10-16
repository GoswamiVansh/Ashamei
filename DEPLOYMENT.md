# Docker deployment

The site and API use one origin: nginx serves the React build and proxies `/api` and `/uploads`. MongoDB and the API have no published host ports. Persistent volumes hold the database and uploads. This configuration targets one application instance on a trusted Docker host; rate limits are currently stored in process memory.

## Local Docker preview

1. Install/start Docker Desktop using Linux containers (or Docker Engine with Compose v2).
2. Copy `.env.example` to `.env`. Generate **two different** secrets with `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"` and enter them as `JWT_AT_SECRET` and `JWT_RT_SECRET`.
3. Run `docker compose config --quiet`, then `docker compose up -d --build`.
4. Open `http://localhost:8080`. Check `docker compose ps` and `http://localhost:8080/api/ready` (HTTP 200).

The preview binds only to loopback. Production cookies are always Secure/HttpOnly/SameSite=Lax. Use `localhost` for local browser testing; use HTTPS for a public hostname. Never disable Secure cookies to make an HTTP public deployment work.

### Vite development with the Docker API

To keep frontend hot reload while using Docker's persistent database, put these values in the ignored `client/.env.local` file:

```dotenv
VITE_API_URL=/
DEV_API_TARGET=http://localhost:8080
```

Start Docker and restart `npm run dev:client`. Open the URL printed by Vite, normally `http://127.0.0.1:5174`; `localhost` and a fallback port such as `5175` also work. The local Vite proxy forwards `/api` and `/uploads` to Docker, so login cookies and requests remain on the browser's own origin. Keep `http://localhost:8080` in Docker's `CORS_ORIGINS`; development ports do not need to be added. The proxy binds to loopback and rejects requests from other browser origins. Production nginx, Secure cookies, and the API origin allowlist are unchanged. You do not need the separate API on port 5000 for this mode.

`server/.env` is used by the separate development API, not Docker. If that file points to an unreachable Atlas cluster, port 5000 returns 503 while retrying its database connection; it is not an authentication/password error. Keep the Vite API origin aligned with the backend you intend to use. Docker and Atlas contain separate account data; this setup does not migrate accounts between them.

## Create the first administrator

Set `ADMIN_EMAIL`, `ADMIN_FULLNAME`, and `ADMIN_PASSWORD` temporarily in your shell environment, then run:

```sh
docker compose exec -e ADMIN_EMAIL -e ADMIN_FULLNAME -e ADMIN_PASSWORD server node dist/scripts/createAdmin.js
```

For PowerShell, set an environment variable with `$env:ADMIN_EMAIL='you@example.org'`. Obtain the password privately through your shell/secret manager rather than committing it. Remove the three variables after use. The script creates a hashed-password account or promotes an existing email; it does **not** overwrite an existing password. Sign in at `/login`, then open `/admin`.

No default administrator credentials are shipped. Rotate any credentials used in older demos or previously committed files. Deploying the new session model requires existing users to sign in again.

## Public HTTPS

Set these root `.env` values using your actual domain:

```dotenv
SITE_DOMAIN=foundation.example.org
CORS_ORIGINS=https://foundation.example.org
PUBLIC_URL=https://foundation.example.org
APP_URL=https://foundation.example.org
VITE_SITE_URL=https://foundation.example.org
```

Point DNS to the host, allow incoming ports 80 and 443, then run:

```sh
docker compose -f docker-compose.yml -f docker-compose.https.yml config --quiet
docker compose -f docker-compose.yml -f docker-compose.https.yml up -d --build
```

Caddy terminates HTTPS and renews certificates. The override sets the correct two-hop proxy trust for Caddy → nginx → API. Keep the API and MongoDB private; do not publish their ports. If using another proxy, review `TRUST_PROXY_HOPS` and allowed origins for that exact network path.

Verify browser login/logout, admin editing and upload display at the real HTTPS domain. Certificate issuance and domain routing require deployment-time verification; they have not been exercised with a real domain here.

## Password-reset email

Both users and administrators can choose **Forgot password?** on `/login`. Reset links expire after 15 minutes, work once, and revoke all previous sessions after a successful password change. Requests do not reveal whether an email address has an account.

For Docker, configure the repository-root `.env`; for the standalone API, configure `server/.env`. Docker does not read `server/.env`. Set `APP_URL` to the frontend origin people can reach (for the local Docker preview, `http://localhost:8080`; for deployment, your HTTPS origin). Links use this trusted setting rather than an incoming Host header.

Standard SMTP settings are `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASSWORD` and `SMTP_FROM`. Use your provider's verified sender address. Port 465 uses `SMTP_SECURE=true`; port 587 uses `SMTP_SECURE=false` and STARTTLS. Certificate validation stays enabled, and production requires TLS. See [Nodemailer SMTP documentation](https://nodemailer.com/smtp).

Your existing variable names are supported too:

```dotenv
APP_URL=http://localhost:8080
EMAIL_HOST=smtpout.secureserver.net
MAIL_USERNAME=support@sustainatrix.org
MAIL_PASSWORD=
MAIL_PORT=465
MAIL_SECURE=true
MAIL_FROM=support@sustainatrix.org
```

This example follows [GoDaddy's SMTP settings](https://www.godaddy.com/en-in/help/use-imap-settings-to-add-my-professional-email-to-a-client-32204). Enter the mailbox password privately in the ignored environment file. Nonempty `SMTP_*` settings take precedence over aliases; remove conflicting values when using `MAIL_*`. `EMAIL_PORT` and `EMAIL_SECURE` also work, after their `MAIL_*` equivalents. The sender defaults to the SMTP login address if no sender is set. Keep credentials out of version control and screenshots.

Recreate the API after changing Docker settings with `docker compose up -d --build server`. Verify the configuration and SMTP authentication without sending an email using `docker compose exec server node dist/scripts/verifySmtp.js` (standalone: `npm run verify:smtp --prefix server` after building). Then request a reset for an account you control to check real inbox delivery and the public link. A successful connection check does not prove delivery or spam placement.

If configuration is missing, recovery shows a temporary-unavailability message; normal login remains available. SMTP sends run asynchronously inside the API process and are not durably queued. Delivery errors are logged without addresses or tokens, and the failed token is invalidated so the user can retry. Configure monitoring and sender-domain authentication with the provider before launch.

## Updates, backups and recovery

- Before updates, back up **both** MongoDB and the uploads volume (including private `.story-documents`). Store encrypted copies away from the host, set retention, and test restoration to a separate environment.
- For a consistent backup, stop application writes while taking the database dump and copying uploads. MongoDB includes `mongodump`/`mongorestore`. For example, `docker compose exec -T mongo mongodump --db ashamei --archive=/tmp/ashamei.archive --gzip`, then `docker compose cp mongo:/tmp/ashamei.archive ./ashamei.archive`. Copy the uploads directory separately with `docker compose cp server:/app/uploads ./uploads-backup`. Keep these sensitive backups outside the repository.
- Restore into a fresh, isolated deployment and verify accounts, stories and files before cutover. Do not restore blindly over a live database.
- Rebuild with `docker compose up -d --build`; named volumes survive container replacement. **Never use `docker compose down -v` on a real deployment** unless intentionally erasing its data.
- Monitor `/api/ready`, disk space and `docker compose logs --tail=100 server`. Docker health status alone does not restart an unhealthy running container; monitor and alert externally.
- Keep a known-good release/image and matching backup for rollback. Rebuilding from changing base-image tags is not a release rollback.

## Public-page performance

The client build prerenders the homepage, About, program listing and five program pages, Get Involved, Contact, and blog landing page. Their main content and metadata are available before JavaScript loads. React then hydrates the same components; live stories, reviews, sessions and forms still use the API. The build checks the emitted HTML, headings, metadata and referenced assets. Private/account routes and individual dynamic articles use `app.html`, an empty application shell. Keep the supplied nginx/Vercel routing configuration: serving the homepage HTML as the fallback for every path would break hydration.

Set `VITE_SITE_URL` to the final public HTTPS origin **before building** to generate canonical links and a sitemap for that origin. It is a public build setting, separate from the API's `APP_URL` used in password-reset emails. Rebuild after changing either frontend build setting. Do not point canonical URLs at a temporary preview.

Existing artwork and fixed stock photos have content-hashed AVIF/WebP variants in `client/public/optimized`. Originals and photo source attribution are retained. `npm run assets:optimize` regenerates variants offline; `npm run assets:cache` downloads missing fixed stock originals from the recorded source URLs. Run optimization after intentionally changing source artwork.

Supported public image uploads also receive responsive WebP versions on demand, including already-published images. Original uploads are preserved. The API allows six fixed widths, limits decoding to two concurrent jobs, and caches at most 32 MB / 128 variants in memory. Variant requests revalidate the source so replacement or deletion invalidates the cached result. Animated, oversized, unsupported or overloaded requests fall back to the original image. Private PDFs and external URLs never enter this image processor. Avoid oversized source uploads even with these safeguards.

Run the production Docker stack and audit it with:

```sh
npm run audit:performance -- --url http://localhost:8080/ --label local --runs 3
```

The audit runner uses Lighthouse's standard desktop and mobile settings, sequentially, and saves full HTML/JSON evidence under `tests/artifacts/performance`. Set `CHROME_PATH` if Chrome is not discovered automatically. Development-server scores are not production measurements. Repeat against the real HTTPS deployment after release; CDN, network, backend latency, third-party embeds and newly uploaded content can change the results.

## Automated checks

```sh
npm ci
npm ci --prefix server
npm ci --prefix client
npm run build
npm test
```

The automated suite uses a disposable MongoDB and never the configured application database. The first run downloads an official MongoDB test binary. CI runs builds, tests and high-severity dependency audits.

Admin editing covers stories/moderation, banners, reels, reviews, resources and application status. Static About/team text and dummy profile links remain code-managed. Password recovery requires the SMTP configuration above. Payments, social sign-in and outgoing newsletter delivery are not enabled; form submissions/subscriptions are stored in the database. Do not advertise those inactive services as working.

Administrators can **Publish** a new story immediately or **Publish Changes** to an existing article; their own publications do not enter the review queue. **Save as Draft** keeps a story private. Regular members still submit for review, including after editing a previously published story. API authorization enforces this distinction independently of the editor controls.

Before launch, replace demo content and dummy links, supply approved Privacy Policy/Terms destinations (currently `/about`), configure monitoring/backups, and provision real admin credentials. No live deployment or real-domain TLS validation was performed as part of local QA.
