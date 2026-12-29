# ADR-0011 — Organize Angular by feature

- **Status** Accepted
- **Recorded** 2026-12-28 (retrospective)
- **Issue** [#3](https://github.com/Michael-Santos/Bingo2/issues/3)

## Context

The host reviews claims and sees the number board. A player edits a private card. A
change to one of these flows can involve a template, state, styles and tests.
Scattering those files across application-wide folders makes the change harder to
review.

## Decision

Group Angular code by user-facing feature. Keep standalone components, templates,
styles and tests near their feature. For example, keep player-card.ts,
player-card.html, player-card.scss and their tests together. Use strict TypeScript,
Signals for local reactive state and RxJS where a stream of asynchronous events is
needed. Share code when multiple features have a concrete common need.

## Alternatives

Top-level components, services and models directories make it easy to browse by file
type but distribute each user flow across the tree. A separate library per feature
would introduce additional build boundaries before the project needs them.

## Consequences

A card change can be reviewed with its tests. Feature boundaries alone cannot protect
private data. The backend still authorizes requests and event audiences. Reassess
shared code when features repeatedly duplicate behavior or depend on each other's
internals.
