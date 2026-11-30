---
title: "allowed-actions"
weight: 100
---

# `allowed-actions`

**Quality rule**

A uses names an action, a reusable workflow or a Docker image that the setting of allowed actions of GitHub (the fact repo.allowed-actions) does not allow, or names an action by a tag or a branch where the setting requires a full commit SHA: GitHub does not start the run of a workflow that has a uses that the setting does not allow, and fails the job when a step of a composite action that the job runs has a uses that the setting does not allow, or when any step of the job names an action by a tag or a branch where the setting requires a full commit SHA.

This page follows the [Rule declaration](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/rules/allowedactions.go) and its released registry. [All current rules and reference version]({{< ref "docs/rules/_index.md" >}}).

<!-- sisakulint-rule-lesson:start -->

## Understand the problem

GitHub can enforce which actions a repository is allowed to run, including a requirement that action references use full commit SHAs. A workflow can be syntactically valid yet be rejected by that platform policy before useful work starts. This quality rule predicts supported policy conflicts, rather than reporting a new exploitable vulnerability.

### Follow the example

The fixture's policy facts require full SHAs, but the workflow names `actions/cache@v4`. GitHub can fail the job during setup for that reference. The same text would have a different operational outcome in a repository whose policy permits tags, so the effective settings must be known.

The following YAML is an analysis example adapted from the released fixtures. Its action references, sample files, and supplied facts illustrate the rule; they are not a deployment recipe.

```yaml
on: push
permissions: {}
jobs:
  build:
    runs-on: ubuntu-latest
    timeout-minutes: 10
    steps:
      - uses: actions/cache@v4
        with:
          path: ~/.cache
          key: cache-${{ github.sha }}
```

### Change the relevant boundary

Bring the workflow into agreement with the intended policy: use approved dependencies and full reviewed SHAs where required. The comparison pins the Git action. Its Docker step still uses a tag because the platform's full-SHA requirement is not a Docker-digest requirement; unpinned-images can flag that separate security exposure.

```yaml
on: push
permissions: {}
jobs:
  build:
    runs-on: ubuntu-latest
    timeout-minutes: 10
    steps:
      - uses: actions/cache@0057852bfaa89a56745cba8c7296529d2fc39830 # v4
        with:
          path: ~/.cache
          key: cache-${{ github.sha }}
      - uses: docker://alpine:3.20
```

### Read the result in context

Do not weaken an organization policy merely to clear this warning. `repo.allowed-actions` describes GitHub enforcement, while `repo.action-list` is sisakulint's separately supplied trust policy. A dependency being allowed by the platform does not prove it is approved by your security policy.

| Input | Selected-rule result | Exit status |
|---|---|---|
| Problem example | `allowed-actions.unpinned-action` (1 quality confirmed) | `0` |
| Comparison example | No finding from this selected rule | `0` |

These results were reproduced with the official **v0.4.2** binary, selecting only this rule and using the corresponding fixture facts. No workflow command was executed. A zero result for the comparison is scoped to this rule and these facts; other rules can still report findings. Quality findings do not set security exit bits.

[Problem source](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/rules/examples/true-positive/allowed-actions/unpinned-action.yml) · [Problem facts](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/rules/examples/true-positive/allowed-actions/unpinned-action.facts.json) · [Comparison source](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/rules/examples/true-negative/allowed-actions/unpinned-action.yml) · [Comparison facts](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/rules/examples/true-negative/allowed-actions/unpinned-action.facts.json). The sources retain the fixture authors’ situation and expected-behavior notes. The displayed comparisons include focused editorial changes where a test counterexample alone would not provide a useful remedy.

To inspect the problem fixture, save its source and fact file in one directory and run:

```bash
sisakulint --root . --rule allowed-actions \
  --facts unpinned-action.facts.json \
  unpinned-action.yml
```

**Related checks:** [action-list]({{< ref "docs/rules/action-list.md" >}}) · [commit-sha]({{< ref "docs/rules/commit-sha.md" >}}) · [unpinned-images]({{< ref "docs/rules/unpinned-images.md" >}}).

<!-- sisakulint-rule-lesson:end -->

## Scope and selection

| Property | Behavior |
|---|---|
| Rule ID | `allowed-actions` |
| Inputs | workflow files, action metadata files (`action.yml` / `action.yaml`) |
| Default selection | `given-facts` |

Runs when explicitly selected or when `--facts` / `--fact` (including configuration-file entries) supplies a found or absent answer for `repo.allowed-actions`. `--online` alone does not select this rule.

This is a reliability or maintainability rule. Its findings appear in `quality_findings`. They have no security severity or CVSS, and do not set an exit-code bit.

**Expected state:** Every uses of another repository and every uses of a Docker image is one that the setting of allowed actions of GitHub allows, and, when the setting requires a full commit SHA, every uses of an action names a full commit SHA.

## Findings and remedies

The detection text below is the release registry’s template. Braced names stand for report arguments; it is not an example of scan output.

### `allowed-actions.unstarted-run`

