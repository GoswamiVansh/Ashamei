# Admin and production regression test cases

This catalog records the earlier 152-case admin acceptance pass. The suite has since expanded to **295 passing cases**, including direct admin publication, password recovery, performance, accessibility and image variants. Run `npm test` to discover every current `*.test.cjs` suite; use `artifacts/full-suite.xml` for the current executable case names and outcomes. Admin-created stories publish immediately unless saved as drafts; review requirements below continue to apply to ordinary member submissions.

Prepared: 13 October 2026. This catalog describes executable assertions, not a claim that every possible production scenario has been tested. The final execution report and browser evidence are recorded separately.

## Execution and evidence

Run from the repository root:

```powershell
npm test
npm run test:admin
```

Both commands build the server first. `npm test` discovers all nine suites; `npm run test:admin` selects the four `admin-*.test.cjs` suites (107 cases). To select one compiled-backend suite manually, build first and run `node --test tests/<suite>.test.cjs`.

Node's test runner prints each case name, outcome, and timing. The runner also writes per-case JUnit evidence to `tests/artifacts/full-suite.xml` or `tests/artifacts/admin-suite.xml`. Each JUnit `testcase` records the source file, executable name and duration; failures/errors/skips are explicit elements. For the older suites without embedded IDs, the IDs below are documentation references; the exact test name identifies the executable case.

| Suite | Cases | Method | Final combined result |
| --- | ---: | --- | --- |
| `admin-actions.test.cjs` | 45 | Real HTTP API, isolated MongoDB, disposable uploads; response, database, and file assertions | PASS — 45/45 |
| `admin-settings.test.cjs` | 26 | Real HTTP API, isolated MongoDB and uploads; cookies, database, public reads, and file cleanup | PASS — 26/26 |
| `admin-ui.test.cjs` | 28 | Actual component code with controlled React hooks/fetch responses; handler, rendered state, and payload assertions | PASS — 28/28 |
| `admin-donations.test.cjs` | 8 | Real HTTP API and isolated MongoDB; disabled routes, financial side-effect checks, enquiry privacy | PASS — 8/8 |
| `production.test.cjs` | 22 | Real HTTP API and isolated MongoDB/uploads | PASS — 22/22 |
| `blog-attachments.test.cjs` | 6 | Real upload/download HTTP handlers and temporary files; model lookup stub | PASS — 6/6 |
| `client-auth.test.cjs` | 4 | Actual API wrapper with controlled fetch responses | PASS — 4/4 |
| `db-recovery.test.cjs` | 7 | Actual database lifecycle code with controlled Mongo connection events/timers | PASS — 7/7 |
| `dev-proxy.test.cjs` | 6 | Actual frontend/Vite configuration and proxy hook with controlled environment/request objects | PASS — 6/6 |

Final combined evidence verified on 13 October 2026: `tests/artifacts/full-suite.xml` is complete and contains **152 test cases, 0 failures, 0 errors and 0 skipped cases**. Every case cataloged below passed in that run. Source-file grouping in the XML matches the nine counts above.

API fixtures create synthetic accounts, fresh session secrets, a separate Mongo process/database, and temporary upload folders. Cleanup checks the generated directory before removing it. No case needs real administrator credentials. UI handler tests do not replace browser interaction tests, and model/timer stubs do not verify a deployed database or reverse proxy.

Cases below are grouped by executable file. The procedure and expected result state what the automated assertions verify. An HTTP status is a response assertion; “persisted” means a subsequent API read or direct test-database read verifies the saved value.

## Admin content API — `admin-actions.test.cjs`

For A01–A19, call the indicated route once without authentication and once as an authenticated ordinary user. Expected for each: anonymous request returns **401**, ordinary user returns **403**. Mutations must be rejected before content changes or upload handling. `:id`/`:blogId` are valid-format test identifiers.

