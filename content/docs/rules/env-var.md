---
title: "env-var"
weight: 108
---

# `env-var`

**Quality rule**

A key of env has = in it, or names a variable that the runner writes in each step after the env of the step is set, with a value other than the value that the runner writes, so no step gets the variable with the name and the value as written.

This page follows the [Rule declaration](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/envvar.go) and its released registry. [All current rules and reference version]({{< ref "docs/rules/_index.md" >}}).

<!-- sisakulint-rule-lesson:start -->

## Understand the problem

Some environment names are controlled by the runner. A workflow can appear to assign a value to such a name, yet the process receives the runner's value afterward. An environment key containing `=` has a separate representation problem. This rule identifies declarations that do not produce the name/value pair the workflow author wrote.

### Follow the example

The example tries to overwrite `GITHUB_SHA` with the pull request head SHA. The runner writes its own `GITHUB_SHA`, so a tool reading that standard variable can inspect a different commit than the author intended. A displayed `env` declaration alone is not proof of the value the process receives.

The following YAML is an analysis example adapted from the released fixtures. Its action references, sample files, and supplied facts illustrate the rule; they are not a deployment recipe.

```yaml
on: pull_request
permissions: {contents: read}
jobs:
  scan:
    runs-on: ubuntu-latest
    timeout-minutes: 10
    steps:
      - env:
          GITHUB_SHA: ${{ github.event.pull_request.head.sha }}
        run: ./scan.sh
```

### Change the relevant boundary

Use a task-specific variable name and pass it explicitly to the tool. The comparison uses `PR_HEAD_SHA` and a quoted command argument. This makes the intended commit selection visible without trying to redefine the runner's standard context.

```yaml
on: pull_request
permissions: {contents: read}
jobs:
  scan:
    runs-on: ubuntu-latest
    timeout-minutes: 10
    steps:
      - env:
          PR_HEAD_SHA: ${{ github.event.pull_request.head.sha }}
        run: ./scan.sh "$PR_HEAD_SHA"
```

### Read the result in context

Not every name beginning with `GITHUB_` has identical behavior, and variables such as `GITHUB_TOKEN` are not equivalent to `GITHUB_SHA`. Follow the rule's declared recognized names rather than replacing the check with a broad prefix ban. The rule concerns correctness of assignment, not a general secret-exposure audit.

| Input | Selected-rule result | Exit status |
|---|---|---|
| Problem example | `env-var.runner-overwritten` (1 quality confirmed) | `0` |
| Comparison example | No finding from this selected rule | `0` |

These results were reproduced with the official **v0.5.0** binary, selecting only this rule and using the corresponding fixture facts. No workflow command was executed. A zero result for the comparison is scoped to this rule and these facts; other rules can still report findings. Quality findings do not set security exit bits.

[Problem source](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-positive/env-var/runner-overwritten.yml) · [Problem facts](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-positive/env-var/runner-overwritten.facts.json) · [Comparison source](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-negative/env-var/runner-overwritten.yml) · [Comparison facts](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-negative/env-var/runner-overwritten.facts.json). The sources retain the fixture authors’ situation and expected-behavior notes. The displayed comparisons include focused editorial changes where a test counterexample alone would not provide a useful remedy.

To inspect the problem fixture, save its source and fact file in one directory and run:

```bash
sisakulint --root . --rule env-var \
  --facts runner-overwritten.facts.json \
  runner-overwritten.yml
```

**Related checks:** [expression]({{< ref "docs/rules/expression.md" >}}) · [code-injection]({{< ref "docs/rules/code-injection.md" >}}).

<!-- sisakulint-rule-lesson:end -->

## Scope and selection

| Property | Behavior |
|---|---|
| Rule ID | `env-var` |
| Inputs | workflow files, action metadata files (`action.yml` / `action.yaml`) |
| Default selection | `always` |

Runs in the default selection unless `--skip-rule` excludes it.

This is a reliability or maintainability rule. Its findings appear in `quality_findings`. They have no security severity or CVSS, and set no exit-code bit unless `--fail-on-quality env-var` names the rule, which adds 32 to the exit code when it reports a finding.

**Expected state:** Every key of env is a name without =, and is a name that the runner does not write in each step, or is written with the value that the runner writes.

## Findings and remedies

The detection text below is the release registry’s template. Braced names stand for report arguments; it is not an example of scan output.

### `env-var.equals-sign`

```text
the env key {name} has =, which no name of an environment variable can have, and the runner sets the variable {variable} instead, to a value made from the rest of the key and the value written
```

