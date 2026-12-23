---
title: "dependency-review-settings"
weight: 105
---

# `dependency-review-settings`

**Quality rule**

A step of actions/dependency-review-action turns off a check of the action, or asks for a pull request comment that the GITHUB_TOKEN of the job cannot write.

This page follows the [Rule declaration](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/dependencyreviewsettings.go) and its released registry. [All current rules and reference version]({{< ref "docs/rules/_index.md" >}}).

<!-- sisakulint-rule-lesson:start -->

## Understand the problem

A dependency-review step is only useful for the checks its inputs enable and the policy they enforce. A step can run successfully while vulnerability checking is disabled or results are reduced to warnings. Other combinations ask the action to comment without giving the token permission to do so.

### Follow the example

The example sets `vulnerability-check: false`. A green job containing this action should not be read as evidence that newly introduced dependency vulnerabilities were checked. The rule reports the setting that changes the intended protection, rather than inspecting all dependencies itself.

The following YAML is an analysis example adapted from the released fixtures. Its action references, sample files, and supplied facts illustrate the rule; they are not a deployment recipe.

```yaml
on: pull_request
permissions: {contents: read}
jobs:
  review:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/dependency-review-action@v4
        with:
          vulnerability-check: false
```

### Change the relevant boundary

Enable the checks required by your repository's policy and configure the supported failure thresholds. The comparison uses the Boolean `true` for vulnerability checking. If license review or PR comments are also required, configure their policy, and for PR comments give the job `pull-requests: write` explicitly; changing an unrelated input does not re-enable the vulnerability check.

```yaml
on: pull_request
permissions: {contents: read}
jobs:
  review:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/dependency-review-action@v4
        with:
          vulnerability-check: true
```

### Read the result in context

An invalid input that makes the action fail is not a useful remediation even if it avoids this particular disabled-check finding. The example therefore uses a valid enabled value. This quality rule has no automatic fix because the desired policy and operational behavior require a repository-level decision.

| Input | Selected-rule result | Exit status |
|---|---|---|
| Problem example | `dependency-review-settings.vulnerability-check-off` (1 quality confirmed) | `0` |
| Comparison example | No finding from this selected rule | `0` |

These results were reproduced with the official **v0.5.0** binary, selecting only this rule and using the corresponding fixture facts. No workflow command was executed. A zero result for the comparison is scoped to this rule and these facts; other rules can still report findings. Quality findings do not set security exit bits.

[Problem source](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-positive/dependency-review-settings/vulnerability-check-off.yml) · [Problem facts](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-positive/dependency-review-settings/vulnerability-check-off.facts.json) · [Comparison source](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-negative/dependency-review-settings/vulnerability-check-off.yml) · [Comparison facts](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-negative/dependency-review-settings/vulnerability-check-off.facts.json). The sources retain the fixture authors’ situation and expected-behavior notes. The displayed comparisons include focused editorial changes where a test counterexample alone would not provide a useful remedy.

To inspect the problem fixture, save its source and fact file in one directory and run:

```bash
sisakulint --root . --rule dependency-review-settings \
  --facts vulnerability-check-off.facts.json \
  vulnerability-check-off.yml
```

**Related checks:** [permissions]({{< ref "docs/rules/permissions.md" >}}) · [known-vulnerable-actions]({{< ref "docs/rules/known-vulnerable-actions.md" >}}).

<!-- sisakulint-rule-lesson:end -->

## Scope and selection

| Property | Behavior |
|---|---|
| Rule ID | `dependency-review-settings` |
| Inputs | workflow files |
| Default selection | `always` |

Runs in the default selection unless `--skip-rule` excludes it.

This is a reliability or maintainability rule. Its findings appear in `quality_findings`. They have no security severity or CVSS, and set no exit-code bit unless `--fail-on-quality dependency-review-settings` names the rule, which adds 32 to the exit code when it reports a finding.

**Expected state:** The step checks vulnerabilities and the license policy written for the step, fails when a check finds a problem, and asks for a comment only when the job has pull-requests: write.

## Findings and remedies

The detection text below is the release registry’s template. Braced names stand for report arguments; it is not an example of scan output.

### `dependency-review-settings.comment-without-permission`

```text
the step asks to write the summary of the dependency review as a comment on the pull request, but the GITHUB_TOKEN of the job is not given pull-requests: write
```

**Consequence:** The comment is not written: the step warns and succeeds.

**Remedy:** Give the job pull-requests: write, or set comment-summary-in-pr to never.

**Facts used by this finding kind:** `repo.default-token-write`.

[Finding fixture](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-positive/dependency-review-settings/comment-without-permission.yml) · [Counterexample fixture](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-negative/dependency-review-settings/comment-without-permission.yml).

