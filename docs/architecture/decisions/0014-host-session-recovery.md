# ADR-0014 — Recover a lost host cookie

- **Status** Accepted
- **Recorded** 2026-12-31
- **Issue** [#14](https://github.com/Michael-Santos/Bingo2/issues/14)
- **Pull request** [#29](https://github.com/Michael-Santos/Bingo2/pull/29)
- **Origin** Retrospective record of the maintainer decision in [#10](https://github.com/Michael-Santos/Bingo2/issues/10), documented in [PR #13](https://github.com/Michael-Santos/Bingo2/pull/13).

## Context

Creation can commit before the response reaches the browser. The server
must recognize the original request and restore the sole host without
giving anyone who knows the invitation code control over the room.

## Decision

Authenticate a server-side browser context before creation. Verify trusted
origin and context-bound CSRF proof. Bind the UUIDv4 request key to that
context, the operation and the normalized input. Commit the room, host and
receipt together. The host credential lives in an HttpOnly room-scoped
cookie. Use Secure and SameSite=Lax in production.

For the first five elapsed minutes after creation, the same verified attempt
may recover the same credential while room and session remain valid.
Keep the lookup digest separate from recovery material. Protect the latter
with authenticated encryption bound to the attempt and session, with keys
outside the database. Recheck authority and time after lock waits.
Erase recovery material on revocation or at the deadline and reconcile
overdue erasures on startup. Deny recovery at equality even if cleanup lags.
Never log secrets, cookies, codes, names or request payloads.

The successful receipt prevents duplicate creation for a fixed 24 hours.
A retry extends neither deadline. A valid existing session can still restore
a known room after recovery expires. Follow the
[contract](../../../specs/001-room-management/contracts/README.md) for replay outcomes.

## Alternatives

Forgoing recovery strands hosts on dropped replies. Returning a cookie
for a key or code alone lets another caller impersonate the host. Holding
recoverable credentials for the full receipt duration increases exposure.

## Consequences

This requires key provisioning, expiry scheduling and tests for lost
responses, restarts and revocation races. Losing the original browser
context prevents recovery. Revisit if account-based access or multiple
backend instances change the trust boundary.
