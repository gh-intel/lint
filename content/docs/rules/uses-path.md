---
title: "uses-path"
weight: 114
---

# `uses-path`

**Quality rule**

A step's uses writes its owner, repository or path with parts that GitHub drops or resolves (empty parts such as // or a / before @, a part that is . or .., or, in a uses of another repository, a backslash, which GitHub reads as /), or with .. that goes above the root of the repository or of the workspace, so that the uses as written does not name the action that runs.

This page follows the [Rule declaration](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/usespath.go) and its released registry. [All current rules and reference version]({{< ref "docs/rules/_index.md" >}}).

<!-- sisakulint-rule-lesson:start -->

## Understand the problem

The path spelling in `uses` should make the action that runs clear to a reviewer. GitHub normalizes certain path components, so a reference containing `..`, redundant separators, or other supported alternate spellings can execute a different-looking path from the one a reader first notices.

### Follow the example

The example says `actions/cache/restore/../save`. Normalizing the parent component selects `actions/cache/save`, even though the word `restore` appears first. A review or policy that interprets the raw spelling incorrectly can misunderstand which operation the workflow performs.

The following YAML is an analysis example adapted from the released fixtures. Its action references, sample files, and supplied facts illustrate the rule; they are not a deployment recipe.

```yaml
on: push
jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - run: make
      - uses: actions/cache/restore/../save@0057852bfaa89a56745cba8c7296529d2fc39830
        with:
          path: build
          key: build-${{ github.sha }}
```

### Change the relevant boundary

Write the canonical path directly, as the comparison does with `actions/cache/save`. Also resolve paths that escape the repository or workspace rather than treating normalization as a harmless cosmetic change. Keep the action reference pinned after correcting the path.

```yaml
on: push
jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - run: make
      - uses: actions/cache/save@0057852bfaa89a56745cba8c7296529d2fc39830
        with:
          path: build
          key: build-${{ github.sha }}
```

### Read the result in context

This quality rule reports ambiguity or invalid resolution in supported path forms; it does not establish the selected action's trustworthiness. A policy allowlist and vulnerability check must evaluate the action actually selected, not just a visually reassuring substring of the original reference.

| Input | Selected-rule result | Exit status |
|---|---|---|
| Problem example | `uses-path.unnormalized-path` (1 quality confirmed) | `0` |
| Comparison example | No finding from this selected rule | `0` |

These results were reproduced with the official **v0.5.0** binary, selecting only this rule and using the corresponding fixture facts. No workflow command was executed. A zero result for the comparison is scoped to this rule and these facts; other rules can still report findings. Quality findings do not set security exit bits.

[Problem source](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-positive/uses-path/unnormalized-path.yml) · [Problem facts](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-positive/uses-path/unnormalized-path.facts.json) · [Comparison source](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-negative/uses-path/unnormalized-path.yml) · [Comparison facts](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-negative/uses-path/unnormalized-path.facts.json). The sources retain the fixture authors’ situation and expected-behavior notes. The displayed comparisons include focused editorial changes where a test counterexample alone would not provide a useful remedy.

To inspect the problem fixture, save its source and fact file in one directory and run:

```bash
sisakulint --root . --rule uses-path \
  --facts unnormalized-path.facts.json \
  unnormalized-path.yml
```

**Related checks:** [action-list]({{< ref "docs/rules/action-list.md" >}}) · [commit-sha]({{< ref "docs/rules/commit-sha.md" >}}) · [cache-poisoning]({{< ref "docs/rules/cache-poisoning.md" >}}).

<!-- sisakulint-rule-lesson:end -->

## Scope and selection

| Property | Behavior |
|---|---|
| Rule ID | `uses-path` |
| Inputs | workflow files, action metadata files (`action.yml` / `action.yaml`) |
| Default selection | `always` |

Runs in the default selection unless `--skip-rule` excludes it.

This is a reliability or maintainability rule. Its findings appear in `quality_findings`. They have no security severity or CVSS, and set no exit-code bit unless `--fail-on-quality uses-path` names the rule, which adds 32 to the exit code when it reports a finding.

**Expected state:** Every uses names the action that runs as GitHub reads the uses: no empty part, no part that is . or .. (the ./ at the start of a local action stays), and / between the parts.

## Findings and remedies

The detection text below is the release registry’s template. Braced names stand for report arguments; it is not an example of scan output.

### `uses-path.outside-repository`

```text
the path of the uses {uses} goes with .. above the root of the repository that the uses names
```

**Consequence:** The runner puts each action that the job downloads in _actions/&lt;owner&gt;/&lt;repo&gt;/&lt;ref&gt; on the runner, and runs the action of the directory that the path names, outside the repository that the uses names. When another uses of the job, or of a composite action that the job uses, downloads an action into that directory, the step runs that action; when no uses does, the job fails before the steps of the job run. The ref after @ does not decide the code that runs. For a uses of another repository whose path stays in _actions, commit-sha reports, on this step, the ref of the action that runs when that ref is not a full commit SHA.

