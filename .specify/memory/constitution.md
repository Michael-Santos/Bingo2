# Bingo2 Constitution

Working draft for issue #3. Ratification is pending.

## Core Principles

### I. Architecture and separation of responsibilities

The monorepo MUST keep the frontend and backend independently buildable and deployable.
The backend MUST be a modular monolith organized by domain, with routes, services
and repositories in separate layers. Business rules MUST be independent of transport.
Angular code MUST be organized by feature. Only the backend may access PostgreSQL.

### II. Technology choices

The project MUST use the stack listed below. Services MUST receive dependencies
through constructors and remain testable without starting Ktor. The build MUST
pin tool versions and commit the Gradle Wrapper and npm lockfile.

### III. Security and access control

The backend MUST authenticate participants using server-side sessions and secure,
HTTP-only cookies in production. Room codes MUST NOT authorize access to a player's
card or host controls. Each request and event MUST respect room membership, role
and resource ownership. Hosts may inspect a player's card only during claim review.

The backend MUST enforce input validation, rate limits, CSRF protection and explicit
origin checks. Critical commands MUST be idempotent. Secrets MUST stay out of source
control, browser bundles and logs. Required configuration MUST be checked at startup.

#### Sliding expiration and room closure

- Track inactivity separately for the room and each participant session.
  The default window is 24 elapsed hours. Creating or joining a room starts
  the participant's session and sets the room's last activity time.
- Accepted game starts, draws, marks, unmarks, bingo claims, validation requests,
  result confirmations and configuration changes renew the room and only the
  acting participant's session. Receiving events, heartbeats, automatic
  reconnects, snapshot recovery and rejected requests renew neither clock.
- Check expiration before applying a renewal. At the deadline, an expired
  session cannot be revived by a late command. Expiring a player's session
  ends only that player's access.
- Close the room when either its inactivity deadline or the host's session
  deadline is reached, even if other participants remain active. Invalidate
  all sessions for that room, end its WebSocket connections and reject further
  access. Do not transfer ownership. A disconnected host can return while
  both the room and the host session remain valid.

### IV. Real-time communication

Business commands and queries MUST use REST. WebSocket business events MUST use a versioned
JSON envelope, past-tense SCREAMING_SNAKE_CASE names, event IDs and independent
sequences for the room, host and each player. Draw events MUST reach the host only.

Persist each stream sequence increment in the same transaction as the business
change. A missed final event must be detectable even if no later event occurs.

- Send a versioned WebSocket `HEARTBEAT` control message every 5 seconds by
  default. Report the latest committed positions for `ROOM` and either `HOST`
  or the recipient's own `PLAYER` stream. Heartbeats MUST NOT advance business
  sequences or extend session lifetime.
- Clients MUST reconnect automatically after 15 seconds without a heartbeat
  by default. Both timing values MUST be configurable.
- After reconnecting, detecting a gap or seeing a heartbeat ahead of local
  state, restore an authorized REST snapshot. Allow only one recovery request
  at a time per room per tab. Buffer events while restoring, discard duplicates
  and apply only newer events in order. Recheck unresolved gaps after recovery.
  Preserve manual marks without revealing draw history to players.

### V. Quality and testing

Critical rules MUST follow Red, Green, Refactor. Business behavior MUST have
automated tests. Tests MUST use Given/When/Then and cover failure paths.
Reviewers MUST assess behavior alongside progressive and risk-based coverage
targets. The learning plan records the targets and exercises.

Use 30 players plus one host per room as the MVP load test baseline. The MVP
MUST NOT impose a player count limit per room. Test that an otherwise eligible
31st player can join. The baseline does not guarantee server capacity.

### VI. Persistence and data integrity

PostgreSQL MUST hold all business state needed to recover a game. Live connections,
presence and event distribution may remain in memory. Publish events only after
commit. Flyway MUST manage schema changes through versioned SQL migrations.

