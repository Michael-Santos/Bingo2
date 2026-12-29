# MVP recovery runbook

This procedure is a draft until validated against the deployed stack. Record the
outage start, affected environment and last known healthy release. Preserve the
existing database while investigating. Never run a reconstruction drill against
production.

## Choose the recovery path

1. Check application health, database connectivity and provider status. Check
   credentials and configuration before concluding that data is lost.
2. **Backend failure with an intact database.** Restore the compatible backend
   against the same database. Check that clients reconnect, saved marks and
   pending claims return, and retrying a confirmed draw creates no duplicate.
   Target two minutes from outage onset and zero lost committed, unexpired data.
3. **Provider unavailable.** Wait for recovery or evaluate a replacement within
   budget. Keep the original environment isolated from any replacement writes.
   An unreachable database alone does not establish data loss.
4. **Confirmed total database loss.** Follow the reconstruction steps below.
   Target a playable service within 24 hours. Inform affected participants
   that previous rooms and sessions cannot be recovered.

## Reconstruct and verify

1. Select a tested release and its matching migrations. Provision a fresh,
   isolated PostgreSQL database. Confirm the target environment and database
   identity before applying migrations. Obtain credentials from the secret store.
2. Apply and validate the release's Flyway migrations. Stop on errors and
   investigate before proceeding. Keep traffic away from an incomplete schema.
3. Obtain manual approval before production deployment. Start one Ktor instance
   and the compatible Angular release. Verify that old sessions cannot grant
   access to a new room.
4. Create a room, join as a player, start a game, draw and mark a number,
   reconnect and confirm that the mark persists. Verify that only the host
   receives the draw. Restore traffic only after checks pass.
5. Record the recovery time, observed data loss, release and failed checks.
   Open issues for missed objectives. Keep credentials and session IDs out
   of incident notes.
