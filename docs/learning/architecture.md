# Architecture and workflow

[Learning plan](README.md) · [Decision log](../architecture/decisions/README.md) · [Git workflow](../development/git-workflow.md)

## Spec-driven development (SDD) with Spec Kit

### Walkthrough: follow one critical rule from specification to delivery

Use the [constitution](../../.specify/memory/constitution.md) to evaluate
the work at each stage. Codex prepares the artifacts and demonstrates the
checks. The maintainer reviews the decisions and evidence.

1. **Specify.** In `spec.md`, request automated tests and TDD for the rule
   that a pending bingo claim blocks new draws. Include a successful draw
   and a rejected draw with unchanged history.
2. **Clarify.** What if the host has two tabs? Confirm the restriction applies
   to the entire game and lasts through confirmation of the verdict.
3. **Plan.** Check the constitution before research. After design, check the
   REST contract, database lock and absence of a draw event on rejection.
   Explain why disabling the button alone cannot enforce the rule.
4. **Tasks.** In `tasks.md`, link the story to a failing test task and make
   the implementation task depend on it. Include a two-tab integration test.
5. **Analyze.** Review the read-only `speckit-analyze` report. If a test task
   is missing, correct the affected artifact separately and repeat the check
   before implementation.
6. **Implement and review.** Show the failing test, the smallest change that
   makes it pass and the result after refactoring. Follow the issue and task
   references into the pull request and verify the Definition of Done.

## From Ready to Done

### Walkthrough: block draws while a bingo claim awaits review

**Definition of Ready.** Can we start the ticket? A request to “pause draws”
leaves a question open. What happens if the host has two tabs? Resolve it
before implementation. The backend must enforce the pause for the entire game.
Identify the pending claim state and link the relevant command contract.

**Acceptance criteria.** What must this particular ticket deliver? With a
pending claim, a draw from either host tab must be rejected. The draw history
must stay unchanged and neither tab may receive a new draw event.

**Definition of Done.** What evidence lets us close the work? Review the
two-tab test results, required CI checks, updated documentation and checklist.
Even with passing tests, an open pull request means the ticket is still in
review. After the approved merge, verify the issue is updated and closed
before marking it Done.

**Compare with a documentation ticket.** For the constitution, review the
agreed wording, references and links. A two-tab application test would tell
us nothing about the quality of that document.

## Architecture decision records

### Exercise: follow a decision from the issue to the code

1. **Concept.** Open the [decision log](../architecture/decisions/README.md).
   Find the current backend architecture and follow the link to ADR-0001.
2. **Motivation.** Explain which part of joining an active game would become
   harder if membership and cards lived in separate services.
3. **Practice.** Sketch a hypothetical replacement using the template. Identify
   what new evidence would justify the change. Keep this exercise uncommitted.
4. **Check.** Describe which links and statuses would change after approval
   and which parts of ADR-0001 must remain intact.
5. **Review.** Compare the concise rule in the constitution with the reasoning
   in the ADR. Identify the integration test that would protect atomic admission.

## Real-time events · Ktor and Angular

- [ ] Model event streams by room and authorized audience.
- [ ] Track event ordering independently within each stream.
- [ ] Detect duplicate deliveries using `eventId`.
- [ ] Test idempotency by applying the same update twice.

**Project decision.** Include `stream` in each business event envelope. Use `ROOM`
for shared events, `HOST` for host-only events and `PLAYER` for events private
to one player. Within a room, each player has a separate personal sequence.
Each tab tracks its own progress. The backend remains authoritative.

**Free marking.** Players follow the host's screen. While their card is
unfrozen, they can mark or unmark any number, even before it is drawn. The server
checks the draw history when evaluating a bingo claim. Only marked numbers
that have been drawn count toward the configured winning pattern.

**MVP recovery.** Request a role-specific snapshot over REST after a page
reload, a reconnection or a sequence gap. A heartbeat ahead of local state
also triggers recovery. Subscribe first and buffer incoming
events while fetching the snapshot. Restore state and its matching sequence
numbers together. For each stream, discard buffered events already covered by
the snapshot and apply newer ones in order. Resynchronize if a gap remains.

Both roles receive game status, winning rules and participants. Hosts also
receive draw history, the last draw and pending claims. Players receive their
own card, manual marks and claim status. Never include draw history or the
host sequence in a player response. A host may inspect a player's card only
in the context of a bingo claim.

### Exercise: recover the last missed notification

1. Follow [ADR-0003](../architecture/decisions/0003-heartbeat-recovery.md).
   Drop the host notification after commit. Keep the socket open and send no
   further business events. Verify that the next heartbeat reveals the gap.
