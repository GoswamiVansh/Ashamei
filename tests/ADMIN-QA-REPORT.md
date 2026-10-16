# Admin acceptance and regression report

Later performance and direct-publication verification: **295/295 automated tests passed** on 13 October 2026. Administrators now publish their stories immediately; ordinary member submissions retain moderation. The earlier 152-case results below are historical. Current per-case evidence is in `artifacts/full-suite.xml`; measured desktop/mobile results and browser evidence are in `artifacts/performance/verification-report.html`.

Run date: **13 October 2026**. Scope: the currently enabled administrator controls, their API permissions, user/admin authentication, content persistence, invalid input, media handling, and Docker operation.

## Result

- **152 automated cases passed**, zero failures, zero skipped. Final combined run took 9.5 seconds after server compilation.
- **31 browser acceptance scenarios passed** against the production frontend bundle and real API, using disposable MongoDB and upload storage.
- Client and server TypeScript checks/builds passed. Docker images built successfully; all services became healthy.
- Isolated Docker smoke passed through nginx: admin bootstrap/login, user signup/login/logout, permission denial, content editing, uploads, and persistence of data, sessions and media after restarting all containers.
- The existing local Docker app was rebuilt with the fixes; persistent database and upload volumes were retained.

Detailed executable procedures and expected outcomes: [ADMIN-TEST-CASES.md](ADMIN-TEST-CASES.md). Per-case actual results and timings: [full-suite.xml](artifacts/full-suite.xml). Browser observations: [admin-browser-results.json](artifacts/admin-browser-results.json). Docker evidence: [docker-qa-results.txt](artifacts/docker-qa-results.txt). Artifacts are intentionally ignored by Git and remain on this workstation.

## Scope and test isolation

The automated suite uses fresh synthetic users, generated secrets, isolated MongoDB processes and temporary upload directories. Browser tests used `http://127.0.0.1:5180` with a 20-second access-token lifetime so idle-session failures were exercised. Docker smoke used the separate `ashamei-qa` Compose project on port 18080, then removed that project's containers and volumes. Real user passwords and real content were not used for mutation tests.

The automated cases include 45 admin content API cases, 26 settings/auth/application cases, 28 component action cases, 8 disabled-payment/enquiry cases, 39 existing production/auth/upload/database cases, and 6 development proxy cases. Component action tests execute application handlers with controlled hooks and responses; they are not browser tests. Database recovery tests control connection events/timers; they are not a database failover exercise.

## Defects corrected and retested

| Area | Defect found | Correction and evidence |
| --- | --- | --- |
| Required content and IDs | Blank fields, malformed multipart JSON, invalid enums and bad IDs could yield misleading success or server errors. | Reject invalid requests with appropriate 4xx responses; verify existing records remain unchanged. ADM-API-V/B cases. |
| Review ratings | Invalid ratings could silently become five stars; the editor did not offer one/two-star ratings. | Validate range and expose all five choices. API and browser review cases. |
| Reel editing | Clearing a link or switching between an uploaded video and a link could retain the old source. | Explicitly clear the old value and persist the selected source. UI-01/02 and browser BR-05. |
| Resource editing | URL fields could not be maintained through the form. | Added editable external/document URLs and verified all saved fields. UI-03 and BR-07/08. |
| Story moderation | Drafts were missing from the default list; searches could stay on an empty later page or display an older response; deletion totals could be stale. | Include drafts, reset pagination, ignore stale responses and refresh totals. API B2/B5/B6; UI-13/14/18. |
| Story editor | Saving as admin returned to the wrong destination; cover removal only changed the preview; empty rich text and repeated saves were accepted by handlers. | Return to moderation; persist an explicit cover-removal flag; validate meaningful content and guard duplicate requests. UI-20 through UI-23, API U6/U7 and BR-17/24/26. |
| Story preview | Excerpt fallback used an HTML injection path; uploaded cover paths were not consistently resolved. | Render excerpts as text and resolve media URLs. UI-15. |
| Private PDF download | A direct download link bypassed session refresh after the access cookie expired. | Download through the authenticated API wrapper, preserve filename, show progress/errors, reject non-PDF responses, prevent duplicate clicks. UI-24 through UI-28 and BR-30; downloaded bytes matched the uploaded fixture. |
| Upload validation | Reel fields could receive the wrong media type; small upload limits reported the wrong size. | Validate media by field and report the actual limit. API U1–U5 and settings 007–011/022. |
| Banner editing | Failed initial loads could expose editable defaults; file/URL changes and reset/discard handling were inconsistent. | Block edits until load succeeds, offer retry, save the latest selected source, and guard duplicate actions. Settings tests, UI-09 through UI-12, BR-19/20. |
| Application management | Invalid pillars returned a server error; status requests/loading failures needed clearer handling. | Return 400 for invalid pillars; show retry/error states and use confirmed server statuses with per-row request guards. Settings 013–018, UI-07/08 and BR-21. |
| Local development login | The user's 127.0.0.1:5175 address called localhost:8080 directly and was rejected by production CORS. | Use a loopback-only same-origin Vite proxy; reject foreign/mismatched origins, preserve CSRF checks and production defaults. DEV-01–06 and BR-31. |
| Interaction/accessibility | Some forms, preview controls and compact mobile actions lacked useful accessible names. | Added labels, dialog semantics, a mobile New Post label and keyboard-accessible cover upload controls. Browser mobile and component checks. |

