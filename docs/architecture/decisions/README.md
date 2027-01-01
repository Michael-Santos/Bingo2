# Architecture decision log

Each row links to one architecture decision record (ADR). Read the record for
the constraints, alternatives and trade-offs behind the decision.

| ID | Decision | Status | Issue |
| --- | --- | --- | --- |
| 0001 | [Adopt a modular monolith for the backend](0001-modular-monolith.md) | Accepted | [#3](https://github.com/Michael-Santos/Bingo2/issues/3) |
| 0002 | [Rebuild the MVP after database loss](0002-mvp-disaster-recovery.md) | Accepted | [#3](https://github.com/Michael-Santos/Bingo2/issues/3) |
| 0003 | [Recover missed events with heartbeats and snapshots](0003-heartbeat-recovery.md) | Accepted | [#3](https://github.com/Michael-Santos/Bingo2/issues/3) |
| 0004 | [Adopt a layered architecture](0004-layered-architecture.md) | Accepted | [#3](https://github.com/Michael-Santos/Bingo2/issues/3) |
| 0005 | [Use Kotlin and Ktor for the backend](0005-kotlin-ktor.md) | Accepted | [#3](https://github.com/Michael-Santos/Bingo2/issues/3) |
| 0006 | [Use REST commands and WebSocket events](0006-rest-websocket.md) | Accepted | [#3](https://github.com/Michael-Santos/Bingo2/issues/3) |
| 0007 | [Adopt PostgreSQL as the source of truth](0007-postgresql-authority.md) | Accepted | [#3](https://github.com/Michael-Santos/Bingo2/issues/3) |
| 0008 | [Adopt hybrid concurrency control](0008-hybrid-concurrency.md) | Accepted | [#3](https://github.com/Michael-Santos/Bingo2/issues/3) |
| 0009 | [Adopt contract-first API design](0009-contract-first.md) | Accepted | [#3](https://github.com/Michael-Santos/Bingo2/issues/3) |
| 0010 | [Use single-instance deployment for the MVP](0010-single-instance-deployment.md) | Accepted | [#3](https://github.com/Michael-Santos/Bingo2/issues/3) |
| 0011 | [Organize Angular by feature](0011-angular-by-feature.md) | Accepted | [#3](https://github.com/Michael-Santos/Bingo2/issues/3) |
| 0012 | [Adopt hybrid error handling](0012-hybrid-error-handling.md) | Accepted | [#3](https://github.com/Michael-Santos/Bingo2/issues/3) |
| 0013 | [Adopt GitHub Flow](0013-github-flow.md) | Accepted | [#3](https://github.com/Michael-Santos/Bingo2/issues/3) |
| 0014 | [Recover a lost host cookie](0014-host-session-recovery.md) | Accepted | [#14](https://github.com/Michael-Santos/Bingo2/issues/14) |

## Adding a decision

1. Check the [constitution](../../../.specify/memory/constitution.md) for the
   scope of an ADR. For example, splitting out a service deserves a record.
   Renaming a private method belongs in the pull request.
2. Copy the [template](template.md) to the next available `NNNN-short-title.md`.
   Use a short verb phrase for the title. Keep the number for the record's lifetime.
3. Add a row here and link the GitHub issue. Add the pull request link to the
   record when the PR opens. Update the status here and in the record together.
4. Start with `Proposed`. Record the maintainer's decision as `Accepted` or
   `Rejected`. For a previously approved choice, record it as `Accepted` and
   identify the retrospective entry.
5. If an accepted replacement changes a decision, mark the old record
   `Superseded`. Link the two records in both directions and keep the old text.
