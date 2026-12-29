# ADR-0007 — Adopt PostgreSQL as the source of truth

- **Status** Accepted
- **Recorded** 2026-12-28 (retrospective)
- **Issue** [#3](https://github.com/Michael-Santos/Bingo2/issues/3)

## Context

A restart can occur between accepting a draw and notifying the host. A retry must
recover the same number. A returning player must recover saved marks without gaining
access to the draw history.

## Decision

Persist rooms, memberships, sessions, game state, cards, marks, draws, claims,
verdicts, stream positions and idempotency records in PostgreSQL. Commit each operation
and its sequence changes together. Use Exposed DSL with JDBC and HikariCP. Manage
schema changes through Flyway. Keep live connections, presence and event distribution
in memory.

## Alternatives

In-memory game state would simplify a single process but lose progress on restart. A
permanent event archive could support replay and historical analysis at the cost of
storage, retention rules and replay logic beyond MVP needs.

## Consequences

Restart recovery can rebuild authorized views from committed rows. Database
availability and cleanup become operational dependencies.
[ADR-0002](0002-mvp-disaster-recovery.md) covers total database loss. Revisit storage
and recovery if the product adds durable accounts, rankings or historical reporting.
