---
title: "Ultralytics Actions: privileged branch injection"
weight: 12
---

# GHSA-7x29-qqmq-v6qc: Ultralytics Actions: privileged branch injection

## Advisory

The Ultralytics composite action interpolated pull request branch names into run steps. A crafted branch name could execute commands when a caller ran the action in a privileged pull_request_target context.

The [GitHub Advisory Database record](https://github.com/advisories/GHSA-7x29-qqmq-v6qc) is the source for the affected versions and publication date below. Advisory severity is separate from sisakulint finding severity.

| Field | Advisory record |
|---|---|
| CVE | Not assigned in the record |
| Advisory severity | high |
| Database publication | 2024-08-14 |

| Package | Affected versions | First patched version in this range |
|---|---|---|
| `ultralytics/actions` | `<= 0.0.2` | `0.0.3` |

## How the vulnerability works

The calling workflow may contain only a `uses` step while the vulnerable shell program lives inside the composite action. A `pull_request_target` caller can therefore bring contributor-controlled branch text into code that runs with the base repository's privileges without visibly interpolating that text in its own `run` blocks.

Inspect both the call site and the selected action revision. Updating the action removes its known interpolation defect; reviewing the caller determines which inputs and credentials it supplies. Offline analysis of the caller alone cannot substitute for reading a remote action definition, and a pinned vulnerable revision remains vulnerable.

## Documentation example

This simplified example is retained from the site’s earlier case study. It is not a complete checkout of the affected project or an exact copy of the advisory’s proof of concept. The result below applies only to this YAML.

<!-- sisakulint-case-example:start -->
```yaml
on:
  pull_request_target:
    types: [opened, synchronize]

jobs:
  process-pr:
    runs-on: ubuntu-latest
    permissions:
      contents: write
      pull-requests: write

    steps:
      - name: Process branch name
        run: |
          # Direct interpolation in echo command - vulnerable!
          echo "Processing branch: ${{ github.head_ref }}"
          echo "${{ github.head_ref }}" > branch.txt

      - name: Create summary
        run: |
          # Also vulnerable in GITHUB_STEP_SUMMARY
          echo "## PR from branch ${{ github.head_ref }}" >> $GITHUB_STEP_SUMMARY
```
<!-- sisakulint-case-example:end -->

## Reproduced result with v0.5.0 {#reproduced-result-with-v042}

This is an offline scan of the single example above, saved as `.github/workflows/example.yml` in an otherwise empty directory. No repository facts, external action files, acceptance file or network access were supplied.

```sh
sisakulint --root example-root --format json
```

| Reported kind | Certainty | Severity | Locations |
|---|---|---|---|
| [code-injection]({{< ref "docs/rules/code-injection.md" >}}) · `controlled` | conditional | critical | 17:21, 22:39, 16:40 |
| [dangerous-triggers]({{< ref "docs/rules/dangerous-triggers.md" >}}) · `token-write` | conditional | high | 7:5 |

Exit code: **2**. Locations are `line:column` in the displayed example. `conditional` requires an unanswered fact; `inconclusive` means the scanner did not establish whether the reported location has the vulnerability. Neither means a confirmed exploit.

The conditional results depend on these unanswered facts (JSON conditions from the report):

- `{"eq":true,"query":{"input_path":".github/workflows/example.yml","kind":"repo.pull-request-target-allowed"}}`

## Relationship to the advisory

The affected implementation is inside an action or reusable workflow. An offline scan of a caller does not read that external implementation. [code-injection]({{< ref "docs/rules/code-injection.md" >}}) may identify related visible patterns, but generic trigger, permission and tag findings are not detection of this advisory’s underlying defect.

The [known-vulnerable-actions]({{< ref "docs/rules/known-vulnerable-actions.md" >}}) rule is fact-dependent and is skipped by this default offline run. Use action/advisory facts or an online scan to evaluate version matches. A database match and a demonstrated exploit are different conclusions.

## Remediation

Use a patched release of the affected package listed above, then review the actual workflow and action inputs. Where attacker text is needed as data, pass it through an appropriate data interface rather than inserting it into shell or JavaScript source. Review the action’s implementation as well as the caller.

A rule appearing in a result does not imply an automatic fix is available. Consult the current rule page for its fix kinds and review requirements.

## Sources and reproducibility

- [Primary advisory](https://github.com/advisories/GHSA-7x29-qqmq-v6qc)
- [v0.5.0 README](https://github.com/gh-intel/sisakulint/blob/v0.5.0/README.md) and [migration guide](https://github.com/gh-intel/sisakulint/blob/v0.5.0/MIGRATION.md)
- [Released code-injection implementation](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/codeinjection.go)
- [Released known-vulnerable-actions implementation](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/knownvulnerableactions.go)
- [Case-example methodology]({{< ref "docs/advisory/_index.md" >}}#reproducing-the-examples)
