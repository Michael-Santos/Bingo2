# Bingo2 learning plan

## How to use this plan

The maintainer focuses on concepts, design decisions and evidence from tests.
Codex handles the coding, test execution and documentation in the exercises
below. The maintainer can follow every walkthrough without writing code.
The checklists track project work and topics covered. Personal coding practice
is optional.

### Walkthrough for a new concept

1. **Concept.** Explain the idea in plain language.
2. **Motivation.** Identify the problem and what can go wrong.
3. **Alternatives.** Compare the trade-offs that matter for this project.
4. **Application.** Follow one concrete Bingo2 scenario.
5. **Implementation.** Show the smallest excerpt that explains the decision.
6. **Validation.** Report what was tested, including failure cases and any gaps.
7. **Limits.** Describe when another approach would be preferable.

Keep familiar topics such as Git and Docker brief. Build on prior experience
with Jenkins and Angular when discussing CI and frontend changes. Walk through
newer topics such as TDD, Ktor, AsyncAPI and ADRs step by step. Adjust the level
of detail as familiarity grows.

For example, when reviewing the draw interval, ask what happens if the host
opens two tabs and clicks Draw in both. Explain why disabling a button in one
tab cannot enforce a rule across tabs. Then use the concurrency test results
to check how many draws the backend accepted and persisted.

## Spec-driven development (SDD) with Spec Kit

### Walkthrough: follow one critical rule from specification to delivery

Use the [constitution](../../.specify/memory/constitution.md) to evaluate
the work at each stage. Codex prepares the artifacts and demonstrates the
checks. The maintainer reviews the decisions and evidence.

1. **Specify.** In `spec.md`, request automated tests and TDD for the rule
   that a pending bingo claim blocks new draws. Include a successful draw
   and a rejected draw with unchanged history.
2. **Clarify.** What if the host has two tabs? Confirm the restriction applies
   to the entire game and lasts through confirmation of the verdict.
3. **Plan.** Check the constitution before research. After design, check the
   REST contract, database lock and absence of a draw event on rejection.
   Explain why disabling the button alone cannot enforce the rule.
4. **Tasks.** In `tasks.md`, link the story to a failing test task and make
   the implementation task depend on it. Include a two-tab integration test.
5. **Analyze.** Review the read-only `speckit-analyze` report. If a test task
   is missing, correct the affected artifact separately and repeat the check
   before implementation.
6. **Implement and review.** Show the failing test, the smallest change that
   makes it pass and the result after refactoring. Follow the issue and task
   references into the pull request and verify the Definition of Done.

## From Ready to Done

### Walkthrough: block draws while a bingo claim awaits review

**Definition of Ready.** Can we start the ticket? A request to “pause draws”
leaves a question open. What happens if the host has two tabs? Resolve it
before implementation. The backend must enforce the pause for the entire game.
Identify the pending claim state and link the relevant command contract.

**Acceptance criteria.** What must this particular ticket deliver? With a
pending claim, a draw from either host tab must be rejected. The draw history
must stay unchanged and neither tab may receive a new draw event.

**Definition of Done.** What evidence lets us close the work? Review the
two-tab test results, required CI checks, updated documentation and checklist.
Even with passing tests, an open pull request means the ticket is still in
review. After the approved merge, verify the issue is updated and closed
before marking it Done.

**Compare with a documentation ticket.** For the constitution, review the
agreed wording, references and links. A two-tab application test would tell
us nothing about the quality of that document.

## Release management and Git history

### Walkthrough: follow a bingo fix into production

1. **Scope.** Choose a functional milestone. Explain which public contracts
   determine a SemVer change. Distinguish the product version from the
   constitution version and the WebSocket envelope version.
2. **Traceability.** Follow a ticket through its pull request to the commit on
   `main`. Identify what the maintainer selects when starting GitHub Actions.
   Trace the tag, generated changelog, frontend and backend artifacts and
   GitHub Release back to that revision.
3. **Acceptance.** Suppose a host sees a duplicate claim after reconnecting
   in `1.0.0-rc.1`. Follow the fix into `1.0.0-rc.2`. Check that the stable
   release uses the revision that passed acceptance, even if `main` has moved.
4. **Deployment.** Locate the separate production approval. Compare publishing
   a release, deploying each artifact and enabling a feature. Use a future
   pause button to discuss when a feature flag is worth testing and maintaining.
5. **Recovery.** Compare rolling back a deployed artifact with releasing a
   hotfix. Check database and client compatibility before choosing a rollback.

