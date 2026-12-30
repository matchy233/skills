---
name: matchy-patch
description: "Maintain a personal build of an upstream project on the fork's matchy branch. Use when the user wants an upstream patch integrated, shipped, or installed for their own use, including requests to stack another patch on an existing build. Skip for review-only work and isolated upstream PRs."
metadata:
  author: Matchy
  version: "2026.12.30"
  source: Hand-written at https://github.com/matchy233/skills
---

# Personal upstream patches

The fork's `matchy` branch is the source of the installed build. Keep each upstream PR independently reviewable.

## Find the installed baseline

- Identify upstream, the user's fork, the installed executable, the launcher's target, and the update mechanism. Remote names and local branch names can be misleading.
- Fetch both repositories. Check for local and remote `matchy`, active patch branches, upstream PR heads, and release tags. Match the installed version or manifest to a commit. Record what must keep working and how to restore the current installation.

## Integrate without losing earlier fixes

- Use a separate worktree when a checkout is in use. Reuse the fork's `matchy` branch if it exists. On first use, start from the verified base that already contains the desired patches, or from the appropriate upstream revision for a new fork.
- Keep unrelated fixes off each PR branch. Apply the missing commits to `matchy` in dependency order with linear history. Check ancestry and patch equivalence first, since a cherry-pick or squash changes the hash. Use `git cherry-pick -x` when porting published commits.
- Compare the result with upstream and with the previous installed revision. Test the old features alongside the new fix. Keep the fork's default branch and open PR heads intact.
- When upstream incorporates a fix, check that it covers the local behavior before dropping the duplicate on the next update. Avoid rewriting a shared branch without approval.

## Build, publish, and install

- Build from a clean `matchy` checkout with the project's pinned tools. Check that the packaged program reports the intended revision. Rebuild stale version metadata if a worktree switch left the old version embedded.
- Follow the existing distribution path. When authorized, push `matchy` to the user's fork, verify the remote SHA, and publish the tested artifact if the installer uses releases. Keep private settings and build paths out of packages.
- Verify the downloaded archive and checksum before updating any package recipe, dotfiles pin, or launcher. Keep older installations compatible with version-specific settings. Confirm changes to visible defaults.
- Install through the user's normal entry point. Preserve running sessions and a rollback copy. If a restart is needed, distinguish the version on disk from the running process.
- Launch the installed build, verify its actual path and version, and reproduce the original scenario. Check that the next managed update retains the patch. Report the integration commit, published artifact, installed state, and any remaining action.

Use the user's existing authorization for each step. A request to draft an upstream PR alone does not authorize a public release or a local replacement.