| ID | Route/action |
| --- | --- |
| ADM-API-A01 | GET `/admin/reels` — list reels |
| ADM-API-A02 | POST `/admin/reels` — create reel |
| ADM-API-A03 | PUT `/admin/reels/:id` — edit reel |
| ADM-API-A04 | DELETE `/admin/reels/:id` — delete reel |
| ADM-API-A05 | GET `/admin/resources` — list resources |
| ADM-API-A06 | POST `/admin/resources` — create resource |
| ADM-API-A07 | PUT `/admin/resources/:id` — edit resource |
| ADM-API-A08 | DELETE `/admin/resources/:id` — delete resource |
| ADM-API-A09 | GET `/admin/reviews` — list reviews |
| ADM-API-A10 | POST `/admin/reviews` — create review |
| ADM-API-A11 | PUT `/admin/reviews/:id` — edit review |
| ADM-API-A12 | DELETE `/admin/reviews/:id` — delete review |
| ADM-API-A13 | GET `/admin/blogs` — list submissions |
| ADM-API-A14 | POST `/admin/blogs` — create story |
| ADM-API-A15 | PUT `/admin/blogs/:id` — edit story |
| ADM-API-A16 | DELETE `/admin/blogs/:id` — soft-delete story |
| ADM-API-A17 | PATCH `/admin/blogs/:id` — moderate/feature story |
| ADM-API-A18 | POST `/admin/blogs/:blogId/comment` — add admin comment |
| ADM-API-A19 | GET `/admin/blogs/:blogId/attachments/:key` — review private PDF |

