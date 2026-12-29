# Testing and quality

[Learning plan](README.md) · [Testing strategy](../development/testing-strategy.md) · [Backend tests](backend.md) · [Frontend tests](frontend.md)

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

## Code coverage · Progressive and risk-based targets

Use the [coverage targets](../development/testing-strategy.md#code-coverage--progressive-and-risk-based-targets)
when reviewing line and branch reports.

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