Tables MUST use plural English snake_case names. Constraints MUST be explicitly
named. Choose keys per entity and keep join codes separate from internal IDs.
The first valid claim in server-assigned order wins. Draws MUST remain blocked
while claims await review or confirmation. A timestamp alone MUST NOT decide order.

#### MVP game history

- The system MUST retain only the data needed to run games, recover sessions,
  resolve claims and deliver results. Active games MUST survive backend restarts,
  including manual marks, draw order and pending claim decisions.
- Completing a game MUST NOT invalidate participants' sessions in an open room.
  Cleanup MUST preserve the state needed to start another game in that room.
- The system MUST delete obsolete game data after the retention period.
  It MUST NOT build a permanent game archive, player rankings or a complete
  log of individual actions for the MVP.

#### Retention and cleanup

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

#### Transaction boundaries

- Services MUST define the transaction boundary for each atomic business
  operation through a transaction manager that encapsulates Exposed and JDBC.
- All participating repositories MUST use the same transaction. They MUST NOT
  commit independently. A failed operation MUST roll back all its writes.
- Transactions MUST be short. External service calls and WebSocket delivery
  MUST occur outside the transaction. Only committed changes may produce events.

For example, joining an active game MUST persist the player, session and card
together. If card creation fails, no partial membership or join event may remain.

#### Transaction isolation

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

#### Concurrency and draw timing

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

#### Dates, times and elapsed durations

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

#### Indexing and query performance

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

### VII. Development practices

Code, comments, repository documentation and Spec Kit artifacts MUST use English.
Changes MUST follow the development workflow below.

#### Code design

Apply Clean Code and SOLID to keep behavior easy to understand, test and change.

- Give each component a clear responsibility. Separate business rules from
  infrastructure. Keep contracts focused on their consumers and preserve
  observable behavior across implementations.
- Prefer composition over inheritance. Isolate real points of variation so
  adding a supported behavior does not require changing unrelated rules.
- Keep each business rule in one authoritative place (DRY). Choose the simplest
  design that meets current requirements (KISS). Avoid speculative features,
  layers and interfaces (YAGNI). When introducing a design pattern, explain
  the concrete problem it solves in the pull request.
- Use descriptive English names and idiomatic language features. Prefer
  immutable data, Kotlin `val` and TypeScript `readonly` where appropriate.
  Name domain constants and avoid ambiguous boolean arguments.
- Reject invalid inputs and configuration early. Use guard clauses when
  they reduce nesting and make the main path easier to follow.

#### Naming conventions

Code, contracts and documentation MUST use the same terms from the
[domain glossary](../../docs/domain/glossary.md). Use `Game` consistently
across layers so a single concept remains easy to trace.

- Kotlin and TypeScript MUST use PascalCase for classes and interfaces and
  camelCase for methods, variables and properties. Omit the `I` interface prefix
  and generic `Impl` suffix. Name implementations by their distinguishing detail,
  such as `RoomRepository` and `PostgresRoomRepository`.
- Kotlin MUST use lowercase packages, PascalCase class filenames,
  SCREAMING_SNAKE_CASE constants and enum entries, and descriptive English
  test names in backticks.
- TypeScript MUST use PascalCase for type aliases and SCREAMING_SNAKE_CASE
  for global constants. Append `$` to Observable names and omit it for Signals.
- Angular MUST use kebab-case feature directories and filenames. Keep related
  files together with a shared basename, such as `player-card.ts`,
  `player-card.html` and `player-card.scss`. Component selectors MUST use
  the `app-` prefix and kebab-case, such as `app-player-card`.
- REST resource names MUST be plural and kebab-case, such as `bingo-claims`.
  Use camelCase for query parameters and JSON fields across REST and WebSocket.
  Request and response DTO names MUST end in `Request` and `Response` respectively.
  Optional business error codes MUST use SCREAMING_SNAKE_CASE when present.
  WebSocket event names MUST follow principle IV, as in `BINGO_CLAIM_SUBMITTED`.