**Remedy:** Write a uses of the action that is meant to run, as owner/repo/path@ref of that action (/path only when the action is in a directory of the repository), without ..

[Finding fixture](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-positive/uses-path/outside-repository.yml) · [Counterexample fixture](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-negative/uses-path/outside-repository.yml).

### `uses-path.outside-workspace`

```text
the path of the uses {uses} goes with .. above the root of the workspace
```

**Consequence:** The runner resolves the path from the workspace of the job; a ./ uses of an action.yml is resolved from the workspace of the job that runs the action, too. The .. takes the path to a directory of the runner above the workspace, so the step runs an action of the checked-out repository only when the path comes back into the workspace through the name of the directory of the workspace; otherwise the step runs what earlier steps and the runner put in another directory of the runner.

**Remedy:** Write ./ and the path of the action from the root of the workspace, without ..

[Finding fixture](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-positive/uses-path/outside-workspace.yml) · [Counterexample fixture](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-negative/uses-path/outside-workspace.yml).

### `uses-path.unnormalized-path`

```text
the uses {uses} has parts that GitHub drops or resolves, and GitHub reads the uses as {normalized}
```

**Consequence:** GitHub runs the action of the uses as GitHub reads the uses, not as the uses is written; a person or a tool that reads the uses as written may take the uses for a different action.

**Remedy:** Write the uses as GitHub reads the uses: no empty part, no part that is . or .. (the ./ at the start of a local action stays), and / between the parts.

[Finding fixture](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-positive/uses-path/unnormalized-path.yml) · [Counterexample fixture](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-negative/uses-path/unnormalized-path.yml).

## Automatic fixes

This rule declares **no automatic fix**. Follow the remedy for the finding and review the workflow’s behavior after changing it.

## Coverage and uncertainty

These declarations are part of the rule, not exceptions to ignore. An undetected form produces no finding of the stated kind. An inconclusive result identifies a place the analysis could not decide. A false-positive form describes a known case where the reported consequence does not occur.

### Undetected forms

The registry explains why each form does not produce the finding kinds listed. `no-added-gain` concerns this rule’s threat; it is not a general safe-workflow verdict. Forms marked `todo` or `limitation` can still have the reported consequence.

{{< details "3 declared undetected forms" >}}

- **`folded-uses`** — A uses written as ${{ }} around a string literal (not a folded scalar of YAML), such as ${{ 'actions/checkout/./@v4' }}, which GitHub reads as the string: the rule reads only a uses written as the string itself. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`windows-runner`** — A job on a Windows runner, where how the runner reads a backslash in a ./ or $/ path, and a path that differs from a directory only in upper and lower case, was not observed: the rule reads the uses as a Linux runner reads the uses, and does not look at letter case. Applies to all finding kinds of this rule. Registry status: `limitation`; decided by `run-time`.
- **`remote-callee`** — A job or a step inside a reusable workflow of another repository (uses: owner/repo/.github/workflows/&lt;file&gt;@&lt;ref&gt;) whose content the fact workflow.definition does not give. For every rule: a run that does not ask the fact (a run without --online and without the answer in --facts). For a quality rule, also: a run where the linter asked the fact and got no answer (an answer of unknown: the GitHub API did not give the file), and a call deeper than the 3 levels of reusable workflows that the linter reads, for which the linter does not ask the fact. The rule reads a reusable workflow of another repository only from the answer of workflow.definition. For a rule that is not a quality rule (a rule with a threat), the last two forms are the inconclusive kind remote-callee-unknown, not this form. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.

{{< /details >}}

### Known false-positive forms

A fact listed for a form can remove that finding when the answer rules out its consequence.

The documented registry declares no entries in this category. This is not a claim of complete detection.

## Inspect this rule

With `sisakulint` on `PATH`:

```bash
sisakulint --explain uses-path
sisakulint --root . --rule uses-path --format json
sisakulint --examples=uses-path --html uses-path-examples.html
```

The first command prints the complete rule contract. The second runs only this rule on the current repository. The third renders the release’s embedded examples using each example’s own fact answers. When a repository fact is needed, supply `--repo owner/name` together with appropriate `--facts`, `--fact`, or `--online` options.

## Migration from older rule IDs

Earlier releases used `obfuscation` for checks now covered wholly or partly by this rule. Those legacy IDs are not selectable in the documented registry. See the [published migration mapping](https://github.com/gh-intel/sisakulint/blob/v0.5.0/MIGRATION.md#6-rule-names-and-the-rules-that-run).

## Sources

- [Rule declaration and implementation, v0.5.0](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/usespath.go).
- [Released finding fixtures](https://github.com/gh-intel/sisakulint/tree/v0.5.0/actions/rules/examples/true-positive/uses-path).
- [Released counterexample fixtures](https://github.com/gh-intel/sisakulint/tree/v0.5.0/actions/rules/examples/true-negative/uses-path).
- [Registry contract](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/lint/schema/registry-v0.json) and [rule selection](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/lint/defaultrun.go).
- [CLI and report behavior](https://github.com/gh-intel/sisakulint/blob/v0.5.0/README.md).