| ID / test name | Procedure | Expected result |
| --- | --- | --- |
| ADM-API-C1 — Reels create/list/edit/delete and public persistence | Create a reel, list it as admin/public, edit title while injecting protected/unknown fields, delete, repeat delete. | 201/200 responses; visible title changes; ID/creation time unchanged; unknown field absent; public record disappears; repeated delete 404. |
| ADM-API-C2 — Resources create/list/edit/delete and public persistence | Repeat C1 for a report resource. | Same CRUD/persistence and protected-field guarantees. |
| ADM-API-C3 — Reviews create/list/edit/delete and public persistence | Repeat C1 for a review, editing reviewer name. | Same CRUD/persistence and protected-field guarantees. |
| ADM-API-V1 — Reels missing/blank fields and invalid/missing IDs | Create without title or with spaces; update title to empty/spaces/null; edit/delete malformed and nonexistent IDs. | Invalid text/IDs 400; missing records 404. |
| ADM-API-V2 — Resources missing/blank fields and invalid/missing IDs | Repeat V1 for resource title. | Invalid text/IDs 400; missing records 404. |
| ADM-API-V3 — Reviews missing/blank fields and invalid/missing IDs | Repeat V1 for reviewer name and required create fields. | Invalid text/IDs 400; missing records 404. |
| ADM-API-V4 — Invalid ratings never silently become a five-star review | Create with 0, -1, 6, nonnumeric text, empty text, null; also omit rating. | Invalid ratings 400; only omitted rating receives default 5. |
| ADM-API-V5 — Every resource type, filtering, invalid enum | Create media, award, financial, annual report, policy, and blog resources; read each type filter; create/update unknown type. | Correct records returned for each filter; unknown type 400. |
| ADM-API-V6 — Unsafe links rejected for every editable media field | Try JavaScript URLs on create and data URLs on update for reel thumbnail/video/external link, resource external/document link, and review avatar. | Every unsafe URL rejected with 400. |
| ADM-API-B1 — Create sanitization, slug, author/counter protection | Create HTML with script/unsafe link, requested approved/featured state, foreign author, fake counters and tags; create same title again. | Sanitized content; generated unique slug; session author; pending/unfeatured state; zero counters; parsed tags; pending story not public. |
| ADM-API-B2 — Drafts in admin list, private publicly | Create a draft; load default admin list and public detail. | Draft present in admin list; public detail 404. |
| ADM-API-B3 — Approve, feature/unfeature, unpublish, reject, republish | Approve/feature a story, unfeature, transition through draft/rejected/pending, then approve again. | Approval time recorded; featured filter reflects toggles; nonapproved details 404; republished story readable. |
| ADM-API-B4 — PUT editing preserves immutable fields and sanitizes HTML | Edit title/content/tags while sending another author, ID, counters and creation time. | Editable fields saved; event-handler HTML removed; author/identity/counters/time unchanged. |
| ADM-API-B5 — Soft deletion and deleted filter | Approve then delete story; inspect public/default admin/deleted admin views. | Public 404; absent from default admin list; present under deleted filter. |
| ADM-API-B6 — Search, filters and pagination | Combine literal regex-looking search text with category/status/tags/pillar/featured filters; request unmatched tags, two pages, and bounded pagination. | Exact matching story; empty unmatched result; nonoverlapping pages; page minimum 1 and limit maximum 50. |
| ADM-API-B7 — Required text, types, statuses, IDs, slug conflicts | Create numeric/blank titles; update invalid status/empty title/duplicate slug; PUT/PATCH/DELETE invalid and nonexistent IDs. | Validation 400; duplicate slug 409; missing records 404. |
| ADM-API-B8 — Malformed multipart record is rejected | PUT broken JSON and POST JSON `null` inside the editor's `data` field. | 400 instead of reporting a successful save. |
| ADM-API-B9 — Admin comment author/counter and public visibility | Approve story; post padded comment with forged user ID; read record and public comments. | Comment trimmed, attributed to admin, visible publicly; counter incremented once. |
| ADM-API-B10 — Comment type/length/existence validation | Post empty/spaces/numeric/object/5,001-character comments; use missing and malformed story IDs. | 400/404 as appropriate; no comment rows or counter increments. |
| ADM-API-U1 — Valid reel upload and replacement | Upload PNG thumbnail and MP4-signature video with hostile original filename; replace thumbnail and external link. | Canonical safe filenames; file exists; thumbnail changes; video preserved; link saved. |
| ADM-API-U2 — Reel field-specific media validation | Upload a PDF as thumbnail and PNG as video. | Both requests 400. |
| ADM-API-U3 — Reel forged/unsupported/oversized/excess uploads | Submit fake PNG, SVG, video beyond configured 1 MB test cap, and duplicate thumbnail field. | Signature/type failures 415; limit/count failures 413. |
| ADM-API-U4 — Blog multipart/PDF privacy and removal | Create cover+PDF; download pending as anonymous/admin; approve/download publicly; retain PDF/add another; try unknown retention key; remove all. | Pending PDF private; admin gets identical bytes and download/nosniff headers; approved PDF public; cover retained; invalid key 400; removed attachment routes 404. |
| ADM-API-U5 — Blog invalid signatures/formats | Upload forged cover, forged PDF, and image in PDF slot. | Each request 415. |
| ADM-API-U6 — Admin cover preserve/remove/replace | Create cover; save with omitted/false removal flag; send nonboolean flags; remove; upload replacement while requesting removal; reread database. | Preserve by default; invalid flag 400 without changes; removal persists null; new upload takes precedence and persists. |
| ADM-API-U7 — Owner cover preserve/remove/replace | Repeat U6 using ordinary user's own story routes. | Same persisted cover behavior under owner authentication. |

## Banner, applications and admin account — `admin-settings.test.cjs`

All cases use actual HTTP handlers and test Mongo records. File cases also compare the upload directory before/after rejected requests.

