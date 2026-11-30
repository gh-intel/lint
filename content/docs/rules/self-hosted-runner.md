---
title: "self-hosted-runner"
weight: 37
---

# `self-hosted-runner`

**sisakulint v0.4.2 · Security rule**

A repository has a self-hosted runner, which the code of a pull request from a fork reaches, of anyone in a public repository, of whoever may read it in a private or internal one that runs the workflows of such pull requests, and whose state persists for the jobs after it.

This page follows the [v0.4.2 rule declaration](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/rules/selfhostedrunner.go) and the registry emitted by that release. [All current rules]({{< ref "docs/rules/_index.md" >}}).

## Scope and selection

| Property | v0.4.2 behavior |
|---|---|
| Rule ID | `self-hosted-runner` |
| Inputs | workflow files |
| Default selection | `always` |
| Maximum severity | `high`; individual finding kinds are listed below |

Runs in the default selection unless `--skip-rule` excludes it.

Severity belongs to the finding kind. Certainty is separate: a finding can be `confirmed` or depend on an unanswered fact (`conditional`); a place that the rule cannot decide is reported as `inconclusive`. See [reading results]({{< ref "docs/rules/_index.md" >}}#reading-results).

**Expected state:** The jobs on GitHub-hosted runners, or on self-hosted runners that no pull request from a fork reaches; or a private or internal repository that does not run the workflows of pull requests from its forks; or a runs-on with a label whose runners, the owner declares (repo.runner-label-trusted), no pull request from a fork reaches. The rule reads the labels of runs-on only, with the labels a whole ${{ }} gives for each combination of the values of the matrix it reads: the rule does not distinguish an ephemeral runner from another runner, and does not read the settings of a runner group. An ephemeral runner removes the files and the processes that a job leaves on the machine of the runner before the next job, and the code of a pull request still reaches the network of the runner while the job runs.

## Findings and remedies

The detection text below is the release registry’s template. Braced names stand for report arguments; it is not an example of scan output.

### `self-hosted-runner.private`

**Severity:** `high`.

```text
the job runs on a self-hosted runner ({label}) of a private or internal repository that runs the workflows of pull requests from its forks
```

**Consequence:** One who may read the repository and fork it, which every member of the enterprise reads for an internal one, can open a pull request that runs their code on the runner, whose state persists for the jobs after it: their secrets, their tokens and the runner's network.

**Remedy:** Turn off Run workflows from fork pull requests, which the rule reads as the fact repo.fork-pr-run-workflows (with the fact false, the rule reports nothing), or run the jobs on GitHub-hosted runners: with a label of a GitHub-hosted runner in runs-on, the rule reports nothing. On self-hosted runners that no pull request from a fork reaches, declare a label of runs-on that only those runners have trusted with the fact repo.runner-label-trusted (true for the label, in a file of facts, --fact, or fact in --config): the rule then reports nothing for the job. An ephemeral runner removes the files and the processes that a job leaves on the machine of the runner before the next job, and the code of a pull request still reaches the network of the runner while the job runs.

**Facts used by this finding kind:** `repo.public`, `repo.allow-forking`, `repo.fork-pr-run-workflows`, `repo.runner-label-trusted`.

[Finding fixture](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/rules/examples/true-positive/self-hosted-runner/private.yml) · [Counterexample fixture](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/rules/examples/true-negative/self-hosted-runner/private+public.yml). These are files in the public v0.4.2 tag.

### `self-hosted-runner.public`

**Severity:** `high`.

```text
the job runs on a self-hosted runner ({label}) of a public repository
```

**Consequence:** Anyone who opens a pull request can run their code on the runner, whose state persists for the jobs after it: their secrets, their tokens and the runner's network.

**Remedy:** Run the jobs of a public repository on GitHub-hosted runners: with a label of a GitHub-hosted runner in runs-on, the rule reports nothing. An owner of the organization can instead put the self-hosted runners in a runner group that does not allow public repositories: no job of the repository reaches those runners; declare a label of runs-on that only those runners have trusted with the fact repo.runner-label-trusted (true for the label, in a file of facts, --fact, or fact in --config), and the rule reports nothing for the job (otherwise the false positive form group-access). An ephemeral runner removes the files and the processes that a job leaves on the machine of the runner before the next job, and the code of a pull request still reaches the network of the runner while the job runs.

**Facts used by this finding kind:** `repo.public`, `repo.runner-label-trusted`.

[Finding fixture](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/rules/examples/true-positive/self-hosted-runner/public.yml) · [Counterexample fixture](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/rules/examples/true-negative/self-hosted-runner/private+public.yml). These are files in the public v0.4.2 tag.

## Automatic fixes

This rule declares **no automatic fix** in v0.4.2. Follow the remedy for the finding and review the workflow’s behavior after changing it.

## Coverage and uncertainty

These declarations are part of the rule, not exceptions to ignore. An undetected form produces no finding of the stated kind. An inconclusive result identifies a place the analysis could not decide. A false-positive form describes a known case where the reported consequence does not occur.

### Undetected forms

The registry explains why each form does not produce the finding kinds listed. `no-added-gain` concerns this rule’s threat; it is not a general safe-workflow verdict. Forms marked `todo` or `limitation` can still have the reported consequence.

{{< details "3 declared undetected forms" >}}

- **`group`** — A runs-on of a runner group: the group may be of self-hosted runners or of GitHub's larger runners, and public repositories cannot use a group's runners by default. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.
- **`custom-label`** — A runs-on of labels of its own without self-hosted, such as linux.2xlarge: a runner may be made without the default labels, and whether a self-hosted runner has them is not known. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.
- **`remote-callee`** — A job or a step inside a reusable workflow of another repository (uses: owner/repo/.github/workflows/&lt;file&gt;@&lt;ref&gt;) whose content the fact workflow.definition does not give. For every rule: a run that does not ask the fact (a run without --online and without the answer in --facts). For a quality rule, also: a run where the linter asked the fact and got no answer (an answer of unknown: the GitHub API did not give the file), and a call deeper than the 3 levels of reusable workflows that the linter reads, for which the linter does not ask the fact. The rule reads a reusable workflow of another repository only from the answer of workflow.definition. For a rule that is not a quality rule (a rule with a threat), the last two forms are the inconclusive kind remote-callee-unknown, not this form. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.

{{< /details >}}

### Inconclusive results

These places are surfaced as inconclusive. Review the place; when the declared uncertainty concerns an external fact, supplying it may resolve the result. `--accept` records a reviewed inconclusive result.

{{< details "3 declared inconclusive results" >}}

- **`input-dispatch`** — A label of runs-on with a ${{ }} that refers to an input of workflow_dispatch (inputs, github.event.inputs), alone or in a string with other text: whoever dispatches the workflow chooses the value of the input. A credential whose only write access is to the permission Actions can dispatch the workflow, and the credential premise keeps the holder of such a credential as a possible attacker; the linter does not know whether such a credential exists or who holds it. The rule reports the value in a job with an environment that has required reviewers too, where a required reviewer of the environment can stop the run. Registry status: `limitation`; decided by `dispatcher`.
- **`runs-on-expr`** — A label of runs-on with a ${{ }} that refers to no input of workflow_dispatch and that the rule does not read as values written in the matrix, such as an input of workflow_call, fromJSON, or a value of the matrix in a string with other text. Registry status: `todo`; requires `same-file`.
- **`remote-callee-unknown`** — A job that calls a reusable workflow of another repository, when the linter asked the fact workflow.definition for the reusable workflow and got no answer (the token that the linter uses cannot read the file, the file is larger than the limit, or the linter has used up the requests it may send to the GitHub API), or when the call is deeper than the 3 levels of reusable workflows that the linter reads, for which the linter does not ask the fact: the rule does not read the jobs and the steps of the reusable workflow. Registry status: `todo`; requires `fact`.

{{< /details >}}

### Known false-positive forms

A fact listed for a form can remove that finding when the answer rules out its consequence.

{{< details "7 declared known false-positive forms" >}}

- **`group-access`** — A job whose labels only self-hosted runners of the organization have, where all those runners are in runner groups that do not allow public repositories: GitHub does not let a public repository use any runner of such a runner group, and a runner group does not allow public repositories by default. Applies to: `self-hosted-runner.public`. Registry status: `todo`; requires `fact`.
- **`matrix-exclude`** — A self-hosted label of a matrix that its exclude takes out, so no job runs on it. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`matrix-no-label`** — A matrix whose labels are none that can be read, or an empty one, so that no job runs. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`private-repository`** — A private or internal repository, which not anyone forks: one who may read it and fork it is self-hosted-runner.private. Applies to: `self-hosted-runner.public`. Facts that can resolve this form: `repo.public`.
- **`readers-write`** — A private repository whose readers all may write to it, as every collaborator of a repository of a personal account: they reach the runner by pushing a branch, which the rule does not count. Applies to: `self-hosted-runner.private`. Registry status: `todo`; requires `fact`.
- **`owner-policy`** — A private or internal repository whose organization or enterprise forbids forking it, or running the workflows of pull requests from forks, where whether the settings of the repository the facts read show the policy was not checked. Applies to: `self-hosted-runner.private`. Registry status: `todo`; requires `fact`.
- **`actions-not-allowed`** — A workflow whose run GitHub does not start, or a job that GitHub fails in the step "Set up job", because of the setting of allowed actions of GitHub (the fact repo.allowed-actions, which the quality rule allowed-actions reads): GitHub does not start a run of a workflow that has a uses, or that calls a reusable workflow that has a uses, that the setting does not allow, and fails a job before any step of the job runs when a step of a composite action that the job runs has a uses that the setting does not allow, or when the setting requires a full commit SHA and a step names an action by a tag or a branch. The harm that the finding reports happens only when GitHub runs the workflow or the job, and the rule does not read repo.allowed-actions. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.

{{< /details >}}

## Inspect this rule

With the v0.4.2 binary on `PATH`:

```bash
sisakulint --explain self-hosted-runner
sisakulint --root . --rule self-hosted-runner --format json
sisakulint --examples=self-hosted-runner --html self-hosted-runner-examples.html
```

The first command prints the complete rule contract. The second runs only this rule on the current repository. The third renders the release’s embedded examples using each example’s own fact answers. When a repository fact is needed, supply `--repo owner/name` together with appropriate `--facts`, `--fact`, or `--online` options.

## Sources

- [Rule declaration and implementation, v0.4.2](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/rules/selfhostedrunner.go).
- [Released finding fixtures](https://github.com/gh-intel/sisakulint/tree/v0.4.2/actions/rules/examples/true-positive/self-hosted-runner).
- [Released counterexample fixtures](https://github.com/gh-intel/sisakulint/tree/v0.4.2/actions/rules/examples/true-negative/self-hosted-runner).
- [Registry contract](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/lint/schema/registry-v0.json) and [rule selection](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/lint/defaultrun.go).
- [CLI and report behavior](https://github.com/gh-intel/sisakulint/blob/v0.4.2/README.md).
