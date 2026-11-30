---
title: "dangerous-triggers"
weight: 24
---

# `dangerous-triggers`

**Security rule**

A job that an attacker's event runs, which no one approves, holds a GITHUB_TOKEN that may write or the repository's secrets: a flaw that runs the attacker's code there gives them all of it.

This page follows the [Rule declaration](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/rules/dangeroustriggers.go) and its released registry. [All current rules and reference version]({{< ref "docs/rules/_index.md" >}}).

<!-- sisakulint-rule-lesson:start -->

## Understand the problem

An event becomes security-sensitive when an attacker can start a job that has credentials worth stealing or using. This rule describes that privilege boundary. A separate flaw, such as code injection or executing pull request code, supplies the path from the attacker's event to use of those credentials.

### Follow the example

Opening an issue starts a job with `contents: write`. The issue title is also interpolated into a shell script, giving the example a concrete route to command execution. The trigger finding describes the writable-token exposure; the injection is a distinct defect with its own rule and remedy.

The following YAML is an analysis example adapted from the released fixtures. Its action references, sample files, and supplied facts illustrate the rule; they are not a deployment recipe.

```yaml
on: issues
jobs:
  a:
    runs-on: ubuntu-latest
    permissions:
      contents: write
    steps:
      - run: echo "${{ github.event.issue.title }}"
```

### Change the relevant boundary

Remove credentials that the task does not need and address the execution flaw. The comparison uses `permissions: {}` and passes the title as quoted data through `env`. Merely removing token write scope would reduce one consequence but leave command injection on the runner. If the job truly needs credentials, isolate the privileged operation and establish a deliberate approval or authorization boundary.

```yaml
on: issues
jobs:
  a:
    runs-on: ubuntu-latest
    permissions: {}
    steps:
      - run: printf '%s\n' "$TITLE"
        env:
          TITLE: ${{ github.event.issue.title }}
```

### Read the result in context

The event name alone is not a universal severity classification. Reachability, approvals, token scopes, secrets, and repository facts affect the result. A workflow with a familiar trigger can still have a dangerous job, while a privileged event that only reads trusted base-branch code is not automatically an untrusted checkout.

| Input | Selected-rule result | Exit status |
|---|---|---|
| Problem example | `dangerous-triggers.token-write` (1 confirmed) | `1` |
| Comparison example | No finding from this selected rule | `0` |

These results were reproduced with the official **v0.4.2** binary, selecting only this rule and using the corresponding fixture facts. No workflow command was executed. A zero result for the comparison is scoped to this rule and these facts; other rules can still report findings. Quality findings do not set security exit bits.

[Problem source](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/rules/examples/true-positive/dangerous-triggers/token-write.yml) · [Problem facts](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/rules/examples/true-positive/dangerous-triggers/token-write.facts.json) · [Comparison source](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/rules/examples/true-negative/dangerous-triggers/token-write.yml) · [Comparison facts](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/rules/examples/true-negative/dangerous-triggers/token-write.facts.json). The sources retain the fixture authors’ situation and expected-behavior notes. The displayed comparisons include focused editorial changes where a test counterexample alone would not provide a useful remedy.

To inspect the problem fixture, save its source and fact file in one directory and run:

```bash
sisakulint --root . --rule dangerous-triggers \
  --facts token-write.facts.json \
  token-write.yml
```

**Related checks:** [code-injection]({{< ref "docs/rules/code-injection.md" >}}) · [untrusted-checkout]({{< ref "docs/rules/untrusted-checkout.md" >}}) · [permissions]({{< ref "docs/rules/permissions.md" >}}) · [cache-poisoning]({{< ref "docs/rules/cache-poisoning.md" >}}).

<!-- sisakulint-rule-lesson:end -->

## Scope and selection

| Property | Behavior |
|---|---|
| Rule ID | `dangerous-triggers` |
| Inputs | workflow files |
| Default selection | `always` |
| Maximum severity | `high`; individual finding kinds are listed below |

Runs in the default selection unless `--skip-rule` excludes it.

