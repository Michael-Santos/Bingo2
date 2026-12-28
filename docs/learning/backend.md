# Kotlin and Ktor

[Learning plan](README.md) · [Coding standards](../development/coding-standards.md)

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
