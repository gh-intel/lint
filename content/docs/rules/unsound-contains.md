---
title: "unsound-contains"
weight: 42
---

# `unsound-contains`

**Security rule**

An if compares a reference with a string by contains, startsWith or endsWith, which is true for a part of a value: with the string first, a value the attacker chooses, such as the attacker's login, passes when the value is only a part of a name in the string; with the reference first, a value of the attacker's that has the string as a part passes.

This page follows the [Rule declaration](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/rules/unsoundcontains.go) and its released registry. [All current rules and reference version]({{< ref "docs/rules/_index.md" >}}).

<!-- sisakulint-rule-lesson:start -->

## Understand the problem

An authorization gate must compare the value according to the intended identity policy. `contains` with a string tests for a substring, not membership in a list of names. `startsWith` and `endsWith` similarly accept more values than exact equality when they are used as identity checks.

### Follow the example

The fixture intends to allow `alice` and `bob`, but `contains('alice bob', github.event.comment.user.login)` also accepts a login that is a substring, such as `ali`. The accepted event then starts the deployment job with its secret. The problem is the gate's semantics, not an injected expression.

The following YAML is an analysis example adapted from the released fixtures. Its action references, sample files, and supplied facts illustrate the rule; they are not a deployment recipe.

```yaml
on: issue_comment
jobs:
  deploy:
    if: contains('alice bob', github.event.comment.user.login)
    runs-on: ubuntu-latest
    steps:
      - run: ./deploy.sh
        env:
          TOKEN: ${{ secrets.DEPLOY_TOKEN }}
```

### Change the relevant boundary

Use exact identity comparisons or an array membership check. The comparison constructs an array with `fromJSON` and uses `contains` on that array, so the username is compared with each whole element. Check that the selected field is the identity intended by the policy; an exact actor check can still differ from checking the pull request author.

```yaml
on: issue_comment
jobs:
  deploy:
    if: contains(fromJSON('["alice","bob"]'), github.event.comment.user.login)
    runs-on: ubuntu-latest
    steps:
      - run: ./deploy.sh
        env:
          TOKEN: ${{ secrets.DEPLOY_TOKEN }}
```

### Read the result in context

Not every substring test is an authorization error: substring matching can be the intended behavior for non-security filtering. The rule uses the surrounding modeled threat and reachability. A maximum registry severity describes the strongest finding kind, not every use of the expression function.

| Input | Selected-rule result | Exit status |
|---|---|---|
| Problem example | `unsound-contains.substring` (1 confirmed) | `1` |
| Comparison example | No finding from this selected rule | `0` |

These results were reproduced with the official **v0.4.2** binary, selecting only this rule and using the corresponding fixture facts. No workflow command was executed. A zero result for the comparison is scoped to this rule and these facts; other rules can still report findings. Quality findings do not set security exit bits.

[Problem source](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/rules/examples/true-positive/unsound-contains/substring.yml) · [Problem facts](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/rules/examples/true-positive/unsound-contains/substring.facts.json) · [Comparison source](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/rules/examples/true-negative/unsound-contains/substring.yml) · [Comparison facts](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/rules/examples/true-negative/unsound-contains/substring.facts.json). The sources retain the fixture authors’ situation and expected-behavior notes. The displayed comparisons include focused editorial changes where a test counterexample alone would not provide a useful remedy.

To inspect the problem fixture, save its source and fact file in one directory and run:

```bash
sisakulint --root . --rule unsound-contains \
  --facts substring.facts.json \
  substring.yml
```

**Related checks:** [bot-conditions]({{< ref "docs/rules/bot-conditions.md" >}}) · [cond]({{< ref "docs/rules/cond.md" >}}) · [untrusted-checkout-toctou]({{< ref "docs/rules/untrusted-checkout-toctou.md" >}}).

<!-- sisakulint-rule-lesson:end -->

## Scope and selection

| Property | Behavior |
|---|---|
| Rule ID | `unsound-contains` |
| Inputs | workflow files, action metadata files (`action.yml` / `action.yaml`) |
| Default selection | `always` |
| Maximum severity | `critical`; individual finding kinds are listed below |

Runs in the default selection unless `--skip-rule` excludes it.