#### Error handling

- Services MUST return typed outcomes for expected business decisions. Use
  Kotlin sealed types for alternatives such as a successful join, a missing
  room or a duplicate name. Callers MUST handle each alternative
  explicitly. A completed review that finds a bingo claim invalid is a normal
  game result.
- Infrastructure failures and unexpected faults MUST propagate as exceptions.
  The HTTP layer MUST handle these centrally with Ktor StatusPages. A failed
  database lookup MUST NOT be reported as a missing room.
- Keep HTTP concerns out of the domain. The REST layer MUST map typed outcomes
  to responses and use the same RFC 9457 Problem Details format for all REST
  errors, including errors handled by StatusPages. Use `application/problem+json`,
  an appropriate HTTP status and a stable `type`. Add a stable `code` only when
  a business rule needs a short identifier. Clients MUST NOT parse human-readable
  messages to choose behavior. Never expose internal exception details.

#### Logging and observability

- The backend MUST use SLF4J and Logback. Render logs as readable text locally
  and structured JSON in production. Include a UTC timestamp, level and stable
  event name. Log elapsed time as `durationMs` for timed operations.
- Assign each incoming request a unique `correlationId`. Include it in related
  log entries across coroutine boundaries, including any WebSocket publication
  triggered after commit. Keep event IDs independent so one request can produce
  multiple events. A successful send alone cannot confirm client receipt.
- Use DEBUG for diagnostics, INFO for key lifecycle events, WARN for recoverable
  disruptions and ERROR for unexpected failures. Log each exception once at
  its handling boundary. Expected business decisions MUST NOT generate ERROR logs.
- Logs MUST exclude credentials, cookies, session identifiers, room codes,
  player names, card contents and raw payloads. Apply these rules to exception
  details too. Use internal identifiers only when needed for diagnosis.

#### Code documentation

- Use KDoc for Kotlin and JSDoc for TypeScript. Document complex business rules,
  side effects and public contract details that callers cannot infer from names
  and types. For example, document when submitting a claim freezes a card and
  when the player can edit it again.
- Explain the reasoning behind non-obvious decisions. Omit comments that repeat
  the code. Changes to behavior MUST update affected documentation in the same
  pull request.
- Remove commented-out code. Every TODO in source code MUST reference a GitHub
  issue so reviewers can track the remaining work.

#### Contract-first REST APIs

- During technical planning, define each new or changed REST operation in a
  version-controlled OpenAPI contract before implementing it. Specify the method,
  path, access requirements, parameters, request body where applicable, response
  statuses, media types and schemas, including RFC 9457 errors. Swagger UI MUST
  display the same contract used by the backend and frontend.
- If requirements change during implementation, revise the contract first.
  Identify affected consumers and explain any incompatible changes in the pull
  request. Keep the contract, affected code and tests in sync in the same change.
- Integration tests MUST check requests and actual Ktor responses against the
  OpenAPI contract for successful operations and documented failure cases.

#### Contract-first WebSocket events

- During technical planning, define each WebSocket event or control message in a
  version-controlled AsyncAPI contract before implementing it. Specify the
  channel, sender, authorized audience, relevant streams, versioned envelope, payload
  schema and required fields. Include an example for each message type.
- Use Markdown to explain business triggers, delivery rules, ordering, duplicate
  handling and recovery after disconnects or sequence gaps. Link to the AsyncAPI
  contract for message definitions. Use Mermaid sequence diagrams to show how
  REST commands, WebSocket notifications and recovery snapshots interact.
- When a flow changes, update the affected contract, documentation and diagrams
  in the same pull request so readers can trace each event to its business rule.

#### Architecture decision records

Record decisions that change module boundaries, shared contracts, data ownership
or other architectural commitments that would be costly to reverse. Keep routine
implementation choices in their GitHub issues and pull requests.

