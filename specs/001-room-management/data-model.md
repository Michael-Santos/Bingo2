# Room management data model

[Plan](plan.md) · [Contract behavior](contracts/README.md)

## Ownership and identity

The rooms module owns the first four records below. A host is a role.
Participant is a collective term. Neither needs an extra table.
All instants are TIMESTAMPTZ in UTC. Persist changes through Flyway versioned
migrations and name every constraint explicitly.

| Record | Fields and invariants | Identity and access patterns |
| --- | --- | --- |
| rooms | id, code, name (nullable), created_at, last_activity_at, expires_at, closed_at (nullable), close_reason (nullable), final_outcome (nullable), room_sequence, host_sequence | UUID primary key for stable public references. Unique code while retained. Index expires_at for open rooms. |
| room_sessions | id, room_id, role, credential_digest, last_activity_at, expires_at, revoked_at (nullable) | Internal UUID key. Foreign key to rooms. Unique credential digest. Unique room_id for HOST rows. Create the host atomically with the room. |
| browser_contexts | id, credential_digest, csrf_binding, expires_at | UUID key and unique credential digest. Issues no role. Renew independently of room activity. |
| command_receipts | scope_id, operation, request_key, normalized_request, room_id, session_id, recovery_secret (nullable), recover_until, expires_at | Composite primary key (scope_id, operation, request_key). Scope is browser context for creation or room session for closure. Index expiry for cleanup. |

Store only the minimal request comparison value and result references in a
receipt. Bind any recoverable host credential to that attempt and protect it
with authenticated encryption using a managed key separate from the database.
Do not log credentials, keys, cookies, room codes, names or payloads. Retain
the digest for lookup. Erase recoverable material on expiry or revocation.
Use bounded batches for cleanup. The [persistence guide](../../docs/architecture/concurrency.md)
defines the 24-hour receipt default and hourly cleanup.

## Approved idempotency policy

Angular sends a fresh UUIDv4 for each intent and reuses it for retries.
Scope CREATE_ROOM to the verified browser context and CLOSE_ROOM to the
verified host session for the selected room. Validate the caller before
returning a result. A receipt grants no access by itself.

Reserve the composite key in the business transaction. Under READ COMMITTED,
insert with conflict handling on the primary key. On conflict, lock the
existing receipt and recheck its deadline using the current server clock
after waiting. If cleanup removed the row, retry the reservation. At or
after expiry, replace the expired reservation under lock. Never reuse its
result or secret. Only one concurrent request can claim the new window.

Set expires_at when recording success, 24 elapsed hours later by default.
Retries never move that deadline. Keep the receipt and business changes
in the same commit, even if the HTTP response is lost. A rejection or
rollback leaves no new receipt. Preserve any existing valid receipt.
An expired key can identify a new operation even before hourly cleanup.
Never automatically resubmit an uncertain operation after expiration.

## Creation and retry (FR-001 to FR-005)

1. Validate origin, CSRF, browser context, rate and input. Trim the optional
   name. Missing, null and whitespace-only names normalize to null. Duplicate
   labels are allowed. Render labels as text. Strip leading and trailing
   Unicode White_Space before counting. Preserve internal spaces and the
   original code point sequence. Reject more than 50 Unicode code points
   before reserving the key. Compare retries using the trimmed value.
   Enforce a named PostgreSQL check on the stored value allowing null or
   a char_length between 1 and 50 in UTF-8. Codes match `^[A-Z]{4}-[0-9]{3}$`.
2. Reserve the scoped key under the policy above. For a live receipt,
   reject a different normalized request with 409. Recheck room and host
   validity before recovery.
3. For a new reservation, enforce `CONSTRAINT uq_rooms_code UNIQUE (code)`.
   Insert directly with `ON CONFLICT (code) DO NOTHING RETURNING id`.
   An empty result counts as one collision. Generate a new candidate with
   `SecureRandom` only if fewer than five inserts have been attempted.
   On the fifth collision count one exhausted allocation, roll back all
   writes including the receipt reservation and return 503. Propagate other
   database failures immediately through the normal error handling path.
   Save the room, one HOST session and receipt together. Both sequences begin
   at zero. No partially populated receipt can commit.
4. Return 201 with a room-scoped cookie. Set recover_until to the successful
   creation timestamp plus five elapsed minutes. Before that deadline, allow
   a matching replay from the original authenticated context to return 200
   with the same room and cookie. Check server time after any lock wait.
   Never reset recover_until. At equality or later, deny reissue with 401
   for an otherwise matching open-room retry. Restore a known room through
   its scoped GET with an existing valid host session.
   Keep pending attempts scoped to their original context. Never automatically
   restart an uncertain attempt under a new context or after receipt expiry.
   Replays do not update activity. A closed room stays closed.

Clear recovery_secret on revocation in the same transaction. Schedule
erasure at recover_until independently of hourly receipt deletion. On
startup clear overdue secrets and restore pending timers. Match the original
session and deadline when clearing so a stale timer cannot erase a newer
credential. Enforce the cutoff even if erasure is delayed. Preserve the
receipt and normal session digest until their own expiry.

## Room lifecycle (FR-006 to FR-009)

An open room has no closure metadata. Derive its effective deadline from the
earlier of the room and host deadlines. Use the injected UTC clock and the
[activity rules](../../.specify/memory/constitution.md#sliding-expiration-and-room-closure).
A reconnect, bootstrap, snapshot, heartbeat or rejected request cannot extend
either deadline. Each starts at creation plus 24 elapsed hours by default.

| Current state | Trigger | Result |
| --- | --- | --- |
| Open | Valid disconnect or refresh | Same room, no new participant |
| Open | Authorized confirmed closure before deadline | Closed, HOST_CLOSED |
| Open | Now at or beyond either deadline | Closed, EXPIRED, effective at the deadline |
| Closed | Repeat closure, stale command or reconnect | No state change or new event |
| Closed | Retention complete | Purge eligible records, keep unrelated rooms intact |

Check expiry on every access and before event delivery. Schedule a deadline
check per active room, reschedule after accepted activity and reconstruct
checks on startup. If a stale timer fires, recheck under lock. When detecting
expiry on a request, commit the expiry transition before returning the error.
Revoke all room sessions and stop ordinary publications. Retain the minimal
terminal notice and revoked proof for at most 24 hours after closure by default.
Purge dependent data in foreign-key order after applicable retention windows.
A reused code can never redirect an old command to a new UUID.

## Closing versus confirming a winner (FR-010 and FR-011)

Use a common transaction boundary in the service. Acquire locks in order:
room by UUID, current game if present, affected sessions and claims in stable
key order. Re-read mutable state after waiting. Check the server clock after
locking. Expiry wins at equality. Never wait for human input in a transaction.

| First committed action | Later action | Durable outcome |
| --- | --- | --- |
| Confirm valid winner | Close room | Room closed, completed game and winner preserved |
| Close room during play | Confirm winner | Room closed, game ended without winner, confirmation denied |
| Close room between games | Another close | Previous results unchanged, one closure |
| First attempt rolls back | Other valid action | Decide from the last committed state |

End an active game without a winner and cancel every unresolved claim in the
same transaction. A valid verdict awaiting confirmation is still unresolved.
Persist the closure reason, outcome and one ROOM increment. Publish only after
commit. The game and claim modules will own their records. Until then use
prepared states in tests, with no public game or validation endpoints here.
A future game integration test must exercise real shared transactions before
the MVP ships. No winner identity or private card is part of the notice.
