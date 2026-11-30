---
title: "uses-path"
weight: 112
---

# `uses-path`

**sisakulint v0.4.2 · Quality rule**

A step's uses writes its owner, repository or path with parts that GitHub drops or resolves (empty parts such as // or a / before @, a part that is . or .., or, in a uses of another repository, a backslash, which GitHub reads as /), or with .. that goes above the root of the repository or of the workspace, so that the uses as written does not name the action that runs.

This page follows the [v0.4.2 rule declaration](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/rules/usespath.go) and the registry emitted by that release. [All current rules]({{< ref "docs/rules/_index.md" >}}).

## Scope and selection

| Property | v0.4.2 behavior |
|---|---|
| Rule ID | `uses-path` |
| Inputs | workflow files, action metadata files (`action.yml` / `action.yaml`) |
| Default selection | `always` |

Runs in the default selection unless `--skip-rule` excludes it.

This is a reliability or maintainability rule. Its findings appear in `quality_findings`. They have no security severity or CVSS, and do not set an exit-code bit.

**Expected state:** Every uses names the action that runs as GitHub reads the uses: no empty part, no part that is . or .. (the ./ at the start of a local action stays), and / between the parts.

## Findings and remedies

The detection text below is the release registry’s template. Braced names stand for report arguments; it is not an example of scan output.

### `uses-path.outside-repository`

```text
the path of the uses {uses} goes with .. above the root of the repository that the uses names
```

**Consequence:** The runner puts each action that the job downloads in _actions/&lt;owner&gt;/&lt;repo&gt;/&lt;ref&gt; on the runner, and runs the action of the directory that the path names, outside the repository that the uses names. When another uses of the job, or of a composite action that the job uses, downloads an action into that directory, the step runs that action; when no uses does, the job fails before the steps of the job run. The ref after @ does not decide the code that runs. For a uses of another repository whose path stays in _actions, commit-sha reports, on this step, the ref of the action that runs when that ref is not a full commit SHA.

**Remedy:** Write a uses of the action that is meant to run, as owner/repo/path@ref of that action (/path only when the action is in a directory of the repository), without ..

[Finding fixture](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/rules/examples/true-positive/uses-path/outside-repository.yml) · [Counterexample fixture](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/rules/examples/true-negative/uses-path/outside-repository.yml). These are files in the public v0.4.2 tag.

### `uses-path.outside-workspace`

```text
the path of the uses {uses} goes with .. above the root of the workspace
```

**Consequence:** The runner resolves the path from the workspace of the job; a ./ uses of an action.yml is resolved from the workspace of the job that runs the action, too. The .. takes the path to a directory of the runner above the workspace, so the step runs an action of the checked-out repository only when the path comes back into the workspace through the name of the directory of the workspace; otherwise the step runs what earlier steps and the runner put in another directory of the runner.

**Remedy:** Write ./ and the path of the action from the root of the workspace, without ..

[Finding fixture](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/rules/examples/true-positive/uses-path/outside-workspace.yml) · [Counterexample fixture](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/rules/examples/true-negative/uses-path/outside-workspace.yml). These are files in the public v0.4.2 tag.

### `uses-path.unnormalized-path`

```text
the uses {uses} has parts that GitHub drops or resolves, and GitHub reads the uses as {normalized}
```

**Consequence:** GitHub runs the action of the uses as GitHub reads the uses, not as the uses is written; a person or a tool that reads the uses as written may take the uses for a different action.

**Remedy:** Write the uses as GitHub reads the uses: no empty part, no part that is . or .. (the ./ at the start of a local action stays), and / between the parts.

[Finding fixture](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/rules/examples/true-positive/uses-path/unnormalized-path.yml) · [Counterexample fixture](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/rules/examples/true-negative/uses-path/unnormalized-path.yml). These are files in the public v0.4.2 tag.

## Automatic fixes

This rule declares **no automatic fix** in v0.4.2. Follow the remedy for the finding and review the workflow’s behavior after changing it.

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

The v0.4.2 registry declares no entries in this category. This is not a claim of complete detection.

## Inspect this rule

With the v0.4.2 binary on `PATH`:

```bash
sisakulint --explain uses-path
sisakulint --root . --rule uses-path --format json
sisakulint --examples=uses-path --html uses-path-examples.html
```

The first command prints the complete rule contract. The second runs only this rule on the current repository. The third renders the release’s embedded examples using each example’s own fact answers. When a repository fact is needed, supply `--repo owner/name` together with appropriate `--facts`, `--fact`, or `--online` options.

## Migration from older rule IDs

Earlier releases used `obfuscation` for checks now covered wholly or partly by this rule. Those legacy IDs are not selectable in v0.4.2. See the [published migration mapping](https://github.com/gh-intel/sisakulint/blob/v0.4.2/MIGRATION.md#6-rule-names-and-the-rules-that-run).

## Sources

- [Rule declaration and implementation, v0.4.2](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/rules/usespath.go).
- [Released finding fixtures](https://github.com/gh-intel/sisakulint/tree/v0.4.2/actions/rules/examples/true-positive/uses-path).
- [Released counterexample fixtures](https://github.com/gh-intel/sisakulint/tree/v0.4.2/actions/rules/examples/true-negative/uses-path).
- [Registry contract](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/lint/schema/registry-v0.json) and [rule selection](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/lint/defaultrun.go).
- [CLI and report behavior](https://github.com/gh-intel/sisakulint/blob/v0.4.2/README.md).
