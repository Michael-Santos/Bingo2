# ADR-0009 — Adopt contract-first API design

- **Status** Accepted
- **Recorded** 2026-12-28 (retrospective)
- **Issue** [#3](https://github.com/Michael-Santos/Bingo2/issues/3)

## Context

Angular and Ktor evolve independently. Changing a field or the audience of an event can
break a client even when both applications compile. Reviewers need a shared description
of each interaction before coding begins.

## Decision

Define REST operations and RFC 9457 errors in OpenAPI during planning. Render that
contract in Swagger UI. Define WebSocket events and control messages in AsyncAPI,
including audience, version, required fields and examples. Explain ordering and
recovery in Markdown with Mermaid sequence diagrams. Update contracts first when
requirements change and keep affected code, tests and documentation in the same pull
request.

## Alternatives

Generating contracts from implementation could reduce initial authoring effort but
would move consumer review later. Markdown alone would make example messages easy to
read while leaving schema validation to custom checks.

## Consequences

Reviewers can compare a claim request with its host notification before implementation.
Maintaining two contracts costs time. Check actual REST behavior against OpenAPI and
validate WebSocket examples and audience restrictions. Revisit tooling if drift
repeatedly escapes review or the same schema must be maintained in several places.