### Git lab: why did a second ticket appear in the HoC pull request?

Use a disposable repository with synthetic commits. Codex demonstrates the
operations while the maintainer reviews the history and trade-offs. Here
`epic-br` is a market branch and `hoc` is the central integration branch.

```text
A --- B --- H           hoc
       \
        C --- D         epic-br (D implements ticket 101)
               \
                E       feature-102
```

1. Compare the proposed changes from `feature-102` into each target. Identify
   why the HoC review includes C and D even when E touches an unrelated file.
2. Start each experiment from the same graph. Compare a regular merge, squash,
   rebase and cherry-pick of E with `-x`. Inspect the resulting parent IDs,
   commit messages and file changes. Which operation preserves the original
   commit identity? Which brings in changes from other tickets?
3. Compare `git cherry -v hoc feature-102` and `git patch-id --stable` on
   individual diffs. Repeat with a conflict resolved differently. Explain why
   matching a patch and tracing a ticket through a release are separate checks.
4. Compare a forward-port from a market release to HoC with a backport of a
   central fix to a supported release. Discuss the coordination cost of two
   target branches versus Bingo2's single integration branch.
5. **Later study.** Explore a merge queue with two concurrent pull requests.
   Separate the problem of testing changes together from the problem of
   unwanted commits already present in a branch's history.

## Practicing test-driven development (TDD)

Practice during feature implementation. Start with one observable behavior
from the ticket's acceptance criteria. For critical business rules, write the
test first. Keep automated coverage for business behavior even when the order
of implementation and testing is flexible.

- [ ] **Red.** Run the new test before implementing the behavior. Explain
  why it fails. A broken build or missing dependency does not demonstrate
  that the rule is missing.
- [ ] **Green.** Make the smallest change that satisfies the example.
  Rerun the test and check that related tests still pass.
- [ ] **Refactor.** Improve names or remove duplication where useful.
  Rerun the tests without changing the expected behavior.

### Example for the bingo claim ticket

Start with an active game where a host can draw. Add one pending claim,
attempt a draw and verify that the request is rejected and the draw history
stays unchanged. In separate cycles, cover two queued claims and the release
of the draw lock after the last invalid claim is confirmed.

During review, compare the failing and passing results and explain which
regression each example would catch.

## Characterization tests before refactoring

A characterization test captures what existing code does for a given input.
It gives reviewers a baseline for detecting accidental behavior changes.
The observed behavior can include a bug.

### Exercise: extract the draw interval rule

1. **Concept.** Once the draw service exists, identify which timing cases its
   tests already cover. Reuse those tests and fill any gaps before extraction.
2. **Setup.** Use an active game with no pending claims, a two-second interval
   and a last accepted draw at time T. Control the injected clock. Use a fresh
   game fixture for each scenario and a new command key for each attempt.
3. **Observe.** Try a draw at T + 1,999 ms, T + 2,000 ms and T + 2,001 ms.
   Record the actual result and change in draw count for each case. In another
   scenario, try at 1,999 ms and again at 2,000 ms on the same game to learn
   whether an early attempt moves the deadline.
4. **Refactor.** Turn the observations into assertions against the service.
   Confirm they pass on the original code. Extract the timing rule and rerun
   the same tests without changing the assertions.
5. **Review.** Compare the observations with the requirement that a draw is
   eligible exactly at the deadline. If they disagree, open an issue. In the
   fix, change the test to the required behavior, watch it fail, then correct
   the implementation and rerun the suite.

## Backend unit testing · Kotlin

**Project decision.** Use JUnit 6 (Jupiter) for backend unit tests, MockK
when a test needs a mock, and Given/When/Then to organize each scenario.

- [ ] Map JUnit 4 setup, exception checks and runners to Jupiter lifecycle
  methods, assertions and extensions.
- [ ] Compare Mockito stubbing and verification with MockK.
- [ ] Write parameterized tests for game rules.
- [ ] Test suspending functions with `runTest`, `coEvery` and `coVerify`.
- [ ] Distinguish stubs, mocks, spies and fakes. Explain when real objects
  provide a simpler test.

### Exercise: prevent a draw while a claim is pending

1. **Concept.** Separate the game rule from the service that persists a draw
   and publishes its event.
2. **Motivation.** A rejected draw must leave the draw history unchanged
   and must never reach the host as a new number.
