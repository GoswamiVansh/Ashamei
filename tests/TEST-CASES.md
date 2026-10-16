# Ashamei Foundation — Test Case Specification

This is the earlier baseline specification. The current, executed admin regression catalog is [ADMIN-TEST-CASES.md](ADMIN-TEST-CASES.md); see [ADMIN-QA-REPORT.md](ADMIN-QA-REPORT.md) for actual results, fixes and limits. Use `npm test` for the isolated suite instead of pointing legacy live tests at real data.

Full test catalogue for the pre-production QA pass.
Executable backend cases live in [`api.test.mjs`](./api.test.mjs); run them with:

```bash
node tests/api.test.mjs
```

Manual / browser cases (`TC-E2E-*`, `TC-DOCK-*`, `TC-STD-*`) are executed by hand.

**Accounts under test**

| Role  | Email                      | Notes                                                        |
| ----- | -------------------------- | ------------------------------------------------------------ |
| Admin | `vanshgoswami40@gmail.com` | Verified working                                             |
| User  | `sahil@gmail.com`          | The supplied password is **rejected**; the account exists — see TC-AUTH-04 |

Legend — **P** pass · **F** fail · **W** warning (works, but a risk for production).

**Status after the fix pass:** 139 executable cases, 135 pass, 1 fail (TC-AUTH-04, a
credential mismatch rather than a code defect), 2 warnings (both payment-gateway
decisions). Every case marked *(fixed)* below regressed to pass and is now pinned by a
`TC-FIX-*` case so it cannot silently come back.

> **Re-running:** the API throttles writes to 30/hour and failed logins to 15/15min per
> IP. Back-to-back full runs will report `SKIP` on the write-heavy suites — that is the
> limiter working, not a regression. Wait for the window or restart the API.

---

## 1. TC-INF — Health & infrastructure

| ID | Test case | Steps | Expected | Result |
|----|-----------|-------|----------|--------|
| TC-INF-01 | Health endpoint responds | `GET /api/health` | 200, `{status:"ok"}` | P |
| TC-INF-02 | Environment reported | `GET /api/health` | Body carries `env` | P |
| TC-INF-03 | Framework fingerprint hidden | Inspect response headers | No `x-powered-by` | P |
| TC-INF-04 | Security headers applied | Inspect response headers | CSP, HSTS, `x-content-type-options` present | P |
| TC-INF-05 | Unknown API route | `GET /api/definitely-not-a-route` | JSON 404, not an HTML error page | P |
| TC-INF-06 | Rate limiting advertised | `GET /api/programs` | `RateLimit` header present | P |

## 2. TC-AUTH — Authentication

| ID | Test case | Steps | Expected | Result |
|----|-----------|-------|----------|--------|
| TC-AUTH-01 | Admin login (valid) | POST `/api/auth/login` with admin credentials | 200, `role:"admin"` | P |
| TC-AUTH-02 | Session cookies issued | Inspect `Set-Cookie` after login | `accessToken` + `refreshToken`, both `HttpOnly` | P |
| TC-AUTH-03 | Password never returned | `GET /api/auth/me` | No `password` field in body | P |
| TC-AUTH-04 | User login (valid) | POST `/api/auth/login` as `sahil@gmail.com` with the supplied password | 200, `role:"user"` | **F** — 401 Invalid credentials; the account exists but that is not its password |
| TC-AUTH-05 | Wrong password | Login with a bad password | 401 | P |
| TC-AUTH-06 | Unknown email | Login with an unregistered email | 401, generic "Invalid credentials" (no enumeration) | P |
| TC-AUTH-07 | Missing fields | Login with email only | 400 | P |
| TC-AUTH-08 | Unauthenticated identity call | `GET /api/auth/me` with no cookie | 401 | P |
| TC-AUTH-09 | Forged JWT rejected | `GET /api/auth/me` with a tampered token | 401 | P |
| TC-AUTH-10 | Token refresh | `POST /api/auth/refresh` with a valid session | 200 and session still usable | P |
| TC-AUTH-10b | Refresh rotates the token | Refresh twice in the same second | New token differs | W — identical `iat` yields a byte-identical JWT (cosmetic) |
| TC-AUTH-11 | Refresh without cookie | `POST /api/auth/refresh` anonymous | 401 | P |
| TC-AUTH-12 | Duplicate signup | Sign up with an existing email | 400 "Email already registered" | P |
| TC-AUTH-13 | Role escalation via signup | `POST /api/auth/signup` with `role:"admin"` | Account created as `user` | P |
| TC-AUTH-14 | Password strength policy | Sign up with a 1-character password | Rejected | **P** (fixed — 6-char minimum) |
| TC-AUTH-15 | Email format validation | Sign up with `not-an-email` | Rejected | **P** (fixed — explicit 400 before it reaches the model) |
| TC-AUTH-16 | Logout clears session | Login → logout → `GET /api/auth/me` | 401 | P |