| ID / test name | Procedure | Expected result |
| --- | --- | --- |
| ADM-SET-001 — Public defaults and empty applications | Read banner without stored settings and applications as admin. | Four shipped banner URLs; empty application list. |
| ADM-SET-002 — Banner/application authorization | As anonymous/user, update/reset banner, list/change applications, and upload banner image. | 401/403; no banner row or uploaded files. |
| ADM-SET-003 — Banner CSRF verification | Admin updates/resets banner without verification header. | 403; no settings created. |
| ADM-SET-004 — Four URLs and partial update | Save all slots, replace one padded URL while injecting key/role, then read publicly. | URL trimmed; other slots preserved; single canonical settings record. |
| ADM-SET-005 — Empty/unsupported banner payload | Submit empty object, unknown-only field, blank URL, array, and number. | 400; previous settings unchanged. |
| ADM-SET-006 — Dangerous image URLs | Mix JavaScript/data/protocol-relative/traversal URL with a valid changed field. | Entire update rejected with 400; no partial save. |
| ADM-SET-007 — Upload every image slot | Upload four PNGs with path-like HTML filenames and conflicting URL field; fetch saved URLs. | Four unique safe PNG paths; upload takes precedence; original bytes, PNG content type and nosniff preserved. |
| ADM-SET-008 — PDF/SVG/forged images | Submit PDF, SVG, and HTML declared as PNG. | 415; no orphan uploads; previous settings unchanged. |
| ADM-SET-009 — Correct image-size message | Upload image exceeding banner's 5 MB cap. | 413 mentioning 5 MB; no leftover file. |
| ADM-SET-010 — Unexpected/duplicate slots | Upload unknown field and duplicate main-image field. | 413; saved data/files unchanged. |
| ADM-SET-011 — Multipart validation cleanup | Upload valid image with another slot's unsafe URL. | 400; uploaded file removed; previous settings retained. |
| ADM-SET-012 — Reset defaults repeatedly | Reset banner twice, read public settings and row count. | All defaults restored each time; one settings record. |
| ADM-SET-013 — All five application pillars | Submit Health, Education, Livelihood, Financial Assistance, Other while requesting Approved and forged creation time. | 201; all Pending with server time and correct pillar; all listed. |
| ADM-SET-014 — Application validation | Submit blank required fields, invalid email, object name, oversized description, invalid pillar. | 400; application count unchanged. |
| ADM-SET-015 — Application fields and sorting | List five submitted records and compare fields/timestamps. | Submitted data complete; newest first. |
| ADM-SET-016 — Every status transition | Exercise all 16 pairs among Pending/Reviewed/Approved/Rejected, including repeat-current; inject changed name/email. | Each status persists; identity fields unchanged; update time valid. |
| ADM-SET-017 — Invalid status leaves record unchanged | Send lowercase/unknown/empty/null/array/operator-object/missing status. | 400; previous status retained. |
| ADM-SET-018 — Application IDs and CSRF | Update malformed ID, absent record, and valid record without verification header. | 400, 404, and 403 respectively. |
| ADM-SET-019 — Admin login and cookies | Log in with padded uppercase email; inspect response/cookies and current user. | Correct admin identity; no password; two HttpOnly SameSite=Lax cookies. |
| ADM-SET-020 — Profile allowlist and persistence | Change name/avatar while injecting role/email/ID; log in from fresh session. | Trimmed new name/avatar persist; protected identity/role unchanged. |
| ADM-SET-021 — Invalid profile/password atomicity | Send invalid name/avatar, wrong/missing current password and short/oversized new password alongside a name change. | 400; name/avatar remain unchanged. |
| ADM-SET-022 — Avatar upload and forgery | Upload valid avatar; attempt forged PNG; reload profile. | Safe persisted avatar path; forgery 415 without file leak or profile overwrite. |
| ADM-SET-023 — Expired access recovery | Replace access cookie with expired test token; access protected route; refresh; retry. | Initial 401, refresh 200, protected action 200. |
| ADM-SET-024 — Immediate admin demotion | Change test user's DB role to user while retaining cookies; attempt banner/application operations. | All operations 403 immediately. |
| ADM-SET-025 — Password change revokes other sessions | Create second/copy sessions; change password; use prior sessions and old/new passwords. | Old access/refresh tokens 401; current/fresh new-password sessions work; old password fails. |
| ADM-SET-026 — Logout revocation and repeat logout | Copy cookies; log out; use copied access/refresh; repeat logout. | Both cookies cleared; copied sessions 401; repeated logout 200. |

## Admin UI state and requests — `admin-ui.test.cjs`

Method: execute actual TSX component handlers with controlled hooks, response promises, and JSX-tree inspection. These assertions cover request/state logic; they do not claim layout, real browser focus, native dialogs, or actual network coverage.

