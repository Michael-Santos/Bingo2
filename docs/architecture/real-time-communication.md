# Real-time communication

[Documentation](../README.md) · [Constitution](../../.specify/memory/constitution.md)

Apply principles III, IV and VII to REST and WebSocket interactions. See
[ADR-0006](decisions/0006-rest-websocket.md) for the transport split and
[ADR-0003](decisions/0003-heartbeat-recovery.md) for missed notifications.

## Stream positions and recovery

Business commands and queries MUST use REST. WebSocket business events MUST use a versioned
JSON envelope, past-tense SCREAMING_SNAKE_CASE names, event IDs and independent
sequences for the room, host and each player. Draw events MUST reach the host only.

Persist each stream sequence increment in the same transaction as the business
change. A missed final event must be detectable even if no later event occurs.

- Send a versioned WebSocket `HEARTBEAT` control message every 5 seconds by
  default. Report the latest committed positions for `ROOM` and either `HOST`
  or the recipient's own `PLAYER` stream. Heartbeats MUST NOT advance business
  sequences or extend session lifetime.
- Clients MUST reconnect automatically after 15 seconds without a heartbeat
  by default. Both timing values MUST be configurable.
- After reconnecting, detecting a gap or seeing a heartbeat ahead of local
  state, restore an authorized REST snapshot. Allow only one recovery request
  at a time per room per tab. Buffer events while restoring, discard duplicates
  and apply only newer events in order. Recheck unresolved gaps after recovery.
  Preserve manual marks without revealing draw history to players.

## Audience and delivery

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

## Contract-first REST APIs

- During technical planning, define each new or changed REST operation in a
  version-controlled OpenAPI contract before implementing it. Specify the method,
  path, access requirements, parameters, request body where applicable, response
  statuses, media types and schemas, including RFC 9457 errors. Swagger UI MUST
  display the same contract used by the backend and frontend.
- If requirements change during implementation, revise the contract first.
  Identify affected consumers and explain any incompatible changes in the pull
  request. Keep the contract, affected code and tests in sync in the same change.
- Integration tests MUST check requests and actual Ktor responses against the
  OpenAPI contract for successful operations and documented failure cases.

## Contract-first WebSocket events

- During technical planning, define each WebSocket event or control message in a
  version-controlled AsyncAPI contract before implementing it. Specify the
  channel, sender, authorized audience, relevant streams, versioned envelope, payload
  schema and required fields. Include an example for each message type.
- Use Markdown to explain business triggers, delivery rules, ordering, duplicate
  handling and recovery after disconnects or sequence gaps. Link to the AsyncAPI
  contract for message definitions. Use Mermaid sequence diagrams to show how
  REST commands, WebSocket notifications and recovery snapshots interact.
- When a flow changes, update the affected contract, documentation and diagrams
  in the same pull request so readers can trace each event to its business rule.