Severity belongs to the finding kind. Certainty is separate: a finding can be `confirmed` or depend on an unanswered fact (`conditional`); a place that the rule cannot decide is reported as `inconclusive`. See [reading results]({{< ref "docs/rules/_index.md" >}}#reading-results).

**Expected state:** The if compares whole values: when the string is the first argument, contains(fromJSON('["alice", "bob"]'), the reference); when the reference is the first argument, the reference == 'the string'.

## Findings and remedies

The detection text below is the release registry’s template. Braced names stand for report arguments; it is not an example of scan output.

### `unsound-contains.substring`

**Severity:** `high`.

```text
{func} of '{literal}' and {path} in an if on {attacker_on} lets a part of the string through
```

**Consequence:** An attacker passes the if with a value that is only a part of one in the string, such as a login that is part of a name.

**Remedy:** Compare whole values: contains(fromJSON('[...]'), the reference).

**Facts used by this finding kind:** `repo.pull-request-target-allowed`.

[Finding fixture](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/rules/examples/true-positive/unsound-contains/substring.yml) · [Counterexample fixture](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/rules/examples/true-negative/unsound-contains/substring.yml).

### `unsound-contains.superstring`

**Severity:** `critical`.

```text
{func}({path}, '{literal}') in an if on {attacker_on} is true for values other than '{literal}'
```

**Consequence:** An attacker passes the if with a value that the attacker chooses and that has the string at the place that the function checks: for the string alice, the login alice-x passes contains and startsWith, and the login x-alice passes contains and endsWith.

**Remedy:** Compare the whole value: the reference == 'the string'.

**Facts used by this finding kind:** `repo.pull-request-target-allowed`.

[Finding fixture](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/rules/examples/true-positive/unsound-contains/superstring.yml) · [Counterexample fixture](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/rules/examples/true-negative/unsound-contains/superstring.yml).

## Automatic fixes

Fix availability is decided for each finding. A declared fix can still be unavailable when the required facts or a supported edit are missing; the report then explains `no_fix`.

| Fix kind | Safety | Change |
|---|---|---|
| `contains-array` | `review` | Compare whole values: contains(fromJSON('[...]'), the reference), the words of the string split by white space and commas. |
| `equality` | `review` | Compare the whole value: contains(the reference, 'the string') becomes the reference == 'the string', when the string has the form of the value of the reference (a login, owner/name). |

`--fix` selects only `safe` fixes. `--fix=review` includes fixes that require a person to review the side effects. Use `--dry-run` to inspect a diff before writing files.

**`contains-array` possible side effects:**

- `substring-not-matched`: A part of the string no longer matches, and how the string is split into values is a guess of what the author meant.

**`equality` possible side effects:**

- `superstring-not-matched`: The fix assumes that the author meant the whole value: a value that has the string as a part and is not the string no longer matches.

The classification is the release’s fix contract. It does not certify every possible workflow behavior or the contents of a called dependency. See the [fix engine](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/lint/apply.go).

## Coverage and uncertainty

These declarations are part of the rule, not exceptions to ignore. An undetected form produces no finding of the stated kind. An inconclusive result identifies a place the analysis could not decide. A false-positive form describes a known case where the reported consequence does not occur.

### Undetected forms

The registry explains why each form does not produce the finding kinds listed. `no-added-gain` concerns this rule’s threat; it is not a general safe-workflow verdict. Forms marked `todo` or `limitation` can still have the reported consequence.

{{< details "22 declared undetected forms" >}}

- **`npm-abbreviation`** — A command that runs npm followed by an abbreviation of the name of an npm command that runs code of the checked out tree (for example, npm tes for npm test), in a run step or in a permission of an agent. npm runs a word as an npm command when the word is the beginning of exactly one command name or alias name of the npm release that the job uses. The rule does not read abbreviations of npm command names. Applies to all finding kinds of this rule. Registry status: `limitation`; decided by `run-time`.
- **`npm-option-value-command`** — A command that runs npm with an option placed before the npm command, when the value of the option is the name of an npm command and the npm command runs code of the checked out tree (for example, npm --cache view ci, in which view is the name of a directory), in a run step or in a permission of an agent. The rule reads the first word after npm, other than the value of the option --prefix or -C, that is the name or the alias name of an npm command as the npm command, and so reads the value view as the npm command. Applies to all finding kinds of this rule. Registry status: `limitation`; decided by `run-time`.
- **`caller-by-repository-name`** — A comparison in a reusable workflow that a workflow of the same repository calls by the name owner/repo/.github/workflows/&lt;file&gt;@&lt;ref&gt; of the repository (the repository that --repo names) instead of the path ./.github/workflows/&lt;file&gt;: the rule does not resolve the call by the name to the file, so the rule reads the if on every event; the rule reports a comparison only when the compared value is the attacker's value in every run that the if lets in, and on push the login is empty, so the rule reports nothing. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`app-commit-event`** — A value of the payload of status, check_suite or check_run, such as the message of the commit (commit.commit.message of status, check_suite.head_commit.message of check_suite), when an app outside GitHub Actions, such as an outside CI, makes a commit status or a check run for a commit whose message an attacker writes: the run of status, check_suite or check_run starts on the default branch with the commit in the payload, and the actor of the run is the app. This rule reads a run of a privileged event only in two cases, as the attacker run table says: the attacker is the actor of the run, or another person (such as a maintainer) acts on what the attacker wrote, and the act starts the run. The attacker run table has no rows of a run whose actor is an app. The rule also does not read a value of the payload of deployment_status, because the rule does not read deployment_status as an event that an attacker starts. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`fork-review`** — A job on pull_request_review or pull_request_review_comment that runs only for a pull request from a fork, such as a job whose if: condition is github.event.pull_request.head.repo.full_name != github.repository: the run of a review that the attacker writes on the pull request of another person from a fork has the secrets of the repository or a token that writes only where a private repository gives secrets or a token that writes to the runs of pull requests from forks (repo.fork-pr-secrets, repo.fork-pr-write-tokens). The rule does not read the facts repo.fork-pr-secrets and repo.fork-pr-write-tokens for the runs of a review, and does not count the run of a review of a pull request from a fork as a run of the attacker. When the attacker opened the pull request from a fork, a review of that pull request gives the attacker nothing more than the pull request itself gives: the run takes the workflow of the merge commit of the pull request (GitHub's documentation gives refs/pull/&lt;n&gt;/merge as the ref of the run of a review), and the attacker can change that workflow in the pull request. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.
- **`undecided-label`** — The name of a label compared with a string by contains, startsWith or endsWith, where the label of the run is a label that a workflow of the repository of the job adds to the pull request of an attacker by running actions/labeler with a token other than the GITHUB_TOKEN, and the configuration of actions/labeler adds the label only on a condition that the rule cannot decide (the paths of the files that the pull request changes, the name of the base branch, other labels of the same run of actions/labeler, the release or the configuration of actions/labeler): the rule reports no finding, even when the name of a label of the configuration is a part of the string, or has the string as a part. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`outside-caller`** — A reusable workflow or composite action that callers in the repository decide, called from another repository on an event, or with a value, an attacker controls: the caller's run has the caller's token and secrets, not the repository's. Applies to all finding kinds of this rule. Registry status: `no-added-gain`.
- **`some-events-path`** — A comparison of a value whose path one privileged event of the job has and another privileged event of the job does not have, such as github.event.comment.user.login, which issue_comment has and issues does not, in a job on issues and issue_comment: the rule reports no finding, even on the event that has the path. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`caller-value`** — A value compared in an action through inputs.&lt;name&gt;, which a caller gives under with:, such as with: who: ${{ github.event.comment.user.login }}: the rule does not follow the value under with: into inputs.&lt;name&gt;. Applies to all finding kinds of this rule. Registry status: `todo`; requires `repo-file`.
- **`chosen-name`** — A value that the attacker names in full (github.head_ref): a comparison of whole values is true for the value of the attacker too, so the flaw of the rule (a comparison of a part) adds nothing; the if is no approval, and the job runs for the attacker as if the job had no if. Applies to all finding kinds of this rule. Registry status: `no-added-gain`.
- **`not-attacker-event`** — A comparison in a workflow that runs on push and on no privileged event: only those who can write to the repository push, and the credential premise assumes that no attacker has a credential that pushes (a workflow on pull_request is the undetected form pull-request). Applies to all finding kinds of this rule. Registry status: `no-added-gain`.
- **`pull-request`** — A job that runs only on pull_request, in one of two cases. In the first case, only the pull requests of the repository run the workflow: the author of a pull request can change the workflow itself, so the run of the job gives the author what the run has (read-only from a fork, or what a private repository sends to the runs of pull requests from forks: secrets, a token that writes) without the flaw of the rule, and the flaw of the rule adds nothing to what the author gets. In the second case, a ruleset of the organization or the enterprise runs the workflow on the pull requests of its other repositories (Require workflows to pass before merging, of GitHub Enterprise): the author of such a pull request cannot change the workflow, and whether the run has more than the pull_request workflow of the author would get (the token, secrets) is known from GitHub's documentation only, as no such run was observed; making a required check pass is outside the threat model of the rule. The workflow does not say which case holds, and the rule does not read which case holds. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.
- **`dispatch-actor`** — A comparison of the actor in a workflow that runs on workflow_dispatch: the actor of a run of workflow_dispatch is the holder of the credential that dispatches the workflow, so whether the name of the actor is a part of a name in the string depends on the account whose credential dispatches the workflow; the inputs, whose whole value the one who dispatches the workflow chooses, and the ref, a branch or a tag of the repository, add nothing to a comparison of a part, as the undetected forms chosen-name and writer-value of this rule say. Applies to all finding kinds of this rule. Registry status: `limitation`; decided by `dispatcher`.
- **`writer-value`** — A value only those who can write decide (github.ref on push). Applies to all finding kinds of this rule. Registry status: `no-added-gain`.
- **`base-branch-head`** — The repository of the head of a pull request (github.event.pull_request.head.repo.full_name) compared with a string by contains, startsWith or endsWith: the if also runs for a pull request from a branch of the same repository, whose head is the repository itself and whose name the string may be, and the rule cannot tell such a run from a run of a fork. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`account-id`** — The ID of an account compared with a string by contains, startsWith or endsWith (contains(github.event.comment.user.id, '4969'), contains('4969 1234', github.actor_id)): GitHub gives each account its number, and whether an attacker can get an account whose ID has the string as a part, or is a part of the string, is not known. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.
- **`script-label`** — A label that a workflow of the same repository adds from what an attacker wrote, with a token other than the GITHUB_TOKEN, by a script (gh pr edit --add-label, the labels endpoint of the REST API through gh api, addLabels of actions/github-script) or by an action other than actions/labeler: the label is on the pull request or the issue of the attacker, and the rule does not read the scripts and the actions that add labels. Applies to all finding kinds of this rule. Registry status: `todo`; requires `repo-file`.
- **`outside-bot-label`** — A label that a bot outside the repository adds, such as a bot that adds a label for a command in a comment: the settings of the bot are outside the repository, and the rule does not read whether the bot adds the label for a comment of any user. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.
- **`labeler-pull-request`** — Actions/labeler in a workflow on pull_request with a token other than the GITHUB_TOKEN: a run on the event pull_request for a pull request from a fork gets the secret of the token only when a private repository sends secrets to the runs of pull requests from forks (repo.fork-pr-secrets), and the rule does not read the workflows on pull_request that add labels. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.
- **`labeler-other-event`** — Actions/labeler in a workflow on an event that is not an event of a pull request (workflow_run, schedule), with the number of a pull request in pr-number: the step that finds the number of the pull request and gives the number to pr-number decides which pull request actions/labeler labels, and the rule does not read the step that finds the number. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`labeler-not-input`** — An execution of the linter on a list of files, not on the whole repository: the rule does not read the workflows that are not in the list, and so does not read a step of actions/labeler in a workflow that is not in the list. Applies to all finding kinds of this rule. Registry status: `todo`; requires `repo-file`.
- **`remote-callee`** — A job or a step inside a reusable workflow of another repository (uses: owner/repo/.github/workflows/&lt;file&gt;@&lt;ref&gt;) whose content the fact workflow.definition does not give. For every rule: a run that does not ask the fact (a run without --online and without the answer in --facts). For a quality rule, also: a run where the linter asked the fact and got no answer (an answer of unknown: the GitHub API did not give the file), and a call deeper than the 3 levels of reusable workflows that the linter reads, for which the linter does not ask the fact. The rule reads a reusable workflow of another repository only from the answer of workflow.definition. For a rule that is not a quality rule (a rule with a threat), the last two forms are the inconclusive kind remote-callee-unknown, not this form. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.

