# Bingo2 MVP capability map

Approved on 2026-12-29. A host shares the draw screen with friends. Players
mark their own cards and ask the host to review bingo claims. The system
checks each claim against the recorded draws and the selected winning rule.

## Scope and delivery order

Each stable ID identifies an independently reviewable capability. The order
below is the delivery sequence. Dependencies describe the outcomes each
capability needs from earlier work.

| Order | Capability | Responsibility | Depends on |
| --- | --- | --- | --- |
| 01 | [room-management](specs/001-room-management/spec.md) | Create a room with an optional name, share its code and close it by host confirmation or expiry. | None |
| 02 | `room-participation` | Join by name and code, show presence and restore participant access. | `room-management` |
| 03 | `game-management` | Choose game rules, start play and manage successive games in a room. | `room-participation` |
| 04 | `card-management` | Deal one card per player per game, including late arrivals, and allow free marking. | `game-management` |
| 05 | `number-drawing` | Let the host draw numbers and see the number board and draw history. | `game-management` |
| 06 | `bingo-validation` | Queue claims, freeze affected cards, block draws and let the host initiate review and confirm the verdict. | `card-management`, `number-drawing` |
| 07 | `game-results` | Announce the winner and offer another game in the same room. | `bingo-validation` |

## Boundaries

Room management establishes host control. Participation uses an open room
to admit players. Game management owns the winning rule and game lifecycle.
Card and draw behavior can be reviewed independently before claim validation
combines them. Results present the confirmed outcome and reuse the existing
game-start flow. If the host confirms room closure during play, participants
are notified, unresolved claims are cancelled and the game ends without a winner.

Apply the [constitution](.specify/memory/constitution.md) to each capability.
Include authorization, recovery, persistence, testing and observability where
relevant. Use the [glossary](docs/domain/glossary.md) across specifications.

## Outside the MVP

Defer removing players, manually pausing or resuming games, locking admissions,
permanent accounts, rankings, permanent game history and direct Discord integration.
The automatic draw block during claim review remains part of the MVP.
