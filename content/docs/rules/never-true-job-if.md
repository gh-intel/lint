---
title: "never-true-job-if"
weight: 111
---

# `never-true-job-if`

**Quality rule**

The if of a job is false on every event and activity type that the on of the workflow starts a run on, so GitHub skips the job in every run (a literal if such as if: false, which turns a job off on purpose, and a job skipped only through the jobs it needs, are not reported), or the if of a run step is false in every run, by the values of the matrix of its job or the payload of every event.

This page follows the [Rule declaration](https://github.com/gh-intel/sisakulint/blob/v0.4.5/actions/rules/nevertruejobif.go) and its released registry. [All current rules and reference version]({{< ref "docs/rules/_index.md" >}}).

<!-- sisakulint-rule-lesson:start -->

## Understand the problem

GitHub evaluates a job's `if` against the payload of the event that started the run. When no event and activity type in the workflow's `on` can make the `if` true, GitHub skips the job in every run. The job's steps never run. GitHub also skips a job that needs it unless that job's `if` uses a status check function such as `always()` to continue ([GitHub documentation of `needs`](https://github.com/github/docs/blob/5815d11586b0796688963a98c889680e60d72dc4/data/reusables/actions/jobs/section-using-jobs-in-a-workflow-needs.md)); the released fixture [`job.needs.yml`](https://github.com/gh-intel/sisakulint/blob/v0.4.5/actions/rules/examples/true-negative/never-true-job-if/job.needs.yml) notes the skip for a dependent job with no `if` and for one with `if: failure()`. The `if` still reads like a working guard, so a reviewer can miss that the job never runs.

### Follow the example

The workflow runs only on `push`, and the `release` job runs only when `github.event.pull_request.merged == true`. The payload of `push` has no `pull_request`, so `github.event.pull_request.merged` is null, which is not true. The condition describes a merged pull request, but the workflow never starts a run for one.

The following YAML is an analysis example adapted from the released fixtures. Its action references, sample files, and supplied facts illustrate the rule; they are not a deployment recipe.

```yaml
on: push
permissions: {contents: read}
jobs:
  release:
    runs-on: ubuntu-latest
    timeout-minutes: 10
    if: github.event.pull_request.merged == true
    steps:
      - run: ./release.sh
```

### Change the relevant boundary

Add the event that the `if` reads to the workflow's `on`. The comparison is the released true-negative fixture. It also runs on `pull_request` with `types: [closed]`, and the payload of a closed pull request can have `merged` true. Push runs still skip the job. The rule requires only that one event the workflow runs on can make the `if` true.

Activity types count as well as event names. The released fixture `job.synchronize.yml` runs only on `pull_request` with `types: [synchronize]` and gets the same finding. A `synchronize` event happens only on an open pull request, which is not merged. When the trigger is right and the condition is wrong, rewrite the `if`, or remove the job or its `if`.

```yaml
on:
  push:
  pull_request:
    types: [closed]
permissions: {contents: read}
jobs:
  release:
    runs-on: ubuntu-latest
    timeout-minutes: 10
    if: github.event.pull_request.merged == true
    steps:
      - run: ./release.sh
```

### Read the result in context

This rule runs in the default selection (`default_run: always`). It is a quality rule, so its finding has no severity and sets no exit-code bit. A literal `if: false` or `if: ${{ false }}` turns a job or a step off on purpose and is not reported. A job that GitHub skips only because a job it needs is skipped is not reported either, because its own `if` can still be true. The `never-true-job-if.step` kind reports a `run:` step whose `if` is false in every run, by the values of the job's matrix or by the payload of every event. In v0.4.5, the rule does not report a `uses:` step whose `if` is false in every run. The consequence that v0.4.5 prints for `never-true-job-if.job` says that the jobs that need the job do not run; the reference below states GitHub's exception for a status check function instead, as reported upstream in [sisakulint#1039](https://github.com/gh-intel/sisakulint/issues/1039).

| Input | Selected-rule result | Exit status |
|---|---|---|
| Problem example | `never-true-job-if.job` (1 quality confirmed) | `0` |
| Comparison example | No finding from this selected rule | `0` |

These results were reproduced with the official **v0.4.5** binary, selecting only this rule and using the corresponding fixture facts. No workflow command was executed. A zero result for the comparison is scoped to this rule and these facts; other rules can still report findings. Quality findings do not set security exit bits.

[Problem source](https://github.com/gh-intel/sisakulint/blob/v0.4.5/actions/rules/examples/true-positive/never-true-job-if/job.yml) · [Problem facts](https://github.com/gh-intel/sisakulint/blob/v0.4.5/actions/rules/examples/true-positive/never-true-job-if/job.facts.json) · [Comparison source](https://github.com/gh-intel/sisakulint/blob/v0.4.5/actions/rules/examples/true-negative/never-true-job-if/job.yml) · [Comparison facts](https://github.com/gh-intel/sisakulint/blob/v0.4.5/actions/rules/examples/true-negative/never-true-job-if/job.facts.json). The sources retain the fixture authors’ situation and expected-behavior notes. The displayed comparisons include focused editorial changes where a test counterexample alone would not provide a useful remedy.

To inspect the problem fixture, save its source and fact file in one directory and run:

```bash
sisakulint --root . --rule never-true-job-if \
  --facts job.facts.json \
  job.yml
```

**Related checks:** [cond]({{< ref "docs/rules/cond.md" >}}) · [expression]({{< ref "docs/rules/expression.md" >}}).

<!-- sisakulint-rule-lesson:end -->

## Scope and selection

| Property | Behavior |
|---|---|
| Rule ID | `never-true-job-if` |
| Inputs | workflow files |
| Default selection | `always` |

Runs in the default selection unless `--skip-rule` excludes it.

This is a reliability or maintainability rule. Its findings appear in `quality_findings`. They have no security severity or CVSS, and do not set an exit-code bit.

**Expected state:** The if of every job is true for the payload of at least one event that the workflow runs on.

## Findings and remedies

The detection text below is the release registry’s template. Braced names stand for report arguments; it is not an example of scan output.

### `never-true-job-if.job`

```text
the if {condition} of the job {job} is false on every event the workflow runs on ({events}): {reason}
```

**Consequence:** GitHub skips the job in every run, so the job never runs, and its steps do not run either; a job that needs it is skipped too, unless that job's if uses a status check function such as always() to continue.

**Remedy:** Write the if so that the payload of an event the workflow runs on makes it true, or add the event that the if reads to the on of the workflow, or remove the job or the if.

[Finding fixture](https://github.com/gh-intel/sisakulint/blob/v0.4.5/actions/rules/examples/true-positive/never-true-job-if/job.yml) · [Counterexample fixture](https://github.com/gh-intel/sisakulint/blob/v0.4.5/actions/rules/examples/true-negative/never-true-job-if/job.yml).

### `never-true-job-if.step`

```text
the if {condition} of a step of the job {job} is false in every run: {reason}
```

**Consequence:** GitHub skips the step in every run, so the step never runs.

**Remedy:** Write the if so that a value of the matrix, or the payload of an event the workflow runs on, makes it true, or remove the step or the if.

[Finding fixture](https://github.com/gh-intel/sisakulint/blob/v0.4.5/actions/rules/examples/true-positive/never-true-job-if/step.matrix.yml) · [Counterexample fixture](https://github.com/gh-intel/sisakulint/blob/v0.4.5/actions/rules/examples/true-negative/never-true-job-if/step.literal-false.yml).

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
sisakulint --explain never-true-job-if
sisakulint --root . --rule never-true-job-if --format json
sisakulint --examples=never-true-job-if --html never-true-job-if-examples.html
```

The first command prints the complete rule contract. The second runs only this rule on the current repository. The third renders the release’s embedded examples using each example’s own fact answers. When a repository fact is needed, supply `--repo owner/name` together with appropriate `--facts`, `--fact`, or `--online` options.

## Sources

- [Rule declaration and implementation, v0.4.5](https://github.com/gh-intel/sisakulint/blob/v0.4.5/actions/rules/nevertruejobif.go).
- [Released finding fixtures](https://github.com/gh-intel/sisakulint/tree/v0.4.5/actions/rules/examples/true-positive/never-true-job-if).
- [Released counterexample fixtures](https://github.com/gh-intel/sisakulint/tree/v0.4.5/actions/rules/examples/true-negative/never-true-job-if).
- [Registry contract](https://github.com/gh-intel/sisakulint/blob/v0.4.5/actions/lint/schema/registry-v0.json) and [rule selection](https://github.com/gh-intel/sisakulint/blob/v0.4.5/actions/lint/defaultrun.go).
- [CLI and report behavior](https://github.com/gh-intel/sisakulint/blob/v0.4.5/README.md).
