---
title: "deprecated-commands"
weight: 106
---

# `deprecated-commands`

**Quality rule**

The run script of a step prints to the log of the step, as ::name at the head of a line or ##[name anywhere in a line (such as ##[set-output name=x;]v), a workflow command that GitHub deprecated (set-output, save-state) or disabled (set-env, add-path).

This page follows the [Rule declaration](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/deprecatedcommands.go) and its released registry. [All current rules and reference version]({{< ref "docs/rules/_index.md" >}}).

<!-- sisakulint-rule-lesson:start -->

## Understand the problem

Workflow commands printed to stdout couple application output with runner control. GitHub has deprecated or disabled several such commands in favor of dedicated environment files. Keeping explicit legacy command calls can produce warnings, failed steps, or future breakage even when no attacker-controlled value is involved.

### Follow the example

The fixture intentionally prints `::set-output` to set a version. This is a compatibility and maintenance concern. The security question of an attacker embedding a runner command in otherwise ordinary log text is separate and has its own rule.

The following YAML is an analysis example adapted from the released fixtures. Its action references, sample files, and supplied facts illustrate the rule; they are not a deployment recipe.

```yaml
on: push
permissions: {contents: read}
jobs:
  build:
    runs-on: ubuntu-latest
    timeout-minutes: 10
    steps:
      - id: version
        run: echo "::set-output name=version::$(cat VERSION)"
      - run: echo "building ${{ steps.version.outputs.version }}"
```

### Change the relevant boundary

Write the intended output to `GITHUB_OUTPUT` with a valid record format. The comparison preserves the step ID and consumer while replacing the legacy command. Validate or correctly frame values that can contain newlines; changing the destination to an output file alone does not prevent output-record injection.

```yaml
on: push
permissions: {contents: read}
jobs:
  build:
    runs-on: ubuntu-latest
    timeout-minutes: 10
    steps:
      - id: version
        run: echo "version=$(cat VERSION)" >> "$GITHUB_OUTPUT"
      - run: echo "building ${{ steps.version.outputs.version }}"
```

### Read the result in context

The current `deprecated-commands` ID is a quality rule and remains selectable. The older security concern involving enabled legacy set-env/add-path commands is now described by unsecure-commands. The release distinguishes deprecated set-output/save-state from disabled set-env/add-path behavior.

| Input | Selected-rule result | Exit status |
|---|---|---|
| Problem example | `deprecated-commands.deprecated-command` (1 quality confirmed) | `0` |
| Comparison example | No finding from this selected rule | `0` |

These results were reproduced with the official **v0.5.0** binary, selecting only this rule and using the corresponding fixture facts. No workflow command was executed. A zero result for the comparison is scoped to this rule and these facts; other rules can still report findings. Quality findings do not set security exit bits.

[Problem source](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-positive/deprecated-commands/deprecated-command.yml) · [Problem facts](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-positive/deprecated-commands/deprecated-command.facts.json) · [Comparison source](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-negative/deprecated-commands/deprecated-command.yml) · [Comparison facts](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-negative/deprecated-commands/deprecated-command.facts.json). The sources retain the fixture authors’ situation and expected-behavior notes. The displayed comparisons include focused editorial changes where a test counterexample alone would not provide a useful remedy.

To inspect the problem fixture, save its source and fact file in one directory and run:

```bash
sisakulint --root . --rule deprecated-commands \
  --facts deprecated-command.facts.json \
  deprecated-command.yml
```

**Related checks:** [set-output-injection]({{< ref "docs/rules/set-output-injection.md" >}}) · [unsecure-commands]({{< ref "docs/rules/unsecure-commands.md" >}}) · [output-clobbering]({{< ref "docs/rules/output-clobbering.md" >}}).

<!-- sisakulint-rule-lesson:end -->

## Scope and selection

| Property | Behavior |
|---|---|
| Rule ID | `deprecated-commands` |
| Inputs | workflow files, action metadata files (`action.yml` / `action.yaml`) |
| Default selection | `always` |

Runs in the default selection unless `--skip-rule` excludes it.

This is a reliability or maintainability rule. Its findings appear in `quality_findings`. They have no security severity or CVSS, and set no exit-code bit unless `--fail-on-quality deprecated-commands` names the rule, which adds 32 to the exit code when it reports a finding.

**Expected state:** Every run script that sets an output, state, an environment variable or the PATH writes to the environment files ($GITHUB_OUTPUT, $GITHUB_STATE, $GITHUB_ENV, $GITHUB_PATH) instead of printing a workflow command.

## Findings and remedies

The detection text below is the release registry’s template. Braced names stand for report arguments; it is not an example of scan output.

### `deprecated-commands.deprecated-command`

```text
the run script of the step prints the workflow command {command}, which GitHub deprecated
```

**Consequence:** The runner adds a warning to each run of the workflow that runs the step. GitHub planned to disable both commands on 2023-05-31, and the notice of 2023-07-24 postponed the date without a new date. For set-output: once GitHub disables set-output, the step sets no output. For save-state: only the post step of the same action reads the state, and a run script has no post step, so no step reads the state that a run script saves.

