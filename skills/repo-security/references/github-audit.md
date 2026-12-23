# GitHub Audit Checks

Run only the sections matching the explicitly authorized scope (`owner/repo` or `<org>`). Never expand a single-repo audit into an org-wide sweep without asking first.

## 1. Local Workflow & Supply-Chain Inspection

Inspect every file under `.github/workflows/` (including disabled files such as `*_yml`), repo-root `action.yml`, `.github/dependabot.yml` / Renovate config, and package manager configs (`pnpm-workspace.yaml`, `package.json`, `pyproject.toml`):

- **Triggers and checkout:** Flag `pull_request_target` or `workflow_run` checking out and executing untrusted PR code (`head.sha` / `head.ref`). For `pull_request`, inspect effective repository/org settings for fork runs rather than assuming read-only tokens and no secrets (private repos and customized defaults behave differently).
- **Closed PR ref semantics:** For `pull_request: types: [closed]`, check whether the job guards `github.event.pull_request.merged == true` and verify what ref it uses; do not assume merged and closed unmerged PRs share the same `GITHUB_REF`.
- **Injection sinks:** Check `run:` blocks and `actions/github-script` `script:` blocks for `${{ github.event.* }}` or `${{ github.head_ref }}`, and unsafe writes to `$GITHUB_ENV` / `$GITHUB_OUTPUT` without random-delimiter heredocs. Flag `set -x` / `bash -x` in steps with secrets.
- **Permissions:** Flag missing top-level `permissions:`, `write-all`, or workflow-wide `id-token: write` / `contents: write` not scoped to the single job that needs them. Reusable workflow callers must grant what the callee declares.
- **Action pins and repojacking:** Verify external `uses:` references are pinned to a 40-char commit SHA with a trailing version comment (`uses: owner/repo@<sha> # vX.Y.Z`). Run `zizmor`, `actionlint`, or `pinact run --check --verify` when installed. Check action owner namespaces for `404` or `3xx` redirects.
- **Checkout and cache scope:** Check `persist-credentials: false` on `actions/checkout`. Inspect actual cache key design, branch/ref scoping, and restore paths before flagging cache poisoning; focus on release/publish jobs restoring caches writable by lower-privilege workflows.
- **Package-manager hardening:** Check frozen installs (`pnpm install --frozen-lockfile`, `npm ci`, `uv sync --frozen`), dependency update cooldowns, and install-script restrictions (for example `pnpm` `allowBuilds` without `dangerouslyAllowAllBuilds`, or `--ignore-scripts` where appropriate).

## 2. Error-Preserving API Helper Rules

Do **not** swallow `gh api` stderr with `2>/dev/null` into empty strings. For every API check, record the outcome explicitly as one of:

- `verified`: succeeded and pagination completed (`--paginate` where supported).
- `absent`: `404` on an endpoint where missing means unconfigured (note: `404` on classic branch protection does not mean unprotected if a ruleset applies), or empty list after full pagination.
- `not-verified (permission)`: HTTP `403` indicating missing scope, role, or org policy block (do not assume every `403` means missing `admin` scope; inspect the response message).
- `not-verified (rate-limit)`: HTTP `403` / `429` rate limit response.
- `not-verified (incomplete)`: pagination truncated, request timed out, or endpoint returned partial data.

## 3. Repository Live State (`gh api`)

```bash
REPO="$(gh repo view --json nameWithOwner --jq .nameWithOwner)"

# Secrets metadata (never contains values)
gh api "repos/$REPO/actions/secrets" --paginate --jq '{total_count, secrets: [.secrets[] | {name, created_at, updated_at}]}'

# Variables: select metadata ONLY (raw endpoint returns plaintext values)
gh api "repos/$REPO/actions/variables" --paginate --jq '{total_count, variables: [.variables[] | {name, created_at, updated_at}]}'

# Environments (deployment_branch_policy and reviewers)
gh api "repos/$REPO/environments" --paginate

# Default GITHUB_TOKEN permissions (if blocked, inspect the Permissions block in a recent run log)
gh api "repos/$REPO/actions/permissions"
gh api "repos/$REPO/actions/permissions/workflow"

# Fork pull_request approval and private-repo token/secret policy
gh api "repos/$REPO/actions/permissions/fork-pr-contributor-approval"
gh api "repos/$REPO/actions/permissions/fork-pr-workflows-private-repos"

# Rulesets (read each ruleset ID; multiple rulesets combine) and classic branch protection
gh api "repos/$REPO/rulesets" --paginate
# gh api "repos/$REPO/rulesets/<id>"
DEFAULT_BRANCH="$(gh repo view --json defaultBranchRef --jq .defaultBranchRef.name)"
gh api "repos/$REPO/branches/$DEFAULT_BRANCH/protection"

# Collaborators with push access
gh api "repos/$REPO/collaborators" --paginate --jq '.[] | select(.permissions.push) | {login, role_name}'

# Workflows and recent runs
gh api "repos/$REPO/actions/workflows" --paginate --jq '.workflows[] | {id, name, path, state}'
gh api "repos/$REPO/actions/runs?per_page=30" --jq '.workflow_runs[] | {id, path, head_branch, event, conclusion, actor: .actor.login, created_at}'
```