| ID / test name | Procedure | Expected result |
| --- | --- | --- |
| UI-01 — Clear reel link; block duplicate save | Clear link, invoke submit twice before response, attempt cancel, then resolve save. | One PUT with explicit empty link; fields disabled; dialog stays during save then closes on success. |
| UI-02 — Uploaded reel to external link | Edit an uploaded reel and enter external link. | Request clears previous video URL and includes new external link. |
| UI-03 — Every resource field saved | Fill all eight visible resource fields and submit. | JSON contains exact title/type/year/source/category/summary/external/document values. |
| UI-04 — All five review ratings | Inspect selector, choose one star, submit review. | Options 5/4/3/2/1 present; saved rating is numeric 1. |
| UI-05 — Cancelled/failed deletion | Cancel delete; separately return 503 for confirmed delete. | Cancel sends no DELETE; failure keeps record visible and shows error. |
| UI-06 — Dashboard outage and retry | Return 503 for initial load, then restore API and retry. | Visible load error; add disabled; retry restores record and add control. |
| UI-07 — Independent application saves | Start updates on two rows; succeed first, fail second. | Both disabled while pending; each settles independently; first uses confirmed status, second retains prior status and error. |
| UI-08 — Application load retry | Fail application fetch, then return empty success on Retry. | Error becomes honest empty-list state. |
| UI-09 — Banner outage prevents writes | Fail banner load, inspect controls, then retry successfully. | Unavailable state; URL/reset disabled until successful read. |
| UI-10 — Banner client validation | Enter JavaScript URL and choose image beyond 5 MB. | No write request; actionable URL/size notices. |
| UI-11 — URL overrides pending upload; duplicate guard | Pick file, replace with pasted URL, invoke save twice before response. | One PUT containing URL; successful response clears dirty state. |
| UI-12 — Cancel reset/discard field | Edit banner URL, cancel reset, then discard that field. | Cancel preserves draft; discard clears dirty state; no write request. |
| UI-13 — Story search resets pagination and includes drafts | Go to page two, enter a search, inspect request query. | Page resets to 1; search sent; draft status included. |
| UI-14 — Ignore stale story search response | Delay old search, complete newer search, then resolve old response. | New results remain visible; stale results do not replace them. |
| UI-15 — Safe excerpt preview and uploaded cover URL | Open preview with HTML-looking excerpt and relative uploaded image path. | Excerpt rendered as text; image resolves through media helper; attachment component receives admin mode. |
| UI-16 — Feature duplicate guard and failed moderation | Invoke feature twice before response; separately fail approval with 403. | One PATCH; feature state changes after success; failed approval shows error and stays pending. |
| UI-17 — Approve and unpublish status requests | Approve preview, then unpublish to draft; inspect multipart JSON. | Statuses approved/draft sent; preview actions reflect each transition. |
| UI-18 — Delete last story on final page | Navigate to page two containing final record, delete it, settle refreshed list. | Returns to previous page; total decremented correctly; preview closes. |
| UI-19 — Cancel story deletion | Open approved story, cancel delete confirmation. | No mutation; preview stays open. |
| UI-20 — Preserve editor metadata and admin return route | Edit existing admin story with metadata/PDF, save as draft; inspect request/navigation/back link. | Admin PUT retains content, metadata and attachment key; returns to admin blogs tab. |
| UI-21 — Existing cover removal flag | Remove cover in editor and save. | Multipart record includes boolean removal flag; no replacement file uploaded. |
| UI-22 — Duplicate draft save | Invoke draft save twice before resolving response. | One request; save disabled while pending. |
| UI-23 — Visually empty rich text | Open story with empty paragraph/break markup; inspect/call save. | Draft/review buttons disabled; no request. |
| UI-24 — Admin PDF request and original filename | Click an admin attachment download; resolve PDF bytes and inspect generated download. | Correct admin API route with encoded key; one blob download using original filename; button reenabled. Session-refresh behavior of the shared request wrapper is separately covered by AUTH-01. |
| UI-25 — Duplicate download guard and progress | Click twice while response is pending, then resolve PDF. | One request/download; button disabled and aria-busy with progress text until completion. |
| UI-26 — Download failure, accessible error and retry | Return 404 to public attachment request, then retry with valid PDF. | No error body saved; linked alert visible; retry succeeds and clears error. |
| UI-27 — Expired/unauthorized download response | Return 401 and 403 from admin attachment request. | No file saved; sign-in/permission message appropriate to status; button available again. |
| UI-28 — Invalid successful download bodies | Return HTTP 200 with HTML blob or empty PDF blob. | No download; invalid-PDF error displayed. |

