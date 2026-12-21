---
title: "WIP Action: pull request title injection"
weight: 34
---

# GHSA-rg3q-prf8-qxmp: WIP Action: pull request title injection

## Advisory

The wip action inserted a pull request title into a run script. A crafted title could be interpreted as shell code within the action, even when the calling workflow contained no direct title interpolation.

The [GitHub Advisory Database record](https://github.com/advisories/GHSA-rg3q-prf8-qxmp) is the source for the affected versions and publication date below. Advisory severity is separate from sisakulint finding severity.

| Field | Advisory record |
|---|---|
| CVE | CVE-2023-30623 |
| Advisory severity | high |
| Database publication | 2023-04-24 |

| Package | Affected versions | First patched version in this range |
|---|---|---|
| `embano1/wip` | `< 2` | `2` |

## How the vulnerability works

A pull request title is controlled by its author and can change independently of the repository files. The affected action used that title in a generated shell program. A caller does not need to check out contributor code for this input channel to exist.

Upgrade the action and inspect any other title-processing automation. Prefix checks such as recognizing a work-in-progress marker do not turn the remainder of the title into trusted shell text. Read it as data, apply the intended title test, and keep notification or status-update credentials scoped to that operation.

## Documentation example

This simplified example is retained from the site’s earlier case study. It is not a complete checkout of the affected project or an exact copy of the advisory’s proof of concept. The result below applies only to this YAML.

<!-- sisakulint-case-example:start -->
```yaml
on:
  pull_request:
    types: [opened, edited, synchronize]

jobs:
  check-wip:
    runs-on: ubuntu-latest

    steps:
      - name: Check WIP status
        run: |
          # PR title directly interpolated - vulnerable!
          PR_TITLE="${{ github.event.pull_request.title }}"
          echo "Checking PR title: $PR_TITLE"

          if echo "$PR_TITLE" | grep -i "wip"; then
            echo "This is a WIP PR"
            exit 1
          fi

      - name: Update PR label
        run: |
          # Also vulnerable in gh command
          gh pr edit ${{ github.event.pull_request.number }} \
            --add-label "status: ${{ github.event.pull_request.title }}"
        env:
          GH_TOKEN: ${{ secrets.GITHUB_TOKEN }}
```
<!-- sisakulint-case-example:end -->

## Reproduced result with v0.4.5 {#reproduced-result-with-v042}

This is an offline scan of the single example above, saved as `.github/workflows/example.yml` in an otherwise empty directory. No repository facts, external action files, acceptance file or network access were supplied.

```sh
sisakulint --root example-root --format json
```

| Reported kind | Certainty | Severity | Locations |
|---|---|---|---|
| [permissions]({{< ref "docs/rules/permissions.md" >}}) · `unwritten` | conditional | high | 7:5 |

Exit code: **2**. Locations are `line:column` in the displayed example. `conditional` requires an unanswered fact; `inconclusive` means the scanner did not establish whether the reported location has the vulnerability. Neither means a confirmed exploit.

The conditional results depend on these unanswered facts (JSON conditions from the report):

- `{"eq":true,"query":{"kind":"repo.default-token-write"}}`

## Relationship to the advisory

The affected implementation is inside an action or reusable workflow. An offline scan of a caller does not read that external implementation. [code-injection]({{< ref "docs/rules/code-injection.md" >}}) may identify related visible patterns, but generic trigger, permission and tag findings are not detection of this advisory’s underlying defect.

The [known-vulnerable-actions]({{< ref "docs/rules/known-vulnerable-actions.md" >}}) rule is fact-dependent and is skipped by this default offline run. Use action/advisory facts or an online scan to evaluate version matches. A database match and a demonstrated exploit are different conclusions.

## Remediation

Use a patched release of the affected package listed above, then review the actual workflow and action inputs. Where attacker text is needed as data, pass it through an appropriate data interface rather than inserting it into shell or JavaScript source. Review the action’s implementation as well as the caller.

A rule appearing in a result does not imply an automatic fix is available. Consult the current rule page for its fix kinds and review requirements.

## Sources and reproducibility

- [Primary advisory](https://github.com/advisories/GHSA-rg3q-prf8-qxmp)
- [v0.4.5 README](https://github.com/gh-intel/sisakulint/blob/v0.4.5/README.md) and [migration guide](https://github.com/gh-intel/sisakulint/blob/v0.4.5/MIGRATION.md)
- [Released code-injection implementation](https://github.com/gh-intel/sisakulint/blob/v0.4.5/actions/rules/codeinjection.go)
- [Released known-vulnerable-actions implementation](https://github.com/gh-intel/sisakulint/blob/v0.4.5/actions/rules/knownvulnerableactions.go)
- [Case-example methodology]({{< ref "docs/advisory/_index.md" >}}#reproducing-the-examples)
