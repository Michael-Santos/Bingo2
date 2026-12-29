# Deployment and recovery

[Documentation](../README.md) · [Constitution](../../.specify/memory/constitution.md)

Apply principle VIII to each environment. Start with the
[release workflow](../development/git-workflow.md) and use the
[recovery runbook](recovery.md) during an incident.

## Environments and infrastructure costs

- Use Docker Compose for local development. Provision staging on demand for
  acceptance testing and stop idle resources afterwards. Keep local, staging
  and production databases and credentials separate.
- Automate temporary Angular previews per pull request only while hosting and
  builds remain free. Remove previews when pull requests close. Use the staging
  API when available and compatible. If staging is offline, fixtures may support
  UI review. Reserve integration checks for a running backend. Previews MUST
  never use production data or credentials.
- Target USD 0 per month. Total monthly infrastructure spending across all
  providers and environments MUST stay within USD 5. Any paid service requires
  explicit maintainer approval, even within this budget.
- Before choosing or changing infrastructure, assess total cost, free-tier
  limits, overage controls and the effort to migrate to another provider.
  Avoid unbounded usage charges. Configure usage alerts where available and
  enforce spending limits independently of notifications.

## Backend deployment and recovery

- Run one Ktor instance for the MVP. Use Recreate deployments, stopping the
  previous instance before starting its replacement. Schedule deployments
  outside active games whenever practical to minimize interruptions.
- Planned stops MUST use graceful shutdown with a configurable deadline.
  Stop accepting new work, allow in-flight transactions to finish or roll back,
  close WebSocket sessions and stop background jobs before releasing the
  database pool. A stalled operation MUST NOT block shutdown indefinitely.
- After a planned restart or abrupt backend failure, clients MUST reconnect automatically
  and restore valid sessions and committed game state from authorized snapshots
  as defined in principle IV. Recovery MUST work even if no close frame arrived.
- Automated tests MUST cover both shutdown paths. Verify that saved marks,
  pending claim order and the draw lock survive a restart and that retrying
  an accepted draw with the same idempotency key cannot create another draw.

## Rollback and roll forward

- Retain versioned release artifacts for rollback. Before redeploying an earlier
  artifact, verify compatibility with the current schema, persisted data and
  connected clients. Production rollback requires explicit manual approval
  from the maintainer. If compatibility cannot be established, roll forward
  with a tested fix.
- Use Expand and Contract for potentially breaking schema changes. Add the new
  structure alongside the old one, migrate data and consumers, and verify
  that supported rollback versions can still read and write consistent data.
  Remove the old structure in a later migration only after all active consumers
  and supported rollback targets have stopped relying on it.
- Preserve applied Flyway versioned migrations in shared environments. Use new
  migrations for corrections. An application rollback MUST NOT automatically
  reverse database migrations.

## Disaster recovery

Measure recovery time from the start of the outage until the affected service
is usable again. Validate the following MVP objectives through recovery drills.

- For a backend restart with PostgreSQL available, target automatic recovery
  within two minutes (RTO) with zero loss of committed, unexpired data (RPO).
- After total database loss, target manual restoration of service within
  24 hours. The MVP accepts loss of all temporary game and session data.
  Rebuild the schema from versioned Flyway migrations. Automated tests MUST
  verify that a fresh database supports creating a room and playing a new game.
- Maintain a recovery runbook covering release artifacts, configuration,
  database reconstruction and service verification. During a provider outage,
  assess whether to wait or rebuild elsewhere within the infrastructure budget.
  The MVP does not require a standby environment or scheduled production backups.
- Revisit [ADR-0002](../architecture/decisions/0002-mvp-disaster-recovery.md)
  before introducing persistent accounts, rankings, statistics or game history.
