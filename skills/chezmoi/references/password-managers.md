---
name: password-managers
description: Selects and verifies supported chezmoi password-manager, keyring, cloud-secret, encrypted-file, and custom-command integrations.
---

# Retrieve Secrets at Template Time

Keep secret values in their provider and retrieve only the field needed by a
target template. Never place returned values in source state, examples, diffs,
logs, command arguments, or troubleshooting output.

## When to Use

- When a managed file needs a password, token, private document, or structured
  secret from an existing provider.
- When selecting between structured, raw, field, attachment, or document
  functions.
- When validating provider CLI authentication or non-interactive operation.
- When using the system keyring or a custom secret command.

## Workflow

1. Identify the installed provider and the narrowest supported function:

   | Provider | Functions and access style |
   | --- | --- |
   | 1Password | `onepasswordRead`, `onepassword`, field maps, documents |
   | AWS Secrets Manager | `awsSecretsManager` structured; `awsSecretsManagerRaw` raw |
   | Azure Key Vault | `azureKeyVault` latest secret value |
   | Bitwarden | `bitwarden`, `bitwardenFields`, attachments, `bitwardenSecrets`, `rbw*` |
   | Dashlane | `dashlanePassword` structured; `dashlaneNote` raw note |
   | Doppler | `doppler` one value; `dopplerProjectJson` one project/config map |
   | ejson | `ejsonDecrypt`, `ejsonDecryptWithKey` |
   | gopass | `gopass` first line; `gopassRaw` complete output; `gopassCat` binary secrets |
   | KeePassXC | `keepassxc`, `keepassxcAttribute`, `keepassxcAttachment` |
   | Keeper | `keeper`, `keeperDataFields`, `keeperFindPassword` |
   | System keyring | `keyring`; manage with `chezmoi secret keyring` |
   | LastPass | `lastpass` parsed note; `lastpassRaw` unparsed note |
   | pass | `pass`, `passFields`, `passRaw` |
   | Passhole | `passhole` field lookup |
   | Proton Pass | `protonPass` field; `protonPassJSON` structured item; `protonPassAttachment` attachment content by share, item, and attachment ID |
   | Vault | `vault` structured KV response |
   | Custom CLI | `secret` trimmed string; `secretJSON` structured JSON (both run the `secret.command` configured for the `secret` command) |

2. Verify that the provider CLI or API authentication works without echoing a
   secret. Prefer a metadata/list/status command. If the only documented test
   returns a value, redirect it to a private sink and check only exit status.
3. Configure command paths, arguments, account, profile, region, vault, or
   database location in chezmoi config. Put tokens in provider-approved
   environment or credential storage, not config.
4. Put only opaque identifiers in templates:

   ```gotemplate
   token = {{ onepasswordRead "op://Personal/service/token" | quote }}
   ```

   Do not replace placeholders with real values in examples or diagnostics.
5. Test template syntax with a synthetic non-secret value or a provider test
   item. Do not run `chezmoi cat`, `execute-template`, or `diff` on a real
   secret-bearing target where output is visible.
6. Confirm authentication is available in the actual execution context,
   especially background processes, containers, SSH sessions, and init hooks.
7. Preview unrelated paths with `chezmoi --skip-secrets diff`, then use
   `chezmoi --skip-secrets apply` after confirmation. Ask before update, provider
   installation, login changes, or system-keyring mutation.

## Provider Selection Details

### 1Password

Use `onepasswordRead` for an `op://` reference, `onepassword` for a full JSON
item, field helpers for mapped fields, and `onepasswordDocument` for document
bytes. Results are cached per invocation. Supplying a vault can improve lookup.
Account aliases must be unambiguous.

Account mode can prompt for sign-in. Service Account and Connect modes require
explicit `onePassword.mode`; they restrict account parameters, and Connect
does not support document retrieval. Do not enable interactive prompting on a
shared machine because session material can be passed through CLI arguments.

### Cloud and service secrets

- AWS uses the GetSecretValue API. Standard AWS environment/shared config
  supplies credentials, profile, and region; config can override profile and
  region.
- Azure requires Azure CLI authentication and appropriate Key Vault access.
  `azureKeyVault` returns the latest version only.
- Vault requires a working Vault CLI environment such as `VAULT_ADDR` and
  `VAULT_TOKEN`.
- Doppler caches the project/config JSON, so select individual keys from one
  retrieval rather than repeated CLI calls.

