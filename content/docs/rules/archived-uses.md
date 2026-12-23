---
title: "archived-uses"
weight: 101
---

# `archived-uses`

**Quality rule**

A uses names an action or a reusable workflow of a repository that is archived.

This page follows the [Rule declaration](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/archiveduses.go) and its released registry. [All current rules and reference version]({{< ref "docs/rules/_index.md" >}}).

<!-- sisakulint-rule-lesson:start -->

## Understand the problem

An archived action repository can continue to be downloaded and executed. Archiving does not immediately make its code broken, but it is a maintenance signal: changes and fixes cannot be published there while the repository remains archived. This rule surfaces that signal so dependency ownership does not go unnoticed.

### Follow the example

The fixture uses an archived release action, with the archived status supplied as a repository fact. The linter does not infer a specific vulnerability from that status. It identifies a dependency for which the team should make an explicit maintenance decision.

The following YAML is an analysis example adapted from the released fixtures. Its action references, sample files, and supplied facts illustrate the rule; they are not a deployment recipe.

```yaml
on: push
permissions: {contents: write}
jobs:
  release:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/create-release@v1
        with:
          tag_name: v1.0.0
        env:
          GITHUB_TOKEN: ${{ github.token }}
```

### Change the relevant boundary

Review a maintained replacement, a supported native command, or a deliberately maintained fork, then migrate the actual operation and its authentication. The comparison fixture uses a different, unarchived action to demonstrate the status boundary; checkout is **not** a functional replacement for release creation. Validate the chosen replacement's behavior before adopting it.

```yaml
on: push
permissions: {contents: read}
jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v5
        with:
          persist-credentials: false
```

### Read the result in context

Archive status can change, and a non-archived repository can also be inactive. This quality rule reports a concrete metadata fact, not a complete maintenance score or vulnerability assessment. Continue pinning, reviewing release changes, and checking advisory data.

| Input | Selected-rule result | Exit status |
|---|---|---|
| Problem example | `archived-uses.archived-repository` (1 quality confirmed) | `0` |
| Comparison example | No finding from this selected rule | `0` |

These results were reproduced with the official **v0.5.0** binary, selecting only this rule and using the corresponding fixture facts. No workflow command was executed. A zero result for the comparison is scoped to this rule and these facts; other rules can still report findings. Quality findings do not set security exit bits.

[Problem source](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-positive/archived-uses/archived-repository.yml) · [Problem facts](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-positive/archived-uses/archived-repository.facts.json) · [Comparison source](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-negative/archived-uses/archived-repository.yml) · [Comparison facts](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-negative/archived-uses/archived-repository.facts.json). The sources retain the fixture authors’ situation and expected-behavior notes. The displayed comparisons include focused editorial changes where a test counterexample alone would not provide a useful remedy.

To inspect the problem fixture, save its source and fact file in one directory and run:

```bash
sisakulint --root . --rule archived-uses \
  --facts archived-repository.facts.json \
  archived-repository.yml
```

**Related checks:** [known-vulnerable-actions]({{< ref "docs/rules/known-vulnerable-actions.md" >}}) · [dependabot-github-actions]({{< ref "docs/rules/dependabot-github-actions.md" >}}) · [commit-sha]({{< ref "docs/rules/commit-sha.md" >}}).

<!-- sisakulint-rule-lesson:end -->

## Scope and selection

| Property | Behavior |
|---|---|
| Rule ID | `archived-uses` |
| Inputs | workflow files, action metadata files (`action.yml` / `action.yaml`) |
| Default selection | `facts` |

Runs when explicitly selected, when `--online` is enabled, or when `--facts` / `--fact` supplies a found or absent answer for `repo.archived`.

This is a reliability or maintainability rule. Its findings appear in `quality_findings`. They have no security severity or CVSS, and set no exit-code bit unless `--fail-on-quality archived-uses` names the rule, which adds 32 to the exit code when it reports a finding.

