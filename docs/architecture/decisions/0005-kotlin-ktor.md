# ADR-0005 — Use Kotlin and Ktor for the backend

- **Status** Accepted
- **Recorded** 2026-12-28 (retrospective)
- **Issue** [#3](https://github.com/Michael-Santos/Bingo2/issues/3)

## Context

HTTP commands and persistent WebSocket connections share room and session rules. The
maintainer wants practical experience with Kotlin beyond a proprietary workplace
framework. The backend must remain testable independently of the server.

## Decision

Use Kotlin on JDK 21 with Ktor, coroutines and Kotlinx Serialization. Assemble
dependencies through Ktor's native dependency injection and pass them into services
through constructors. Keep transport setup in the application entry point. Use Gradle
Kotlin DSL and a version catalog for the build.

## Alternatives

A broader framework such as Spring Boot would offer more conventions for assembling the
application. A custom framework would give us control over those conventions but would
also make the project responsible for maintaining them.

## Consequences

The same Kotlin application handles REST and WebSocket traffic. The project owns the
configuration and integration tests for plugin behavior, session handling and shutdown.
Reconsider the framework if measured resource use exceeds the hosting budget or
maintaining the integrations repeatedly delays game features.
