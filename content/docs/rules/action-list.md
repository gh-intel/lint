---
title: "action-list"
weight: 10
---

# `action-list`

**Security rule**

A uses names an action, a reusable workflow or a Docker image, or a job names the image of its container or of a service, that the repository's list of allowed uses (the fact repo.action-list) does not allow, so that code of someone the repository did not list as trusted can run in the job, or in a service container beside the job.

This page follows the [Rule declaration](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/actionlist.go) and its released registry. [All current rules and reference version]({{< ref "docs/rules/_index.md" >}}).

<!-- sisakulint-rule-lesson:start -->

## Understand the problem

Choosing an action is choosing code that will run inside the job. A full commit SHA makes that choice stable, but does not establish that the repository trusts its author or behavior. This rule checks the separate trust decision recorded in `repo.action-list`. It also applies that decision to reusable workflows and container images, whose publishers can receive access through the job or a service beside it.

### Follow the example

In this workflow, `untrusted/action@v1` and `suspicious/repo@main` are third-party code just like checkout and setup-go. The example facts allow the trusted entries and reject those two. A malicious implementation can run when its step starts; it does not need a shell interpolation vulnerability in the caller.

The following YAML is an analysis example adapted from the released fixtures. Its action references, sample files, and supplied facts illustrate the rule; they are not a deployment recipe.

```yaml
on: [push]
jobs:
  test-job:
    name: Test Job with Different Actions
    runs-on: ubuntu-latest
    steps:
      - name: Checkout code
        uses: actions/checkout@v4
      - name: Setup Go
        uses: actions/setup-go@v4
        with:
          go-version: "1.24.0"
      - name: Untrusted Action Example
        uses: untrusted/action@v1
      - name: Suspicious Action Example
        uses: suspicious/repo@main
```

### Change the relevant boundary

Remove the unapproved dependency, replace it with an implementation that has been reviewed, or deliberately update the policy after review. The comparison retains only a pinned checkout that the supplied list allows. Editing the list to silence a warning records a new trust decision; it does not inspect the dependency.

```yaml
on: push
jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@11bd71901bbe5b1630ceea73d27597364c9af683
```

### Read the result in context

Positive patterns must allow the reference and no `!` pattern may deny it. An absent list is not an allow-all audit result: this rule is selected by supplied policy facts, and `--online` alone does not invent the organization's trust policy. Pinning, origin checking, and advisory checks remain separate controls.

| Input | Selected-rule result | Exit status |
|---|---|---|
| Problem example | `action-list.unlisted` (2 confirmed) | `1` |
| Comparison example | No finding from this selected rule | `0` |

These results were reproduced with the official **v0.5.0** binary, selecting only this rule and using the corresponding fixture facts. No workflow command was executed. A zero result for the comparison is scoped to this rule and these facts; other rules can still report findings. Quality findings do not set security exit bits.

[Problem source](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-positive/action-list/unlisted.yml) · [Problem facts](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-positive/action-list/unlisted.facts.json) · [Comparison source](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-negative/action-list/unlisted.yml) · [Comparison facts](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-negative/action-list/unlisted.facts.json). The sources retain the fixture authors’ situation and expected-behavior notes. The displayed comparisons include focused editorial changes where a test counterexample alone would not provide a useful remedy.

To inspect the problem fixture, save its source and fact file in one directory and run:

```bash
sisakulint --root . --rule action-list \
  --facts unlisted.facts.json \
  unlisted.yml
```

**Related checks:** [commit-sha]({{< ref "docs/rules/commit-sha.md" >}}) · [impostor-commit]({{< ref "docs/rules/impostor-commit.md" >}}) · [known-vulnerable-actions]({{< ref "docs/rules/known-vulnerable-actions.md" >}}) · [allowed-actions]({{< ref "docs/rules/allowed-actions.md" >}}).

<!-- sisakulint-rule-lesson:end -->

## Scope and selection

| Property | Behavior |
|---|---|
| Rule ID | `action-list` |
| Inputs | workflow files, action metadata files (`action.yml` / `action.yaml`) |
| Default selection | `given-facts` |
| Maximum severity | `high`; individual finding kinds are listed below |

