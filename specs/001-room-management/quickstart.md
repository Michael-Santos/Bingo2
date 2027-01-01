# Validate Room Management

[Plan](plan.md) · [Acceptance scenarios](spec.md) · [Contracts](contracts/README.md) · [Data model](data-model.md)

## Design review today

From the repository root in PowerShell, check that the design package is
present. See [local setup](../../docs/development/local-setup.md) for the
current build, database and contract checks.

```powershell
$feature = 'specs/001-room-management'
foreach ($file in 'spec.md','plan.md','research.md','data-model.md','contracts/README.md','contracts/openapi.yaml','contracts/asyncapi.yaml') {
    Get-Item -LiteralPath (Join-Path $feature $file) -ErrorAction Stop
}
```

Validate the REST and event files with Swagger Parser 12 and AsyncAPI
Parser 3. Check examples against their schemas. A heartbeat containing
both HOST and PLAYER positions must fail. Compare the HTTP 410 reason and
outcome enums with ROOM_CLOSED.

## Planned room scenarios after implementation

The following commands define the proposed developer workflow. Use JDK 21,
Node 26.8.1 with npm, Docker Compose, a running Docker engine and k6.
Use isolated local test credentials and a local recovery key from the
environment example. Never point these scenarios at a shared database.

```powershell
docker compose up -d --wait postgres
Push-Location backend
.\gradlew.bat test
.\gradlew.bat run
```

Expect Flyway to migrate an empty database and Ktor to start on port 8080.
In another terminal from the root, run the frontend with a development
proxy forwarding /api to Ktor, including WebSocket upgrades.

```powershell
Push-Location frontend
npm ci
npm test -- --watch=false
npx playwright install chromium
npm start
```

From a third terminal at the root with both services running, execute the
planned suites against the local origin.

```powershell
Push-Location frontend
npx playwright test e2e/rooms
Pop-Location
k6 run -e BASE_URL=http://localhost:4200 performance/rooms/create.js
```

## Expected evidence

### Room name boundaries

Run the same cases through the Angular form and directly against POST /rooms.
Check the counter, response and persisted value. An invalid name must leave
no room or host session behind.

| Input | Expected outcome |
| --- | --- |
| 50 copies of 🐶 surrounded by spaces | 50/50, accepted, padding removed |
| 51 copies of 🐶 | 51/50, submission blocked, direct request returns 400 with an invalid-request problem |
| 25 copies of 🇧🇷 | 50/50, accepted |
| 49 ASCII letters followed by a space and one letter | 51/50, rejected |
| Only spaces, including non-breaking spaces | 0/50, accepted as null |

### Code allocation under contention

Use an injected candidate sequence and real PostgreSQL connections through
Testcontainers. Check counter changes per scenario, including after rollback.

| Given | Expected evidence |
| --- | --- |
| Four occupied candidates followed by a free one | HTTP 201 on insert five, one new room and host, four collisions, zero exhausted allocations |
| Five occupied candidates followed by a free one | HTTP 503 with an RFC 9457 problem, five collisions, one exhaustion, no sixth insert and no new room, host or receipt |
| Same request key retried after that rollback | The free candidate succeeds once. A subsequent replay returns the same room. |
| Two independent creators submit the same first candidate concurrently | One reserves it and the other retries with a distinct code. Both rooms have exactly one host. |
| An unrelated constraint fails on the first insert | Roll back immediately, consume no second candidate and record no collision |

### Scoped idempotency

Use separate PostgreSQL connections and a controlled server clock. Verify
both the received response and the committed rows.

- Race identical requests. A committed winner produces one room, one host
  and one receipt. If the first transaction rolls back, the waiter can
  succeed. Losing a response after commit leaves the receipt intact.
- Reuse a key with a padded equivalent name, then with a different name.
  Expect a replay followed by 409 with the original receipt unchanged.
  A different verified browser context has an independent key space.
- Retry one second before 24 hours and verify no second creation and no
  deadline extension, even when credential recovery is unavailable.
- At exactly 24 hours, race two explicit requests for the expired key in
  the same valid context. Expect one new allocation both before and after
  cleanup. Confirm no stale credential is returned.
- Replay an authorized close within the window. Verify one closure event
  and one receipt. Check that rejected commands create no receipt.

### Lost host cookie

Drop the response before its headers reach the browser. Use a test clock
and measure elapsed time from successful creation. Keep a second tab with
a previously delivered valid cookie in a separate control scenario.

| Elapsed time or event | Expected evidence |
| --- | --- |
| 4 minutes 59 seconds | Same verified context, key and normalized input recover the original session with 200. Deadlines are unchanged. |
| Exactly 5 minutes, even after a retry at 4:59 | Matching POST returns 401 without Set-Cookie. One room, host and receipt remain. Existing valid cookie still restores the room through GET. |
| Lock wait crossing the cutoff or delayed cleanup | Deny recovery even if the encrypted value remains present. Verify erasure independently. |
| Revocation before five minutes | Clear the secret immediately. A verified former creator receives 410 for a closed room and no cookie. |
| Restart after the deadline | Remove overdue recovery secrets without deleting live receipts or invalidating active sessions. |

### Room lifecycle

1. Create once without a name and once with a name. Check visible labels
   and distinct codes. Repeat with whitespace. Drop the first successful
   response before headers, retry the original attempt within five minutes
   and verify a single room and host. Change the input under the same key
   and expect 409. Replace the context and expect rejection.
2. Check 30 simultaneous independent creations for 30 distinct codes.
    Replay one and count again. Verify that replay consumes no new code.
3. Open two host tabs. Cancel closure and verify both remain usable.
   Try closing from a separate browser with only the code and expect denial.
   Confirm from both host tabs and verify one closure. Drop the final event
   in one tab and verify recovery by HTTP 410. Reload after restart and
   verify the room stays closed.
4. Advance a test clock to one second before the earlier deadline and
   restore the same host. At equality verify expiry in every tab. Repeat
   with recent player activity and an idle host. No passive request extends
   access. Check cleanup twice and verify another active room survives.
5. With an active game, close with no claim, during review and after a
   verdict awaiting confirmation. Verify no winner and no later confirmation.
   Force both lock orders with two database connections. Only a committed
   win before closure survives. Repeat with a rollback by the first writer.

Use controlled fixtures for any unavailable participant or game behavior.
Once admission and gameplay exist, rerun with separate host and player
sessions, verify notice delivery to 30 players and admit an eligible 31st.
Record these results separately from the creation load test.

Stop both servers with Ctrl+C and run `docker compose stop postgres` from
the root. Keep the local volume for restart checks.
