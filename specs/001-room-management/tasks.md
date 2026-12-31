# Tasks — Room Management

[Planning ticket #11](https://github.com/Michael-Santos/Bingo2/issues/11) · [Spec](spec.md) · [Plan](plan.md) · [Data model](data-model.md) · [Contracts](contracts/README.md) · [Validation](quickstart.md)

## Execution rules and paths

All paths start at the repository root except feature documents, which
resolve under `specs/001-room-management/`. Each numbered group is one
technical ticket. Its prerequisites refer to group numbers. Finish the
required groups and the linked test gates before implementing behavior.
Within a group follow task order, except independent [P] entries.
Use one active technical ticket at a time. Parallel examples identify
independent work within a ticket or options for a future team.

RED means write a Given/When/Then test and demonstrate the expected behavioral
failure before the corresponding implementation. Use minimal compiling seams
where needed. A broken build is insufficient evidence. Repeat per rule,
then pass, refactor and rerun before completing the group. Keep tests green
on every merged branch. Validate real Ktor messages against the reviewed
contracts, including unsuccessful requests and unauthorized audiences.

Apply the [constitution](../../.specify/memory/constitution.md),
[testing thresholds](../../docs/development/testing-strategy.md) and
[Git workflow](../../docs/development/git-workflow.md) to each group.
Use the ticket number on the branch, commits and PR. Record test evidence
and learning outcomes before requesting review. Only the maintainer can
authorize merge. The checklist below describes future work.

## Phase 1 — Setup

Verify the stack and review the shared trust boundary before implementation.

### Group 1

**Bootstrap independent builds and room contract checks**

Requires the approved design and task breakdown.

- [X] T001 [P] Review the session trust boundary, storage, recovery expiry and alternatives with the maintainer. Record the ticket-linked decision in docs/architecture/decisions/0014-host-session-recovery.md and index it in docs/architecture/decisions/README.md before security work.
- [X] T002 [P] Pin compatible JDK 21, Kotlin, Ktor and test tools in backend/gradle/libs.versions.toml and backend/build.gradle.kts. Commit the wrapper, verify backend/gradlew.bat test and review dependencies against research.md.
- [X] T003 [P] Bootstrap strict standalone Angular, Material, Vitest and Playwright in frontend/package.json and frontend/angular.json. Pin Node and npm, commit frontend/package-lock.json and proxy REST and WebSocket through frontend/proxy.conf.json.
- [X] T004 [P] Define isolated PostgreSQL matching the deployment major in compose.yaml and example settings without credentials in .env.example. Document local setup and test-only secret generation in docs/development/local-setup.md.
- [X] T005 Run independent builds, formatting, static checks, schema and example validation for both contracts in .github/workflows/verify.yml. Publish Kover and Vitest coverage with separate branch reports. Verify a deliberate invalid fixture fails.

## Phase 2 — Blocking foundations

Start story delivery only after clean migrations, isolated tests, bootstrap and access checks pass.

### Group 2

**Establish room storage and transactional test fixtures**

Requires group 1.

- [ ] T006 [P] RED Verify blank database migration, named constraints, lookup indexes, duplicate codes and host rejection, foreign keys, Unicode lengths, UTC round trips across DST and full rollback using Testcontainers in backend/src/test/kotlin/bingo/rooms/RoomSchemaTest.kt.
- [ ] T007 [P] RED Exercise missing keys, unsafe origins, invalid durations and redaction of sensitive values in backend/src/test/kotlin/bingo/rooms/RoomConfigurationTest.kt.
- [ ] T008 After T006, configure Flyway, UTC Hikari connections and a bounded JDBC dispatcher for service-owned Exposed transactions in backend/src/main/kotlin/bingo/rooms/repositories/RoomDatabase.kt.
- [ ] T009 After T006 and T008, implement named constraints, keys, relationships and expiry indexes in backend/src/main/resources/db/migration/V1__rooms.sql per [data-model.md](data-model.md#ownership-and-identity) for `rooms.id`, `rooms.code`, `rooms.name`, `rooms.created_at`, `rooms.last_activity_at`, `rooms.expires_at`, `rooms.closed_at`, `rooms.close_reason`, `rooms.final_outcome`, `rooms.room_sequence`, `rooms.host_sequence`, `room_sessions.id`, `room_sessions.room_id`, `room_sessions.role`, `room_sessions.credential_digest`, `room_sessions.last_activity_at`, `room_sessions.expires_at`, `room_sessions.revoked_at`.
- [ ] T010 After T006 and T009, implement scoped receipts, browser contexts, foreign keys and cleanup indexes in backend/src/main/resources/db/migration/V2__room_receipts.sql per [data-model.md](data-model.md#ownership-and-identity) for `browser_contexts.id`, `browser_contexts.credential_digest`, `browser_contexts.csrf_binding`, `browser_contexts.expires_at`, `command_receipts.scope_id`, `command_receipts.operation`, `command_receipts.request_key`, `command_receipts.normalized_request`, `command_receipts.room_id`, `command_receipts.session_id`, `command_receipts.recovery_secret`, `command_receipts.recover_until`, `command_receipts.expires_at`.
- [ ] T011 After T007, validate configuration at startup, inject a UTC Clock, wire the database and configure sanitized logs in backend/src/main/kotlin/bingo/Application.kt and backend/src/main/resources/logback.xml.
- [ ] T012 Build a controllable clock, two independent database connections, creator barriers, prepared host/player sessions and isolated room fixtures in backend/src/test/kotlin/bingo/rooms/RoomFixtures.kt. Run both foundational suites green.

### Group 3

**Protect browser context and room access boundaries**

Requires group 2.

- [ ] T013 [P] RED Contract-test getBrowserContext using Ktor Test Host in backend/src/test/kotlin/bingo/rooms/BrowserContextContractTest.kt. Verify reuse, separated HttpOnly and readable cookies, no-store, production cookie flags, throttling and documented problems.
- [ ] T014 [P] RED Deny wrong-room identities, absent proof, expired or revoked sessions, code-only access, forged origins and CSRF, mismatched context and excessive requests or upgrades in backend/src/test/kotlin/bingo/rooms/RoomAccessTest.kt.
- [ ] T015 After T013 and T014, persist opaque context and session digests with CSRF binding in backend/src/main/kotlin/bingo/rooms/repositories/AccessRepository.kt. Implement scoped ownership and independent browser renewal in backend/src/main/kotlin/bingo/rooms/services/RoomAccess.kt.
- [ ] T016 After T013–T015, expose bootstrap, trusted-origin and CSRF validation, rate limits with retry hints, typed RFC 9457 responses and Swagger UI from contracts/openapi.yaml in backend/src/main/kotlin/bingo/rooms/routes/BrowserContextRoutes.kt. Verify no raw cookie or context secret leaks.

## Phase 3 — US1 · Create and share a room (P1)

**Goal.** Create an optional named room and show a stable invitation to the sole host.

**Independent check.** With an empty database, use the host form, interrupt a
creation response and repeat the same request. Verify one room, one host,
the same code across tabs and no privileges in a code-only browser. Run
30 concurrent independent creations. This is the first demonstration slice.

### Group 4

**Allocate unique invitation codes and validate room names**

Requires group 3.

- [ ] T017 [P] [US1] RED Exercise optional, repeated, blank and padded labels, emoji boundaries and invalid types in backend/src/test/kotlin/bingo/rooms/RoomNameTest.kt using quickstart.md.
- [ ] T018 [P] [US1] RED Force four then five code conflicts, leading zeros, unrelated database failures and simultaneous creators with the same first candidate in backend/src/test/kotlin/bingo/rooms/RoomAllocationTest.kt. Assert attempt counts and rollback.
- [ ] T019 [US1] After T017, implement trimmed code-point validation and request comparison values in backend/src/main/kotlin/bingo/rooms/domain/RoomName.kt per data-model.md rooms.name.
- [ ] T020 [US1] After T018 and T019, inject SecureRandom candidates in backend/src/main/kotlin/bingo/rooms/domain/RoomCode.kt and implement targeted conflict handling and bounded retries in backend/src/main/kotlin/bingo/rooms/repositories/RoomRepository.kt per data-model.md rooms.code. Count collisions and exhausted allocations separately without identifiers.

### Group 5

**Reserve creation attempts and recover lost host credentials**

Requires group 4.

- [ ] T021 [P] [US1] RED Race same-key attempts on real connections in backend/src/test/kotlin/bingo/rooms/CreationReceiptTest.kt. Cover commit, rollback, changed input, independent contexts, exact expiry before and after cleanup and one winner on replacement.
- [ ] T022 [P] [US1] RED Drop the first response, retry at 4:59 and 5:00, cross the cutoff waiting for a lock, revoke, restart and deliver a stale timer in backend/src/test/kotlin/bingo/rooms/HostRecoveryTest.kt. Verify no access or deadline extension through replay.
- [ ] T023 [US1] After T021, implement atomic insert, conflict re-read, locked expiry replacement and fixed retention in backend/src/main/kotlin/bingo/rooms/repositories/ReceiptRepository.kt. Preserve live receipts on errors and retain only successful outcomes.
- [ ] T024 [US1] After T022, bind encrypted recovery material to its original context, attempt and session with an approved authenticated encryption library in backend/src/main/kotlin/bingo/rooms/services/HostRecovery.kt. Enforce the deadline before decrypting, clear on revocation and schedule erasure with startup reconciliation.
- [ ] T025 [US1] After T021–T024, coordinate allocation, a single non-playing host, receipt, deadlines and initial stream positions in one READ COMMITTED transaction in backend/src/main/kotlin/bingo/rooms/services/CreateRoom.kt. Return typed replay, rejection and collision results. Verify failures leave no partial state.

### Group 6

**Expose room creation and authorized host snapshots**

Requires group 5.

- [ ] T026 [P] [US1] RED Test createRoom against contracts/openapi.yaml in backend/src/test/kotlin/bingo/rooms/CreateRoomContractTest.kt. Check request headers, normalized retries, invalid UUID versions, cookies, 201/200, 400/401/403/409/410/429/503 and unexpected failures.
- [ ] T027 [P] [US1] RED Exercise getHostRoom requests and responses in backend/src/test/kotlin/bingo/rooms/HostSnapshotContractTest.kt. Verify coherent state and positions under concurrent updates, private data exclusions, denied player access, expired proof and terminal fixtures.
- [ ] T028 [US1] After T027, read a coherent host snapshot in backend/src/main/kotlin/bingo/rooms/services/HostSnapshot.kt using one query or a read-only REPEATABLE READ transaction. Apply both deadlines on access and deny unauthorized or closed-room reads.
- [ ] T029 [US1] After T026–T028, bind POST /rooms and GET /rooms/{roomId} under /api/v1 in backend/src/main/kotlin/bingo/rooms/routes/RoomRoutes.kt. Scope the host cookie to the room path, enforce no-store and map errors to the contract. Run real request and response validation.

### Group 7

**Create and reopen a room from the Angular host screen**

Requires group 6.

- [ ] T030 [P] [US1] RED Cover the visible counter, plain-text rendering, duplicate clicks, blank and repeated names, retry errors and absence of player controls in frontend/src/app/rooms/create/create-room.spec.ts.
- [ ] T031 [P] [US1] RED Use Playwright in frontend/e2e/rooms/create.spec.ts to create named and unnamed rooms, lose a response before headers, restore in a second tab and deny control to a code-only browser.
- [ ] T032 [US1] After T030 and T031, bootstrap the browser context and retain the pending UUIDv4, original form and context in tab storage in frontend/src/app/rooms/data-access/room-client.ts. Reuse only for the same intent, stop automatic retries at the cutoff and restore known rooms by GET.
- [ ] T033 [US1] After T030–T032, implement Signal Forms, accessible errors, safe sharing of the stable code and host-only snapshot rendering in frontend/src/app/rooms/create/create-room.ts and frontend/src/app/rooms/host/host-room.ts. Wire frontend/src/app/app.routes.ts and test the Angular proxy end to end.
- [ ] T034 [US1] Run the SC-002 batch of 30 independent creations and a replay using performance/rooms/create.js. Assert distinct codes, unchanged replay identity and no extra rows via backend/src/test/kotlin/bingo/rooms/CreationReceiptTest.kt. Record the baseline in quickstart.md.

## Phase 4 — US2 · Close a room deliberately (P1)

**Goal.** Confirm permanent closure once, publish one consistent outcome
and preserve any already confirmed winner.

**Independent check.** Seed open rooms with authorized host and player
fixtures. Cancel, deny an outsider, close from two tabs and reverse the
order of competing commands. Assert the persisted result, one final notice
and no subsequent access. Group 14 repeats this with live integrations.

### Group 8

**Serialize room closure and winner confirmation**

Requires group 6.

- [ ] T035 [P] [US2] RED Test wrong host, wrong room, cancellation without mutation, revocation, duplicate commands, no game, active game, pending review, unconfirmed verdict and earlier completed results in backend/src/test/kotlin/bingo/rooms/CloseRoomTest.kt.
- [ ] T036 [P] [US2] RED Coordinate two real PostgreSQL connections with barriers in backend/src/test/kotlin/bingo/rooms/ClosureRaceTest.kt. Force both close versus confirmation orders, simultaneous closes, rollback and stale requests after code reuse. Assert one durable outcome and one ROOM increment.
- [ ] T037 [US2] After T035 and T036, define outcome rules and a game participation boundary in backend/src/main/kotlin/bingo/rooms/domain/ClosureOutcome.kt and backend/src/main/kotlin/bingo/rooms/services/GameClosure.kt. Use a no-active-game implementation and transaction-aware prepared game fixtures in backend/src/test/kotlin/bingo/rooms/PreparedGame.kt until the game module exists.
- [ ] T038 [US2] After T035–T037, lock room, game, affected sessions and claims in stable order in backend/src/main/kotlin/bingo/rooms/repositories/ClosureRepository.kt. Recheck authority and server time after waits. Coordinate receipt locks with recovery so no inverse lock order is introduced.
- [ ] T039 [US2] After T035–T038, implement shared manual and expiry transitions in backend/src/main/kotlin/bingo/rooms/services/CloseRoom.kt. Atomically end active play, cancel unresolved claims, preserve committed wins, revoke sessions, erase recovery material and persist reason, outcome and sequence. Capture the audience before revocation and return a publication only after commit.

### Group 9

**Deliver authorized closure commands and terminal notifications**

Requires group 8.

- [ ] T040 [P] [US2] RED Validate closeRoom in backend/src/test/kotlin/bingo/rooms/CloseRoomContractTest.kt against contracts/openapi.yaml. Exercise CSRF, role and room binding, exact authorized 204 replay, stale access, unknown rooms and documented errors. Verify minimal 410 for proven former members only.
- [ ] T041 [P] [US2] RED Validate ROOM_CLOSED and envelope schema against contracts/asyncapi.yaml in backend/src/test/kotlin/bingo/rooms/ClosureSocketTest.kt. Reject untrusted upgrades, revoked proof and cross-room delivery. Force rollback, concurrent disconnect and lost final event.
- [ ] T042 [US2] After T040, expose DELETE with scoped idempotency in backend/src/main/kotlin/bingo/rooms/routes/CloseRoomRoutes.kt and integrate verified terminal lookup into backend/src/main/kotlin/bingo/rooms/services/HostSnapshot.kt. Reject further commands and prevent stale references from acting on a new room.
- [ ] T043 [US2] After T041 and T042, wire authenticated room WebSockets in backend/src/main/kotlin/bingo/rooms/routes/RoomEvents.kt and post-commit terminal delivery in backend/src/main/kotlin/bingo/rooms/services/RoomConnections.kt. Stop ordinary sends, notify the captured audience exactly once per live connection in the normal path and terminate sockets. Verify both HTTP and event orders.

### Group 10

**Confirm room closure and reconcile the final result across tabs**

Requires group 7 and group 9.

- [ ] T044 [P] [US2] RED Check focus, optional label, code, permanent loss of access, active game and pending claim warnings even from stale views in frontend/src/app/rooms/host/close-room-dialog.spec.ts. Dismissal sends no request.
- [ ] T045 [P] [US2] RED Model duplicate, missed and reordered notices, both winner outcomes, non-host denial and revoked access across tabs with Playwright in frontend/e2e/rooms/closure.spec.ts. Use prepared states and separate browser contexts.
- [ ] T046 [US2] After T044 and T045, implement keyboard-accessible confirmation and cancellation in frontend/src/app/rooms/host/close-room-dialog.ts and frontend/src/app/rooms/host/host-room.ts. Generate one fresh command key on confirmation and disable repeat submission.
- [ ] T047 [US2] After T045 and T046, converge HTTP and WebSocket results in frontend/src/app/rooms/data-access/terminal-state.ts. Fetch the notice after an ambiguous 204 or lost final event, never infer a winner, discard stale snapshots, clear private state and stop retries on closure. Render safe unavailable states for missing proof.

## Phase 5 — US3 · Recover access until expiry (P1)

**Goal.** Restore an authorized host until either inactivity deadline,
even across restarts. Stop access in every tab at expiry.

**Independent check.** Seed an open room and use a controlled UTC clock.
Restore at one second before expiry, advance to equality with an open
dialog and verify expiry in every tab. Repeat with an active player.

### Group 11

**Enforce room and participant deadlines across restarts**

Requires group 9.

- [ ] T048 [P] [US3] RED Advance a controlled clock before, at and after both deadlines in backend/src/test/kotlin/bingo/rooms/ActivityPolicyTest.kt. Include DST, host idle with active players, player-only expiry, accepted actor activity, passive reads, rejected commands and a late confirmation.
- [ ] T049 [P] [US3] RED Exercise stale timers, startup reconstruction, expiry during a lock wait, offline hosts, missed events, duplicate cleanup and retained unrelated rooms on PostgreSQL in backend/src/test/kotlin/bingo/rooms/RoomExpiryTest.kt. Verify the cleanup job never deletes live sessions, valid receipts or retained games.
- [ ] T050 [US3] After T048, centralize the constitutional activity allowlist and earlier-deadline rule in backend/src/main/kotlin/bingo/rooms/domain/ActivityPolicy.kt. Renew only the actor and room on eligible activity. Expire individual players independently.
- [ ] T051 [US3] After T048–T050, implement backend/src/main/kotlin/bingo/rooms/services/RoomExpiry.kt and bind it to every read, command, replay and delivery path. Recheck locked deadlines, commit expiry before rejection, reschedule on activity and rebuild timers on restart. Reuse the closure transition without transferring ownership.
- [ ] T052 [US3] After T049 and T051, implement configurable hourly bounded deletion in backend/src/main/kotlin/bingo/rooms/repositories/RoomCleanup.kt. Respect receipt, proof and game retention independently, recheck eligibility under lock, delete in foreign-key order and expose sanitized counts.

### Group 12

**Restore host tabs after connection loss and missed events**

Requires group 10 and group 11.

- [ ] T053 [P] [US3] RED Validate HEARTBEAT against contracts/asyncapi.yaml in backend/src/test/kotlin/bingo/rooms/HeartbeatContractTest.kt. Check configurable cadence, ROOM plus only the authorized personal stream, unchanged counters, no draws and no activity renewal.
- [ ] T054 [P] [US3] RED Simulate lost heartbeats, reconnect, buffering, duplicates, gaps, late snapshots, terminal 410 and bounded transient retries with virtual time in frontend/src/app/rooms/data-access/room-sync.spec.ts.
- [ ] T055 [P] [US3] RED Reopen after tab or browser loss, restart Ktor, drop the last event and cross expiry with two tabs in frontend/e2e/rooms/restore.spec.ts. Assert stable identity before expiry and no controls afterwards.
- [ ] T056 [US3] After T053, implement backend/src/main/kotlin/bingo/rooms/services/RoomHeartbeat.kt and bind it in backend/src/main/kotlin/bingo/rooms/routes/RoomEvents.kt. Check membership at delivery, report committed positions to each audience and stop on expiry or shutdown.
- [ ] T057 [US3] After T054–T056, implement configurable 5-second heartbeat and 15-second silence defaults with RxJS and Signals in frontend/src/app/rooms/data-access/room-sync.ts and frontend/src/app/rooms/host/host-room.ts. Subscribe before snapshot, allow one recovery per tab and room, replay newer events in order, recheck gaps and fall back to terminal lookup on refusal.

## Phase 6 — Polish and cross-cutting verification

Groups 1–13 form the current delivery scope. Group 14 is a separate
pre-release gate that requires later capabilities. Keep it out of the
prerequisites for building those capabilities.

### Group 13

**Verify room delivery, load and recovery evidence**

Requires group 12.

- [ ] T058 [P] Run the quickstart.md matrix against clean and upgraded local databases. Check rollback, auth, race repetitions, restart and retry evidence. Document reproducible commands, blockers and coverage per application and risk area in quickstart.md.
- [ ] T059 [P] Audit backend/src/main/kotlin/bingo/rooms/repositories/RoomRepository.kt with representative query plans and bounded reads. Record index rationale, redaction checks, collision metrics and graceful shutdown evidence in docs/operations/room-verification.md.
- [ ] T060 [P] Update docs/learning/database.md and docs/learning/frontend.md with tested Unicode, retry and concurrency examples. Link evidence from docs/learning/README.md after maintainer review.
- [ ] T061 Review .github/workflows/verify.yml for independent green checks, contract drift, lint and coverage reports. Link story-level evidence in tracking.md and leave the real-session release gate open.

### Group 14

**Verify room closure with live player, game and claim modules**

Requires group 13. Also requires the live membership, gameplay, drawing, claim and result capabilities.

- [ ] T062 [P] RED Replace prepared states in a dedicated backend/src/test/kotlin/bingo/rooms/LiveGameClosureTest.kt suite. Require the real game and claim stores in one transaction, both winner orders, pending review and verdict, blocked late draws and claims, preserved prior results and rollback.
- [ ] T063 [P] RED Exercise real player admission, refresh, room code stability across games, missed closure, expiry and role-specific notices via independent Playwright contexts in frontend/e2e/rooms/live-participants.spec.ts. Include admission of an eligible 31st player.
- [ ] T064 After T062 and T063, connect the real modules through backend/src/main/kotlin/bingo/rooms/services/GameClosure.kt and backend/src/main/kotlin/bingo/Application.kt. Bind admission and game commands to the same room lock, enforce session invalidation, wire player terminal handling in frontend/src/app/rooms/data-access/terminal-state.ts and replace the temporary empty-game binding.
- [ ] T065 After T064, run performance/rooms/live.js with one host and 30 real players. Measure latency percentiles, delivery, errors, pool use and reconnect time. Verify one consistent outcome for every participant. Record evidence in quickstart.md before closing affected stories and the epic.

## Acceptance coverage

Case numbers follow the numbered scenarios within each story in [spec.md](spec.md).
The first column of tasks identifies the blocking tests or validation harness.

| Story and cases | Requirements | Outcomes | Tests and checks | Implementation |
| --- | --- | --- | --- | --- |
| US1.1–2 | FR-001, FR-002, FR-003, FR-004 | SC-001, SC-002 | T017, T018, T026, T030, T031, T034 | T019–T020, T025, T029, T032–T033 |
| US1.3–4 | FR-003, FR-004, FR-005 | SC-001, SC-002 | T018, T021–T022, T026, T031 | T020, T023–T025, T029, T032 |
| US1.5 | FR-003, FR-004, FR-009 | SC-001, SC-005 | T027, T031, T055, T063 | T028–T029, T032–T033, T057 |
| US2.1–2, 6 | FR-006, FR-010 | SC-003 | T044–T045 | T046 |
| US2.3–5 | FR-006, FR-007 | SC-003, SC-004 | T014, T035, T040–T041, T045, T063 | T038–T039, T042–T043, T047, T064 |
| US2.7–9 | FR-007, FR-010, FR-011 | SC-004, SC-006 | T035–T036, T041, T045, T062–T063, T065 | T037–T039, T043, T047, T064 |
| US3.1 | FR-009 | SC-005 | T027, T053–T055 | T028–T029, T056–T057 |
| US3.2–4 | FR-007, FR-008, FR-009 | SC-004, SC-005 | T048–T049, T053–T055, T063 | T050–T052, T056–T057, T064 |

## Dependencies and delivery strategy

```mermaid
flowchart TD
    Setup["1 · Setup"] --> Base["2–3 · Foundations"]
    Base --> Create["4–6 · Creation API"]
    Create --> Form["7 · Host UI"]
    Create --> Close["8–9 · Closure API and events"]
    Form --> Confirm["10 · Confirmation UI"]
    Close --> Confirm
    Close --> Expiry["11 · Expiry"]
    Expiry --> Sync["12 · Reconnection"]
    Confirm --> Sync
    Sync --> Checks["13 · Current verification"]
    Checks --> Live["14 · Live release gate"]
    Future["Participation, games, draws, claims and results"] --> Live
```

Deliver US1 first, then US2 and US3. Seed fixtures to verify each story
without manually completing prior stories. Expose the open-room increment
only for controlled testing until closure and expiry are complete.
Keep the [capability map](../../CAPABILITY-MAP.md) delivery order. Require
the full release gate before signing off the affected MVP scenarios.

### Parallel examples

- US1 — T017 and T018 use distinct suites after group 3.
- US2 — T040 and T041 test independent transports after group 8.
- US3 — T053, T054 and T055 exercise server, client and browser behavior
  after groups 10 and 11. Use isolated databases and clocks.