- Each architecture decision record (ADR) MUST use the shared template in the
  [decision log](../../docs/architecture/decisions/README.md). Give it a stable
  number, add it to the index and link the GitHub issue and any associated PR.
- Explain the context, decision, alternatives and consequences. Mark proposals
  as `Proposed` until the maintainer accepts or rejects them.
- Preserve accepted decisions. When a new ADR replaces one, mark the previous
  record `Superseded`, link both records to each other and update the index.
  Retain the original reasoning so readers can reconstruct the change.

#### Adopting dependencies

- Each pull request that adds a direct third-party dependency MUST explain
  the need it addresses and why the chosen library fits better than available
  platform features, existing dependencies or a small local implementation.
- For each addition, assess maintenance activity, known vulnerabilities, license
  compatibility, compatibility with the project stack, performance, artifact
  size and the cost of replacing the library. Summarize relevant trade-offs
  in the pull request so reviewers can evaluate the choice.
- If the library introduces an architectural commitment, the pull request MUST
  link the corresponding ADR. For example, adopting a framework that changes
  how modules communicate requires an ADR. A test helper confined to one suite
  normally needs only the pull request justification.

#### Dependency updates

- Configure Dependabot to check Gradle and npm for routine version updates
  weekly as each ecosystem enters the repository. Group patch and minor updates
  by ecosystem. Keep each major upgrade in a separate pull request so reviewers
  can assess compatibility and migration needs independently.
- Enable Dependabot alerts and security updates. Prioritize security fixes
  as alerts arrive, independently of the weekly version update schedule.
- Every dependency update, including a security fix, MUST pass the required
  CI checks and receive manual maintainer approval before merge. Keep automatic
  merging disabled for dependency updates.

#### Refactoring and technical debt

- Small refactorings directly related to a ticket may share its pull request.
  Structural refactorings MUST have their own GitHub issue. Keep substantial
  refactorings in separate commits from changes to functionality so reviewers
  can assess each change independently.
- Refactoring MUST preserve observable behavior. Before a substantial refactoring
  of code with coverage gaps, add characterization tests for the affected
  behavior. Run them against the original code and again after refactoring.
  Track discrepancies with the requirements separately and test any intentional
  behavior change as a distinct fix.
- Record technical debt in GitHub issues. Describe its impact and the work
  needed to resolve it. Link an existing issue if it already covers the debt.

#### AI-assisted development

- The maintainer and Codex define requirements and choose the architecture
  and technologies together. Before implementing a significant architectural
  decision or a stack change, Codex MUST discuss the options and trade-offs
  with the maintainer and obtain agreement.
- Codex handles implementation, writes and runs tests, maintains documentation
  and explains significant technical choices. All generated code MUST meet
  the same quality and review standards as other contributions.
- The maintainer reviews decisions and retains authority over merges.
  Participation in design and review MUST NOT require writing code.

### VIII. Delivery and traceability

Work MUST be traceable from an epic through a story and technical issue to its
applicable Spec Kit artifacts and pull request. Closing a story requires checking its acceptance
criteria. Closing an epic requires completing its stories.

#### Spec Kit checks

Keep the original Spec Kit templates unchanged. Apply these checks to each
feature so the template's optional test examples cannot weaken principle V.

1. **Specify and clarify.** Each functional specification MUST explicitly
   request applicable automated tests, identify critical rules requiring TDD
   and describe observable success and failure cases. Resolve ambiguities
   that affect acceptance before planning.
2. **Plan.** Record the Constitution Check in `plan.md` before research and
   repeat it after design. Check the applicable principles, contracts and
   test strategy at both points.
3. **Tasks.** Map behavior and acceptance criteria to test and implementation
   tasks by story. Each critical rule MUST have a test task that precedes
   and blocks its implementation task.
4. **Analyze.** After completing `tasks.md`, run `speckit-analyze` against
   the specification, plan and tasks before implementation. Resolve conflicts
   with the constitution in the affected artifacts and repeat the analysis.
   Implementation MUST NOT start with unresolved constitutional violations.

