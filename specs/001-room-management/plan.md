# Implementation plan — Room Management

Branch `docs/10-room-management-design` · [Design #10](https://github.com/Michael-Santos/Bingo2/issues/10) · Draft for maintainer review

[Approved specification](spec.md) · [Capability map](../../CAPABILITY-MAP.md) · [Research](research.md) · [Data model](data-model.md) · [Contracts](contracts/README.md) · [Validation guide](quickstart.md)

## Summary

Let a visitor create a named or unnamed room, share its code and return
as its sole host. A confirmed close or the earlier inactivity deadline
ends access for everyone. Serialize closure and winner confirmation on the
same room so every tab observes one result. Keep player admission, draws
and claim review in their own capabilities.

## Technical context

- Independent web builds in one repository. Run one Ktor instance behind
  a same-origin HTTPS proxy with WebSocket support. Target USD 0 per month,
  ceiling USD 5 with prior approval for paid services.
- Target Kotlin 2.x on JDK 21, Ktor 3.6.3, native DI, coroutines, Kotlinx
  Serialization, SLF4J and Logback. Use Gradle Kotlin DSL and a version catalog.
  Isolate blocking JDBC work on a bounded dispatcher. Use Exposed DSL,
  HikariCP and Flyway on PostgreSQL matching the Supabase major locally.
- Target Angular 22, strict TypeScript 6.0 and Node 26.8.1. Use standalone
  components, Signal Forms for creation, Signals for view state, RxJS for
  transport recovery, Material/CDK for accessible dialogs and SCSS.
  Verify compatibility and pin versions, wrapper and lockfile at setup.
- Measure 30 simultaneous creations independently from the MVP load profile
  of one host plus 30 players. Require zero duplicate codes or conflicting
  outcomes. Exercise a 31st eligible player once admission exists.
- The maintainer approved at most 50 Unicode code points after trimming
  the optional room name. Use the same rule for the Angular counter and
  backend validation. See the [Unicode walkthrough](../../docs/learning/frontend.md#counting-unicode-code-points).
- Generate codes with JDK `SecureRandom`. PostgreSQL enforces uniqueness.
  Allow five total insert attempts per new creation, including the first.
  Track collisions and exhausted allocations as separate aggregate counters
  without room codes, names or identifiers. See the [collision walkthrough](../../docs/learning/database.md#room-code-collisions).
- Approved idempotency strategy for creation and closure. Angular generates
  one UUIDv4 per intent. PostgreSQL reserves the scoped key atomically and
  retains only committed successes for a fixed 24 hours by default.
- Approved host recovery window. For five minutes from successful creation,
  the original verified browser can recover the same host session by
  repeating the same attempt. Retries never extend this window. The normal
  session and the idempotency receipt keep their independent deadlines.

## Constitution Check

[Constitution](../../.specify/memory/constitution.md) · [Guides](../../docs/README.md)

Pre-research review passed. The three stories require the approved layered
stack, host authority, audience-specific recovery, transactional ordering,
contract-first design and critical-path TDD. No exceptions are requested.

Post-design review passed for planning. No conflicts with the relevant guides
or complexity exceptions were identified. Implementation evidence is pending.

| Principle | Design and verification |
| --- | --- |
| I | Separate builds. Routes translate HTTP, services own rules and transactions, repositories own SQL. Angular groups by feature. |
| II | Use the stack above. Constructor-inject clock, code generator and persistence for isolated tests. |
| III | Validate configuration at startup. Enforce server-side session, room, origin, CSRF, throttling, scoped retries and both deadlines. Test wrong-room and revoked credentials. |
| IV | Review [OpenAPI](contracts/openapi.yaml) and [AsyncAPI](contracts/asyncapi.yaml) first. Test role isolation, missing terminal events and recovery against the [communication guide](../../docs/architecture/real-time-communication.md). |
| V | Apply [testing strategy](../../docs/development/testing-strategy.md) and the story matrix below. Require failing tests before each critical rule. |
| VI | Use [concurrency rules](../../docs/architecture/concurrency.md), transactional sequence increments, post-commit events, UTC and bounded cleanup. Verify rollback and restart. |
| VII | Use English, the [glossary](../../docs/domain/glossary.md) and [coding standards](../../docs/development/coding-standards.md). Map typed outcomes to RFC 9457. Review shared session design in a ticket-linked ADR before implementation. |
| VIII | Link epic, stories, technical issues and PRs under [GitHub Flow](../../docs/development/git-workflow.md). Run analysis after tasks, CI checks per build and [deployment checks](../../docs/operations/deployment.md) before release. |
| IX | Use the [learning plan](../../docs/learning/README.md) to review retry evidence, row locking and recovery with the maintainer. Add test results during delivery. |

## Project structure

Proposed paths relative to the repository root. The design documents live
under `specs/001-room-management/`. Serve Swagger UI from the reviewed contract.

```text
compose.yaml
backend/
  gradle/libs.versions.toml
  src/main/kotlin/bingo/rooms/{routes,services,domain,repositories}/
  src/main/resources/db/migration/
  src/test/kotlin/bingo/rooms/
frontend/
  src/app/rooms/{create,host,data-access}/
  e2e/rooms/
performance/rooms/
```

Keep component tests beside their components. Register sockets in memory.
Persist room state and stream positions in PostgreSQL. Let the service call
the game module within the same transaction when that module exists.

## Delivery and verification order

Use Given/When/Then and Red, Green, Refactor. Each critical test must block
its implementation in the subsequent task breakdown. Cover all acceptance
scenarios in the approved specification, including failures.

| Slice | Rules and outcomes | First evidence |
| --- | --- | --- |
| US1 creation | FR-001–005, SC-001–002 | Test input, authorization, collision exhaustion, rollback, parallel inserts and lost responses. Verify one host and stable code. |
| US2 closure | FR-006–007, FR-010–011, SC-003–004 and SC-006 | Test cancellation, forbidden access, simultaneous closes, missed notices, pending claims and both commit orders. |
| US3 return | FR-008–009 and FR-007, SC-005 | Advance a controlled clock across each deadline. Exercise restart, reconnect, stale timers and failure to renew on passive reads. |

Use JUnit Jupiter and MockK for focused rules, Ktor Test Host for HTTP and
socket boundaries and Testcontainers with real PostgreSQL connections for
migrations, locks and rollback. Use Vitest, TestBed and Angular Testing Library
for component behavior, Playwright for multi-tab flows and k6 for concurrency.
Use prepared game and membership states in early tests. Require real
multi-session integration before declaring the full MVP scenarios complete.
