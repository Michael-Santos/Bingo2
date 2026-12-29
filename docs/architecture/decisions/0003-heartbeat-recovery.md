# ADR-0003 — Recover missed events with heartbeats and snapshots

- **Status** Accepted
- **Recorded** 2026-12-28
- **Issue** [#3](https://github.com/Michael-Santos/Bingo2/issues/3)

## Context

A committed bingo claim blocks new draws. If the host misses the notification
and no further event arrives, a connected tab can remain unaware of the claim.

## Decision

Commit the claim and its stream position together. Send an application heartbeat
with authorized positions even during quiet periods. Follow the configurable
timings and recovery rules in [principle IV](../../../.specify/memory/constitution.md).

```mermaid
sequenceDiagram
    participant K as Ktor
    participant DB as PostgreSQL
    participant H as Host tab
    K->>DB: Commit claim and HOST position 43
    K--xH: BINGO_CLAIM_SUBMITTED lost
    K->>H: HEARTBEAT with HOST 43 and ROOM 15
    Note over H: Local HOST position is 42
    H->>K: Request authorized REST snapshot
    K->>DB: Read pending claims and positions together
    DB-->>K: Consistent state
    K-->>H: Snapshot with pending claim and HOST 43
```

## Alternatives

Periodic full snapshots transfer the entire state even when nothing changed.
A transactional outbox would support retrying publication, but a browser could
still miss an update. Revisit it if an external consumer needs each event.

## Consequences

Clients may briefly show stale state. Recovery restores current state without
replaying every notification. Measure recovery time and database load with
multiple tabs before tuning the defaults.
