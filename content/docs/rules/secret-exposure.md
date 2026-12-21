---
title: "secret-exposure"
weight: 33
---

# `secret-exposure`

**Security rule**

A ${{ }} reads the secrets without naming a secret, and GitHub then sends the job every secret of the repository, including the secrets that no expression of the job names, and also every secret of the environment of the job when the job references an environment (the key environment of the job).

This page follows the [Rule declaration](https://github.com/gh-intel/sisakulint/blob/v0.4.5/actions/rules/secretexposure.go) and its released registry. [All current rules and reference version]({{< ref "docs/rules/_index.md" >}}).

<!-- sisakulint-rule-lesson:start -->

## Understand the problem

Reading the entire `secrets` context expands the set of credentials available to a job. The task may need one token, while `toJSON(secrets)` makes unrelated organization, repository, or applicable environment secrets available as well. A compromise of one dependency can then expose credentials outside that task's intended scope.

### Follow the example

The deploy action receives both an explicit `NPM_TOKEN` and an `ALL` environment variable containing the whole context. The extra variable has not added useful least-privilege isolation; it has made every other available secret accessible. The action's trusted status is therefore a decision with much wider consequences.

The following YAML is an analysis example adapted from the released fixtures. Its action references, sample files, and supplied facts illustrate the rule; they are not a deployment recipe.

```yaml
on: pull_request_target
jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: some/deploy-action@v1
        env:
          ALL: ${{ toJSON(secrets) }}
          NPM_TOKEN: ${{ secrets.NPM_TOKEN }}
```

### Change the relevant boundary

Name only the secrets required for the operation. The comparison passes two explicit secrets and eliminates the aggregate context. Review the action's documented inputs and the job's credential needs, then remove unused values rather than replacing the aggregate object with a longer unnecessary list.

```yaml
on: pull_request_target
jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: some/deploy-action@v1
        env:
          NPM_TOKEN: ${{ secrets.NPM_TOKEN }}
          GH_TOKEN: ${{ secrets['GH_TOKEN'] }}
```

### Read the result in context

The job still exposes each intentionally supplied secret to code that can read it. Explicit names reduce the set; they do not isolate hostile processes inside one job. A conditional result can depend on whether an externally triggered privileged workflow is permitted to run.

| Input | Selected-rule result | Exit status |
|---|---|---|
| Problem example | `secret-exposure.all-secrets` (1 conditional) | `2` |
| Comparison example | No finding from this selected rule | `0` |

These results were reproduced with the official **v0.4.5** binary, selecting only this rule and using the corresponding fixture facts. No workflow command was executed. A zero result for the comparison is scoped to this rule and these facts; other rules can still report findings. Quality findings do not set security exit bits.

Unanswered facts in the problem example: `repo.pull-request-target-allowed`. The result table keeps the uncertainty instead of assuming those answers.

[Problem source](https://github.com/gh-intel/sisakulint/blob/v0.4.5/actions/rules/examples/true-positive/secret-exposure/all-secrets.yml) · [Problem facts](https://github.com/gh-intel/sisakulint/blob/v0.4.5/actions/rules/examples/true-positive/secret-exposure/all-secrets.facts.json) · [Comparison source](https://github.com/gh-intel/sisakulint/blob/v0.4.5/actions/rules/examples/true-negative/secret-exposure/all-secrets.yml) · [Comparison facts](https://github.com/gh-intel/sisakulint/blob/v0.4.5/actions/rules/examples/true-negative/secret-exposure/all-secrets.facts.json). The sources retain the fixture authors’ situation and expected-behavior notes. The displayed comparisons include focused editorial changes where a test counterexample alone would not provide a useful remedy.

To inspect the problem fixture, save its source and fact file in one directory and run:

```bash
sisakulint --root . --rule secret-exposure \
  --facts all-secrets.facts.json \
  all-secrets.yml
```

**Related checks:** [secrets-inherit]({{< ref "docs/rules/secrets-inherit.md" >}}) · [permissions]({{< ref "docs/rules/permissions.md" >}}) · [secret-in-log]({{< ref "docs/rules/secret-in-log.md" >}}).

<!-- sisakulint-rule-lesson:end -->

## Scope and selection

| Property | Behavior |
|---|---|
| Rule ID | `secret-exposure` |
| Inputs | workflow files |
| Default selection | `always` |
| Maximum severity | `high`; individual finding kinds are listed below |

Runs in the default selection unless `--skip-rule` excludes it.

Severity belongs to the finding kind. Certainty is separate: a finding can be `confirmed` or depend on an unanswered fact (`conditional`); a place that the rule cannot decide is reported as `inconclusive`. See [reading results]({{< ref "docs/rules/_index.md" >}}#reading-results).

**Expected state:** The job names each secret it needs, secrets.NAME.

## Findings and remedies

The detection text below is the release registry’s template. Braced names stand for report arguments; it is not an example of scan output.

### `secret-exposure.all-secrets`

**Severity:** `high`.

```text
{reference} reads the secrets without naming one
```

**Consequence:** GitHub sends the job every secret of the repository, including the secrets that no expression of the job names, and also every secret of the environment of the job when the job references an environment. The memory of the runner holds every secret that GitHub sends the job, and code that runs in a step of the job can read every secret in the memory of the runner. The harm comes from two kinds of code: an action that turns malicious, and code that an attacker writes and that a flaw of the job runs. The harm is each secret that one of the two kinds of code can read now and could not read if each job of each workflow that can read the secret named only the secrets that the job needs. In the workflows that name only the needed secrets, GitHub sends each job only the secrets that the job names, and code that runs in a job can still read every secret that the job names. An action counts in every job, of any workflow, that runs the action; the code of an attacker counts only in the jobs whose flaw runs the code of the attacker.

**Remedy:** Name each secret the job needs, secrets.NAME, and pick one by an if for each value of the matrix rather than by a secrets[...] whose name is computed.

**Facts used by this finding kind:** `repo.pull-request-target-allowed`.

[Finding fixture](https://github.com/gh-intel/sisakulint/blob/v0.4.5/actions/rules/examples/true-positive/secret-exposure/all-secrets.yml) · [Counterexample fixture](https://github.com/gh-intel/sisakulint/blob/v0.4.5/actions/rules/examples/true-negative/secret-exposure/all-secrets.yml).

## Automatic fixes

This rule declares **no automatic fix**. Follow the remedy for the finding and review the workflow’s behavior after changing it.

## Coverage and uncertainty

These declarations are part of the rule, not exceptions to ignore. An undetected form produces no finding of the stated kind. An inconclusive result identifies a place the analysis could not decide. A false-positive form describes a known case where the reported consequence does not occur.

### Undetected forms

The registry explains why each form does not produce the finding kinds listed. `no-added-gain` concerns this rule’s threat; it is not a general safe-workflow verdict. Forms marked `todo` or `limitation` can still have the reported consequence.

{{< details "2 declared undetected forms" >}}

- **`remote-caller`** — A workflow that only a caller runs, whose callers in the repository all pass their secrets by name, directly or through workflows that only callers run and that call the workflow with secrets: inherit, and that a caller in another repository calls with secrets: inherit, directly or through such a workflow: that caller's every secret reaches the job, and the rule sees only the callers in the repository. Applies to all finding kinds of this rule. Registry status: `limitation`; decided by `remote-caller`.
- **`remote-callee`** — A job or a step inside a reusable workflow of another repository (uses: owner/repo/.github/workflows/&lt;file&gt;@&lt;ref&gt;) whose content the fact workflow.definition does not give. For every rule: a run that does not ask the fact (a run without --online and without the answer in --facts). For a quality rule, also: a run where the linter asked the fact and got no answer (an answer of unknown: the GitHub API did not give the file), and a call deeper than the 3 levels of reusable workflows that the linter reads, for which the linter does not ask the fact. The rule reads a reusable workflow of another repository only from the answer of workflow.definition. For a rule that is not a quality rule (a rule with a threat), the last two forms are the inconclusive kind remote-callee-unknown, not this form. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.

{{< /details >}}

### Inconclusive results

These places are surfaced as inconclusive. Review the place; when the declared uncertainty concerns an external fact, supplying it may resolve the result. `--accept` records a reviewed inconclusive result.

{{< details "1 declared inconclusive results" >}}

- **`remote-callee-unknown`** — A job that calls a reusable workflow of another repository, when the linter asked the fact workflow.definition for the reusable workflow and got no answer (the token that the linter uses cannot read the file, the file is larger than the limit, or the linter has used up the requests it may send to the GitHub API), or when the call is deeper than the 3 levels of reusable workflows that the linter reads, for which the linter does not ask the fact: the rule does not read the jobs and the steps of the reusable workflow. Registry status: `todo`; requires `fact`.

{{< /details >}}

### Known false-positive forms

A fact listed for a form can remove that finding when the answer rules out its consequence.

{{< details "5 declared known false-positive forms" >}}

- **`no-other-secret`** — A job in which each piece of code that runs in the job could still read each secret that GitHub sends the job, if each job of each workflow that can read the secret named only the secrets that the job needs. A piece of code is an action, which can read the secrets of every job, of any workflow, that runs the action, or code that an attacker writes, which can read the secrets of each job whose flaw runs the code of the attacker. In a job that names only the needed secrets, any piece of code that runs in the job can read every secret that the job names. The secrets are the secrets of the repository, of the organization of the repository and of the environment of the job. The observations of this rule did not check whether GitHub sends a job the secrets of the organization, so the form counts the secrets of the organization as if GitHub sends the job the secrets of the organization: counting more secrets keeps more jobs out of the form, and keeps out every job where a secret of the organization could cause the harm. Example: the jobs of a matrix that run the same steps and each pick one secret by the value of the matrix, in a repository whose only secrets are the secrets that the jobs pick. If each job of the matrix named only the secret that the job picks, the action in each job could still read the secret that the job picks, so the action could still read each of the secrets, in the job that picks the secret. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.
- **`named-callers`** — A workflow that only a caller runs, whose callers are in other repositories and each passes its secrets by name: the job gets only those, which the rule does not see. Applies to all finding kinds of this rule. Registry status: `limitation`; decided by `remote-caller`.
- **`pull-request-target-blocked`** — A workflow whose on has pull_request_target and no other event (no workflow_call event either), in a repository whose Actions policies block the runs of the workflow on pull_request_target (repo.pull-request-target-allowed false): an event policy that an administrator sets without pull_request_target among the allowed events, or the default policy that GitHub adds to a public repository without an applicable event policy, from the time when GitHub enforces the default policy on the repository. GitHub's documents say that GitHub evaluates the policies before a run, and that a run that a policy does not allow fails with an error. The documents do not say whether a job of such a run starts before the run fails; the rule assumes that no job of such a run starts. Applies to all finding kinds of this rule. Facts that can resolve this form: `repo.pull-request-target-allowed` (the answer `false` removes the finding).
- **`actions-policy`** — A run that the Actions policies of the repository block, in four cases where the rule does not take the policies into account. First, an event policy that blocks an event of the attackers other than pull_request_target (such as issue_comment) in a workflow whose on has that event: the rules ask a fact only for pull_request_target. Second, an actor rule that does not allow the account of the attacker (for example, an actor rule that allows only the repository roles with write access): repo.pull-request-target-allowed is one value for all the runs of a workflow file on pull_request_target, and an actor rule blocks a run by the account that starts the run, so the fact cannot tell what an actor rule blocks. Third, a workflow whose on has pull_request_target and another event: the rule does not ask repo.pull-request-target-allowed for such a workflow, because a run on the other event can reach the job. When the if of the job is false on the other event, so that the job runs only on pull_request_target, and a policy blocks pull_request_target, the finding is a false positive. Fourth, a reusable workflow (on workflow_call) or an action that only workflows on pull_request_target call: the rule asks repo.pull-request-target-allowed only of a workflow whose on has pull_request_target, not of the reusable workflow or the action, so a finding in the reusable workflow or the action is still reported when the policies block the runs of every caller. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.
- **`actions-not-allowed`** — A workflow whose run GitHub does not start, or a job that GitHub fails in the step "Set up job", because of the setting of allowed actions of GitHub (the fact repo.allowed-actions, which the quality rule allowed-actions reads): GitHub does not start a run of a workflow that has a uses, or that calls a reusable workflow that has a uses, that the setting does not allow, and fails a job before any step of the job runs when a step of a composite action that the job runs has a uses that the setting does not allow, or when the setting requires a full commit SHA and a step names an action by a tag or a branch. The harm that the finding reports happens only when GitHub runs the workflow or the job, and the rule does not read repo.allowed-actions. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.

{{< /details >}}

## Inspect this rule

With `sisakulint` on `PATH`:

```bash
sisakulint --explain secret-exposure
sisakulint --root . --rule secret-exposure --format json
sisakulint --examples=secret-exposure --html secret-exposure-examples.html
```

The first command prints the complete rule contract. The second runs only this rule on the current repository. The third renders the release’s embedded examples using each example’s own fact answers. When a repository fact is needed, supply `--repo owner/name` together with appropriate `--facts`, `--fact`, or `--online` options.

## Sources

- [Rule declaration and implementation, v0.4.5](https://github.com/gh-intel/sisakulint/blob/v0.4.5/actions/rules/secretexposure.go).
- [Released finding fixtures](https://github.com/gh-intel/sisakulint/tree/v0.4.5/actions/rules/examples/true-positive/secret-exposure).
- [Released counterexample fixtures](https://github.com/gh-intel/sisakulint/tree/v0.4.5/actions/rules/examples/true-negative/secret-exposure).
- [Registry contract](https://github.com/gh-intel/sisakulint/blob/v0.4.5/actions/lint/schema/registry-v0.json) and [rule selection](https://github.com/gh-intel/sisakulint/blob/v0.4.5/actions/lint/defaultrun.go).
- [CLI and report behavior](https://github.com/gh-intel/sisakulint/blob/v0.4.5/README.md).
