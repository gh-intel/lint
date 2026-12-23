---
title: "unset-configuration-variable"
weight: 113
---

# `unset-configuration-variable`

**Quality rule**

A ${{ }} of a workflow reads a configuration variable (vars.&lt;name&gt;) as a value, or gives the configuration variable to fromJSON(), and no level (repository, organization, environment) defines the name: GitHub gives the empty string for the name and reports no error, so a misspelled name shows only in what the workflow run does.

This page follows the [Rule declaration](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/unsetconfigurationvariable.go) and its released registry. [All current rules and reference version]({{< ref "docs/rules/_index.md" >}}).

<!-- sisakulint-rule-lesson:start -->

## Understand the problem

A missing configuration variable expands to an empty string rather than automatically raising an undefined-name error. That can make a typo silently select the wrong behavior. Passing the empty string to `fromJSON` can instead produce an immediate evaluation failure.

### Follow the example

The fixture expects `TEST_SHARDS` to contain JSON. Its facts say that the variable is not defined at any applicable level. The expression therefore tries to parse an empty string, so the failure happens before the intended test command can use a shard list.

The following YAML is an analysis example adapted from the released fixtures. Its action references, sample files, and supplied facts illustrate the rule; they are not a deployment recipe.

```yaml
on: push
permissions: {contents: read}
jobs:
  test:
    runs-on: ubuntu-latest
    timeout-minutes: 10
    steps:
      - run: ./test.sh ${{ join(fromJSON(vars.TEST_SHARDS), ' ') }}
```

### Change the relevant boundary

Define the required variable at the correct scope or provide a deliberate fallback when absence is a supported state. The comparison substitutes the JSON array `[]`. Decide what an empty list means for the actual command: a fallback that silently skips required testing can be worse than failing fast.

```yaml
on: push
permissions: {contents: read}
jobs:
  test:
    runs-on: ubuntu-latest
    timeout-minutes: 10
    steps:
      - run: ./test.sh ${{ join(fromJSON(vars.TEST_SHARDS || '[]'), ' ') }}
```

### Read the result in context

Repository, organization, and environment configuration can interact, and their definitions require facts beyond the expression text. Do not declare a missing variable present merely to suppress the result. The expression rule covers a value of the wrong type even when the variable does exist, such as the string of a variable in a key that takes a number. Neither rule reads the value of a variable, so invalid JSON in a defined variable is not reported.

| Input | Selected-rule result | Exit status |
|---|---|---|
| Problem example | `unset-configuration-variable.failed-from-json` (1 quality confirmed) | `0` |
| Comparison example | No finding from this selected rule | `0` |

These results were reproduced with the official **v0.5.0** binary, selecting only this rule and using the corresponding fixture facts. No workflow command was executed. A zero result for the comparison is scoped to this rule and these facts; other rules can still report findings. Quality findings do not set security exit bits.

[Problem source](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-positive/unset-configuration-variable/failed-from-json.yml) · [Problem facts](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-positive/unset-configuration-variable/failed-from-json.facts.json) · [Comparison source](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-negative/unset-configuration-variable/failed-from-json.yml) · [Comparison facts](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-negative/unset-configuration-variable/failed-from-json.facts.json). The sources retain the fixture authors’ situation and expected-behavior notes. The displayed comparisons include focused editorial changes where a test counterexample alone would not provide a useful remedy.

To inspect the problem fixture, save its source and fact file in one directory and run:

```bash
sisakulint --root . --rule unset-configuration-variable \
  --facts failed-from-json.facts.json \
  failed-from-json.yml
```

**Related checks:** [expression]({{< ref "docs/rules/expression.md" >}}) · [env-var]({{< ref "docs/rules/env-var.md" >}}) · [credentials]({{< ref "docs/rules/credentials.md" >}}).

<!-- sisakulint-rule-lesson:end -->

## Scope and selection

| Property | Behavior |
|---|---|
| Rule ID | `unset-configuration-variable` |
| Inputs | workflow files |
| Default selection | `given-facts` |

Runs when explicitly selected or when `--facts` / `--fact` (including configuration-file entries) supplies a found or absent answer for `repo.configuration-variables`, `repo.environment-configuration-variables`. `--online` alone does not select this rule.

This is a reliability or maintainability rule. Its findings appear in `quality_findings`. They have no security severity or CVSS, and set no exit-code bit unless `--fail-on-quality unset-configuration-variable` names the rule, which adds 32 to the exit code when it reports a finding.

**Expected state:** Every name that a ${{ }} reads from vars as a value, or gives to fromJSON(), is the name of a configuration variable defined at the repository level or the organization level (repo.configuration-variables), or defined at the environment level (repo.environment-configuration-variables) of an environment whose configuration variables the place of the ${{ }} reads.

## Findings and remedies

The detection text below is the release registry’s template. Braced names stand for report arguments; it is not an example of scan output.

### `unset-configuration-variable.empty-value`

