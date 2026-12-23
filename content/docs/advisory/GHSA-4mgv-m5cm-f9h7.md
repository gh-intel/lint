---
title: "Vault Action: multiline secret masking"
weight: 4
---

# GHSA-4mgv-m5cm-f9h7: Vault Action: multiline secret masking

## Advisory

Vault Action failed to register complete multiline values for masking. Consequently, a secret obtained by the action could appear in workflow logs. This differs from an explicit echo of a secrets expression in a workflow.

The [GitHub Advisory Database record](https://github.com/advisories/GHSA-4mgv-m5cm-f9h7) is the source for the affected versions and publication date below. Advisory severity is separate from sisakulint finding severity.

| Field | Advisory record |
|---|---|
| CVE | CVE-2021-32074 |
| Advisory severity | high |
| Database publication | 2022-05-24 |

| Package | Affected versions | First patched version in this range |
|---|---|---|
| `hashicorp/vault-action` | `< 2.2.0` | `2.2.0` |

## How the vulnerability works

A multiline secret is one logical value with several physical lines. If an action registers only part of it with the runner's masking mechanism, subsequent output can disclose the remaining lines even though masking was attempted. The source of the secret is Vault, so the caller's `secrets.*` expressions do not show the complete flow.

Check the retrieval action and every consumer that might print the retrieved value. Upgrading the action repairs its masking behavior; avoiding unnecessary output reduces reliance on that behavior. When testing logging, use a synthetic multiline sentinel rather than a live key. A passing workflow scan does not establish that an opaque action's debug and error paths never disclose secret fragments.

## Documentation example

This simplified example is retained from the site’s earlier case study. It is not a complete checkout of the affected project or an exact copy of the advisory’s proof of concept. The result below applies only to this YAML.

<!-- sisakulint-case-example:start -->
```yaml
name: Vulnerable Vault Secrets

on:
  push:
    branches: [main]

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4

      # VULNERABLE: Version < 2.2.0 does not mask multi-line secrets properly
      - name: Get Secrets from Vault
        uses: hashicorp/vault-action@v2.1.0
        with:
          url: ${{ secrets.VAULT_ADDR }}
          token: ${{ secrets.VAULT_TOKEN }}
          secrets: |
            secret/data/prod/app private_key | PRIVATE_KEY ;
            secret/data/prod/app certificate | CERTIFICATE

      # Multi-line secrets are partially exposed
      - name: Use Secrets
        run: |
          echo "$PRIVATE_KEY" | head -5
```
<!-- sisakulint-case-example:end -->

## Reproduced result with v0.5.0 {#reproduced-result-with-v042}

This is an offline scan of the single example above, saved as `.github/workflows/example.yml` in an otherwise empty directory. No repository facts, external action files, acceptance file or network access were supplied.

```sh
sisakulint --root example-root --format json
```

| Reported kind | Certainty | Severity | Locations |
|---|---|---|---|
| [commit-sha]({{< ref "docs/rules/commit-sha.md" >}}) · `unpinned` | confirmed | high | 11:32, 15:38 |
| [permissions]({{< ref "docs/rules/permissions.md" >}}) · `unwritten` | conditional | high | 9:5 |

Exit code: **3**. Locations are `line:column` in the displayed example. `conditional` requires an unanswered fact; `inconclusive` means the scanner did not establish whether the reported location has the vulnerability. Neither means a confirmed exploit.

The conditional results depend on these unanswered facts (JSON conditions from the report):

- `{"eq":true,"query":{"kind":"repo.default-token-write"}}`

### Quality results

| Reported kind | Certainty | Locations |
|---|---|---|
| [dependabot-github-actions]({{< ref "docs/rules/dependabot-github-actions.md" >}}) · `no-update-tool` | confirmed | 11:32 |

These have no security severity and set no exit-code bit in this run. The empty example directory contains no Dependabot or Renovate configuration, so update-tool findings describe that fixture, not the original project.

## Relationship to the advisory

The affected implementation is inside an action or reusable workflow. An offline scan of a caller does not read that external implementation. [secret-in-log]({{< ref "docs/rules/secret-in-log.md" >}}), [unmasked-secret-exposure]({{< ref "docs/rules/unmasked-secret-exposure.md" >}}) may identify related visible patterns, but generic trigger, permission and tag findings are not detection of this advisory’s underlying defect.

The [known-vulnerable-actions]({{< ref "docs/rules/known-vulnerable-actions.md" >}}) rule is fact-dependent and is skipped by this default offline run. Use action/advisory facts or an online scan to evaluate version matches. A database match and a demonstrated exploit are different conclusions.

## Remediation

Upgrade the action and review logs from affected runs. Evaluate whether exposed credentials need revocation or rotation; changing YAML quoting does not fix the action’s masking implementation.

A rule appearing in a result does not imply an automatic fix is available. Consult the current rule page for its fix kinds and review requirements.

## Sources and reproducibility

- [Primary advisory](https://github.com/advisories/GHSA-4mgv-m5cm-f9h7)
- [v0.5.0 README](https://github.com/gh-intel/sisakulint/blob/v0.5.0/README.md) and [migration guide](https://github.com/gh-intel/sisakulint/blob/v0.5.0/MIGRATION.md)
- [Released secret-in-log implementation](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/secretinlog.go)
- [Released unmasked-secret-exposure implementation](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/unmaskedsecretexposure.go)
- [Released known-vulnerable-actions implementation](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/knownvulnerableactions.go)
- [Case-example methodology]({{< ref "docs/advisory/_index.md" >}}#reproducing-the-examples)
