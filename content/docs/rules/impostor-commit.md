---
title: "impostor-commit"
weight: 27
---

# `impostor-commit`

**sisakulint v0.4.2 · Security rule**

A step's uses is pinned to a full SHA that no branch and no tag of the repository it names has, such as a commit only in a fork.

This page follows the [v0.4.2 rule declaration](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/rules/impostorcommit.go) and the registry emitted by that release. [All current rules]({{< ref "docs/rules/_index.md" >}}).

## Scope and selection

| Property | v0.4.2 behavior |
|---|---|
| Rule ID | `impostor-commit` |
| Inputs | workflow files, action metadata files (`action.yml` / `action.yaml`) |
| Default selection | `facts` |
| Maximum severity | `high`; individual finding kinds are listed below |

Runs when explicitly selected, when `--online` is enabled, or when `--facts` / `--fact` supplies a found or absent answer for `git.commit-ref`.

Severity belongs to the finding kind. Certainty is separate: a finding can be `confirmed` or depend on an unanswered fact (`conditional`); a place that the rule cannot decide is reported as `inconclusive`. See [reading results]({{< ref "docs/rules/_index.md" >}}#reading-results).

**Expected state:** The SHA is of a commit that a branch or a tag of the repository it names has.

## Findings and remedies

The detection text below is the release registry’s template. Braced names stand for report arguments; it is not an example of scan output.

### `impostor-commit.fork-commit`

**Severity:** `high`.

```text
{uses} is pinned to a commit that no branch and no tag of {repo} has
```

**Consequence:** The step runs the code of a commit that exists only in a fork repository, and any GitHub user can create a fork repository and push commits to the fork repository; when no repository has the commit, the job fails in the step Set up job, and no step of the job runs.

**Remedy:** Pin a commit of a branch or a tag of the repository.

**Facts used by this finding kind:** `git.commit-ref`.

[Finding fixture](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/rules/examples/true-positive/impostor-commit/fork-commit.yml) · [Counterexample fixture](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/rules/examples/true-negative/impostor-commit/fork-commit.yml). These are files in the public v0.4.2 tag.

## Automatic fixes

This rule declares **no automatic fix** in v0.4.2. Follow the remedy for the finding and review the workflow’s behavior after changing it.

## Coverage and uncertainty

These declarations are part of the rule, not exceptions to ignore. An undetected form produces no finding of the stated kind. An inconclusive result identifies a place the analysis could not decide. A false-positive form describes a known case where the reported consequence does not occur.

### Undetected forms

The registry explains why each form does not produce the finding kinds listed. `no-added-gain` concerns this rule’s threat; it is not a general safe-workflow verdict. Forms marked `todo` or `limitation` can still have the reported consequence.

{{< details "4 declared undetected forms" >}}

- **`reusable-workflow`** — A job's uses (a reusable workflow): GitHub refuses one whose commit no branch or tag of the repository has, so the run never starts. Applies to all finding kinds of this rule. Registry status: `no-added-gain`.
- **`sha256`** — A ref of 64 hexadecimal digits (a SHA-256 repository): commit-sha reports it as not pinned. Applies to all finding kinds of this rule. Registry status: `other-rule`.
- **`not-sha`** — A ref that is not a full SHA (a tag, a branch, a shortened SHA): commit-sha reports it. Applies to all finding kinds of this rule. Registry status: `other-rule`.
- **`remote-callee`** — A job or a step inside a reusable workflow of another repository (uses: owner/repo/.github/workflows/&lt;file&gt;@&lt;ref&gt;) whose content the fact workflow.definition does not give. For every rule: a run that does not ask the fact (a run without --online and without the answer in --facts). For a quality rule, also: a run where the linter asked the fact and got no answer (an answer of unknown: the GitHub API did not give the file), and a call deeper than the 3 levels of reusable workflows that the linter reads, for which the linter does not ask the fact. The rule reads a reusable workflow of another repository only from the answer of workflow.definition. For a rule that is not a quality rule (a rule with a threat), the last two forms are the inconclusive kind remote-callee-unknown, not this form. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.

{{< /details >}}

### Inconclusive results

These places are surfaced as inconclusive. Review the place; when the declared uncertainty concerns an external fact, supplying it may resolve the result. `--accept` records a reviewed inconclusive result.

{{< details "1 declared inconclusive results" >}}

- **`remote-callee-unknown`** — A job that calls a reusable workflow of another repository, when the linter asked the fact workflow.definition for the reusable workflow and got no answer (the token that the linter uses cannot read the file, the file is larger than the limit, or the linter has used up the requests it may send to the GitHub API), or when the call is deeper than the 3 levels of reusable workflows that the linter reads, for which the linter does not ask the fact: the rule does not read the jobs and the steps of the reusable workflow. Registry status: `todo`; requires `fact`.

{{< /details >}}

### Known false-positive forms

A fact listed for a form can remove that finding when the answer rules out its consequence.

{{< details "1 declared known false-positive forms" >}}

- **`actions-not-allowed`** — A workflow whose run GitHub does not start, or a job that GitHub fails in the step "Set up job", because of the setting of allowed actions of GitHub (the fact repo.allowed-actions, which the quality rule allowed-actions reads): GitHub does not start a run of a workflow that has a uses, or that calls a reusable workflow that has a uses, that the setting does not allow, and fails a job before any step of the job runs when a step of a composite action that the job runs has a uses that the setting does not allow, or when the setting requires a full commit SHA and a step names an action by a tag or a branch. The harm that the finding reports happens only when GitHub runs the workflow or the job, and the rule does not read repo.allowed-actions. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.

{{< /details >}}

## Inspect this rule

With the v0.4.2 binary on `PATH`:

```bash
sisakulint --explain impostor-commit
sisakulint --root . --rule impostor-commit --format json
sisakulint --examples=impostor-commit --html impostor-commit-examples.html
```

The first command prints the complete rule contract. The second runs only this rule on the current repository. The third renders the release’s embedded examples using each example’s own fact answers. When a repository fact is needed, supply `--repo owner/name` together with appropriate `--facts`, `--fact`, or `--online` options.

## Sources

- [Rule declaration and implementation, v0.4.2](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/rules/impostorcommit.go).
- [Released finding fixtures](https://github.com/gh-intel/sisakulint/tree/v0.4.2/actions/rules/examples/true-positive/impostor-commit).
- [Released counterexample fixtures](https://github.com/gh-intel/sisakulint/tree/v0.4.2/actions/rules/examples/true-negative/impostor-commit).
- [Registry contract](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/lint/schema/registry-v0.json) and [rule selection](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/lint/defaultrun.go).
- [CLI and report behavior](https://github.com/gh-intel/sisakulint/blob/v0.4.2/README.md).
