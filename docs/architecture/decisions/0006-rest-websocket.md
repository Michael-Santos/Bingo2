# ADR-0006 — Use REST commands and WebSocket events

- **Status** Accepted
- **Recorded** 2026-12-28 (retrospective)
- **Issue** [#3](https://github.com/Michael-Santos/Bingo2/issues/3)

## Context

A player can submit a bingo claim while the host watches the shared draw screen. The
host needs prompt notification, and players must be able to mark cards freely without
receiving draw history.

## Decision

Use REST for business commands and queries, including recovery snapshots. Use WebSocket
for committed business events and control messages. Keep independent positions for the
room, the host and each player. Send BINGO_CLAIM_SUBMITTED to the host. The host
requests validation through REST, the backend computes the verdict and the host
confirms publication.

## Alternatives

Polling alone would trade notification latency for repeated requests. Sending commands
over WebSocket would require defining request correlation, responses and retry behavior
for those commands as well.

## Consequences

Authorization must remain consistent across two transports. A successful command can
precede a missed notification. [Heartbeat recovery](0003-heartbeat-recovery.md) closes
that gap using committed state. Revisit the split if gameplay requires frequent
bidirectional input that cannot meet measured latency targets through REST.
