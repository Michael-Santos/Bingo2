# ADR-0012 — Adopt hybrid error handling

- **Status** Accepted
- **Recorded** 2026-12-28 (retrospective)
- **Issue** [#3](https://github.com/Michael-Santos/Bingo2/issues/3)

## Context

A player can correct a duplicate name. A failed database lookup needs a different
response. Treating both cases as a missing room would mislead the player and obscure an
operational failure.

## Decision

Represent expected business outcomes with Kotlin sealed types and handle each
alternative explicitly. A rejected bingo claim after a completed review is an ordinary
game result. Let unexpected and infrastructure exceptions reach Ktor StatusPages. Map
REST errors to RFC 9457 Problem Details with an appropriate HTTP status, stable type
and optional stable business code. Keep exception details private.

## Alternatives

Custom exceptions for all outcomes make the set of expected decisions less visible at
the call site. Kotlin Result represents failures as throwables. A generic Either
abstraction would add another convention where a small domain-specific type already
describes the alternatives.

## Consequences

Clients can act on identifiers even when human-readable text changes. Typed outcomes
require explicit mapping and tests alongside the exception path. Revisit shared
abstractions if several modules repeat the same error translation or callers need to
compose many independent validations.
