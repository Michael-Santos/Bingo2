# ADR-0001 — Adopt a modular monolith for the backend

- **Status** Accepted
- **Recorded** 2026-12-27 (retrospective)
- **Issue** [#3](https://github.com/Michael-Santos/Bingo2/issues/3)

## Context

Bingo2 uses 30 players plus one host per room as a load test baseline.
Rooms have no fixed player count limit in the MVP. Some actions span
several responsibilities. When a player joins an active game, membership, the
session and the card must all be saved together. We also want to keep business
rules easy to test as the game evolves.

## Decision

Deploy the Kotlin backend as one application organized into domain modules.
Keep the Angular frontend independently buildable and deployable. A backend
service can coordinate admission in one PostgreSQL transaction and publish
the join event only after commit.

## Alternatives

- **Independently deployed services** would allow separate releases. Splitting
  admission across services with separate data stores would complicate recovery
  when card creation fails after membership has been saved.
- **One application organized only by technical layer** would keep deployment
  simple. As features grow, related room and game rules would be spread across
  application-wide packages with less visibility into domain ownership.

## Consequences

One backend release covers all modules. We can test admission and rollback
against one database. Reviewers must check cross-module dependencies because
the shared process makes it easy to bypass another module's public contract.
Revisit this choice if a module needs independent scaling or release schedules.
