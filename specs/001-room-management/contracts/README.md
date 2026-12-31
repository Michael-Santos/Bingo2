# Room contract behavior

[OpenAPI](openapi.yaml) · [AsyncAPI](asyncapi.yaml) · [Data model](../data-model.md)

The browser uses relative URLs on a single origin. Serve Swagger UI from the
same OpenAPI file used in tests. The snapshot here covers room management.
Roster, game state, player views and claims extend it in their own capabilities.

## Creation and recovery

Show a live counter out of 50 Unicode code points after trimming surrounding
Unicode White_Space. Accept emoji and preserve interior spaces. The service
repeats the check and returns HTTP 400 with an RFC 9457 problem of type
`urn:bingo2:invalid-request` on overflow. A raw request maxLength would
reject valid padded names before trimming. Apply maxLength to the response
and test input semantics separately.

Bootstrap the browser context with a safe GET. Set host-only cookies with
Secure, SameSite=Lax and no Domain in production. Scope browserContext and
XSRF-TOKEN to the root. Keep only the CSRF cookie readable to Angular.
Validate the origin and the context-bound X-XSRF-TOKEN header on mutations.
Rate-limit bootstrap, commands and socket upgrades. Never log raw headers.

Retain the pending context ID, random request key and original form values
in the tab until the attempt resolves. Send the original contextId as
X-Creation-Context on every POST. Reject a mismatched creation context
before allocating a room. Disable duplicate clicks. An explicit new room
uses a fresh key. Set the HttpOnly roomSession cookie on the room path so
new tabs can restore access without putting credentials in URLs. Preserve
the original session on a matching retry. A room code grants no control.

The [approved idempotency policy](../data-model.md#approved-idempotency-policy)
prevents a second creation for 24 hours by default. During this period,
a different normalized name under the same scoped key returns 409.

Before five minutes have elapsed since successful creation, a matching
POST replay from the same verified context with a valid room and host
session returns 200 and reissues the original cookie. At five minutes or
later, the same replay returns 401 without Set-Cookie while the receipt
remains valid. Restore access with GET /rooms/{roomId} if the tab knows
the ID and still has the cookie. Otherwise report that recovery
failed and require an explicit new attempt. Never retry automatically past
the recovery window.

## Closure and access

Show the code and optional name in the confirmation. Always warn about the
loss of access and cancellation of any active game and unresolved claims,
even if the tab last saw an empty room. Dismissal sends no command.

Check request identity and room binding before returning any terminal result.
An exact authorized replay of a successful close returns 204 without mutation
while its receipt remains valid.
Other attempts by verified former participants get a minimal 410 notice while
retained. Distinguish HOST_CLOSED and EXPIRED. An active game ends without a
winner. If the latest game already has a confirmed winner, preserve it.
Otherwise report NO_ACTIVE_GAME. Never report a winner for an interrupted game.

Use stable problem types under `urn:bingo2:` with suffixes `invalid-request`,
`unauthorized`, `forbidden`, `room-not-found`, `request-conflict`, `room-closed`,
`rate-limited`, `unavailable` and `internal-error`. Keep details safe.
Show a generic unavailable screen for missing proof or purged data.

## Event delivery

Validate origin and session at handshake. Check continued authority on each
delivery. Send HEARTBEAT every 5 seconds and reconnect after 15 seconds of
silence by default. Use only ROOM plus the recipient's HOST or personal
PLAYER position. Apply [snapshot recovery](../../../docs/architecture/real-time-communication.md)
on gaps, reload and reconnect. Ignore duplicates and serialize recovery per tab.

After closure commit, send ROOM_CLOSED to the captured room audience and
terminate the sockets. Stop retries and clear private views on a terminal
notice. If the socket drops without a notice or reconnect is refused, use
the REST room lookup to distinguish closure from an outage. Former players
may receive the terminal 410 but never an open host snapshot. Retry transient
failures with bounded backoff. Discard stale responses once terminal.

```mermaid
sequenceDiagram
    participant A as Host tab A
    participant K as Ktor
    participant D as PostgreSQL
    participant B as Host tab B
    A->>K: DELETE room after confirmation
    K->>D: Lock room and game, decide outcome and revoke sessions
    D-->>K: Commit closure and ROOM position
    K-->>A: 204
    K--xB: ROOM_CLOSED missed
    B->>K: GET room with former membership proof
    K-->>B: 410 with reason and outcome
    Note over B: Stop reconnecting and clear private state
```

The HTTP reply and WebSocket notice can arrive in either order. A 204 alone
confirms closure but does not identify the winner. If needed, fetch the
terminal notice before displaying the outcome.