3. **Implementation.** Start with a real game object and no mocks.
   - **Given** an active game with one pending claim and a known draw history.
   - **When** the host attempts to draw another number.
   - **Then** the game rejects the draw and preserves the original history.
4. **Tests.** Parameterize the rule for zero, one and two pending claims.
   In a separate service test, stub the repository lookup and verify that
   a rejected draw neither saves a new number nor publishes `NUMBER_DRAWN`.
5. **Review.** Compare the mock-based service test with an in-memory fake.
   Identify which checks protect behavior and which depend on implementation
   details. Run the exercise during the feature's Red/Green/Refactor cycle.

## Backend integration testing · Ktor and PostgreSQL

**Project decision.** Use Docker Compose for local development and Supabase
for the deployed database. Run JUnit 6 integration tests with Ktor Test Host
and one temporary PostgreSQL container per suite managed by Testcontainers.
Share the container across scenarios while isolating their data.

- [ ] Supply the container's JDBC connection settings to Flyway and Ktor.
- [ ] Apply migrations before exercising HTTP routes and WebSocket events.
- [ ] Run the suite locally and in GitHub Actions without Supabase credentials.
- [ ] Test concurrent transactions and verify isolation between scenarios.

### Exercise: reuse a room code across independent scenarios

1. **Concept.** Distinguish the lifetime of the container from the lifetime
   of the data created by each test.
2. **Motivation.** A room created by one test could cause an unexpected
   uniqueness violation in another test that uses the same room code.
3. **Implementation.** Give each scenario an isolated schema in the test
   container. Configure Flyway and every application connection to use that
   schema. Close the application and its pool before removing the schema.
4. **Tests.** Seed room `ABCD-123` in both scenarios. Join as the same player
   through HTTP in each. Verify that a duplicate name is rejected within
   one room and that the other scenario receives no WebSocket events from it.
   Run the scenarios separately, in reverse order and concurrently.
5. **Review.** Compare schema isolation with resetting tables between serial
   tests. Explain why rolling back a test transaction alone cannot undo
   writes committed on a separate application connection.

## Frontend testing · Angular

**Project decision.** Use Vitest, Angular TestBed and Angular Testing Library
from the first frontend feature. Organize scenarios with Given/When/Then.
Use TestBed directly for dependency injection and HTTP tests. Use Angular
Testing Library for interactions through visible controls and accessible names.

### Exercise: prevent duplicate bingo claims

1. **Concept.** Separate the API client's HTTP contract from the player's
   experience while waiting for the host to check a claim.
2. **Motivation.** A second click must not submit another pending claim.
   Changing a CSS class should leave this behavior and its test intact.
3. **Implementation.**
   - With TestBed and HttpTestingController, verify the request method and
     game identifier, simulate acceptance and check for unexpected requests.
   - With Angular Testing Library, render the card, find the Bingo button
     by role and accessible name, and interact with it as a player would.
4. **Tests.** Given an active game, when the player submits a claim, then
   show a pending message and disable the button. Verify a second click
   submits no additional claim. After the host confirms an invalid result,
   verify the player can correct the marks and try again.
5. **Review.** Rename a styling class and rerun the tests. Explain which
   failures would indicate an API contract change, a broken interaction
   or an inaccessible control.

## End-to-end testing · Playwright and TypeScript

**Project decision.** Use Playwright with TypeScript, fixtures, the Page
Object Model and Given/When/Then scenarios. Keep the suite under `e2e/`.

- [ ] Use fixtures to create isolated test data and clean up after failures.
- [ ] Model host and player interactions with page objects. Keep the expected
  business outcomes visible in the test.
- [ ] Diagnose intermittent failures with traces and repeat runs in parallel.

### Exercise: show a new player on the host's screen

1. **Concept.** Compare completing an automated browser task with verifying
   its observable effect in a second session.
2. **Motivation.** A successful join response alone cannot tell us whether
   the host received the live update.
3. **Implementation.** Give the host and player separate browser contexts.
   Use a fresh room per test and read its generated code from the host page.
4. **Tests.**
   - **Given** the host has opened an empty room and is viewing its roster.
   - **When** the player enters a name and joins with the displayed code.
   - **Then** verify the player entered the room and the host sees the name
     exactly once without refreshing. Use retrying assertions instead of fixed delays.
5. **Review.** Run two copies concurrently with the same player name in
   different rooms. Check for data leakage and inspect a trace to distinguish
   a failed join from a missing live update.

## Code coverage · Progressive and risk-based targets

