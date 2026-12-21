---
title: "secrets-inherit"
weight: 36
---

# `secrets-inherit`

**Security rule**

A job lets the reusable workflow that it calls reference every secret that the job has, of the organization and the repository, not only the secrets that the workflow needs.

This page follows the [Rule declaration](https://github.com/gh-intel/sisakulint/blob/v0.4.5/actions/rules/secretsinherit.go) and its released registry. [All current rules and reference version]({{< ref "docs/rules/_index.md" >}}).

<!-- sisakulint-rule-lesson:start -->

## Understand the problem

`secrets: inherit` makes a reusable workflow an authority over the full set of organization and repository secrets available to the calling job. It is convenient when designing an interface, but it also means that adding another available secret later can silently expand what the callee is permitted to read.

### Follow the example

The caller delegates to a workflow in a shared repository by tag. Its maintainers control the callee's code, and inheritance makes every eligible caller secret available to that code. A supply-chain compromise or an unintended callee change can therefore affect secrets unrelated to the deployment task.

The following YAML is an analysis example adapted from the released fixtures. Its action references, sample files, and supplied facts illustrate the rule; they are not a deployment recipe.

```yaml
on: push
jobs:
  deploy:
    uses: octo-org/shared-workflows/.github/workflows/deploy.yml@v1
    secrets: inherit
```

### Change the relevant boundary

Define an explicit secret interface. The comparison passes only `DEPLOY_KEY` under the callee's `deploy-key` name. Keep the caller and `workflow_call` contract synchronized, and pin reviewed callee code. Restricting the secret map and pinning the workflow address different parts of the trust relationship.

```yaml
on: push
jobs:
  deploy:
    uses: octo-org/shared-workflows/.github/workflows/deploy.yml@v1
    secrets:
      deploy-key: ${{ secrets.DEPLOY_KEY }}
```

### Read the result in context

An explicit map still entrusts the listed secrets to the callee; it does not hide them from the callee's dependencies. The automatically available job token and environment-secret behavior must be considered separately. Local reusable workflows can also broaden access, so same-repository ownership does not make every inherited secret necessary.

| Input | Selected-rule result | Exit status |
|---|---|---|
| Problem example | `secrets-inherit.remote` (1 confirmed) | `1` |
| Comparison example | No finding from this selected rule | `0` |

These results were reproduced with the official **v0.4.5** binary, selecting only this rule and using the corresponding fixture facts. No workflow command was executed. A zero result for the comparison is scoped to this rule and these facts; other rules can still report findings. Quality findings do not set security exit bits.

The problem example leaves `workflow.definition` unanswered, so the callee body has not been inspected. The caller's `secrets: inherit` declaration itself still establishes the **confirmed** inheritance exposure shown in the table. Missing body information limits inspection of what the callee does; it does not make that caller-side declaration conditional. A call by a `./` path is different: when the run has not read the called workflow's file, the rule reports the inconclusive `secrets-inherit.local-callee-unread`, not a confirmed `secrets-inherit.local`.

[Problem source](https://github.com/gh-intel/sisakulint/blob/v0.4.5/actions/rules/examples/true-positive/secrets-inherit/remote.yml) · [Problem facts](https://github.com/gh-intel/sisakulint/blob/v0.4.5/actions/rules/examples/true-positive/secrets-inherit/remote.facts.json) · [Comparison source](https://github.com/gh-intel/sisakulint/blob/v0.4.5/actions/rules/examples/true-negative/secrets-inherit/remote.yml) · [Comparison facts](https://github.com/gh-intel/sisakulint/blob/v0.4.5/actions/rules/examples/true-negative/secrets-inherit/remote.facts.json). The sources retain the fixture authors’ situation and expected-behavior notes. The displayed comparisons include focused editorial changes where a test counterexample alone would not provide a useful remedy.

To inspect the problem fixture, save its source and fact file in one directory and run:

```bash
sisakulint --root . --rule secrets-inherit \
  --facts remote.facts.json \
  remote.yml
```

**Related checks:** [secret-exposure]({{< ref "docs/rules/secret-exposure.md" >}}) · [commit-sha]({{< ref "docs/rules/commit-sha.md" >}}) · [permissions]({{< ref "docs/rules/permissions.md" >}}).

<!-- sisakulint-rule-lesson:end -->

## Scope and selection

| Property | Behavior |
|---|---|
| Rule ID | `secrets-inherit` |
| Inputs | workflow files |
| Default selection | `always` |
| Maximum severity | `high`; individual finding kinds are listed below |

Runs in the default selection unless `--skip-rule` excludes it.

Severity belongs to the finding kind. Certainty is separate: a finding can be `confirmed` or depend on an unanswered fact (`conditional`); a place that the rule cannot decide is reported as `inconclusive`. See [reading results]({{< ref "docs/rules/_index.md" >}}#reading-results).

**Expected state:** The called workflow declares in on.workflow_call.secrets the secrets it reads, and the job passes those one by one under secrets:.

## Findings and remedies

The detection text below is the release registry’s template. Braced names stand for report arguments; it is not an example of scan output.

### `secrets-inherit.remote`

**Severity:** `high`.

```text
the job calls {uses}, a reusable workflow of another repository, with secrets: inherit, which lets the called workflow reference every secret that the job has
```

**Consequence:** Whoever maintains that repository, or takes it over, reads every secret of the organization and the repository, not only those the workflow needs.

**Remedy:** Declare in on.workflow_call.secrets of the called workflow the secrets it reads, and pass those one by one under secrets:.

[Finding fixture](https://github.com/gh-intel/sisakulint/blob/v0.4.5/actions/rules/examples/true-positive/secrets-inherit/remote.yml) · [Counterexample fixture](https://github.com/gh-intel/sisakulint/blob/v0.4.5/actions/rules/examples/true-negative/secrets-inherit/remote.yml).

### `secrets-inherit.local`

**Severity:** `high`.

```text
the job calls {uses} with secrets: inherit, and either a job of the called workflow reads the secrets without naming the secrets (toJSON(secrets), secrets[<an expression>], secrets.*), or the linter does not have the contents of the called workflow
```

**Consequence:** GitHub passes every secret of the organization and the repository that the job has to the runner of a job of the called workflow that reads the secrets without naming the secrets; a flaw that runs an attacker's code in that job, such as an injection, gives the attacker every one of those secrets, not only the secrets that the called workflow needs.

**Remedy:** In the called workflow, read each secret by name in place of toJSON(secrets), secrets[&lt;an expression&gt;] or secrets.*; or declare in on.workflow_call.secrets of the called workflow the secrets that the called workflow reads, and pass those secrets one by one under secrets:.

**Facts used by this finding kind:** `repo.pull-request-target-allowed`.

[Counterexample fixture](https://github.com/gh-intel/sisakulint/blob/v0.4.5/actions/rules/examples/true-negative/secrets-inherit/local.yml).

## Automatic fixes

This rule declares **no automatic fix**. Follow the remedy for the finding and review the workflow’s behavior after changing it.

## Coverage and uncertainty

These declarations are part of the rule, not exceptions to ignore. An undetected form produces no finding of the stated kind. An inconclusive result identifies a place the analysis could not decide. A false-positive form describes a known case where the reported consequence does not occur.

### Undetected forms

The registry explains why each form does not produce the finding kinds listed. `no-added-gain` concerns this rule’s threat; it is not a general safe-workflow verdict. Forms marked `todo` or `limitation` can still have the reported consequence.

{{< details "2 declared undetected forms" >}}

- **`unneeded-secret`** — A secret that the job passes one by one under secrets: to a reusable workflow of another repository, and that no job of the called workflow reads: GitHub does not pass the secret to the runners of the called workflow, but whoever maintains the repository of the called workflow can add a read of the secret; telling which secrets the called workflow reads takes the contents of the called workflow, from the fact workflow.definition. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.
- **`remote-callee`** — A job or a step inside a reusable workflow of another repository (uses: owner/repo/.github/workflows/&lt;file&gt;@&lt;ref&gt;) whose content the fact workflow.definition does not give. For every rule: a run that does not ask the fact (a run without --online and without the answer in --facts). For a quality rule, also: a run where the linter asked the fact and got no answer (an answer of unknown: the GitHub API did not give the file), and a call deeper than the 3 levels of reusable workflows that the linter reads, for which the linter does not ask the fact. The rule reads a reusable workflow of another repository only from the answer of workflow.definition. For a rule that is not a quality rule (a rule with a threat), the last two forms are the inconclusive kind remote-callee-unknown, not this form. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.

{{< /details >}}

### Inconclusive results

These places are surfaced as inconclusive. Review the place; when the declared uncertainty concerns an external fact, supplying it may resolve the result. `--accept` records a reviewed inconclusive result.

{{< details "2 declared inconclusive results" >}}

- **`local-callee-unread`** — A job that calls a reusable workflow by a ./ path with secrets: inherit, whose file is not among the files the run read: whether a job of the called workflow reads the secrets without naming them (toJSON(secrets), secrets[&lt;an expression&gt;], secrets.*), which makes GitHub pass every secret to its runner, is not decided; adding the file to the inputs resolves it. Registry status: `todo`; requires `repo-file`.
- **`remote-callee-unknown`** — A job that calls a reusable workflow of another repository, when the linter asked the fact workflow.definition for the reusable workflow and got no answer (the token that the linter uses cannot read the file, the file is larger than the limit, or the linter has used up the requests it may send to the GitHub API), or when the call is deeper than the 3 levels of reusable workflows that the linter reads, for which the linter does not ask the fact: the rule does not read the jobs and the steps of the reusable workflow. Registry status: `todo`; requires `fact`.

{{< /details >}}

### Known false-positive forms

A fact listed for a form can remove that finding when the answer rules out its consequence.

{{< details "6 declared known false-positive forms" >}}

- **`no-attacker-value-caller`** — A workflow that calls a reusable workflow of the same repository with secrets: inherit only on events whose runs read no value that an attacker writes, such as schedule: the rule reports secrets: inherit whatever the events of the calling workflow are. Applies to: `secrets-inherit.local`. Registry status: `todo`; requires `same-file`.
- **`other-owner`** — A call with secrets: inherit, from a workflow of a repository of a user account to a reusable workflow of a repository of an organization: on 2026-10-22 the called workflow got no secret of the repository, only github_token, which a called workflow has without secrets: inherit too. Applies to: `secrets-inherit.remote`. Registry status: `todo`; requires `fact`.
- **`named-reads`** — A reusable workflow of the repository whose contents the linter does not have (the repository's own workflow called by owner/repo/path@ref when the linter is given the name of the repository, --repo; without the name, the linter takes such a call as a call of another repository, reported as .remote), whose jobs read the secrets only by name; also a called workflow whose contents the linter has, when a job of the called workflow calls with secrets: inherit, in turn, such a reusable workflow or one by a ./ path whose file is not among the inputs: GitHub passes the runner of each job of the called workflow only the secrets that the job reads by name, so a flaw in a job of the called workflow gets those secrets, as when the calling job passes those secrets one by one. With secrets: inherit, a job of the called workflow that reads the secrets without naming them (toJSON(secrets), secrets[&lt;an expression&gt;], secrets.*) gets every secret in its runner. Applies to: `secrets-inherit.local`. Registry status: `todo`; requires `repo-file`.
- **`pull-request-target-blocked`** — A workflow whose on has pull_request_target and no other event (no workflow_call event either), in a repository whose Actions policies block the runs of the workflow on pull_request_target (repo.pull-request-target-allowed false): an event policy that an administrator sets without pull_request_target among the allowed events, or the default policy that GitHub adds to a public repository without an applicable event policy, from the time when GitHub enforces the default policy on the repository. GitHub's documents say that GitHub evaluates the policies before a run, and that a run that a policy does not allow fails with an error. The documents do not say whether a job of such a run starts before the run fails; the rule assumes that no job of such a run starts. Applies to: `secrets-inherit.local`. Facts that can resolve this form: `repo.pull-request-target-allowed` (the answer `false` removes the finding).
- **`actions-policy`** — A run that the Actions policies of the repository block, in four cases where the rule does not take the policies into account. First, an event policy that blocks an event of the attackers other than pull_request_target (such as issue_comment) in a workflow whose on has that event: the rules ask a fact only for pull_request_target. Second, an actor rule that does not allow the account of the attacker (for example, an actor rule that allows only the repository roles with write access): repo.pull-request-target-allowed is one value for all the runs of a workflow file on pull_request_target, and an actor rule blocks a run by the account that starts the run, so the fact cannot tell what an actor rule blocks. Third, a workflow whose on has pull_request_target and another event: the rule does not ask repo.pull-request-target-allowed for such a workflow, because a run on the other event can reach the job. When the if of the job is false on the other event, so that the job runs only on pull_request_target, and a policy blocks pull_request_target, the finding is a false positive. Fourth, a reusable workflow (on workflow_call) or an action that only workflows on pull_request_target call: the rule asks repo.pull-request-target-allowed only of a workflow whose on has pull_request_target, not of the reusable workflow or the action, so a finding in the reusable workflow or the action is still reported when the policies block the runs of every caller. Applies to: `secrets-inherit.local`. Registry status: `todo`; requires `fact`.
- **`actions-not-allowed`** — A workflow whose run GitHub does not start, or a job that GitHub fails in the step "Set up job", because of the setting of allowed actions of GitHub (the fact repo.allowed-actions, which the quality rule allowed-actions reads): GitHub does not start a run of a workflow that has a uses, or that calls a reusable workflow that has a uses, that the setting does not allow, and fails a job before any step of the job runs when a step of a composite action that the job runs has a uses that the setting does not allow, or when the setting requires a full commit SHA and a step names an action by a tag or a branch. The harm that the finding reports happens only when GitHub runs the workflow or the job, and the rule does not read repo.allowed-actions. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.

{{< /details >}}

## Inspect this rule

With `sisakulint` on `PATH`:

```bash
sisakulint --explain secrets-inherit
sisakulint --root . --rule secrets-inherit --format json
sisakulint --examples=secrets-inherit --html secrets-inherit-examples.html
```

The first command prints the complete rule contract. The second runs only this rule on the current repository. The third renders the release’s embedded examples using each example’s own fact answers. When a repository fact is needed, supply `--repo owner/name` together with appropriate `--facts`, `--fact`, or `--online` options.

## Sources

- [Rule declaration and implementation, v0.4.5](https://github.com/gh-intel/sisakulint/blob/v0.4.5/actions/rules/secretsinherit.go).
- [Released finding fixtures](https://github.com/gh-intel/sisakulint/tree/v0.4.5/actions/rules/examples/true-positive/secrets-inherit).
- [Released counterexample fixtures](https://github.com/gh-intel/sisakulint/tree/v0.4.5/actions/rules/examples/true-negative/secrets-inherit).
- [Registry contract](https://github.com/gh-intel/sisakulint/blob/v0.4.5/actions/lint/schema/registry-v0.json) and [rule selection](https://github.com/gh-intel/sisakulint/blob/v0.4.5/actions/lint/defaultrun.go).
- [CLI and report behavior](https://github.com/gh-intel/sisakulint/blob/v0.4.5/README.md).
