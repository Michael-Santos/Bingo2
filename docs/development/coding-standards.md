# Coding standards

[Documentation](../README.md) · [Constitution](../../.specify/memory/constitution.md)

Apply principle VII to code reviews. For REST and WebSocket contract changes,
also follow the [communication guide](../architecture/real-time-communication.md).

## Code design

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

## Naming conventions

Code, contracts and documentation MUST use the same terms from the
[domain glossary](../domain/glossary.md). Use `Game` consistently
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

## Error handling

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

## Logging and observability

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

## Code documentation

- Use KDoc for Kotlin and JSDoc for TypeScript. Document complex business rules,
  side effects and public contract details that callers cannot infer from names
  and types. For example, document when submitting a claim freezes a card and
  when the player can edit it again.
- Explain the reasoning behind non-obvious decisions. Omit comments that repeat
  the code. Changes to behavior MUST update affected documentation in the same
  pull request.
- Remove commented-out code. Every TODO in source code MUST reference a GitHub
  issue so reviewers can track the remaining work.

## Adopting dependencies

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

## Dependency updates

- Configure Dependabot to check Gradle and npm for routine version updates
  weekly as each ecosystem enters the repository. Group patch and minor updates
  by ecosystem. Keep each major upgrade in a separate pull request so reviewers
  can assess compatibility and migration needs independently.
- Enable Dependabot alerts and security updates. Prioritize security fixes
  as alerts arrive, independently of the weekly version update schedule.
- Every dependency update, including a security fix, MUST pass the required
  CI checks and receive manual maintainer approval before merge. Keep automatic
  merging disabled for dependency updates.

## Refactoring and technical debt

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
