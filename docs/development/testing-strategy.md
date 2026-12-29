# Testing strategy

[Documentation](../README.md) · [Constitution](../../.specify/memory/constitution.md)

Apply principle V and the Spec Kit checks in principle VIII.
See the [testing track](../learning/testing.md) for worked examples.

## Behavior and risk

Critical rules MUST follow Red, Green, Refactor. Business behavior MUST have
automated tests. Tests MUST use Given/When/Then and cover failure paths.
Reviewers MUST assess behavior alongside progressive and risk-based coverage
targets.

Use 30 players plus one host per room as the MVP load test baseline. The MVP
MUST NOT impose a player count limit per room. Test that an otherwise eligible
31st player can join. The baseline does not guarantee server capacity.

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

## Verification by scope

| Scope | Evidence |
| --- | --- |
| Critical rule | Failing test before implementation, passing test after the change and after refactoring |
| REST operation | Ktor responses checked against OpenAPI for success and failure |
| Concurrent commands | Both execution orders against PostgreSQL in Testcontainers |
| Angular interaction | Visible state and permitted actions in component tests |
| Cross-role behavior | Separate host and player contexts in Playwright |
| Load and recovery | [k6 scenarios](../learning/testing.md) with measured recovery and delivery delays |
| Documentation | Links, terminology and consistency with the affected decisions |
