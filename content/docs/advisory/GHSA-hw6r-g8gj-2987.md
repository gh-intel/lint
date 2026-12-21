---
title: "PyTorch filter action: upstream branch injection"
weight: 24
---

# GHSA-hw6r-g8gj-2987: PyTorch filter action: upstream branch injection

## Advisory

The filter-test-configs action inserted workflow_run.head_branch into a shell command. A branch name controlled through a triggering pull request could execute code with the consuming workflow’s privileges.

The [GitHub Advisory Database record](https://github.com/advisories/GHSA-hw6r-g8gj-2987) is the source for the affected versions and publication date below. Advisory severity is separate from sisakulint finding severity.

| Field | Advisory record |
|---|---|
| CVE | Not assigned in the record |
| Advisory severity | medium |
| Database publication | 2023-08-30 |

| Package | Affected versions | First patched version in this range |
|---|---|---|
| `https://github.com/pytorch/pytorch/.github/actions/filter-test-configs` | `< 2.0.1` | Not listed; consult the advisory |

## How the vulnerability works

The downstream event carries metadata about an upstream workflow. `workflow_run.head_branch` is therefore not automatically trusted merely because the consuming workflow is stored on the default branch. The filter action turns that branch text into shell source in a job with a different trust context.

Trace the upstream trigger and then inspect the action's own `run` blocks. A successful upstream result is not a sanitizer for its branch name. Keep that value in a data channel, and review which downstream operations actually need elevated permissions.

## Documentation example

This simplified example is retained from the site’s earlier case study. It is not a complete checkout of the affected project or an exact copy of the advisory’s proof of concept. The result below applies only to this YAML.

<!-- sisakulint-case-example:start -->
```yaml
on:
  workflow_run:
    workflows: ["CI"]
    types: [completed]

jobs:
  process:
    runs-on: ubuntu-latest
    steps:
      - name: Checkout branch
        run: |
          git checkout --branch "${{ github.event.workflow_run.head_branch }}"

      - name: Process results
        run: |
          echo "Branch: ${{ github.event.workflow_run.head_branch }}"
```
<!-- sisakulint-case-example:end -->

## Reproduced result with v0.4.5 {#reproduced-result-with-v042}

This is an offline scan of the single example above, saved as `.github/workflows/example.yml` in an otherwise empty directory. No repository facts, external action files, acceptance file or network access were supplied.

```sh
sisakulint --root example-root --format json
```

| Reported kind | Certainty | Severity | Locations |
|---|---|---|---|
| [code-injection]({{< ref "docs/rules/code-injection.md" >}}) · `controlled` | confirmed | critical | 16:29, 12:38 |
| [dangerous-triggers]({{< ref "docs/rules/dangerous-triggers.md" >}}) · `token-write` | conditional | high | 8:5 |
| [permissions]({{< ref "docs/rules/permissions.md" >}}) · `unwritten` | conditional | high | 8:5 |

Exit code: **3**. Locations are `line:column` in the displayed example. `conditional` requires an unanswered fact; `inconclusive` means the scanner did not establish whether the reported location has the vulnerability. Neither means a confirmed exploit.

The conditional results depend on these unanswered facts (JSON conditions from the report):

- `{"eq":true,"query":{"kind":"repo.default-token-write"}}`

## Relationship to the advisory

The affected implementation is inside an action or reusable workflow. An offline scan of a caller does not read that external implementation. [code-injection]({{< ref "docs/rules/code-injection.md" >}}) may identify related visible patterns, but generic trigger, permission and tag findings are not detection of this advisory’s underlying defect.

The [known-vulnerable-actions]({{< ref "docs/rules/known-vulnerable-actions.md" >}}) rule is fact-dependent and is skipped by this default offline run. Use action/advisory facts or an online scan to evaluate version matches. A database match and a demonstrated exploit are different conclusions.

The package identifier in this record is URL-shaped. See the released [URL-package limitation example](https://github.com/gh-intel/sisakulint/blob/v0.4.5/actions/rules/examples/undetected/known-vulnerable-actions/url-package.yml); do not assume this record is covered by a version match.

## Remediation

Use the fixed implementation linked by the advisory. The advisory package name is a URL containing an action subdirectory, so check the known-vulnerable-actions URL-package limitation instead of assuming every database record is matched.

A rule appearing in a result does not imply an automatic fix is available. Consult the current rule page for its fix kinds and review requirements.

## Sources and reproducibility

- [Primary advisory](https://github.com/advisories/GHSA-hw6r-g8gj-2987)
- [v0.4.5 README](https://github.com/gh-intel/sisakulint/blob/v0.4.5/README.md) and [migration guide](https://github.com/gh-intel/sisakulint/blob/v0.4.5/MIGRATION.md)
- [Released code-injection implementation](https://github.com/gh-intel/sisakulint/blob/v0.4.5/actions/rules/codeinjection.go)
- [Released known-vulnerable-actions implementation](https://github.com/gh-intel/sisakulint/blob/v0.4.5/actions/rules/knownvulnerableactions.go)
- [Case-example methodology]({{< ref "docs/advisory/_index.md" >}}#reproducing-the-examples)