Severity belongs to the finding kind. Certainty is separate: a finding can be `confirmed` or depend on an unanswered fact (`conditional`); a place that the rule cannot decide is reported as `inconclusive`. See [reading results]({{< ref "docs/rules/_index.md" >}}#reading-results).

**Expected state:** A job of an attacker's event with permissions of only the scopes it needs and no secrets, or one a person approves.

## Findings and remedies

The detection text below is the release registry’s template. Braced names stand for report arguments; it is not an example of scan output.

### `dangerous-triggers.token-write`

**Severity:** `high`.

```text
the job runs on {privileged_on}, which an attacker triggers, with no approval and a GITHUB_TOKEN that may write
```

**Consequence:** A flaw that runs the attacker's code in the job, such as an injection or a checkout of their code, gives them a token that pushes, releases and writes what the job may.

**Remedy:** Write permissions on the job with only the scopes it needs, or have a person approve it with an environment that has required reviewers.

**Facts used by this finding kind:** `repo.default-token-write`, `repo.environment-protected`, `repo.pull-request-target-allowed`, `repo.fork-pr-app-checks`.

[Finding fixture](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/rules/examples/true-positive/dangerous-triggers/token-write.yml) · [Counterexample fixture](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/rules/examples/true-negative/dangerous-triggers/token-write.yml).

### `dangerous-triggers.secrets`

**Severity:** `high`.

```text
the job runs on {privileged_on}, which an attacker triggers, with no approval, and reads the secrets {secrets}
```

**Consequence:** A flaw that runs the attacker's code in the job, such as an injection or a checkout of their code, gives them the secrets and what they open past the repository.

**Remedy:** Move the secrets to a job that the attacker's events do not run, or have a person approve it with an environment that has required reviewers.

**Facts used by this finding kind:** `repo.environment-protected`, `repo.pull-request-target-allowed`, `repo.fork-pr-app-checks`.

[Finding fixture](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/rules/examples/true-positive/dangerous-triggers/secrets.yml) · [Counterexample fixture](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/rules/examples/true-negative/dangerous-triggers/secrets.yml).

## Automatic fixes

This rule declares **no automatic fix**. Follow the remedy for the finding and review the workflow’s behavior after changing it.

## Coverage and uncertainty

These declarations are part of the rule, not exceptions to ignore. An undetected form produces no finding of the stated kind. An inconclusive result identifies a place the analysis could not decide. A false-positive form describes a known case where the reported consequence does not occur.

### Undetected forms

The registry explains why each form does not produce the finding kinds listed. `no-added-gain` concerns this rule’s threat; it is not a general safe-workflow verdict. Forms marked `todo` or `limitation` can still have the reported consequence.

{{< details "15 declared undetected forms" >}}

- **`fork-review`** — A job on pull_request_review or pull_request_review_comment that runs only for a pull request from a fork, such as a job whose if: condition is github.event.pull_request.head.repo.full_name != github.repository: the run of a review that the attacker writes on the pull request of another person from a fork has the secrets of the repository or a token that writes only where a private repository gives secrets or a token that writes to the runs of pull requests from forks (repo.fork-pr-secrets, repo.fork-pr-write-tokens). The rule does not read the facts repo.fork-pr-secrets and repo.fork-pr-write-tokens for the runs of a review, and does not count the run of a review of a pull request from a fork as a run of the attacker. When the attacker opened the pull request from a fork, a review of that pull request gives the attacker nothing more than the pull request itself gives: the run takes the workflow of the merge commit of the pull request (GitHub's documentation gives refs/pull/&lt;n&gt;/merge as the ref of the run of a review), and the attacker can change that workflow in the pull request. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.
- **`label-approved-checkout`** — A job that runs only when a label is added to a pull request (pull_request_target with the activity type labeled), and whose checkout takes code that the person who adds the label did not see: a ref that moves after the label is added (refs/pull/&lt;number&gt;/head, which follows the branch of the pull request), or the head commit at the time of the label (github.event.pull_request.head.sha), which can be a commit that the author of the pull request pushed after a review and before the label. The rule reads the label as the approval of the job. untrusted-checkout-toctou reports the checkout of a ref that moves (the kind untrusted-checkout-toctou.mutable-ref), and declares the checkout of the head commit at the time of the label as the undetected form sha-ref of untrusted-checkout-toctou. Applies to all finding kinds of this rule. Registry status: `other-rule`.
- **`outside-bot-label`** — A label that a bot outside the repository adds, such as a bot that adds a label for a command in a comment: the settings of the bot are outside the repository, and the rule does not read whether the bot adds the label for a comment of any user. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`; reported when adding `triage-account`, `writer-pull-requests-token`, `app-installation-token`.
- **`labeler-pull-request`** — Actions/labeler in a workflow on pull_request with a token other than the GITHUB_TOKEN: a run on the event pull_request for a pull request from a fork gets the secret of the token only when a private repository sends secrets to the runs of pull requests from forks (repo.fork-pr-secrets), and the rule does not read the workflows on pull_request that add labels. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`; reported when adding `triage-account`, `writer-pull-requests-token`, `app-installation-token`.
- **`labeler-not-input`** — An execution of the linter on a list of files, not on the whole repository: the rule does not read the workflows that are not in the list, and so does not read a step of actions/labeler in a workflow that is not in the list. Applies to all finding kinds of this rule. Registry status: `todo`; requires `repo-file`; reported when adding `triage-account`, `writer-pull-requests-token`, `app-installation-token`.
- **`script-label`** — A label that a workflow of the same repository adds from what an attacker wrote, with a token other than the GITHUB_TOKEN, by a script (gh pr edit --add-label, the labels endpoint of the REST API through gh api, addLabels of actions/github-script) or by an action other than actions/labeler: the label is on the pull request or the issue of the attacker, and the rule does not read the scripts and the actions that add labels. Applies to all finding kinds of this rule. Registry status: `todo`; requires `repo-file`; reported when adding `triage-account`, `writer-pull-requests-token`, `app-installation-token`.
- **`labeler-other-event`** — Actions/labeler in a workflow on an event that is not an event of a pull request (workflow_run, schedule), with the number of a pull request in pr-number: the step that finds the number of the pull request and gives the number to pr-number decides which pull request actions/labeler labels, and the rule does not read the step that finds the number. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`; reported when adding `triage-account`, `writer-pull-requests-token`, `app-installation-token`.
- **`remote-caller`** — A reusable workflow called from another repository: the caller's events, token and secrets are not seen. Applies to all finding kinds of this rule. Registry status: `limitation`; decided by `remote-caller`.
- **`id-token`** — A job with id-token write and no other: code run there takes an OIDC token for the clouds that trust the repository. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`watch`** — A job on watch: anyone can star the repository, and the run has its secrets, but the event carries no value of the attacker's, so it is not counted among the attacker's events. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`gollum`** — A job on gollum, which an attacker triggers only where anyone may edit the wiki (repo.wiki-open). Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.
- **`new-activity-type`** — An activity type GitHub added after the schemas the tables are made from, written in types: a value of types the tables do not have is dropped, as GitHub drops one it has no such activity type for. Applies to all finding kinds of this rule. Registry status: `todo`; requires `pin-update`.
- **`insider-association`** — An if that lets in MEMBER or COLLABORATOR by the author_association of the issue, the pull request or the discussion the run is of, which the following pass: a member or a collaborator whose repository role is Read only, who gets, in the run, a token that writes and the secrets, more than what the Read role gives; the account of such a member or collaborator, taken over; and an outsider who becomes a MEMBER with the Read role, in an organization that lets anyone become a member (a bot that invites whoever asks). A member or a collaborator whose role is Triage or above holds a credential that can add a label or write to the repository, which the credential premise assumes no attacker holds. Who is a member, and with what role, is not in the workflow. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`; reported when adding `read-member`, `triage-account`, `writer-issues-token`, `required-reviewer`.
- **`remote-callee`** — A job or a step inside a reusable workflow of another repository (uses: owner/repo/.github/workflows/&lt;file&gt;@&lt;ref&gt;) whose content the fact workflow.definition does not give. For every rule: a run that does not ask the fact (a run without --online and without the answer in --facts). For a quality rule, also: a run where the linter asked the fact and got no answer (an answer of unknown: the GitHub API did not give the file), and a call deeper than the 3 levels of reusable workflows that the linter reads, for which the linter does not ask the fact. The rule reads a reusable workflow of another repository only from the answer of workflow.definition. For a rule that is not a quality rule (a rule with a threat), the last two forms are the inconclusive kind remote-callee-unknown, not this form. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.
- **`combined-credentials`** — A job that runs only when a label is added to a pull request (pull_request_target with the activity type labeled), whose if needs both a label and the author_association MEMBER or COLLABORATOR of the author of the pull request, in a run of the linter that adds read-member and writer-pull-requests-token or app-installation-token, and does not add triage-account: one attacker who holds both credentials opens the pull request from the account with the read role and adds the label with the token, and the job runs for the pull request of the attacker in the same way that the job runs for a pull request after a person who can add labels adds the label to approve the pull request. The linter runs the rules once for each added attacker alone and reads each added attacker as a separate attacker, so no run lets one attacker past both the if of author_association and the approval by the label. A run that adds triage-account reports the job, as an account with the triage role both has the author_association MEMBER or COLLABORATOR and adds a label. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`; reported when adding `triage-account`.

{{< /details >}}

### Inconclusive results

These places are surfaced as inconclusive. Review the place; when the declared uncertainty concerns an external fact, supplying it may resolve the result. `--accept` records a reviewed inconclusive result.

{{< details "5 declared inconclusive results" >}}

- **`label-paths`** — A job on pull_request_target with the activity type labeled, where the run of the job starts when a workflow of the repository of the job adds a label to the pull request of an attacker by running actions/labeler with a token other than the GITHUB_TOKEN (a label that a step adds with a token other than the GITHUB_TOKEN starts a run with the activity type labeled), where actions/labeler adds the label only when every file that the pull request changes matches globs of the configuration of actions/labeler: the rule does not read whether the job runs code from the files under the globs. Registry status: `todo`; requires `same-file`.
- **`label-base-branch`** — A job on pull_request_target with the activity type labeled, where the run of the job starts when a workflow of the repository of the job adds a label to the pull request of an attacker by running actions/labeler with a token other than the GITHUB_TOKEN (a label that a step adds with a token other than the GITHUB_TOKEN starts a run with the activity type labeled), where actions/labeler adds the label only when the name of the base branch of the pull request matches the configuration of actions/labeler: the attacker chooses the base branch among the branches of the repository, and the linter does not know the branches of the repository. Registry status: `todo`; requires `fact`.
- **`label-set`** — A job on pull_request_target with the activity type labeled, where the run of the job starts when a workflow of the repository of the job adds a label to the pull request of an attacker by running actions/labeler with a token other than the GITHUB_TOKEN (a label that a step adds with a token other than the GITHUB_TOKEN starts a run with the activity type labeled), where the if of the job requires both the label that starts the run and another label, and one run of actions/labeler adds both labels: GitHub's documents do not say, and the authors of the rule did not observe, whether the labels of the pull request in the payload of the labeled run include the other label. Registry status: `todo`; requires `fact`.
- **`labeler-unknown`** — A job on pull_request_target with the activity type labeled, where the run of the job starts when a workflow of the repository of the job adds a label to the pull request of an attacker by running actions/labeler with a token other than the GITHUB_TOKEN (a label that a step adds with a token other than the GITHUB_TOKEN starts a run with the activity type labeled), where the linter does not know at least one of the following: the release of actions/labeler; the path or the syntax of the configuration of actions/labeler; the pull request that actions/labeler labels; the source of the token of actions/labeler; whether a step of actions/checkout before the step of actions/labeler checks out the code of the pull request of the attacker; whether the step of actions/checkout runs; whether the step of actions/checkout fails and stops the job; when the if of the step of actions/labeler is true only when a step that runs before the step of actions/labeler, in the job that runs actions/labeler, has failed or the run of the workflow that runs actions/labeler is cancelled (for example, if: failure()), whether the attacker can make a step that runs before the step of actions/labeler fail, or can make the run of the workflow that runs actions/labeler cancelled; when the if of the job that runs actions/labeler, or the if of a job that the job that runs actions/labeler depends on through the needs key (directly or through other jobs), is true only when a job that the job with the if depends on through the needs key has not succeeded or the run of the workflow that runs actions/labeler is cancelled (for example, if: failure()), whether the attacker can make a job that the job with the if depends on through the needs key fail, be skipped, or be cancelled, or can make the run of the workflow that runs actions/labeler cancelled; or, when the step of actions/labeler has an if that runs the step of actions/labeler only in a cancelled run, such as cancelled(), whether the attacker can make the run of the workflow that runs actions/labeler cancelled. Registry status: `todo`; requires `same-file`.
- **`remote-callee-unknown`** — A job that calls a reusable workflow of another repository, when the linter asked the fact workflow.definition for the reusable workflow and got no answer (the token that the linter uses cannot read the file, the file is larger than the limit, or the linter has used up the requests it may send to the GitHub API), or when the call is deeper than the 3 levels of reusable workflows that the linter reads, for which the linter does not ask the fact: the rule does not read the jobs and the steps of the reusable workflow. Registry status: `todo`; requires `fact`.

{{< /details >}}

### Known false-positive forms

A fact listed for a form can remove that finding when the answer rules out its consequence.

{{< details "19 declared known false-positive forms" >}}

- **`fork-flag-review`** — A job on pull_request_review or pull_request_review_comment whose if: condition lets the job run only when the head repository of the pull request is a fork, such as a job whose if: condition is github.event.pull_request.head.repo.fork: on a pull request from a branch of the repository, the head repository is the repository itself, so in a repository that is not a fork the job runs only for a review of a pull request from a fork. The run of a review of a pull request from a fork has the secrets of the repository or a token that writes only where a private repository gives secrets or a token that writes to the runs of pull requests from forks (the undetected form fork-review). The rule does not read whether the repository that runs the workflow (not the head repository of the pull request) is a fork, and reports the job as if the job ran for a review of a pull request from a branch of the repository. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.
- **`approval-if`** — An if that lets in only the comments of the owner and the members (author_association OWNER, MEMBER), in a job that reads nothing of the issue or pull request the comment is on, where every member has a role that can write: such a comment on an attacker's issue runs the job, but the job reads nothing that the attacker wrote; the rule does not tell such a job apart from a job that reads what the attacker wrote. A member whose role is read only is the undetected form insider-association. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`no-sink`** — A job in which an attacker can run no code: the rule does not read the sinks, and holds this as the precondition of AT:P. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`environment-protected`** — A job whose environment has required reviewers, who approve it before it runs; for the kind dangerous-triggers.secrets of a job that calls a reusable workflow, a job whose called workflow has such an environment on every job that reads the secrets: GitHub passes the secrets only to the runners of the jobs that read the secrets, and the job that calls has no environment of its own (GitHub does not accept environment on a job that calls a reusable workflow). Applies to all finding kinds of this rule. Facts that can resolve this form: `repo.environment-protected`.
- **`inherit-unread`** — A job that calls with secrets: inherit a reusable workflow of the repository whose contents the linter does not have, and whose jobs read no secret, by name or without a name: a workflow file that is not among the inputs, or the repository's own workflow called by owner/repo/path@ref when the linter is given the name of the repository (--repo); also a called workflow whose contents the linter has, when a job of the called workflow calls with secrets: inherit, in turn, such a reusable workflow. GitHub passes the runner of a job of the called workflow only the secrets that the job reads, and the rule assumes that the jobs of a called workflow whose contents the linter does not have read every secret. Applies to: `dangerous-triggers.secrets`. Registry status: `todo`; requires `repo-file`.
- **`remote-inherit-unread`** — A job that calls with secrets: inherit a reusable workflow of another repository that the fact workflow.definition does not answer, and whose jobs read no secret, by name or without a name, directly or through a called workflow whose contents the linter has; or a job of a repository of a user account that calls with secrets: inherit a reusable workflow of a repository of an organization, whose jobs get no secret of the calling repository (observed on 2026-10-22: the called workflow got only github_token). The rule assumes that the jobs of a called workflow whose contents the linter does not have read every secret, and does not compare the owner of the calling repository with the owner of the called repository. Applies to: `dangerous-triggers.secrets`. Registry status: `todo`; requires `fact`.
- **`named-unread`** — A job that passes secrets one by one under secrets: to a reusable workflow whose contents the linter does not have (a workflow file that is not among the inputs, the repository's own workflow called by owner/repo/path@ref, or a reusable workflow of another repository that the fact workflow.definition does not answer), when no job of the called workflow reads any of the passed secrets: GitHub passes the runner of a job of the called workflow only the passed secrets that the job reads, so no passed secret reaches a runner, and the rule assumes that the jobs of the called workflow read every passed secret. When the jobs read some of the passed secrets, the finding holds, and the argument secrets names more secrets than GitHub passes. Applies to: `dangerous-triggers.secrets`. Registry status: `todo`; requires `repo-file`, `fact`.
- **`default-token-read`** — A job that writes no permissions, in a repository whose default token is read. Applies to: `dangerous-triggers.token-write`. Facts that can resolve this form: `repo.default-token-write`.
- **`label-name-if`** — A job whose if compares github.event.label.name with == to a string that is not empty, in a workflow on pull_request_target whose types have labeled and an activity type whose payload has no label, such as types: [labeled, opened] (the payload of opened, synchronize and reopened has no label): on that activity type, github.event.label.name is an empty string, and the if is false, so the job runs only after a label is added; the rule does not read github.event.label.name as an empty string on that activity type, and reports the job as a job that runs on that activity type without an approval. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`unmatchable-pattern`** — A label of the configuration of actions/labeler whose globs or regular expressions match no path or no branch name, such as the glob pages/** together with the negated glob !pages/**: the rule reads each glob and each regular expression as one that a pull request can match. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`labeled-actor-if`** — An if that compares the actor or the sender of the labeled run with a name or a type, such as github.event.sender.login == 'release-bot' or github.event.sender.type != 'Bot': the actor of a labeled run whose label actions/labeler adds is the account or the app of the token of actions/labeler, the linter does not know the name or the type of the actor, and the rule reads the if as one that the labeled run passes. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.
- **`labeler-skipped-need`** — A job whose if calls no status function, that runs actions/labeler or waits for the label that actions/labeler adds (on the activity type labeled, in the job itself or in a job of a reusable workflow that the job calls), and that depends through the needs key on a job whose if calls a status function (for example, if: always()), where the job whose if calls a status function depends through the needs key, directly or through other jobs, on a job that GitHub skips, or that fails, in the run on the pull request of the attacker. GitHub applies a failure or a skip to every job after the skipped or failed job in the chain of the needs key, also after the job whose if calls a status function, so GitHub skips the job that runs actions/labeler or waits for the label, and the step of actions/labeler in a skipped job adds no label. The rule reads the ifs of the chain of the needs key only up to the job whose if calls a status function, and reads the job that runs actions/labeler or waits for the label as a job that runs. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`labeler-other-user`** — A step of actions/labeler whose if is true only when a step before the step of actions/labeler has failed (for example, if: failure()), after a step that has no timeout-minutes and that runs the code of the pull request of the attacker as a user that is neither root nor the user of the shell of the step (for example, sudo -u nobody, or su nobody -c), where a failure of the code does not end the step (for example, the left of || true, or the condition of an if statement of the shell script). The code of the attacker runs as a user that is not the user of the shell of the step, so the code of the attacker cannot stop the shell of the step by a signal, and the step does not fail. The rule reads the step that runs the code of the attacker as a step that the attacker can make fail, so the rule reads the step of actions/labeler as a step that runs after a failure. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`label-combination`** — A label that actions/labeler adds only together with another label whose presence makes the if of the job false, such as a label blocked that the if excludes with !contains(github.event.pull_request.labels.*.name, 'blocked') and that actions/labeler adds on the same condition as the label that the job waits for; or a label that actions/labeler does not add, because the labels that actions/labeler would add together with the label are more than changed-files-labels-limit allows: the rule evaluates the if with the one label that the job waits for. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`pull-request-target-blocked`** — A workflow whose on has pull_request_target and no other event (no workflow_call event either), in a repository whose Actions policies block the runs of the workflow on pull_request_target (repo.pull-request-target-allowed false): an event policy that an administrator sets without pull_request_target among the allowed events, or the default policy that GitHub adds to a public repository without an applicable event policy, from the time when GitHub enforces the default policy on the repository. GitHub's documents say that GitHub evaluates the policies before a run, and that a run that a policy does not allow fails with an error. The documents do not say whether a job of such a run starts before the run fails; the rule assumes that no job of such a run starts. Applies to all finding kinds of this rule. Facts that can resolve this form: `repo.pull-request-target-allowed`.
- **`actions-policy`** — A run that the Actions policies of the repository block, in four cases where the rule does not take the policies into account. First, an event policy that blocks an event of the attackers other than pull_request_target (such as issue_comment) in a workflow whose on has that event: the rules ask a fact only for pull_request_target. Second, an actor rule that does not allow the account of the attacker (for example, an actor rule that allows only the repository roles with write access): repo.pull-request-target-allowed is one value for all the runs of a workflow file on pull_request_target, and an actor rule blocks a run by the account that starts the run, so the fact cannot tell what an actor rule blocks. Third, a workflow whose on has pull_request_target and another event: the rule does not ask repo.pull-request-target-allowed for such a workflow, because a run on the other event can reach the job. When the if of the job is false on the other event, so that the job runs only on pull_request_target, and a policy blocks pull_request_target, the finding is a false positive. Fourth, a reusable workflow (on workflow_call) or an action that only workflows on pull_request_target call: the rule asks repo.pull-request-target-allowed only of a workflow whose on has pull_request_target, not of the reusable workflow or the action, so a finding in the reusable workflow or the action is still reported when the policies block the runs of every caller. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.
- **`app-checks-unasked`** — A run of status, check_suite or check_run in a repository where no app outside GitHub Actions makes a commit status or a check run for a commit that the attacker of the finding writes: the facts that the finding kind asks are false (repo.fork-pr-app-checks for a commit of a pull request from a fork, repo.merge-commit-app-checks for a commit that the merge of a pull request puts in a branch of the repository). In two cases, the rule does not ask these facts, and reports the finding whatever the values of the facts are. First, a workflow whose on has an event other than status, check_suite and check_run: the rule decides whether to ask the facts from the events of on alone, and does not read the if of the job, so the rule does not ask the facts even when the if of the job lets the job run only on status, check_suite or check_run. Second, a reusable workflow (on workflow_call) or an action (an action has no on) that only workflows on status, check_suite or check_run call: the rule asks the facts only of a workflow whose on has only events among these three, not of the reusable workflow or the action, so the rule reports a finding in the reusable workflow or the action whatever the values of the facts are. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`, `repo-file`.
- **`actions-not-allowed`** — A workflow whose run GitHub does not start, or a job that GitHub fails in the step "Set up job", because of the setting of allowed actions of GitHub (the fact repo.allowed-actions, which the quality rule allowed-actions reads): GitHub does not start a run of a workflow that has a uses, or that calls a reusable workflow that has a uses, that the setting does not allow, and fails a job before any step of the job runs when a step of a composite action that the job runs has a uses that the setting does not allow, or when the setting requires a full commit SHA and a step names an action by a tag or a branch. The harm that the finding reports happens only when GitHub runs the workflow or the job, and the rule does not read repo.allowed-actions. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.
- **`absent-approval-label`** — A job that runs only when a label is added (pull_request_target with the activity type labeled), whose if compares the label with a name that no label of the repository has, in a run of the linter that adds the attacker triage-account: the rule reads every label that the if compares with as a label of the repository, and reads the attacker as able to add the label; when the repository has no such label, the attacker cannot add the label, because the triage role cannot create a label, and the job does not run on the pull request of the attacker. The linter does not read the labels of the repository. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`; reported when adding `triage-account`.

{{< /details >}}

## Inspect this rule

With `sisakulint` on `PATH`:

```bash
sisakulint --explain dangerous-triggers
sisakulint --root . --rule dangerous-triggers --format json
sisakulint --examples=dangerous-triggers --html dangerous-triggers-examples.html
```

The first command prints the complete rule contract. The second runs only this rule on the current repository. The third renders the release’s embedded examples using each example’s own fact answers. When a repository fact is needed, supply `--repo owner/name` together with appropriate `--facts`, `--fact`, or `--online` options.

## Migration from older rule IDs

Earlier releases used `dangerous-triggers-critical`, `dangerous-triggers-medium` for checks now covered wholly or partly by this rule. Those legacy IDs are not selectable in the documented registry. See the [published migration mapping](https://github.com/gh-intel/sisakulint/blob/v0.4.2/MIGRATION.md#6-rule-names-and-the-rules-that-run).

## Sources

- [Rule declaration and implementation, v0.4.2](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/rules/dangeroustriggers.go).
- [Released finding fixtures](https://github.com/gh-intel/sisakulint/tree/v0.4.2/actions/rules/examples/true-positive/dangerous-triggers).
- [Released counterexample fixtures](https://github.com/gh-intel/sisakulint/tree/v0.4.2/actions/rules/examples/true-negative/dangerous-triggers).
- [Registry contract](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/lint/schema/registry-v0.json) and [rule selection](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/lint/defaultrun.go).
- [CLI and report behavior](https://github.com/gh-intel/sisakulint/blob/v0.4.2/README.md).
