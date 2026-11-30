---
title: "archived-uses"
weight: 101
---

# `archived-uses`

**sisakulint v0.4.2 · Quality rule**

A uses names an action or a reusable workflow of a repository that is archived.

This page follows the [v0.4.2 rule declaration](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/rules/archiveduses.go) and the registry emitted by that release. [All current rules]({{< ref "docs/rules/_index.md" >}}).

## Scope and selection

| Property | v0.4.2 behavior |
|---|---|
| Rule ID | `archived-uses` |
| Inputs | workflow files, action metadata files (`action.yml` / `action.yaml`) |
| Default selection | `facts` |

Runs when explicitly selected, when `--online` is enabled, or when `--facts` / `--fact` supplies a found or absent answer for `repo.archived`.

This is a reliability or maintainability rule. Its findings appear in `quality_findings`. They have no security severity or CVSS, and do not set an exit-code bit.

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

[Finding fixture](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/rules/examples/true-positive/archived-uses/archived-repository.yml) · [Counterexample fixture](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/rules/examples/true-negative/archived-uses/archived-repository.yml). These are files in the public v0.4.2 tag.

## Automatic fixes

This rule declares **no automatic fix** in v0.4.2. Follow the remedy for the finding and review the workflow’s behavior after changing it.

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

The v0.4.2 registry declares no entries in this category. This is not a claim of complete detection.

## Inspect this rule

With the v0.4.2 binary on `PATH`:

```bash
sisakulint --explain archived-uses
sisakulint --root . --rule archived-uses --format json
sisakulint --examples=archived-uses --html archived-uses-examples.html
```

The first command prints the complete rule contract. The second runs only this rule on the current repository. The third renders the release’s embedded examples using each example’s own fact answers. When a repository fact is needed, supply `--repo owner/name` together with appropriate `--facts`, `--fact`, or `--online` options.

## Sources

- [Rule declaration and implementation, v0.4.2](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/rules/archiveduses.go).
- [Released finding fixtures](https://github.com/gh-intel/sisakulint/tree/v0.4.2/actions/rules/examples/true-positive/archived-uses).
- [Released counterexample fixtures](https://github.com/gh-intel/sisakulint/tree/v0.4.2/actions/rules/examples/true-negative/archived-uses).
- [Registry contract](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/lint/schema/registry-v0.json) and [rule selection](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/lint/defaultrun.go).
- [CLI and report behavior](https://github.com/gh-intel/sisakulint/blob/v0.4.2/README.md).
