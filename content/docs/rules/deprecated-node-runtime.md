---
title: "deprecated-node-runtime"
weight: 107
---

# `deprecated-node-runtime`

**Quality rule**

An action.yml of the repository, or an action of another repository that a step uses, declares an older Node.js version than node24; an env sets a setting of the Node.js version of actions; or actions/setup-node sets up a Node.js version whose support ended.

This page follows the [Rule declaration](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/deprecatednoderuntime.go) and its released registry. [All current rules and reference version]({{< ref "docs/rules/_index.md" >}}).

<!-- sisakulint-rule-lesson:start -->

## Understand the problem

A workflow can involve two different Node.js runtimes: the runtime an action declares in its own metadata and the version setup-node installs for project commands. Updating one does not necessarily update the other. This rule checks supported declarations, settings, and setup-node versions against the release's runtime policy.

### Follow the example

The shown fixture installs Node.js 20 for project tests. In the documentation's verification baseline, that version is beyond the support window modeled by the rule. The action used to install it has its own runtime, independent of the `node-version` input.

The following YAML is an analysis example adapted from the released fixtures. Its action references, sample files, and supplied facts illustrate the rule; they are not a deployment recipe.

```yaml
on: push
permissions: {contents: read}
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/setup-node@v5
        with:
          node-version: 20
      - run: npm test
```

### Change the relevant boundary

Choose a supported project runtime and verify your application against it; the comparison uses Node.js 24. For an old `runs.using` declaration, update the action implementation and its declared runtime instead. For a third-party action, move to a maintained compatible release rather than assuming a setup-node step changes its internal runtime.

```yaml
on: push
permissions: {contents: read}
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/setup-node@v5
        with:
          node-version: 24
      - run: npm test
```

### Read the result in context

Runtime support policy changes over time. The recorded example describes the tagged linter's checks, and the source links below preserve that baseline. A newer runtime may require dependency or behavior changes, so this rule does not offer an automatic migration fix.

| Input | Selected-rule result | Exit status |
|---|---|---|
| Problem example | `deprecated-node-runtime.eol-node-version` (1 quality confirmed) | `0` |
| Comparison example | No finding from this selected rule | `0` |

These results were reproduced with the official **v0.5.0** binary, selecting only this rule and using the corresponding fixture facts. No workflow command was executed. A zero result for the comparison is scoped to this rule and these facts; other rules can still report findings. Quality findings do not set security exit bits.

[Problem source](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-positive/deprecated-node-runtime/eol-node-version.yml) · [Problem facts](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-positive/deprecated-node-runtime/eol-node-version.facts.json) · [Comparison source](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-negative/deprecated-node-runtime/eol-node-version.yml) · [Comparison facts](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-negative/deprecated-node-runtime/eol-node-version.facts.json). The sources retain the fixture authors’ situation and expected-behavior notes. The displayed comparisons include focused editorial changes where a test counterexample alone would not provide a useful remedy.

To inspect the problem fixture, save its source and fact file in one directory and run:

```bash
sisakulint --root . --rule deprecated-node-runtime \
  --facts eol-node-version.facts.json \
  eol-node-version.yml
```

**Related checks:** [archived-uses]({{< ref "docs/rules/archived-uses.md" >}}) · [dependabot-github-actions]({{< ref "docs/rules/dependabot-github-actions.md" >}}) · [known-vulnerable-actions]({{< ref "docs/rules/known-vulnerable-actions.md" >}}).

<!-- sisakulint-rule-lesson:end -->

## Scope and selection

| Property | Behavior |
|---|---|
| Rule ID | `deprecated-node-runtime` |
| Inputs | workflow files, action metadata files (`action.yml` / `action.yaml`) |
| Default selection | `facts` |

Runs when explicitly selected, when `--online` is enabled, or when `--facts` / `--fact` supplies a found or absent answer for `action.runs-using`.

This is a reliability or maintainability rule. Its findings appear in `quality_findings`. They have no security severity or CVSS, and set no exit-code bit unless `--fail-on-quality deprecated-node-runtime` names the rule, which adds 32 to the exit code when it reports a finding.

**Expected state:** Every JavaScript action (an action whose runs.using names a Node.js version) declares runs.using: node24 or later; no env sets ACTIONS_ALLOW_USE_UNSECURE_NODE_VERSION or FORCE_JAVASCRIPT_ACTIONS_TO_NODE20; and the node-version of actions/setup-node names a Node.js version that is still supported.

## Findings and remedies

The detection text below is the release registry’s template. Braced names stand for report arguments; it is not an example of scan output.

### `deprecated-node-runtime.declared-runtime`

```text
the action declares runs.using: {runs_using}, an older Node.js version than node24
```

**Consequence:** GitHub-hosted runners run the action on Node.js 24 (seen on 2026-10-20), not on the Node.js version that the action declares, and add a warning to every run of every job that uses the action; code of the action that depends on the declared Node.js version may behave differently on Node.js 24.

**Remedy:** Change runs.using to node24, and test the action on Node.js 24.

[Finding fixture](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-positive/deprecated-node-runtime/declared-runtime.action.yml) · [Counterexample fixture](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-negative/deprecated-node-runtime/declared-runtime.action.yml).

### `deprecated-node-runtime.eol-node-version`

```text
node-version {node_version} names Node.js {major}, whose support ended on {end_of_life}
```

**Consequence:** The steps after actions/setup-node run their commands on a Node.js version that no longer gets security fixes.

**Remedy:** Set node-version to a Node.js version that is still supported.

[Finding fixture](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-positive/deprecated-node-runtime/eol-node-version.yml) · [Counterexample fixture](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-negative/deprecated-node-runtime/eol-node-version.yml).

### `deprecated-node-runtime.runtime-setting`

