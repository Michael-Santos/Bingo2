# ADR-0004 — Adopt a layered architecture

- **Status** Accepted
- **Recorded** 2026-12-28 (retrospective)
- **Issue** [#3](https://github.com/Michael-Santos/Bingo2/issues/3)

## Context

Joining an active game requires authorization, a membership, a session and a card. A
failure halfway through must leave the room unchanged. We need one place to coordinate
these writes and a way to test the rule without starting an HTTP server.

## Decision

Within each domain module of the [modular monolith](0001-modular-monolith.md), Ktor
routes translate requests and responses, services coordinate use cases and transaction
boundaries, and repositories perform persistence operations. Keep business rules
independent of HTTP, WebSocket and JDBC types. A join service uses one transaction for
all participating repositories and publishes the join only after commit.

## Alternatives

Handling admission directly in a route would reduce the initial file count but tie
admission tests to Ktor. A port and adapter for every operation would make boundaries
explicit at the cost of interfaces with few current consumers.

## Consequences

Service tests can exercise failed card creation without HTTP setup. Integration tests
still need to verify database rollback. Reviewers must watch for business rules
drifting into routes or repositories. Revisit the boundaries if several services
duplicate the same rule or a second transport requires substantial changes.