**Consequence:** No step gets a variable whose name is the key: the runner sets the variable named by the part of the key before its first = instead. For the key A=B with the value x, the value of A depends on where the key is written and where the step runs. For a key in the env of the workflow, a job or a step: a step on the runner gets A with the value B=x, and a step in the job's container gets A with the value B. For a key in container.env (the job's container) or in the env of a service container (services): the container gets A with the value B=x. For a key in runs.env of a Docker container action: the container of the action gets A with the value B.

**Remedy:** Rename the key to a name without =, the name that the step reads.

[Finding fixture](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-positive/env-var/equals-sign.yml) · [Counterexample fixture](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-negative/env-var/equals-sign.yml).

### `env-var.runner-overwritten`

```text
the env key {name} names a variable that the runner writes in each step after the env of the step is set: the runner writes the value of {runner_value} over the value written
```

**Consequence:** Each step gets the value that the runner writes, not the value written in env; the log of the step shows the written value under env:, so the written value seems to reach the step. On a Windows runner, whose variables have no case, the same holds for the name in another case, such as github_sha; the rule reports such a name only in a job whose runs-on names a Windows runner.

**Remedy:** Give the value a name that the runner does not write, and read that name in the step.

[Finding fixture](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-positive/env-var/runner-overwritten.yml) · [Counterexample fixture](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-negative/env-var/runner-overwritten.yml).

## Automatic fixes

This rule declares **no automatic fix**. Follow the remedy for the finding and review the workflow’s behavior after changing it.

## Coverage and uncertainty

These declarations are part of the rule, not exceptions to ignore. An undetected form produces no finding of the stated kind. An inconclusive result identifies a place the analysis could not decide. A false-positive form describes a known case where the reported consequence does not occur.

### Undetected forms

The registry explains why each form does not produce the finding kinds listed. `no-added-gain` concerns this rule’s threat; it is not a general safe-workflow verdict. Forms marked `todo` or `limitation` can still have the reported consequence.

{{< details "5 declared undetected forms" >}}

- **`expression-name`** — A key of env written with a ${{ }}, whose name is known when the workflow runs. Applies to all finding kinds of this rule. Registry status: `limitation`; decided by `run-time`.
- **`expression-env`** — An env written as one ${{ }}, whose keys are known when the workflow runs. Applies to all finding kinds of this rule. Registry status: `limitation`; decided by `run-time`.
- **`unknown-os-case`** — A key that names a variable the runner writes in another case (github_sha), in a job whose OS the runs-on does not decide, such as a ${{ }} of a matrix, or in runs.env or a step of an action.yml, whose caller decides the OS: on Windows the runner writes over the key, on Linux and macOS the key is another variable. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`empty-name`** — A key of env that starts with =, such as =A: how the runner passes a key with an empty name before the = has not been tried. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`remote-callee`** — A job or a step inside a reusable workflow of another repository (uses: owner/repo/.github/workflows/&lt;file&gt;@&lt;ref&gt;) whose content the fact workflow.definition does not give. For every rule: a run that does not ask the fact (a run without --online and without the answer in --facts). For a quality rule, also: a run where the linter asked the fact and got no answer (an answer of unknown: the GitHub API did not give the file), and a call deeper than the 3 levels of reusable workflows that the linter reads, for which the linter does not ask the fact. The rule reads a reusable workflow of another repository only from the answer of workflow.definition. For a rule that is not a quality rule (a rule with a threat), the last two forms are the inconclusive kind remote-callee-unknown, not this form. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.

{{< /details >}}

### Known false-positive forms

A fact listed for a form can remove that finding when the answer rules out its consequence.

The documented registry declares no entries in this category. This is not a claim of complete detection.

## Inspect this rule

With `sisakulint` on `PATH`:

```bash
sisakulint --explain env-var
sisakulint --root . --rule env-var --format json
sisakulint --examples=env-var --html env-var-examples.html
```

The first command prints the complete rule contract. The second runs only this rule on the current repository. The third renders the release’s embedded examples using each example’s own fact answers. When a repository fact is needed, supply `--repo owner/name` together with appropriate `--facts`, `--fact`, or `--online` options.

## Sources

- [Rule declaration and implementation, v0.5.0](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/envvar.go).
- [Released finding fixtures](https://github.com/gh-intel/sisakulint/tree/v0.5.0/actions/rules/examples/true-positive/env-var).
- [Released counterexample fixtures](https://github.com/gh-intel/sisakulint/tree/v0.5.0/actions/rules/examples/true-negative/env-var).
- [Registry contract](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/lint/schema/registry-v0.json) and [rule selection](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/lint/defaultrun.go).
- [CLI and report behavior](https://github.com/gh-intel/sisakulint/blob/v0.5.0/README.md).