Keep checks proportional to the work. A small feature may use concise scenarios
and focused tests. For documentation-only changes, verify the affected content,
links and consistency without generating unrelated feature artifacts.

#### Definition of Ready (DoR)

A ticket MUST meet the following conditions before development begins.

- The objective, scope and acceptance criteria describe a testable outcome.
- Dependencies are identified and blockers to starting work are resolved.
- Technical decisions needed to begin are settled. The ticket links to the
  applicable Spec Kit artifacts and contracts available for this stage.

Apply these checks to the ticket's purpose. A planning ticket can be ready
when it identifies the question to resolve and the expected decision record.
The implementation ticket that depends on that decision must wait for it.

#### Definition of Done (DoD)

Move a ticket to Done only after the applicable checks below pass.

- The deliverable is complete and its acceptance criteria have been verified.
- Relevant tests and required CI checks pass. Documentation-only work requires
  checks appropriate to the changed documents.
- Affected documentation, Spec Kit checklists and learning material are current.
- For repository changes, review is complete, discussions are resolved and
  the linked pull request has merged into `main` with maintainer authorization.
- The GitHub issue reflects the outcome and is closed. Verify story acceptance
  criteria and epic completion at their own level using the linked work.

#### Product releases

- Release at functional milestones using one Semantic Versioning (SemVer)
  version for the monorepo. The shared product version identifies the frontend
  and backend artifacts from the same revision. Each remains independently
  deployable. Constitution revisions follow their own version history.
- Follow GitHub Flow with short-lived branches. Release from a tested commit
  on `main` without maintaining release branches during the MVP.
- The maintainer manually starts the release workflow in GitHub Actions.
  The workflow MUST create the Git tag, generate the changelog, build versioned
  artifacts and publish the GitHub Release. Link each release to its source
  commit and the pull requests and tickets it includes.
- When a milestone requires acceptance testing, publish a release candidate
  such as `1.0.0-rc.1`. If a fix changes the candidate, issue a new candidate
  for validation. Publish the stable release from the accepted revision.
- Production deployment requires separate manual approval. Use feature flags
  only when a feature needs rollout control independent of deployment.

#### Environments and infrastructure costs

- Use Docker Compose for local development. Provision staging on demand for
  acceptance testing and stop idle resources afterwards. Keep local, staging
  and production databases and credentials separate.
- Automate temporary Angular previews per pull request only while hosting and
  builds remain free. Remove previews when pull requests close. Use the staging
  API when available and compatible. If staging is offline, fixtures may support
  UI review. Reserve integration checks for a running backend. Previews MUST
  never use production data or credentials.
- Target USD 0 per month. Total monthly infrastructure spending across all
  providers and environments MUST stay within USD 5. Any paid service requires
  explicit maintainer approval, even within this budget.
- Before choosing or changing infrastructure, assess total cost, free-tier
  limits, overage controls and the effort to migrate to another provider.
  Avoid unbounded usage charges. Configure usage alerts where available and
  enforce spending limits independently of notifications.

#### Backend deployment and recovery

- Run one Ktor instance for the MVP. Use Recreate deployments, stopping the
  previous instance before starting its replacement. Schedule deployments
  outside active games whenever practical to minimize interruptions.
- Planned stops MUST use graceful shutdown with a configurable deadline.
  Stop accepting new work, allow in-flight transactions to finish or roll back,
  close WebSocket sessions and stop background jobs before releasing the
  database pool. A stalled operation MUST NOT block shutdown indefinitely.
- After a planned restart or abrupt backend failure, clients MUST reconnect automatically
  and restore valid sessions and committed game state from authorized snapshots
  as defined in principle IV. Recovery MUST work even if no close frame arrived.
- Automated tests MUST cover both shutdown paths. Verify that saved marks,
  pending claim order and the draw lock survive a restart and that retrying
  an accepted draw with the same idempotency key cannot create another draw.

#### Rollback and roll forward