**Remedy:** For set-output, write name=value to the file $GITHUB_OUTPUT; for a value of many lines, write the line name&lt;&lt;DELIM, the lines of the value and the line DELIM, where DELIM is a random text that the value does not contain. For save-state, remove the command, because no step reads the state that a run script saves.

[Finding fixture](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-positive/deprecated-commands/deprecated-command.yml) · [Counterexample fixture](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-negative/deprecated-commands/deprecated-command.yml).

### `deprecated-commands.disabled-command`

```text
the run script of the step prints the workflow command {command}, which GitHub disabled
```

**Consequence:** When ACTIONS_ALLOW_UNSECURE_COMMANDS is not true for the step, the runner fails the step. When ACTIONS_ALLOW_UNSECURE_COMMANDS is true, the command works, and each line that the step prints as a set-env or add-path command sets the environment variables or the PATH of the later steps; a value of an attacker that such a step prints is reported by the rule unsecure-commands.

**Remedy:** Write name=value to the file $GITHUB_ENV for set-env, or the directory to the file $GITHUB_PATH for add-path, and remove ACTIONS_ALLOW_UNSECURE_COMMANDS.

[Finding fixture](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-positive/deprecated-commands/disabled-command.yml) · [Counterexample fixture](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-negative/deprecated-commands/disabled-command.yml).

## Automatic fixes

This rule declares **no automatic fix**. Follow the remedy for the finding and review the workflow’s behavior after changing it.

## Coverage and uncertainty

These declarations are part of the rule, not exceptions to ignore. An undetected form produces no finding of the stated kind. An inconclusive result identifies a place the analysis could not decide. A false-positive form describes a known case where the reported consequence does not occur.

### Undetected forms

The registry explains why each form does not produce the finding kinds listed. `no-added-gain` concerns this rule’s threat; it is not a general safe-workflow verdict. Forms marked `todo` or `limitation` can still have the reported consequence.

{{< details "5 declared undetected forms" >}}

- **`other-output`** — A workflow command that a command other than echo, printf and cat prints, such as python -c in the run script or a script file of the repository, and a line that echo makes from an escape (echo -e with \n) or from the output of a $( ) in its words: the rule reads the literal text that echo, printf and cat print. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`, `repo-file`.
- **`action-output`** — A workflow command that the code of an action prints, such as setOutput of an old version of @actions/core: the rule reads the run scripts of bash and sh. Applies to all finding kinds of this rule. Registry status: `limitation`; decided by `run-time`.
- **`dynamic-command`** — A workflow command whose name comes from a variable or a ${{ }}: the rule reads a name written in the text of the run script. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`other-shell`** — A workflow command that a run script of another shell than bash or sh prints, such as pwsh, and one of a run script whose shell the rule does not decide: a step without shell: on a runner that runs-on names by a label other than a label of a GitHub-hosted runner, a step whose shell: value is bash or sh with an option that the rule does not read, such as bash -v {0}, and a step whose shell: value names bash or sh by a path on a runner that the rule does not know to have the path. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`remote-callee`** — A job or a step inside a reusable workflow of another repository (uses: owner/repo/.github/workflows/&lt;file&gt;@&lt;ref&gt;) whose content the fact workflow.definition does not give. For every rule: a run that does not ask the fact (a run without --online and without the answer in --facts). For a quality rule, also: a run where the linter asked the fact and got no answer (an answer of unknown: the GitHub API did not give the file), and a call deeper than the 3 levels of reusable workflows that the linter reads, for which the linter does not ask the fact. The rule reads a reusable workflow of another repository only from the answer of workflow.definition. For a rule that is not a quality rule (a rule with a threat), the last two forms are the inconclusive kind remote-callee-unknown, not this form. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.

{{< /details >}}

### Known false-positive forms

A fact listed for a form can remove that finding when the answer rules out its consequence.

{{< details "1 declared known false-positive forms" >}}

- **`stopped-commands`** — A workflow command printed after ::stop-commands:: and before the token that ends the stop: the runner reads no workflow command between the two. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.

{{< /details >}}

## Inspect this rule

With `sisakulint` on `PATH`:

```bash
sisakulint --explain deprecated-commands
sisakulint --root . --rule deprecated-commands --format json
sisakulint --examples=deprecated-commands --html deprecated-commands-examples.html
```

The first command prints the complete rule contract. The second runs only this rule on the current repository. The third renders the release’s embedded examples using each example’s own fact answers. When a repository fact is needed, supply `--repo owner/name` together with appropriate `--facts`, `--fact`, or `--online` options.

## Sources

- [Rule declaration and implementation, v0.5.0](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/deprecatedcommands.go).
- [Released finding fixtures](https://github.com/gh-intel/sisakulint/tree/v0.5.0/actions/rules/examples/true-positive/deprecated-commands).
- [Released counterexample fixtures](https://github.com/gh-intel/sisakulint/tree/v0.5.0/actions/rules/examples/true-negative/deprecated-commands).
- [Registry contract](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/lint/schema/registry-v0.json) and [rule selection](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/lint/defaultrun.go).
- [CLI and report behavior](https://github.com/gh-intel/sisakulint/blob/v0.5.0/README.md).
