# Bingo2 domain glossary

## Room membership

| Term | Meaning |
| --- | --- |
| **Room** | A place where a host and players can play successive games using the same room code. |
| **Session** | A participant's authenticated access to a room, which can span multiple games and browser tabs. |
| **Participant** | Anyone who belongs to a room, including the host and all players. This is a collective term, not a separate role. |
| **Host** | The participant who manages the room, draws numbers and initiates bingo reviews. The host has no card and cannot win. |
| **Player** | A participant who joins with a name and room code to compete. Each player receives one card per game, marks it manually and can claim bingo. |

### Counting participants

A room with one host and five players has **six participants**. Use *players*
for the number of people competing and *participants* for total room membership.
Opening a second tab with the same session does not add another participant.
Count online presence separately from membership.

## Gameplay

| Term | Meaning |
| --- | --- |
| **Game** | One competition within a room. Use `Game` consistently and avoid `Match` or `Round` as synonyms. |
| **Card** | The grid assigned to one player for one game. |
| **Cell** | One position on a card. |
| **Draw** | The action that selects the next number in a game. |
| **DrawnNumber** | The number selected by a draw. |
| **NumberBoard** | The host's display of game numbers showing which ones have been drawn. |
| **Mark** | A player's manual selection of a cell. A mark alone does not prove the number was drawn. |
| **BingoClaim** | A player's request to check their card for a win. The host initiates the review and the backend validates the claim. |
| **WinningCondition** | The rule a card must satisfy for a claim to be valid. |
| **Winner** | The player with the first valid claim in server-assigned order. |