### Local vaults and CLI stores

- Bitwarden CLI needs login/unlock state and normally `BW_SESSION`; Secrets CLI
  uses `BWS_ACCESS_TOKEN` or an explicit access-token argument. Do not store the
  token in source templates.
- KeePassXC requires a configured database. Non-password databases need
  `--no-password` and `prompt = false`; YubiKey use needs `keepassxc.mode = "open"`
  plus the YubiKey arguments in `keepassxc.args`.
- Keeper needs a persistent Commander login; LastPass and Proton Pass require
  their documented CLI logins.
- `pass` and `gopass` distinguish first-line, parsed-fields, and raw output.
  Choose the narrowest form to avoid including extra secret material.
- `gopass.mode = "builtin"` caches the passphrase in plaintext in memory until
  chezmoi exits.
- ejson is encrypted-file retrieval, not an interactive password-manager
  session. Keep its decryption key out of source state.

### System keyring and custom commands

`chezmoi secret keyring set|get|delete` operates on macOS Keychain, GNOME
Keyring, or Windows Credentials Manager. `get` prints the secret, so avoid it
in visible output. FreeBSD official binaries lack this command because they are
built without cgo.

For an unsupported provider, configure `secret.command` and optional
`secret.args`. `secret` trims leading and trailing whitespace from the command's
output. `secretJSON` requires valid JSON. Verify non-interactive behavior and caching
expectations before use.

## Examples

Retrieve one field by opaque reference:

```gotemplate
[service]
token = {{ onepasswordRead "op://Personal/service/token" | quote }}
```

Select one key from structured provider output:

```gotemplate
endpoint = {{ (dopplerProjectJson "project" "production").ENDPOINT | quote }}
```

Use placeholders only. Do not render these examples against a production
provider in visible output.

## Important Details

- Most provider functions cache identical calls within one chezmoi execution.
  Caching reduces prompts and CLI calls but does not create persistent secret
  storage.
- Structured functions return provider-specific objects. Inspect provider
  schema using non-secret test data rather than printing a production item.
- Background automation cannot answer provider, pinentry, or template prompts.
  Session variables inherited when a service starts can later expire.
- Installing a password-manager CLI belongs in the bootstrap workflow in
  `scripts-and-hooks.md`; retrieval belongs here.
- If secret handling cannot be validated without exposing a value, stop and
  explain the uncertainty.

