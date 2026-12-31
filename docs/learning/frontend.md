# Angular and browser interactions

[Learning plan](README.md) · [Angular by feature](../architecture/decisions/0011-angular-by-feature.md) · [Real-time communication](../architecture/real-time-communication.md)

## Counting Unicode code points

For [room creation](https://github.com/Michael-Santos/Bingo2/issues/10),
compare 🐶 and 🇧🇷. Each usually appears as one grapheme cluster. The dog
uses one code point and two UTF-16 code units. The flag uses two code
points and four UTF-16 code units.

Predict the result of pasting 50 dogs into the form. Native maxlength and
String.length count UTF-16 code units, so using 50 there would stop at
25 dogs. Compare code point iteration in TypeScript with codePointCount
on Kotlin/JVM after the same whitespace trimming step. Verify that the
counter, service and stored value agree at the boundary. Discuss when
counting grapheme clusters would better match what a player sees.

## Organize the player card feature

1. Follow a player marking an undrawn number from the Angular template to the
   REST command. Locate the component, styles, state and tests in the feature.
2. Compare a Signal for the current card with an Observable of incoming
   updates. Identify which values can be derived from the current state.
3. Open another tab. Explain how the server snapshot resolves missed updates
   and how the UI represents a frozen card while a claim awaits review.
4. Review the duplicate-claim test below. Identify which rule must still hold
   if a user submits the same command from another tab.

## Frontend testing · Angular

**Project decision.** Use Vitest, Angular TestBed and Angular Testing Library
from the first frontend feature. Organize scenarios with Given/When/Then.
Use TestBed directly for dependency injection and HTTP tests. Use Angular
Testing Library for interactions through visible controls and accessible names.

### Exercise: prevent duplicate bingo claims

1. **Concept.** Separate the API client's HTTP contract from the player's
   experience while waiting for the host to check a claim.
2. **Motivation.** A second click must not submit another pending claim.
   Changing a CSS class should leave this behavior and its test intact.
3. **Implementation.**
   - With TestBed and HttpTestingController, verify the request method and
     game identifier, simulate acceptance and check for unexpected requests.
   - With Angular Testing Library, render the card, find the Bingo button
     by role and accessible name, and interact with it as a player would.
4. **Tests.** Given an active game, when the player submits a claim, then
   show a pending message and disable the button. Verify a second click
   submits no additional claim. After the host confirms an invalid result,
   verify the player can correct the marks and try again.
5. **Review.** Rename a styling class and rerun the tests. Explain which
   failures would indicate an API contract change, a broken interaction
   or an inaccessible control.

## End-to-end testing · Playwright and TypeScript

**Project decision.** Use Playwright with TypeScript, fixtures, the Page
Object Model and Given/When/Then scenarios. Keep the suite under `e2e/`.

- [ ] Use fixtures to create isolated test data and clean up after failures.
- [ ] Model host and player interactions with page objects. Keep the expected
  business outcomes visible in the test.
- [ ] Diagnose intermittent failures with traces and repeat runs in parallel.

### Exercise: show a new player on the host's screen

1. **Concept.** Compare completing an automated browser task with verifying
   its observable effect in a second session.
2. **Motivation.** A successful join response alone cannot tell us whether
   the host received the live update.
3. **Implementation.** Give the host and player separate browser contexts.
   Use a fresh room per test and read its generated code from the host page.
4. **Tests.**
   - **Given** the host has opened an empty room and is viewing its roster.
   - **When** the player enters a name and joins with the displayed code.
   - **Then** verify the player entered the room and the host sees the name
     exactly once without refreshing. Use retrying assertions instead of fixed delays.
5. **Review.** Run two copies concurrently with the same player name in
   different rooms. Check for data leakage and inspect a trace to distinguish
   a failed join from a missing live update.
