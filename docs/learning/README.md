# Bingo2 learning plan

[Documentation](../README.md) · [Constitution](../../.specify/memory/constitution.md)

## Progress by topic

Start with the architecture track or follow the topic relevant to the current
ticket. Check a topic after reviewing the scenario, trade-offs and evidence.
Add the issue or pull request link beside it. An unchecked topic means the
walkthrough has no recorded completion yet. Coding exercises remain optional.

### [Architecture and workflow](architecture.md)

- [ ] [Spec-driven development (SDD) with Spec Kit](architecture.md#spec-driven-development-sdd-with-spec-kit)
- [ ] [From Ready to Done](architecture.md#from-ready-to-done)
- [ ] [Architecture decision records](architecture.md#architecture-decision-records)
- [ ] [Real-time events · Ktor and Angular](architecture.md#real-time-events--ktor-and-angular)

### [Kotlin and Ktor](backend.md)

- [ ] [Code design · Factory, Builder and Kotlin constructors](backend.md#code-design--factory-builder-and-kotlin-constructors)
- [ ] [API error handling · Ktor and Angular](backend.md#api-error-handling--ktor-and-angular)
- [ ] [Structured logging · SLF4J and Logback](backend.md#structured-logging--slf4j-and-logback)
- [ ] [Backend unit testing · Kotlin](backend.md#backend-unit-testing--kotlin)
- [ ] [Backend integration testing · Ktor and PostgreSQL](backend.md#backend-integration-testing--ktor-and-postgresql)

### [Angular and browser interactions](frontend.md)

- [ ] [Counting Unicode code points](frontend.md#counting-unicode-code-points)
- [ ] [Organize the player card feature](frontend.md#organize-the-player-card-feature)
- [ ] [Frontend testing · Angular](frontend.md#frontend-testing--angular)
- [ ] [End-to-end testing · Playwright and TypeScript](frontend.md#end-to-end-testing--playwright-and-typescript)

### [PostgreSQL and concurrency](database.md)

- [ ] [Room code collisions](database.md#room-code-collisions)
- [ ] [Atomic reservation and retries](database.md#atomic-reservation-and-retries)
- [ ] [Database design · Choosing keys by entity](database.md#database-design--choosing-keys-by-entity)
- [ ] [Transaction isolation · Two PostgreSQL connections](database.md#transaction-isolation--two-postgresql-connections)
- [ ] [Time zones · PostgreSQL, Kotlin and Angular](database.md#time-zones--postgresql-kotlin-and-angular)
- [ ] [Hybrid persistence · PostgreSQL and Ktor](database.md#hybrid-persistence--postgresql-and-ktor)
- [ ] [PostgreSQL refresher · Reading query plans](database.md#postgresql-refresher--reading-query-plans)

### [Testing and quality](testing.md)

- [ ] [Practicing test-driven development (TDD)](testing.md#practicing-test-driven-development-tdd)
- [ ] [Characterization tests before refactoring](testing.md#characterization-tests-before-refactoring)
- [ ] [Code coverage · Progressive and risk-based targets](testing.md#code-coverage--progressive-and-risk-based-targets)
- [ ] [Static analysis and formatting](testing.md#static-analysis-and-formatting)
- [ ] [Scalability · Ktor and PostgreSQL](testing.md#scalability--ktor-and-postgresql)

### [Delivery and operations](devops.md)

- [ ] [Release management and Git history](devops.md#release-management-and-git-history)
- [ ] [Secrets management · Ktor and GitHub Actions](devops.md#secrets-management--ktor-and-github-actions)
- [ ] [Environments and infrastructure costs](devops.md#environments-and-infrastructure-costs)
- [ ] [Backend deployment and recovery](devops.md#backend-deployment-and-recovery)
- [ ] [Rollback and roll forward](devops.md#rollback-and-roll-forward)
- [ ] [Disaster recovery and high availability](devops.md#disaster-recovery-and-high-availability)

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