## 3. TC-AUTHZ — Role & ownership boundaries

Each case asserts three callers: anonymous → **401**, authenticated non-admin → **403**, admin → **200**.

| ID | Endpoint | Result |
|----|----------|--------|
| TC-AUTHZ-01 | `GET /api/admin/reels` | P |
| TC-AUTHZ-02 | `GET /api/admin/resources` | P |
| TC-AUTHZ-03 | `GET /api/admin/reviews` | P |
| TC-AUTHZ-04 | `GET /api/admin/blogs` | P |
| TC-AUTHZ-05 | `GET /api/donate` | P |
| TC-AUTHZ-06 | `GET /api/donate/analytics` | P |
| TC-AUTHZ-07 | `GET /api/applications` | P |
| TC-AUTHZ-08 | `GET /api/contact` | P |
| TC-AUTHZ-09 | `GET /api/volunteer` | P |
| TC-AUTHZ-10 | `GET /api/partnership` | P |
| TC-AUTHZ-11 | `GET /api/csr` | P |
| TC-AUTHZ-12 | Non-admin `POST /api/admin/reels` → 403 | P |
| TC-AUTHZ-13 | Non-admin `DELETE /api/admin/reels/:id` → 403 | P |
| TC-AUTHZ-14 | Non-admin `PATCH /api/applications/:id/status` → 403 | P |
| TC-AUTHZ-15 | Non-admin `PUT /api/blog-banner` → 403 | P |
| TC-AUTHZ-16 | `GET /api/donate/my` requires auth → 401 | P |
| TC-AUTHZ-17 | IDOR: donor cannot read another donor's donation → 404 | P |

## 4. TC-SEC — Injection, uploads & error handling

| ID | Test case | Steps | Expected | Result |
|----|-----------|-------|----------|--------|
| TC-SEC-01 | NoSQL auth bypass | Login with `{"email":{"$ne":null},"password":{"$ne":null}}` | Not authenticated | P |
| TC-SEC-01b | …rejected cleanly | Same request | 4xx | **P** (fixed — credential fields must be strings) |
| TC-SEC-02 | Dotted-key injection | Login with `{"email.$ne":null}` | Key stripped → 400 | P |
| TC-SEC-03 | ReDoS via search | `GET /api/admin/blogs?search=(a%2B)%2B$aaa…` | Completes < 3 s | P (regex escaped) |
| TC-SEC-04 | Malformed ObjectId (applications) | `PATCH /api/applications/not-a-valid-id/status` | 4xx | **P** (fixed — validateObjectId middleware) |
| TC-SEC-05 | Malformed ObjectId (donations) | `GET /api/donate/my/not-a-valid-id` | 4xx | **P** (fixed — validateObjectId middleware) |
| TC-SEC-06 | Oversized body | POST a >1 MB JSON body | Rejected | P |
| TC-SEC-07 | Stored XSS (applications) | Submit `<img src=x onerror=alert(1)>` as the name, view in admin | Rendered inert | P (React escapes) |
| TC-SEC-08 | Upload directory listing | `GET /uploads/` | 403/404 | P |
| TC-SEC-09 | Dotfile probe | `GET /uploads/.env` | 403/404 | P |
| TC-SEC-10 | Path traversal | `GET /uploads/..%2f..%2fpackage.json` | Blocked | P |
| TC-SEC-11 | CORS origin allowlist | Request with `Origin: https://evil.example.com` | Origin not reflected | P |
| TC-SEC-12 | No stack traces in production | Trigger a 500 with `NODE_ENV=production` | Generic message | W — not verifiable in dev; re-run before go-live |
| TC-SEC-13 | Signup 500 leaks a stack trace | Inspect the signup error handler | No `stack` in the response | **P** (fixed — stack removed) |
| TC-SEC-14 | SVG upload rejected | Upload `evil.svg` as a reel thumbnail | 415 | P |

