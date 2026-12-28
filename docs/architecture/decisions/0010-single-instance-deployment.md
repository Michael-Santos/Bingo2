# ADR-0010 — Use single-instance deployment for the MVP

- **Status** Accepted
- **Recorded** 2026-12-28 (retrospective)
- **Issue** [#3](https://github.com/Michael-Santos/Bingo2/issues/3)

## Context

The MVP targets a monthly infrastructure cost of USD 0 with a USD 5 ceiling. A room
with 30 players plus a host is the initial test workload. A host and player need a
common event publisher even when they use different connections.

## Decision

Run one Ktor instance with an in-memory SharedFlow behind GameEventPublisher. Use
Recreate deployments with a configurable graceful shutdown deadline. Start the
replacement after stopping the old process. Clients reconnect and recover from
[PostgreSQL state](0007-postgresql-authority.md). Schedule planned interruptions
outside active games when practical.

## Alternatives

Rolling, blue-green and canary deployments can overlap backend versions. They would
require extra capacity and a plan for routing or distributing events across instances
while sockets remain connected.

## Consequences

Publication stays local to one process. Deployment temporarily interrupts service, and
losing the instance affects every room. Test graceful and forced restarts against the
two-minute recovery objective with the database intact. Revisit horizontal scaling and
cross-instance delivery if load tests or recovery drills miss their targets.
