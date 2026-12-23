---
title: "CodeQL Action: sensitive debug artifacts"
weight: 35
---

# GHSA-vqf5-2xx6-9wfm: CodeQL Action: sensitive debug artifacts

## Advisory

Under the conditions listed in the CodeQL Action advisory, Kotlin-related debug artifacts could contain environment values, including credentials. This depends on action behavior, analysis configuration and failed-run debug output.

The [GitHub Advisory Database record](https://github.com/advisories/GHSA-vqf5-2xx6-9wfm) is the source for the affected versions and publication date below. Advisory severity is separate from sisakulint finding severity.

| Field | Advisory record |
|---|---|
| CVE | CVE-2025-24362 |
| Advisory severity | high |
| Database publication | 2025-01-24 |

| Package | Affected versions | First patched version in this range |
|---|---|---|
| `github/codeql-action` | `>= 3.26.11, <= 3.28.2` | `3.28.3` |
| `github/codeql-action` | `>= 2.26.11, < 3.0.0` | Not listed; consult the advisory |

## How the vulnerability works

Failure diagnostics can copy a wider set of data than a successful analysis result. In this case, the relevant combination of Kotlin analysis and debug-artifact behavior could retain environment values in an uploaded artifact. The existence of a debug aid is therefore part of the secret's storage and audience model.

Apply the advisory's action update and examine whether affected runs produced debug artifacts with sensitive data. Deleting a problematic upload step in a simplified caller does not establish what an older action uploaded internally. Review artifact contents and retention alongside token scope and revoke credentials if exposure is established.

## Documentation example

This simplified example is retained from the site’s earlier case study. It is not a complete checkout of the affected project or an exact copy of the advisory’s proof of concept. The result below applies only to this YAML.

<!-- sisakulint-case-example:start -->
```yaml
name: Vulnerable CodeQL Analysis

on:
  push:
    branches: [main]

jobs:
  analyze:
    runs-on: ubuntu-latest
    permissions:
      actions: read
      contents: read
      security-events: write

    steps:
      - name: Checkout repository
        uses: actions/checkout@v4

      # VULNERABLE: CodeQL Action 3.26.11 - 3.28.2
      # with CodeQL CLI 2.9.2 - 2.20.2
      - name: Initialize CodeQL
        uses: github/codeql-action/init@v3.26.11
        with:
          languages: java  # Includes Kotlin
          debug: true      # Debug artifacts enabled

      - name: Autobuild
        uses: github/codeql-action/autobuild@v3.26.11

      # If this fails, debug artifacts may contain environment variables
      - name: Perform CodeQL Analysis
        uses: github/codeql-action/analyze@v3.26.11
        env:
          CUSTOM_SECRET: ${{ secrets.CUSTOM_SECRET }}
```
<!-- sisakulint-case-example:end -->

## Reproduced result with v0.5.0 {#reproduced-result-with-v042}

This is an offline scan of the single example above, saved as `.github/workflows/example.yml` in an otherwise empty directory. No repository facts, external action files, acceptance file or network access were supplied.

```sh
sisakulint --root example-root --format json
```

| Reported kind | Certainty | Severity | Locations |
|---|---|---|---|
| [commit-sha]({{< ref "docs/rules/commit-sha.md" >}}) · `unpinned` | confirmed | high | 17:32, 22:41, 32:44, 28:46 |

Exit code: **1**. Locations are `line:column` in the displayed example. `conditional` requires an unanswered fact; `inconclusive` means the scanner did not establish whether the reported location has the vulnerability. Neither means a confirmed exploit.

### Quality results

| Reported kind | Certainty | Locations |
|---|---|---|
| [dependabot-github-actions]({{< ref "docs/rules/dependabot-github-actions.md" >}}) · `no-update-tool` | confirmed | 17:32 |

These have no security severity and set no exit-code bit in this run. The empty example directory contains no Dependabot or Renovate configuration, so update-tool findings describe that fixture, not the original project.

## Relationship to the advisory

The affected implementation is inside an action or reusable workflow. An offline scan of a caller does not read that external implementation. [secrets-in-artifacts]({{< ref "docs/rules/secrets-in-artifacts.md" >}}) may identify related visible patterns, but generic trigger, permission and tag findings are not detection of this advisory’s underlying defect.

The [known-vulnerable-actions]({{< ref "docs/rules/known-vulnerable-actions.md" >}}) rule is fact-dependent and is skipped by this default offline run. Use action/advisory facts or an online scan to evaluate version matches. A database match and a demonstrated exploit are different conclusions.

## Remediation

Upgrade the action and follow the advisory’s exposure-review steps for affected debug artifacts. A generic upload-artifact or permissions finding does not establish that Kotlin extractor logs contained a secret.

A rule appearing in a result does not imply an automatic fix is available. Consult the current rule page for its fix kinds and review requirements.

## Sources and reproducibility

- [Primary advisory](https://github.com/advisories/GHSA-vqf5-2xx6-9wfm)
- [v0.5.0 README](https://github.com/gh-intel/sisakulint/blob/v0.5.0/README.md) and [migration guide](https://github.com/gh-intel/sisakulint/blob/v0.5.0/MIGRATION.md)
- [Released secrets-in-artifacts implementation](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/secretsinartifacts.go)
- [Released known-vulnerable-actions implementation](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/knownvulnerableactions.go)
- [Case-example methodology]({{< ref "docs/advisory/_index.md" >}}#reproducing-the-examples)