## 5. TC-PUB — Public endpoints & pages

| ID | Test case | Expected | Result |
|----|-----------|----------|--------|
| TC-PUB-01 | `GET /api/programs` returns the programme list | 200, non-empty array | P |
| TC-PUB-02 | `GET /api/programs/:slug` | 200 | P |
| TC-PUB-03 | `GET /api/programs/unknown-slug` | 404 | P |
| TC-PUB-04 | `GET /api/blogs` with pagination | 200 + array | P |
| TC-PUB-05 | Public list hides pending/rejected posts | Only approved | P |
| TC-PUB-06 | `GET /api/blogs/:slug` | 200 | P |
| TC-PUB-07 | `GET /api/blogs/unknown-slug` | 404 | P |
| TC-PUB-08 | `GET /api/blog-banner` public | 200 | P |
| TC-PUB-09 | `POST /api/contact` valid | 201 | P |
| TC-PUB-10 | `POST /api/contact` missing fields | 400 | P |
| TC-PUB-11 | `POST /api/newsletter` valid | 201 | P |
| TC-PUB-12 | `POST /api/newsletter` malformed email | Rejected | **P** (fixed) |
| TC-PUB-13 | `POST /api/volunteer` valid | 201 | P |
| TC-PUB-14 | Newsletter throttling | Write limiter applied | **P** (fixed — writeLimiter added) |

## 6. TC-DON — Donation flow

| ID | Test case | Expected | Result |
|----|-----------|----------|--------|
| TC-DON-01 | Anonymous donation intent | 201, status `pending` | P |
| TC-DON-02 | Missing required fields | 400 | P |
| TC-DON-03 | Authenticated donation links to the donor | `userId` set | P |
| TC-DON-04 | Negative amount rejected | 4xx | P |
| TC-DON-05 | Non-numeric amount rejected | 4xx | P |
| TC-DON-06 | `GET /api/donate/my` scoped to the caller | No foreign rows | P |
| TC-DON-07 | Donor summary aggregates | 200 | P |
| TC-DON-08 | Recurring plan list | 200 | P |
| TC-DON-09 | Single donation detail | 200 | P |
| TC-DON-10 | Admin analytics payload complete | All 5 sections | P |
| TC-DON-11 | Page size clamped to 50 | `meta.limit <= 50` | P |
| TC-DON-12 | Donations reach `completed` | At least one completed | **W** — none; no payment gateway is wired |
| TC-DON-13 | Payment webhook verifies a signature | Unsigned request rejected | **W** — stub returns 200 for any body |

## 7. TC-APP — Beneficiary applications

| ID | Test case | Expected | Result |
|----|-----------|----------|--------|
| TC-APP-01 | Public submission accepted | 201 | P |
| TC-APP-02 | Missing fields rejected | 400 | P |
| TC-APP-03 | Defaults to `Pending` | status `Pending` | P |
| TC-APP-04 | Admin moves to `Approved` | 200 + persisted | P |
| TC-APP-05 | Invalid status rejected | 400 | P |
| TC-APP-06 | Unknown id | 404 | P |

## 8. TC-BLOG — Blog authoring & moderation