## Browser execution

Browser scenario IDs below use **BR-** to distinguish them from the automated component suite's **UI-** IDs. Steps and observed results are recorded individually below.

| Case | Procedure | Actual outcome | Result |
| --- | --- | --- | --- |
| BR-01 | Wrong admin password | Invalid credentials displayed; login page retained. | PASS |
| BR-02 | Admin login and password visibility | Password toggle worked; valid login redirected to /admin. | PASS |
| BR-03 | Reel required fields and cancel creation | Empty title blocked by validation; Cancel closed without creating a row. | PASS |
| BR-04 | Create reel with thumbnail and metadata | Created row shows title, Education, district and123views; thumbnail upload accepted. | PASS |
| BR-05 | Search and edit reel; clear video link | No-match state displayed; edited title persists; link remains empty when reopened. | PASS |
| BR-06 | Delete reel and empty list | Reel removed and count returned to0. Cancellation covered separately by component regression. | PASS |
| BR-07 | Resource create and all-field persistence | All seven text fields and annual_report type persisted when edit reopened. | PASS |
| BR-08 | Resource edit/type change/search | Revised title, policy type and matching search row displayed. | PASS |
| BR-09 | Resource delete | Resource removed from table; empty result displayed. | PASS |
| BR-10 | Review create/edit/all fields and1–2star ratings | All text metadata reopened unchanged; edited review renders two stars and new comment. | PASS |
| BR-11 | Review search/delete | No-match search state and zero count after deletion. | PASS |
| BR-12 | Story pagination/search resets page | Visited page2 of2; search returned the single pending story on page1. | PASS |
| BR-13 | Preview, feature/unfeature and approve story | Preview renders body; feature toggles; pending story becomes approved with Unpublish action. | PASS |
| BR-14 | Unpublish story | Approved story changed to DRAFT and publish-only control disappeared. | PASS |
| BR-15 | Delete story and update count | Modal closed; matching list and total became0. | PASS |
| BR-16 | Reject pending story | Preview status changed to REJECTED. | PASS |
| BR-17 | Edit story text, bold formatting, excerpt, category, pillar, tags, SEO and save draft; reopen | Returned to admin story list; reopening retained all metadata and formatted content. | PASS |
| BR-18 | Cancel story submission, then confirm Submit for Review | Cancel kept editor; Confirm returned to admin list with Pending status. | PASS |
| BR-19 | Save all four banner URLs, leave/reopen tab, preview a change and discard | All 4 image URLs persisted; discard restored saved image and disabled Save. | PASS |
| BR-20 | Restore banner defaults and reload | All 4 slots restored default Unsplash sources; browser confirmation needed reload after automation timeout. Cancellation separately component-tested. | PASS |
| BR-21 | Read application details and set Reviewed, Approved, Rejected and Pending | Applicant details visible; each status badge changed only after confirmed save. | PASS |
| BR-22 | Edit admin profile display name and reload | Success message shown; updated name persisted; email is read-only. | PASS |
| BR-23 | Dashboard navigation and Sign Out | Dashboard loaded from account menu; Sign Out returned to login. | PASS |
| BR-24 | Remove existing cover, save draft and reopen | Updated frontend/API reopened editor without Cover preview, displaying Upload Cover. | PASS |
| BR-25 | Upload PDF, save, review attachment, remove it and reopen | Attachment persisted in admin preview; removal persisted on reopened editor. Download tested separately. | PASS |
| BR-26 | New Post: empty content blocked, then create and submit a new story | Draft disabled with title only; new content submitted as Pending attributed to QA Administrator. | PASS |
| BR-27 | Use admin moderation on 390px mobile viewport | No page overflow (385px width within390px viewport); horizontal tabs/table; preview and Approve worked, displayed APPROVED. | PASS |
| BR-28 | Normal-user login and direct admin URL | Member login succeeded; /admin redirected home and exposed no dashboard. | PASS |
| BR-29 | Anonymous access to admin after logout | Logged-out /admin redirected to /login; member menu had no Dashboard action. | PASS |
| BR-30 | Download private PDF after access-token expiry | After more than20s idle, Download saved qa-document.pdf; 76 downloaded bytes exactly matched uploaded fixture, no inline error. | PASS |

