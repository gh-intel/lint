---
title: "unpinned-images"
weight: 40
---

# `unpinned-images`

**Security rule**

An image to run (a job's container or service, a step's docker://, an action's runs.image) is named by a tag or by nothing, which whoever can push to the image's repository moves to another image.

This page follows the [Rule declaration](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/unpinnedimages.go) and its released registry. [All current rules and reference version]({{< ref "docs/rules/_index.md" >}}).

<!-- sisakulint-rule-lesson:start -->

## Understand the problem

An image tag identifies a publisher-controlled name, not immutable content. A workflow may change behavior when the publisher moves a tag even though the workflow YAML is unchanged. The image supplies executables and filesystem content for a step, job container, service, or Docker action.

### Follow the example

The build runs inside `ghcr.io/o/build:1`. A new image pushed under tag `1` changes the environment in which `make` and the other job steps run. For a service, a changed image can instead affect a process running alongside the job and the data it receives.

The following YAML is an analysis example adapted from the released fixtures. Its action references, sample files, and supplied facts illustrate the rule; they are not a deployment recipe.

```yaml
on: push
jobs:
  a:
    runs-on: ubuntu-latest
    container:
      image: ghcr.io/o/build:1
    steps:
      - run: make
```

### Change the relevant boundary

Pin the reviewed image by its content digest and keep an update process for that digest. The comparison uses the syntax `name:tag@sha256:...`; the all-zero digest is a test placeholder, not an image to deploy. Resolve the real digest from the intended publisher before copying this pattern into a working workflow.

```yaml
on: push
jobs:
  a:
    runs-on: ubuntu-latest
    container:
      image: ghcr.io/o/build:1@sha256:0000000000000000000000000000000000000000000000000000000000000000
    steps:
      - run: make
```

### Read the result in context

An immutable digest does not establish that the image is trustworthy or free of vulnerabilities. Review the publisher, build provenance, exposed mounts, credentials, and network access separately. Git action references use commit SHAs and are checked by commit-sha.

| Input | Selected-rule result | Exit status |
|---|---|---|
| Problem example | `unpinned-images.mutable` (1 confirmed) | `1` |
| Comparison example | No finding from this selected rule | `0` |

These results were reproduced with the official **v0.5.0** binary, selecting only this rule and using the corresponding fixture facts. No workflow command was executed. A zero result for the comparison is scoped to this rule and these facts; other rules can still report findings. Quality findings do not set security exit bits.

[Problem source](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-positive/unpinned-images/mutable.yml) · [Problem facts](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-positive/unpinned-images/mutable.facts.json) · [Comparison source](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-negative/unpinned-images/mutable.yml) · [Comparison facts](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-negative/unpinned-images/mutable.facts.json). The sources retain the fixture authors’ situation and expected-behavior notes. The displayed comparisons include focused editorial changes where a test counterexample alone would not provide a useful remedy.

To inspect the problem fixture, save its source and fact file in one directory and run:

```bash
sisakulint --root . --rule unpinned-images \
  --facts mutable.facts.json \
  mutable.yml
```

**Related checks:** [commit-sha]({{< ref "docs/rules/commit-sha.md" >}}) · [action-list]({{< ref "docs/rules/action-list.md" >}}) · [credentials]({{< ref "docs/rules/credentials.md" >}}).

<!-- sisakulint-rule-lesson:end -->

## Scope and selection

| Property | Behavior |
|---|---|
| Rule ID | `unpinned-images` |
| Inputs | workflow files, action metadata files (`action.yml` / `action.yaml`) |
| Default selection | `always` |
| Maximum severity | `high`; individual finding kinds are listed below |

Runs in the default selection unless `--skip-rule` excludes it.

Severity belongs to the finding kind. Certainty is separate: a finding can be `confirmed` or depend on an unanswered fact (`conditional`); a place that the rule cannot decide is reported as `inconclusive`. See [reading results]({{< ref "docs/rules/_index.md" >}}#reading-results).

**Expected state:** The image is pinned by its digest.

## Findings and remedies

The detection text below is the release registry’s template. Braced names stand for report arguments; it is not an example of scan output.

### `unpinned-images.mutable`

**Severity:** `high`.

```text
{image} of {site} is not pinned by a digest
```

**Consequence:** Whoever can push the image's tag decides what the steps run in, with their secrets and token; no tag or latest, and a tag of a version series, also move on normal releases, unreviewed.

**Remedy:** Pin the image by its digest, as name@sha256:….

[Finding fixture](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-positive/unpinned-images/mutable.yml) · [Counterexample fixture](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-negative/unpinned-images/mutable.yml).

### `unpinned-images.service`

**Severity:** `low`.

```text
{image} of the service {service} is not pinned by a digest
```

**Consequence:** Whoever can push the image's tag decides what runs beside the job: it reads the service's env and what the job sends it, and answers the job; no tag or latest, and a tag of a version series, also move on normal releases, unreviewed.

**Remedy:** Pin the image by its digest, as name@sha256:….

[Finding fixture](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-positive/unpinned-images/service.yml) · [Counterexample fixture](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-negative/unpinned-images/service.yml).

## Automatic fixes

This rule declares **no automatic fix**. Follow the remedy for the finding and review the workflow’s behavior after changing it.

## Coverage and uncertainty

These declarations are part of the rule, not exceptions to ignore. An undetected form produces no finding of the stated kind. An inconclusive result identifies a place the analysis could not decide. A false-positive form describes a known case where the reported consequence does not occur.

### Undetected forms

The registry explains why each form does not produce the finding kinds listed. `no-added-gain` concerns this rule’s threat; it is not a general safe-workflow verdict. Forms marked `todo` or `limitation` can still have the reported consequence.

{{< details "9 declared undetected forms" >}}

- **`dockerfile`** — The FROM of the Dockerfile of an action whose runs.image is a Dockerfile, as kics-github-action took checkmarx/kics:v2.1.20. Applies to all finding kinds of this rule. Registry status: `todo`; requires `repo-file`.
- **`run-command`** — An image a run pulls or runs: docker run, docker pull. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`build-dockerfile`** — An image that the FROM or the COPY --from of a Dockerfile in the repository of the workflow names (the Dockerfile at the commit that runs), when a step builds an image from the Dockerfile (such as docker build or docker buildx build in the script of a step, or docker/build-push-action): the rule does not read the Dockerfile, which is a file of the repository other than the workflow. Applies to: `unpinned-images.mutable`. Registry status: `todo`; requires `repo-file`.
- **`script-dockerfile`** — An image that the FROM or the COPY --from of a Dockerfile names, when the script of a step writes the Dockerfile from text written in the workflow (printf, or a heredoc to a file or to the standard input of docker build) and the same step or a later step builds an image from the Dockerfile: the rule does not read the text that the script writes. Applies to: `unpinned-images.mutable`. Registry status: `todo`; requires `same-file`.
- **`checkout-dockerfile`** — An image that the FROM or the COPY --from of a Dockerfile of another repository names, when a checkout of the repository or a Git URL given as the context of docker build or of docker/build-push-action names a full commit SHA, and a step builds an image from the Dockerfile: the commit decides the content of the Dockerfile, and no fact gives the rule a file of another repository other than the file of an action or of a reusable workflow. Applies to: `unpinned-images.mutable`. Registry status: `todo`; requires `fact`.
- **`generated-dockerfile`** — An image that the FROM or the COPY --from of a Dockerfile names, when the job downloads the Dockerfile (curl, wget, an artifact, or a checkout of another repository or a Git URL given as the context of docker build or of docker/build-push-action, at a branch or a tag) or makes the Dockerfile from values known only when the job runs, and then builds an image from the Dockerfile: the content of the Dockerfile is decided when the job runs. Applies to: `unpinned-images.mutable`. Registry status: `limitation`; decided by `run-time`.
- **`action-input-image`** — An image named in the with: of a step, in an input that the action reads as the image of a container that the action starts (such as image= in the input driver-opts of docker/setup-buildx-action, the image of BuildKit): the rule reads only the images of jobs.&lt;id&gt;.container and jobs.&lt;id&gt;.services, of docker:// in uses, and of runs.image in an action metadata file (action.yml) that the linter reads. Applies to: `unpinned-images.mutable`. Registry status: `todo`; requires `same-file`.
- **`remote-action`** — The runs.image of an action of another repository a step uses, or the image of a docker:// step of a composite action of another repository, when action.definition has no answer for the action (a run without --online and without the answer in --facts): the rule reads the file of an action of another repository only from the answer. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.
- **`remote-callee`** — A job or a step inside a reusable workflow of another repository (uses: owner/repo/.github/workflows/&lt;file&gt;@&lt;ref&gt;) whose content the fact workflow.definition does not give. For every rule: a run that does not ask the fact (a run without --online and without the answer in --facts). For a quality rule, also: a run where the linter asked the fact and got no answer (an answer of unknown: the GitHub API did not give the file), and a call deeper than the 3 levels of reusable workflows that the linter reads, for which the linter does not ask the fact. The rule reads a reusable workflow of another repository only from the answer of workflow.definition. For a rule that is not a quality rule (a rule with a threat), the last two forms are the inconclusive kind remote-callee-unknown, not this form. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.

{{< /details >}}

### Inconclusive results

These places are surfaced as inconclusive. Review the place; when the declared uncertainty concerns an external fact, supplying it may resolve the result. `--accept` records a reviewed inconclusive result.

{{< details "5 declared inconclusive results" >}}

- **`input-dispatch`** — An image of a container (of a step with docker://, the container or a service of a job, or runs.image of an action) whose reference has a ${{ }} that refers to an input of workflow_dispatch (inputs, github.event.inputs), alone or in a string with other text: whoever dispatches the workflow chooses the value of the input. A credential whose only write access is to the permission Actions can dispatch the workflow, and the credential premise keeps the holder of such a credential as a possible attacker; the linter does not know whether such a credential exists or who holds it. The rule reports the value in a job with an environment that has required reviewers too, where a required reviewer of the environment can stop the run. An input of the type choice, a whole ${{ }}, gives no such place when each option is written out and workflow_call declares no input of the same name: the rule reads each option, as GitHub refuses a dispatch whose value of an input of the type choice is not one of the options of the input (HTTP 422, observed on 2026-12-01 with gh workflow run and with the REST API, also for a default that is not one of the options), and the input is empty on a run of another event. Registry status: `limitation`; decided by `dispatcher`.
- **`image-expr`** — An image with a ${{ }} that refers to no input of workflow_dispatch and that the rule does not read as values written in the matrix, such as an input of workflow_call, fromJSON, or a value of the matrix in a string with other text (the rule reads the values of the matrix only for an image that is a ${{ matrix.&lt;name&gt; }} alone). Registry status: `todo`; requires `same-file`.
- **`remote-unknown`** — An action of another repository a step uses, whose action.definition was asked and has no answer (the archive is larger than the limit, the run has used up the requests it may send to the GitHub API, the token cannot read the repository, or the action is deeper than the 4 levels of actions the linter reads): whether the images the action runs (its runs.image, or the docker:// steps of a composite action) are pinned by their digests is not known. Registry status: `todo`; requires `fact`.
- **`archive-substituted`** — A Docker container action, or a composite action with a docker:// step, of another repository, whose action.yml (or action.yaml) in the archive the runner downloads is unlike its blob (export-subst): placeholders such as %d and %(describe) take the names of refs created after the commit, so the image the runner pulls may differ from the one the linter read. Registry status: `limitation`; decided by `run-time`.
- **`remote-callee-unknown`** — A job that calls a reusable workflow of another repository, when the linter asked the fact workflow.definition for the reusable workflow and got no answer (the token that the linter uses cannot read the file, the file is larger than the limit, or the linter has used up the requests it may send to the GitHub API), or when the call is deeper than the 3 levels of reusable workflows that the linter reads, for which the linter does not ask the fact: the rule does not read the jobs and the steps of the reusable workflow. Registry status: `todo`; requires `fact`.

{{< /details >}}

### Known false-positive forms

A fact listed for a form can remove that finding when the answer rules out its consequence.

{{< details "3 declared known false-positive forms" >}}

- **`matrix-exclude`** — An image of a matrix that its exclude takes out, so no job runs it. Applies to: `unpinned-images.mutable`. Registry status: `todo`; requires `same-file`.
- **`immutable-tag`** — A tag the registry keeps from moving, such as one of a repository of Amazon ECR with tag immutability: the setting is not read. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.
- **`actions-not-allowed`** — A workflow whose run GitHub does not start, or a job that GitHub fails in the step "Set up job", because of the setting of allowed actions of GitHub (the fact repo.allowed-actions, which the quality rule allowed-actions reads): GitHub does not start a run of a workflow that has a uses, or that calls a reusable workflow that has a uses, that the setting does not allow, and fails a job before any step of the job runs when a step of a composite action that the job runs has a uses that the setting does not allow, or when the setting requires a full commit SHA and a step names an action by a tag or a branch. The harm that the finding reports happens only when GitHub runs the workflow or the job, and the rule does not read repo.allowed-actions. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.

{{< /details >}}

## Inspect this rule

With `sisakulint` on `PATH`:

```bash
sisakulint --explain unpinned-images
sisakulint --root . --rule unpinned-images --format json
sisakulint --examples=unpinned-images --html unpinned-images-examples.html
```

The first command prints the complete rule contract. The second runs only this rule on the current repository. The third renders the release’s embedded examples using each example’s own fact answers. When a repository fact is needed, supply `--repo owner/name` together with appropriate `--facts`, `--fact`, or `--online` options.

## Sources

- [Rule declaration and implementation, v0.5.0](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/unpinnedimages.go).
- [Released finding fixtures](https://github.com/gh-intel/sisakulint/tree/v0.5.0/actions/rules/examples/true-positive/unpinned-images).
- [Released counterexample fixtures](https://github.com/gh-intel/sisakulint/tree/v0.5.0/actions/rules/examples/true-negative/unpinned-images).
- [Registry contract](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/lint/schema/registry-v0.json) and [rule selection](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/lint/defaultrun.go).
- [CLI and report behavior](https://github.com/gh-intel/sisakulint/blob/v0.5.0/README.md).
