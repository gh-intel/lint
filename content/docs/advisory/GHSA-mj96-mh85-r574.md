---
title: "Buildalon SteamCMD: cleanup token disclosure"
weight: 27
---

# GHSA-mj96-mh85-r574: Buildalon SteamCMD: cleanup token disclosure

## Advisory

buildalon/setup-steamcmd printed configuration files containing Steam authentication tokens during post-job cleanup. This is the buildalon advisory; its patched version differs from the separately affected RageAgainstThePixel action.

The [GitHub Advisory Database record](https://github.com/advisories/GHSA-mj96-mh85-r574) is the source for the affected versions and publication date below. Advisory severity is separate from sisakulint finding severity.

| Field | Advisory record |
|---|---|
| CVE | Not assigned in the record |
| Advisory severity | high |
| Database publication | 2025-07-21 |

| Package | Affected versions | First patched version in this range |
|---|---|---|
| `buildalon/setup-steamcmd` | `< 1.1.0` | `1.1.0` |

## How the vulnerability works

The sensitive output happens during cleanup, after authentication state has been written to disk. A workflow can therefore complete its visible upload or build task successfully and still expose a reusable token in the final log section. Looking only for a direct secret expression in `run` misses that lifecycle.

Select the buildalon package's patched release, inspect the post-job output of affected runs, and invalidate exposed authentication material where needed. The separate RageAgainstThePixel advisory describes a related implementation but has a different patched-version range; package identity matters when matching advisory facts.

## Documentation example

This simplified example is retained from the site’s earlier case study. It is not a complete checkout of the affected project or an exact copy of the advisory’s proof of concept. The result below applies only to this YAML.

<!-- sisakulint-case-example:start -->
```yaml
name: Vulnerable buildalon SteamCMD Setup

on:
  push:
    branches: [main]

jobs:
  deploy-workshop:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4

      # VULNERABLE: Versions < 1.1.0 log config.vdf in post-job
      - name: Setup SteamCMD
        uses: buildalon/setup-steamcmd@v1.0.0

      - name: Authenticate with Steam
        run: |
          steamcmd +login ${{ secrets.STEAM_USERNAME }} ${{ secrets.STEAM_PASSWORD }} +quit
```
<!-- sisakulint-case-example:end -->

## Reproduced result with v0.5.0 {#reproduced-result-with-v042}

This is an offline scan of the single example above, saved as `.github/workflows/example.yml` in an otherwise empty directory. No repository facts, external action files, acceptance file or network access were supplied.

```sh
sisakulint --root example-root --format json
```

| Reported kind | Certainty | Severity | Locations |
|---|---|---|---|
| [commit-sha]({{< ref "docs/rules/commit-sha.md" >}}) · `unpinned` | confirmed | high | 11:32, 15:40 |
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

The affected implementation is inside an action or reusable workflow. An offline scan of a caller does not read that external implementation. [secret-in-log]({{< ref "docs/rules/secret-in-log.md" >}}) may identify related visible patterns, but generic trigger, permission and tag findings are not detection of this advisory’s underlying defect.

The [known-vulnerable-actions]({{< ref "docs/rules/known-vulnerable-actions.md" >}}) rule is fact-dependent and is skipped by this default offline run. Use action/advisory facts or an online scan to evaluate version matches. A database match and a demonstrated exploit are different conclusions.

## Remediation

Update the matching action package, review affected logs and revoke exposed Steam authentication credentials. Use the package-specific version in the advisory table.

A rule appearing in a result does not imply an automatic fix is available. Consult the current rule page for its fix kinds and review requirements.

## Sources and reproducibility

- [Primary advisory](https://github.com/advisories/GHSA-mj96-mh85-r574)
- [v0.5.0 README](https://github.com/gh-intel/sisakulint/blob/v0.5.0/README.md) and [migration guide](https://github.com/gh-intel/sisakulint/blob/v0.5.0/MIGRATION.md)
- [Released secret-in-log implementation](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/secretinlog.go)
- [Released known-vulnerable-actions implementation](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/knownvulnerableactions.go)
- [Case-example methodology]({{< ref "docs/advisory/_index.md" >}}#reproducing-the-examples)
