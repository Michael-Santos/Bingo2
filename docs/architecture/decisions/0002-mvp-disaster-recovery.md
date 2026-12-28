# ADR-0002 — Rebuild the MVP after database loss

- **Status** Accepted
- **Recorded** 2026-12-28
- **Issue** [#3](https://github.com/Michael-Santos/Bingo2/issues/3)

## Context

Rooms, sessions and game progress are temporary. A backend restart should
preserve a game in progress. A complete loss of PostgreSQL is a separate risk
under the USD 5 monthly infrastructure ceiling.

## Decision

Recover from backend failures automatically using committed PostgreSQL state.
For total database loss, follow the [recovery runbook](../../operations/recovery.md)
to rebuild an empty schema and restore play. Accept loss of existing games and
sessions in this case. Practice backup restoration with synthetic data locally.

## Alternatives

Daily or hourly exports could preserve some progress. They would also require
separate storage, access controls and expiry rules for temporary data. A standby
would add operational costs. The MVP prioritizes a tested reconstruction path.

## Consequences

After total loss, hosts create new rooms and players join again. Flyway recreates
the structure without recovering previous game records. Review backup frequency,
retention and recovery targets before adding any durable user or game data.
