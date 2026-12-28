# Delivery and operations

[Learning plan](README.md) · [Deployment](../operations/deployment.md) · [Recovery runbook](../operations/recovery.md)

## Release management and Git history

### Walkthrough: follow a bingo fix into production

1. **Scope.** Choose a functional milestone. Explain which public contracts
   determine a SemVer change. Distinguish the product version from the
   constitution version and the WebSocket envelope version.
2. **Traceability.** Follow a ticket through its pull request to the commit on
   `main`. Identify what the maintainer selects when starting GitHub Actions.
   Trace the tag, generated changelog, frontend and backend artifacts and
   GitHub Release back to that revision.
3. **Acceptance.** Suppose a host sees a duplicate claim after reconnecting
   in `1.0.0-rc.1`. Follow the fix into `1.0.0-rc.2`. Check that the stable
   release uses the revision that passed acceptance, even if `main` has moved.
4. **Deployment.** Locate the separate production approval. Compare publishing
   a release, deploying each artifact and enabling a feature. Use a future
   pause button to discuss when a feature flag is worth testing and maintaining.
5. **Recovery.** Compare rolling back a deployed artifact with releasing a
   hotfix. Check database and client compatibility before choosing a rollback.

### Git lab: why did a second ticket appear in the HoC pull request?

Use a disposable repository with synthetic commits. Codex demonstrates the
operations while the maintainer reviews the history and trade-offs. Here
`epic-br` is a market branch and `hoc` is the central integration branch.

```text
A --- B --- H           hoc
       \
        C --- D         epic-br (D implements ticket 101)
               \
                E       feature-102
```

1. Compare the proposed changes from `feature-102` into each target. Identify
   why the HoC review includes C and D even when E touches an unrelated file.
2. Start each experiment from the same graph. Compare a regular merge, squash,
   rebase and cherry-pick of E with `-x`. Inspect the resulting parent IDs,
   commit messages and file changes. Which operation preserves the original
   commit identity? Which brings in changes from other tickets?
3. Compare `git cherry -v hoc feature-102` and `git patch-id --stable` on
   individual diffs. Repeat with a conflict resolved differently. Explain why
   matching a patch and tracing a ticket through a release are separate checks.
4. Compare a forward-port from a market release to HoC with a backport of a
   central fix to a supported release. Discuss the coordination cost of two
   target branches versus Bingo2's single integration branch.
5. **Later study.** Explore a merge queue with two concurrent pull requests.
   Separate the problem of testing changes together from the problem of
   unwanted commits already present in a branch's history.

## Secrets management · Ktor and GitHub Actions

