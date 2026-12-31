# PostgreSQL and concurrency

[Learning plan](README.md) · [Persistence and concurrency](../architecture/concurrency.md)

## Room code collisions

Follow [design ticket #10](https://github.com/Michael-Santos/Bingo2/issues/10)
through two hosts creating rooms at the same time.

1. **SecureRandom.** Compare an unpredictable draw with a general-purpose
   random draw. Either generator can produce the same code twice. The
   invitation code never grants host privileges.
2. **Birthday paradox.** For a batch of fresh draws, every pair can match.
   For the next draw, only the number of reserved codes matters. With 100
   reserved codes, the chance of a collision on that draw is 100 divided
   by 456,976,000 under uniform sampling.
3. **Time of check to time of use (TOCTOU).** Let both hosts check that
   ABCD-123 is free before either inserts. Explain how a unique constraint
   protects the database even when both checks succeed.
4. **Bounded retries.** Contrast four collisions followed by success with
   five collisions and rollback. Discuss why a code conflict calls for a
   fresh candidate while a lost HTTP response calls for the same request
   key. Review both counters and test evidence before closing this topic.

## Atomic reservation and retries

Compare a notification service that derives a UUIDv5 from a source and
business key with room creation, where two identical names can represent
different intentions. Explain when to reuse a UUIDv4 after a timeout.

Trace two concurrent requests through reservation, commit and rollback.
Compare the scope of JVM synchronization, a coroutine Mutex and a shared
ConcurrentHashMap with a PostgreSQL unique constraint across connections.
Explain why rolling back a database transaction cannot recall an email
already sent by an external provider.

Use the room tests to distinguish the fixed receipt deadline, sliding
session expiry and credential recovery. Check what happens when cleanup
has yet to remove an expired receipt.

## Database design · Choosing keys by entity

**Project decision.** Choose primary keys per entity. Document the rationale
for each choice in the data model before creating migrations. Keep the room
join code separate from the internal room ID. Use an explicit server-assigned
position for claim order within each game.

### Exercise: model the bingo claim queue

1. **Concept.** Compare BIGINT identity, UUID v4, UUID v7 and composite keys.
2. **Motivation.** Distinguish identifying a claim from deciding which claim
   the host must review first.
3. **Implementation.** Sketch one design with a claim ID and a unique
   (game ID, position) pair, and another using the pair as the primary key.
4. **Tests.** Allow two games to have a first claim. Reject duplicate positions
   within one game. Submit simultaneous claims and recover the same review
   order after restarting the server.
5. **Review.** Compare foreign keys, index size and query plans. Explain how
   the server assigns positions atomically under concurrent requests.

## Transaction isolation · Two PostgreSQL connections

### Exercise: a player joins as the host starts a game

1. **Setup.** Use PostgreSQL in Testcontainers and a room already eligible
   to start. Run admission and game start on separate READ COMMITTED connections.
   Use synchronization barriers to control lock acquisition without fixed sleeps.
2. **Admission first.** Hold the room row lock in the join transaction. Start
   the game on the second connection and verify it waits. Commit the join.
   After acquiring the lock, game start reads the roster and deals the card.
3. **Game start first.** Reset the fixture and reverse the order. After game
   start commits, admission reads the active game and creates the late player's
   card together with the membership and session.
4. **Checks.** In both runs, verify exactly one membership and one card for
   the joining player in this game. Retry the join with the same idempotency
   key and verify unchanged counts. Check that another room can proceed.
5. **Review.** Explain how reading the roster before locking could leave a
   player without a card. A uniqueness constraint prevents a second card but
   cannot create a missing one.

### Exercise: two host tabs request a draw

1. **Concept.** In a disposable database, open connections A and B to the
   same game. Start a READ COMMITTED transaction in each. Predict what each
   tab sees if both read the same draw history before either writes.
2. **Motivation.** Distinguish a retry of the same command from two distinct
   commands. Serializing writes alone can still allow two different draws.
3. **Implementation.** In A, lock the game's row with SELECT FOR UPDATE. In B,
   try to lock that row and observe the wait. Record a draw in A and commit.
   In B, read the history again after acquiring the lock. Roll back B.
4. **Tests.** Repeat with A recording a pending claim instead. Verify that B
   rejects the draw after seeing the claim. Repeat with A rolling back and
   verify that no pending claim remains. Check that another game can proceed.
5. **Review.** Read a game's state and sequence in separate queries while B
   commits a change between them. Compare READ COMMITTED and REPEATABLE READ.
   Relate the results to MVCC, non-repeatable reads and phantom rows. Practice
   lost updates, deadlocks and retries after serialization failures separately.

### Exercise: two tabs and the two-second draw interval

1. **Concept.** A game lock orders competing commands. An idempotency key
   identifies a retry. The interval limits distinct draws within one game.
2. **Motivation.** The host may click in two tabs or lose a successful response.
3. **Implementation.** Use a controllable clock and two database connections.
   Submit two distinct keys simultaneously for the first draw. Expect one
   accepted draw and one rejection. Record the accepted time as T.
4. **Tests.** Retry the successful key at T + 1 second. Expect the original
   number, one stored draw and one event in total. Reject a fresh key at
   T + 1,999 ms. Accept another at T + 2,000 ms. In a separate run, verify
   that a pending claim still blocks the draw at that boundary.
5. **Review.** Repeat after a restart and with a second game. Explain why a
   disabled button alone cannot enforce this rule across tabs.

## Time zones · PostgreSQL, Kotlin and Angular

### Exercise: reproduce a three-hour shift and test session expiry

1. **Concept.** Compare `LocalDateTime`, `OffsetDateTime`, `ZonedDateTime`
   and `Instant`. Explain which information is lost when dropping an offset.
2. **Motivation.** Store `2026-12-27 20:00:00-03` in both `TIMESTAMP` and
   `TIMESTAMPTZ` columns. Read them in UTC and America/Sao_Paulo. Show how
   treating the local value as UTC moves the event three hours earlier.
3. **Implementation.** Round-trip the instant through PostgreSQL, Kotlin and
   JSON as `2026-12-27T23:00:00Z`. Display it in Angular in Sao Paulo and
   Tokyo. Verify that the local dates differ but the instant is unchanged.
4. **Tests.** Inject a JVM `Clock` into the session policy. Use fixed clocks
   just before, at and after 24 elapsed hours since the last activity. Expect
   expiry at the boundary. Repeat across a daylight-saving transition and
   verify that a new activity resets the deadline.
5. **Review.** Trace the first point where the instant changes. Avoid manual
   offset corrections. A fixed JVM clock does not control PostgreSQL's
   `now()`; use explicit fixture timestamps in integration tests.

### Exercise: distinguish a disconnected host from an expired host

1. **Setup.** Set the clock to Monday 14:00 UTC. The host starts a game
   and disconnects. On Tuesday at 13:00 UTC a player marks a cell. Verify
   that the room and player deadlines move to Wednesday 13:00 UTC while
   the host deadline remains Tuesday 14:00 UTC.
2. **Recovery.** Reconnect the host one minute before expiry. Restore the
   snapshot and receive heartbeats. Check that none of these renews the
   session. Repeat with a rejected command.
3. **Boundary.** At Tuesday 14:00 UTC, attempt a draw. Verify that the room
   closes before the command can renew it. Check that all tabs lose access,
   even before cleanup runs. A player cannot take ownership.
4. **Contrast.** Repeat with an accepted host draw one second before expiry.
   Verify that the room stays open and the player's deadline stays unchanged.
   When that player expires, the host retains access.

## Hybrid persistence · PostgreSQL and Ktor

**MVP decision.** PostgreSQL is authoritative for rooms, participants,
sessions, game settings and state, cards, manual marks, draws, ordered claims,
validation results, winners, stream sequences and idempotency records.
Keep live sockets, heartbeats, online presence, event distribution and local
rate-limit counters in memory. Rebuild presence from authenticated connections.

### Exercise: restart after a committed draw

1. **Concept.** Distinguish a committed business operation from delivery of
   its WebSocket notification.
2. **Motivation.** A host may retry a draw if Ktor stops after the database
   commit but before the response or event reaches the browser.
3. **Implementation.** Keep the same test database, restart Ktor at that
   boundary, reconnect and retry the request with the same idempotency key.
4. **Tests.** Verify a single draw, the original result and no second sequence
   increment. Recover the draw in the host snapshot only. Check that offline
   players retain their cards and marks without appearing online.
5. **Review.** Explain why an in-memory event alone cannot restore the game.

### Exercise: expire one game while another is active

1. **Concept.** Separate immediate expiry from scheduled hard deletion.
   Compare hard and soft deletion and review PostgreSQL VACUUM and autovacuum.
2. **Motivation.** A room can host a second game while the first game ages out.
3. **Implementation.** Seed a finished game and an active game in the same
   room. Use distinct cards and draws, active sessions and a controllable clock.
4. **Tests.** Confirm the first game is retained just before 24 hours. At the
   deadline, verify expiry before cleanup runs. Run cleanup twice. Only the
   first game and its expired dependencies should disappear. Verify the second
   run deletes zero rows and players can resume the active game.
5. **Review.** Test a room becoming active between selection and deletion.
   Inspect batch counts and verify a failed batch can be safely retried.

## PostgreSQL refresher · Reading query plans

### Exercise: compare the claim queue and hourly cleanup

1. **Concept.** Review sequential, index, index-only and bitmap heap scans.
   Predict when scanning a small table might be cheaper than using an index.
2. **Motivation.** Compare fetching the oldest pending claim for one game
   with finding a batch of finished games past the retention deadline.
3. **Implementation.** Use a disposable PostgreSQL instance. Seed both small
   and busy rooms, refresh statistics with `ANALYZE` and inventory the indexes
   created by constraints. Run `EXPLAIN (ANALYZE, BUFFERS)` on the two SELECT
   queries using a fixed cutoff. Test one candidate at a time: a partial index
   on game ID and sequence for pending claims, then a partial index on finish
   time for finished games. Keep the data and query parameters identical.
4. **Tests.** Check that both runs return the same rows in the required order.
   Compare estimated and actual rows, loops, sorts, buffer hits and reads,
   planning time and execution time. Repeat runs to separate warm-cache effects.
5. **Review.** Record which indexes justify their storage and write costs.
   Explain when an existing unique index suffices. Propose a Flyway migration
   only for a change supported by the measurements.
