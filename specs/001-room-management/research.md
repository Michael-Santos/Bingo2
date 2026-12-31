# Room management research

[Plan](plan.md) · [Functional specification](spec.md)

Choices remain proposals unless marked approved. The requirements and the
[constitution](../../.specify/memory/constitution.md) take precedence.

## 1. Recover a lost creation response without exposing host rights

**Approved recovery decision.** Bootstrap a browser context before submitting the form. Bind a
random creation key to that context and the normalized request. Issue a separate
opaque host cookie on success. For the first five minutes, the same authenticated
attempt can recover the original cookie through a protected receipt. The public
code and the creation key alone must never grant access.

**Rationale.** If the connection drops before the browser receives the response
headers, the room already exists but the host cookie may be missing. A retry
key solves duplication. Proof of the original browser context solves ownership.
Keep the normal host session independent of the temporary recovery mechanism.

**Alternatives.** With no recovery, a lost response can strand the room.
Keeping the credential recoverable for the entire 24-hour receipt lifetime
would expose it for longer. Returning the cookie to any holder of the key makes a request
identifier a credential. Retrying with a fresh key can orphan the first room.
A browser context alone must not become the privileged session.

Consult [Ktor sessions](https://ktor.io/docs/server-sessions.html),
[OWASP session management](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html)
and [Angular XSRF protection](https://angular.dev/best-practices/security).
Use a same-origin proxy, explicit trusted origins, a server-validated CSRF token
and server-side session checks. Reject untrusted socket upgrades. See
[OWASP WebSocket guidance](https://cheatsheetseries.owasp.org/cheatsheets/WebSocket_Security_Cheat_Sheet.html).

## 2. Preserve one code, room and host per attempt

**Approved code allocation decision.** Draw four uppercase ASCII letters and
three digits independently with JDK `SecureRandom`, preserving leading zeros.
Let PostgreSQL arbitrate conflicts on the code. Generate a fresh candidate
only after a code collision, up to four retries after the initial insert.
On the fifth collision, roll back creation and return HTTP 503.
Identifiers for actions use immutable room UUIDs.

**Rationale.** Two hosts can choose the same display name. A preliminary lookup
cannot reserve a code against another creator. Keeping codes reserved while
their rooms are retained also avoids immediate reassignment.

**Alternatives.** A sequential code is predictable. A permanent registry of
all historical codes conflicts with the temporary nature of the product.
See PostgreSQL [INSERT](https://www.postgresql.org/docs/current/sql-insert.html)
and [transaction isolation](https://www.postgresql.org/docs/current/transaction-iso.html).

## 3. Decide exactly one outcome

**Decision.** Closing and confirming a winner use the same room-first locking
order. Re-read the game under its lock and check authority and time before
accepting a transition. Only a committed decision counts.

**Rationale.** Both tabs can show an open room. If the first writer rolls back,
the next writer still sees the previous valid state. A waiting request may cross
the expiry deadline.

**Alternatives.** Browser timestamps cannot establish server order. Locking only
the game leaves room closure uncoordinated with admission. See PostgreSQL
[row locks](https://www.postgresql.org/docs/current/explicit-locking.html)
and [time functions](https://www.postgresql.org/docs/current/functions-datetime.html).

## 4. Deliver a final notification after revoking room access

**Decision.** Capture authorized connection recipients before revocation.
After commit send only the terminal notice to those connections and close them.
A disconnected tab with proof of former membership can retrieve a minimal
terminal notice while its record remains. Never return a closed room snapshot.

**Rationale.** A heartbeat cannot repair an event after the socket has closed.
An ordinary access check after revocation would suppress the final notice.
The notice grants no commands or access to game data.

**Alternatives.** A durable per-recipient delivery queue adds storage and retry
work. Polling the entire game can expose unnecessary information. Retain
[ADR-0003](../../docs/architecture/decisions/0003-heartbeat-recovery.md) for
open rooms. Document HTTP errors with [RFC 9457](https://www.rfc-editor.org/rfc/rfc9457.html)
and [OpenAPI](https://spec.openapis.org/oas/v3.1.0.html). Describe events
from the sender's perspective with [AsyncAPI](https://www.asyncapi.com/docs/reference/specification/v3.0.0).

## 5. Start with two independent builds

**Decision.** Use a Gradle backend on JDK 21 and an npm frontend. Target
Ktor 3.6.3, Angular 22, TypeScript 6.0 and Node 26.8.1 for the initial build.
Verify and pin exact compatible tool and dependency versions at scaffolding,
including Kotlin 2.x, the Gradle wrapper and PostgreSQL matching the deployed major.

**Rationale.** Two builds fit the existing team and infrastructure budget.
Angular and Ktor can be tested independently via the shared contracts.

**Alternatives.** A workspace orchestrator or shared build introduces another
tool before there is a demonstrated coordination problem.
See the [Angular compatibility table](https://angular.dev/reference/versions)
and [Ktor releases](https://ktor.io/docs/releases.html).
