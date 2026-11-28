---
name: chezmoi
description: Manages dotfiles with chezmoi source state, templates, scripts, externals, secrets and multi-machine configuration. Use when the user explicitly mentions chezmoi, or when dotfile work detects an existing chezmoi source state, .chezmoi files, source-name attributes, templates, scripts, externals, secrets, or multi-machine configuration.
metadata:
  author: Matchy
  version: "pending owner review"
  source: Generated from https://github.com/twpayne/chezmoi, scripts located at https://github.com/matchy233/skills
---

> The skill is based on chezmoi v2.74.2-14, generated at pending owner review.

# Chezmoi

## Working Rules

- Inspect before modifying. Run `chezmoi --version`, `chezmoi source-path`, and
  `chezmoi doctor`; inspect existing special files, data, templates, scripts,
  and externals relevant to the task.
- When dotfile work reveals chezmoi source state, treat it as a chezmoi task
  rather than editing the target as an ordinary standalone file.
- Prefer editing source state over directly editing target files in the real
  home directory.
- Explain why the selected chezmoi feature fits the task and what state it
  reads or changes.
- Validate before applying. Use `chezmoi execute-template`, `chezmoi cat`,
  `chezmoi diff`, or `chezmoi verify` as appropriate; do not expose secrets
  while validating.
- Ask for explicit confirmation before `chezmoi apply`, `chezmoi update`,
  `chezmoi push` (publishes to the remote), `chezmoi purge`, deleting managed
  files, directly changing the real home directory, or running scripts that
  install software or change system state.
- Never store or expose plaintext passwords, tokens, or private keys in source
  state, output, diffs, or operation logs. Prefer supported password-manager
  functions or chezmoi encryption, and stop when secret handling cannot be
  validated safely.

## Start Here

| Reference | Use it for |
| --- | --- |
| [Core concepts](references/core-concepts.md) | Distinguishing source, destination, target, and working-tree state before deciding where to inspect or edit. |
| [Core commands](references/core-commands.md) | Selecting read-only, editing, synchronization, template, and diagnostic commands and flags. |
| [Setup and daily workflows](references/setup-and-daily-workflows.md) | Initializing or migrating source state, adding and editing files, versioning changes, and testing setup across machines. |

## Core References

| Reference | Use it for |
| --- | --- |
| [Source-state structure](references/core-source-state.md) | Understanding source-root selection, special-entry evaluation, version requirements, and application order. |
| [Managed files and attributes](references/managed-files-and-attributes.md) | Choosing target types, source-name attributes, ignores, removals, path mapping, and safe unmanagement. |
| [Update and reconciliation](references/update-and-reconciliation.md) | Comparing source, target, and destination state; merging or re-adding edits; and previewing apply or update. |

## Templates and Machine Variation

| Reference | Use it for |
| --- | --- |
| [Template basics](references/templates-basics.md) | Creating, composing, editing, and testing Go templates, directives, context, whitespace, and rendering behavior. |
| [Template functions](references/templates-functions.md) | Selecting parsing, transformation, filesystem, command, inclusion, encryption, and GitHub helpers. |
| [Template data and prompts](references/template-data-and-prompts.md) | Defining static and machine data, inspecting merge precedence, and using init-time prompts safely. |
| [Machine-specific configuration](references/machine-specific-configuration.md) | Designing OS-, distribution-, host-, container-, role-, and hardware-specific files, paths, ignores, and scripts. |

## Automation and External Content

| Reference | Use it for |
| --- | --- |
| [Scripts and hooks](references/scripts-and-hooks.md) | Designing lifecycle scripts, hooks, interpreters, package installation, bootstrap ordering, and safe execution. |
| [Externals](references/externals.md) | Selecting, constraining, refreshing, and verifying remote files, archives, archive members, Git repositories, and imports. |

## Secrets and Configuration

| Reference | Use it for |
| --- | --- |
| [Encryption](references/encryption.md) | Choosing and operating age, rage, GPG, or transparent encryption without exposing plaintext. |
| [Password managers](references/password-managers.md) | Selecting and validating supported password-manager, keyring, cloud-secret, encrypted-file, and custom-command integrations. |
| [Configuration](references/configuration.md) | Inspecting and editing config files and templates, tools, permissions, warnings, password input, text conversion, and proxies. |

## Maintenance and Troubleshooting

| Reference | Use it for |
| --- | --- |
| [Troubleshooting](references/troubleshooting.md) | Diagnosing installation, config, source, target, template, editor, script, permission, lock, pager, and packaging failures. |
| [Advanced behavior](references/advanced-behavior.md) | Inspecting target and persistent state, plugins, design limits, migration, symlink mode, alternate sources, and purge. |
