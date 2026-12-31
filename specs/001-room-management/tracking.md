# Room Management issue index

Follow the [Git workflow](../../docs/development/git-workflow.md).
[Bingo2 Development](https://github.com/users/Michael-Santos/projects/4) owns live status.

## Epic — [Manage bingo rooms](https://github.com/Michael-Santos/Bingo2/issues/5)

Close after verifying all three stories against the [specification](spec.md).

| Story | Acceptance evidence |
| --- | --- |
| [#6](https://github.com/Michael-Santos/Bingo2/issues/6) US1 — Create and share a room | SC-001 and SC-002. Verify optional naming, unique codes and safe retries. |
| [#7](https://github.com/Michael-Santos/Bingo2/issues/7) US2 — Close a room deliberately | SC-003, SC-004 and SC-006. Verify authority, cancellation, notification and winner ordering. |
| [#8](https://github.com/Michael-Santos/Bingo2/issues/8) US3 — Recover access until expiry | SC-005. Verify both inactivity deadlines and access after reconnect. |

## Shared technical tickets for US1, US2 and US3

| Title | Work Category | Acceptance evidence | Learning topic |
| --- | --- | --- | --- |
| [#9](https://github.com/Michael-Santos/Bingo2/issues/9) Define Room Management requirements | Discovery | Verify the [approved specification](spec.md) and [requirements checklist](checklists/requirements.md) against the [capability map](../../CAPABILITY-MAP.md). | Acceptance criteria and scope |
| [#10](https://github.com/Michael-Santos/Bingo2/issues/10) Design room creation, recovery and closure | Architecture | Review the [plan](plan.md), [data model](data-model.md) and [contracts](contracts/README.md). Resolve proposed limits and credential recovery rules. | Idempotency and transaction ordering |
| [#11](https://github.com/Michael-Santos/Bingo2/issues/11) Break down and analyze Room Management tasks | Documentation | After design approval, map every acceptance scenario to tasks and verify test dependencies with Spec Kit analysis. | Red, Green, Refactor |

The first two tickets were recorded retrospectively without original estimates.
The third was estimated at five points for planning alone. Estimate delivery
tickets independently before starting them.

## Delivery tickets

All tickets require the merged breakdown from #11. Shared tickets belong to
the epic and support all three stories. Each range links to its checklist.

| Issue | Tasks | Story | Direct prerequisites |
| --- | --- | --- | --- |
| [#14](https://github.com/Michael-Santos/Bingo2/issues/14) Bootstrap independent builds and room contract checks | [T001–T005](tasks.md#group-1) | Shared | #11 |
| [#15](https://github.com/Michael-Santos/Bingo2/issues/15) Establish room storage and transactional test fixtures | [T006–T012](tasks.md#group-2) | Shared | #14 |
| [#16](https://github.com/Michael-Santos/Bingo2/issues/16) Protect browser context and room access boundaries | [T013–T016](tasks.md#group-3) | Shared | #15 |
| [#17](https://github.com/Michael-Santos/Bingo2/issues/17) Allocate unique invitation codes and validate room names | [T017–T020](tasks.md#group-4) | US1 | #16 |
| [#18](https://github.com/Michael-Santos/Bingo2/issues/18) Reserve creation attempts and recover lost host credentials | [T021–T025](tasks.md#group-5) | US1 | #17 |
| [#19](https://github.com/Michael-Santos/Bingo2/issues/19) Expose room creation and authorized host snapshots | [T026–T029](tasks.md#group-6) | US1 | #18 |
| [#20](https://github.com/Michael-Santos/Bingo2/issues/20) Create and reopen a room from the Angular host screen | [T030–T034](tasks.md#group-7) | US1 | #19 |
| [#21](https://github.com/Michael-Santos/Bingo2/issues/21) Serialize room closure and winner confirmation | [T035–T039](tasks.md#group-8) | US2 | #19 |
| [#22](https://github.com/Michael-Santos/Bingo2/issues/22) Deliver authorized closure commands and terminal notifications | [T040–T043](tasks.md#group-9) | US2 | #21 |
| [#23](https://github.com/Michael-Santos/Bingo2/issues/23) Confirm room closure and reconcile the final result across tabs | [T044–T047](tasks.md#group-10) | US2 | #20, #22 |
| [#24](https://github.com/Michael-Santos/Bingo2/issues/24) Enforce room and participant deadlines across restarts | [T048–T052](tasks.md#group-11) | US3 | #22 |
| [#25](https://github.com/Michael-Santos/Bingo2/issues/25) Restore host tabs after connection loss and missed events | [T053–T057](tasks.md#group-12) | US3 | #23, #24 |
| [#26](https://github.com/Michael-Santos/Bingo2/issues/26) Verify room delivery, load and recovery evidence | [T058–T061](tasks.md#group-13) | Shared | #25 |
| [#27](https://github.com/Michael-Santos/Bingo2/issues/27) Verify room closure with live player, game and claim modules | [T062–T065](tasks.md#group-14) | Shared | #26 and live capabilities |

The first usable host demonstration ends at #20. Keep #27 open until
the required capabilities exist. Its verification depends on live play
and must not prevent those capabilities from starting.
