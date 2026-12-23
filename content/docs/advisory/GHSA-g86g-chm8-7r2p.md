---
title: "Check Spelling: symlink token exposure"
weight: 20
---

# GHSA-g86g-chm8-7r2p: Check Spelling: symlink token exposure

## Advisory

A crafted pull request could use a symlink to expose a token through check-spelling when run in a privileged context. The advisory includes affected copies of the workflow on non-default branches.

The [GitHub Advisory Database record](https://github.com/advisories/GHSA-g86g-chm8-7r2p) is the source for the affected versions and publication date below. Advisory severity is separate from sisakulint finding severity.

| Field | Advisory record |
|---|---|
| CVE | CVE-2021-32724 |
| Advisory severity | critical |
| Database publication | 2022-07-29 |

| Package | Affected versions | First patched version in this range |
|---|---|---|
| `check-spelling/check-spelling` | `< 0.0.19` | `0.0.19` |

## How the vulnerability works

A path in a pull request need not refer to an ordinary file. A symlink can redirect file access to a location the automation did not intend to expose. In a privileged run, treating all checked-out paths as passive spelling input can turn filesystem access into a token-disclosure channel.

Upgrade the action and review how untrusted repository files are opened. The advisory also requires looking beyond the default branch: a fixed workflow there does not repair vulnerable copies that remain runnable on other branches. File-boundary checks, branch reachability and token permissions each address a different part of the attack.

## Documentation example

This simplified example is retained from the site’s earlier case study. It is not a complete checkout of the affected project or an exact copy of the advisory’s proof of concept. The result below applies only to this YAML.

<!-- sisakulint-case-example:start -->
```yaml
name: Vulnerable Check Spelling

on:
  pull_request_target:  # DANGEROUS: Write permissions
  schedule:
    - cron: '0 0 * * *'

jobs:
  spelling:
    runs-on: ubuntu-latest
    steps:
      # VULNERABLE: Checking out untrusted code in privileged context
      - name: Checkout PR
        uses: actions/checkout@v4
        # No explicit ref = checks out PR head with write token access

      # VULNERABLE: v0.0.18 or earlier processes symlinks unsafely
      - name: Check Spelling
        uses: check-spelling/check-spelling@v0.0.18
        with:
          suppress_push_for_open_pull_requests: 1
```
<!-- sisakulint-case-example:end -->

## Reproduced result with v0.5.0 {#reproduced-result-with-v042}

This is an offline scan of the single example above, saved as `.github/workflows/example.yml` in an otherwise empty directory. No repository facts, external action files, acceptance file or network access were supplied.

```sh
sisakulint --root example-root --format json
```

| Reported kind | Certainty | Severity | Locations |
|---|---|---|---|
| [commit-sha]({{< ref "docs/rules/commit-sha.md" >}}) · `unpinned` | confirmed | high | 14:32, 19:45 |
| [dangerous-triggers]({{< ref "docs/rules/dangerous-triggers.md" >}}) · `token-write` | conditional | high | 10:5 |
| [permissions]({{< ref "docs/rules/permissions.md" >}}) · `unwritten` | conditional | high | 10:5 |

Exit code: **3**. Locations are `line:column` in the displayed example. `conditional` requires an unanswered fact; `inconclusive` means the scanner did not establish whether the reported location has the vulnerability. Neither means a confirmed exploit.

The conditional results depend on these unanswered facts (JSON conditions from the report):

- `{"eq":true,"query":{"kind":"repo.default-token-write"}}`

### Quality results

| Reported kind | Certainty | Locations |
|---|---|---|
| [dependabot-github-actions]({{< ref "docs/rules/dependabot-github-actions.md" >}}) · `no-update-tool` | confirmed | 14:32 |

These have no security severity and set no exit-code bit in this run. The empty example directory contains no Dependabot or Renovate configuration, so update-tool findings describe that fixture, not the original project.

## Relationship to the advisory

The affected implementation is inside an action or reusable workflow. An offline scan of a caller does not read that external implementation. [untrusted-checkout]({{< ref "docs/rules/untrusted-checkout.md" >}}), [dangerous-triggers]({{< ref "docs/rules/dangerous-triggers.md" >}}) may identify related visible patterns, but generic trigger, permission and tag findings are not detection of this advisory’s underlying defect.

The [known-vulnerable-actions]({{< ref "docs/rules/known-vulnerable-actions.md" >}}) rule is fact-dependent and is skipped by this default offline run. Use action/advisory facts or an online scan to evaluate version matches. A database match and a demonstrated exploit are different conclusions.

## Remediation

Apply the action/workflow fix to every affected branch, and review exposed credentials. Read-only token settings can reduce impact, but they do not justify calling an arbitrary pull_request_target workflow safe.

A rule appearing in a result does not imply an automatic fix is available. Consult the current rule page for its fix kinds and review requirements.

## Sources and reproducibility

- [Primary advisory](https://github.com/advisories/GHSA-g86g-chm8-7r2p)
- [v0.5.0 README](https://github.com/gh-intel/sisakulint/blob/v0.5.0/README.md) and [migration guide](https://github.com/gh-intel/sisakulint/blob/v0.5.0/MIGRATION.md)
- [Released untrusted-checkout implementation](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/untrustedcheckout.go)
- [Released dangerous-triggers implementation](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/dangeroustriggers.go)
- [Released known-vulnerable-actions implementation](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/knownvulnerableactions.go)
- [Case-example methodology]({{< ref "docs/advisory/_index.md" >}}#reproducing-the-examples)
