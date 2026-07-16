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
   | gopass | `gopass` first line; `gopassRaw` complete output |
   | KeePassXC | `keepassxc`, `keepassxcAttribute`, `keepassxcAttachment` |
   | Keeper | `keeper`, `keeperDataFields`, `keeperFindPassword` |
   | System keyring | `keyring`; manage with `chezmoi secret keyring` |
   | LastPass | `lastpass` parsed note; `lastpassRaw` unparsed note |
   | pass | `pass`, `passFields`, `passRaw` |
   | Passhole | `passhole` field lookup |
   | Proton Pass | `protonPass` field; `protonPassJSON` structured item |
   | Vault | `vault` structured KV response |
   | Custom CLI | `secret` trimmed string; `secretJSON` structured JSON |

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
7. Preview unrelated paths with the secret target excluded. Ask before apply,
   update, provider installation, login changes, or system-keyring mutation.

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
  `--no-password` and `prompt = false`; YubiKey mode is experimental.
- Keeper needs a persistent Commander login; LastPass and Proton Pass require
  their documented CLI logins.
- `pass` and `gopass` distinguish first-line, parsed-fields, and raw output.
  Choose the narrowest form to avoid including extra secret material.
- ejson is encrypted-file retrieval, not an interactive password-manager
  session. Keep its decryption key out of source state.

### System keyring and custom commands

`chezmoi secret keyring set|get|delete` operates on macOS Keychain, GNOME
Keyring, or Windows Credentials Manager. `get` prints the secret, so avoid it
in visible output. FreeBSD official binaries lack this command because they are
built without cgo.

