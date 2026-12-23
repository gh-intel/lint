---
title: "commit-sha"
weight: 22
---

# `commit-sha`

**Security rule**

A uses of another repository names its ref by anything but a full commit SHA (a tag, a branch, a shortened SHA); a tag or a branch can be moved to other code by whoever controls that repository.

This page follows the [Rule declaration](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/commitsha.go) and its released registry. [All current rules and reference version]({{< ref "docs/rules/_index.md" >}}).

<!-- sisakulint-rule-lesson:start -->

## Understand the problem

A tag or branch is a mutable name. Its repository maintainer, or somebody who obtains permission to move it, can change the code that a workflow executes without changing that workflow. A full commit SHA fixes the referenced Git content and makes updates an explicit reviewable change.

### Follow the example

The example uses `actions/checkout@v4`. That major tag can move as releases are published. The same indirection is also what a compromised publisher could abuse. The warning does not mean the current checkout implementation is malicious; it identifies the mutable dependency boundary.

The following YAML is an analysis example adapted from the released fixtures. Its action references, sample files, and supplied facts illustrate the rule; they are not a deployment recipe.

```yaml
on: push
jobs:
  a:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
```

### Change the relevant boundary

Resolve and review the intended release, then write its full commit SHA. The comparison uses a tagged-source fixture's full checkout SHA. Keep a version comment and configure an update tool so that pinning does not leave the dependency permanently stale. The automatic pin fix needs a resolution fact. Write it with `--fix=commit-sha.pin-sha`. Review the result, because the fix pins the commit that the fact gives for the name, which is the tag when a tag and a branch share that name.

```yaml
on: push
jobs:
  a:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@11bd71901bbe5b1630ceea73d27597364c9af683
```

### Read the result in context

An immutable reference can still name vulnerable or malicious code. Check that the commit belongs to the intended repository and inspect applicable advisories. A pin also does not constrain what the action downloads dynamically while it runs. Docker images use content digests and are handled by a separate rule.

| Input | Selected-rule result | Exit status |
|---|---|---|
| Problem example | `commit-sha.unpinned` (1 confirmed) | `1` |
| Comparison example | No finding from this selected rule | `0` |

These results were reproduced with the official **v0.5.0** binary, selecting only this rule and using the corresponding fixture facts. No workflow command was executed. A zero result for the comparison is scoped to this rule and these facts; other rules can still report findings. Quality findings do not set security exit bits.

[Problem source](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-positive/commit-sha/unpinned.yml) · [Problem facts](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-positive/commit-sha/unpinned.facts.json) · [Comparison source](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-negative/commit-sha/unpinned.yml) · [Comparison facts](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-negative/commit-sha/unpinned.facts.json). The sources retain the fixture authors’ situation and expected-behavior notes. The displayed comparisons include focused editorial changes where a test counterexample alone would not provide a useful remedy.

To inspect the problem fixture, save its source and fact file in one directory and run:

```bash
sisakulint --root . --rule commit-sha \
  --facts unpinned.facts.json \
  unpinned.yml
```

**Related checks:** [impostor-commit]({{< ref "docs/rules/impostor-commit.md" >}}) · [known-vulnerable-actions]({{< ref "docs/rules/known-vulnerable-actions.md" >}}) · [dependabot-github-actions]({{< ref "docs/rules/dependabot-github-actions.md" >}}) · [unpinned-images]({{< ref "docs/rules/unpinned-images.md" >}}).

<!-- sisakulint-rule-lesson:end -->

## Scope and selection

| Property | Behavior |
|---|---|
| Rule ID | `commit-sha` |
| Inputs | workflow files, action metadata files (`action.yml` / `action.yaml`) |
| Default selection | `always` |
| Maximum severity | `high`; individual finding kinds are listed below |

Runs in the default selection unless `--skip-rule` excludes it.

