# ADR-0013 — Adopt GitHub Flow

- **Status** Accepted
- **Recorded** 2026-12-28 (retrospective)
- **Issue** [#3](https://github.com/Michael-Santos/Bingo2/issues/3)

## Context

Bingo2 has a single integration target. The maintainer wants small reviews,
traceability from tickets to releases and explicit control over merges. Several
long-lived release lines would add coordination work to a small project.

## Decision

Use a short-lived branch per technical issue and a pull request into `main`. Reference
the issue in English Conventional Commits. Link the applicable Spec Kit work, run
required checks and resolve review discussions. Codex must obtain explicit maintainer
authorization to merge. Trial squash merging while retaining the ticket and pull
request links. Release tested revisions of `main` at functional milestones.

## Alternatives

Direct commits to the main branch would remove the review checkpoint. Long-lived
release branches would support independently maintained versions but require tracking
which fixes reached each line.

## Consequences

The pull request and issue preserve the reasoning behind a squashed commit. Individual
branch commits may be harder to follow from the main history. Reassess squash merging
if it hinders investigation, and revisit release branches if multiple supported
versions require independent fixes.