| BR-31 | Sign out and sign in through the same-origin Vite proxy | Browser login and authenticated dashboard succeeded at 127.0.0.1:5182, proxying to the disposable API on5180. | PASS |

## Reproduce

```powershell
npm test
npm run test:admin
npm run test:browser-build
npm run test:browser-server
```

`npm test` builds the server and discovers every `tests/*.test.cjs` suite. `test:admin` selects the admin suites. Both write a JUnit report under `tests/artifacts/`. The browser build deliberately overrides developer API settings so the disposable preview calls its own API. Browser fixture credentials are generated locally in an ignored file; type `stop` in its terminal for graceful cleanup. Docker instructions are in [PRODUCTION-QA.md](PRODUCTION-QA.md).

## Limits and release follow-up

- This is a completed regression and acceptance pass for the documented scope, not proof that every possible input or deployment condition is safe. No load/soak test, independent penetration test, full keyboard/screen-reader audit, backup restore drill or multi-browser/device matrix was run.
- Password changes, avatar uploads, every banner upload slot, invalid-file combinations and all 16 application status transitions have API coverage. The browser pass uses representative uploads and all four application status choices. Native confirmation cancellation is covered at component level; browser tooling intermittently timed out around native confirmations, so the resulting saved state was checked after reloading.
- Story rich-text editing was exercised with content and bold formatting; every toolbar combination was not exhaustively tested.
- Donation pages/routes and payment processing remain disabled. Their negative boundary tests passed; no real payment integration was tested or enabled. Contact, volunteer, partnership and CSR enquiries currently have protected read APIs but no dashboard management screen.
- Public-domain HTTPS, email delivery, final policies and placeholder content require deployment/owner configuration. The editor's deferred JavaScript chunk remains about 619 kB minified / 195 kB gzip; this is a non-blocking build warning.
- The subsequent password-recovery implementation and its additional coverage are documented in [PASSWORD-RESET-QA.md](PASSWORD-RESET-QA.md). Real-provider inbox delivery still requires deployment verification.
- The Docker smoke ran before the final frontend-only PDF download patch. The final source passed the full regression suite, browser download retest and a fresh local Docker build afterward.

Local environment note: the development frontend on localhost:5174 was reachable during final verification; port5175 was not running. The persistent Docker site is available at http://localhost:8080. Development API changes apply to the next Vite start and do not relax the Docker API allowlist.
