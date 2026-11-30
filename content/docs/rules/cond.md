---
title: "cond"
weight: 103
---

# `cond`

**sisakulint v0.4.2 · Quality rule**

An if has text outside its ${{ }} (white space counts as text in an action.yml, not in a workflow), or more than one ${{ }}, and GitHub reads such an if as a string, which is true whatever the expressions in the if give.

This page follows the [v0.4.2 rule declaration](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/rules/cond.go) and the registry emitted by that release. [All current rules]({{< ref "docs/rules/_index.md" >}}).

## Scope and selection

| Property | v0.4.2 behavior |
|---|---|
| Rule ID | `cond` |
| Inputs | workflow files, action metadata files (`action.yml` / `action.yaml`) |
| Default selection | `always` |

Runs in the default selection unless `--skip-rule` excludes it.

This is a reliability or maintainability rule. Its findings appear in `quality_findings`. They have no security severity or CVSS, and do not set an exit-code bit.

**Expected state:** Every if of a job or a step is one ${{ }}, with at most white space around the ${{ }} in a workflow and nothing around the ${{ }} in an action.yml, or a condition written without ${{ }}, in a workflow and in an action.yml.

## Findings and remedies

The detection text below is the release registry’s template. Braced names stand for report arguments; it is not an example of scan output.

### `cond.mixed-text`

```text
the if {condition} has text outside its ${{ }} (in an action.yml, a space or a line break counts as text too), or more than one ${{ }}, so GitHub reads the if as a string
```

**Consequence:** GitHub joins the text and the values of the expressions into one string; the string is not empty, so the string is true whatever the expressions give. When no ${{ }} of the if calls a status function (always(), cancelled(), failure() or success()), GitHub adds success() &amp;&amp; before the string, and the job or the step runs only when the jobs or the steps before the job or the step succeeded. When a ${{ }} calls a status function, even success(), GitHub adds nothing, the if is the string alone, and the job or the step runs after a failure too. When the if is written to keep an attacker from running the job or the step, the if does not stop the attacker: the rules of this linter that evaluate the if in the runs of an attacker read the if as true, as GitHub does, and read the job or the step as when the job or the step has no if: for example, dangerous-triggers reports a job that runs on an event of the attacker with secrets or a token that writes. What the attacker gets comes from what the job or the step does, not from the if alone.

**Remedy:** Write the whole condition in one ${{ }}, such as ${{ a &amp;&amp; b }}, or write the condition without ${{ }}, such as a &amp;&amp; b; both forms work in a workflow and in an action.yml. In an action.yml, write nothing around the ${{ }}: no space, and no block scalar (if: |), which keeps a line break after the ${{ }}.

[Finding fixture](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/rules/examples/true-positive/cond/mixed-text.yml) · [Counterexample fixture](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/rules/examples/true-negative/cond/mixed-text.yml). These are files in the public v0.4.2 tag.

## Automatic fixes

This rule declares **no automatic fix** in v0.4.2. Follow the remedy for the finding and review the workflow’s behavior after changing it.

## Coverage and uncertainty

These declarations are part of the rule, not exceptions to ignore. An undetected form produces no finding of the stated kind. An inconclusive result identifies a place the analysis could not decide. A false-positive form describes a known case where the reported consequence does not occur.

### Undetected forms

The registry explains why each form does not produce the finding kinds listed. `no-added-gain` concerns this rule’s threat; it is not a general safe-workflow verdict. Forms marked `todo` or `limitation` can still have the reported consequence.

{{< details "1 declared undetected forms" >}}

- **`remote-callee`** — A job or a step inside a reusable workflow of another repository (uses: owner/repo/.github/workflows/&lt;file&gt;@&lt;ref&gt;) whose content the fact workflow.definition does not give. For every rule: a run that does not ask the fact (a run without --online and without the answer in --facts). For a quality rule, also: a run where the linter asked the fact and got no answer (an answer of unknown: the GitHub API did not give the file), and a call deeper than the 3 levels of reusable workflows that the linter reads, for which the linter does not ask the fact. The rule reads a reusable workflow of another repository only from the answer of workflow.definition. For a rule that is not a quality rule (a rule with a threat), the last two forms are the inconclusive kind remote-callee-unknown, not this form. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.

{{< /details >}}

### Known false-positive forms

A fact listed for a form can remove that finding when the answer rules out its consequence.

The v0.4.2 registry declares no entries in this category. This is not a claim of complete detection.

## Inspect this rule

With the v0.4.2 binary on `PATH`:

```bash
sisakulint --explain cond
sisakulint --root . --rule cond --format json
sisakulint --examples=cond --html cond-examples.html
```

The first command prints the complete rule contract. The second runs only this rule on the current repository. The third renders the release’s embedded examples using each example’s own fact answers. When a repository fact is needed, supply `--repo owner/name` together with appropriate `--facts`, `--fact`, or `--online` options.

## Sources

- [Rule declaration and implementation, v0.4.2](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/rules/cond.go).
- [Released finding fixtures](https://github.com/gh-intel/sisakulint/tree/v0.4.2/actions/rules/examples/true-positive/cond).
- [Released counterexample fixtures](https://github.com/gh-intel/sisakulint/tree/v0.4.2/actions/rules/examples/true-negative/cond).
- [Registry contract](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/lint/schema/registry-v0.json) and [rule selection](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/lint/defaultrun.go).
- [CLI and report behavior](https://github.com/gh-intel/sisakulint/blob/v0.4.2/README.md).