## General production regression — `production.test.cjs`

The following documentation IDs correspond to the test names in source order. Method: real HTTP API with disposable MongoDB, cookies and uploads.

| ID / executable test name | Procedure | Expected result |
| --- | --- | --- |
| PROD-01 — health, readiness and security headers | GET readiness with connected test DB; inspect headers. | 200; nosniff; no Express version header. |
| PROD-02 — browser writes require CSRF header and allowed origin | POST login without header and with disallowed origin. | Both 403. |
| PROD-03 — signup cannot grant admin and never returns password | Sign up while requesting admin role. | 201; ordinary user; no password; access/refresh cookies with HttpOnly. |
| PROD-04 — invalid, short and bcrypt-truncated passwords are rejected | Sign up with short, 73-byte ASCII and multibyte over-limit passwords. | Each 400. |
| PROD-05 — duplicate signup returns a client error | Repeat existing email with different casing. | 400. |
| PROD-06 — user and admin can log in with normalized emails | Log in both roles using whitespace/case variants. | 200; admin role returned correctly. |
| PROD-07 — wrong credentials and query operator injection fail | Try wrong password and object-valued email. | 401 and 400 respectively. |
| PROD-08 — anonymous and regular users cannot access any admin collection | Read nine content/submission collections under anonymous/user/admin sessions. | 401/403/200 respectively. |
| PROD-09 — expired access token is recoverable using refresh cookie | Expire user access token; read profile, refresh, reread. | 401 then successful refresh/profile; identity intact and no password. |
| PROD-10 — admin creates, edits, publishes and deletes content with persistent public results | CRUD reel/resource/review and check public reads after edit/delete. | Saved edits public; deletions absent. |
| PROD-11 — invalid admin updates and IDs return client errors | Set review rating 99 and update malformed ID. | 400. |
| PROD-12 — user posts stay private and rich text is sanitized | Submit unsafe HTML while requesting approved; probe lists/status-query variants/detail/comments/like. | Stored pending and sanitized; no public exposure; interactions/details 404. |
| PROD-13 — admin approval is visible publicly and invalid status is rejected | Approve pending story, read publicly, then send invalid status. | Public 200; invalid update 400. |
| PROD-14 — another user cannot edit or delete someone else’s story | Sign in as second user and PUT/DELETE first user's story. | Both 404. |
| PROD-15 — legacy stored HTML is sanitized for public, author and admin readers | Insert unsafe legacy record directly; read public/owner/admin lists and detail. | Script/event-handler content absent from every response. |
| PROD-16 — likes toggle consistently and comments persist | Like then unlike story; post comment; read comments. | Like counts 1 then 0; one comment saved. |
| PROD-17 — banner uploads persist and reject disguised HTML and oversized files | Save PNG, read banner, submit forged/6 MB images, reset. | Safe path persists; failures 415/413; reset succeeds. |
| PROD-18 — public forms accept valid input, protect submissions, reject invalid email | Submit contact/volunteer/partnership/CSR fixtures and invalid-email variants; subscribe newsletter. | Valid 201; invalid emails 400. Submission-read protection is also covered by PROD-08. |
| PROD-19 — profile edits do not grant roles and password change revokes older sessions | Inject admin role during profile change; change password with two sessions. | User role preserved; old access/refresh 401; current session works. |
| PROD-20 — removing admin access takes effect without waiting for token expiry | Demote test admin in DB and access admin reels. | 403 immediately. |
| PROD-21 — logout revokes copied access and refresh cookies | Copy user cookies, log out, reuse copies. | Cookie jar cleared; copied access/refresh both 401. |
| PROD-22 — unconfigured payments do not acknowledge payment processing | POST payment webhook without provider setup. | 503. |

