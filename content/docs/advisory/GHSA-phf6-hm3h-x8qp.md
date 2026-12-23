---
title: "Cromwell: comment text in a shell condition"
weight: 31
---

# GHSA-phf6-hm3h-x8qp: Cromwell: comment text in a shell condition

## Advisory

Cromwell’s scalafmt workflow interpolated an issue comment into a shell condition. Matching a trigger word in the comment did not prevent the comment from being parsed as code, and the workflow exposed privileged credentials.

The [GitHub Advisory Database record](https://github.com/advisories/GHSA-phf6-hm3h-x8qp) is the source for the affected versions and publication date below. Advisory severity is separate from sisakulint finding severity.

| Field | Advisory record |
|---|---|
| CVE | Not assigned in the record |
| Advisory severity | critical |
| Database publication | 2025-05-28 |

| Package | Affected versions | First patched version in this range |
|---|---|---|
| `broadinstitute/cromwell` | `>= 87, < 90` | `90` |

## How the vulnerability works

A filter such as “the comment contains the formatting command” limits when the job runs, but does not constrain all remaining bytes of that comment. If the entire comment is then inserted into a Bash expression, parsing occurs before the intended string comparison can protect the operation.

Keep command recognition in a data parser and authorize the actor separately from parsing the command. For a shell consumer, pass comment text through a quoted environment variable and avoid evaluating it again. Review custom tokens as well as `GITHUB_TOKEN`: lowering the latter's permissions does not reduce the scope of an independent credential already passed to the job.

## Documentation example

This simplified example is retained from the site’s earlier case study. It is not a complete checkout of the affected project or an exact copy of the advisory’s proof of concept. The result below applies only to this YAML.

<!-- sisakulint-case-example:start -->
```yaml
name: Vulnerable ScalaFmt Fix

on:
  issue_comment:
    types: [created]

permissions:
  actions: write
  contents: write
  deployments: write
  issues: write
  pull-requests: write

jobs:
  scalafmt:
    if: github.event.issue.pull_request
    runs-on: ubuntu-latest
    steps:
      - name: Check for ScalaFmt Comment
        run: |
          # VULNERABLE: Direct interpolation allows command injection
          if [[ "${{ github.event.comment.body }}" == *"scalafmt"* ]]; then
            echo "Running scalafmt"
          fi
        env:
          GITHUB_TOKEN: ${{ secrets.GITHUB_TOKEN }}
          BROADBOT_TOKEN: ${{ secrets.BROADBOT_GITHUB_TOKEN }}
```
<!-- sisakulint-case-example:end -->

## Reproduced result with v0.5.0 {#reproduced-result-with-v042}

This is an offline scan of the single example above, saved as `.github/workflows/example.yml` in an otherwise empty directory. No repository facts, external action files, acceptance file or network access were supplied.

```sh
sisakulint --root example-root --format json
```

| Reported kind | Certainty | Severity | Locations |
|---|---|---|---|
| [code-injection]({{< ref "docs/rules/code-injection.md" >}}) · `controlled` | confirmed | critical | 22:22 |
| [dangerous-triggers]({{< ref "docs/rules/dangerous-triggers.md" >}}) · `secrets` | confirmed | high | 16:5 |
| [dangerous-triggers]({{< ref "docs/rules/dangerous-triggers.md" >}}) · `token-write` | confirmed | high | 16:5 |

Exit code: **1**. Locations are `line:column` in the displayed example. `conditional` requires an unanswered fact; `inconclusive` means the scanner did not establish whether the reported location has the vulnerability. Neither means a confirmed exploit.

## Relationship to the advisory

[code-injection]({{< ref "docs/rules/code-injection.md" >}}), [dangerous-triggers]({{< ref "docs/rules/dangerous-triggers.md" >}}) apply to the displayed script and trigger. The result records the scanner’s finding certainty and permissions assumptions; an unrelated tag or permissions warning is not evidence of the injection itself.

The [known-vulnerable-actions]({{< ref "docs/rules/known-vulnerable-actions.md" >}}) rule is fact-dependent and is skipped by this default offline run. Use action/advisory facts or an online scan to evaluate version matches. A database match and a demonstrated exploit are different conclusions.

## Remediation

Use the corrected workflow, keep comment text outside shell source, and limit the credentials available to the job. A string-matching condition is not an authorization check.

A rule appearing in a result does not imply an automatic fix is available. Consult the current rule page for its fix kinds and review requirements.

## Sources and reproducibility

- [Primary advisory](https://github.com/advisories/GHSA-phf6-hm3h-x8qp)
- [v0.5.0 README](https://github.com/gh-intel/sisakulint/blob/v0.5.0/README.md) and [migration guide](https://github.com/gh-intel/sisakulint/blob/v0.5.0/MIGRATION.md)
- [Released code-injection implementation](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/codeinjection.go)
- [Released dangerous-triggers implementation](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/dangeroustriggers.go)
- [Released known-vulnerable-actions implementation](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/knownvulnerableactions.go)
- [Case-example methodology]({{< ref "docs/advisory/_index.md" >}}#reproducing-the-examples)