### `dependency-review-settings.license-policy-off`

```text
license-check is false, so the license policy written is not checked
```

**Consequence:** Dependencies with a denied license, or with a license that is not in the allowed list, pass the review.

**Remedy:** Remove license-check: false, or remove the license policy.

[Finding fixture](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-positive/dependency-review-settings/license-policy-off.yml) · [Counterexample fixture](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-negative/dependency-review-settings/license-policy-off.yml).

### `dependency-review-settings.vulnerability-check-off`

```text
vulnerability-check is false
```

**Consequence:** Dependencies with known vulnerabilities pass the review.

**Remedy:** Remove vulnerability-check: false.

[Finding fixture](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-positive/dependency-review-settings/vulnerability-check-off.yml) · [Counterexample fixture](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-negative/dependency-review-settings/vulnerability-check-off.yml).

### `dependency-review-settings.warn-only`

```text
warn-only is true
```

**Consequence:** Vulnerabilities and license violations only warn: the step succeeds, and a required check does not stop the pull request.

**Remedy:** Remove warn-only: true; fail-on-severity sets the lowest severity that fails the step.

[Finding fixture](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-positive/dependency-review-settings/warn-only.yml) · [Counterexample fixture](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-negative/dependency-review-settings/warn-only.yml).

## Automatic fixes

This rule declares **no automatic fix**. Follow the remedy for the finding and review the workflow’s behavior after changing it.

## Coverage and uncertainty

These declarations are part of the rule, not exceptions to ignore. An undetected form produces no finding of the stated kind. An inconclusive result identifies a place the analysis could not decide. A false-positive form describes a known case where the reported consequence does not occur.

### Undetected forms

The registry explains why each form does not produce the finding kinds listed. `no-added-gain` concerns this rule’s threat; it is not a general safe-workflow verdict. Forms marked `todo` or `limitation` can still have the reported consequence.

{{< details "4 declared undetected forms" >}}

- **`config-file`** — A setting written in the file that config-file names; the with of the step overrides the file, and the rule does not read the file. Applies to all finding kinds of this rule. Registry status: `todo`; requires `repo-file`, `fact`.
- **`expression-value`** — A value of the with written as a ${{ }}, whose result is known only when the workflow runs. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`fork-pull-request`** — A comment asked for with pull-requests: write, in the run of a pull request from a fork; GitHub can give such a run a GITHUB_TOKEN that only reads, and then the step cannot write the comment. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.
- **`remote-callee`** — A job or a step inside a reusable workflow of another repository (uses: owner/repo/.github/workflows/&lt;file&gt;@&lt;ref&gt;) whose content the fact workflow.definition does not give. For every rule: a run that does not ask the fact (a run without --online and without the answer in --facts). For a quality rule, also: a run where the linter asked the fact and got no answer (an answer of unknown: the GitHub API did not give the file), and a call deeper than the 3 levels of reusable workflows that the linter reads, for which the linter does not ask the fact. The rule reads a reusable workflow of another repository only from the answer of workflow.definition. For a rule that is not a quality rule (a rule with a threat), the last two forms are the inconclusive kind remote-callee-unknown, not this form. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.

{{< /details >}}

### Known false-positive forms

A fact listed for a form can remove that finding when the answer rules out its consequence.

{{< details "1 declared known false-positive forms" >}}

- **`old-version`** — A version of the action that does not read the input: warn-only before v4.1.0, comment-summary-in-pr before v3.0.4, vulnerability-check and license-check before v3.0.0. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.

{{< /details >}}

## Inspect this rule

With `sisakulint` on `PATH`:

```bash
sisakulint --explain dependency-review-settings
sisakulint --root . --rule dependency-review-settings --format json
sisakulint --examples=dependency-review-settings --html dependency-review-settings-examples.html
```

The first command prints the complete rule contract. The second runs only this rule on the current repository. The third renders the release’s embedded examples using each example’s own fact answers. When a repository fact is needed, supply `--repo owner/name` together with appropriate `--facts`, `--fact`, or `--online` options.

## Sources

- [Rule declaration and implementation, v0.5.0](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/dependencyreviewsettings.go).
- [Released finding fixtures](https://github.com/gh-intel/sisakulint/tree/v0.5.0/actions/rules/examples/true-positive/dependency-review-settings).
- [Released counterexample fixtures](https://github.com/gh-intel/sisakulint/tree/v0.5.0/actions/rules/examples/true-negative/dependency-review-settings).
- [Registry contract](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/lint/schema/registry-v0.json) and [rule selection](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/lint/defaultrun.go).
- [CLI and report behavior](https://github.com/gh-intel/sisakulint/blob/v0.5.0/README.md).