## Story attachment handlers — `blog-attachments.test.cjs`

Method: real multipart parsing/files/download responses with a controlled blog lookup. The admin download handler is mounted directly in this fixture; authorization coverage comes from ADM-API-A19, not this fixture.

| ID / executable test name | Procedure | Expected result |
| --- | --- | --- |
| ATT-01 — upload preserves cover image and two independent PDF attachments | Upload two PDFs and PNG cover; inspect metadata and saved bytes. | Two separate attachment entries, cover URL, original filename and identical PDF bytes. |
| ATT-02 — editing preserves existing PDFs by default and supports removing selected PDFs | Omit retention keys, retain one, retain none, then supply unrelated key. | Preserve two/retain one/remove all; unrelated key throws validation error. |
| ATT-03 — rejects fake PDFs, non-PDF files, too many files and oversized files | Submit fake PDF, text file, five PDFs, and >10 MB PDF. | Fixture returns 415 for type/count errors and 413 for size. |
| ATT-04 — total attachment limit includes retained PDFs | Keep two PDFs while adding three. | 400 with four-PDF limit message. |
| ATT-05 — published PDF downloads preserve bytes and send attachment headers | Download approved attachment. | 200, PDF content type, attachment filename, identical bytes. |
| ATT-06 — unpublished PDFs are private, available to admin review, and cannot bypass via static URL | Mark pending; try public/admin/static paths; probe unknown key/invalid ID. | Public/static 404; admin handler 200; invalid probes 404. |

## Client session handling — `client-auth.test.cjs`

Method: execute the actual `apiFetch` implementation with controlled fetch responses and inspect request count/options and dispatched events.

| ID / executable test name | Procedure | Expected result |
| --- | --- | --- |
| AUTH-01 — simultaneous expired requests share one refresh and preserve multipart body on retry | Return 401 to two concurrent writes until refresh succeeds. | One shared refresh; both retry successfully; original FormData, credentials and verification header preserved. |
| AUTH-02 — invalid login is not retried and does not trigger refresh | Return 401 to login. | One request; no refresh or expiry event. |
| AUTH-03 — a rejected refresh clears the UI session without retrying a write | Return 401 to protected write and refresh. | Two requests total; one auth-expired event; original write not repeated. |
| AUTH-04 — server failures are not retried as writes or treated as logout | Return 503 to admin write. | One request; no session-expiry event. |

## Database connection recovery — `db-recovery.test.cjs`

Method: execute actual connection lifecycle code with a stub connection, deferred promises and fake timers. No real database outage is induced by this suite.

| ID / executable test name | Procedure | Expected result |
| --- | --- | --- |
| DB-01 — a failed development startup recovers when MongoDB becomes available | Fail initial connect, execute scheduled retry successfully. | Disconnected then connected; one listener per connection event; retry timer cleared. |
| DB-02 — repeated failures retry sequentially and concurrent callers share an attempt | Fail twice; hold next attempt; call connect concurrently; resolve. | Shared promise; peak one connection attempt; connected without extra timer. |
| DB-03 — an explicit retry replaces its pending timer without scheduling a second connection | Fail startup; explicitly reconnect before timer fires; call again after success. | Pending timer removed; established connection reused; no extra attempt. |
| DB-04 — shutdown cancels a pending retry and prevents reconnection | Fail startup, shut down, call connect again. | Timer cleared; no new attempt; disconnected. |
| DB-05 — shutdown waits for an in-flight retry that succeeds | Start deferred retry, call shutdown, then resolve connection. | Shutdown waits, closes resulting connection once, schedules no retry. |
| DB-06 — shutdown waits for an in-flight retry that fails | Repeat DB-05 but reject deferred connection. | Shutdown waits, no unnecessary close, no retry or subsequent reconnect. |
| DB-07 — production startup fails without scheduling background retries | Fail production connection attempt. | Startup rejects with database-required error; one attempt, no background timer. |