**Expected state:** Every uses that names an action or a reusable workflow of another repository names one of a repository that is not archived.

## Findings and remedies

The detection text below is the release registry’s template. Braced names stand for report arguments; it is not an example of scan output.

### `archived-uses.archived-repository`

```text
{uses} names {repo}, a repository that is archived
```

**Consequence:** An archived repository is read-only and is no longer maintained: when an error or a vulnerability is found in the action or the reusable workflow, the repository gets no fixed version, and the runner still runs the version that the uses names (the rule known-vulnerable-actions of this linter reports an advisory of the GitHub Advisory Database about the action).

**Remedy:** Replace the action or the reusable workflow with one that is maintained, or fork the repository, maintain the fork, and point the uses to the fork.

**Facts used by this finding kind:** `repo.archived`.

[Finding fixture](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-positive/archived-uses/archived-repository.yml) · [Counterexample fixture](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-negative/archived-uses/archived-repository.yml).

## Automatic fixes

This rule declares **no automatic fix**. Follow the remedy for the finding and review the workflow’s behavior after changing it.

## Coverage and uncertainty

These declarations are part of the rule, not exceptions to ignore. An undetected form produces no finding of the stated kind. An inconclusive result identifies a place the analysis could not decide. A false-positive form describes a known case where the reported consequence does not occur.

### Undetected forms

The registry explains why each form does not produce the finding kinds listed. `no-added-gain` concerns this rule’s threat; it is not a general safe-workflow verdict. Forms marked `todo` or `limitation` can still have the reported consequence.

{{< details "2 declared undetected forms" >}}

- **`remote-composite`** — A uses inside the action.yml of a composite action of another repository (a step of that composite action, not the uses that names the composite action) when action.definition has no answer for the composite action (a run without --online and without the answer in --facts, an answer of unknown, or an action deeper than the 4 levels of actions the linter reads): the rule reads the steps of a composite action of another repository only from the answer. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.
- **`remote-callee`** — A job or a step inside a reusable workflow of another repository (uses: owner/repo/.github/workflows/&lt;file&gt;@&lt;ref&gt;) whose content the fact workflow.definition does not give. For every rule: a run that does not ask the fact (a run without --online and without the answer in --facts). For a quality rule, also: a run where the linter asked the fact and got no answer (an answer of unknown: the GitHub API did not give the file), and a call deeper than the 3 levels of reusable workflows that the linter reads, for which the linter does not ask the fact. The rule reads a reusable workflow of another repository only from the answer of workflow.definition. For a rule that is not a quality rule (a rule with a threat), the last two forms are the inconclusive kind remote-callee-unknown, not this form. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.

{{< /details >}}

### Known false-positive forms

A fact listed for a form can remove that finding when the answer rules out its consequence.

The documented registry declares no entries in this category. This is not a claim of complete detection.

## Inspect this rule

With `sisakulint` on `PATH`:

```bash
sisakulint --explain archived-uses
sisakulint --root . --rule archived-uses --format json
sisakulint --examples=archived-uses --html archived-uses-examples.html
```

The first command prints the complete rule contract. The second runs only this rule on the current repository. The third renders the release’s embedded examples using each example’s own fact answers. When a repository fact is needed, supply `--repo owner/name` together with appropriate `--facts`, `--fact`, or `--online` options.

## Sources

- [Rule declaration and implementation, v0.5.0](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/archiveduses.go).
- [Released finding fixtures](https://github.com/gh-intel/sisakulint/tree/v0.5.0/actions/rules/examples/true-positive/archived-uses).
- [Released counterexample fixtures](https://github.com/gh-intel/sisakulint/tree/v0.5.0/actions/rules/examples/true-negative/archived-uses).
- [Registry contract](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/lint/schema/registry-v0.json) and [rule selection](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/lint/defaultrun.go).
- [CLI and report behavior](https://github.com/gh-intel/sisakulint/blob/v0.5.0/README.md).
