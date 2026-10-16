# Password recovery QA — 13 October 2026

**Result: 217/217 automated tests passed**, including 65 new recovery, SMTP and session-context cases. The previous 152 login, authorization, administrator, upload, content and client regression cases still pass. Server and frontend production builds succeeded.

## Scope and observed results

- User and admin email recovery, actual delivery to an isolated SMTP sink, new-password login and rejection of the old password.
- Hashed 15-minute tokens, one-time use, atomic concurrent reset, cooldown/replacement, validation, generic account-existence responses, CSRF/CORS and request limits.
- All old sessions revoked, including concurrent login and session-row deletion failures. Existing accounts without the new credential-version field remain compatible.
- Matching recovery UI, error/loading/success states, show/hide and confirmation, expiry handling, fragment removal, duplicate-submit prevention, and clearing stale user state.
- Standard SMTP variables and existing EMAIL_HOST/MAIL_* names, safe TLS defaults and diagnostic output without credentials.

The test databases and local SMTP sink are disposable. No real account password was changed, and no email was sent to a real mailbox by these tests.

## Browser acceptance

| ID | Action and observed result | Result |
| --- | --- | --- |
| RECOVERY-BR-01 | Login's Forgot password? link opens the branded email form. | PASS |
| RECOVERY-BR-02 | Submit admin@example.test in the disposable preview: generic Check your email message appears and the local SMTP sink captures the message. | PASS |
| RECOVERY-BR-03 | Open the captured link: new-password and confirmation fields appear; the token fragment is removed from the URL. | PASS |
| RECOVERY-BR-04 | Reload without a token: safe Request a new reset link screen; its link returns to the email form. | PASS |
| RECOVERY-BR-05 | Updated Docker app serves the recovery form with matching styling. | PASS |
| RECOVERY-BR-06 | Existing development address on 127.0.0.1:5175 serves the new recovery form; its API proxy reports ready. | PASS |

Password submissions and validation were exercised through HTTP integration and component tests. The browser pass inspected the reset form without entering a new credential.

## Docker and configured mail service

- Rebuilt the existing local ashamei Docker stack while retaining its database and uploads volumes.
- All three containers healthy; /api/ready, /forgot-password and /reset-password returned HTTP 200.
- SMTP connection and authentication verified against the configured provider, both from the host and inside the deployed API container. TLS and certificate validation remained enabled. The verification command sends no email.
- The mail settings saved in the original Desktop project's server/.env were copied privately into this worktree's ignored root .env for Docker. Further Docker configuration changes belong in that root file, followed by API recreation.
- Local emailed links currently use http://localhost:8080. Set APP_URL to the public HTTPS origin before deployment. Real inbox delivery, sender-domain authentication and spam placement have not been verified.

## Executed automated cases