```text
the setting of allowed actions of GitHub (repo.allowed-actions) does not allow {uses}, when {uses} is read as GitHub reads a uses (with empty parts and the path parts "." dropped, and the path parts ".." resolved, so that owner//repo/./path@v1 is read as owner/repo/path@v1; a Docker image is compared as written)
```

**Consequence:** GitHub does not start the run of the workflow: no job of the run runs, even the jobs that do not use the action, the reusable workflow or the image, and only the page of the run shows the error. GitHub checks the uses before the run starts, so a step whose if is false does not avoid the error.

**Remedy:** Ask an administrator of the repository, or of the organization that owns the repository, to allow the uses in the setting of allowed actions, or replace the uses with a uses that the setting allows.

**Facts used by this finding kind:** `repo.allowed-actions`.

[Finding fixture](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/rules/examples/true-positive/allowed-actions/unstarted-run.yml) · [Counterexample fixture](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/rules/examples/true-negative/allowed-actions/unstarted-run.yml).

### `allowed-actions.failed-job`

```text
the setting of allowed actions of GitHub (repo.allowed-actions) does not allow {uses}, a uses of a step of a composite action, when {uses} is read as GitHub reads a uses (with empty parts and the path parts "." dropped, and the path parts ".." resolved, so that owner//repo/./path@v1 is read as owner/repo/path@v1)
```

**Consequence:** GitHub fails the job that runs the composite action in the step "Set up job", before any step of the job runs, and the job shows the error in its log; the jobs whose needs does not name the failed job still run.

**Remedy:** Ask an administrator of the repository, or of the organization that owns the repository, to allow the uses in the setting of allowed actions, or replace the uses with a uses that the setting allows.

**Facts used by this finding kind:** `repo.allowed-actions`.

[Finding fixture](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/rules/examples/true-positive/allowed-actions/failed-job.action.yml) · [Counterexample fixture](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/rules/examples/true-negative/allowed-actions/failed-job.action.yml).

### `allowed-actions.unpinned-action`

```text
{uses} names an action by a tag or a branch, not by a full commit SHA, and the setting of allowed actions of GitHub (repo.allowed-actions) requires a full commit SHA for each action (sha_pinning_required). This kind does not apply to a uses of a reusable workflow or of a Docker image, which may name a tag under the setting
```

**Consequence:** GitHub fails the job of the uses in the step "Set up job", before any step of the job runs, and the job shows the error in its log; the jobs whose needs does not name the failed job still run.

**Remedy:** Name the action by the full commit SHA of the commit that the tag or the branch names, such as owner/repo@ followed by the 40 hexadecimal digits of the SHA.

**Facts used by this finding kind:** `repo.allowed-actions`.

[Finding fixture](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/rules/examples/true-positive/allowed-actions/unpinned-action.yml) · [Counterexample fixture](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/rules/examples/true-negative/allowed-actions/unpinned-action.yml).

## Automatic fixes

This rule declares **no automatic fix**. Follow the remedy for the finding and review the workflow’s behavior after changing it.

## Coverage and uncertainty

These declarations are part of the rule, not exceptions to ignore. An undetected form produces no finding of the stated kind. An inconclusive result identifies a place the analysis could not decide. A false-positive form describes a known case where the reported consequence does not occur.

### Undetected forms

The registry explains why each form does not produce the finding kinds listed. `no-added-gain` concerns this rule’s threat; it is not a general safe-workflow verdict. Forms marked `todo` or `limitation` can still have the reported consequence.

{{< details "10 declared undetected forms" >}}