```text
the env sets {name}, a setting of the Node.js version that runs actions; the setting is reported whatever its value
```

**Consequence:** GitHub-hosted runners do not obey the setting (seen on 2026-10-20) and run an action that declares node12, node16 or node20 on Node.js 24, so the setting does nothing there; on a runner that obeys ACTIONS_ALLOW_USE_UNSECURE_NODE_VERSION with the value true, the actions that declare node12, node16 or node20 run on Node.js 20, which no longer gets security fixes.

**Remedy:** Remove the setting; for an action that declares node12, node16 or node20, use a version of the action whose runs.using is node24.

[Finding fixture](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-positive/deprecated-node-runtime/runtime-setting.yml) · [Counterexample fixture](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-negative/deprecated-node-runtime/runtime-setting.yml).

### `deprecated-node-runtime.used-action`

```text
the action {uses} declares runs.using: {runs_using}, an older Node.js version than node24
```

**Consequence:** GitHub-hosted runners run the action on Node.js 24 (seen on 2026-10-20), not on the Node.js version that the action declares, and add a warning to every run of every job that uses the action; code of the action that depends on the declared Node.js version may behave differently on Node.js 24.

**Remedy:** Use a version of the action whose runs.using is node24, ask the maintainer of the action for such a version, or replace the action with one that is maintained.

**Facts used by this finding kind:** `action.runs-using`.

[Finding fixture](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-positive/deprecated-node-runtime/used-action.yml) · [Counterexample fixture](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-negative/deprecated-node-runtime/used-action.yml).

## Automatic fixes

This rule declares **no automatic fix**. Follow the remedy for the finding and review the workflow’s behavior after changing it.

## Coverage and uncertainty

These declarations are part of the rule, not exceptions to ignore. An undetected form produces no finding of the stated kind. An inconclusive result identifies a place the analysis could not decide. A false-positive form describes a known case where the reported consequence does not occur.

### Undetected forms

The registry explains why each form does not produce the finding kinds listed. `no-added-gain` concerns this rule’s threat; it is not a general safe-workflow verdict. Forms marked `todo` or `limitation` can still have the reported consequence.

{{< details "7 declared undetected forms" >}}

- **`remote-composite`** — A uses inside the action.yml of a composite action of another repository (a step of that composite action, not the uses that names the composite action) when action.definition has no answer for the composite action (a run without --online and without the answer in --facts, an answer of unknown, or an action deeper than the 4 levels of actions the linter reads): the rule reads the steps of a composite action of another repository only from the answer. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.
- **`node-version-alias`** — A node-version of actions/setup-node that is an alias (lts/hydrogen), a range (&gt;=18) or a build that is not a release (16-nightly, canary), which may resolve to a version whose support ended: the version is chosen when the workflow runs, and the rule reads only a version (18, v18, 18.x). Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.
- **`node-version-expression`** — A node-version of actions/setup-node written as a ${{ }}, such as a variable of a matrix: the rule reads only a version written as it is. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`node-version-file`** — A node-version-file of actions/setup-node, such as .nvmrc: the rule does not read the file. Applies to all finding kinds of this rule. Registry status: `todo`; requires `repo-file`.
- **`github-env`** — A setting of the Node.js version of actions written to $GITHUB_ENV by a step (echo ACTIONS_ALLOW_USE_UNSECURE_NODE_VERSION=true &gt;&gt; $GITHUB_ENV): the rule reads the keys of env only. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`later-eol`** — A node-version of a major version of Node.js whose support ends after the table of the rule was written (2026-10-20): after the end of the support (Node.js 22: 2027-04-30), the rule does not report the node-version, since the table has only the major versions whose support had ended on 2026-10-20. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.
- **`remote-callee`** — A job or a step inside a reusable workflow of another repository (uses: owner/repo/.github/workflows/&lt;file&gt;@&lt;ref&gt;) whose content the fact workflow.definition does not give. For every rule: a run that does not ask the fact (a run without --online and without the answer in --facts). For a quality rule, also: a run where the linter asked the fact and got no answer (an answer of unknown: the GitHub API did not give the file), and a call deeper than the 3 levels of reusable workflows that the linter reads, for which the linter does not ask the fact. The rule reads a reusable workflow of another repository only from the answer of workflow.definition. For a rule that is not a quality rule (a rule with a threat), the last two forms are the inconclusive kind remote-callee-unknown, not this form. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.

{{< /details >}}

### Known false-positive forms

A fact listed for a form can remove that finding when the answer rules out its consequence.

The documented registry declares no entries in this category. This is not a claim of complete detection.

## Inspect this rule

With `sisakulint` on `PATH`:

```bash
sisakulint --explain deprecated-node-runtime
sisakulint --root . --rule deprecated-node-runtime --format json
sisakulint --examples=deprecated-node-runtime --html deprecated-node-runtime-examples.html
```

The first command prints the complete rule contract. The second runs only this rule on the current repository. The third renders the release’s embedded examples using each example’s own fact answers. When a repository fact is needed, supply `--repo owner/name` together with appropriate `--facts`, `--fact`, or `--online` options.

## Sources

- [Rule declaration and implementation, v0.5.0](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/deprecatednoderuntime.go).
- [Released finding fixtures](https://github.com/gh-intel/sisakulint/tree/v0.5.0/actions/rules/examples/true-positive/deprecated-node-runtime).
- [Released counterexample fixtures](https://github.com/gh-intel/sisakulint/tree/v0.5.0/actions/rules/examples/true-negative/deprecated-node-runtime).
- [Registry contract](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/lint/schema/registry-v0.json) and [rule selection](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/lint/defaultrun.go).
- [CLI and report behavior](https://github.com/gh-intel/sisakulint/blob/v0.5.0/README.md).