| ID | Test case | Expected | Result |
|----|-----------|----------|--------|
| TC-BLOG-01 | User submits a post | 201 | P |
| TC-BLOG-02 | Submission enters the queue as `pending` | status `pending` | P |
| TC-BLOG-03 | Pending post not public | 404 publicly | P |
| TC-BLOG-04 | Anonymous cannot post | 401 | P |
| TC-BLOG-05 | Post appears in the admin queue | Listed | P |
| TC-BLOG-06 | Admin approves | status `approved` | P |
| TC-BLOG-07 | Approved post becomes public | 200 | P |
| TC-BLOG-08 | Like / un-like toggle | `isLiked` inverts | P |
| TC-BLOG-09 | Anonymous cannot like | 401 | P |
| TC-BLOG-10 | User comments | 201 | P |
| TC-BLOG-11 | Empty comment rejected | 400 | P |
| TC-BLOG-12 | Comments publicly readable | 200 | P |
| TC-BLOG-13 | Comment on unknown post | 404 | P |
| TC-BLOG-14 | Cannot edit another author's post | 404 | P |
| TC-BLOG-15 | Cannot delete another author's post | 404 | P |
| TC-BLOG-16 | User cannot self-approve | Stays `pending` | P |
| TC-BLOG-17 | HTML body sanitised server-side | `<script>` stripped | **P** (fixed — allowlist sanitiser on write) |
| TC-BLOG-18 | Admin soft-delete removes it from public | 404 publicly | P |

## 9. TC-ADM — Admin panel content CRUD (API)

| ID | Test case | Expected | Result |
|----|-----------|----------|--------|
| TC-ADM-01 | Create a review | 201 | P |
| TC-ADM-02 | Created review appears in the list | Present | P |
| TC-ADM-03 | Update a review | Persisted | P |
| TC-ADM-04 | Delete a review | Removed | P |
| TC-ADM-05 | Create a resource | 201 | P |
| TC-ADM-06 | Update a resource | Persisted | P |
| TC-ADM-07 | Delete a resource | 200 | P |
| TC-ADM-08 | Create a reel (multipart) | 201 | P |
| TC-ADM-09 | Update a reel | Persisted | P |
| TC-ADM-10 | Delete a reel | 200 | P |
| TC-ADM-11 | Disallowed upload type rejected | 415 | P |
| TC-ADM-12 | Blog list search + pagination | `meta` correct | P |
| TC-ADM-13 | DB-outage behaviour | Fail loudly | **P** (fixed — 503, seed fallbacks removed) |
| TC-ADM-14 | Admin save sends credentials | Cookie attached | **F → fixed** — all 6 fetches omitted `credentials:'include'` |

## 10. TC-E2E — Browser end-to-end

| ID | Test case | Steps | Expected | Result |
|----|-----------|-------|----------|--------|
| TC-E2E-01 | Home page renders | Open `/` | Hero + sections render | P |
| TC-E2E-02 | Anonymous `/admin` is guarded | Open `/admin` logged out | Redirect to `/login` | P |
| TC-E2E-03 | Admin login via UI | Submit the login form | Signed in, redirected | P |
| TC-E2E-04 | Admin dashboard renders | Open `/admin` as admin | Dashboard visible | **F → fixed** — blank white screen, React hook-order crash |
| TC-E2E-05 | Reels tab | Click the tab | Live reel list | P |
| TC-E2E-06 | Resources tab | Click the tab | Resource list | P |
| TC-E2E-07 | Reviews tab | Click the tab | Review list | P |
| TC-E2E-08 | Blogs tab | Click the tab | Blog list | **P** (fixed — legacy duplicate table removed) |
| TC-E2E-09 | Blog Banner tab | Click the tab | Banner editor with 4 slots | P |
| TC-E2E-10 | Applications tab | Click the tab | Application table | P |
| TC-E2E-11 | Donations tab | Click the tab | Analytics + recent donations | P |
| TC-E2E-12 | Create content from the admin UI | Open "+ Add New", fill, save | Record persists after reload | **F → fixed** — the modal had no Save button at all |
| TC-E2E-13 | Application status change | Change the dropdown | PATCH 200, badge updates | **F → fixed** — also fired a stray POST → 404 |
| TC-E2E-14 | Stored XSS in the admin table | View the `<img onerror>` applicant | Rendered as text | P |
| TC-E2E-15 | Non-admin `/admin` is guarded | Open `/admin` as a user | Redirect to `/` | P |
| TC-E2E-16 | Donation form prefills for a signed-in donor | Open `/donate` | Name + email prefilled | P |
| TC-E2E-17 | Submit a donation | Click Donate | 201 + confirmation message | P |
| TC-E2E-18 | My Donations | Open `/my-donations` | Own donations, correct totals | P |
| TC-E2E-19 | Profile update | Change the name, save | 200, name updated | P |
| TC-E2E-20 | Public blog listing | Open `/blogs` | Approved posts, categories, featured | P |
| TC-E2E-21 | All public routes reachable | Visit all 12 routes | 200 | P |
| TC-E2E-22 | Unknown route shows a 404 page | Open `/this-page-does-not-exist` | 404 page | **P** (fixed — catch-all route + NotFound page) |
| TC-E2E-23 | Signed-in user visiting `/login` | Open `/login` while signed in | Redirect away | **P** (fixed — role-aware redirect) |
| TC-E2E-24 | Home page reel section | Open `/` | Admin-managed reels shown | **P** (fixed — public `GET /api/reels`) |