- **`list-unknown`** — A run that names the rule with --rule but has no answer of repo.allowed-actions: the rule has no setting to compare the uses with, and reports nothing. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.
- **`verified-creator`** — A uses of an action that only the option of the setting for the verified creators of GitHub Marketplace (verified_allowed) could allow: the workflow does not say whether GitHub verified the creator of the action, so the rule does not report the uses. Applies to: `allowed-actions.unstarted-run`, `allowed-actions.failed-job`. Registry status: `todo`; requires `fact`.
- **`lockfile-tag`** — A workflow that a dependency lockfile of the repository covers, and a uses by a tag that a pattern of the setting names by the same tag: GitHub compares a locked uses by the commit SHA of the lockfile, not by the tag, so the pattern does not allow the uses, and the rule, which does not read the lockfile, reads the uses as allowed. Applies to: `allowed-actions.unstarted-run`, `allowed-actions.failed-job`. Registry status: `todo`; requires `repo-file`.
- **`remote-composite`** — A uses inside the action.yml of a composite action of another repository when action.definition has no answer for the composite action: the rule reads the steps of a composite action of another repository only from the answer of the fact action.definition. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.
- **`outside-actions-directory`** — A uses whose path uses .. to name a directory above the directory where the runner puts the actions of the job (_actions): the directory that the path points to is decided when the job runs. Applies to: `allowed-actions.unstarted-run`, `allowed-actions.failed-job`. Registry status: `limitation`; decided by `run-time`.
- **`self-outside`** — A $/ uses whose path goes with .. above the root of the repository into the directory of another action, which runs the code of another repository: the rule does not compare such a uses with the setting. Applies to: `allowed-actions.unstarted-run`, `allowed-actions.failed-job`. Registry status: `todo`; requires `same-file`.
- **`composite-image`** — A docker:// step of a composite action, of the repository or of another repository: the authors of the rule did not try whether the setting of allowed actions of GitHub checks the image of such a step, so the rule does not compare such an image with the setting. The authors of the rule saw that a docker:// step of a workflow by a tag runs when the setting requires a full commit SHA, but did not try a docker:// step of a composite action. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.
- **`remote-called-pinning`** — A step, in a reusable workflow of another repository that a job calls, that names an action by a tag or a branch where the setting of allowed actions of GitHub requires a full commit SHA: the authors of the rule did not try whether GitHub requires the pin of such a step by the setting of the repository of the caller, so the rule does not report such a step as unpinned. Applies to: `allowed-actions.unpinned-action`. Registry status: `todo`; requires `fact`.
- **`metadata-image`** — The runs.image (docker://) of the action metadata file of a Docker container action: the authors of the rule did not try whether the setting of allowed actions of GitHub checks the image that a Docker container action runs, so the rule does not compare the runs.image with the setting. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.
- **`remote-callee`** — A job or a step inside a reusable workflow of another repository (uses: owner/repo/.github/workflows/&lt;file&gt;@&lt;ref&gt;) whose content the fact workflow.definition does not give. For every rule: a run that does not ask the fact (a run without --online and without the answer in --facts). For a quality rule, also: a run where the linter asked the fact and got no answer (an answer of unknown: the GitHub API did not give the file), and a call deeper than the 3 levels of reusable workflows that the linter reads, for which the linter does not ask the fact. The rule reads a reusable workflow of another repository only from the answer of workflow.definition. For a rule that is not a quality rule (a rule with a threat), the last two forms are the inconclusive kind remote-callee-unknown, not this form. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.

{{< /details >}}

### Known false-positive forms

A fact listed for a form can remove that finding when the answer rules out its consequence.

{{< details "5 declared known false-positive forms" >}}

- **`owner-unknown`** — A run without --repo, and a uses of an action or a reusable workflow of another repository of the same owner: the setting allows each action and each reusable workflow of the same owner, and without the name of the repository the rule does not know the owner, so the rule reports the uses; pass --repo to the linter. Applies to: `allowed-actions.unstarted-run`, `allowed-actions.failed-job`. Registry status: `todo`; requires `fact`.
- **`same-enterprise`** — A repository of an organization of an enterprise of GitHub Enterprise Cloud, and a uses of a repository of another organization of the same enterprise: the setting allows each action of the enterprise, and the rule, which knows only the owner of the repository, reports the uses. Applies to: `allowed-actions.unstarted-run`, `allowed-actions.failed-job`. Registry status: `todo`; requires `fact`.
- **`lockfile-sha`** — A workflow that a dependency lockfile of the repository covers, and a uses by a tag, where a pattern of the setting names the commit SHA to which the lockfile locks the tag: GitHub compares a locked uses by the commit SHA of the lockfile, so the pattern allows the uses, and the rule, which does not read the lockfile, reports the uses. Applies to: `allowed-actions.unstarted-run`, `allowed-actions.failed-job`. Registry status: `todo`; requires `repo-file`.
- **`lockfile-pinned`** — A workflow that a dependency lockfile of the repository covers, and a uses of an action by a tag or a branch that the lockfile locks, where the setting requires a full commit SHA: a locked uses satisfies the requirement of a full commit SHA, so GitHub runs the job, and the rule, which does not read the lockfile, reports the uses. Applies to: `allowed-actions.unpinned-action`. Registry status: `todo`; requires `repo-file`.
- **`other-repository-caller`** — An action metadata file of the repository that only the workflows of other repositories use: GitHub compares the uses of the steps of the action with the setting of the repository of the workflow that runs the action, not with the setting of the repository of the action. Applies to: `allowed-actions.failed-job`, `allowed-actions.unpinned-action`. Registry status: `todo`; requires `fact`.

{{< /details >}}

## Inspect this rule

With `sisakulint` on `PATH`:

```bash
sisakulint --explain allowed-actions
sisakulint --root . --rule allowed-actions --format json
sisakulint --examples=allowed-actions --html allowed-actions-examples.html
```

The first command prints the complete rule contract. The second runs only this rule on the current repository. The third renders the release’s embedded examples using each example’s own fact answers. When a repository fact is needed, supply `--repo owner/name` together with appropriate `--facts`, `--fact`, or `--online` options.

## Sources

- [Rule declaration and implementation, v0.4.2](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/rules/allowedactions.go).
- [Released finding fixtures](https://github.com/gh-intel/sisakulint/tree/v0.4.2/actions/rules/examples/true-positive/allowed-actions).
- [Released counterexample fixtures](https://github.com/gh-intel/sisakulint/tree/v0.4.2/actions/rules/examples/true-negative/allowed-actions).
- [Registry contract](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/lint/schema/registry-v0.json) and [rule selection](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/lint/defaultrun.go).
- [CLI and report behavior](https://github.com/gh-intel/sisakulint/blob/v0.4.2/README.md).
