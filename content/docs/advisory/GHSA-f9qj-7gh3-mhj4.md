---
title: "Terraform workflow: plan output in JavaScript"
weight: 18
---

# GHSA-f9qj-7gh3-mhj4: Terraform workflow: plan output in JavaScript

## Advisory

The run-terraform reusable workflow processed attacker-influenced Terraform plan output in a JavaScript context. A malicious pull request could turn that data into executable JavaScript.

The [GitHub Advisory Database record](https://github.com/advisories/GHSA-f9qj-7gh3-mhj4) is the source for the affected versions and publication date below. Advisory severity is separate from sisakulint finding severity.

| Field | Advisory record |
|---|---|
| CVE | CVE-2022-39326 |
| Advisory severity | high |
| Database publication | 2022-10-19 |

| Package | Affected versions | First patched version in this range |
|---|---|---|
| `kartverket/github-workflows` | `< 2.7.5` | `2.7.5` |

## How the vulnerability works

Terraform output can contain text influenced by a pull request. A reporting step that embeds that output in a JavaScript program creates a second interpretation stage after planning. The fact that the plan command already completed does not make its textual result safe to parse as source code.

Keep the plan as data when posting a comment or constructing a report. Read it from a file or environment value and pass it to an API without `eval`, template-source construction or another interpreter. Also review the privileges of the planning job itself: repairing the report-generation sink does not establish that arbitrary Terraform evaluation is safe in a privileged job.

## Documentation example

This simplified example is retained from the site’s earlier case study. It is not a complete checkout of the affected project or an exact copy of the advisory’s proof of concept. The result below applies only to this YAML.

<!-- sisakulint-case-example:start -->
```yaml
on:
  pull_request_target:
    types: [opened, synchronize]

jobs:
  terraform-plan:
    runs-on: ubuntu-latest
    permissions:
      contents: read
      pull-requests: write
    steps:
      - uses: actions/checkout@v4
        with:
          ref: ${{ github.event.pull_request.head.sha }}

      - name: Setup Terraform
        uses: hashicorp/setup-terraform@v3

      - name: Terraform Plan
        run: |
          # Vulnerable: PR title/body used directly in command
          PR_TITLE="${{ github.event.pull_request.title }}"
          PR_BODY="${{ github.event.pull_request.body }}"

          # Command injection via -var parameter
          terraform plan -var="comment=$PR_TITLE" -out=tfplan

          echo "Planning changes for: $PR_TITLE"

      - name: Comment on PR
        run: |
          # Vulnerable: PR content used in output
          PLAN_OUTPUT=$(terraform show -no-color tfplan)
          COMMENT="## Terraform Plan\n\nPR: ${{ github.event.pull_request.title }}\n\n$PLAN_OUTPUT"
          echo "$COMMENT"
```
<!-- sisakulint-case-example:end -->

## Reproduced result with v0.5.0 {#reproduced-result-with-v042}

This is an offline scan of the single example above, saved as `.github/workflows/example.yml` in an otherwise empty directory. No repository facts, external action files, acceptance file or network access were supplied.

```sh
sisakulint --root example-root --format json
```

| Reported kind | Certainty | Severity | Locations |
|---|---|---|---|
| [code-injection]({{< ref "docs/rules/code-injection.md" >}}) · `controlled` | conditional | critical | 23:24, 22:25, 34:49 |
| [commit-sha]({{< ref "docs/rules/commit-sha.md" >}}) · `unpinned` | confirmed | high | 12:32, 17:41 |
| [dangerous-triggers]({{< ref "docs/rules/dangerous-triggers.md" >}}) · `token-write` | conditional | high | 7:5 |

Exit code: **3**. Locations are `line:column` in the displayed example. `conditional` requires an unanswered fact; `inconclusive` means the scanner did not establish whether the reported location has the vulnerability. Neither means a confirmed exploit.

The conditional results depend on these unanswered facts (JSON conditions from the report):

- `{"eq":true,"query":{"input_path":".github/workflows/example.yml","kind":"repo.pull-request-target-allowed"}}`

### Quality results

| Reported kind | Certainty | Locations |
|---|---|---|
| [dependabot-github-actions]({{< ref "docs/rules/dependabot-github-actions.md" >}}) · `no-update-tool` | confirmed | 12:32 |

These have no security severity and set no exit-code bit in this run. The empty example directory contains no Dependabot or Renovate configuration, so update-tool findings describe that fixture, not the original project.

## Relationship to the advisory

[code-injection]({{< ref "docs/rules/code-injection.md" >}}) reports direct source interpolation it can analyze. An unknown third-party action output can instead be inconclusive (the `step-output-remote-action` form). The scanner must not be described as proving every producer-to-consumer taint path.

The [known-vulnerable-actions]({{< ref "docs/rules/known-vulnerable-actions.md" >}}) rule is fact-dependent and is skipped by this default offline run. Use action/advisory facts or an online scan to evaluate version matches. A database match and a demonstrated exploit are different conclusions.

## Remediation

Upgrade the reusable workflow. Keep plan output as data instead of inserting it into JavaScript source; inspect both the producer of the output and the consuming github-script step.

A rule appearing in a result does not imply an automatic fix is available. Consult the current rule page for its fix kinds and review requirements.

## Sources and reproducibility

- [Primary advisory](https://github.com/advisories/GHSA-f9qj-7gh3-mhj4)
- [v0.5.0 README](https://github.com/gh-intel/sisakulint/blob/v0.5.0/README.md) and [migration guide](https://github.com/gh-intel/sisakulint/blob/v0.5.0/MIGRATION.md)
- [Released code-injection implementation](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/codeinjection.go)
- [Released known-vulnerable-actions implementation](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/knownvulnerableactions.go)
- [Case-example methodology]({{< ref "docs/advisory/_index.md" >}}#reproducing-the-examples)
