---
title: "expression"
weight: 109
---

# `expression`

**Quality rule**

A ${{ }} that GitHub accepts in the file does not work when the workflow runs: the value of the ${{ }} has a type that the key of the ${{ }} does not take, a call of format(), case() or fromJSON() in the ${{ }} fails, the value of a ${{ }} in a text is an object or an array (the text of an if is the rule cond's, not this rule's), or the ${{ }} reads a configuration variable by a name that no level of GitHub can define.

This page follows the [Rule declaration](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/expression.go) and its released registry. [All current rules and reference version]({{< ref "docs/rules/_index.md" >}}).

<!-- sisakulint-rule-lesson:start -->

## Understand the problem

A GitHub expression can be accepted by the workflow syntax yet fail when its value is used. Each destination has a type contract, and functions such as `fromJSON` or `format` impose their own requirements. Passing an object where a string is required can stop a job before the program you intended to run gets control.

### Follow the example

The fixture's matrix stores an object for each Node choice. `matrix.node` therefore denotes an object, while setup-node's `node-version` input needs a scalar. The error is in the value selected from the matrix, not in the YAML indentation or the action reference.

The following YAML is an analysis example adapted from the released fixtures. Its action references, sample files, and supplied facts illustrate the rule; they are not a deployment recipe.

```yaml
on: push
permissions: {contents: read}
jobs:
  build:
    runs-on: ubuntu-latest
    timeout-minutes: 10
    strategy:
      matrix:
        node: [{version: 20}, {version: 22}]
    steps:
      - uses: actions/setup-node@49933ea5288caeca8642d1e84afbd3f7d6820020 # v4.4.0
        with:
          node-version: ${{ matrix.node }}
```

### Change the relevant boundary

Select the field with the type the destination expects. The comparison uses `matrix.node.version`. When the intention really is a serialized object, use an explicit serialization function only for a consumer designed to parse it. Turning every value into text can hide a different contract error.

```yaml
on: push
permissions: {contents: read}
jobs:
  build:
    runs-on: ubuntu-latest
    timeout-minutes: 10
    strategy:
      matrix:
        node: [{version: 20}, {version: 22}]
    steps:
      - uses: actions/setup-node@49933ea5288caeca8642d1e84afbd3f7d6820020 # v4.4.0
        with:
          node-version: ${{ matrix.node.version }}
```

### Read the result in context

Static checks cannot decide every runtime-provided context value. This rule covers declared expression failures and supported type reasoning; it does not guarantee arbitrary function inputs or external data will parse successfully. Condition strings and undefined configuration variables have separate, complementary rules.

| Input | Selected-rule result | Exit status |
|---|---|---|
| Problem example | `expression.failed-step` (1 quality confirmed) | `0` |
| Comparison example | No finding from this selected rule | `0` |

These results were reproduced with the official **v0.5.0** binary, selecting only this rule and using the corresponding fixture facts. No workflow command was executed. A zero result for the comparison is scoped to this rule and these facts; other rules can still report findings. Quality findings do not set security exit bits.

[Problem source](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-positive/expression/failed-step.yml) · [Problem facts](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-positive/expression/failed-step.facts.json) · [Comparison source](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-negative/expression/failed-step.yml) · [Comparison facts](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-negative/expression/failed-step.facts.json). The sources retain the fixture authors’ situation and expected-behavior notes. The displayed comparisons include focused editorial changes where a test counterexample alone would not provide a useful remedy.

To inspect the problem fixture, save its source and fact file in one directory and run:

```bash
sisakulint --root . --rule expression \
  --facts failed-step.facts.json \
  failed-step.yml
```

**Related checks:** [cond]({{< ref "docs/rules/cond.md" >}}) · [unset-configuration-variable]({{< ref "docs/rules/unset-configuration-variable.md" >}}) · [env-var]({{< ref "docs/rules/env-var.md" >}}).

<!-- sisakulint-rule-lesson:end -->

## Scope and selection

| Property | Behavior |
|---|---|
| Rule ID | `expression` |
| Inputs | workflow files, action metadata files (`action.yml` / `action.yaml`) |
| Default selection | `always` |