## 11. TC-DOCK — Docker & deployment

| ID | Test case | Expected | Result |
|----|-----------|----------|--------|
| TC-DOCK-01 | Server image builds | `docker build ./server` succeeds | see report |
| TC-DOCK-02 | Client image builds | `docker build ./client` succeeds | see report |
| TC-DOCK-03 | `.dockerignore` present | Secrets/`node_modules` excluded | **P** (fixed — client + server) |
| TC-DOCK-04 | Secrets not baked into the image | `.env` absent from image layers | **P** (fixed) |
| TC-DOCK-05 | Host `node_modules` not copied in | Linux-built deps only | **P** (fixed) |
| TC-DOCK-06 | Base image supported | Non-EOL Node | **P** (fixed — node:22-alpine) |
| TC-DOCK-07 | Uploads survive a restart | Volume mounted | **P** (fixed — named volume) |
| TC-DOCK-08 | Compose stack has a database | `mongo` service or external URI | **P** (fixed — mongo:7 with healthcheck) |
| TC-DOCK-09 | Client build receives `VITE_API_URL` | Bundle points at the API service | **P** (fixed — build arg) |
| TC-DOCK-10 | `CORS_ORIGINS` configured | Browser origins allowed | **P** in Compose (still set it for non-Docker deploys) |
| TC-DOCK-11 | JWT secrets configured | Set in the environment | **F** — absent from `server/.env`; production boot throws |
| TC-DOCK-12 | Compose file is current | No obsolete keys | **P** (fixed — `version:` removed) |
| TC-DOCK-13 | Healthchecks defined | `healthcheck` on services | **P** (fixed — all three services) |
| TC-DOCK-14 | Container runs as non-root | `USER node` | P (server) / nginx default (client) |

## 12. TC-STD — Code standards & maintainability

| ID | Check | Expected | Result |
|----|-------|----------|--------|
| TC-STD-01 | Server type-checks | `tsc --noEmit` clean | P |
| TC-STD-02 | Client type-checks | `tsc --noEmit` clean | **F → fixed** — 4 errors blocked `npm run build` |
| TC-STD-03 | Server production build | `npm run build` succeeds | P |
| TC-STD-04 | Client production build | `npm run build` succeeds | **F → fixed** |
| TC-STD-05 | Linter configured | ESLint present | **F** — none |
| TC-STD-06 | Automated test suite | `npm test` exists | **P** (fixed — `npm test` runs this suite) |
| TC-STD-07 | CI pipeline | `.github/workflows` | **F** — none |
| TC-STD-08 | No hard-coded API origins | All calls via `API_BASE` | **P** (fixed — 3 call sites) |
| TC-STD-09 | Dead code / always-true branches | None | **P** (fixed — always-true branch removed) |
| TC-STD-10 | Bundle size | Code-split | **W** — single 1.75 MB chunk (506 kB gzip) |
| TC-STD-11 | Component size | Reasonable | **W** — `GetInvolved.tsx` 1217 lines, `AdminDashboard.tsx` ~1210 |
| TC-STD-12 | Seed data duplicated | Single source | **W** — reels/resources/reviews/blogs duplicated in server route + client page |
| TC-STD-13 | `any` usage | Minimal | **W** — 39 `: any` + 23 `as any` |
| TC-STD-14 | Failed writes reported to the user | Error surfaced | **P** (fixed — describeFailure on save and delete) |