- [ ] Load and validate backend environment variables at startup.
- [ ] Scope [GitHub Actions secrets](https://docs.github.com/en/actions/how-tos/write-workflows/choose-what-workflows-do/use-secrets)
  to the jobs and steps that need them.
- [ ] Practice [credential rotation](https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html)
  with a disposable database account.

**Project decision.** Keep credentials separate by environment and grant only
the permissions each consumer needs. Never commit real secrets, bundle them
with Angular, or print them in logs. Use the hosting platform's secret manager
for production. Fail startup if required backend settings are missing.

### Exercise: rotating a database credential

1. **Concept.** Trace how Ktor receives a database password locally, during
   integration tests and in production. Identify who can read it at each step.
2. **Motivation.** Explain why a build and a database migration need different
   permissions. Identify which CI jobs can run without any stored secrets.
3. **Implementation.** Document required variable names with empty values in
   `backend/.env.example`. Ignore `backend/.env` and load it explicitly for
   local development. Use temporary test credentials in CI. Practice switching
   to a replacement credential in an isolated environment.
4. **Tests.** Omit a required variable and confirm startup fails with the
   variable name only. Verify a new connection with the replacement credential,
   revoke the old credential and confirm it can no longer open a connection.
   Check that application and workflow logs contain neither value.
5. **Review.** Document how to refresh pooled connections, verify recovery
   and handle a failed rotation without exposing credentials.

## Environments and infrastructure costs

### Walkthrough: review a card layout before staging starts

1. **Preview.** Follow a pull request from the Angular build to its temporary
   URL. Review the card on a phone using sample data. Identify which checks
   still need Ktor, PostgreSQL and a live WebSocket connection.
2. **Staging.** Start staging on demand, check the API version and verify
   environment-specific configuration. Submit a claim and confirm the host
   receives it. Check that test sessions and data stay outside production.
3. **Cleanup.** Trace what happens when the PR closes and staging stops.
   Identify any resources still allocated. Sketch how infrastructure as code
   could reproduce and remove an isolated full-stack preview in a later lab.

### Walkthrough: assess a hosting option within the monthly budget

1. **FinOps.** Check current provider terms. Estimate shared monthly usage for
   builds, compute, storage and traffic across all environments. Compare a
   typical month with a busy month against the USD 0 target and USD 5 ceiling.
2. **Free tier.** Identify what happens at each quota. Distinguish usage
   alerts from controls that prevent charges. Explain when to skip previews.
3. **Cold starts and scale to zero.** Compare the first room creation after
   idle time with a warm request. Check how the host reconnects and whether
   scheduled cleanup still runs when the service sleeps.
4. **JVM resources.** Observe total container memory and heap usage with up to
   30 players in a room. Compare the measurements with the hosting limits.
5. **Vendor lock-in.** List what would need to change to move the Angular
   build, Ktor service and PostgreSQL data to another provider.

## Backend deployment and recovery

### Walkthrough: replace Ktor during a game

1. **Setup.** Use an isolated local container and test database. Save manual
   marks and queue two claims. Record the host's queue and each player's view.
2. **Planned stop.** Trace a termination signal (`SIGTERM`) through the Ktor
   lifecycle. Observe when the service stops accepting work, how outstanding
   requests finish and when sockets, jobs and database connections close.
   Repeat with a stalled request to check the configurable shutdown deadline.
3. **Abrupt stop.** Repeat from the same initial state with a forced stop
   (`SIGKILL`) of the disposable backend. Explain how the browser detects a
   lost connection without a WebSocket close frame.
4. **Recovery.** After each stop, start the replacement against the same
   database. Measure the interruption. Verify automatic reconnection, valid
   sessions, saved marks, claim order and blocked draws. Compare each restored
   view with the original. Repeat the committed draw retry exercise separately.
5. **Alternatives.** Compare Recreate, rolling updates, blue-green and canary
   deployments. Sketch a host and player connected to different instances.
   Follow a claim through an in-memory publisher and identify what horizontal
   scaling would require for delivery across instances. Compare the resources
   needed during each rollout with the monthly budget.

## Rollback and roll forward

### Walkthrough: rename a player column without losing writes

Use an isolated PostgreSQL fixture. The column names illustrate a migration
exercise and do not prescribe the production schema.

1. **Baseline.** Start with a backend that reads and writes `players.name`.
   Explain why a direct rename would break that backend on rollback.
2. **Expand.** Add a nullable `display_name` in a new Flyway migration. Keep
   `name` authoritative while the original backend remains a rollback target.
   A transitional backend writes both columns in one transaction.
3. **Migrate.** Copy existing names into the new column. Simulate a rollback,
   add a player and edit another name through the original backend. Check for
   both missing and stale values. Reconcile from the authoritative column
   after the old writer stops. A one-time copy alone misses later writes.
4. **Switch.** Retire the original backend as a rollback target before switching
   reads. Verify matching values, uniqueness and required fields. Move any
   constraints that depend on the old column and test a backend that uses
   only `display_name`. Confirm which earlier versions remain safe to deploy.
5. **Contract.** Drop `name` in a later migration once no supported version
   depends on it. Explain why an artifact that still writes both columns is
   now incompatible. Compare a compatible rollback with a tested forward fix.

Read [Parallel Change](https://martinfowler.com/bliki/ParallelChange.html)
and [Flyway versioned migrations](https://documentation.red-gate.com/flyway/flyway-concepts/migrations/versioned-migrations).

## Disaster recovery and high availability

### Lab: rebuild a schema and restore a backup

Codex runs this lab with disposable Docker containers and synthetic data only.

1. **Objectives.** Use the [runbook](../operations/recovery.md) to compare a
   backend restart with total database loss. Measure outage duration against
   the RTO and identify the last recovered write when assessing the RPO.
2. **Rebuild.** Apply Flyway migrations to a fresh PostgreSQL database. Automate
   the new-room and gameplay checks. Explain why the old room is absent.
3. **Restore.** In a separate fixture, save a mark, create a logical archive
   with `pg_dump` in custom format, then save another mark. Use `pg_restore`
   on a clean database and verify which mark returned. Record the recovery
   point and elapsed time. Compare the result with schema reconstruction.
4. **Alternatives.** Compare logical and physical backups. Explore write-ahead
   logging (WAL), point-in-time recovery (PITR) and replication. Discuss how
   high availability and disaster recovery address different failures, including
   an accidental deletion replicated to a standby.