<!--
Official source references:
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/command-line-flags/global.md`
  Web: https://www.chezmoi.io/reference/command-line-flags/global/#skip-secrets
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/commands/secret.md`
  Web: https://www.chezmoi.io/reference/commands/secret/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/templates/1password-functions/index.md`
  Web: https://www.chezmoi.io/reference/templates/1password-functions/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/templates/1password-functions/onepassword.md`
  Web: https://www.chezmoi.io/reference/templates/1password-functions/onepassword/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/templates/1password-functions/onepasswordDetailsFields.md`
  Web: https://www.chezmoi.io/reference/templates/1password-functions/onepasswordDetailsFields/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/templates/1password-functions/onepasswordDocument.md`
  Web: https://www.chezmoi.io/reference/templates/1password-functions/onepasswordDocument/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/templates/1password-functions/onepasswordItemFields.md`
  Web: https://www.chezmoi.io/reference/templates/1password-functions/onepasswordItemFields/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/templates/1password-functions/onepasswordRead.md`
  Web: https://www.chezmoi.io/reference/templates/1password-functions/onepasswordRead/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/templates/aws-secrets-manager-functions/awsSecretsManager.md`
  Web: https://www.chezmoi.io/reference/templates/aws-secrets-manager-functions/awsSecretsManager/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/templates/aws-secrets-manager-functions/awsSecretsManagerRaw.md`
  Web: https://www.chezmoi.io/reference/templates/aws-secrets-manager-functions/awsSecretsManagerRaw/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/templates/aws-secrets-manager-functions/index.md`
  Web: https://www.chezmoi.io/reference/templates/aws-secrets-manager-functions/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/templates/azure-key-vault-functions/azureKeyVault.md`
  Web: https://www.chezmoi.io/reference/templates/azure-key-vault-functions/azureKeyVault/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/templates/bitwarden-functions/bitwarden.md`
  Web: https://www.chezmoi.io/reference/templates/bitwarden-functions/bitwarden/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/templates/bitwarden-functions/bitwardenAttachment.md`
  Web: https://www.chezmoi.io/reference/templates/bitwarden-functions/bitwardenAttachment/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/templates/bitwarden-functions/bitwardenAttachmentByRef.md`
  Web: https://www.chezmoi.io/reference/templates/bitwarden-functions/bitwardenAttachmentByRef/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/templates/bitwarden-functions/bitwardenFields.md`
  Web: https://www.chezmoi.io/reference/templates/bitwarden-functions/bitwardenFields/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/templates/bitwarden-functions/bitwardenSecrets.md`
  Web: https://www.chezmoi.io/reference/templates/bitwarden-functions/bitwardenSecrets/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/templates/bitwarden-functions/index.md`
  Web: https://www.chezmoi.io/reference/templates/bitwarden-functions/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/templates/bitwarden-functions/rbw.md`
  Web: https://www.chezmoi.io/reference/templates/bitwarden-functions/rbw/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/templates/bitwarden-functions/rbwFields.md`
  Web: https://www.chezmoi.io/reference/templates/bitwarden-functions/rbwFields/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/templates/dashlane-functions/dashlaneNote.md`
  Web: https://www.chezmoi.io/reference/templates/dashlane-functions/dashlaneNote/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/templates/dashlane-functions/dashlanePassword.md`
  Web: https://www.chezmoi.io/reference/templates/dashlane-functions/dashlanePassword/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/templates/dashlane-functions/index.md`
  Web: https://www.chezmoi.io/reference/templates/dashlane-functions/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/templates/doppler-functions/doppler.md`
  Web: https://www.chezmoi.io/reference/templates/doppler-functions/doppler/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/templates/doppler-functions/dopplerProjectJson.md`
  Web: https://www.chezmoi.io/reference/templates/doppler-functions/dopplerProjectJson/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/templates/doppler-functions/index.md`
  Web: https://www.chezmoi.io/reference/templates/doppler-functions/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/templates/ejson-functions/ejsonDecrypt.md`
  Web: https://www.chezmoi.io/reference/templates/ejson-functions/ejsonDecrypt/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/templates/ejson-functions/ejsonDecryptWithKey.md`
  Web: https://www.chezmoi.io/reference/templates/ejson-functions/ejsonDecryptWithKey/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/templates/ejson-functions/index.md`
  Web: https://www.chezmoi.io/reference/templates/ejson-functions/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/templates/gopass-functions/gopass.md`
  Web: https://www.chezmoi.io/reference/templates/gopass-functions/gopass/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/templates/gopass-functions/gopassCat.md`
  Web: https://www.chezmoi.io/reference/templates/gopass-functions/gopassCat/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/templates/gopass-functions/gopassRaw.md`
  Web: https://www.chezmoi.io/reference/templates/gopass-functions/gopassRaw/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/templates/gopass-functions/index.md`
  Web: https://www.chezmoi.io/reference/templates/gopass-functions/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/templates/keepassxc-functions/index.md`
  Web: https://www.chezmoi.io/reference/templates/keepassxc-functions/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/templates/keepassxc-functions/keepassxc.md`
  Web: https://www.chezmoi.io/reference/templates/keepassxc-functions/keepassxc/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/templates/keepassxc-functions/keepassxcAttachment.md`
  Web: https://www.chezmoi.io/reference/templates/keepassxc-functions/keepassxcAttachment/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/templates/keepassxc-functions/keepassxcAttribute.md`
  Web: https://www.chezmoi.io/reference/templates/keepassxc-functions/keepassxcAttribute/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/templates/keeper-functions/index.md`
  Web: https://www.chezmoi.io/reference/templates/keeper-functions/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/templates/keeper-functions/keeper.md`
  Web: https://www.chezmoi.io/reference/templates/keeper-functions/keeper/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/templates/keeper-functions/keeperDataFields.md`
  Web: https://www.chezmoi.io/reference/templates/keeper-functions/keeperDataFields/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/templates/keeper-functions/keeperFindPassword.md`
  Web: https://www.chezmoi.io/reference/templates/keeper-functions/keeperFindPassword/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/templates/keyring-functions/keyring.md`
  Web: https://www.chezmoi.io/reference/templates/keyring-functions/keyring/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/templates/lastpass-functions/index.md`
  Web: https://www.chezmoi.io/reference/templates/lastpass-functions/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/templates/lastpass-functions/lastpass.md`
  Web: https://www.chezmoi.io/reference/templates/lastpass-functions/lastpass/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/templates/lastpass-functions/lastpassRaw.md`
  Web: https://www.chezmoi.io/reference/templates/lastpass-functions/lastpassRaw/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/templates/pass-functions/index.md`
  Web: https://www.chezmoi.io/reference/templates/pass-functions/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/templates/pass-functions/pass.md`
  Web: https://www.chezmoi.io/reference/templates/pass-functions/pass/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/templates/pass-functions/passFields.md`
  Web: https://www.chezmoi.io/reference/templates/pass-functions/passFields/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/templates/pass-functions/passRaw.md`
  Web: https://www.chezmoi.io/reference/templates/pass-functions/passRaw/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/templates/passhole-functions/index.md`
  Web: https://www.chezmoi.io/reference/templates/passhole-functions/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/templates/passhole-functions/passhole.md`
  Web: https://www.chezmoi.io/reference/templates/passhole-functions/passhole/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/templates/protonpass-functions/index.md`
  Web: https://www.chezmoi.io/reference/templates/protonpass-functions/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/templates/protonpass-functions/protonPass.md`
  Web: https://www.chezmoi.io/reference/templates/protonpass-functions/protonPass/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/templates/protonpass-functions/protonPassAttachment.md`
  Web: https://www.chezmoi.io/reference/templates/protonpass-functions/protonPassAttachment/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/templates/protonpass-functions/protonPassJSON.md`
  Web: https://www.chezmoi.io/reference/templates/protonpass-functions/protonPassJSON/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/templates/secret-functions/index.md`
  Web: https://www.chezmoi.io/reference/templates/secret-functions/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/templates/secret-functions/secret.md`
  Web: https://www.chezmoi.io/reference/templates/secret-functions/secret/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/templates/secret-functions/secretJSON.md`
  Web: https://www.chezmoi.io/reference/templates/secret-functions/secretJSON/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/reference/templates/vault-functions/vault.md`
  Web: https://www.chezmoi.io/reference/templates/vault-functions/vault/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/user-guide/password-managers/1password.md`
  Web: https://www.chezmoi.io/user-guide/password-managers/1password/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/user-guide/password-managers/aws-secrets-manager.md`
  Web: https://www.chezmoi.io/user-guide/password-managers/aws-secrets-manager/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/user-guide/password-managers/azure-key-vault.md`
  Web: https://www.chezmoi.io/user-guide/password-managers/azure-key-vault/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/user-guide/password-managers/bitwarden.md`
  Web: https://www.chezmoi.io/user-guide/password-managers/bitwarden/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/user-guide/password-managers/custom.md`
  Web: https://www.chezmoi.io/user-guide/password-managers/custom/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/user-guide/password-managers/dashlane.md`
  Web: https://www.chezmoi.io/user-guide/password-managers/dashlane/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/user-guide/password-managers/doppler.md`
  Web: https://www.chezmoi.io/user-guide/password-managers/doppler/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/user-guide/password-managers/ejson.md`
  Web: https://www.chezmoi.io/user-guide/password-managers/ejson/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/user-guide/password-managers/gopass.md`
  Web: https://www.chezmoi.io/user-guide/password-managers/gopass/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/user-guide/password-managers/index.md`
  Web: https://www.chezmoi.io/user-guide/password-managers/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/user-guide/password-managers/keepassxc.md`
  Web: https://www.chezmoi.io/user-guide/password-managers/keepassxc/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/user-guide/password-managers/keeper.md`
  Web: https://www.chezmoi.io/user-guide/password-managers/keeper/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/user-guide/password-managers/keychain-and-windows-credentials-manager.md`
  Web: https://www.chezmoi.io/user-guide/password-managers/keychain-and-windows-credentials-manager/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/user-guide/password-managers/lastpass.md`
  Web: https://www.chezmoi.io/user-guide/password-managers/lastpass/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/user-guide/password-managers/pass.md`
  Web: https://www.chezmoi.io/user-guide/password-managers/pass/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/user-guide/password-managers/passhole.md`
  Web: https://www.chezmoi.io/user-guide/password-managers/passhole/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/user-guide/password-managers/proton-pass.md`
  Web: https://www.chezmoi.io/user-guide/password-managers/proton-pass/
- Local: `sources/chezmoi/assets/chezmoi.io/docs/user-guide/password-managers/vault.md`
  Web: https://www.chezmoi.io/user-guide/password-managers/vault/
-->
