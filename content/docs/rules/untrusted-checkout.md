---
title: "untrusted-checkout"
weight: 43
---

# `untrusted-checkout`

**Security rule**

A privileged job that no one approves checks out the code of a pull request, which a step after it may run with the job's secrets and token.

This page follows the [Rule declaration](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/rules/untrustedcheckout.go) and its released registry. [All current rules and reference version]({{< ref "docs/rules/_index.md" >}}).

<!-- sisakulint-rule-lesson:start -->

## Understand the problem

The critical boundary is which repository's code a privileged job executes. `pull_request_target` uses the base repository's workflow context, but a checkout can explicitly fetch the pull request author's commit. A later package manager, build script, test command, or local action can then execute that untrusted tree with the job's access.

### Follow the example

The example overrides checkout to the PR head SHA and runs `npm ci`. Pinning that SHA makes the selected content stable, but it does not make the content trusted: install lifecycle scripts still come from the PR author. The fixture explicitly enables the unsafe checkout path required by the action behavior modeled by the release.

The following YAML is an analysis example adapted from the released fixtures. Its action references, sample files, and supplied facts illustrate the rule; they are not a deployment recipe.

```yaml
on: pull_request_target
jobs:
  a:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
        with:
          ref: ${{ github.event.pull_request.head.sha }}
          allow-unsafe-pr-checkout: true
      - run: npm ci
```

### Change the relevant boundary

For a privileged task that only needs base-repository code, keep the checkout on the base context. The comparison removes the PR ref. If the purpose is to test PR code, use a deliberately unprivileged, isolated execution path and move any later privileged publication behind a separate validation decision. Do not move secrets into the untrusted job to repair a convenience failure.

```yaml
on: pull_request_target
jobs:
  a:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - run: npm ci
```

### Read the result in context

A checkout followed only by data inspection has different execution behavior from one followed by a package install, and arbitrary script contents can be undecidable. A fixed SHA prevents a moving-ref race; approval of that exact code is a separate requirement. The current rule discloses supported command patterns and fact-dependent reachability.

| Input | Selected-rule result | Exit status |
|---|---|---|
| Problem example | `untrusted-checkout.executed` (1 conditional) | `2` |
| Comparison example | No finding from this selected rule | `0` |

These results were reproduced with the official **v0.4.2** binary, selecting only this rule and using the corresponding fixture facts. No workflow command was executed. A zero result for the comparison is scoped to this rule and these facts; other rules can still report findings. Quality findings do not set security exit bits.

Unanswered facts in the problem example: `repo.pull-request-target-allowed`. The result table keeps the uncertainty instead of assuming those answers.

[Problem source](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/rules/examples/true-positive/untrusted-checkout/executed.yml) · [Problem facts](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/rules/examples/true-positive/untrusted-checkout/executed.facts.json) · [Comparison source](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/rules/examples/true-negative/untrusted-checkout/executed.yml) · [Comparison facts](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/rules/examples/true-negative/untrusted-checkout/executed.facts.json). The sources retain the fixture authors’ situation and expected-behavior notes. The displayed comparisons include focused editorial changes where a test counterexample alone would not provide a useful remedy.

To inspect the problem fixture, save its source and fact file in one directory and run:

```bash
sisakulint --root . --rule untrusted-checkout \
  --facts executed.facts.json \
  executed.yml
```

**Related checks:** [untrusted-checkout-toctou]({{< ref "docs/rules/untrusted-checkout-toctou.md" >}}) · [dangerous-triggers]({{< ref "docs/rules/dangerous-triggers.md" >}}) · [artifact-poisoning]({{< ref "docs/rules/artifact-poisoning.md" >}}) · [cache-poisoning]({{< ref "docs/rules/cache-poisoning.md" >}}).

<!-- sisakulint-rule-lesson:end -->

## Scope and selection

| Property | Behavior |
|---|---|
| Rule ID | `untrusted-checkout` |
| Inputs | workflow files, action metadata files (`action.yml` / `action.yaml`) |
| Default selection | `always` |
| Maximum severity | `critical`; individual finding kinds are listed below |

Runs in the default selection unless `--skip-rule` excludes it.