Review recent workflow diffs, newly added or renamed workflow files, unexpected actors, and unexpected branch/event combinations directly rather than relying on a fixed list of "suspicious" workflow filenames.

## 4. Organization Live State & Fleet Sweep (Authorized Org Scope Only)

Run this section only when the user explicitly authorized auditing `<org>`:

```bash
ORG="<org>"

gh api "orgs/$ORG" --jq '{two_factor_requirement_enabled, default_repository_permission, members_can_create_repositories, members_can_create_public_repositories, members_can_fork_private_repositories}'

gh api "orgs/$ORG/members?role=admin" --paginate --jq '.[].login'
gh api "orgs/$ORG/members?filter=2fa_disabled" --paginate --jq '.[].login'
gh api "orgs/$ORG/outside_collaborators" --paginate --jq '.[].login'
gh api "orgs/$ORG/installations" --paginate --jq '.installations[] | {id, app_slug, repository_selection, permissions}'

gh api "orgs/$ORG/actions/permissions"
gh api "orgs/$ORG/actions/permissions/workflow"
gh api "orgs/$ORG/actions/permissions/fork-pr-workflows-private-repos"
gh api "orgs/$ORG/actions/secrets" --paginate --jq '{total_count, secrets: [.secrets[] | {name, visibility, updated_at}]}'
gh api "orgs/$ORG/actions/variables" --paginate --jq '{total_count, variables: [.variables[] | {name, visibility, updated_at}]}'
gh api "orgs/$ORG/rulesets" --paginate
# Read each org ruleset ID: flag enforcement != "active" and broad bypass_actors
```

For an org fleet sweep across repositories (including archived repos when checking stale secrets or outside collaborators), iterate via Python using `subprocess.run(..., capture_output=True, text=True)` so each repo records either the parsed metadata or the exact HTTP/stderr failure reason:

```python
import json, subprocess, sys

org = sys.argv[1]
repos = subprocess.run(
    ["gh", "api", f"orgs/{org}/repos?type=all&per_page=100", "--paginate", "--slurp"],
    capture_output=True, text=True, check=True,
)

def extract_pages(payload, key):
    pages = json.loads(payload) if payload.strip() else []
    items = []
    for page in pages:
        items.extend(page if key is None else page.get(key, []))
    return items

for page in json.loads(repos.stdout):
    for repo in page:
        full = repo["full_name"]
        row = {"repo": full, "archived": repo["archived"]}
        checks = [
            ("secrets", f"repos/{full}/actions/secrets", "secrets", lambda s: s["name"]),
            ("rulesets", f"repos/{full}/rulesets", None, lambda r: f"{r['name']}:{r['enforcement']}"),
            ("workflows", f"repos/{full}/actions/workflows", "workflows", lambda w: f"{w['path']}:{w['state']}"),
        ]
        for label, path, key, fmt in checks:
            proc = subprocess.run(
                ["gh", "api", path, "--paginate", "--slurp"],
                capture_output=True, text=True,
            )
            if proc.returncode != 0:
                lines = proc.stderr.strip().splitlines()
                row[label] = f"ERROR: {lines[-1] if lines else 'nonzero exit'}"
            else:
                row[label] = [fmt(item) for item in extract_pages(proc.stdout, key)]
        print(json.dumps(row))
```

Inspect any `ERROR:` entry directly instead of treating it as absent.