**Project decision.** Evaluate line coverage at two levels. The current phase
sets a minimum for each application as a whole. Evaluate each implemented
area separately against its own target. Track branch coverage from the start.

| Phase | Backend (Kover) | Frontend (Vitest Coverage) |
| --- | ---: | ---: |
| Initial development | 70% | 60% |
| MVP | 80% | 75% |
| Post-MVP | 85% | 80% |

| Area | Line coverage target |
| --- | ---: |
| Bingo validation, number drawing, card generation (each) | 95% |
| Authentication and authorization, concurrency control (each) | 90% |
| Backend services, Angular state (each) | 85% |
| Repositories | 80% |
| Angular components | 75% |

### Exercise: review a coverage report for a pull request

1. **Concept.** Distinguish executed lines from tested outcomes and branches.
2. **Motivation.** At MVP, 83% backend coverage meets the application target.
   Bingo validation at 92% still misses its own 95% target.
3. **Implementation.** Inspect the uncovered paths. Add a regression test for
   a claim that relies on an undrawn number. Assert the verdict and verify
   that the game remains active.
4. **Tests.** Rerun the suite and compare both reports. Check that the new
   test fails if the validator incorrectly counts the undrawn number.
5. **Review.** Inspect the assertions and branch report alongside the line
   percentages. Document any exclusions and publish reports in GitHub Actions.

## Architecture decision records

### Exercise: follow a decision from the issue to the code

1. **Concept.** Open the [decision log](../architecture/decisions/README.md).
   Find the current backend architecture and follow the link to ADR-0001.
2. **Motivation.** Explain which part of joining an active game would become
   harder if membership and cards lived in separate services.
3. **Practice.** Sketch a hypothetical replacement using the template. Identify
   what new evidence would justify the change. Keep this exercise uncommitted.
4. **Check.** Describe which links and statuses would change after approval
   and which parts of ADR-0001 must remain intact.
5. **Review.** Compare the concise rule in the constitution with the reasoning
   in the ADR. Identify the integration test that would protect atomic admission.

## Code design · Factory, Builder and Kotlin constructors

### Exercise: prepare a game with a pending claim

1. **Concept.** Compare a Kotlin constructor with named arguments and defaults,
   a factory that creates a valid game, and a builder for test scenarios.
2. **Motivation.** Look for repeated setup, unexplained numbers and calls with
   several boolean flags. Identify which details matter to the reader.
3. **Implementation.** Start with the simplest fixture for an active game.
   Add a pending claim through the normal game operation. Try a factory for
   shared creation rules and a test-only builder for varying claim queues.
4. **Tests.** With each approach, verify that a pending claim blocks a draw
   and that confirming the last invalid claim allows the next draw.
5. **Review.** Compare call sites and how easily each approach permits invalid
   states. Keep the simplest option that expresses the scenario. Explain any
   retained pattern in the pull request.

## Static analysis and formatting

**Current scope.** Run the same checks locally and in GitHub Actions.
Defer SonarQube. Revisit it only if the team needs centralized reporting.

### Exercise: review a pull request across the monorepo

1. **Concept.** Distinguish formatting changes from findings that require
   a decision about code behavior or readability.
2. **Motivation.** Identify an overly complex bingo validation method and
   an inconsistent Angular template layout in a practice branch.
3. **Implementation.** Use Detekt and ktlint for Kotlin, ESLint with Angular
   ESLint and Prettier for the frontend, and EditorConfig across editors.
4. **Tests.** Run checks locally, apply formatting, then review remaining
   findings. Rerun the validation tests after refactoring the Kotlin method.
5. **Review.** Compare local results with GitHub Actions. Keep CI checks
   read-only so contributors can review and commit fixes themselves.

## API error handling · Ktor and Angular