## 13. TC-FIX — Regression cover for the fixed defects

These pin the fixes in place. Each one fails again if the defect is reintroduced.

| ID | Test case | Guards against | Result |
|----|-----------|----------------|--------|
| TC-FIX-01 | Public `GET /api/reels` serves the home page carousel | Public pages calling admin-only endpoints | P |
| TC-FIX-02 | Public `GET /api/reviews` readable without a session | Same | P |
| TC-FIX-03 | Public `GET /api/resources` readable without a session | Same | P |
| TC-FIX-04 | Public content endpoints cap the page size | Unbounded public list dumps | P |
| TC-FIX-05 | Blog content is sanitised — `<script>`, `onerror=` and `javascript:` all stripped, safe markup kept | Stored XSS via the rich-text body | P |
| TC-FIX-06 | Signup rejects a password below the minimum | No password policy | P |
| TC-FIX-07 | Signup rejects a malformed email | No email validation | P |
| TC-FIX-08 | Newsletter rejects a malformed email | Same | P |
| TC-FIX-09 | Newsletter sits behind the write limiter | Unthrottled public write endpoint | P |
| TC-FIX-10 | Admin routes return 503 when the DB is down, with no seed fallbacks | An outage looking like healthy data | P |
| TC-FIX-11 | Blog upload uses the hardened shared uploader | A bare `multer()` with no size or MIME limit | P |
| TC-FIX-12 | Client has a catch-all 404 route | Unknown URLs rendering an empty page | P |
| TC-FIX-13 | Home carousel no longer calls `/api/admin/reels` | Regression of TC-E2E-24 | P |
| TC-FIX-14 | No hard-coded API origins anywhere in client source | `localhost:5000` shipped to production | P |
| TC-FIX-15 | Admin save reports real failures, no always-true branch | Silent data loss behind a success toast | P |
| TC-FIX-16 | `.dockerignore` excludes `node_modules` and `.env` in both packages | Secrets in image layers; broken native deps | P |
| TC-FIX-17 | Compose defines mongo, an uploads volume, `VITE_API_URL` and JWT secrets, with no obsolete `version:` | An unrunnable stack and lost uploads | P |
| TC-FIX-18 | Both Dockerfiles are on a supported Node release | Shipping on end-of-life Node 18 | P |

## 14. Known open items

| Item | Why it is still open |
|------|----------------------|
| TC-AUTH-04 — `sahil@gmail.com` login | The account exists but the supplied password is not its password. There is no admin password-reset endpoint and the repo has no database credentials, so this cannot be fixed from code — reset it directly, then re-run. |
| TC-DON-12 / TC-DON-13 — payments | No gateway is integrated, so donations never leave `pending` and the webhook has no signature to verify. This is a product decision, not a defect. |
| TC-AUTH-10b — same-second refresh | The JWT `iat` has whole-second resolution, so refreshing twice within a second re-issues an identical token. Cosmetic. |
| TC-SEC-12 — production error bodies | The error handler strips stack traces when `NODE_ENV=production`; verify once on the real production build. |
| TC-STD-10 — bundle size | Still a single 1.75 MB chunk. Code-splitting the admin routes is a refactor, deliberately left out of the fix pass. |
| TC-STD-11 / TC-STD-13 — component size and `any` usage | `GetInvolved.tsx` and `AdminDashboard.tsx` remain large, and the `any` count is unchanged. Restructuring risks regressions the tests would not catch. |
| TC-STD-05 / TC-STD-07 — linter and CI | No ESLint config or pipeline yet. `npm test` and `npm run typecheck` now exist and are what CI should run. |
