---
name: visual-evidence
description: Capture sanitized before/after screenshots of UI changes and attach them to PRs via pr-assets/<branch> (default) or gh --attach when supported and authorized.
---

# Visual Evidence

Every PR that changes user-visible UI ships before/after evidence per affected state. Never commit screenshots into the feature branch itself.

## Capture

1. List affected surfaces: routes, dialogs, components, breakpoints, themes, and locales.
2. Check out the merge base in a detached temporary worktree so the working branch stays untouched:

   ```bash
   base=$(git merge-base origin/main HEAD)
   git worktree add --detach /tmp/pr-base "$base"
   ```

3. Capture identical states (viewport, theme, locale, fixture data, readiness condition) from both revisions using demo or sanitized data only. Save into an ignored directory (e.g., `.pr-shots/base/<id>.png` and `.pr-shots/head/<id>.png`).
4. Inspect every image. Reject blank, loading, error, or wrong-page captures. If a state cannot be captured, record why instead of dropping it silently.
5. Mark newly added states `Absent` and deleted states `Removed`.
6. Clean up the temporary worktree after capturing (`git worktree remove /tmp/pr-base`).

## Hosting Default: `pr-assets/<branch>`

Default to hosting PR screenshots on the fork's `pr-assets/<branch>` branch and embedding commit-pinned raw URLs in the body:

- Works for external forks without upstream push access, older `gh` versions, PR review comments, discussions, and URL reuse across comments.
- Show the sanitized images and proposed PR body for approval before pushing the asset branch.
- For private repositories, preserve repository access restrictions; never upload private screenshots to a public repo or public host.

## Optional: `gh --attach`

Recent `gh` versions support `--attach` on six commands only: `gh pr create/edit/comment` and `gh issue create/edit/comment`. Use it only when all of the following hold:

- You have push access (`write`, `maintain`, or `admin`) to the target repository.
- The local `gh` binary supports `--attach` (`gh pr create --help`).
- Every attachment is an image or video (no logs, PDFs, or archives), with no duplicate path in the same command, and no alt text on videos.

```markdown
## Visual changes

| Before | After |
| --- | --- |
| ![Settings / Connection before](.pr-shots/base/settings-connection.png) | ![Settings / Connection after](.pr-shots/head/settings-connection.png) |
| Settings / Connection, 1440x900, dark | Settings / Connection, 1440x900, dark |
```

```bash
gh pr create \
  --title "fix(settings): keep connection form visible on narrow widths" \
  --body-file /tmp/pr-body.md \
  --attach '.pr-shots/base/settings-connection.png#Settings / Connection before' \
  --attach '.pr-shots/head/settings-connection.png#Settings / Connection after'
```

- Paths in `--attach` must match the body paths exactly; unmatched files are appended to the end of the body.
- **Partial-failure trap:** if some uploads fail, `gh pr create` / `edit` can still create or update the PR and return a nonzero exit code. Before retrying, check whether the PR already exists and read its live body (`gh pr view`) so you do not create duplicates or overwrite uploaded links.
- Do not probe uploaded `user-attachments` URLs with anonymous `GET`/`HEAD` requests (they can return 404 while still rendering inside GitHub). Verify rendering inside the PR page instead.
- If neither `pr-assets/<branch>` nor `gh --attach` fits the repository's privacy or permission constraints, stop and ask before publishing.

<!--
Source references:
- https://github.com/antfu/skills/blob/main/skills/antfu-create-pr/references/visual-evidence.md (MIT)
- https://docs.github.com/en/github-cli/github-cli/attaching-files-with-github-cli
- https://cli.github.com/manual/gh_pr_create
-->
