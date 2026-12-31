# Bingo2 documentation

Start with the [project constitution](../.specify/memory/constitution.md) for
the nine principles and the Spec Kit checks. Use the [domain glossary](domain/glossary.md)
for shared vocabulary and the [learning plan](learning/README.md) for progress.

## Technical guides

| Question | Guide | Principles |
| --- | --- | --- |
| How do I run the builds and database? | [Local setup](development/local-setup.md) | V, VII |
| Which changes must commit together? | [Persistence and concurrency](architecture/concurrency.md) | VI |
| Who receives each update and how do clients recover? | [Real-time communication and contracts](architecture/real-time-communication.md) | III, IV, VII |
| How do we name, document and maintain code? | [Coding standards](development/coding-standards.md) | VII |
| Which checks and coverage targets apply? | [Testing strategy](development/testing-strategy.md) | V |
| When can a ticket start, close or ship? | [Git workflow](development/git-workflow.md) | VII, VIII |
| How do we deploy and recover within budget? | [Deployment](operations/deployment.md) | VIII |

## Decisions and operations

- [Architecture decision log](architecture/decisions/README.md) records alternatives
  and the reasons behind each choice.
- [Recovery runbook](operations/recovery.md) describes how to respond to an outage.
  Validate the steps against the deployed stack before relying on recovery times.

For example, to review a late join during game start, read the
[concurrency decision](architecture/decisions/0008-hybrid-concurrency.md),
check the [locking rule](architecture/concurrency.md#concurrency-and-draw-timing)
and follow the [two-connection exercise](learning/database.md#exercise-a-player-joins-as-the-host-starts-a-game).