Severity belongs to the finding kind. Certainty is separate: a finding can be `confirmed` or depend on an unanswered fact (`conditional`); a place that the rule cannot decide is reported as `inconclusive`. See [reading results]({{< ref "docs/rules/_index.md" >}}#reading-results).

**Expected state:** The uses is pinned to a full commit SHA.

## Findings and remedies

The detection text below is the release registry’s template. Braced names stand for report arguments; it is not an example of scan output.

### `commit-sha.unpinned`

**Severity:** `high`.

```text
{uses} is not pinned to a full commit SHA
```

**Consequence:** Whoever can move the ref decides what runs here.

**Remedy:** Pin the uses to a full commit SHA.

[Finding fixture](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-positive/commit-sha/unpinned.yml) · [Counterexample fixture](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-negative/commit-sha/unpinned.yml).

### `commit-sha.unpinned-path-action`

**Severity:** `high`.

```text
the path of {uses} goes with .. above the root of the repository and runs {action}, so the ref after @ does not decide the code that runs; {action} is not pinned to a full commit SHA
```

**Consequence:** Whoever can move the ref of the action that runs decides what runs here.

**Remedy:** Write a uses of the action that runs, as owner/repo/path@ref without .., and pin that uses to a full commit SHA.

[Finding fixture](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-positive/commit-sha/unpinned-path-action.yml) · [Counterexample fixture](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-negative/commit-sha/unpinned-path-action.yml).

## Automatic fixes

Fix availability is decided for each finding. A declared fix can still be unavailable when the required facts or a supported edit are missing; the report then explains `no_fix`.

| Fix kind | Change |
|---|---|
| `commit-sha.pin-sha` | Pin the ref to the full SHA of the commit the runner runs for it now. |

`--fix=commit-sha.pin-sha` writes only the fix kind it names; separate several names with commas. `--fix=all` writes every fix kind of the selected rules. `--fix` without a value writes nothing and exits with 64. Review the side effects, and use `--dry-run` to inspect a diff before writing files.

**`pin-sha` required facts:** `git.ref-commit`.

**`pin-sha` possible side effects:**

- `ref-resolution-assumed`: The pin is the commit the fact gives for the name, the tag when a tag and a branch have the same name; the fix assumes that the runner takes the tag too, and if it takes the branch, the commit pinned is not the one the runner ran before the fix.

These declarations are the release’s fix contract. They do not certify every possible workflow behavior or the contents of a called dependency. See the [fix engine](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/lint/apply.go).

## Coverage and uncertainty

These declarations are part of the rule, not exceptions to ignore. An undetected form produces no finding of the stated kind. An inconclusive result identifies a place the analysis could not decide. A false-positive form describes a known case where the reported consequence does not occur.

### Undetected forms

The registry explains why each form does not produce the finding kinds listed. `no-added-gain` concerns this rule’s threat; it is not a general safe-workflow verdict. Forms marked `todo` or `limitation` can still have the reported consequence.

{{< details "8 declared undetected forms" >}}

- **`export-subst`** — A uses pinned to a full SHA of an action of another repository whose repository gives the metadata file of the action the attribute export-subst: the archive the runner downloads can put the name of a tag created after the commit into a step, so the action that runs can change after the pin; the rule does not find the attribute in a run with no answer of action.definition for the action (a run without --online and without the answer in --facts). Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.
- **`docker`** — A uses of a Docker image (docker://): unpinned-images reports it when no digest pins it. Applies to all finding kinds of this rule. Registry status: `other-rule`.
- **`outside-actions-directory`** — A uses whose path goes with .. above the directory where the runner puts the actions of the job (_actions): what the path names is decided when the job runs: on a GitHub-hosted runner the workspace is empty when the runner reads the actions, so a path into the workspace makes the job fail before the steps run (seen on 2026-10-21), and on a self-hosted runner the path may name files that an earlier job left (not seen). Applies to all finding kinds of this rule. Registry status: `limitation`; decided by `run-time`.
- **`self-outside`** — A $/ uses (an action in the repository of the workflow, at the commit that runs) whose path goes with .. above the root of the repository into the directory of another action. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`remote-composite-steps`** — A uses of an action of another repository that names its ref by anything but a full commit SHA, in a step inside the action.yml of a composite action of another repository that a uses names (owner/repo@ref or owner/repo/path@ref; a step of that composite action, not the uses that names the composite action): the rule does not read the steps of a composite action of another repository, even when the fact action.definition gives the action.yml. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.
- **`checked-out-local`** — A uses of an action of another repository that names its ref by anything but a full commit SHA, in a step inside the action.yml of a composite action that a uses names by a path that starts with ./, when an earlier step of the job checks out another repository into the workspace (actions/checkout with repository: of another repository) at a full commit SHA: the action.yml is a file of the repository that the step checks out, and the linter reads only the files of the repository of the workflow. A ./ uses in a step of a reusable workflow of another repository also names the workspace of the job: by default, actions/checkout in the reusable workflow checks out the repository of the calling workflow, not the repository of the reusable workflow, so the ./ uses names an action.yml of the repository of the calling workflow, which the linter reads when the files of the repository of the calling workflow are given to the linter. The commit decides the action.yml, and the linter does not ask action.definition for the action. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.
- **`checked-out-local-moving`** — A uses of an action of another repository that names its ref by anything but a full commit SHA, in a step inside the action.yml of a composite action that a uses names by a path that starts with ./, when an earlier step of the job checks out another repository into the workspace (actions/checkout with repository: of another repository) at a branch, at a tag, at the default branch (no ref:) or at a ref given by a ${{ }}: the action.yml is a file of the repository that the step checks out, and the linter reads only the files of the repository of the workflow. A ./ uses in a step of a reusable workflow of another repository also names the workspace of the job: by default, actions/checkout in the reusable workflow checks out the repository of the calling workflow, not the repository of the reusable workflow, so the ./ uses names an action.yml of the repository of the calling workflow, which the linter reads when the files of the repository of the calling workflow are given to the linter. The commit that the checkout reads, and so the action.yml, is decided when the job runs. Applies to all finding kinds of this rule. Registry status: `limitation`; decided by `run-time`.
- **`remote-callee`** — A job or a step inside a reusable workflow of another repository (uses: owner/repo/.github/workflows/&lt;file&gt;@&lt;ref&gt;) whose content the fact workflow.definition does not give. For every rule: a run that does not ask the fact (a run without --online and without the answer in --facts). For a quality rule, also: a run where the linter asked the fact and got no answer (an answer of unknown: the GitHub API did not give the file), and a call deeper than the 3 levels of reusable workflows that the linter reads, for which the linter does not ask the fact. The rule reads a reusable workflow of another repository only from the answer of workflow.definition. For a rule that is not a quality rule (a rule with a threat), the last two forms are the inconclusive kind remote-callee-unknown, not this form. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.

{{< /details >}}

### Inconclusive results

These places are surfaced as inconclusive. Review the place; when the declared uncertainty concerns an external fact, supplying it may resolve the result. `--accept` records a reviewed inconclusive result.

{{< details "3 declared inconclusive results" >}}

- **`local-callee-unread`** — A uses by a ./ path, of a job (a reusable workflow) or of a step of a workflow (a composite action), whose file (the workflow, or the action.yml or action.yaml of the directory) is not among the files the run read: the uses references inside the local callee are not checked; adding the file to the inputs resolves it. Registry status: `todo`; requires `repo-file`.
- **`archive-substituted`** — A uses pinned to a full SHA of an action of another repository whose action.yml (or action.yaml) in the archive the runner downloads is unlike its blob (export-subst): placeholders such as %d and %(describe) take the names of refs created after the commit, so the action that runs can change after the pin; a file whose placeholders are only %H does not change, and the rule does not distinguish a file with placeholders of refs from a file whose placeholders are only %H. Registry status: `limitation`; decided by `run-time`.
- **`remote-callee-unknown`** — A job that calls a reusable workflow of another repository, when the linter asked the fact workflow.definition for the reusable workflow and got no answer (the token that the linter uses cannot read the file, the file is larger than the limit, or the linter has used up the requests it may send to the GitHub API), or when the call is deeper than the 3 levels of reusable workflows that the linter reads, for which the linter does not ask the fact: the rule does not read the jobs and the steps of the reusable workflow. Registry status: `todo`; requires `fact`.

{{< /details >}}

### Known false-positive forms

A fact listed for a form can remove that finding when the answer rules out its consequence.

{{< details "3 declared known false-positive forms" >}}

- **`immutable-release`** — The tag of an immutable release, which no one can move or delete while the release is there: the rule does not ask. Applies to: `commit-sha.unpinned`. Registry status: `todo`; requires `fact`.
- **`lockfile`** — A workflow onboarded to the repository's workflow dependency lockfile (.github/workflows/actions.lock, a preview of GitHub since 2026-10-12): the commit the lockfile records runs, wherever the tag points; the rule does not read the lockfile. Applies to: `commit-sha.unpinned`. Registry status: `todo`; requires `repo-file`.
- **`actions-not-allowed`** — A workflow whose run GitHub does not start, or a job that GitHub fails in the step "Set up job", because of the setting of allowed actions of GitHub (the fact repo.allowed-actions, which the quality rule allowed-actions reads): GitHub does not start a run of a workflow that has a uses, or that calls a reusable workflow that has a uses, that the setting does not allow, and fails a job before any step of the job runs when a step of a composite action that the job runs has a uses that the setting does not allow, or when the setting requires a full commit SHA and a step names an action by a tag or a branch. The harm that the finding reports happens only when GitHub runs the workflow or the job, and the rule does not read repo.allowed-actions. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.

{{< /details >}}

## Inspect this rule

With `sisakulint` on `PATH`:

```bash
sisakulint --explain commit-sha
sisakulint --root . --rule commit-sha --format json
sisakulint --examples=commit-sha --html commit-sha-examples.html
```

The first command prints the complete rule contract. The second runs only this rule on the current repository. The third renders the release’s embedded examples using each example’s own fact answers. When a repository fact is needed, supply `--repo owner/name` together with appropriate `--facts`, `--fact`, or `--online` options.

Preview the available fixes:

```bash
sisakulint --root . --rule commit-sha --fix=all --dry-run
```

The fix check covers the selected rules. Run the full rule selection as well before relying on the change.

## Migration from older rule IDs

Earlier releases used `ref-confusion` for checks now covered wholly or partly by this rule. Those legacy IDs are not selectable in the documented registry. See the [published migration mapping](https://github.com/gh-intel/sisakulint/blob/v0.5.0/MIGRATION.md#6-rule-names-and-the-rules-that-run).

## Sources

- [Rule declaration and implementation, v0.5.0](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/commitsha.go).
- [Released finding fixtures](https://github.com/gh-intel/sisakulint/tree/v0.5.0/actions/rules/examples/true-positive/commit-sha).
- [Released counterexample fixtures](https://github.com/gh-intel/sisakulint/tree/v0.5.0/actions/rules/examples/true-negative/commit-sha).
- [Registry contract](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/lint/schema/registry-v0.json) and [rule selection](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/lint/defaultrun.go).
- [CLI and report behavior](https://github.com/gh-intel/sisakulint/blob/v0.5.0/README.md).
