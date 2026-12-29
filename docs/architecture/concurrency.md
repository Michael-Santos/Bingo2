# Persistence and concurrency

[Documentation](../README.md) · [Constitution](../../.specify/memory/constitution.md)

Apply principle VI when designing transactions, migrations and recovery.
See [ADR-0007](decisions/0007-postgresql-authority.md) for data ownership and
[ADR-0008](decisions/0008-hybrid-concurrency.md) for lock selection. Practice
with the [database exercises](../learning/database.md).

## MVP game history

- The system MUST retain only the data needed to run games, recover sessions,
  resolve claims and deliver results. Active games MUST survive backend restarts,
  including manual marks, draw order and pending claim decisions.
- Completing a game MUST NOT invalidate participants' sessions in an open room.
  Cleanup MUST preserve the state needed to start another game in that room.
- The system MUST delete obsolete game data after the retention period.
  It MUST NOT build a permanent game archive, player rankings or a complete
  log of individual actions for the MVP.

## Retention and cleanup

- Enforce the expiration and closure rules in principle III at the deadline,
  even if the cleanup job has not run. Preserve active games while their
  rooms remain valid.
- Retain finished games, cards, marks, draws and claims for 24 hours after
  game completion by default. Retain idempotency records for 24 hours by
  default, respecting each operation's validity window.
- The Ktor backend MUST run an idempotent hard-delete job hourly by default.
  Retention periods and cleanup frequency MUST be configurable through
  environment variables.
- Process small transactional batches. Recheck eligibility before deletion,
  respect foreign keys and preserve valid sessions and games. Log deletion
  counts without credentials or session identifiers.

## Transaction boundaries

- Services MUST define the transaction boundary for each atomic business
  operation through a transaction manager that encapsulates Exposed and JDBC.
- All participating repositories MUST use the same transaction. They MUST NOT
  commit independently. A failed operation MUST roll back all its writes.
- Transactions MUST be short. External service calls and WebSocket delivery
  MUST occur outside the transaction. Only committed changes may produce events.

For example, joining an active game MUST persist the player, session and card
together. If card creation fails, no partial membership or join event may remain.

## Transaction isolation

- Services MUST default to PostgreSQL READ COMMITTED and document exceptions.
- A recovery snapshot assembled by multiple queries MUST use one read-only
  REPEATABLE READ transaction so game data and stream positions agree.
- Draws, claim submission, claim review and game closure MUST coordinate
  through the same exclusive per-game database lock under READ COMMITTED.
  Acquire the lock before checking mutable game state. Never hold it while
  waiting for the host. Persist pending claims to enforce the pause between requests.
- Use SERIALIZABLE only for a documented consistency requirement. Handle
  serialization failures by retrying the entire transaction with bounded
  attempts and no duplicate external effects.

## Concurrency and draw timing

- Room creation and player admission MUST use uniqueness constraints and
  idempotency keys. Configuration edits MUST use optimistic version checks
  to reject stale writes.
- Player admission and game start MUST acquire the same exclusive room row
  lock with `SELECT ... FOR UPDATE` under READ COMMITTED. After acquiring it,
  check eligibility and read the current roster or active game in subsequent
  queries. Hold the lock until the transaction ends.
- If admission commits first, game start MUST deal the new player a card.
  If game start commits first, admission MUST allow late entry and deal the
  card in the join transaction. Enforce uniqueness per game and player in
  PostgreSQL. Test both orders with Testcontainers and verify exactly one
  card per player in the game.
- Marking and unmarking MUST be idempotent. Check the card freeze and change
  the mark atomically with respect to claim submission.
- The backend MUST enforce a configurable minimum interval of **2 seconds**
  by default between accepted draws in the same game. The first draw has no
  delay. The host UI MUST show the remaining wait and disable drawing during it.
- Under the game lock, resolve authorized retries of an accepted command
  before applying the interval to new commands. A retry with the same key
  and payload MUST return the original result without another draw or event.
- For a new draw, check the server clock after acquiring the lock. Reject
  early commands without extending the wait. At the exact deadline, allow
  a draw only if all other rules permit it. Persist the accepted draw and
  its timestamp together so switching tabs or restarting cannot reset the wait.

## Dates, times and elapsed durations

- PostgreSQL MUST store instants as TIMESTAMPTZ. Database connections and backend
  runtime defaults MUST use UTC. Kotlin domain code MUST represent instants with
  java.time.Instant, calendar dates with LocalDate and elapsed intervals with Duration.
- REST and WebSocket payloads MUST encode instants as ISO 8601 UTC strings ending
  in Z. Clients MUST preserve the instant and format it in the user's local time
  zone for display. Code MUST NOT manually add or subtract a fixed time-zone offset.
- Time-dependent business logic MUST receive an injectable java.time.Clock.
  Production MUST use a UTC clock. Session expiry MUST be evaluated at 24 elapsed
  hours since the last activity by default, independent of local calendar changes.
- Tests MUST verify round trips across time zones, daylight-saving transitions
  and the instants immediately before, at and after expiry. A session expires
  when the clock reaches its deadline. Database tests MUST control fixture times
  explicitly when the database uses its own clock.

These rules prevent the same event from acquiring different timestamps when the
browser, application and database run in different time zones.

## Indexing and query performance

- Enforce business uniqueness in PostgreSQL with unique constraints or
  unique indexes where appropriate. All index changes MUST use Flyway migrations.
- Review existing indexes, including those backing primary keys and unique
  constraints, before adding one. Avoid redundant indexes. Evaluate referencing
  foreign-key columns against actual joins, lookups and deletion patterns.
- Justify additional indexes with representative queries and account for
  storage and write costs. Validate significant optimizations by comparing
  execution plans before and after the change on representative test data.
- Avoid N+1 queries. Reads over potentially unbounded collections MUST use
  pagination, bounded batches or another documented limit.
