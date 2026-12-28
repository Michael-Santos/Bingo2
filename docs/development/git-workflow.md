# Git workflow and delivery

[Documentation](../README.md) · [Constitution](../../.specify/memory/constitution.md)

Apply principles VII and VIII with the [Spec Kit walkthrough](../learning/architecture.md).
Use the [decision log](../architecture/decisions/README.md) for architectural changes.

## Branches and pull requests

Use GitHub Flow with a branch per technical ticket and a pull request into main.
Use English Conventional Commits referencing the issue. Run applicable tests,
formatting and static checks locally and in GitHub Actions. Resolve review discussions
before merging. Codex MUST obtain explicit maintainer authorization before merging.
Squash merging is experimental.

## Definition of Ready (DoR)

A ticket MUST meet the following conditions before development begins.

- The objective, scope and acceptance criteria describe a testable outcome.
- Dependencies are identified and blockers to starting work are resolved.
- Technical decisions needed to begin are settled. The ticket links to the
  applicable Spec Kit artifacts and contracts available for this stage.

Apply these checks to the ticket's purpose. A planning ticket can be ready
when it identifies the question to resolve and the expected decision record.
The implementation ticket that depends on that decision must wait for it.

## Definition of Done (DoD)

Move a ticket to Done only after the applicable checks below pass.

- The deliverable is complete and its acceptance criteria have been verified.
- Relevant tests and required CI checks pass. Documentation-only work requires
  checks appropriate to the changed documents.
- Affected documentation, Spec Kit checklists and learning material are current.
- For repository changes, review is complete, discussions are resolved and
  the linked pull request has merged into `main` with maintainer authorization.
- The GitHub issue reflects the outcome and is closed. Verify story acceptance
  criteria and epic completion at their own level using the linked work.

## Product releases

- Release at functional milestones using one Semantic Versioning (SemVer)
  version for the monorepo. The shared product version identifies the frontend
  and backend artifacts from the same revision. Each remains independently
  deployable. Constitution revisions follow their own version history.
- Follow GitHub Flow with short-lived branches. Release from a tested commit
  on `main` without maintaining release branches during the MVP.
- The maintainer manually starts the release workflow in GitHub Actions.
  The workflow MUST create the Git tag, generate the changelog, build versioned
  artifacts and publish the GitHub Release. Link each release to its source
  commit and the pull requests and tickets it includes.
- When a milestone requires acceptance testing, publish a release candidate
  such as `1.0.0-rc.1`. If a fix changes the candidate, issue a new candidate
  for validation. Publish the stable release from the accepted revision.
- Production deployment requires separate manual approval. Use feature flags
  only when a feature needs rollout control independent of deployment.