- [ ] Study [RFC 9457: Problem Details for HTTP APIs](https://www.rfc-editor.org/rfc/rfc9457.html)
  when implementing room entry.

**Project decision.** Use Problem Details (`application/problem+json`) for REST
error bodies. Keep the HTTP status meaningful. Use `type` as the primary problem
identifier. Add a stable `code` extension only when a business rule needs a
short identifier. Never branch on the wording of `title` or `detail`.

### Exercise: distinguish a missing room from a failed lookup

1. **Concept.** Compare throwing a custom `RoomNotFoundException` with returning
   `JoinRoomResult.RoomNotFound` from a Kotlin sealed interface.
2. **Motivation.** Explain why a player can correct a mistyped room code but
   cannot fix a database outage by changing the code.
3. **Implementation.** Start with a failing test for a missing room. Model the
   join outcomes and use an exhaustive `when` in the HTTP layer. Let database
   failures reach Ktor StatusPages. Share the Problem Details response mapper.
4. **Tests.** Simulate an empty lookup and a repository exception separately.
   Verify that only the empty lookup yields a missing-room problem, that neither
   path creates a player and that the exception message stays private.
5. **Review.** Add a new outcome and locate the branches that need updating.
   Compare the sealed interface with Kotlin `Result` and Arrow `Either` on paper.

### Exercise: joining a room with a duplicate name

1. **Concept.** Read sections 3 and 5. Identify the standard members, extension
   members and information that should stay out of public error responses.
2. **Motivation.** Start with HTTP 409 and a text message. Change the wording
   and consider how Angular can still identify which field needs attention.
3. **Implementation.** Map `JoinRoomResult.NameAlreadyTaken` directly to the
   response below in the HTTP layer. In Angular, highlight the name field
   and preserve the room code.
4. **Tests.** Check the HTTP status and media type. Repeat with a translated
   detail and without the optional code. For an unknown type, show a generic
   conflict message without guessing which field caused the error.
5. **Review.** Compare status plus text, Problem Details using only the type
   for identification, and Problem Details with a code. Discuss whether the
   short code adds value and how to keep it consistent with the type.

Illustrative response using a placeholder domain:

```http
HTTP/1.1 409 Conflict
Content-Type: application/problem+json

{
  "type": "https://example.com/problems/player-name-taken",
  "title": "Player name already in use",
  "status": 409,
  "detail": "Choose a different name to join this room.",
  "code": "PLAYER_NAME_TAKEN"
}
```

## Structured logging · SLF4J and Logback

### Exercise: investigate a claim missing from the host's screen

1. **Concept.** Compare a local text log with the same record in production
   JSON. Identify which fields you would filter by in a log viewer such as
   New Relic. Use local logs for this exercise.
2. **Motivation.** Submit two claims concurrently. Explain why filtering by
   game ID alone mixes the two requests and why timestamps cannot decide priority.
3. **Implementation.** Follow one `correlationId` from the REST request through
   the database commit and the attempt to send the event to the host. Include
   the event ID on the send record. Repeat with the host disconnected.
4. **Tests.** Capture the logs and verify that concurrent requests keep separate
   IDs, a rollback produces no send attempt and a failed send leaves the claim
   committed. Check that fixture names, room codes and cookies never appear.
5. **Review.** Identify the last confirmed step in each run. Explain how to
   check the host's recovery snapshot and what evidence would still be needed
   to confirm that the browser displayed the claim.

## Secrets management · Ktor and GitHub Actions

- [ ] Load and validate backend environment variables at startup.
- [ ] Scope [GitHub Actions secrets](https://docs.github.com/en/actions/how-tos/write-workflows/choose-what-workflows-do/use-secrets)
  to the jobs and steps that need them.
- [ ] Practice [credential rotation](https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html)
  with a disposable database account.

**Project decision.** Keep credentials separate by environment and grant only
the permissions each consumer needs. Never commit real secrets, bundle them
with Angular, or print them in logs. Use the hosting platform's secret manager
for production. Fail startup if required backend settings are missing.

### Exercise: rotating a database credential

1. **Concept.** Trace how Ktor receives a database password locally, during
   integration tests and in production. Identify who can read it at each step.
2. **Motivation.** Explain why a build and a database migration need different
   permissions. Identify which CI jobs can run without any stored secrets.
3. **Implementation.** Document required variable names with empty values in
   `backend/.env.example`. Ignore `backend/.env` and load it explicitly for
   local development. Use temporary test credentials in CI. Practice switching
   to a replacement credential in an isolated environment.
4. **Tests.** Omit a required variable and confirm startup fails with the
   variable name only. Verify a new connection with the replacement credential,
   revoke the old credential and confirm it can no longer open a connection.
   Check that application and workflow logs contain neither value.
5. **Review.** Document how to refresh pooled connections, verify recovery
   and handle a failed rotation without exposing credentials.

## Real-time events · Ktor and Angular

- [ ] Model event streams by room and authorized audience.
- [ ] Track event ordering independently within each stream.
- [ ] Detect duplicate deliveries using `eventId`.
- [ ] Test idempotency by applying the same update twice.

**Project decision.** Include `stream` in each WebSocket envelope. Use `ROOM`
for shared events, `HOST` for host-only events and `PLAYER` for events private
to one player. Within a room, each player has a separate personal sequence.
Each tab tracks its own progress. The backend remains authoritative.

**Free marking.** Players follow the host's screen. They can mark or unmark
any number on their own card during play, even before it is drawn. The server
checks the draw history when evaluating a bingo claim. Only marked numbers
that have been drawn count toward the configured winning pattern.

**MVP recovery.** Request a role-specific snapshot over REST after a page
reload, a reconnection or a sequence gap. Subscribe first and buffer incoming
events while fetching the snapshot. Restore state and its matching sequence
numbers together. For each stream, discard buffered events already covered by
the snapshot and apply newer ones in order. Resynchronize if a gap remains.

Both roles receive game status, winning rules and participants. Hosts also
receive draw history, the last draw and pending claims. Players receive their
own card, manual marks and claim status. Never include draw history or the
host sequence in a player response. A host may inspect a player's card only
in the context of a bingo claim.

### Exercise: recover the last missed notification

1. Follow [ADR-0003](../architecture/decisions/0003-heartbeat-recovery.md).
   Drop the host notification after commit. Keep the socket open and send no
   further business events. Verify that the next heartbeat reveals the gap.
2. With the default five-second interval, delay the snapshot across two
   heartbeats. Verify one in-flight request. Deliver the missing event late
   and check that the pending claim appears exactly once.
3. Verify that a player sees only room and personal positions. Heartbeats
   must leave session expiry and business sequences unchanged.
4. Use a controlled clock to stop heartbeats. Check the client just before
   and at the default 15-second timeout, then observe reconnect and recovery.

### Later lab: transactional outbox

Use synthetic events to compare a dual write with storing a publication
record in the business transaction. Simulate failures before publication and
after sending but before marking a record published. Compare delivery guarantees
and verify consumer idempotency with duplicated event IDs. Explain how eventual
consistency differs from guaranteed processing of every event.

Explore retries with exponential backoff, a dead-letter queue (DLQ) for repeated
failures and change data capture (CDC) as an alternative to polling. Keep the
lab separate from the MVP runtime.

### Exercise: write your first AsyncAPI contract

1. **Concept.** Follow a bingo claim from the player's REST request to the
   host's WebSocket notification. Identify the operation described in OpenAPI
   and the message described in AsyncAPI.
2. **Motivation.** Explain why a successful REST response to the player cannot
   tell us whether the host saw the claim.
3. **Implementation.** Before writing code, describe `BINGO_CLAIM_SUBMITTED`
   in AsyncAPI. Define the backend as sender, the host as recipient and
   `HOST` as the stream. Include a sample envelope and payload. In Markdown,
   draw a Mermaid sequence diagram showing the commit and notification.
4. **Tests.** Validate the example against the schema. Remove `eventId` and
   verify that validation fails. Separately test that a player connection
   never receives the host notification.
5. **Review.** Add a diagram branch for a disconnect before delivery. Have the
   host reconnect, subscribe, buffer events and request a REST snapshot.
   Explain why a claim present in both the snapshot and a buffered event
   appears only once in the review queue.

### Exercise: recovering a missed card update

1. **Concept.** Explain how `eventId` identifies an event and `sequence`
   identifies its position in a specific stream.
2. **Motivation.** Send `NUMBER_DRAWN` on `HOST` only. Verify that a draw
   leaves both the shared and personal sequence counters unchanged.
3. **Implementation.** Open the same card in two tabs. Mark an undrawn 42
   in the first tab. In the second, deliver `CARD_UPDATED` at `PLAYER=3`
   twice with the same ID, then deliver `PLAYER=5` before `PLAYER=4`.
4. **Tests.** Apply the duplicate only once and trigger one synchronization
   on the gap. Restore both tabs to the same marks, including 42, without
   exposing draw history. Verify that the player can unmark 42.
5. **Review.** Return a snapshot through `PLAYER=5` while updates 5 and 6
   are buffered. Verify that only update 6 is applied. Reconnect after three
   draws and verify that only the host recovers them, with no automatic marks
   on the player's card.

### Exercise: host-initiated bingo validation

1. **Concept.** Separate submitting a claim, requesting validation and
   confirming the result for publication.
2. **Motivation.** Let the host lead the shared-screen reveal while the
   backend alone determines whether the winning pattern is complete.
3. **Implementation.** Persist the pending claim and notify the host with
   `BINGO_CLAIM_SUBMITTED`. Wait for the host's REST request before checking the
   card, marks, draws and winning rule. Show the result to the host. The
   confirmation request identifies the claim and cannot override the verdict.
4. **Tests.** Reconnect the host before review and recover the pending claim
   from the snapshot. Check both a complete line and a line missing an
   undrawn 42. Verify that a player cannot initiate the check and that
   repeated confirmations do not publish the result twice.
5. **Review.** Explain how the host resumes after a disconnect between
   validation and confirmation without losing or changing the verdict.

### Exercise: competing bingo claims

**MVP rule.** The first valid claim in server-assigned order wins. While
any claim awaits review or confirmation, block new draws for that game and
freeze only the cards of players with unresolved claims. After confirmation
of an invalid result, unlock that card and allow another attempt without
penalty. Resume draws only if the queue is empty and the game is still active.

1. **Concept.** Use a FIFO queue per game. Distinguish the game-wide draw
   lock from each claimant's card lock.
2. **Motivation.** Explain why a later draw or edit must never change the
   evidence used to evaluate an earlier claim.
3. **Implementation.** Submit two claims almost simultaneously. Have the
   host review them in server order, even if notifications arrive out of order.
4. **Tests.** Confirm the first claim as invalid. Verify that the first player
   can edit and rejoin at the tail while the second card and draws stay locked.
   Confirm the second claim as valid, end the game and cancel the retry.
   Repeat with all claims invalid and verify that draws become available.
5. **Review.** Race a draw against the first claim. Verify that the server
   either commits the draw before accepting the claim or rejects the draw.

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

## Environments and infrastructure costs

### Walkthrough: review a card layout before staging starts

1. **Preview.** Follow a pull request from the Angular build to its temporary
   URL. Review the card on a phone using sample data. Identify which checks
   still need Ktor, PostgreSQL and a live WebSocket connection.
2. **Staging.** Start staging on demand, check the API version and verify
   environment-specific configuration. Submit a claim and confirm the host
   receives it. Check that test sessions and data stay outside production.
3. **Cleanup.** Trace what happens when the PR closes and staging stops.
   Identify any resources still allocated. Sketch how infrastructure as code
   could reproduce and remove an isolated full-stack preview in a later lab.

### Walkthrough: assess a hosting option within the monthly budget

1. **FinOps.** Check current provider terms. Estimate shared monthly usage for
   builds, compute, storage and traffic across all environments. Compare a
   typical month with a busy month against the USD 0 target and USD 5 ceiling.
2. **Free tier.** Identify what happens at each quota. Distinguish usage
   alerts from controls that prevent charges. Explain when to skip previews.
3. **Cold starts and scale to zero.** Compare the first room creation after
   idle time with a warm request. Check how the host reconnects and whether
   scheduled cleanup still runs when the service sleeps.
4. **JVM resources.** Observe total container memory and heap usage with up to
   30 players in a room. Compare the measurements with the hosting limits.
5. **Vendor lock-in.** List what would need to change to move the Angular
   build, Ktor service and PostgreSQL data to another provider.

## Backend deployment and recovery

### Walkthrough: replace Ktor during a game

1. **Setup.** Use an isolated local container and test database. Save manual
   marks and queue two claims. Record the host's queue and each player's view.
2. **Planned stop.** Trace a termination signal (`SIGTERM`) through the Ktor
   lifecycle. Observe when the service stops accepting work, how outstanding
   requests finish and when sockets, jobs and database connections close.
   Repeat with a stalled request to check the configurable shutdown deadline.
3. **Abrupt stop.** Repeat from the same initial state with a forced stop
   (`SIGKILL`) of the disposable backend. Explain how the browser detects a
   lost connection without a WebSocket close frame.
4. **Recovery.** After each stop, start the replacement against the same
   database. Measure the interruption. Verify automatic reconnection, valid
   sessions, saved marks, claim order and blocked draws. Compare each restored
   view with the original. Repeat the committed draw retry exercise separately.
5. **Alternatives.** Compare Recreate, rolling updates, blue-green and canary
   deployments. Sketch a host and player connected to different instances.
   Follow a claim through an in-memory publisher and identify what horizontal
   scaling would require for delivery across instances. Compare the resources
   needed during each rollout with the monthly budget.

## Rollback and roll forward

### Walkthrough: rename a player column without losing writes

Use an isolated PostgreSQL fixture. The column names illustrate a migration
exercise and do not prescribe the production schema.

1. **Baseline.** Start with a backend that reads and writes `players.name`.
   Explain why a direct rename would break that backend on rollback.
2. **Expand.** Add a nullable `display_name` in a new Flyway migration. Keep
   `name` authoritative while the original backend remains a rollback target.
   A transitional backend writes both columns in one transaction.
3. **Migrate.** Copy existing names into the new column. Simulate a rollback,
   add a player and edit another name through the original backend. Check for
   both missing and stale values. Reconcile from the authoritative column
   after the old writer stops. A one-time copy alone misses later writes.
4. **Switch.** Retire the original backend as a rollback target before switching
   reads. Verify matching values, uniqueness and required fields. Move any
   constraints that depend on the old column and test a backend that uses
   only `display_name`. Confirm which earlier versions remain safe to deploy.
5. **Contract.** Drop `name` in a later migration once no supported version
   depends on it. Explain why an artifact that still writes both columns is
   now incompatible. Compare a compatible rollback with a tested forward fix.

Read [Parallel Change](https://martinfowler.com/bliki/ParallelChange.html)
and [Flyway versioned migrations](https://documentation.red-gate.com/flyway/flyway-concepts/migrations/versioned-migrations).

## Disaster recovery and high availability

### Lab: rebuild a schema and restore a backup

Codex runs this lab with disposable Docker containers and synthetic data only.

1. **Objectives.** Use the [runbook](../operations/recovery.md) to compare a
   backend restart with total database loss. Measure outage duration against
   the RTO and identify the last recovered write when assessing the RPO.
2. **Rebuild.** Apply Flyway migrations to a fresh PostgreSQL database. Automate
   the new-room and gameplay checks. Explain why the old room is absent.
3. **Restore.** In a separate fixture, save a mark, create a logical archive
   with `pg_dump` in custom format, then save another mark. Use `pg_restore`
   on a clean database and verify which mark returned. Record the recovery
   point and elapsed time. Compare the result with schema reconstruction.
4. **Alternatives.** Compare logical and physical backups. Explore write-ahead
   logging (WAL), point-in-time recovery (PITR) and replication. Discuss how
   high availability and disaster recovery address different failures, including
   an accidental deletion replicated to a standby.

## Scalability · Ktor and PostgreSQL

**MVP decision.** Run one Ktor instance and publish committed events through
a `GameEventPublisher` backed by `SharedFlow`. Use PostgreSQL transactions to
coordinate concurrent changes and persist the state needed for recovery.
Clients reconnect automatically and restore their authorized snapshots.
Plan for up to 30 players per room plus a host. This estimate does not impose
an admission limit or establish the capacity of the server.

### Performance testing · Grafana k6 and TypeScript

**MVP decision.** Keep HTTP and WebSocket scenarios under `performance/`.
Start locally against an isolated application and database. Run a load test
before releasing the MVP. Add small smoke tests to GitHub Actions gradually
and run stress tests on demand.

- [ ] Start with one virtual user. Check an HTTP response and explain how
  a failed assertion differs from a slow request.
- [ ] Compare median, p95 and p99 latency, throughput and error rate. Record
  the environment, workload and duration so another run is comparable.
- [ ] Create separate host and player sessions. Connect each via WebSocket
  before sending game commands over HTTP. Verify delivery by audience.
- [ ] Establish a repeatable baseline before choosing pass/fail thresholds.
  Change one variable, repeat the run and explain any trade-offs.

### Exercise: load and recovery with k6

1. **Concept.** Distinguish players, sessions, WebSocket connections and
   database connections. Compare vertical and horizontal scaling.
2. **Motivation.** Explain why the game must survive loss of in-memory events
   when a single backend instance restarts.
3. **Implementation.** Use an isolated test environment. Start with one host
   and 30 players, each with one WebSocket connection. Simulate draws,
   manual marks and competing claims. Model three tabs by opening three
   connections per session (93 total). Test multiple rooms separately.
4. **Tests.** Restart Ktor during a pending claim. Verify automatic recovery
   of marks, claim order and the draw lock. Check that private data stays
   within its intended audience. Record p95 request latency, event delivery
   delay, errors, reconnect time and database pool usage.
5. **Review.** Identify the first measured bottleneck. Discuss when a load
   balancer and a distributed publisher such as Redis Pub/Sub would help,
   and which consistency guarantees must remain in PostgreSQL.
