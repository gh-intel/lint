---
title: "missing-timeout-minutes"
weight: 110
---

# `missing-timeout-minutes`

**Quality rule**

A job on a runner writes no timeout-minutes, so a job that stops making progress runs for 360 minutes before GitHub cancels the job.

This page follows the [Rule declaration](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/missingtimeoutminutes.go) and its released registry. [All current rules and reference version]({{< ref "docs/rules/_index.md" >}}).

<!-- sisakulint-rule-lesson:start -->

## Understand the problem

A hung build is an operational failure even when it produces no security finding. Without an explicit job timeout, GitHub can keep the runner occupied for the default limit modeled by this rule: 360 minutes. A shorter task-specific limit gives a stalled command a predictable upper bound.

### Follow the example

The example runs `make` without a job-level timeout. If a dependency server stops responding or a test waits indefinitely, the workflow has not declared a duration that reflects this build's expected behavior. The finding does not mean the normal build is slow; it identifies the missing bound.

The following YAML is an analysis example adapted from the released fixtures. Its action references, sample files, and supplied facts illustrate the rule; they are not a deployment recipe.

```yaml
on: push
jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - run: make
```

### Change the relevant boundary

Set `timeout-minutes` based on measured normal and worst-case execution, leaving room for legitimate variation. The comparison uses 30 minutes as an illustration, not a universal recommendation. Review retries and long-running release operations before choosing a limit that would interrupt required work.

```yaml
on: push
jobs:
  build:
    runs-on: ubuntu-latest
    timeout-minutes: 30
    steps:
      - run: make
```

### Read the result in context

This rule runs when explicitly selected (`default_run: named`). It is a quality rule, so its finding sets no exit-code bit by default. To check it in CI with the other rules, run `sisakulint --root . --add-rule missing-timeout-minutes --fail-on-quality missing-timeout-minutes`; a finding then adds 32 to the exit status. There is no automatic fix: a sensible timeout depends on the task, and a shorter value can terminate a valid job.

| Input | Selected-rule result | Exit status |
|---|---|---|
| Problem example | `missing-timeout-minutes.job` (1 quality confirmed) | `0` |
| Comparison example | No finding from this selected rule | `0` |

These results were reproduced with the official **v0.5.0** binary, selecting only this rule and using the corresponding fixture facts. No workflow command was executed. A zero result for the comparison is scoped to this rule and these facts; other rules can still report findings. Quality findings do not set security exit bits.

[Problem source](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-positive/missing-timeout-minutes/job.yml) · [Problem facts](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-positive/missing-timeout-minutes/job.facts.json) · [Comparison source](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-negative/missing-timeout-minutes/job.yml) · [Comparison facts](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-negative/missing-timeout-minutes/job.facts.json). The sources retain the fixture authors’ situation and expected-behavior notes. The displayed comparisons include focused editorial changes where a test counterexample alone would not provide a useful remedy.

To inspect the problem fixture, save its source and fact file in one directory and run:

```bash
sisakulint --root . --rule missing-timeout-minutes \
  --facts job.facts.json \
  job.yml
```

**Related checks:** [cache-bloat]({{< ref "docs/rules/cache-bloat.md" >}}) · [expression]({{< ref "docs/rules/expression.md" >}}).

<!-- sisakulint-rule-lesson:end -->

## Scope and selection

| Property | Behavior |
|---|---|
| Rule ID | `missing-timeout-minutes` |
| Inputs | workflow files |
| Default selection | `named` |

Runs only when explicitly selected: `--rule missing-timeout-minutes` runs it alone, and `--add-rule missing-timeout-minutes` runs it together with the default selection.

This is a reliability or maintainability rule. Its findings appear in `quality_findings`. They have no security severity or CVSS, and set no exit-code bit unless `--fail-on-quality missing-timeout-minutes` names the rule, which adds 32 to the exit code when it reports a finding.

**Expected state:** Every job on a runner writes timeout-minutes.

## Findings and remedies

The detection text below is the release registry’s template. Braced names stand for report arguments; it is not an example of scan output.

### `missing-timeout-minutes.job`

```text
the job {job} has no timeout-minutes
```

**Consequence:** A job that stops making progress runs until GitHub cancels the job after 360 minutes, and the job uses the runner for the whole 360 minutes.

**Remedy:** Write timeout-minutes on the job, a little above the time that the job usually takes.

[Finding fixture](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-positive/missing-timeout-minutes/job.yml) · [Counterexample fixture](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-negative/missing-timeout-minutes/job.yml).

## Automatic fixes

This rule declares **no automatic fix**. Follow the remedy for the finding and review the workflow’s behavior after changing it.

## Coverage and uncertainty

These declarations are part of the rule, not exceptions to ignore. An undetected form produces no finding of the stated kind. An inconclusive result identifies a place the analysis could not decide. A false-positive form describes a known case where the reported consequence does not occur.

### Undetected forms

The registry explains why each form does not produce the finding kinds listed. `no-added-gain` concerns this rule’s threat; it is not a general safe-workflow verdict. Forms marked `todo` or `limitation` can still have the reported consequence.

{{< details "1 declared undetected forms" >}}

- **`remote-callee`** — A job or a step inside a reusable workflow of another repository (uses: owner/repo/.github/workflows/&lt;file&gt;@&lt;ref&gt;) whose content the fact workflow.definition does not give. For every rule: a run that does not ask the fact (a run without --online and without the answer in --facts). For a quality rule, also: a run where the linter asked the fact and got no answer (an answer of unknown: the GitHub API did not give the file), and a call deeper than the 3 levels of reusable workflows that the linter reads, for which the linter does not ask the fact. The rule reads a reusable workflow of another repository only from the answer of workflow.definition. For a rule that is not a quality rule (a rule with a threat), the last two forms are the inconclusive kind remote-callee-unknown, not this form. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.

{{< /details >}}

### Known false-positive forms

A fact listed for a form can remove that finding when the answer rules out its consequence.

The documented registry declares no entries in this category. This is not a claim of complete detection.

## Inspect this rule

With `sisakulint` on `PATH`:

```bash
sisakulint --explain missing-timeout-minutes
sisakulint --root . --rule missing-timeout-minutes --format json
sisakulint --examples=missing-timeout-minutes --html missing-timeout-minutes-examples.html
```

The first command prints the complete rule contract. The second runs only this rule on the current repository. The third renders the release’s embedded examples using each example’s own fact answers. When a repository fact is needed, supply `--repo owner/name` together with appropriate `--facts`, `--fact`, or `--online` options.

## Sources

- [Rule declaration and implementation, v0.5.0](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/missingtimeoutminutes.go).
- [Released finding fixtures](https://github.com/gh-intel/sisakulint/tree/v0.5.0/actions/rules/examples/true-positive/missing-timeout-minutes).
- [Released counterexample fixtures](https://github.com/gh-intel/sisakulint/tree/v0.5.0/actions/rules/examples/true-negative/missing-timeout-minutes).
- [Registry contract](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/lint/schema/registry-v0.json) and [rule selection](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/lint/defaultrun.go).
- [CLI and report behavior](https://github.com/gh-intel/sisakulint/blob/v0.5.0/README.md).