2. With the default five-second interval, delay the snapshot across two
   heartbeats. Verify one in-flight request. Deliver the missing event late
   and check that the pending claim appears exactly once.
3. Verify that a player sees only room and personal positions. Heartbeats
   must leave session expiry and business sequences unchanged.
4. Use a controlled clock to stop heartbeats. Check the client just before
   and at the default 15-second timeout, then observe reconnect and recovery.

### Later lab: transactional outbox

Use synthetic events to compare a dual write with storing a publication
record in the business transaction. Simulate failures before publication and
after sending but before marking a record published. Compare delivery guarantees
and verify consumer idempotency with duplicated event IDs. Explain how eventual
consistency differs from guaranteed processing of every event.

Explore retries with exponential backoff, a dead-letter queue (DLQ) for repeated
failures and change data capture (CDC) as an alternative to polling. Keep the
lab separate from the MVP runtime.

### Exercise: write your first AsyncAPI contract

1. **Concept.** Follow a bingo claim from the player's REST request to the
   host's WebSocket notification. Identify the operation described in OpenAPI
   and the message described in AsyncAPI.
2. **Motivation.** Explain why a successful REST response to the player cannot
   tell us whether the host saw the claim.
3. **Implementation.** Before writing code, describe `BINGO_CLAIM_SUBMITTED`
   in AsyncAPI. Define the backend as sender, the host as recipient and
   `HOST` as the stream. Include a sample envelope and payload. In Markdown,
   draw a Mermaid sequence diagram showing the commit and notification.
4. **Tests.** Validate the example against the schema. Remove `eventId` and
   verify that validation fails. Separately test that a player connection
   never receives the host notification.
5. **Review.** Add a diagram branch for a disconnect before delivery. Have the
   host reconnect, subscribe, buffer events and request a REST snapshot.
   Explain why a claim present in both the snapshot and a buffered event
   appears only once in the review queue.

### Exercise: recovering a missed card update

1. **Concept.** Explain how `eventId` identifies an event and `sequence`
   identifies its position in a specific stream.
2. **Motivation.** Send `NUMBER_DRAWN` on `HOST` only. Verify that a draw
   leaves both the shared and personal sequence counters unchanged.
3. **Implementation.** Open the same card in two tabs. Mark an undrawn 42
   in the first tab. In the second, deliver `CARD_UPDATED` at `PLAYER=3`
   twice with the same ID, then deliver `PLAYER=5` before `PLAYER=4`.
4. **Tests.** Apply the duplicate only once and trigger one synchronization
   on the gap. Restore both tabs to the same marks, including 42, without
   exposing draw history. Verify that the player can unmark 42.
5. **Review.** Return a snapshot through `PLAYER=5` while updates 5 and 6
   are buffered. Verify that only update 6 is applied. Reconnect after three
   draws and verify that only the host recovers them, with no automatic marks
   on the player's card.

### Exercise: host-initiated bingo validation

1. **Concept.** Separate submitting a claim, requesting validation and
   confirming the result for publication.
2. **Motivation.** Let the host lead the shared-screen reveal while the
   backend alone determines whether the winning pattern is complete.
3. **Implementation.** Persist the pending claim and notify the host with
   `BINGO_CLAIM_SUBMITTED`. Wait for the host's REST request before checking the
   card, marks, draws and winning rule. Show the result to the host. The
   confirmation request identifies the claim and cannot override the verdict.
4. **Tests.** Reconnect the host before review and recover the pending claim
   from the snapshot. Check both a complete line and a line missing an
   undrawn 42. Verify that a player cannot initiate the check and that
   repeated confirmations do not publish the result twice.
5. **Review.** Explain how the host resumes after a disconnect between
   validation and confirmation without losing or changing the verdict.

### Exercise: competing bingo claims

**MVP rule.** The first valid claim in server-assigned order wins. While
any claim awaits review or confirmation, block new draws for that game and
freeze only the cards of players with unresolved claims. After confirmation
of an invalid result, unlock that card and allow another attempt without
penalty. Resume draws only if the queue is empty and the game is still active.

1. **Concept.** Use a FIFO queue per game. Distinguish the game-wide draw
   lock from each claimant's card lock.
2. **Motivation.** Explain why a later draw or edit must never change the
   evidence used to evaluate an earlier claim.
3. **Implementation.** Submit two claims almost simultaneously. Have the
   host review them in server order, even if notifications arrive out of order.
4. **Tests.** Confirm the first claim as invalid. Verify that the first player
   can edit and rejoin at the tail while the second card and draws stay locked.
   Confirm the second claim as valid, end the game and cancel the retry.
   Repeat with all claims invalid and verify that draws become available.
5. **Review.** Race a draw against the first claim. Verify that the server
   either commits the draw before accepting the claim or rejects the draw.