Runs in the default selection unless `--skip-rule` excludes it.

This is a reliability or maintainability rule. Its findings appear in `quality_findings`. They have no security severity or CVSS, and set no exit-code bit unless `--fail-on-quality expression` names the rule, which adds 32 to the exit code when it reports a finding.

**Expected state:** Every expression that is the whole value of a key (${{ x }} alone) gives a type that the key takes, every call of format(), case() and fromJSON() gets arguments that the function can use, and every expression written in a text (with other text, or with another ${{ }}, in the same value) gives a string, a number, a boolean or null; the whole text is a string, so the key of such a text takes a string; and every name read from vars is a name that GitHub lets a level define.

## Findings and remedies

The detection text below is the release registry’s template. Braced names stand for report arguments; it is not an example of scan output.

### `expression.embedded-object`

```text
the expression {expression} is written in a text, with other text or another expression in the same value, and the expression gives an object or an array
```

**Consequence:** GitHub writes the text Object in place of an object and the text Array in place of an array, not the content of the value, so the text does not hold the value.

**Remedy:** Write the property of the object that holds the value, such as github.event.pull_request.number in place of github.event.pull_request; or toJSON(...) of the value, which gives the value as JSON; or join(...) of an array, such as join(github.event.pull_request.labels.*.name, ', '). In a run script, put such an expression in env of the step and read the variable in the script, since a value that ${{ }} writes into a script becomes part of the code of the script (the rule code-injection reports a value of an attacker there).

[Finding fixture](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-positive/expression/embedded-object.yml) · [Counterexample fixture](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-negative/expression/embedded-object.yml).

### `expression.failed-job`

```text
the expression {expression} of {key} {error}
```

**Consequence:** The jobs that need a failed job do not run, and the run fails. For env of the workflow, every job of the workflow fails before the first step of the job runs. For env, the container, the services and defaults.run of a job, that job fails before the first step of that job runs. For the secrets that a job gives a called workflow, the jobs of the called workflow fail before their first steps run. For the outputs and environment.url of a job, that job fails after the steps of that job ran. For the value of an output of workflow_call, the jobs of the called workflow succeed, and the jobs that need the job that calls the workflow do not run.

**Remedy:** Write the expression so that the expression gives a value of a type that the place of the expression takes, and so that each function gets arguments that the function can use: fromJSON(...) turns a string such as 'true' or '5' into a boolean or a number; a property of an object whose value is a string, or toJSON(...) of the object, gives a string; format() needs an argument for each placeholder of its format string; each predicate of case() needs to be a boolean, such as a comparison; fromJSON() needs a string, not an object or an array.

[Finding fixture](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-positive/expression/failed-job.yml) · [Counterexample fixture](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-negative/expression/failed-job.yml).

### `expression.failed-step`

```text
the expression {expression} of {key} {error}
```

**Consequence:** The runner fails the step, also when the key is the if of the step; unless continue-on-error of the step is true, the job fails, and the later steps of the job do not run, except the steps whose if calls a status function such as always() or failure(). For the value of an output of an action.yml, the finding is at outputs.&lt;id&gt;.value of the action.yml, and the step of a workflow that runs the action fails.

**Remedy:** Write the expression so that the expression gives a value of a type that the place of the expression takes, and so that each function gets arguments that the function can use: fromJSON(...) turns a string such as 'true' or '5' into a boolean or a number; a property of an object whose value is a string, or toJSON(...) of the object, gives a string; format() needs an argument for each placeholder of its format string; each predicate of case() needs to be a boolean, such as a comparison; fromJSON() needs a string, not an object or an array.

[Finding fixture](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-positive/expression/failed-step.yml) · [Counterexample fixture](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-negative/expression/failed-step.yml).

### `expression.ignored-setting`

```text
the expression {expression} of {key} {error}
```

**Consequence:** The runner does not use the key. With timeout-minutes, the runner writes an error to the run when the step starts, and the step has no time limit of the step (the time limit of the job still holds). With continue-on-error, when the step fails, the runner writes an error to the run, and the failure of the step fails the job; when the step succeeds, nothing shows the error.

