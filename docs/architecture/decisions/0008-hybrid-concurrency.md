# ADR-0008 — Adopt hybrid concurrency control

- **Status** Accepted
- **Recorded** 2026-12-28 (retrospective)
- **Issue** [#3](https://github.com/Michael-Santos/Bingo2/issues/3)

## Context

A host can draw from two tabs. A player may join as the game starts, and another may
submit a claim just as a draw is requested. These conflicts affect different resources
and have different consequences.

## Decision

Use READ COMMITTED by default. Lock the same room row before admission or game start,
then read current eligibility. Lock the same game row for draws, claim submission,
review and closure. Persist claim order and pending state between requests. Never hold
a lock while waiting for the host. Use optimistic version checks for configuration
edits, unique constraints for business identities and idempotency keys for retries.
Read multi-query snapshots in a read-only REPEATABLE READ transaction.

## Alternatives

Optimistic retries for every conflict would complicate the ordering of claims and
draws. One global lock would serialize unrelated rooms. Using SERIALIZABLE everywhere
would require a broad retry policy even for simple operations.

## Consequences

Independent rooms can progress concurrently. A busy game can still experience lock
waits. Test both orders of competing operations with PostgreSQL in Testcontainers,
including one card per player and one result per accepted draw key. Revisit lock scope
if tests reveal deadlocks, long waits or a rule spanning several games.
