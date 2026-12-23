---
title: "cond"
weight: 103
---

# `cond`

**Quality rule**

An if has text outside its ${{ }} (white space counts as text in an action.yml, not in a workflow), or more than one ${{ }}, and GitHub reads such an if as a string, which is true whatever the expressions in the if give.

This page follows the [Rule declaration](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/cond.go) and its released registry. [All current rules and reference version]({{< ref "docs/rules/_index.md" >}}).

<!-- sisakulint-rule-lesson:start -->

## Understand the problem

An `if` field is normally an expression, but mixing expression blocks with surrounding text can make GitHub evaluate an interpolated string instead. A non-empty string is truthy even when it contains the word `false`. That can make a guard run a job or step on events it was meant to exclude.

### Follow the example

The example joins two separate `${{ }}` blocks with `&&` outside them. The result can be the text `false && false`, rather than the Boolean result of an AND expression. The intended main-branch push condition therefore does not provide the expected gate.

The following YAML is an analysis example adapted from the released fixtures. Its action references, sample files, and supplied facts illustrate the rule; they are not a deployment recipe.

```yaml
on: [push, pull_request]
permissions: {contents: read}
jobs:
  deploy:
    runs-on: ubuntu-latest
    timeout-minutes: 10
    if: ${{ github.ref == 'refs/heads/main' }} && ${{ github.event_name == 'push' }}
    steps:
      - run: ./deploy.sh
```

### Change the relevant boundary

Put the complete logical expression inside one `${{ }}` block, or use the expression form without those delimiters where GitHub supports it. The comparison keeps both terms in one expression. Review actions' composite metadata separately because whitespace handling around expression blocks differs from workflow files.

```yaml
on: [push, pull_request]
permissions: {contents: read}
jobs:
  deploy:
    runs-on: ubuntu-latest
    timeout-minutes: 10
    if: ${{ github.ref == 'refs/heads/main' && github.event_name == 'push' }}
    steps:
      - if: github.event_name != 'pull_request'
        run: ./deploy.sh
```

### Read the result in context

The rule is classified as quality because it identifies how the condition behaves; the security consequence depends on what the admitted job can do. A syntactically correct condition can still implement the wrong identity policy, which bot-conditions and unsound-contains address.

| Input | Selected-rule result | Exit status |
|---|---|---|
| Problem example | `cond.mixed-text` (1 quality confirmed) | `0` |
| Comparison example | No finding from this selected rule | `0` |

These results were reproduced with the official **v0.5.0** binary, selecting only this rule and using the corresponding fixture facts. No workflow command was executed. A zero result for the comparison is scoped to this rule and these facts; other rules can still report findings. Quality findings do not set security exit bits.

[Problem source](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-positive/cond/mixed-text.yml) · [Problem facts](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-positive/cond/mixed-text.facts.json) · [Comparison source](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-negative/cond/mixed-text.yml) · [Comparison facts](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-negative/cond/mixed-text.facts.json). The sources retain the fixture authors’ situation and expected-behavior notes. The displayed comparisons include focused editorial changes where a test counterexample alone would not provide a useful remedy.

To inspect the problem fixture, save its source and fact file in one directory and run:

```bash
sisakulint --root . --rule cond \
  --facts mixed-text.facts.json \
  mixed-text.yml
```

**Related checks:** [expression]({{< ref "docs/rules/expression.md" >}}) · [unsound-contains]({{< ref "docs/rules/unsound-contains.md" >}}) · [bot-conditions]({{< ref "docs/rules/bot-conditions.md" >}}) · [never-true-job-if]({{< ref "docs/rules/never-true-job-if.md" >}}).

<!-- sisakulint-rule-lesson:end -->

## Scope and selection

| Property | Behavior |
|---|---|
| Rule ID | `cond` |
| Inputs | workflow files, action metadata files (`action.yml` / `action.yaml`) |
| Default selection | `always` |

Runs in the default selection unless `--skip-rule` excludes it.

This is a reliability or maintainability rule. Its findings appear in `quality_findings`. They have no security severity or CVSS, and set no exit-code bit unless `--fail-on-quality cond` names the rule, which adds 32 to the exit code when it reports a finding.

**Expected state:** Every if of a job or a step is one ${{ }}, with at most white space around the ${{ }} in a workflow and nothing around the ${{ }} in an action.yml, or a condition written without ${{ }}, in a workflow and in an action.yml.