{{< /details >}}

### Inconclusive results

These places are surfaced as inconclusive. Review the place; when the declared uncertainty concerns an external fact, supplying it may resolve the result. `--accept` records a reviewed inconclusive result.

{{< details "1 declared inconclusive results" >}}

- **`remote-callee-unknown`** — A job that calls a reusable workflow of another repository, when the linter asked the fact workflow.definition for the reusable workflow and got no answer (the token that the linter uses cannot read the file, the file is larger than the limit, or the linter has used up the requests it may send to the GitHub API), or when the call is deeper than the 3 levels of reusable workflows that the linter reads, for which the linter does not ask the fact: the rule does not read the jobs and the steps of the reusable workflow. Registry status: `todo`; requires `fact`.

{{< /details >}}

### Known false-positive forms

A fact listed for a form can remove that finding when the answer rules out its consequence.

{{< details "10 declared known false-positive forms" >}}

- **`unmatchable-pattern`** — A label of the configuration of actions/labeler whose globs or regular expressions match no path or no branch name, such as the glob pages/** together with the negated glob !pages/**: the rule reads each glob and each regular expression as one that a pull request can match. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`labeled-actor-if`** — An if that compares the actor or the sender of the labeled run with a name or a type, such as github.event.sender.login == 'release-bot' or github.event.sender.type != 'Bot': the actor of a labeled run whose label actions/labeler adds is the account or the app of the token of actions/labeler, the linter does not know the name or the type of the actor, and the rule reads the if as one that the labeled run passes. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.
- **`labeler-skipped-need`** — A job whose if calls no status function, that runs actions/labeler or waits for the label that actions/labeler adds (on the activity type labeled, in the job itself or in a job of a reusable workflow that the job calls), and that depends through the needs key on a job whose if calls a status function (for example, if: always()), where the job whose if calls a status function depends through the needs key, directly or through other jobs, on a job that GitHub skips, or that fails, in the run on the pull request of the attacker. GitHub applies a failure or a skip to every job after the skipped or failed job in the chain of the needs key, also after the job whose if calls a status function, so GitHub skips the job that runs actions/labeler or waits for the label, and the step of actions/labeler in a skipped job adds no label. The rule reads the ifs of the chain of the needs key only up to the job whose if calls a status function, and reads the job that runs actions/labeler or waits for the label as a job that runs. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`labeler-other-user`** — A step of actions/labeler whose if is true only when a step before the step of actions/labeler has failed (for example, if: failure()), after a step that has no timeout-minutes and that runs the code of the pull request of the attacker as a user that is neither root nor the user of the shell of the step (for example, sudo -u nobody, or su nobody -c), where a failure of the code does not end the step (for example, the left of || true, or the condition of an if statement of the shell script). The code of the attacker runs as a user that is not the user of the shell of the step, so the code of the attacker cannot stop the shell of the step by a signal, and the step does not fail. The rule reads the step that runs the code of the attacker as a step that the attacker can make fail, so the rule reads the step of actions/labeler as a step that runs after a failure. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`label-combination`** — A label that actions/labeler adds only together with another label whose presence makes the if of the job false, such as a label blocked that the if excludes with !contains(github.event.pull_request.labels.*.name, 'blocked') and that actions/labeler adds on the same condition as the label that the job waits for; or a label that actions/labeler does not add, because the labels that actions/labeler would add together with the label are more than changed-files-labels-limit allows: the rule evaluates the if with the one label that the job waits for. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`fork-flag-review`** — A job on pull_request_review or pull_request_review_comment whose if: condition lets the job run only when the head repository of the pull request is a fork, such as a job whose if: condition is github.event.pull_request.head.repo.fork: on a pull request from a branch of the repository, the head repository is the repository itself, so in a repository that is not a fork the job runs only for a review of a pull request from a fork. The run of a review of a pull request from a fork has the secrets of the repository or a token that writes only where a private repository gives secrets or a token that writes to the runs of pull requests from forks (the undetected form fork-review). The rule does not read whether the repository that runs the workflow (not the head repository of the pull request) is a fork, and reports the job as if the job ran for a review of a pull request from a branch of the repository. Applies to: `unsound-contains.substring`. Registry status: `todo`; requires `fact`.
- **`callee`** — A reusable workflow or a composite action when all of the following are true: the rule does not know all of the callers of the reusable workflow or the composite action; every workflow that runs the reusable workflow or the composite action (directly, or through another reusable workflow or composite action) is a workflow in the same repository; and the rule would report no finding of the finding kind if the rule read the reusable workflow or the composite action only on the events on which the workflows in the same repository run the reusable workflow or the composite action (for example, every workflow that runs the reusable workflow or the composite action runs only on push). When the rule does not know all of the callers, the rule can read the reusable workflow or the composite action on every event (the worst case). For example, the rule does not know all of the callers when no caller is among the inputs; when the inputs are not the whole repository; for a composite action, when an input is excluded or cannot be read; when a caller names the reusable workflow or the composite action by a name of the form owner/repo/path@ref instead of by a ./ path, in which owner/repo is the repository that the --repo flag names, or is any repository when no --repo flag is given; when a step names the composite action by a ./ path, and either no checkout step runs before that step or the last checkout step before that step is not a plain checkout step (a plain checkout step has no ref input, no repository input and no path input); when a step inside a composite action names another composite action by a ./ path; or when the rule does not know all of the callers of a caller. Applies to all finding kinds of this rule. Registry status: `todo`; requires `repo-file`.
- **`pull-request-target-blocked`** — A workflow whose on has pull_request_target and no other event (no workflow_call event either), in a repository whose Actions policies block the runs of the workflow on pull_request_target (repo.pull-request-target-allowed false): an event policy that an administrator sets without pull_request_target among the allowed events, or the default policy that GitHub adds to a public repository without an applicable event policy, from the time when GitHub enforces the default policy on the repository. GitHub's documents say that GitHub evaluates the policies before a run, and that a run that a policy does not allow fails with an error. The documents do not say whether a job of such a run starts before the run fails; the rule assumes that no job of such a run starts. Applies to all finding kinds of this rule. Facts that can resolve this form: `repo.pull-request-target-allowed`.
- **`actions-policy`** — A run that the Actions policies of the repository block, in four cases where the rule does not take the policies into account. First, an event policy that blocks an event of the attackers other than pull_request_target (such as issue_comment) in a workflow whose on has that event: the rules ask a fact only for pull_request_target. Second, an actor rule that does not allow the account of the attacker (for example, an actor rule that allows only the repository roles with write access): repo.pull-request-target-allowed is one value for all the runs of a workflow file on pull_request_target, and an actor rule blocks a run by the account that starts the run, so the fact cannot tell what an actor rule blocks. Third, a workflow whose on has pull_request_target and another event: the rule does not ask repo.pull-request-target-allowed for such a workflow, because a run on the other event can reach the job. When the if of the job is false on the other event, so that the job runs only on pull_request_target, and a policy blocks pull_request_target, the finding is a false positive. Fourth, a reusable workflow (on workflow_call) or an action that only workflows on pull_request_target call: the rule asks repo.pull-request-target-allowed only of a workflow whose on has pull_request_target, not of the reusable workflow or the action, so a finding in the reusable workflow or the action is still reported when the policies block the runs of every caller. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.
- **`actions-not-allowed`** — A workflow whose run GitHub does not start, or a job that GitHub fails in the step "Set up job", because of the setting of allowed actions of GitHub (the fact repo.allowed-actions, which the quality rule allowed-actions reads): GitHub does not start a run of a workflow that has a uses, or that calls a reusable workflow that has a uses, that the setting does not allow, and fails a job before any step of the job runs when a step of a composite action that the job runs has a uses that the setting does not allow, or when the setting requires a full commit SHA and a step names an action by a tag or a branch. The harm that the finding reports happens only when GitHub runs the workflow or the job, and the rule does not read repo.allowed-actions. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.

{{< /details >}}

## Inspect this rule

With `sisakulint` on `PATH`:

```bash
sisakulint --explain unsound-contains
sisakulint --root . --rule unsound-contains --format json
sisakulint --examples=unsound-contains --html unsound-contains-examples.html
```

The first command prints the complete rule contract. The second runs only this rule on the current repository. The third renders the release’s embedded examples using each example’s own fact answers. When a repository fact is needed, supply `--repo owner/name` together with appropriate `--facts`, `--fact`, or `--online` options.

Preview the available fixes, including review fixes:

```bash
sisakulint --root . --rule unsound-contains --fix=review --dry-run
```

The fix check covers the selected rules. Run the full rule selection as well before relying on the change.

## Sources

- [Rule declaration and implementation, v0.4.2](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/rules/unsoundcontains.go).
- [Released finding fixtures](https://github.com/gh-intel/sisakulint/tree/v0.4.2/actions/rules/examples/true-positive/unsound-contains).
- [Released counterexample fixtures](https://github.com/gh-intel/sisakulint/tree/v0.4.2/actions/rules/examples/true-negative/unsound-contains).
- [Registry contract](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/lint/schema/registry-v0.json) and [rule selection](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/lint/defaultrun.go).
- [CLI and report behavior](https://github.com/gh-intel/sisakulint/blob/v0.4.2/README.md).
