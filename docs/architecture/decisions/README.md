# Architecture decision log

Each row links to one architecture decision record (ADR). Read the record for
the constraints, alternatives and trade-offs behind the decision.

| ID | Decision | Status | Issue |
| --- | --- | --- | --- |
| 0001 | [Adopt a modular monolith for the backend](0001-modular-monolith.md) | Accepted | [#3](https://github.com/Michael-Santos/Bingo2/issues/3) |
| 0002 | [Rebuild the MVP after database loss](0002-mvp-disaster-recovery.md) | Accepted | [#3](https://github.com/Michael-Santos/Bingo2/issues/3) |
| 0003 | [Recover missed events with heartbeats and snapshots](0003-heartbeat-recovery.md) | Accepted | [#3](https://github.com/Michael-Santos/Bingo2/issues/3) |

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
