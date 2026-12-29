---
name: encryption
description: Chooses and operates chezmoi age, rage, GPG, and transparent encryption without exposing plaintext secret material.
---

# Encrypt Managed Files Safely

Encryption stores ciphertext in source state and produces plaintext only when
chezmoi computes or edits target state. Prefer password-manager functions when
the secret already belongs in a password manager; use file encryption when the
managed object itself must be versioned.

## When to Use

- When a complete file must be managed but must not be plaintext in source
  state.
- When choosing age, rage, GPG, or transparent Git encryption.
- When editing, rotating, or re-encrypting encrypted entries.
- When validating key availability without printing decrypted content.

## Workflow

1. Stop if the current source entry or Git history already contains plaintext.
   Do not display it in command output, diffs, or logs.
2. Select a mode:

   | Mode | Best fit | Important constraint |
   | --- | --- | --- |
   | age | Built-in or external age, recipients/identities | Built-in mode lacks passphrase, symmetric, and SSH-key support |
   | rage | age-compatible workflow using `rage` | Set `age.command = "rage"` |
   | GPG | Existing GPG recipient or symmetric setup | External `gpg` configuration and key access required |
   | transparent | Repository filter such as git-crypt/transcrypt | Git commands may expose plaintext views |

3. Configure `encryption` at the top level before other sections. For age:

   ```toml
   encryption = "age"
   [age]
   identity = "~/.config/chezmoi/key.txt"
   recipient = "age1REDACTED_PUBLIC_RECIPIENT"
   ```

   Multiple identities and recipients use `identities` and `recipients`.
4. Generate an age identity without showing private material:

   ```sh
   chezmoi age-keygen --output ~/.config/chezmoi/key.txt
   ```

   `chezmoi age-keygen` generates a post-quantum hybrid identity
   (`age1pq1...`) by default and takes no positional arguments, `--pq`, or
   `-y`/`--convert` flags. Read the `# public key:` line in the generated file
   (or stderr when stdout is a TTY) for the recipient, protect the identity file
   with appropriate permissions, and keep it out of source state.
5. Add a file encrypted:

   ```sh
   chezmoi add --encrypt ~/.config/example/credentials
   chezmoi source-path ~/.config/example/credentials
   ```

6. Edit through chezmoi so plaintext stays in a private temporary directory:

   ```sh
   chezmoi edit ~/.config/example/credentials
   ```

   Use `edit-encrypted` only when directly editing an encrypted file path.
7. Validate structure and target computation without printing secret content:

   ```sh
   chezmoi managed --include=encrypted
   chezmoi status --include=encrypted
   chezmoi diff --exclude=encrypted
   ```

8. Obtain confirmation before `apply`, before replacing encryption
   configuration, or before an unmanage/re-add rotation.

## Rotate or Change Encryption

1. Confirm that every encrypted target currently exists and is correct.
2. Back up keys securely outside source state.
3. Change the configured encryption method or recipient.
4. List encrypted targets with `managed --include=encrypted`.
5. For each target, preview the plan to remove the encrypted source entry and
   add the target back with `--encrypt`.
6. Ask before `forget`/`unmanage` because they change management state.
7. Re-add one target at a time, verify its source name retains `encrypted_`,
   and inspect Git staging without printing file contents.

`re-add --re-encrypt` is available for refreshing encrypted source entries,
but it still reads target contents and replaces ciphertext. Scope it narrowly
and confirm first.

## Examples

Switch the compatible age implementation to rage:

```toml
encryption = "age"
[age]
command = "rage"
identity = "~/.config/chezmoi/key.txt"
recipient = "age1REDACTED_PUBLIC_RECIPIENT"
```

List encrypted management entries without printing their contents:

```sh
chezmoi managed --include=encrypted --path-style=source-relative
```

## Important Details

- `encrypt` and `decrypt` read files or stdin and write to stdout unless
  `--output` is used. Never run `decrypt` into visible output or capture it in
  an operation log.
- Built-in age accepts both post-quantum hybrid (`age1pq1...`) and legacy
  X25519 (`age1...`) recipients for backwards compatibility.
- Built-in age rejects `passphrase = true` on encrypt and decrypt, and rejects
  `symmetric = true` on encrypt while still decrypting with the configured
  identity. It validates configured identities before encrypting and writes
  `edit-encrypted` temporary plaintext files with mode `0600` on Unix.
- `chezmoi age encrypt/decrypt --passphrase` is separate from configured
  source-state encryption.
- Age passphrase mode prompts whenever encryption or decryption is required,
  including operations such as apply, diff, and status.
- Do not persist a passphrase in config data or command arguments. Although the
  official GPG guide documents that possibility, it stores the passphrase as
  plaintext on the machine and conflicts with this collection's secret policy.
- Transparent encryption leaves plaintext available to repository tooling such
  as `git diff` or `git show`. Use it only after explaining that limitation and
  verifying the repository filter.
- Never show realistic private keys, passwords, tokens, or decrypted examples.

<!--
Official source references:
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/commands/age-keygen.md`
  Web: https://www.chezmoi.io/reference/commands/age-keygen/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/commands/age.md`
  Web: https://www.chezmoi.io/reference/commands/age/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/commands/decrypt.md`
  Web: https://www.chezmoi.io/reference/commands/decrypt/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/commands/edit-encrypted.md`
  Web: https://www.chezmoi.io/reference/commands/edit-encrypted/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/commands/encrypt.md`
  Web: https://www.chezmoi.io/reference/commands/encrypt/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/user-guide/encryption/age.md`
  Web: https://www.chezmoi.io/user-guide/encryption/age/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/user-guide/encryption/gpg.md`
  Web: https://www.chezmoi.io/user-guide/encryption/gpg/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/user-guide/encryption/index.md`
  Web: https://www.chezmoi.io/user-guide/encryption/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/user-guide/encryption/rage.md`
  Web: https://www.chezmoi.io/user-guide/encryption/rage/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/user-guide/encryption/transparent.md`
  Web: https://www.chezmoi.io/user-guide/encryption/transparent/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/faq/encryption.md`
  Web: https://www.chezmoi.io/faq/encryption/
-->
