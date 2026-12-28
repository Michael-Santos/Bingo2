# Bingo2 Constitution

The maintainer ratified the first edition under
[issue #3](https://github.com/Michael-Santos/Bingo2/issues/3).

Use the [documentation index](../../docs/README.md) to find the technical guides.
Their requirements implement the principles below. The constitution takes
precedence in a conflict. During each Spec Kit Constitution Check, consult the
guides relevant to the feature and record any conflicts for resolution.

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

Follow the [communication guide](../../docs/architecture/real-time-communication.md)
for role-specific heartbeats, reconnect timing, ordered replay of buffered events
and snapshot recovery. Never expose draw history to players.

### V. Quality and testing

Critical rules MUST follow Red, Green, Refactor. Business behavior MUST have
automated tests. Tests MUST use Given/When/Then and cover failure paths.
Reviewers MUST assess behavior alongside progressive and risk-based coverage
targets. See the [testing strategy](../../docs/development/testing-strategy.md).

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

Use short service-owned transactions, database constraints and idempotent
commands. Serialize admission and game start per room, and draws and claims
per game. Keep instants in UTC. Apply the rules for retention, isolation,
draw timing and performance in the
[persistence and concurrency guide](../../docs/architecture/concurrency.md).

### VII. Development practices

Code, comments, repository documentation and Spec Kit artifacts MUST use English.
Changes MUST follow the development workflow below.

Follow the [coding standards](../../docs/development/coding-standards.md)
for design, naming, documentation, typed business outcomes, exception handling,
logging, dependency reviews and refactoring. Use the [glossary](../../docs/domain/glossary.md)
across code and contracts. Define OpenAPI and AsyncAPI contracts before
implementation as specified in the
[communication guide](../../docs/architecture/real-time-communication.md).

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

#### Delivery and operations

Apply the Definition of Ready and Definition of Done in the
[Git workflow](../../docs/development/git-workflow.md). Release the monorepo
at functional milestones under one product version. Production deployments and
rollbacks require separate manual approval.

Run one Ktor instance for the MVP. Use Recreate with graceful shutdown and
automatic session recovery. Target USD 0 and cap total infrastructure spending
at USD 5 per month. Obtain explicit approval for any paid service. Follow the
[deployment guide](../../docs/operations/deployment.md) for environment isolation,
rollback compatibility, recovery objectives and drills.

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

Review this constitution as needed when requirements, architecture or operating
constraints change. The maintainer has final authority over amendments.

- Every amendment MUST link a GitHub issue and go through a pull request.
  Explain the rationale, affected principles, migration needs and proposed
  version change. Include an ADR for significant architectural decisions.
- Reviewers MUST check compliance with the adopted principles and identify
  affected guides and Spec Kit artifacts. Update affected documents alongside
  the amendment. AI assistants MUST disclose proposed changes to approved
  principles and obtain explicit maintainer approval before applying them.
- Record the maintainer's approval before merging. Approval of an amendment
  does not authorize Codex to merge its pull request.

Version the constitution independently of product releases. The first ratified
edition is 1.0.0. Increment MAJOR for incompatible changes, MINOR for new or
expanded principles and PATCH for clarifications or editorial corrections.
Preserve the original ratification date and update the amendment date with
each revision.

**Version**: 1.0.0 | **Ratified**: 2026-12-28 | **Last Amended**: 2026-12-28