For an unsupported provider, configure `secret.command` and optional
`secret.args`. The command must return either a trimmed string for `secret` or
valid JSON for `secretJSON`. Verify its non-interactive behavior and caching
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
- https://www.chezmoi.io/reference/commands/secret/
- https://www.chezmoi.io/reference/templates/1password-functions/
- https://www.chezmoi.io/reference/templates/1password-functions/onepassword/
- https://www.chezmoi.io/reference/templates/1password-functions/onepasswordDetailsFields/
- https://www.chezmoi.io/reference/templates/1password-functions/onepasswordDocument/
- https://www.chezmoi.io/reference/templates/1password-functions/onepasswordItemFields/
- https://www.chezmoi.io/reference/templates/1password-functions/onepasswordRead/
- https://www.chezmoi.io/reference/templates/aws-secrets-manager-functions/awsSecretsManager/
- https://www.chezmoi.io/reference/templates/aws-secrets-manager-functions/awsSecretsManagerRaw/
- https://www.chezmoi.io/reference/templates/aws-secrets-manager-functions/
- https://www.chezmoi.io/reference/templates/azure-key-vault-functions/azureKeyVault/
- https://www.chezmoi.io/reference/templates/bitwarden-functions/bitwarden/
- https://www.chezmoi.io/reference/templates/bitwarden-functions/bitwardenAttachment/
- https://www.chezmoi.io/reference/templates/bitwarden-functions/bitwardenAttachmentByRef/
- https://www.chezmoi.io/reference/templates/bitwarden-functions/bitwardenFields/
- https://www.chezmoi.io/reference/templates/bitwarden-functions/bitwardenSecrets/
- https://www.chezmoi.io/reference/templates/bitwarden-functions/
- https://www.chezmoi.io/reference/templates/bitwarden-functions/rbw/
- https://www.chezmoi.io/reference/templates/bitwarden-functions/rbwFields/
- https://www.chezmoi.io/reference/templates/dashlane-functions/dashlaneNote/
- https://www.chezmoi.io/reference/templates/dashlane-functions/dashlanePassword/
- https://www.chezmoi.io/reference/templates/dashlane-functions/
- https://www.chezmoi.io/reference/templates/doppler-functions/doppler/
- https://www.chezmoi.io/reference/templates/doppler-functions/dopplerProjectJson/
- https://www.chezmoi.io/reference/templates/doppler-functions/
- https://www.chezmoi.io/reference/templates/ejson-functions/ejsonDecrypt/
- https://www.chezmoi.io/reference/templates/ejson-functions/ejsonDecryptWithKey/
- https://www.chezmoi.io/reference/templates/ejson-functions/
- https://www.chezmoi.io/reference/templates/gopass-functions/gopass/
- https://www.chezmoi.io/reference/templates/gopass-functions/gopassRaw/
- https://www.chezmoi.io/reference/templates/gopass-functions/
- https://www.chezmoi.io/reference/templates/keepassxc-functions/
- https://www.chezmoi.io/reference/templates/keepassxc-functions/keepassxc/
- https://www.chezmoi.io/reference/templates/keepassxc-functions/keepassxcAttachment/
- https://www.chezmoi.io/reference/templates/keepassxc-functions/keepassxcAttribute/
- https://www.chezmoi.io/reference/templates/keeper-functions/
- https://www.chezmoi.io/reference/templates/keeper-functions/keeper/
- https://www.chezmoi.io/reference/templates/keeper-functions/keeperDataFields/
- https://www.chezmoi.io/reference/templates/keeper-functions/keeperFindPassword/
- https://www.chezmoi.io/reference/templates/keyring-functions/keyring/
- https://www.chezmoi.io/reference/templates/lastpass-functions/
- https://www.chezmoi.io/reference/templates/lastpass-functions/lastpass/
- https://www.chezmoi.io/reference/templates/lastpass-functions/lastpassRaw/
- https://www.chezmoi.io/reference/templates/pass-functions/
- https://www.chezmoi.io/reference/templates/pass-functions/pass/
- https://www.chezmoi.io/reference/templates/pass-functions/passFields/
- https://www.chezmoi.io/reference/templates/pass-functions/passRaw/
- https://www.chezmoi.io/reference/templates/passhole-functions/
- https://www.chezmoi.io/reference/templates/passhole-functions/passhole/
- https://www.chezmoi.io/reference/templates/protonpass-functions/
- https://www.chezmoi.io/reference/templates/protonpass-functions/protonPass/
- https://www.chezmoi.io/reference/templates/protonpass-functions/protonPassJSON/
- https://www.chezmoi.io/reference/templates/secret-functions/
- https://www.chezmoi.io/reference/templates/secret-functions/secret/
- https://www.chezmoi.io/reference/templates/secret-functions/secretJSON/
- https://www.chezmoi.io/reference/templates/vault-functions/vault/
- https://www.chezmoi.io/user-guide/password-managers/1password/
- https://www.chezmoi.io/user-guide/password-managers/aws-secrets-manager/
- https://www.chezmoi.io/user-guide/password-managers/azure-key-vault/
- https://www.chezmoi.io/user-guide/password-managers/bitwarden/
- https://www.chezmoi.io/user-guide/password-managers/custom/
- https://www.chezmoi.io/user-guide/password-managers/dashlane/
- https://www.chezmoi.io/user-guide/password-managers/doppler/
- https://www.chezmoi.io/user-guide/password-managers/ejson/
- https://www.chezmoi.io/user-guide/password-managers/gopass/
- https://www.chezmoi.io/user-guide/password-managers/
- https://www.chezmoi.io/user-guide/password-managers/keepassxc/
- https://www.chezmoi.io/user-guide/password-managers/keeper/
- https://www.chezmoi.io/user-guide/password-managers/keychain-and-windows-credentials-manager/
- https://www.chezmoi.io/user-guide/password-managers/lastpass/
- https://www.chezmoi.io/user-guide/password-managers/pass/
- https://www.chezmoi.io/user-guide/password-managers/passhole/
- https://www.chezmoi.io/user-guide/password-managers/proton-pass/
- https://www.chezmoi.io/user-guide/password-managers/vault/
-->