**Remedy:** Write the expression so that the expression gives a value of a type that the place of the expression takes, and so that each function gets arguments that the function can use: fromJSON(...) turns a string such as 'true' or '5' into a boolean or a number; a property of an object whose value is a string, or toJSON(...) of the object, gives a string; format() needs an argument for each placeholder of its format string; each predicate of case() needs to be a boolean, such as a comparison; fromJSON() needs a string, not an object or an array.

[Finding fixture](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-positive/expression/ignored-setting.yml) · [Counterexample fixture](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-negative/expression/ignored-setting.yml).

### `expression.undefinable-configuration-variable`

```text
the expression {expression} reads the configuration variable {name}, a name that no level of GitHub can define: the name of a configuration variable has only ASCII letters, digits and _, does not start with a digit, and does not start with GITHUB_ with any of its letters in upper case or lower case
```

**Consequence:** GitHub accepts the expression and gives the empty string for the reference in every workflow run, so the expression never gives the value of a configuration variable, and a comparison with the value of the reference gives the same result in every workflow run.

**Remedy:** Write the name of a configuration variable that a level defines; the name of a configuration variable must have only ASCII letters, digits and _, must not start with a digit, and must not start with GITHUB_ with any of its letters in upper case or lower case.

[Finding fixture](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-positive/expression/undefinable-configuration-variable.yml) · [Counterexample fixture](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-negative/expression/undefinable-configuration-variable.yml).

### `expression.unstarted-caller`

```text
the expression {expression} in the key default of an input of workflow_call gives a value of a type other than the type of the input
```

**Consequence:** GitHub does not start a job that calls the workflow: the calling job does not appear in its run, and the run fails. This holds also when the calling job gives the input a value under its key with, and when the input is required.

**Remedy:** Write a default of the type of the input: write fromJSON(...) to turn a string such as 'true' or '5' into a boolean or a number, or write a literal value of the type of the input, such as true or 5, without ${{ }}.

### `expression.unstarted-job`

```text
the expression {expression} of {key} {error}
```

**Consequence:** GitHub does not run the job. For the if of the job, GitHub skips the job: the job appears in the run as skipped, and the run can succeed. For the other keys of the job, GitHub does not start the job: the job does not appear in the run, the run fails, the jobs that need the job do not run, and the other jobs of the run still run. For run-name and for concurrency of the workflow, GitHub runs no job of the run.

**Remedy:** Write the expression so that the expression gives a value of a type that the place of the expression takes, and so that each function gets arguments that the function can use: fromJSON(...) turns a string such as 'true' or '5' into a boolean or a number; a property of an object whose value is a string, or toJSON(...) of the object, gives a string; format() needs an argument for each placeholder of its format string; each predicate of case() needs to be a boolean, such as a comparison; fromJSON() needs a string, not an object or an array.

[Finding fixture](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-positive/expression/unstarted-job.yml) · [Counterexample fixture](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-negative/expression/unstarted-job.yml).

## Automatic fixes

This rule declares **no automatic fix**. Follow the remedy for the finding and review the workflow’s behavior after changing it.

## Coverage and uncertainty

These declarations are part of the rule, not exceptions to ignore. An undetected form produces no finding of the stated kind. An inconclusive result identifies a place the analysis could not decide. A false-positive form describes a known case where the reported consequence does not occur.

### Undetected forms

The registry explains why each form does not produce the finding kinds listed. `no-added-gain` concerns this rule’s threat; it is not a general safe-workflow verdict. Forms marked `todo` or `limitation` can still have the reported consequence.

{{< details "8 declared undetected forms" >}}