Runs when explicitly selected or when `--facts` / `--fact` (including configuration-file entries) supplies a found or absent answer for `repo.action-list`. `--online` alone does not select this rule.

Severity belongs to the finding kind. Certainty is separate: a finding can be `confirmed` or depend on an unanswered fact (`conditional`); a place that the rule cannot decide is reported as `inconclusive`. See [reading results]({{< ref "docs/rules/_index.md" >}}#reading-results).

**Expected state:** Every uses of another repository, every uses of a Docker image, and docker:// followed by the image of each container and each service of a job, matches a pattern of repo.action-list that does not start with !, and matches no pattern that starts with !

## Findings and remedies

The detection text below is the release registry’s template. Braced names stand for report arguments; it is not an example of scan output.

### `action-list.unlisted`

**Severity:** `high`.

```text
{uses} is not allowed by repo.action-list: {uses}, read as GitHub reads a uses (with empty parts and . dropped, and .. resolved), matches no pattern of repo.action-list, or matches a pattern of repo.action-list that starts with !
```

**Consequence:** The maintainer of the action or of the reusable workflow decides the code that runs, though the repository did not list the action or the reusable workflow as one that the repository trusts: the code of an action runs in the job with the secrets and the GITHUB_TOKEN of the job, and the jobs of a reusable workflow run with the GITHUB_TOKEN of the run and the secrets that the calling job passes.

**Remedy:** When the repository trusts the maintainer of the action or the reusable workflow, add a pattern that matches the uses to repo.action-list; otherwise, replace the uses with a uses of an action or a reusable workflow that repo.action-list allows.

**Facts used by this finding kind:** `repo.action-list`.

[Finding fixture](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-positive/action-list/unlisted.yml) · [Counterexample fixture](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-negative/action-list/unlisted.yml).

### `action-list.unlisted-image`

**Severity:** `high`.

```text
{uses} (a docker:// uses, or docker:// followed by the image of the container of the job) is not allowed by repo.action-list: {uses}, compared as written, matches no pattern of repo.action-list, or matches a pattern of repo.action-list that starts with !
```

**Consequence:** The publisher of the image decides what the image holds, though the repository did not list the image as one that the repository trusts: a docker:// step runs the image with the workspace of the job and the environment variables and inputs that the step passes, and the steps of a job whose container is the image run in the image with the secrets and the GITHUB_TOKEN that the steps hold.

**Remedy:** When the repository trusts the publisher of the image, add a pattern that matches the uses to repo.action-list; otherwise, replace the uses with a uses that repo.action-list allows.

**Facts used by this finding kind:** `repo.action-list`.

[Finding fixture](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-positive/action-list/unlisted-image.yml) · [Counterexample fixture](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-negative/action-list/unlisted-image.yml).

### `action-list.unlisted-service`

**Severity:** `low`.

```text
{uses}, the image of the service {service}, is not allowed by repo.action-list: {uses}, compared as written, matches no pattern of repo.action-list, or matches a pattern of repo.action-list that starts with !
```

**Consequence:** The publisher of the image decides what the service runs, though the repository did not list the image as one that the repository trusts: the service reads the environment variables of the service and what the job sends to the service, and sends its responses to the job.

**Remedy:** When the repository trusts the publisher of the image, add a pattern that matches docker:// and the image to repo.action-list; otherwise, replace the image with one that repo.action-list allows.

**Facts used by this finding kind:** `repo.action-list`.

[Finding fixture](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-positive/action-list/unlisted-service.yml) · [Counterexample fixture](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-negative/action-list/unlisted-service.yml).

## Automatic fixes

This rule declares **no automatic fix**. Follow the remedy for the finding and review the workflow’s behavior after changing it.

## Coverage and uncertainty

These declarations are part of the rule, not exceptions to ignore. An undetected form produces no finding of the stated kind. An inconclusive result identifies a place the analysis could not decide. A false-positive form describes a known case where the reported consequence does not occur.

### Undetected forms

The registry explains why each form does not produce the finding kinds listed. `no-added-gain` concerns this rule’s threat; it is not a general safe-workflow verdict. Forms marked `todo` or `limitation` can still have the reported consequence.

{{< details "8 declared undetected forms" >}}

- **`list-unknown`** — A run that names the rule with --rule but has no answer of repo.action-list: the rule has no list to compare the uses with, and reports nothing. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.
- **`remote-composite`** — A uses inside the action.yml of a composite action of another repository (a step of that composite action, not the uses that names the composite action) when action.definition has no answer for the composite action (a run without --online and without the answer in --facts, an answer of unknown, or an action deeper than the 4 levels of actions the linter reads): the rule reads the steps of a composite action of another repository only from the answer of the fact action.definition. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.
- **`outside-actions-directory`** — A uses whose path goes with .. above the directory where the runner puts the actions of the job (_actions), or a ./ uses whose path goes above the workspace: what the path names is decided when the job runs. Applies to: `action-list.unlisted`. Registry status: `limitation`; decided by `run-time`.
- **`self-outside`** — A $/ uses (an action in the repository of the workflow, at the commit that runs) whose path goes with .. above the root of the repository into the directory of another action, which runs the code of another repository. Applies to: `action-list.unlisted`. Registry status: `todo`; requires `same-file`.
- **`checked-out-local`** — A ./ uses after a step checks out another repository into the workspace (actions/checkout with repository of another repository): the code of the repository checked out runs, and the rule does not compare a ./ uses with repo.action-list. Applies to: `action-list.unlisted`. Registry status: `todo`; requires `same-file`.
- **`image-alias`** — A docker:// uses that names an image by other text than a pattern with ! names the image by, such as docker://docker.io/library/alpine:3, docker://alpine (the tag latest) or docker://alpine@sha256:&lt;digest&gt; for the pattern !docker://alpine:*: the rule compares the text of the image as written, and Docker reads those names as the same image. Applies to: `action-list.unlisted-image`. Registry status: `todo`; requires `same-file`.
- **`metadata-image`** — The runs.image (docker://) in the action metadata file of a Docker container action in the repository that the linter checks: the image runs as the action, and the rule does not compare that runs.image with repo.action-list; the rule compares the runs.image of a Docker container action of another repository, which the answer of the fact action.definition holds. Applies to: `action-list.unlisted-image`. Registry status: `todo`; requires `same-file`.
- **`remote-callee`** — A job or a step inside a reusable workflow of another repository (uses: owner/repo/.github/workflows/&lt;file&gt;@&lt;ref&gt;) whose content the fact workflow.definition does not give. For every rule: a run that does not ask the fact (a run without --online and without the answer in --facts). For a quality rule, also: a run where the linter asked the fact and got no answer (an answer of unknown: the GitHub API did not give the file), and a call deeper than the 3 levels of reusable workflows that the linter reads, for which the linter does not ask the fact. The rule reads a reusable workflow of another repository only from the answer of workflow.definition. For a rule that is not a quality rule (a rule with a threat), the last two forms are the inconclusive kind remote-callee-unknown, not this form. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.

{{< /details >}}

### Inconclusive results

These places are surfaced as inconclusive. Review the place; when the declared uncertainty concerns an external fact, supplying it may resolve the result. `--accept` records a reviewed inconclusive result.

{{< details "3 declared inconclusive results" >}}

- **`input-dispatch`** — An image of the container or of a service of a job whose reference has a ${{ }} that refers to an input of workflow_dispatch (inputs, github.event.inputs), alone or in a string with other text: whoever dispatches the workflow chooses the value of the input. A credential whose only write access is to the permission Actions can dispatch the workflow, and the credential premise keeps the holder of such a credential as a possible attacker; the linter does not know whether such a credential exists or who holds it. The rule reports the value in a job with an environment that has required reviewers too, where a required reviewer of the environment can stop the run. An input of the type choice, a whole ${{ }}, gives no such place when each option is written out and workflow_call declares no input of the same name: the rule reads each option, as GitHub refuses a dispatch whose value of an input of the type choice is not one of the options of the input (HTTP 422, observed on 2026-12-01 with gh workflow run and with the REST API, also for a default that is not one of the options), and the input is empty on a run of another event. Registry status: `limitation`; decided by `dispatcher`.
- **`image-expr`** — An image of the container or of a service of a job with a ${{ }} that refers to no input of workflow_dispatch and that the rule does not read as values written in the matrix, such as an input of workflow_call, fromJSON, or a value of the matrix in a string with other text (the rule reads the values of the matrix only for an image that is a ${{ matrix.&lt;name&gt; }} alone). Registry status: `todo`; requires `same-file`.
- **`remote-callee-unknown`** — A job that calls a reusable workflow of another repository, when the linter asked the fact workflow.definition for the reusable workflow and got no answer (the token that the linter uses cannot read the file, the file is larger than the limit, or the linter has used up the requests it may send to the GitHub API), or when the call is deeper than the 3 levels of reusable workflows that the linter reads, for which the linter does not ask the fact: the rule does not read the jobs and the steps of the reusable workflow. Registry status: `todo`; requires `fact`.

{{< /details >}}

### Known false-positive forms

A fact listed for a form can remove that finding when the answer rules out its consequence.

{{< details "5 declared known false-positive forms" >}}

- **`wildcard-case`** — A pattern without ! that writes letters of the owner or of the name of the repository after a * in upper case, such as */Octocat@*: the rule compares the owner and the name of a uses in lower case and the letters after the first * of a pattern as written, so the pattern matches no uses with those letters, whatever case the uses writes the letters in (space/octocat@v1 or space/Octocat@v1), though GitHub compares the owner and the name without case. Applies to: `action-list.unlisted`. Registry status: `todo`; requires `same-file`.
- **`image-alias-listed`** — A docker:// uses that names an image that a pattern without ! allows, by other text than the pattern names the image by, such as docker://docker.io/library/alpine:3 for the pattern docker://alpine:*: Docker reads the two names as the same image, which the repository listed as trusted, and the rule compares the text of the image as written. Applies to: `action-list.unlisted-image`. Registry status: `todo`; requires `same-file`.
- **`blocked-case`** — A pattern with ! that names a ref or a path in one case, such as !actions/checkout@V4, and a uses that writes the ref or the path in another case, such as actions/checkout@v4: the rule compares a pattern with ! without case, so the pattern blocks the uses, though git and the runner read v4 as another ref than V4. Applies to: `action-list.unlisted`. Registry status: `todo`; requires `same-file`.
- **`never-runs`** — A uses in a step whose if is always false (for example, if: false), when the uses names a docker:// image, or names an action that has no pre and is not built from a Dockerfile: GitHub does not run the step, so the code of the action or the code of the image never runs. The rule does not read the if of a step. Applies to: `action-list.unlisted`, `action-list.unlisted-image`. Registry status: `todo`; requires `same-file`.
- **`actions-not-allowed`** — A workflow whose run GitHub does not start, or a job that GitHub fails in the step "Set up job", because of the setting of allowed actions of GitHub (the fact repo.allowed-actions, which the quality rule allowed-actions reads): GitHub does not start a run of a workflow that has a uses, or that calls a reusable workflow that has a uses, that the setting does not allow, and fails a job before any step of the job runs when a step of a composite action that the job runs has a uses that the setting does not allow, or when the setting requires a full commit SHA and a step names an action by a tag or a branch. The harm that the finding reports happens only when GitHub runs the workflow or the job, and the rule does not read repo.allowed-actions. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.

{{< /details >}}

## Inspect this rule

With `sisakulint` on `PATH`:

```bash
sisakulint --explain action-list
sisakulint --root . --rule action-list --format json
sisakulint --examples=action-list --html action-list-examples.html
```

The first command prints the complete rule contract. The second runs only this rule on the current repository. The third renders the release’s embedded examples using each example’s own fact answers. When a repository fact is needed, supply `--repo owner/name` together with appropriate `--facts`, `--fact`, or `--online` options.

## Sources

- [Rule declaration and implementation, v0.5.0](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/actionlist.go).
- [Released finding fixtures](https://github.com/gh-intel/sisakulint/tree/v0.5.0/actions/rules/examples/true-positive/action-list).
- [Released counterexample fixtures](https://github.com/gh-intel/sisakulint/tree/v0.5.0/actions/rules/examples/true-negative/action-list).
- [Registry contract](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/lint/schema/registry-v0.json) and [rule selection](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/lint/defaultrun.go).
- [CLI and report behavior](https://github.com/gh-intel/sisakulint/blob/v0.5.0/README.md).
