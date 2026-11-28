# Chezmoi Skill Instructions

## Scope

Cover the official documentation comprehensively. Help users discover suitable
chezmoi features instead of limiting guidance to basic add/apply workflows.

## Working Approach

- Inspect `chezmoi --version`, `chezmoi source-path`, and `chezmoi doctor`.
- Inspect existing special files, data, templates, scripts, and externals.
- Prefer editing source state over directly editing target files.
- Explain why a chezmoi mechanism fits the task.
- Validate with `chezmoi execute-template`, `chezmoi cat`, `chezmoi diff`, or
  `chezmoi verify` as appropriate.

## Confirmation

Ask before:

- `chezmoi apply`
- `chezmoi update`
- `chezmoi push` (publishes to the remote)
- `chezmoi purge`
- deleting managed files
- directly changing the real home directory
- running scripts that install software or change system state

## Secrets

- Never store passwords, tokens, or private keys as plaintext in source state.
- Prefer officially supported password-manager functions or chezmoi encryption.
- Never expose secrets in output, diffs, or operation logs.
- Stop and explain uncertainty when secret handling cannot be validated.

## Source Restrictions

Use only `sources/chezmoi/assets/chezmoi.io/docs/` and, when needed to clarify
officially documented behavior, the official source code in `sources/chezmoi/`.
Do not use issues, Discussions, blogs, or third-party tutorials.