| Case | Result |
| --- | --- |
| RECOVERY-UI-01: invalid email is rejected before sending a reset request | PASS |
| RECOVERY-UI-02: request normalizes email and always presents a generic acknowledgement | PASS |
| RECOVERY-UI-03: repeated email submissions make one request while the form is busy | PASS |
| RECOVERY-UI-04: unavailable email delivery is an error and a later retry can succeed | PASS |
| RECOVERY-UI-05: rate limit and network failures are recoverable and do not claim delivery | PASS |
| RECOVERY-UI-06: token is captured from the fragment, scrubbed without losing router history, and kept for the request | PASS |
| RECOVERY-UI-07: missing or malformed reset tokens show a new-link action without a password form | PASS |
| RECOVERY-UI-08: password length, UTF-8 byte limit, and confirmation are checked before the API | PASS |
| RECOVERY-UI-09: a successful password reset clears the form and requires normal sign-in | PASS |
| RECOVERY-UI-10: an expired or used server token removes the password form and offers a new link | PASS |
| RECOVERY-UI-11: duplicate reset submissions make one request and a failed request can be retried | PASS |
| RECOVERY-UI-12: show/hide password control changes both password fields together | PASS |
| RECOVERY-UI-13: malformed successful HTTP responses never claim an email was sent or a password changed | PASS |
| RECOVERY-UI-14: successful reset clears existing user and admin sessions; failed resets preserve current sign-in | PASS |
| PWR-001 \| Registered and unknown addresses receive identical non-enumerating HTTP responses | PASS |
| PWR-002 \| Reset email has a trusted fragment URL, 256-bit token, fifteen-minute expiry and only a stored hash | PASS |
| PWR-003 \| Email whitespace and casing normalize to the same account | PASS |
| PWR-004 \| Missing, malformed, oversized and object email inputs are rejected safely | PASS |
| PWR-005 \| user resets via SMTP, signs in with the new password, keeps role, and old password fails | PASS |
| PWR-006 \| admin resets via SMTP, signs in with the new password, keeps role, and old password fails | PASS |
| PWR-007 \| All earlier browser sessions lose access and refresh after reset, while another user stays signed in | PASS |
| PWR-008 \| Replaying a successfully consumed token is rejected and cannot change the password again | PASS |
| PWR-009 \| Expired, valid-looking unknown and malformed tokens cannot reset an account | PASS |
| PWR-010 \| Password policy rejects short, non-text and over-72-byte passwords without consuming the valid link | PASS |
| PWR-011 \| A replacement link invalidates the first link and only the latest link works | PASS |
| PWR-012 \| Repeated requests inside the account cooldown send only one email and preserve its working link | PASS |
| PWR-013 \| Concurrent replay has exactly one winner and only its password is accepted | PASS |
| PWR-014 \| Concurrent forgot requests produce one valid email within the cooldown | PASS |
| PWR-015 \| Profile and login payloads never expose reset tokens, hashes or expiry metadata | PASS |
| PWR-016 \| Forgot and reset reject missing request-verification headers without email or password side effects | PASS |
| PWR-017 \| Untrusted browser origins cannot request or consume reset links | PASS |
| PWR-018 \| Forgot-password IP rate limit counts successful generic responses and does not exhaust login budget | PASS |
| PWR-019 \| Reset-password rate limit blocks brute-force replay without consuming a valid link | PASS |
| PWR-020 \| Missing SMTP configuration fails uniformly for known and unknown addresses without issuing a token | PASS |
| PWR-021 \| Invalid trusted app origins cannot be used to construct poisoned reset email links | PASS |
| PWR-022 \| SMTP delivery failure keeps the generic response, clears the unusable token, and permits a later retry | PASS |
| PWR-023 \| A token for a deleted account fails safely and never recreates the account | PASS |
| PWR-024 \| A routine authenticated password change invalidates a previously emailed reset link | PASS |
| PWR-025 \| A racing login cannot revive a stale credential-version session after reset | PASS |
| PWR-026 \| Reset still revokes access when physical session deletion fails after the atomic password change | PASS |
| PWR-027 \| Accounts and sessions created before credential versioning remain usable and are revoked on reset | PASS |
| SMTP-01 hosting aliases map host, mailbox, password and fallback sender | PASS |
| SMTP-02 nonempty canonical variables take precedence over aliases | PASS |
| SMTP-03 blank template entries fall back to hosting aliases | PASS |
| SMTP-04 explicit port 465 infers direct TLS when secure is omitted | PASS |
| SMTP-05 secure flag alone derives the matching conventional port | PASS |
| SMTP-06 MAIL port and security aliases take precedence over EMAIL aliases | PASS |
| SMTP-07 significant password whitespace is preserved | PASS |
| SMTP-08 invalid port and security settings disable mail configuration | PASS |
| SMTP-09 production submission uses STARTTLS and retains certificate verification | PASS |
| SMTP-10 port 465 uses direct TLS and local test submission permits the test sink | PASS |
| SMTP-11 verification connects and authenticates without sending a message | PASS |
| SMTP-12 failed verification closes the transport | PASS |
| SMTP-13 reset delivery uses the same transport settings and sender fallback | PASS |
| SMTP-14 verify command rejects incomplete configuration before opening a connection | PASS |
| SMTP-15 verify command prints safe failure categories without raw errors or credentials | PASS |
| SMTP-16 verify command requires a trusted frontend origin and reports successful no-message verification | PASS |
| AUTH-CONTEXT-01: initial session lookup sets the user and completes loading | PASS |
| AUTH-CONTEXT-02: an unavailable initial lookup ends loading without inventing a session | PASS |
| AUTH-CONTEXT-03: a delayed initial lookup cannot overwrite a later successful login | PASS |
| AUTH-CONTEXT-04: password reset or an expired-session event prevents late session restoration | PASS |
| AUTH-CONTEXT-05: successful logout is not undone by an older session lookup | PASS |
| AUTH-CONTEXT-06: setUser functional updates still use the current user and invalidate old lookups | PASS |
| AUTH-CONTEXT-07: unmount removes the expiry listener and ignores both late user and loading updates | PASS |
| AUTH-CONTEXT-08: failed logout preserves the signed-in user and reports the failure | PASS |

## Reproduce

Run npm test and npm run test:browser-build. Machine-readable results are written to tests/artifacts/full-suite.xml. For captured-email browser QA, set BROWSER_QA_PORT=5183 and QA_CAPTURE_EMAIL=true before running npm run test:browser-server. Type stop in its terminal to remove the disposable database and uploaded test data.

Run docker compose -p ashamei exec -T server node dist/scripts/verifySmtp.js to verify configured SMTP authentication without sending mail. See [DEPLOYMENT.md](../DEPLOYMENT.md) for configuration.

## Evidence and limits

- [Docker forgot-password screenshot](artifacts/forgot-password-docker.png)
- [Reset-password screenshot](artifacts/password-reset-desktop.png)
- Real-domain TLS, inbox delivery, accessibility across assistive technologies, and a multi-browser/device matrix remain deployment checks.
- Email delivery runs asynchronously in the API process rather than a durable queue. Request limits are in memory and assume one API instance.
- The existing deferred rich-text editor chunk still produces a non-blocking build-size warning.