```text
the expression {expression} reads the configuration variable {name} as a value, and no list of defined names that this run of the linter has (repo.configuration-variables, and repo.environment-configuration-variables of each environment whose configuration variables the place of the expression reads) has the name {name}
```

**Consequence:** GitHub gives the empty string for a configuration variable that no level (repository, organization, environment) defines, and GitHub reports no error, so the expression gives the empty string where the workflow expects the value of the configuration variable. A misspelled name shows only in what the workflow run does, such as an empty argument of a step.

**Remedy:** Define the configuration variable at the repository, organization or environment level, or correct the name in the expression; when the workflow reads a missing configuration variable on purpose as meaning that the setting is not given, write the default value after ||, such as vars.NAME || 'default'.

**Facts used by this finding kind:** `repo.configuration-variables`, `repo.environment-configuration-variables`.

[Finding fixture](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-positive/unset-configuration-variable/empty-value.misspelled.yml) · [Counterexample fixture](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-negative/unset-configuration-variable/empty-value.yml).

### `unset-configuration-variable.failed-from-json`

```text
the expression {expression} gives the configuration variable {name} to fromJSON(), and no list of defined names that this run of the linter has (repo.configuration-variables, and repo.environment-configuration-variables of each environment whose configuration variables the place of the expression reads) has the name {name}
```

**Consequence:** GitHub gives the empty string for a configuration variable that no level defines, and fromJSON() of the empty string fails, so the evaluation of the expression fails: when the expression is in a key of a step, the step fails; when the expression is in a key of a job, the job fails or does not start.

**Remedy:** Define the configuration variable with a JSON value, or correct the name in the expression; when the workflow reads a missing configuration variable on purpose, give fromJSON() a JSON value for the missing case, such as fromJSON(vars.NAME || '[]').

**Facts used by this finding kind:** `repo.configuration-variables`, `repo.environment-configuration-variables`.

[Finding fixture](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-positive/unset-configuration-variable/failed-from-json.yml) · [Counterexample fixture](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-negative/unset-configuration-variable/failed-from-json.yml).

## Automatic fixes

This rule declares **no automatic fix**. Follow the remedy for the finding and review the workflow’s behavior after changing it.

## Coverage and uncertainty

These declarations are part of the rule, not exceptions to ignore. An undetected form produces no finding of the stated kind. An inconclusive result identifies a place the analysis could not decide. A false-positive form describes a known case where the reported consequence does not occur.

### Undetected forms

The registry explains why each form does not produce the finding kinds listed. `no-added-gain` concerns this rule’s threat; it is not a general safe-workflow verdict. Forms marked `todo` or `limitation` can still have the reported consequence.

{{< details "12 declared undetected forms" >}}