## Findings and remedies

The detection text below is the release registry’s template. Braced names stand for report arguments; it is not an example of scan output.

### `cond.mixed-text`

```text
the if {condition} has text outside its ${{ }} (in an action.yml, a space or a line break counts as text too), or more than one ${{ }}, so GitHub reads the if as a string
```

**Consequence:** GitHub joins the text and the values of the expressions into one string; the string is not empty, so the string is true whatever the expressions give. When no ${{ }} of the if calls a status function (always(), cancelled(), failure() or success()), GitHub adds success() &amp;&amp; before the string, and the job or the step runs only when the jobs or the steps before the job or the step succeeded. When a ${{ }} calls a status function, even success(), GitHub adds nothing, the if is the string alone, and the job or the step runs after a failure too. When the if is written to keep an attacker from running the job or the step, the if does not stop the attacker: the rules of this linter that evaluate the if in the runs of an attacker read the if as true, as GitHub does, and read the job or the step as when the job or the step has no if: for example, dangerous-triggers reports a job that runs on an event of the attacker with secrets or a token that writes. What the attacker gets comes from what the job or the step does, not from the if alone.

**Remedy:** Write the whole condition in one ${{ }}, such as ${{ a &amp;&amp; b }}, or write the condition without ${{ }}, such as a &amp;&amp; b; both forms work in a workflow and in an action.yml. In an action.yml, write nothing around the ${{ }}: no space, and no block scalar (if: |), which keeps a line break after the ${{ }}.

[Finding fixture](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-positive/cond/mixed-text.yml) · [Counterexample fixture](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-negative/cond/mixed-text.yml).

## Automatic fixes

This rule declares **no automatic fix**. Follow the remedy for the finding and review the workflow’s behavior after changing it.

## Coverage and uncertainty

These declarations are part of the rule, not exceptions to ignore. An undetected form produces no finding of the stated kind. An inconclusive result identifies a place the analysis could not decide. A false-positive form describes a known case where the reported consequence does not occur.

### Undetected forms

The registry explains why each form does not produce the finding kinds listed. `no-added-gain` concerns this rule’s threat; it is not a general safe-workflow verdict. Forms marked `todo` or `limitation` can still have the reported consequence.

{{< details "1 declared undetected forms" >}}

- **`remote-callee`** — A job or a step inside a reusable workflow of another repository (uses: owner/repo/.github/workflows/&lt;file&gt;@&lt;ref&gt;) whose content the fact workflow.definition does not give. For every rule: a run that does not ask the fact (a run without --online and without the answer in --facts). For a quality rule, also: a run where the linter asked the fact and got no answer (an answer of unknown: the GitHub API did not give the file), and a call deeper than the 3 levels of reusable workflows that the linter reads, for which the linter does not ask the fact. The rule reads a reusable workflow of another repository only from the answer of workflow.definition. For a rule that is not a quality rule (a rule with a threat), the last two forms are the inconclusive kind remote-callee-unknown, not this form. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.

{{< /details >}}

### Known false-positive forms

A fact listed for a form can remove that finding when the answer rules out its consequence.

The documented registry declares no entries in this category. This is not a claim of complete detection.

## Inspect this rule

With `sisakulint` on `PATH`:

```bash
sisakulint --explain cond
sisakulint --root . --rule cond --format json
sisakulint --examples=cond --html cond-examples.html
```

The first command prints the complete rule contract. The second runs only this rule on the current repository. The third renders the release’s embedded examples using each example’s own fact answers. When a repository fact is needed, supply `--repo owner/name` together with appropriate `--facts`, `--fact`, or `--online` options.

## Sources

- [Rule declaration and implementation, v0.5.0](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/cond.go).
- [Released finding fixtures](https://github.com/gh-intel/sisakulint/tree/v0.5.0/actions/rules/examples/true-positive/cond).
- [Released counterexample fixtures](https://github.com/gh-intel/sisakulint/tree/v0.5.0/actions/rules/examples/true-negative/cond).
- [Registry contract](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/lint/schema/registry-v0.json) and [rule selection](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/lint/defaultrun.go).
- [CLI and report behavior](https://github.com/gh-intel/sisakulint/blob/v0.5.0/README.md).
