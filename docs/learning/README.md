# Bingo2 learning plan

## API error handling · Ktor and Angular

- [ ] Study [RFC 9457: Problem Details for HTTP APIs](https://www.rfc-editor.org/rfc/rfc9457.html)
  when implementing room entry.

**Project decision.** Use Problem Details (`application/problem+json`) for REST
error bodies. Keep the HTTP status meaningful. Use `type` as the primary problem
identifier. Add a stable `code` extension only when a business rule needs a
short identifier. Never branch on the wording of `title` or `detail`.

### Exercise: joining a room with a duplicate name

1. **Concept.** Read sections 3 and 5. Identify the standard members, extension
   members and information that should stay out of public error responses.
2. **Motivation.** Start with HTTP 409 and a text message. Change the wording
   and consider how Angular can still identify which field needs attention.
3. **Implementation.** Map the conflict in Ktor StatusPages to the response
   below. In Angular, highlight the name field and preserve the room code.
4. **Tests.** Check the HTTP status and media type. Repeat with a translated
   detail and without the optional code. For an unknown type, show a generic
   conflict message without guessing which field caused the error.
5. **Review.** Compare status plus text, Problem Details using only the type
   for identification, and Problem Details with a code. Discuss whether the
   short code adds value and how to keep it consistent with the type.

Illustrative response using a placeholder domain:

```http
HTTP/1.1 409 Conflict
Content-Type: application/problem+json

{
  "type": "https://example.com/problems/player-name-taken",
  "title": "Player name already in use",
  "status": 409,
  "detail": "Choose a different name to join this room.",
  "code": "PLAYER_NAME_TAKEN"
}
```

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
