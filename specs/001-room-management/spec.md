# Feature Specification: Room Management

**Feature Branch**: `docs/room-management`

**Created**: 2026-12-29

**Status**: Approved for technical planning on 2026-12-29

**Input**: A host wants to create a casual bingo room with an optional name,
share its code with friends and decide when to close it. Inactive rooms also
expire automatically. Game rules are chosen when preparing a game.

**Capability** [room-management](../../CAPABILITY-MAP.md) ·
[Domain glossary](../../docs/domain/glossary.md)

**Tracking** [Epic #5](https://github.com/Michael-Santos/Bingo2/issues/5) ·
[Requirements #9](https://github.com/Michael-Santos/Bingo2/issues/9) ·
[Quality checklist](checklists/requirements.md)

## Clarifications

### Session 2026-12-29

- Q: Which outcome stands if two host tabs confirm a winner and close the room concurrently? → A: The first action accepted by the server determines the game result. A confirmed win stands. Closing first ends the game without a winner.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Create and share a room (Priority: P1)

[Story #6](https://github.com/Michael-Santos/Bingo2/issues/6)

As a host, I want a room code I can share immediately with friends, even
when I have not chosen a room name or decided how we will play.

**Why this priority**: Every game starts with an invitation to a specific room.

**Independent Test**: Create a room without any players. Read the invitation
code, refresh the page and verify the same room and host controls return.

**Acceptance Scenarios**:

1. **Given** a visitor with no account, **When** they create a room without a
   name, **Then** they see an open room, a shareable code and host controls.
   No player name or game rules are required. The host has no card.
2. **Given** an open room named Friday Bingo, **When** another host creates
   a room with the same name, **Then** both see that name and distinct codes.
3. **Given** the host lost the creation response and has no host access,
   **When** they retry the same attempt in the original browser before
   five minutes have elapsed since creation, **Then** they recover the
   same open room and valid host session. At five minutes and later,
   recovery ends. Repeating the attempt during the 24-hour duplicate
   protection window still creates no additional room or host.
4. **Given** creation fails before a room can be established, **When** the
   visitor sees the failure, **Then** they can retry and no unusable code or
   partial room is presented.
5. **Given** a host with a valid session, **When** they refresh or reopen
   the same room in another tab of that session, **Then** the name, code and
   host identity are unchanged.

---

### User Story 2 - Close a room deliberately (Priority: P1)

[Story #7](https://github.com/Michael-Santos/Bingo2/issues/7)

As a host, I want to close the room for everyone when our gathering ends
without waiting for the inactivity deadline.

**Why this priority**: Closing a room ends access for everyone. The host
must be able to distinguish this action from simply leaving the page.

**Independent Test**: Open a room in two host tabs. Cancel a closure, then
confirm it. Verify that neither tab can manage the closed room.

**Acceptance Scenarios**:

1. **Given** an open room, **When** the host selects close, **Then** a
   confirmation identifies the room by code, includes its name if present
   and warns that everyone will lose access and the room cannot be reopened.
2. **Given** that confirmation, **When** the host cancels or dismisses it,
   **Then** the room and any ongoing activity remain unchanged.
3. **Given** an open room with no active game, **When** the host confirms,
   **Then** the room closes for everyone. Connected participants see that
   the host closed it and the code can no longer admit anyone to that room.
4. **Given** a visitor who knows only the code or a participant without host
   rights, **When** they attempt to close the room, **Then** access is denied
   and the room remains open.
5. **Given** a closed room, **When** another tab repeats the confirmation or
   an offline participant returns, **Then** the room remains closed and no
   action can restore access.
6. **Given** an active game, **When** the host asks to close the room,
   **Then** the warning also states that the game will end without a winner
   and any unresolved claims will be cancelled.
7. **Given** an active game with a claim awaiting review or confirmation,
   **When** the server accepts room closure first, **Then** participants
   learn that the game ended without a winner. All unresolved claims are
   cancelled and a competing winner confirmation from another tab is rejected.
8. **Given** two host tabs submitting winner confirmation and room closure
   concurrently, **When** the server accepts winner confirmation first,
   **Then** the room still closes, the confirmed winner stands and nobody
   receives a conflicting announcement that the game ended without a winner.
9. **Given** an active game without pending claims, **When** the host confirms
   closure, **Then** everyone sees that the room closed without a winner
   and the host cannot draw again.

---

### User Story 3 - Recover access until expiry (Priority: P1)

[Story #8](https://github.com/Michael-Santos/Bingo2/issues/8)

As a host, I want my room to survive a temporary disconnection and close
automatically when abandoned.

**Why this priority**: Friends can keep using the same invitation after a
brief interruption without leaving abandoned rooms open indefinitely.

**Independent Test**: Observe an empty room with a controlled timeline.
Return just before and exactly at the inactivity deadline.

**Acceptance Scenarios**:

1. **Given** a valid host session, **When** the host closes the browser or
   loses connectivity, **Then** the room stays open until confirmed closure
   or expiry. Returning before either event restores the same controls.
2. **Given** a room created on Monday at 14:00 UTC with no further activity,
   **When** Tuesday 14:00 UTC arrives under default settings, **Then** access
   ends immediately, even if the page stayed open.
3. **Given** a player acted after the host's last action, **When** the host
   session expires first, **Then** the room closes for everyone without a
   transfer of ownership. Expiry of a player session alone leaves it open.
4. **Given** the host opens a confirmation before expiry, **When** they
   confirm at or after the deadline, **Then** the room remains expired.
   The late action cannot renew it or change the recorded reason.

### Edge Cases

- Simultaneous creations must never expose the same code for two open rooms.
- Two host tabs confirming together produce a single closure. A delayed
  confirmation from an old room must never close a different room.
- A participant who missed the closure message must learn the room is
  unavailable on their next attempt to use it.
- A room name containing only spaces is treated as omitted.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001** A visitor MUST be able to create a room without an account,
  host display name, room name or game settings.
- **FR-002** The host MUST be able to supply an optional room name. Show it alongside the code
  when present. Names need not be unique.
- **FR-003** Assign each open room a distinct code of four uppercase letters,
  a hyphen and three digits, such as `ABCD-123`. Keep it stable across
  refreshes and successive games while the room remains open.
- **FR-004** Grant exactly one host session per successful creation attempt.
  The host does not compete. Knowing the code alone MUST NOT grant host rights.
- **FR-005** Repeated submissions of one creation attempt MUST resolve to
  one room during the fixed 24-hour protection window. Allow the original
  browser to recover lost host access for the first five minutes after
  successful creation while the room and session remain valid. Retries
  extend neither window. Failed creation MUST allow retry without leaving
  a partial room.
- **FR-006** Only the current host of the selected room may confirm closure.
  Require an explicit warning and confirmation. Cancellation has no effect.
- **FR-007** Manual closure and expiry MUST invalidate all room sessions,
  stop further activity and prevent reentry. Tell connected participants why
  access ended. Repeated closure MUST have no additional effect.
- **FR-008** Enforce the earlier of the room and host inactivity deadlines,
  each 24 elapsed hours by default. Apply the [constitution's activity rules](../../.specify/memory/constitution.md#sliding-expiration-and-room-closure).
  Viewing the room, automatic updates and reconnecting do not renew either deadline.
- **FR-009** A valid returning host MUST regain control of the same open
  room. A temporary disconnection alone MUST NOT close it.
- **FR-010** The host MUST be able to close an active game by closing its
  room, including during claim review. Warn about the consequences before
  confirmation. End the active game without a winner, cancel unresolved
  claims and notify all participants. Preserve previously completed results
  under the existing retention policy.
- **FR-011** When winner confirmation and room closure compete, the first
  action accepted by the server MUST determine the game result. If confirmation
  wins, close the room while preserving the winner. If closure wins, end the
  game without a winner and reject the late confirmation. Never announce both
  outcomes for one game.

### Key Entities *(include if feature involves data)*

- **Room** — A gathering with an optional name, code, host, inactivity
  deadline and open or closed status. Closure can be manual or due to expiry.
- **Host session** — The creator's authority over this room, shared by its
  host tabs and bounded by inactivity and room closure.
- **Game and bingo claim** — Related activities affected by closure. Their
  normal lifecycle belongs to the later capabilities in the map.

### Test obligations

Require automated success and failure tests for every functional requirement.
Use test-driven development for creation retries, code uniqueness, host-only
access, expiry boundaries, closure and competing outcomes. Test active-game
closure with no claim, with a pending review and with a verdict awaiting
confirmation. Test both orders of concurrent closure and winner confirmation.
Use prepared room states until the related capabilities are available, then
repeat the scenarios with a host and players in separate sessions.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001** In both named and unnamed creation scenarios, the host can read
  a shareable code after one creation action without entering game settings.
- **SC-002** In a batch of 30 simultaneous independent successful creations,
  all 30 open rooms have distinct codes. Repeating any one attempt produces
  zero additional rooms.
- **SC-003** Across host, player and code-only visitor scenarios, only a
  confirmed host action closes the room manually. Cancelling leaves all
  participants able to continue.
- **SC-004** On confirmed closure during play, every connected participant
  sees the reason and no winner. No pending claim can result in a later win.
  A disconnected participant cannot resume play on return.
- **SC-005** Under the default policy, an idle host can return one second
  before expiry and loses access exactly at 24 hours. No open tab retains
  control after expiry.
- **SC-006** In both orders of acceptance, the room closes with exactly one
  final game result and zero conflicting announcements across all tabs.

## Assumptions

- The room name is a label. Surrounding whitespace is ignored. The room code
  identifies the invitation even when names match.
- A claim remains unresolved until the host confirms the result. A verdict
  awaiting confirmation therefore falls under the cancellation rule.
- No earlier capability is required. This specification owns room creation,
  host control and closure. Player admission, game settings, card handling,
  draws, claim validation and result presentation have separate specifications.
  Closing a room is permanent. Pausing games and locking entry are outside the MVP.