- Retain versioned release artifacts for rollback. Before redeploying an earlier
  artifact, verify compatibility with the current schema, persisted data and
  connected clients. Production rollback requires explicit manual approval
  from the maintainer. If compatibility cannot be established, roll forward
  with a tested fix.
- Use Expand and Contract for potentially breaking schema changes. Add the new
  structure alongside the old one, migrate data and consumers, and verify
  that supported rollback versions can still read and write consistent data.
  Remove the old structure in a later migration only after all active consumers
  and supported rollback targets have stopped relying on it.
- Preserve applied Flyway versioned migrations in shared environments. Use new
  migrations for corrections. An application rollback MUST NOT automatically
  reverse database migrations.

#### Disaster recovery

Measure recovery time from the start of the outage until the affected service
is usable again. Validate the following MVP objectives through recovery drills.

- For a backend restart with PostgreSQL available, target automatic recovery
  within two minutes (RTO) with zero loss of committed, unexpired data (RPO).
- After total database loss, target manual restoration of service within
  24 hours. The MVP accepts loss of all temporary game and session data.
  Rebuild the schema from versioned Flyway migrations. Automated tests MUST
  verify that a fresh database supports creating a room and playing a new game.
- Maintain a recovery runbook covering release artifacts, configuration,
  database reconstruction and service verification. During a provider outage,
  assess whether to wait or rebuild elsewhere within the infrastructure budget.
  The MVP does not require a standby environment or scheduled production backups.
- Revisit [ADR-0002](../../docs/architecture/decisions/0002-mvp-disaster-recovery.md)
  before introducing persistent accounts, rankings, statistics or game history.

### IX. Learning through implementation

Codex MUST update the [learning plan](../../docs/learning/README.md) in English
as features introduce new concepts. The goal is for the maintainer to explain,
evaluate and challenge technical decisions using real Bingo2 scenarios.

- Explain each new concept, the problem it solves, alternatives, trade-offs
  and when another approach would work better. Show how it applies to Bingo2
  using relevant code excerpts, test results and failure scenarios.
- Adapt the depth to the maintainer's familiarity. Connect new ideas to prior
  professional experience where useful and keep familiar topics brief.
- Coding exercises are optional for the maintainer. Codex MUST still perform
  the implementation and testing required by the ticket. Educational goals
  MUST NOT add unnecessary complexity.

## Technology stack

- Backend: Kotlin on JDK 21, Ktor with native dependency injection, coroutines,
  Kotlinx Serialization, Gradle Kotlin DSL and a version catalog.
- Logging: SLF4J and Logback.
- REST contracts and documentation: OpenAPI and Swagger UI.
- WebSocket contracts and documentation: AsyncAPI, Markdown and Mermaid.
- Persistence: Exposed DSL, JDBC, HikariCP, Flyway and PostgreSQL hosted by Supabase.
- Frontend: Angular, strict TypeScript, standalone components, Signals, RxJS,
  Signal Forms, Angular Material, CDK, SCSS and custom game components.
- Testing: JUnit Jupiter, MockK, Ktor Test Host, Testcontainers, Vitest, TestBed,
  Angular Testing Library, Playwright and k6.

## Development workflow

Use GitHub Flow with a branch per technical ticket and a pull request into main.
Use English Conventional Commits referencing the issue. Run applicable tests,
formatting and static checks locally and in GitHub Actions. Resolve review discussions
before merging. Codex MUST obtain explicit maintainer authorization before merging.
Squash merging is experimental.

## Governance

The maintainer reviews amendments by pull request. Each proposed change MUST state
its rationale, affected principles and migration needs. Reviews MUST check compliance
with the adopted rules. Use major versions for incompatible changes, minor versions
for new or expanded principles and patches for clarifications. Ratification requires
explicit maintainer approval after review of the remaining principles.

**Version**: 0.30.0 | **Ratified**: Pending | **Last Amended**: 2026-12-28