- **`list-unknown`** — A run that names the rule with --rule but has no answer of repo.configuration-variables, or has the answer absent (without --rule, the rule does not run in such a run, and the report lists the rule among the skipped rules): the rule has no list of defined names to compare the names with, and reports nothing; also a run with --repo whose file of facts has repo.configuration-variables only in an entry without the argument repo: such an entry does not match the query of the rule, which has the argument repo. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.
- **`environment-unknown`** — A reference whose place reads the configuration variables of an environment, when repo.environment-configuration-variables has no answer, or the answer absent, for the environment: in a key of a job, the environment of the job; in env, concurrency and on.workflow_call of the workflow, the environment of every job of the workflow (in a workflow run on GitHub, env of the workflow had the value of a name that only the environment level of the environment of the job defined; concurrency and on.workflow_call were not tried, and the rule takes the names of the environment of every job as defined for them, which can only miss a name). run-name of the workflow and the if and the name of a job read no environment. The rule does not know whether the environment level defines the name, and reports nothing for the reference. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.
- **`compared`** — A reference that the ${{ }} reads only as a boolean condition or in a comparison: an operand of || or &amp;&amp; that is not the last, an operand of ! or of a comparison, an argument of contains(), startsWith() or endsWith(), a predicate of case(), or the whole of an if, such as if: vars.DEPOLY == 'true', where DEPOLY is a misspelling of the defined name DEPLOY. A workflow can leave a name undefined on purpose to turn a setting off, and the rule does not tell such a name from a misspelled one. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`dynamic-name`** — A reference whose name is not a literal, such as vars[matrix.name]: the rule does not compute the name. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`environment-expression`** — A reference whose place reads the configuration variables of an environment whose name is written with a ${{ }}, such as environment: ${{ inputs.target }}: the rule does not compute the name of the environment, and reports nothing for the reference. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`environment-before-start`** — A reference to a name that only the environment level defines, in a key that was not tried on GitHub: in runs-on, concurrency, strategy, timeout-minutes, continue-on-error, environment, container, services, defaults and outputs of a job, and in with and secrets of a job that calls a workflow, a name of the environment level of the environment of the job; in concurrency and on.workflow_call of the workflow, a name of the environment level of the environment of any job of the workflow. In a workflow run on GitHub, such a name was the empty string in run-name of the workflow and in the if and the name of the job, and had its value in env of the workflow and of the job and in the keys of the steps; in run-name and in the if and the name of a job, the rule does not take the names of the environment level as defined. In the keys that were not tried, the rule takes the names of the environment level as defined and reports nothing for the reference, though the name may be the empty string there. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.
- **`remote-caller-only`** — A reference in a workflow that runs on workflow_call only, when none of the files given to the linter calls the workflow with ./ or $/ (a path in the repository of the workflow): GitHub uses the configuration variables of the repository of the caller, and only workflows of other repositories call the workflow. Applies to all finding kinds of this rule. Registry status: `limitation`; decided by `remote-caller`.
- **`unread-key`** — A reference in a key that the rule does not read: a variable of strategy.matrix whose whole value is one ${{ }}, such as os: ${{ fromJSON(vars.OSES) }}, include or exclude of strategy.matrix whose whole value is one ${{ }}, a key of strategy.matrix written with a ${{ }}, the values of exclude of strategy.matrix, the options, ports and volumes of a container or a service, snapshot of a job, deployment of environment, group of a mapping of runs-on, and queue of concurrency. The rule reports nothing for such a reference. The rule reads the other values of strategy.matrix, such as the items of a list of a variable and the values of include. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`other-job-environment`** — A reference in env, concurrency or on.workflow_call of the workflow to a name that only the environment level of the environment of some job of the workflow defines: a job without that environment reads the reference too, and gets the empty string; the rule takes the names of the environment level of every job of the workflow as defined for a key of the workflow, and reports nothing for the reference. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`size-limit`** — A reference to a name that the repository level or the organization level defines, when the configuration variables of the two levels together are larger than the limit of a workflow run (256 KB on github.com): GitHub then gives the workflow run only the variables that fit, in the order of their names, and the empty string for the others. The rule does not read the sizes, takes the name as defined and reports nothing. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.
- **`fork-pull-request`** — A reference to a defined name, which may be the empty string in a workflow run of a pull request from a fork: whether GitHub gives configuration variables to such a workflow run is not written in the documentation of GitHub, and the authors of the rule did not try such a workflow run. The rule takes the name as defined in such a workflow run as in other workflow runs, and reports nothing. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.
- **`remote-callee`** — A job or a step inside a reusable workflow of another repository (uses: owner/repo/.github/workflows/&lt;file&gt;@&lt;ref&gt;) whose content the fact workflow.definition does not give. For every rule: a run that does not ask the fact (a run without --online and without the answer in --facts). For a quality rule, also: a run where the linter asked the fact and got no answer (an answer of unknown: the GitHub API did not give the file), and a call deeper than the 3 levels of reusable workflows that the linter reads, for which the linter does not ask the fact. The rule reads a reusable workflow of another repository only from the answer of workflow.definition. For a rule that is not a quality rule (a rule with a threat), the last two forms are the inconclusive kind remote-callee-unknown, not this form. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.

{{< /details >}}

### Known false-positive forms

A fact listed for a form can remove that finding when the answer rules out its consequence.

{{< details "2 declared known false-positive forms" >}}

- **`script-default`** — A name that the workflow reads on purpose as an optional setting, whose empty value the script of a run step puts a default value in place of, such as env: {X: '${{ vars.X }}'} and ${X:-default} in the script: the empty string is what the workflow expects for a missing setting, and the rule does not read the script. Applies to: `unset-configuration-variable.empty-value`. Registry status: `todo`; requires `same-file`.
- **`action-empty-input`** — A name that the workflow reads on purpose as an optional setting and gives to an input of an action under with, when the code of the action reads an empty input as an input not given and uses a default value: the runner gives the empty string to the action, since the key is under with, and the code of the action decides what the empty string means. Applies to: `unset-configuration-variable.empty-value`. Registry status: `limitation`; decided by `run-time`.

{{< /details >}}

## Inspect this rule

With `sisakulint` on `PATH`:

```bash
sisakulint --explain unset-configuration-variable
sisakulint --root . --rule unset-configuration-variable --format json
sisakulint --examples=unset-configuration-variable --html unset-configuration-variable-examples.html
```

The first command prints the complete rule contract. The second runs only this rule on the current repository. The third renders the release’s embedded examples using each example’s own fact answers. When a repository fact is needed, supply `--repo owner/name` together with appropriate `--facts`, `--fact`, or `--online` options.

## Sources

- [Rule declaration and implementation, v0.5.0](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/unsetconfigurationvariable.go).
- [Released finding fixtures](https://github.com/gh-intel/sisakulint/tree/v0.5.0/actions/rules/examples/true-positive/unset-configuration-variable).
- [Released counterexample fixtures](https://github.com/gh-intel/sisakulint/tree/v0.5.0/actions/rules/examples/true-negative/unset-configuration-variable).
- [Registry contract](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/lint/schema/registry-v0.json) and [rule selection](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/lint/defaultrun.go).
- [CLI and report behavior](https://github.com/gh-intel/sisakulint/blob/v0.5.0/README.md).