Severity belongs to the finding kind. Certainty is separate: a finding can be `confirmed` or depend on an unanswered fact (`conditional`); a place that the rule cannot decide is reported as `inconclusive`. See [reading results]({{< ref "docs/rules/_index.md" >}}#reading-results).

**Expected state:** A privileged job checks out only the base's code, or reads the pull request's code as data only.

## Findings and remedies

The detection text below is the release registry’s template. Braced names stand for report arguments; it is not an example of scan output.

### `untrusted-checkout.executed`

**Severity:** `critical`.

```text
{uses} checks out {checkout_ref} on {pr_code_on}, and {runs} runs it
```

**Consequence:** The pull request's author runs their code with the job's secrets and its token.

**Remedy:** Check out the base's code, or run the pull request's code in a pull_request workflow and pass only data to a privileged one.

**Facts used by this finding kind:** `repo.environment-protected`, `git.commit-contains`, `repo.pull-request-target-allowed`, `repo.fork-pr-app-checks`.

[Finding fixture](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/rules/examples/true-positive/untrusted-checkout/executed.yml) · [Counterexample fixture](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/rules/examples/true-negative/untrusted-checkout/executed.yml).

### `untrusted-checkout.checkout`

**Severity:** `critical`.

```text
{uses} checks out {checkout_ref} on {pr_code_on}
```

**Consequence:** A step that runs any of it (a build, a test, a script) runs the pull request's author's code with the job's secrets and its token.

**Remedy:** Check out the base's code, or say in a file of facts that the checkout is only read as data.

**Facts used by this finding kind:** `repo.environment-protected`, `checkout.executed`, `git.commit-contains`, `repo.pull-request-target-allowed`, `repo.fork-pr-app-checks`.

[Finding fixture](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/rules/examples/true-positive/untrusted-checkout/checkout.ghsl-2025-094.yml) · [Counterexample fixture](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/rules/examples/true-negative/untrusted-checkout/checkout.yml).

## Automatic fixes

Fix availability is decided for each finding. A declared fix can still be unavailable when the required facts or a supported edit are missing; the report then explains `no_fix`.

| Fix kind | Safety | Change |
|---|---|---|
| `base-checkout` | `review` | Check out the base's code: take out the inputs that name the pull request's (ref, and repository when it is the fork). |

`--fix` selects only `safe` fixes. `--fix=review` includes fixes that require a person to review the side effects. Use `--dry-run` to inspect a diff before writing files.

**`base-checkout` possible side effects:**

- `pr-code-not-built`: The job no longer builds or tests the code of the pull request.

The classification is the release’s fix contract. It does not certify every possible workflow behavior or the contents of a called dependency. See the [fix engine](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/lint/apply.go).

## Coverage and uncertainty

These declarations are part of the rule, not exceptions to ignore. An undetected form produces no finding of the stated kind. An inconclusive result identifies a place the analysis could not decide. A false-positive form describes a known case where the reported consequence does not occur.

### Undetected forms

The registry explains why each form does not produce the finding kinds listed. `no-added-gain` concerns this rule’s threat; it is not a general safe-workflow verdict. Forms marked `todo` or `limitation` can still have the reported consequence.

{{< details "28 declared undetected forms" >}}

- **`outside-caller`** — A reusable workflow or composite action that callers in the repository decide, called from another repository on an event, or with a value, an attacker controls: the caller's run has the caller's token and secrets, not the repository's. Applies to all finding kinds of this rule. Registry status: `no-added-gain`.
- **`git-in-run`** — The code of a pull request fetched by git or gh in a run (git fetch origin pull/&lt;n&gt;/head, gh pr checkout), not by actions/checkout. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`artifact`** — The code of a pull request brought by the artifact of a run it drives: artifact-poisoning reports it when actions/download-artifact fetches it; a command of a run that fetches it (gh run download) stays undetected, as artifact-poisoning declares under run-command. Applies to all finding kinds of this rule. Registry status: `other-rule`.
- **`cache`** — The code of a pull request brought by a cache that another run or job wrote. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`remote-action`** — A checkout in an action of another repository: the rule does not read the action. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.
- **`literal-ref`** — A ref written out, such as a branch's name of the repository. Applies to all finding kinds of this rule. Registry status: `no-added-gain`.
- **`branch-name-ref`** — The name of the pull request's branch as the ref with the base repository: from a fork, the base has no such branch, or its own; from the repository, the author can write to it. Applies to all finding kinds of this rule. Registry status: `no-added-gain`.
- **`pull-request`** — A job that runs only on pull_request, in one of two cases. In the first case, only the pull requests of the repository run the workflow: the author of a pull request can change the workflow itself, so the run of the job gives the author what the run has (read-only from a fork, or what a private repository sends to the runs of pull requests from forks: secrets, a token that writes) without the flaw of the rule, and the flaw of the rule adds nothing to what the author gets. In the second case, a ruleset of the organization or the enterprise runs the workflow on the pull requests of its other repositories (Require workflows to pass before merging, of GitHub Enterprise): the author of such a pull request cannot change the workflow, and whether the run has more than the pull_request workflow of the author would get (the token, secrets) is known from GitHub's documentation only, as no such run was observed; making a required check pass is outside the threat model of the rule. The workflow does not say which case holds, and the rule does not read which case holds. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.
- **`new-activity-type`** — An activity type GitHub added after the schemas the tables are made from, written in types: a value of types the tables do not have is dropped, as GitHub drops one it has no such activity type for. Applies to all finding kinds of this rule. Registry status: `todo`; requires `pin-update`.
- **`not-privileged`** — A job only on events that no attacker triggers (push, schedule), or on the events of a review (pull_request_review, pull_request_review_comment), where the code of the attacker reaches the checkout only in the run of a review of the pull request of the attacker, which runs the workflow of the merge commit of the pull request (refs/pull/&lt;n&gt;/merge), and the attacker can change that workflow in the pull request (a job on pull_request is the undetected form pull-request); on workflow_dispatch, a checkout with no input of workflow_dispatch in its ref and repository, and no value made from one, brings a branch or a tag of the repository, which only those who can write to the repository change (the one who dispatches the workflow chooses the branch or the tag); repository_dispatch, whose sender has write access to the permission Contents, which the credential premise assumes no attacker has. Applies to all finding kinds of this rule. Registry status: `no-added-gain`.
- **`guarded-checkout`** — A checkout on pull_request_target or workflow_run by a release of actions/checkout that refuses a fork's code (a major tag from v2, or a release from the guard), without allow-unsafe-pr-checkout: the step fails before anything runs. Applies to all finding kinds of this rule. Registry status: `no-added-gain`.
- **`guard-gap`** — A checkout the guard of actions/checkout lets through at run time that the rule takes as refused: a fork deleted since the pull request, whose repository is not in the event (refs/pull/&lt;n&gt;/head written with capitals, which its pattern does not match, is reported). Applies to all finding kinds of this rule. Registry status: `limitation`; decided by `run-time`.
- **`script-label`** — A label that a workflow of the same repository adds from what an attacker wrote, with a token other than the GITHUB_TOKEN, by a script (gh pr edit --add-label, the labels endpoint of the REST API through gh api, addLabels of actions/github-script) or by an action other than actions/labeler: the label is on the pull request or the issue of the attacker, and the rule does not read the scripts and the actions that add labels. Applies to all finding kinds of this rule. Registry status: `todo`; requires `repo-file`; reported when adding `triage-account`, `writer-pull-requests-token`, `app-installation-token`.
- **`outside-bot-label`** — A label that a bot outside the repository adds, such as a bot that adds a label for a command in a comment: the settings of the bot are outside the repository, and the rule does not read whether the bot adds the label for a comment of any user. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`; reported when adding `triage-account`, `writer-pull-requests-token`, `app-installation-token`.
- **`labeler-pull-request`** — Actions/labeler in a workflow on pull_request with a token other than the GITHUB_TOKEN: a run on the event pull_request for a pull request from a fork gets the secret of the token only when a private repository sends secrets to the runs of pull requests from forks (repo.fork-pr-secrets), and the rule does not read the workflows on pull_request that add labels. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`; reported when adding `triage-account`, `writer-pull-requests-token`, `app-installation-token`.
- **`labeler-other-event`** — Actions/labeler in a workflow on an event that is not an event of a pull request (workflow_run, schedule), with the number of a pull request in pr-number: the step that finds the number of the pull request and gives the number to pr-number decides which pull request actions/labeler labels, and the rule does not read the step that finds the number. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`; reported when adding `triage-account`, `writer-pull-requests-token`, `app-installation-token`.
- **`labeler-not-input`** — An execution of the linter on a list of files, not on the whole repository: the rule does not read the workflows that are not in the list, and so does not read a step of actions/labeler in a workflow that is not in the list. Applies to all finding kinds of this rule. Registry status: `todo`; requires `repo-file`; reported when adding `triage-account`, `writer-pull-requests-token`, `app-installation-token`.
- **`deployment-status`** — A value of the payload of deployment_status, such as the SHA of the deployment (deployment.sha), when an app outside GitHub Actions makes a deployment and a status of the deployment for a commit of a pull request from a fork: no run of deployment_status started when the authors of the linter tried this, and why the run did not start was not found; the rule does not read deployment_status as an event that an attacker starts. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.
- **`merged-pusher`** — A value that the author of a pull request writes in the profile of the account of the author (the profile name, the public email of the profile), in github.event.pull_request.merged_by of a merged pull request, or in github.event.pusher of the push that GitHub makes when GitHub merges a pull request by a rebase, by auto-merge or from a merge queue: the rule reads merged_by and the pusher as the account that merged or pushed, and the account that merged or pushed holds a credential that can merge or push; whether GitHub sets merged_by of a merged pull request, or the pusher of the push that GitHub makes when GitHub merges a pull request by a rebase, by auto-merge or from a merge queue, to the account of the author of the merged pull request was not checked. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.
- **`npm-abbreviation`** — A command that runs npm followed by an abbreviation of the name of an npm command that runs code of the checked out tree (for example, npm tes for npm test), in a run step or in a permission of an agent. npm runs a word as an npm command when the word is the beginning of exactly one command name or alias name of the npm release that the job uses. The rule does not read abbreviations of npm command names. Applies to: `untrusted-checkout.executed`. Registry status: `limitation`; decided by `run-time`.
- **`npm-option-value-command`** — A command that runs npm with an option placed before the npm command, when the value of the option is the name of an npm command and the npm command runs code of the checked out tree (for example, npm --cache view ci, in which view is the name of a directory), in a run step or in a permission of an agent. The rule reads the first word after npm, other than the value of the option --prefix or -C, that is the name or the alias name of an npm command as the npm command, and so reads the value view as the npm command. Applies to: `untrusted-checkout.executed`. Registry status: `limitation`; decided by `run-time`.
- **`approved`** — A job a person approves (a job that runs only on pull_request_target with the activity type labeled, when no workflow of the same repository adds the label with actions/labeler to the pull request of an attacker, or a job with an environment that has required reviewers): this rule does not report the checkout of such a job, and untrusted-checkout-toctou reports the checkout. Applies to all finding kinds of this rule. Registry status: `other-rule`; reported when adding `triage-account`, `writer-pull-requests-token`, `app-installation-token`.
- **`insider-association`** — An if that lets in MEMBER or COLLABORATOR by the author_association of the issue, the pull request or the discussion the run is of, which the following pass: a member or a collaborator whose repository role is Read only, who gets, in the run, a token that writes and the secrets, more than what the Read role gives; the account of such a member or collaborator, taken over; and an outsider who becomes a MEMBER with the Read role, in an organization that lets anyone become a member (a bot that invites whoever asks). A member or a collaborator whose role is Triage or above holds a credential that can add a label or write to the repository, which the credential premise assumes no attacker holds. Who is a member, and with what role, is not in the workflow. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`; reported when adding `read-member`, `triage-account`, `required-reviewer`.
- **`dispatch-input-call`** — An input of workflow_dispatch that a caller of the same repository passes, as an input of the call (under the key with: of the calling job or step), to a reusable workflow or a composite action, which uses the input as a value: the one who dispatches the caller chooses the value, and the rule reads the events of a called workflow or action from the table of the callers, and does not follow the value of an input of workflow_dispatch that the caller gives. Applies to all finding kinds of this rule. Registry status: `todo`; requires `repo-file`.
- **`dispatch-derived`** — A value that an env or the output of a step makes from an input of workflow_dispatch, in a job that runs only on workflow_dispatch (env: REF: refs/pull/${{ inputs.pr }}/head; the output of gh pr view with the input pr), used as the ref of a checkout, the run that a download takes (the input run-id of actions/download-artifact), the key or the path of the cache, or a prompt: the one who dispatches the workflow chooses the value too, and the rule reports only an input of workflow_dispatch that the value refers to directly (input-dispatch). Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`converted-issue`** — Refs/pull/&lt;the issue's number&gt; on issue_comment pinned or unpinned, which the rule reads as naming no pull request, as GitHub pins no comment of one: an issue made a pull request after its comment was pinned (the issue of POST /repos/{owner}/{repo}/pulls) may have the attacker's head there; who may make one, and whether the pin and the unpin events then come, is not seen. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.
- **`remote-callee`** — A job or a step inside a reusable workflow of another repository (uses: owner/repo/.github/workflows/&lt;file&gt;@&lt;ref&gt;) whose content the fact workflow.definition does not give. For every rule: a run that does not ask the fact (a run without --online and without the answer in --facts). For a quality rule, also: a run where the linter asked the fact and got no answer (an answer of unknown: the GitHub API did not give the file), and a call deeper than the 3 levels of reusable workflows that the linter reads, for which the linter does not ask the fact. The rule reads a reusable workflow of another repository only from the answer of workflow.definition. For a rule that is not a quality rule (a rule with a threat), the last two forms are the inconclusive kind remote-callee-unknown, not this form. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.
- **`combined-credentials`** — A job that runs only when a label is added to a pull request (pull_request_target with the activity type labeled), whose if needs both a label and the author_association MEMBER or COLLABORATOR of the author of the pull request, in a run of the linter that adds read-member and writer-pull-requests-token or app-installation-token, and does not add triage-account: one attacker who holds both credentials opens the pull request from the account with the read role and adds the label with the token, and the job runs for the pull request of the attacker in the same way that the job runs for a pull request after a person who can add labels adds the label to approve the pull request. The linter runs the rules once for each added attacker alone and reads each added attacker as a separate attacker, so no run lets one attacker past both the if of author_association and the approval by the label. A run that adds triage-account reports the job, as an account with the triage role both has the author_association MEMBER or COLLABORATOR and adds a label. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`; reported when adding `triage-account`.

{{< /details >}}

### Inconclusive results

These places are surfaced as inconclusive. Review the place; when the declared uncertainty concerns an external fact, supplying it may resolve the result. `--accept` records a reviewed inconclusive result.

{{< details "8 declared inconclusive results" >}}

- **`checkout-with-dynamic`** — A checkout whose with is a whole ${{ }}: its ref and repository are not known. Registry status: `todo`; requires `same-file`.
- **`checkout-ref-unknown`** — A checkout whose ref or repository has what a step or a job computes, an input other than one of workflow_dispatch (or an input of workflow_dispatch in a workflow that also has workflow_call, when a workflow on an event of a pull request calls the workflow), an env, a matrix or a variable: whether it names a pull request's code is not analyzed. Registry status: `todo`; requires `same-file`.
- **`label-paths`** — A job on pull_request_target with the activity type labeled, where the run of the job starts when a workflow of the repository of the job adds a label to the pull request of an attacker by running actions/labeler with a token other than the GITHUB_TOKEN (a label that a step adds with a token other than the GITHUB_TOKEN starts a run with the activity type labeled), where actions/labeler adds the label only when every file that the pull request changes matches globs of the configuration of actions/labeler: the rule does not read whether the job runs code from the files under the globs. Registry status: `todo`; requires `same-file`.
- **`label-base-branch`** — A job on pull_request_target with the activity type labeled, where the run of the job starts when a workflow of the repository of the job adds a label to the pull request of an attacker by running actions/labeler with a token other than the GITHUB_TOKEN (a label that a step adds with a token other than the GITHUB_TOKEN starts a run with the activity type labeled), where actions/labeler adds the label only when the name of the base branch of the pull request matches the configuration of actions/labeler: the attacker chooses the base branch among the branches of the repository, and the linter does not know the branches of the repository. Registry status: `todo`; requires `fact`.
- **`label-set`** — A job on pull_request_target with the activity type labeled, where the run of the job starts when a workflow of the repository of the job adds a label to the pull request of an attacker by running actions/labeler with a token other than the GITHUB_TOKEN (a label that a step adds with a token other than the GITHUB_TOKEN starts a run with the activity type labeled), where the if of the job requires both the label that starts the run and another label, and one run of actions/labeler adds both labels: GitHub's documents do not say, and the authors of the rule did not observe, whether the labels of the pull request in the payload of the labeled run include the other label. Registry status: `todo`; requires `fact`.
- **`labeler-unknown`** — A job on pull_request_target with the activity type labeled, where the run of the job starts when a workflow of the repository of the job adds a label to the pull request of an attacker by running actions/labeler with a token other than the GITHUB_TOKEN (a label that a step adds with a token other than the GITHUB_TOKEN starts a run with the activity type labeled), where the linter does not know at least one of the following: the release of actions/labeler; the path or the syntax of the configuration of actions/labeler; the pull request that actions/labeler labels; the source of the token of actions/labeler; whether a step of actions/checkout before the step of actions/labeler checks out the code of the pull request of the attacker; whether the step of actions/checkout runs; whether the step of actions/checkout fails and stops the job; when the if of the step of actions/labeler is true only when a step that runs before the step of actions/labeler, in the job that runs actions/labeler, has failed or the run of the workflow that runs actions/labeler is cancelled (for example, if: failure()), whether the attacker can make a step that runs before the step of actions/labeler fail, or can make the run of the workflow that runs actions/labeler cancelled; when the if of the job that runs actions/labeler, or the if of a job that the job that runs actions/labeler depends on through the needs key (directly or through other jobs), is true only when a job that the job with the if depends on through the needs key has not succeeded or the run of the workflow that runs actions/labeler is cancelled (for example, if: failure()), whether the attacker can make a job that the job with the if depends on through the needs key fail, be skipped, or be cancelled, or can make the run of the workflow that runs actions/labeler cancelled; or, when the step of actions/labeler has an if that runs the step of actions/labeler only in a cancelled run, such as cancelled(), whether the attacker can make the run of the workflow that runs actions/labeler cancelled. Registry status: `todo`; requires `same-file`.
- **`input-dispatch`** — A checkout whose ref or repository has a ${{ }} that refers to an input of workflow_dispatch (inputs, github.event.inputs), alone or with other values: whoever dispatches the workflow chooses the value of the input. A credential whose only write access is to the permission Actions can dispatch the workflow, and the credential premise keeps the holder of such a credential as a possible attacker; the linter does not know whether such a credential exists or who holds it. The rule reports the value in a job with an environment that has required reviewers too, where a required reviewer of the environment can stop the run. Registry status: `limitation`; decided by `dispatcher`.
- **`remote-callee-unknown`** — A job that calls a reusable workflow of another repository, when the linter asked the fact workflow.definition for the reusable workflow and got no answer (the token that the linter uses cannot read the file, the file is larger than the limit, or the linter has used up the requests it may send to the GitHub API), or when the call is deeper than the 3 levels of reusable workflows that the linter reads, for which the linter does not ask the fact: the rule does not read the jobs and the steps of the reusable workflow. Registry status: `todo`; requires `fact`.

{{< /details >}}

### Known false-positive forms

A fact listed for a form can remove that finding when the answer rules out its consequence.

{{< details "23 declared known false-positive forms" >}}

- **`environment-expression`** — An environment whose name is a ${{ }} and has required reviewers: which environment it is is known when the job runs, so it is read as approving nothing. Applies to all finding kinds of this rule. Registry status: `limitation`; decided by `run-time`.
- **`not-executed`** — A job that uses nothing of the tree it checks out as code or as the settings of a tool, and has no tool that follows a symlink of the tree to a file outside the checkout and puts the content of the file outside the checkout in the log or in an upload that the attacker can read (a job that reads a file of the tree as data is this form, except in the two cases below): no step runs a script, a build, a test or an action of the tree, no tool reads a file of the tree as settings that decide where a request goes or what command runs, and no tool follows a symlink of the tree to a file outside the checkout and puts the content of the file outside the checkout in the log or in an upload that the attacker can read, such as an artifact. A job whose tool reads settings that decide where a request goes or what command runs from the tree is not this form: SonarSource's scanner reads sonar.host.url from a project file of the tree and can send a secret to the host that the pull request names. A job whose tool follows a symlink of the tree to a file outside the checkout and puts the content of the file outside the checkout in the log or in an upload that the attacker can read is not this form either: a parse error of tmatens/compose-lint quotes a line of a file of credentials outside the checkout that a symlink of a pull request names (GHSA-whr6-fgpq-fpv9, GHSA-88f4-frh5-gmcr). Applies to: `untrusted-checkout.checkout`. Facts that can resolve this form: `checkout.executed`.
- **`remote-not-executed`** — A job of a reusable workflow of another repository that uses nothing of the tree it checks out in the ways that the form not-executed names: the fact checkout.executed names a step of the input and cannot name a step of a reusable workflow of another repository, so no answer of the fact removes the finding. Applies to: `untrusted-checkout.checkout`. Registry status: `todo`; requires `fact`.
- **`environment-protected`** — A job whose environment has required reviewers, who approve it before it runs. Applies to all finding kinds of this rule. Facts that can resolve this form: `repo.environment-protected`.
- **`label-name-if`** — A job whose if compares github.event.label.name with == to a string that is not empty, in a workflow on pull_request_target whose types have labeled and an activity type whose payload has no label, such as types: [labeled, opened] (the payload of opened, synchronize and reopened has no label): on that activity type, github.event.label.name is an empty string, and the if is false, so the job runs only after a label is added; the rule does not read github.event.label.name as an empty string on that activity type, and reports the job as a job that runs on that activity type without an approval. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`npm-unknown-command`** — A command that runs npm with a word that is not an option and is not the name, an alias name, or the beginning of exactly one name of an npm command, before the name of an npm command that runs code of the checked out tree (for example, npm web ci), in a run step or in a permission of an agent. npm stops with an error at the first word that is not an option when the word is not the name of an npm command, and runs no code of the tree. The rule reads the first word after npm, other than the value of the option --prefix or -C, that is the name or the alias name of an npm command as the npm command. Applies to: `untrusted-checkout.executed`. Registry status: `todo`; requires `same-file`.
- **`npm-option-value-operand`** — A command that runs npm version, npm uninstall, npm explore or npm edit with no operand, but with an option whose value the rule reads as an operand (for example, npm version --preid beta), in a run step or in a permission of an agent. In that case, npm runs no code of the checked out tree. The rule reads every word after the npm command that is not an option, other than the value of the option --prefix or -C, as an operand. Applies to: `untrusted-checkout.executed`. Registry status: `todo`; requires `same-file`.
- **`cd-out-of-tree`** — A run step with a command that changes the directory of the shell or of a tool (cd, pushd, popd, env -C, sudo -D, and in pwsh a word that is Set-Location or one of its aliases), in which a tool runs in a directory out of the checked out tree (for example, cd ${{ runner.temp }} &amp;&amp; npm ci, after a checkout of the tree into the directory pr). The rule does not read the directory that the command changes to, and reads every tool of the step as a tool that may run in any directory. Applies to: `untrusted-checkout.executed`. Registry status: `todo`; requires `same-file`.
- **`ignored-pnpmfile`** — A command that runs a pnpm command that runs no code of the checked out tree, with the pnpm setting ignore-pnpmfile set to true (for example, pnpm --config.ignore-pnpmfile=true store prune), in a run step or in a permission of an agent. pnpm loads no .pnpmfile.cjs of the tree when the pnpm setting ignore-pnpmfile is true. The rule reads every run of pnpm as a run that runs code of the tree. Applies to: `untrusted-checkout.executed`. Registry status: `todo`; requires `same-file`.
- **`absolute-path-out-of-tree`** — A command that runs a tool in a directory, or runs a file, that a path out of the checked out tree names, when the path is an absolute path that names the directory of a tool or a file given to an interpreter, or a path that leaves the workspace by .. (for example, pnpm --dir /opt/tool install, bash /opt/x.sh, or npm --prefix ../other ci after a checkout of the tree into the directory pr), in a run step or in a permission of an agent. The rule reads an absolute path, and a path that leaves the workspace by .., as a path that may name a directory of the tree, because the workspace that holds the tree also has an absolute path, and a path that leaves the workspace by .. may come back into the workspace. Applies to: `untrusted-checkout.executed`. Registry status: `todo`; requires `same-file`.
- **`pytest-path-out-of-tree`** — A command that runs pytest, in a directory of the checked out tree or in a directory that holds the tree, with only paths out of the tree as its arguments (for example, pytest /opt/tests run in the root of the tree, or pytest tests run in the root of the workspace when the tree is in the directory pr), in a run step or in a permission of an agent. In that case, pytest collects no test and loads no conftest.py of the tree. The rule reads the directory that pytest runs in, and every directory under it, as directories whose tests pytest collects. Applies to: `untrusted-checkout.executed`. Registry status: `todo`; requires `same-file`.
- **`tool-directory-out-of-tree`** — A command that runs a tool, or runs a file by a relative path, in a directory out of the checked out tree that the working-directory of the step, the defaults of the job or of the workflow, or an option of the tool names (for example, npm ci with the working-directory ${{ runner.temp }}, or pnpm -C ${{ runner.temp }}/tool install), in a run step or in a permission of an agent. The rule also reads the tool as a tool that may run in the root of the workspace, because the tool may read the tree in a way that the rule does not read. Applies to: `untrusted-checkout.executed`. Registry status: `todo`; requires `same-file`.
- **`unmatchable-pattern`** — A label of the configuration of actions/labeler whose globs or regular expressions match no path or no branch name, such as the glob pages/** together with the negated glob !pages/**: the rule reads each glob and each regular expression as one that a pull request can match. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`labeled-actor-if`** — An if that compares the actor or the sender of the labeled run with a name or a type, such as github.event.sender.login == 'release-bot' or github.event.sender.type != 'Bot': the actor of a labeled run whose label actions/labeler adds is the account or the app of the token of actions/labeler, the linter does not know the name or the type of the actor, and the rule reads the if as one that the labeled run passes. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.
- **`labeler-skipped-need`** — A job whose if calls no status function, that runs actions/labeler or waits for the label that actions/labeler adds (on the activity type labeled, in the job itself or in a job of a reusable workflow that the job calls), and that depends through the needs key on a job whose if calls a status function (for example, if: always()), where the job whose if calls a status function depends through the needs key, directly or through other jobs, on a job that GitHub skips, or that fails, in the run on the pull request of the attacker. GitHub applies a failure or a skip to every job after the skipped or failed job in the chain of the needs key, also after the job whose if calls a status function, so GitHub skips the job that runs actions/labeler or waits for the label, and the step of actions/labeler in a skipped job adds no label. The rule reads the ifs of the chain of the needs key only up to the job whose if calls a status function, and reads the job that runs actions/labeler or waits for the label as a job that runs. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`labeler-other-user`** — A step of actions/labeler whose if is true only when a step before the step of actions/labeler has failed (for example, if: failure()), after a step that has no timeout-minutes and that runs the code of the pull request of the attacker as a user that is neither root nor the user of the shell of the step (for example, sudo -u nobody, or su nobody -c), where a failure of the code does not end the step (for example, the left of || true, or the condition of an if statement of the shell script). The code of the attacker runs as a user that is not the user of the shell of the step, so the code of the attacker cannot stop the shell of the step by a signal, and the step does not fail. The rule reads the step that runs the code of the attacker as a step that the attacker can make fail, so the rule reads the step of actions/labeler as a step that runs after a failure. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`label-combination`** — A label that actions/labeler adds only together with another label whose presence makes the if of the job false, such as a label blocked that the if excludes with !contains(github.event.pull_request.labels.*.name, 'blocked') and that actions/labeler adds on the same condition as the label that the job waits for; or a label that actions/labeler does not add, because the labels that actions/labeler would add together with the label are more than changed-files-labels-limit allows: the rule evaluates the if with the one label that the job waits for. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`callee`** — A reusable workflow or a composite action when all of the following are true: the rule does not know all of the callers of the reusable workflow or the composite action; every workflow that runs the reusable workflow or the composite action (directly, or through another reusable workflow or composite action) is a workflow in the same repository; and the rule would report no finding of the finding kind if the rule read the reusable workflow or the composite action only on the events on which the workflows in the same repository run the reusable workflow or the composite action (for example, every workflow that runs the reusable workflow or the composite action runs only on push). When the rule does not know all of the callers, the rule can read the reusable workflow or the composite action on every event (the worst case). For example, the rule does not know all of the callers when no caller is among the inputs; when the inputs are not the whole repository; for a composite action, when an input is excluded or cannot be read; when a caller names the reusable workflow or the composite action by a name of the form owner/repo/path@ref instead of by a ./ path, in which owner/repo is the repository that the --repo flag names, or is any repository when no --repo flag is given; when a step names the composite action by a ./ path, and either no checkout step runs before that step or the last checkout step before that step is not a plain checkout step (a plain checkout step has no ref input, no repository input and no path input); when a step inside a composite action names another composite action by a ./ path; or when the rule does not know all of the callers of a caller. Applies to all finding kinds of this rule. Registry status: `todo`; requires `repo-file`.
- **`pull-request-target-blocked`** — A workflow whose on has pull_request_target and no other event (no workflow_call event either), in a repository whose Actions policies block the runs of the workflow on pull_request_target (repo.pull-request-target-allowed false): an event policy that an administrator sets without pull_request_target among the allowed events, or the default policy that GitHub adds to a public repository without an applicable event policy, from the time when GitHub enforces the default policy on the repository. GitHub's documents say that GitHub evaluates the policies before a run, and that a run that a policy does not allow fails with an error. The documents do not say whether a job of such a run starts before the run fails; the rule assumes that no job of such a run starts. Applies to all finding kinds of this rule. Facts that can resolve this form: `repo.pull-request-target-allowed`.
- **`actions-policy`** — A run that the Actions policies of the repository block, in four cases where the rule does not take the policies into account. First, an event policy that blocks an event of the attackers other than pull_request_target (such as issue_comment) in a workflow whose on has that event: the rules ask a fact only for pull_request_target. Second, an actor rule that does not allow the account of the attacker (for example, an actor rule that allows only the repository roles with write access): repo.pull-request-target-allowed is one value for all the runs of a workflow file on pull_request_target, and an actor rule blocks a run by the account that starts the run, so the fact cannot tell what an actor rule blocks. Third, a workflow whose on has pull_request_target and another event: the rule does not ask repo.pull-request-target-allowed for such a workflow, because a run on the other event can reach the job. When the if of the job is false on the other event, so that the job runs only on pull_request_target, and a policy blocks pull_request_target, the finding is a false positive. Fourth, a reusable workflow (on workflow_call) or an action that only workflows on pull_request_target call: the rule asks repo.pull-request-target-allowed only of a workflow whose on has pull_request_target, not of the reusable workflow or the action, so a finding in the reusable workflow or the action is still reported when the policies block the runs of every caller. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.
- **`app-checks-unasked`** — A run of status, check_suite or check_run in a repository where no app outside GitHub Actions makes a commit status or a check run for a commit that the attacker of the finding writes: the facts that the finding kind asks are false (repo.fork-pr-app-checks for a commit of a pull request from a fork, repo.merge-commit-app-checks for a commit that the merge of a pull request puts in a branch of the repository). In two cases, the rule does not ask these facts, and reports the finding whatever the values of the facts are. First, a workflow whose on has an event other than status, check_suite and check_run: the rule decides whether to ask the facts from the events of on alone, and does not read the if of the job, so the rule does not ask the facts even when the if of the job lets the job run only on status, check_suite or check_run. Second, a reusable workflow (on workflow_call) or an action (an action has no on) that only workflows on status, check_suite or check_run call: the rule asks the facts only of a workflow whose on has only events among these three, not of the reusable workflow or the action, so the rule reports a finding in the reusable workflow or the action whatever the values of the facts are. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`, `repo-file`.
- **`actions-not-allowed`** — A workflow whose run GitHub does not start, or a job that GitHub fails in the step "Set up job", because of the setting of allowed actions of GitHub (the fact repo.allowed-actions, which the quality rule allowed-actions reads): GitHub does not start a run of a workflow that has a uses, or that calls a reusable workflow that has a uses, that the setting does not allow, and fails a job before any step of the job runs when a step of a composite action that the job runs has a uses that the setting does not allow, or when the setting requires a full commit SHA and a step names an action by a tag or a branch. The harm that the finding reports happens only when GitHub runs the workflow or the job, and the rule does not read repo.allowed-actions. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.
- **`absent-approval-label`** — A job that runs only when a label is added (pull_request_target with the activity type labeled), whose if compares the label with a name that no label of the repository has, in a run of the linter that adds the attacker triage-account: the rule reads every label that the if compares with as a label of the repository, and reads the attacker as able to add the label; when the repository has no such label, the attacker cannot add the label, because the triage role cannot create a label, and the job does not run on the pull request of the attacker. The linter does not read the labels of the repository. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`; reported when adding `triage-account`.

{{< /details >}}

## Inspect this rule

With `sisakulint` on `PATH`:

```bash
sisakulint --explain untrusted-checkout
sisakulint --root . --rule untrusted-checkout --format json
sisakulint --examples=untrusted-checkout --html untrusted-checkout-examples.html
```

The first command prints the complete rule contract. The second runs only this rule on the current repository. The third renders the release’s embedded examples using each example’s own fact answers. When a repository fact is needed, supply `--repo owner/name` together with appropriate `--facts`, `--fact`, or `--online` options.

Preview the available fixes, including review fixes:

```bash
sisakulint --root . --rule untrusted-checkout --fix=review --dry-run
```

The fix check covers the selected rules. Run the full rule selection as well before relying on the change.

## Migration from older rule IDs

Earlier releases used `cache-poisoning-poisonable-step`, `improper-access-control` for checks now covered wholly or partly by this rule. Those legacy IDs are not selectable in the documented registry. See the [published migration mapping](https://github.com/gh-intel/sisakulint/blob/v0.4.2/MIGRATION.md#6-rule-names-and-the-rules-that-run).

## Sources

- [Rule declaration and implementation, v0.4.2](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/rules/untrustedcheckout.go).
- [Released finding fixtures](https://github.com/gh-intel/sisakulint/tree/v0.4.2/actions/rules/examples/true-positive/untrusted-checkout).
- [Released counterexample fixtures](https://github.com/gh-intel/sisakulint/tree/v0.4.2/actions/rules/examples/true-negative/untrusted-checkout).
- [Registry contract](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/lint/schema/registry-v0.json) and [rule selection](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/lint/defaultrun.go).
- [CLI and report behavior](https://github.com/gh-intel/sisakulint/blob/v0.4.2/README.md).