- **`unconfirmed-type`** — A ${{ }} that reads an input of workflow_dispatch of the type choice or environment: the documentation of GitHub does not give the type of the value of such an input, and the authors of the rule did not try the type on GitHub. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.
- **`event-payload`** — A ${{ }} that reads a property of github.event, whose type depends on the event, and github.event as the whole value of a key that takes a mapping of known properties, such as runs-on: ${{ github.event }}: the rule does not read the types of the payloads of the events. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`run-time-type`** — A ${{ }} whose type is known only when the workflow runs: fromJSON() of a value that is not a literal, and a ${{ }} whose value may be of a type that the key takes or of a type that the key does not take, such as inputs.t || 30 for an input t of the type string. Applies to all finding kinds of this rule. Registry status: `limitation`; decided by `run-time`.
- **`remote-call`** — The with of a job that calls a reusable workflow of another repository when workflow.definition has no answer for the workflow (a run without --online and without the answer in --facts), or a reusable workflow of the repository in a run with paths that do not include the file of the called workflow and without --read-all (a run without paths, or with --read-all, reads the file and checks the with): the rule reads the types of the inputs of a called workflow only when the file of the called workflow is among the files given to the linter, or is the answer of workflow.definition. Applies to all finding kinds of this rule. Registry status: `todo`; requires `repo-file`, `fact`.
- **`default-call`** — A call of format(), case() or fromJSON() that fails, in the default of an input of workflow_call: the rule reads the default for its type only, since what GitHub does with such a call in a default was not tried. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`text-value`** — An expression written in a text (with other text, or with another ${{ }}, in the same value) in a key that takes a boolean, a number or a mapping, such as timeout-minutes: ${{ vars.BASE }}0: the value is a string, which such a key does not take, but the rule reads a text only for an object or an array in it, and what GitHub does with such a value was not tried. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`unread-key`** — A ${{ }} of a key that the rule does not read: runs.env, runs.args and runs.entrypoint of a Docker container action, the default of an input of an action.yml, runs.pre-if and runs.post-if, snapshot of a job, the keys of the container and the services of a job other than image, credentials and env, such as ports and options, deployment of environment, group of a mapping of runs-on, and queue of concurrency. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`remote-callee`** — A job or a step inside a reusable workflow of another repository (uses: owner/repo/.github/workflows/&lt;file&gt;@&lt;ref&gt;) whose content the fact workflow.definition does not give. For every rule: a run that does not ask the fact (a run without --online and without the answer in --facts). For a quality rule, also: a run where the linter asked the fact and got no answer (an answer of unknown: the GitHub API did not give the file), and a call deeper than the 3 levels of reusable workflows that the linter reads, for which the linter does not ask the fact. The rule reads a reusable workflow of another repository only from the answer of workflow.definition. For a rule that is not a quality rule (a rule with a threat), the last two forms are the inconclusive kind remote-callee-unknown, not this form. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.

{{< /details >}}

### Known false-positive forms

A fact listed for a form can remove that finding when the answer rules out its consequence.

{{< details "1 declared known false-positive forms" >}}

- **`unevaluated-call`** — A call of format(), case() or fromJSON() that no run evaluates, where the rule does not know so: after an operand of &amp;&amp; that is false in every run of the workflow, or after a predicate of case() that is true in every run, such as github.event_name == 'pull_request' &amp;&amp; fromJSON(github.event) in a workflow that runs on push only, where the comparison is false in every run. A call that is not evaluated does not fail. Applies to: `expression.unstarted-job`, `expression.failed-job`, `expression.failed-step`, `expression.ignored-setting`. Registry status: `todo`; requires `same-file`.

{{< /details >}}

## Inspect this rule

With `sisakulint` on `PATH`:

```bash
sisakulint --explain expression
sisakulint --root . --rule expression --format json
sisakulint --examples=expression --html expression-examples.html
```

The first command prints the complete rule contract. The second runs only this rule on the current repository. The third renders the release’s embedded examples using each example’s own fact answers. When a repository fact is needed, supply `--repo owner/name` together with appropriate `--facts`, `--fact`, or `--online` options.

## Sources

- [Rule declaration and implementation, v0.5.0](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/expression.go).
- [Released finding fixtures](https://github.com/gh-intel/sisakulint/tree/v0.5.0/actions/rules/examples/true-positive/expression).
- [Released counterexample fixtures](https://github.com/gh-intel/sisakulint/tree/v0.5.0/actions/rules/examples/true-negative/expression).
- [Registry contract](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/lint/schema/registry-v0.json) and [rule selection](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/lint/defaultrun.go).
- [CLI and report behavior](https://github.com/gh-intel/sisakulint/blob/v0.5.0/README.md).
