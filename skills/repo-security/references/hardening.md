# GitHub Hardening Checklist

Adapt every recommendation to the repository's actual ownership (solo maintainer vs multi-person team), GitHub plan, release process, and usability requirements. Do not prescribe arbitrary owner counts, fixed environment names, or team-only review gates that block a sole maintainer from shipping.

## Organization Governance & Policies

- **2FA & owners:** Check `filter=2fa_disabled` and notify members before enforcing org-wide 2FA. Prefer passkeys, hardware keys, or authenticator apps over SMS. Keep the owner list as small as practical for the org's continuity needs (avoid unnecessary owners, while avoiding single-point lockout in team orgs).
- **Base permissions & member privileges:** Set `default_repository_permission` to `none` or `read` (never `write` or `admin`); grant write access per repository or team as needed. Restrict public repo creation, visibility changes, repo deletion/transfer, private-repo forking, and outside-collaborator invitations to owners where appropriate.
- **Third-party access & PATs:** Enable OAuth application access restrictions (owner approval). Disallow classic PATs where workflows permit, and set owner approval plus maximum expiration for fine-grained PATs. Audit installed GitHub Apps with `contents: write` or `workflows: write`.
- **Org Actions & secrets:** Default to `default_workflow_permissions: read`, `can_approve_pull_request_reviews: false`, `sha_pinning_required: true`, and allowlisted/verified action creators where supported. Remember `sha_pinning_required` covers actions, so still audit reusable workflow pins in YAML. Avoid org secrets with `visibility: "all"`; narrow to `visibility: "selected"` or move secrets into repo-scoped protected Environments.
- **Org rulesets & Security Configurations:** Where the plan supports them, apply `active` org-level rulesets covering `~DEFAULT_BRANCH` and `~ALL` branches (avoid `bypass_mode: "exempt"`) and apply an Organization Security Configuration (secret scanning + push protection, Dependabot alerts/security updates, private vulnerability reporting).

## Repository Actions & Secrets

- Set default `GITHUB_TOKEN` permissions to read-only and disable *Allow GitHub Actions to create and approve pull requests* (or inherit from org policy).
- Enable full-length commit SHA pinning for Actions where available on the plan.
- Prefer storing sensitive secrets in protected GitHub Environments instead of broad repository-level secrets. Remove unused secrets and disabled `*_yml` workflow files.
- Declare top-level `permissions: {}` or `permissions: { contents: read }` in every workflow; grant `id-token: write` or `contents: write` only on the job that requires it.
- Pass untrusted `${{ ... }}` values through step `env:` and quote `"$VAR"` in shell commands. Split privileged PR actions into an unprivileged `pull_request` job plus a `workflow_run` consumer that never checks out or executes untrusted fork code.
- Pin external actions and reusable workflows to 40-char SHAs with `# vX.Y.Z` comments, configure Dependabot `github-actions` updates with a release cooldown where supported, set `persist-credentials: false` on `actions/checkout`, and avoid sharing mutable caches between low-privilege jobs and release/publish jobs.

## Branch Rulesets & Access Control

- **Public repo constraint:** GitHub Push Rulesets (such as `file_path_restriction`) apply only to private/internal repositories, not public ones.
- On public repositories, consider pairing the default-branch ruleset with a branch ruleset targeting `~ALL` branches:
  - **Restrict creations (`creation`):** Block arbitrary upstream branch creation (with scoped bypass only for maintainers or required automation); submit PRs from forks when workflow permits.
  - **Require signed commits (`required_signatures`):** A stolen PAT or OAuth token cannot forge a maintainer's GPG or SSH commit signature.
- On the default-branch ruleset (`~DEFAULT_BRANCH`): enforce linear history and required status checks. Require approving PR reviews, `dismiss_stale_reviews_on_push`, and `require_last_push_approval` when multiple reviewers exist; for a solo-maintainer repo, document that mandatory second-person approvals would block normal merges and rely on signed commits, branch restrictions, and protected release environments instead.
- Minimize direct `push` accounts (`write`/`maintain`/`admin`); assign `triage` to regular contributors and prune inactive collaborators.

## Trusted Publishing (OIDC: npm / PyPI)

- Trigger publishing on a **protected ref** rather than `pull_request: types: [closed]`:
  - `push: branches: [main]` guarded so it publishes only when the version has not yet been tagged/published, or
  - `push: tags: ['v*']` paired with a tag ruleset restricting `v*` creation.
  - Note: `pull_request: types: [closed]` fires for both merged and closed unmerged PRs unless guarded and does not provide a clean protected-branch deployment match for branch-restricted Environments.
- Bind the publish job to a dedicated GitHub Environment (use the repository's actual release environment name, not necessarily `production`):
  - Restrict **deployment branches and tags** strictly to the release branch or release tag pattern.
  - Add **required reviewers** when team ownership supports it (for solo maintainers, explain the tradeoff between manual click approval via self-review/protection rules and unattended releases).
- On npmjs.com / PyPI Trusted Publisher settings:
  - Match the exact `owner/repo`, workflow filename, and **Environment name**.
  - Disable long-lived publish tokens once OIDC publishing is verified.
  - Use staged publishing / 2FA confirmation where the registry supports it and the release process allows it.
