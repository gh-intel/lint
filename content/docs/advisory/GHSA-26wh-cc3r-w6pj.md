---
title: "Workflow version action: partial-token logging"
weight: 2
---

# GHSA-26wh-cc3r-w6pj: Workflow version action: partial-token logging

## Advisory

When canonical/get-workflow-version-action fails with its github-token input set, its exception output can contain a truncated token. Masking of the complete token does not necessarily hide that partial value. The exposure window depends on how long the job and its token remain active.

The [GitHub Advisory Database record](https://github.com/advisories/GHSA-26wh-cc3r-w6pj) is the source for the affected versions and publication date below. Advisory severity is separate from sisakulint finding severity.

| Field | Advisory record |
|---|---|
| CVE | CVE-2025-31479 |
| Advisory severity | high |
| Database publication | 2025-04-02 |

| Package | Affected versions | First patched version in this range |
|---|---|---|
| `canonical/get-workflow-version-action` | `< 1.0.1` | `1.0.1` |

## How the vulnerability works

The error path is the important path in this case. A normal successful invocation can appear harmless while a failed request serializes credentials into an exception message. A mask registered for the original token cannot be assumed to recognize every substring, truncation or reformatted representation of that token.

Review the action version and its failure logging, then consider the audience and lifetime of the leaked value. A short-lived job token and a reusable supplied credential have different exposure windows. Changing the caller to avoid an explicit `echo` does not fix action-internal exception formatting; the affected action must be upgraded, and exposed credentials handled according to their actual scope and validity.

## Documentation example

This simplified example is retained from the site’s earlier case study. It is not a complete checkout of the affected project or an exact copy of the advisory’s proof of concept. The result below applies only to this YAML.

<!-- sisakulint-case-example:start -->
```yaml
name: Vulnerable Workflow Version Check

on:
  pull_request:

jobs:
  check-version:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4

      # VULNERABLE: Version < 1.0.1 may expose partial token in exceptions
      - name: Get Workflow Version
        uses: canonical/get-workflow-version-action@v1.0.0
        with:
          github-token: ${{ secrets.GITHUB_TOKEN }}
```
<!-- sisakulint-case-example:end -->

## Reproduced result with v0.5.0 {#reproduced-result-with-v042}

This is an offline scan of the single example above, saved as `.github/workflows/example.yml` in an otherwise empty directory. No repository facts, external action files, acceptance file or network access were supplied.

```sh
sisakulint --root example-root --format json
```

| Reported kind | Certainty | Severity | Locations |
|---|---|---|---|
| [commit-sha]({{< ref "docs/rules/commit-sha.md" >}}) · `unpinned` | confirmed | high | 10:32, 14:53 |
| [permissions]({{< ref "docs/rules/permissions.md" >}}) · `unwritten` | conditional | high | 8:5 |

Exit code: **3**. Locations are `line:column` in the displayed example. `conditional` requires an unanswered fact; `inconclusive` means the scanner did not establish whether the reported location has the vulnerability. Neither means a confirmed exploit.

The conditional results depend on these unanswered facts (JSON conditions from the report):

- `{"eq":true,"query":{"kind":"repo.default-token-write"}}`

### Quality results

| Reported kind | Certainty | Locations |
|---|---|---|
| [dependabot-github-actions]({{< ref "docs/rules/dependabot-github-actions.md" >}}) · `no-update-tool` | confirmed | 10:32 |

These have no security severity and set no exit-code bit in this run. The empty example directory contains no Dependabot or Renovate configuration, so update-tool findings describe that fixture, not the original project.

## Relationship to the advisory

The affected implementation is inside an action or reusable workflow. An offline scan of a caller does not read that external implementation. [secret-in-log]({{< ref "docs/rules/secret-in-log.md" >}}) may identify related visible patterns, but generic trigger, permission and tag findings are not detection of this advisory’s underlying defect.

The [known-vulnerable-actions]({{< ref "docs/rules/known-vulnerable-actions.md" >}}) rule is fact-dependent and is skipped by this default offline run. Use action/advisory facts or an online scan to evaluate version matches. A database match and a demonstrated exploit are different conclusions.

## Remediation

Review affected job logs and token use during the exposure window. Updating the action prevents the documented exception-handling bug; removing an unrelated permissions warning does not repair it.

A rule appearing in a result does not imply an automatic fix is available. Consult the current rule page for its fix kinds and review requirements.

## Sources and reproducibility

- [Primary advisory](https://github.com/advisories/GHSA-26wh-cc3r-w6pj)
- [v0.5.0 README](https://github.com/gh-intel/sisakulint/blob/v0.5.0/README.md) and [migration guide](https://github.com/gh-intel/sisakulint/blob/v0.5.0/MIGRATION.md)
- [Released secret-in-log implementation](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/secretinlog.go)
- [Released known-vulnerable-actions implementation](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/knownvulnerableactions.go)
- [Case-example methodology]({{< ref "docs/advisory/_index.md" >}}#reproducing-the-examples)
