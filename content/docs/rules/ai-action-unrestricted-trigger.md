---
title: "ai-action-unrestricted-trigger"
weight: 14
---

# `ai-action-unrestricted-trigger`

**Security rule**

A step of an action that runs an AI agent (claude-code-action, codex-action, claude-code's base-action, run-gemini-cli, ai-inference) lets an outsider who opens an issue, comments or reviews start the agent: an input opens the action's check of the actor, or the action has none.

This page follows the [Rule declaration](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/rules/aiactionunrestrictedtrigger.go) and its released registry. [All current rules and reference version]({{< ref "docs/rules/_index.md" >}}).

<!-- sisakulint-rule-lesson:start -->

## Understand the problem

An externally triggered workflow and the AI action inside it can have different admission checks. This rule asks whether a person who can open, comment on, or review an issue or pull request can get past the action's check and start the agent. Starting an agent consumes its configured access and API usage even when no general-purpose shell tool is enabled.

### Follow the example

In this example, `allowed_non_write_users: "*"` is combined with `github_token`. In the action behavior modeled by the release, that combination admits non-writers. The prompt contains an issue number; the title is not directly interpolated, but it can reach the agent when the agent reads the issue. Admission and prompt exposure are separate questions.

The following YAML is an analysis example adapted from the released fixtures. Its action references, sample files, and supplied facts illustrate the rule; they are not a deployment recipe.

```yaml
on:
  issues:
    types: [opened]
jobs:
  triage:
    runs-on: ubuntu-latest
    permissions: {issues: write}
    steps:
      - uses: anthropics/claude-code-action@v1
        with:
          anthropic_api_key: ${{ secrets.ANTHROPIC_API_KEY }}
          github_token: ${{ secrets.GITHUB_TOKEN }}
          allowed_non_write_users: "*"
          prompt: "Triage issue #${{ github.event.issue.number }}"
```

### Change the relevant boundary

Restrict the set of admitted users to the people the task requires. The comparison is the release's boundary test: without `github_token`, this action does not apply `allowed_non_write_users` and keeps its writer check. Do not treat deleting an authentication input as a universal fix for AI actions; use the actual admission mechanism of the action and version you deploy, and verify that authorized users can still perform the task.

```yaml
on:
  issues:
    types: [opened]
jobs:
  triage:
    runs-on: ubuntu-latest
    steps:
      - uses: anthropics/claude-code-action@v1
        with:
          anthropic_api_key: ${{ secrets.ANTHROPIC_API_KEY }}
          allowed_non_write_users: "*"
```

### Read the result in context

An unrestricted trigger does not by itself show arbitrary command execution. That consequence depends on tools, sandbox, token permissions, and exposed secrets. Conversely, a maintainer-only trigger can still read attacker-authored text, as the prompt-injection rule demonstrates.

| Input | Selected-rule result | Exit status |
|---|---|---|
| Problem example | `ai-action-unrestricted-trigger.any-user` (1 confirmed) | `1` |
| Comparison example | No finding from this selected rule | `0` |

These results were reproduced with the official **v0.4.2** binary, selecting only this rule and using the corresponding fixture facts. No workflow command was executed. A zero result for the comparison is scoped to this rule and these facts; other rules can still report findings. Quality findings do not set security exit bits.

[Problem source](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/rules/examples/true-positive/ai-action-unrestricted-trigger/any-user.yml) · [Problem facts](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/rules/examples/true-positive/ai-action-unrestricted-trigger/any-user.facts.json) · [Comparison source](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/rules/examples/true-negative/ai-action-unrestricted-trigger/any-user.yml) · [Comparison facts](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/rules/examples/true-negative/ai-action-unrestricted-trigger/any-user.facts.json). The sources retain the fixture authors’ situation and expected-behavior notes. The displayed comparisons include focused editorial changes where a test counterexample alone would not provide a useful remedy.

To inspect the problem fixture, save its source and fact file in one directory and run:

```bash
sisakulint --root . --rule ai-action-unrestricted-trigger \
  --facts any-user.facts.json \
  any-user.yml
```

**Related checks:** [ai-action-prompt-injection]({{< ref "docs/rules/ai-action-prompt-injection.md" >}}) · [ai-action-excessive-tools]({{< ref "docs/rules/ai-action-excessive-tools.md" >}}) · [dangerous-triggers]({{< ref "docs/rules/dangerous-triggers.md" >}}).

<!-- sisakulint-rule-lesson:end -->

## Scope and selection

| Property | Behavior |
|---|---|
| Rule ID | `ai-action-unrestricted-trigger` |
| Inputs | workflow files, action metadata files (`action.yml` / `action.yaml`) |
| Default selection | `always` |
| Maximum severity | `high`; individual finding kinds are listed below |

Runs in the default selection unless `--skip-rule` excludes it.

Severity belongs to the finding kind. Certainty is separate: a finding can be `confirmed` or depend on an unanswered fact (`conditional`); a place that the rule cannot decide is reported as `inconclusive`. See [reading results]({{< ref "docs/rules/_index.md" >}}#reading-results).

**Expected state:** The agent starts only for those who can write to the repository, or only on what no attacker wrote: the action's check of the actor, with the users and bots it lets in listed, or the step on events whose payload has nothing an attacker wrote, with a prompt that reads no input of workflow_dispatch.

## Findings and remedies

The detection text below is the release registry’s template. Braced names stand for report arguments; it is not an example of scan output.

### `ai-action-unrestricted-trigger.any-user`

**Severity:** `high`.

```text
{input} of {action} is '{gate_value}', which lets anyone start the agent
```

**Consequence:** Anyone who opens an issue or comments starts the agent with the run's token and the agent's API key, and the prompt they write steers it.

**Remedy:** List the users who may start the agent, not '*' nor a value that is the run's actor, or leave the input out so that only those who can write start it.

**Facts used by this finding kind:** `repo.pull-request-target-allowed`.

[Finding fixture](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/rules/examples/true-positive/ai-action-unrestricted-trigger/any-user.yml) · [Counterexample fixture](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/rules/examples/true-negative/ai-action-unrestricted-trigger/any-user.yml).

### `ai-action-unrestricted-trigger.labeler-token-owner`

**Severity:** `high`.

```text
the job of {action} runs on pull_request_target on labeled, and actions/labeler in {labeler} is configured to add the label that the job waits for to the pull request of an attacker, with the token of an account; the actor of the labeled run is the account of the token, and the account has write access to the repository, so {action} starts the agent for the run: {action} checks no actor, or {action} checks the actor and lets in an account that has write access
```

**Consequence:** An attacker who opens a pull request from a fork starts the agent with no person approving the run; the agent reads the pull request that the attacker wrote, and the agent has the GITHUB_TOKEN of the labeled run and the API key of the agent.

**Remedy:** Give actions/labeler the GITHUB_TOKEN, as a label that the GITHUB_TOKEN adds starts no workflow run; or start the agent only on a label that a person adds, a label that no workflow of the repository adds.

**Facts used by this finding kind:** `repo.pull-request-target-allowed`.

### `ai-action-unrestricted-trigger.any-bot`

**Severity:** `high`.

```text
allowed_bots of {action} is '{gate_value}', which lets any bot start the agent
```

**Consequence:** A GitHub App anyone makes opens an issue or comments on a public repository, and its bot starts the agent with a prompt it writes, past the check of the actor.

**Remedy:** List the bots you trust in allowed_bots, not '*' nor a value that is the run's actor, or leave it out.

**Facts used by this finding kind:** `repo.public`, `repo.pull-request-target-allowed`.

[Finding fixture](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/rules/examples/true-positive/ai-action-unrestricted-trigger/any-bot.yml) · [Counterexample fixture](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/rules/examples/true-negative/ai-action-unrestricted-trigger/any-bot.yml).

### `ai-action-unrestricted-trigger.unchecked`

**Severity:** `high`.

```text
{action} checks no actor, and the step runs on an event an outsider triggers
```

**Consequence:** Anyone who opens an issue or comments starts the agent with the run's token and its API key.

**Remedy:** Limit who starts the agent: run the agent only on events whose payload has nothing an attacker wrote, with a fixed prompt (workflow_dispatch, whose payload the one who dispatches the workflow writes only in the inputs, with a prompt that reads no input), on a label that a maintainer adds, check the actor in the job's if, or use claude-code-action, which checks the actor of the run. The check of the actor does not check the author of the text that the agent reads: the issue that a maintainer labels may still have text that the attacker wrote, so do not put such text in the prompt; ai-action-prompt-injection reports such text.

**Facts used by this finding kind:** `repo.pull-request-target-allowed`.

[Finding fixture](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/rules/examples/true-positive/ai-action-unrestricted-trigger/unchecked.yml) · [Counterexample fixture](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/rules/examples/true-negative/ai-action-unrestricted-trigger/unchecked.yml).

## Automatic fixes

This rule declares **no automatic fix**. Follow the remedy for the finding and review the workflow’s behavior after changing it.

## Coverage and uncertainty

These declarations are part of the rule, not exceptions to ignore. An undetected form produces no finding of the stated kind. An inconclusive result identifies a place the analysis could not decide. A false-positive form describes a known case where the reported consequence does not occur.

### Undetected forms

The registry explains why each form does not produce the finding kinds listed. `no-added-gain` concerns this rule’s threat; it is not a general safe-workflow verdict. Forms marked `todo` or `limitation` can still have the reported consequence.

{{< details "14 declared undetected forms" >}}

- **`app-commit-event`** — A value of the payload of status, check_suite or check_run, such as the message of the commit (commit.commit.message of status, check_suite.head_commit.message of check_suite), when an app outside GitHub Actions, such as an outside CI, makes a commit status or a check run for a commit whose message an attacker writes: the run of status, check_suite or check_run starts on the default branch with the commit in the payload, and the actor of the run is the app. This rule reads a run of a privileged event only in two cases, as the attacker run table says: the attacker is the actor of the run, or another person (such as a maintainer) acts on what the attacker wrote, and the act starts the run. The attacker run table has no rows of a run whose actor is an app. The rule also does not read a value of the payload of deployment_status, because the rule does not read deployment_status as an event that an attacker starts. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`fork-review`** — A job on pull_request_review or pull_request_review_comment that runs only for a pull request from a fork, such as a job whose if: condition is github.event.pull_request.head.repo.full_name != github.repository: the run of a review that the attacker writes on the pull request of another person from a fork has the secrets of the repository or a token that writes only where a private repository gives secrets or a token that writes to the runs of pull requests from forks (repo.fork-pr-secrets, repo.fork-pr-write-tokens). The rule does not read the facts repo.fork-pr-secrets and repo.fork-pr-write-tokens for the runs of a review, and does not count the run of a review of a pull request from a fork as a run of the attacker. When the attacker opened the pull request from a fork, a review of that pull request gives the attacker nothing more than the pull request itself gives: the run takes the workflow of the merge commit of the pull request (GitHub's documentation gives refs/pull/&lt;n&gt;/merge as the ref of the run of a review), and the attacker can change that workflow in the pull request. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.
- **`labeler-app-bot`** — A label that actions/labeler adds to the pull request of an attacker with the token of a GitHub App that a step of the run makes (actions/create-github-app-token, tibdex/github-app-token): the actor of the labeled run is the bot of the app, and the rule reports no labeled run whose label the token of an app adds, even on a step whose action lets the bot start the agent (allowed_bots that names the bot, or an action that checks no actor). Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`other-agent-action`** — An action that runs an AI agent and is not in the linter's table of the actions that run an AI agent, such as a wrapper action in another repository. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.
- **`remote-composite`** — A step that runs an AI agent in a composite action of another repository, when action.definition has no answer for the action (a run without --online and without the answer in --facts): the rule reads the steps of a composite action of another repository only from the answer. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.
- **`not-actor`** — A run the attacker does not trigger as its actor, such as a maintainer's comment on the attacker's issue, other than a labeled run that a label of actions/labeler starts on the pull request of the attacker (the kind labeler-token-owner): the action checks the actor, and the actor is not the attacker. Applies to all finding kinds of this rule. Registry status: `no-added-gain`.
- **`listed-users`** — Allowed_non_write_users or allow-users that lists users, or a ${{ }} whose value is not the login of an outsider, such as github.repository_owner: the action lets in only the users that the author of the workflow listed. Applies to all finding kinds of this rule. Registry status: `no-added-gain`.
- **`bot-before-agent-check`** — Claude-code-action before v1.0.30, whose agent mode let any bot in without allowed_bots: the version is not read. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.
- **`script-label`** — A label that a workflow of the same repository adds from what an attacker wrote, with a token other than the GITHUB_TOKEN, by a script (gh pr edit --add-label, the labels endpoint of the REST API through gh api, addLabels of actions/github-script) or by an action other than actions/labeler: the label is on the pull request or the issue of the attacker, and the rule does not read the scripts and the actions that add labels. Applies to all finding kinds of this rule. Registry status: `todo`; requires `repo-file`.
- **`outside-bot-label`** — A label that a bot outside the repository adds, such as a bot that adds a label for a command in a comment: the settings of the bot are outside the repository, and the rule does not read whether the bot adds the label for a comment of any user. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.
- **`labeler-pull-request`** — Actions/labeler in a workflow on pull_request with a token other than the GITHUB_TOKEN: a run on the event pull_request for a pull request from a fork gets the secret of the token only when a private repository sends secrets to the runs of pull requests from forks (repo.fork-pr-secrets), and the rule does not read the workflows on pull_request that add labels. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.
- **`labeler-other-event`** — Actions/labeler in a workflow on an event that is not an event of a pull request (workflow_run, schedule), with the number of a pull request in pr-number: the step that finds the number of the pull request and gives the number to pr-number decides which pull request actions/labeler labels, and the rule does not read the step that finds the number. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`labeler-not-input`** — An execution of the linter on a list of files, not on the whole repository: the rule does not read the workflows that are not in the list, and so does not read a step of actions/labeler in a workflow that is not in the list. Applies to all finding kinds of this rule. Registry status: `todo`; requires `repo-file`.
- **`remote-callee`** — A job or a step inside a reusable workflow of another repository (uses: owner/repo/.github/workflows/&lt;file&gt;@&lt;ref&gt;) whose content the fact workflow.definition does not give. For every rule: a run that does not ask the fact (a run without --online and without the answer in --facts). For a quality rule, also: a run where the linter asked the fact and got no answer (an answer of unknown: the GitHub API did not give the file), and a call deeper than the 3 levels of reusable workflows that the linter reads, for which the linter does not ask the fact. The rule reads a reusable workflow of another repository only from the answer of workflow.definition. For a rule that is not a quality rule (a rule with a threat), the last two forms are the inconclusive kind remote-callee-unknown, not this form. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.

{{< /details >}}

### Inconclusive results

These places are surfaced as inconclusive. Review the place; when the declared uncertainty concerns an external fact, supplying it may resolve the result. `--accept` records a reviewed inconclusive result.

{{< details "8 declared inconclusive results" >}}

- **`remote-unknown`** — An action of another repository that a step uses, which runs on a privileged event that an attacker triggers, whose action.definition was asked and has no answer (the archive is larger than the limit, the run has used up the requests it may send to the GitHub API, the token cannot read the repository, or the action is deeper than the 4 levels of actions the linter reads): whether a step of the action runs an AI agent is not known. Registry status: `todo`; requires `fact`.
- **`archive-substituted`** — A step that runs an AI agent in a composite action of another repository whose action.yml (or action.yaml) in the archive the runner downloads is unlike its blob (export-subst): placeholders such as %d and %(describe) take the names of refs created after the commit, so the step the runner runs may differ from the one the linter read. Registry status: `limitation`; decided by `run-time`.
- **`gate-expr`** — Allowed_non_write_users, allowed_bots, allow-users or the whole with is a ${{ }} whose value, in a run the attacker triggers, is not decided. Registry status: `todo`; requires `same-file`.
- **`label-paths`** — A job on pull_request_target with the activity type labeled, where the run of the job starts when a workflow of the repository of the job adds a label to the pull request of an attacker by running actions/labeler with a token other than the GITHUB_TOKEN (a label that a step adds with a token other than the GITHUB_TOKEN starts a run with the activity type labeled), where actions/labeler adds the label only when every file that the pull request changes matches globs of the configuration of actions/labeler: the rule does not read whether the job runs code from the files under the globs. Registry status: `todo`; requires `same-file`.
- **`label-base-branch`** — A job on pull_request_target with the activity type labeled, where the run of the job starts when a workflow of the repository of the job adds a label to the pull request of an attacker by running actions/labeler with a token other than the GITHUB_TOKEN (a label that a step adds with a token other than the GITHUB_TOKEN starts a run with the activity type labeled), where actions/labeler adds the label only when the name of the base branch of the pull request matches the configuration of actions/labeler: the attacker chooses the base branch among the branches of the repository, and the linter does not know the branches of the repository. Registry status: `todo`; requires `fact`.
- **`label-set`** — A job on pull_request_target with the activity type labeled, where the run of the job starts when a workflow of the repository of the job adds a label to the pull request of an attacker by running actions/labeler with a token other than the GITHUB_TOKEN (a label that a step adds with a token other than the GITHUB_TOKEN starts a run with the activity type labeled), where the if of the job requires both the label that starts the run and another label, and one run of actions/labeler adds both labels: GitHub's documents do not say, and the authors of the rule did not observe, whether the labels of the pull request in the payload of the labeled run include the other label. Registry status: `todo`; requires `fact`.
- **`labeler-unknown`** — A job on pull_request_target with the activity type labeled, where the run of the job starts when a workflow of the repository of the job adds a label to the pull request of an attacker by running actions/labeler with a token other than the GITHUB_TOKEN (a label that a step adds with a token other than the GITHUB_TOKEN starts a run with the activity type labeled), where the linter does not know at least one of the following: the release of actions/labeler; the path or the syntax of the configuration of actions/labeler; the pull request that actions/labeler labels; the source of the token of actions/labeler; whether a step of actions/checkout before the step of actions/labeler checks out the code of the pull request of the attacker; whether the step of actions/checkout runs; whether the step of actions/checkout fails and stops the job; when the if of the step of actions/labeler is true only when a step that runs before the step of actions/labeler, in the job that runs actions/labeler, has failed or the run of the workflow that runs actions/labeler is cancelled (for example, if: failure()), whether the attacker can make a step that runs before the step of actions/labeler fail, or can make the run of the workflow that runs actions/labeler cancelled; when the if of the job that runs actions/labeler, or the if of a job that the job that runs actions/labeler depends on through the needs key (directly or through other jobs), is true only when a job that the job with the if depends on through the needs key has not succeeded or the run of the workflow that runs actions/labeler is cancelled (for example, if: failure()), whether the attacker can make a job that the job with the if depends on through the needs key fail, be skipped, or be cancelled, or can make the run of the workflow that runs actions/labeler cancelled; or, when the step of actions/labeler has an if that runs the step of actions/labeler only in a cancelled run, such as cancelled(), whether the attacker can make the run of the workflow that runs actions/labeler cancelled. Registry status: `todo`; requires `same-file`.
- **`remote-callee-unknown`** — A job that calls a reusable workflow of another repository, when the linter asked the fact workflow.definition for the reusable workflow and got no answer (the token that the linter uses cannot read the file, the file is larger than the limit, or the linter has used up the requests it may send to the GitHub API), or when the call is deeper than the 3 levels of reusable workflows that the linter reads, for which the linter does not ask the fact: the rule does not read the jobs and the steps of the reusable workflow. Registry status: `todo`; requires `fact`.

{{< /details >}}

### Known false-positive forms

A fact listed for a form can remove that finding when the answer rules out its consequence.

{{< details "12 declared known false-positive forms" >}}

- **`fork-flag-review`** — A job on pull_request_review or pull_request_review_comment whose if: condition lets the job run only when the head repository of the pull request is a fork, such as a job whose if: condition is github.event.pull_request.head.repo.fork: on a pull request from a branch of the repository, the head repository is the repository itself, so in a repository that is not a fork the job runs only for a review of a pull request from a fork. The run of a review of a pull request from a fork has the secrets of the repository or a token that writes only where a private repository gives secrets or a token that writes to the runs of pull requests from forks (the undetected form fork-review). The rule does not read whether the repository that runs the workflow (not the head repository of the pull request) is a fork, and reports the job as if the job ran for a review of a pull request from a branch of the repository. Applies to: `ai-action-unrestricted-trigger.any-user`. Registry status: `todo`; requires `fact`.
- **`app-token-secret`** — A secret that actions/labeler uses as the input repo-token, where a workflow of the repository other than the workflow that runs actions/labeler keeps writing a new installation access token of a GitHub App to the secret, such as a workflow on schedule that makes the installation access token with actions/create-github-app-token and writes the installation access token to the secret with the GitHub REST API (gh secret set): the actor of the labeled run is the bot of the GitHub App, not the account of a person, and an agent action that checks the actor refuses the bot, such as claude-code-action whose input allowed_bots is not set or does not name the bot, so the agent action does not start the agent; the rule assumes that the secret that actions/labeler uses as the input repo-token holds the token of an account, and does not read the workflow that writes the secret. Applies to: `ai-action-unrestricted-trigger.labeler-token-owner`. Registry status: `todo`; requires `repo-file`.
- **`old-version`** — A version of the action without the input, which it ignores: claude-code-action before v1.0.6 has no allowed_non_write_users. Applies to: `ai-action-unrestricted-trigger.any-user`. Registry status: `todo`; requires `fact`.
- **`unmatchable-pattern`** — A label of the configuration of actions/labeler whose globs or regular expressions match no path or no branch name, such as the glob pages/** together with the negated glob !pages/**: the rule reads each glob and each regular expression as one that a pull request can match. Applies to: `ai-action-unrestricted-trigger.labeler-token-owner`. Registry status: `todo`; requires `same-file`.
- **`labeled-actor-if`** — An if that compares the actor or the sender of the labeled run with a name or a type, such as github.event.sender.login == 'release-bot' or github.event.sender.type != 'Bot': the actor of a labeled run whose label actions/labeler adds is the account or the app of the token of actions/labeler, the linter does not know the name or the type of the actor, and the rule reads the if as one that the labeled run passes. Applies to: `ai-action-unrestricted-trigger.labeler-token-owner`. Registry status: `todo`; requires `fact`.
- **`labeler-skipped-need`** — A job whose if calls no status function, that runs actions/labeler or waits for the label that actions/labeler adds (on the activity type labeled, in the job itself or in a job of a reusable workflow that the job calls), and that depends through the needs key on a job whose if calls a status function (for example, if: always()), where the job whose if calls a status function depends through the needs key, directly or through other jobs, on a job that GitHub skips, or that fails, in the run on the pull request of the attacker. GitHub applies a failure or a skip to every job after the skipped or failed job in the chain of the needs key, also after the job whose if calls a status function, so GitHub skips the job that runs actions/labeler or waits for the label, and the step of actions/labeler in a skipped job adds no label. The rule reads the ifs of the chain of the needs key only up to the job whose if calls a status function, and reads the job that runs actions/labeler or waits for the label as a job that runs. Applies to: `ai-action-unrestricted-trigger.labeler-token-owner`. Registry status: `todo`; requires `same-file`.
- **`labeler-other-user`** — A step of actions/labeler whose if is true only when a step before the step of actions/labeler has failed (for example, if: failure()), after a step that has no timeout-minutes and that runs the code of the pull request of the attacker as a user that is neither root nor the user of the shell of the step (for example, sudo -u nobody, or su nobody -c), where a failure of the code does not end the step (for example, the left of || true, or the condition of an if statement of the shell script). The code of the attacker runs as a user that is not the user of the shell of the step, so the code of the attacker cannot stop the shell of the step by a signal, and the step does not fail. The rule reads the step that runs the code of the attacker as a step that the attacker can make fail, so the rule reads the step of actions/labeler as a step that runs after a failure. Applies to: `ai-action-unrestricted-trigger.labeler-token-owner`. Registry status: `todo`; requires `same-file`.
- **`label-combination`** — A label that actions/labeler adds only together with another label whose presence makes the if of the job false, such as a label blocked that the if excludes with !contains(github.event.pull_request.labels.*.name, 'blocked') and that actions/labeler adds on the same condition as the label that the job waits for; or a label that actions/labeler does not add, because the labels that actions/labeler would add together with the label are more than changed-files-labels-limit allows: the rule evaluates the if with the one label that the job waits for. Applies to: `ai-action-unrestricted-trigger.labeler-token-owner`. Registry status: `todo`; requires `same-file`.
- **`callee`** — A reusable workflow or a composite action when all of the following are true: the rule does not know all of the callers of the reusable workflow or the composite action; every workflow that runs the reusable workflow or the composite action (directly, or through another reusable workflow or composite action) is a workflow in the same repository; and the rule would report no finding of the finding kind if the rule read the reusable workflow or the composite action only on the events on which the workflows in the same repository run the reusable workflow or the composite action (for example, every workflow that runs the reusable workflow or the composite action runs only on push). When the rule does not know all of the callers, the rule can read the reusable workflow or the composite action on every event (the worst case). For example, the rule does not know all of the callers when no caller is among the inputs; when the inputs are not the whole repository; for a composite action, when an input is excluded or cannot be read; when a caller names the reusable workflow or the composite action by a name of the form owner/repo/path@ref instead of by a ./ path, in which owner/repo is the repository that the --repo flag names, or is any repository when no --repo flag is given; when a step names the composite action by a ./ path, and either no checkout step runs before that step or the last checkout step before that step is not a plain checkout step (a plain checkout step has no ref input, no repository input and no path input); when a step inside a composite action names another composite action by a ./ path; or when the rule does not know all of the callers of a caller. Applies to all finding kinds of this rule. Registry status: `todo`; requires `repo-file`.
- **`pull-request-target-blocked`** — A workflow whose on has pull_request_target and no other event (no workflow_call event either), in a repository whose Actions policies block the runs of the workflow on pull_request_target (repo.pull-request-target-allowed false): an event policy that an administrator sets without pull_request_target among the allowed events, or the default policy that GitHub adds to a public repository without an applicable event policy, from the time when GitHub enforces the default policy on the repository. GitHub's documents say that GitHub evaluates the policies before a run, and that a run that a policy does not allow fails with an error. The documents do not say whether a job of such a run starts before the run fails; the rule assumes that no job of such a run starts. Applies to all finding kinds of this rule. Facts that can resolve this form: `repo.pull-request-target-allowed`.
- **`actions-policy`** — A run that the Actions policies of the repository block, in four cases where the rule does not take the policies into account. First, an event policy that blocks an event of the attackers other than pull_request_target (such as issue_comment) in a workflow whose on has that event: the rules ask a fact only for pull_request_target. Second, an actor rule that does not allow the account of the attacker (for example, an actor rule that allows only the repository roles with write access): repo.pull-request-target-allowed is one value for all the runs of a workflow file on pull_request_target, and an actor rule blocks a run by the account that starts the run, so the fact cannot tell what an actor rule blocks. Third, a workflow whose on has pull_request_target and another event: the rule does not ask repo.pull-request-target-allowed for such a workflow, because a run on the other event can reach the job. When the if of the job is false on the other event, so that the job runs only on pull_request_target, and a policy blocks pull_request_target, the finding is a false positive. Fourth, a reusable workflow (on workflow_call) or an action that only workflows on pull_request_target call: the rule asks repo.pull-request-target-allowed only of a workflow whose on has pull_request_target, not of the reusable workflow or the action, so a finding in the reusable workflow or the action is still reported when the policies block the runs of every caller. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.
- **`actions-not-allowed`** — A workflow whose run GitHub does not start, or a job that GitHub fails in the step "Set up job", because of the setting of allowed actions of GitHub (the fact repo.allowed-actions, which the quality rule allowed-actions reads): GitHub does not start a run of a workflow that has a uses, or that calls a reusable workflow that has a uses, that the setting does not allow, and fails a job before any step of the job runs when a step of a composite action that the job runs has a uses that the setting does not allow, or when the setting requires a full commit SHA and a step names an action by a tag or a branch. The harm that the finding reports happens only when GitHub runs the workflow or the job, and the rule does not read repo.allowed-actions. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.

{{< /details >}}

## Inspect this rule

With `sisakulint` on `PATH`:

```bash
sisakulint --explain ai-action-unrestricted-trigger
sisakulint --root . --rule ai-action-unrestricted-trigger --format json
sisakulint --examples=ai-action-unrestricted-trigger --html ai-action-unrestricted-trigger-examples.html
```

The first command prints the complete rule contract. The second runs only this rule on the current repository. The third renders the release’s embedded examples using each example’s own fact answers. When a repository fact is needed, supply `--repo owner/name` together with appropriate `--facts`, `--fact`, or `--online` options.

## Sources

- [Rule declaration and implementation, v0.4.2](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/rules/aiactionunrestrictedtrigger.go).
- [Released finding fixtures](https://github.com/gh-intel/sisakulint/tree/v0.4.2/actions/rules/examples/true-positive/ai-action-unrestricted-trigger).
- [Released counterexample fixtures](https://github.com/gh-intel/sisakulint/tree/v0.4.2/actions/rules/examples/true-negative/ai-action-unrestricted-trigger).
- [Registry contract](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/lint/schema/registry-v0.json) and [rule selection](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/lint/defaultrun.go).
- [CLI and report behavior](https://github.com/gh-intel/sisakulint/blob/v0.4.2/README.md).
