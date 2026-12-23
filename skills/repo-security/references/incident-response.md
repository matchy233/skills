# GitHub Incident Response

Use when investigating suspected secret exfiltration, unauthorized workflow edits, or a compromised push token/account. Stay within the explicitly authorized scope (single repo vs organization), remain read-only until confirmed, and never decode or echo exposed secret values.

## 1. Assess Blast Radius Within Scope

Do not rely on hardcoded "suspicious" workflow filenames. Instead, within the authorized repository (or all repositories in the authorized org, including archived repos), inspect:

- Recent workflow file additions, edits, or renames (`git log --stat -- .github/workflows/` and diffs against the default branch).
- Recent `workflow_runs` filtered by the suspected actor (`repos/<owner>/<repo>/actions/runs?actor=<login>&per_page=30`) and runs on throwaway/deleted branches.
- Unexpected `workflow_runs` triggered by `push`, `workflow_dispatch`, or `pull_request_target` outside normal release/CI history.
- Record any `403`, `429`, or incomplete pagination explicitly as `Not verified`; never suppress stderr into empty output.

```python
import subprocess, sys

# Usage: python3 sweep_actor.py <owner/repo> <actor_login>
# For an authorized org sweep, pass each repo returned by orgs/<org>/repos?type=all
# Remove --paginate if you only want the most recent page on high-volume repos.
repo, actor = sys.argv[1], sys.argv[2]
for label, path, jq in [
    ("workflows", f"repos/{repo}/actions/workflows", ".workflows[] | {id, path, state, updated_at}"),
    ("actor_runs", f"repos/{repo}/actions/runs?actor={actor}&per_page=30", ".workflow_runs[] | {id, path, head_branch, event, conclusion, created_at}"),
]:
    proc = subprocess.run(["gh", "api", path, "--paginate", "--jq", jq], capture_output=True, text=True)
    if proc.returncode != 0:
        print(f"{repo} {label} ERROR: {proc.stderr.strip()}")
    else:
        print(f"=== {repo} {label} ===")
        print(proc.stdout.strip() or "(empty)")
```

## 2. Revoke & Rotate First

Deleting a branch or workflow run does **not** undo secret exposure. Once the user confirms containment actions:

- Revoke and rotate every secret exposed in or reachable by any affected run (including org secrets with `visibility: "all"` or selecting affected repos).
- Check `actions/variables` metadata for values that may have been altered or abused (without dumping raw values into public reports).
- Remove any compromised user from the organization (not only individual teams) and from outside-collaborator lists, and revoke their approved fine-grained PATs / SSH keys / sessions as applicable.

## 3. Check Downstream Impact

- GitHub account security logs and org audit logs (`git.push`, `repo.create_branch`, `workflows.*`, `action_secret.*`, `org.update_member`).
- Published package versions and registry audit logs (npm, PyPI, container registries) for all packages linked to affected repos.
- Cloud / OIDC provider role-assumption logs matching the affected repo, workflow filename, or branch/ref.

## 4. Purge Public Exposure (After Confirmation Only)

- Delete malicious workflow runs only after the user confirms (`gh api -X DELETE "repos/<owner>/<repo>/actions/runs/<id>"`) and after preserving needed metadata (run ID, timestamp, actor, commit SHA, secret names affected).
- If sensitive commits or blobs remain reachable via dangling commits on GitHub, note that repository admins may need to contact GitHub Support for garbage collection.