## Disabled payments and enquiry reads — `admin-donations.test.cjs`

Method: actual mounted HTTP routes with isolated MongoDB. A synthetic donation is inserted directly only to prove that disabled routes disclose and change nothing. These tests do not exercise a payment provider or an enabled donation-management interface.

| ID / test name | Procedure | Expected result |
| --- | --- | --- |
| ADM-DON-001 — Donation list and analytics enforce auth boundaries | GET donation list/analytics as anonymous, ordinary user and admin. | 401 for anon, 403 for user with no donor data leaked; 200 for admin. |
| ADM-DON-002 — Donor history/summary/recurring/detail require authentication | Probe donor route variants under anonymous and authenticated user. | 401 for anon with no donor data leaked; 200 for authenticated user. |
| ADM-DON-003 — Donation creation and mutation boundary | POST donation intent, attempt PUT, PATCH and DELETE mutations. | POST returns 201 with pending intent; arbitrary mutations 404; seeded record unchanged. |
| ADM-DON-004 — Unconfigured webhook and financial side effects | POST captured/failed/refund event shapes; reread donation and related collections. | 503, received=false, not-configured message; donation unchanged; no transaction/receipt/recurring records. |
| ADM-INQ-001 — Contact submissions complete, newest first, private | Submit two contacts, read as admin, then anonymous/user. | Complete fields; newest first; nonadmin 401/403 without personal data. |
| ADM-INQ-002 — Volunteer submissions complete, newest first, private | Submit two volunteer forms including interests/experience/availability; read under all roles. | Complete values/arrays, newest first; private from nonadmins. |
| ADM-INQ-003 — Partnership submissions complete, newest first, private | Submit two partnership forms including website/focus/scope; read under all roles. | Complete values/arrays, newest first; private from nonadmins. |
| ADM-INQ-004 — CSR submissions complete, newest first, private | Submit two CSR forms including company identifiers/budget/pillars; read under all roles. | Complete values/arrays, newest first; private from nonadmins. |

## Local frontend/API compatibility — `dev-proxy.test.cjs`

Method: execute actual frontend configuration and Vite proxy hook with controlled environment variables and request objects. These checks verify the local proxy rules; the real browser/Docker connection has separate browser evidence.

| ID / test name | Procedure | Expected result |
| --- | --- | --- |
| DEV-01 — Explicit same-origin API and media paths | Load development configuration with `/`, empty, and padded `/` API settings. | API base stays `/api`; upload URL stays `/uploads/cover.png`, independent of browser host/port. |
| DEV-02 — Production/default/external API compatibility | Load production default, development default, and explicitly configured external API origin. | Production remains same-origin; unconfigured development keeps localhost:5000; explicit origin is normalized and retained. |
| DEV-03 — Loopback Vite server and Docker proxy target | Load Vite development config with selected Docker API target. | Server binds 127.0.0.1 on configured port 5174; both `/api` and `/uploads` proxy to target. |
| DEV-04 — Same-origin localhost/127 across ports | Pass same-origin requests for localhost and 127.0.0.1 on ports 5174/5175 through proxy hook. | Origin normalized to target; cookies and existing verification header preserved; Docker CORS need not be widened. |
| DEV-05 — Foreign/mismatched/malformed origins denied | Send foreign, differing host/port/scheme, path-bearing, opaque and malformed origins. | 403 and not-allowed response; original Origin not rewritten into an allowed value. |
| DEV-06 — No synthetic verification header | Pass origin-less request through proxy. | Origin remains absent; proxy does not invent the CSRF verification header. |

## Interpretation and remaining environments

The suite exercises admin operations exposed by the current code. Read-only or intentionally disabled features must not be counted as working mutation flows. Actual browser execution, Docker startup/persistence, remote HTTPS/cookies, third-party services, accessibility auditing, load/soak testing, and backup restoration need their own explicit evidence. Do not infer those results from passing isolated tests.
