---
title: "ai-action-prompt-injection"
weight: 13
---

# `ai-action-prompt-injection`

**Security rule**

A value an attacker writes reaches an AI agent as text: a ${{ }} in an input the action writes into the agent's prompt, or a ${{ }} in the env of the step, in the env of the job or in the env of the workflow, which the agent reads, on a run that gets past the action's check of the actor.

This page follows the [Rule declaration](https://github.com/gh-intel/sisakulint/blob/v0.4.5/actions/rules/aiactionpromptinjection.go) and its released registry. [All current rules and reference version]({{< ref "docs/rules/_index.md" >}}).

<!-- sisakulint-rule-lesson:start -->

## Understand the problem

A permission check on the person starting an agent does not establish the trustworthiness of the text it reads. A maintainer can label an issue written by somebody else. The event actor is trusted for admission, while the issue title and body remain attacker-controlled data that can be interpreted as instructions by the agent.

### Follow the example

The example listens to both `opened` and `labeled`. On an outsider's initial open, the action may reject the actor. When a maintainer adds a label, the actor check can pass and the same outsider-written title is inserted into the prompt. The unsafe relationship is the combination of reachable attacker text and an admitted run, not the mere existence of `${{ }}` in any AI prompt.

The following YAML is an analysis example adapted from the released fixtures. Its action references, sample files, and supplied facts illustrate the rule; they are not a deployment recipe.

```yaml
on:
  issues:
    types: [opened, labeled]
jobs:
  triage:
    runs-on: ubuntu-latest
    steps:
      - uses: anthropics/claude-code-action@v1
        with:
          anthropic_api_key: ${{ secrets.ANTHROPIC_API_KEY }}
          prompt: "Triage this issue: ${{ github.event.issue.title }}"
```

### Change the relevant boundary

The comparison removes the `labeled` entry so that this specific fixture has no maintainer-triggered path past the action's actor check for an outsider's issue. If maintainer-triggered triage is required, retain that feature deliberately and constrain what an agent exposed to untrusted text can do. Treat issue text as untrusted throughout; adding a sentence telling the model to ignore malicious instructions is not an execution boundary.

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
          prompt: "Triage this issue: ${{ github.event.issue.title }}"
```

### Read the result in context

This rule models recognized prompt and environment inputs, along with action-specific admission checks. It does not simulate model behavior or guarantee that a prompt rewrite prevents injection. Tool restrictions and sandbox controls determine what following the text would allow.

| Input | Selected-rule result | Exit status |
|---|---|---|
| Problem example | `ai-action-prompt-injection.prompt` (1 confirmed) | `1` |
| Comparison example | No finding from this selected rule | `0` |

These results were reproduced with the official **v0.4.5** binary, selecting only this rule and using the corresponding fixture facts. No workflow command was executed. A zero result for the comparison is scoped to this rule and these facts; other rules can still report findings. Quality findings do not set security exit bits.

[Problem source](https://github.com/gh-intel/sisakulint/blob/v0.4.5/actions/rules/examples/true-positive/ai-action-prompt-injection/prompt.yml) · [Problem facts](https://github.com/gh-intel/sisakulint/blob/v0.4.5/actions/rules/examples/true-positive/ai-action-prompt-injection/prompt.facts.json) · [Comparison source](https://github.com/gh-intel/sisakulint/blob/v0.4.5/actions/rules/examples/true-negative/ai-action-prompt-injection/prompt.yml) · [Comparison facts](https://github.com/gh-intel/sisakulint/blob/v0.4.5/actions/rules/examples/true-negative/ai-action-prompt-injection/prompt.facts.json). The sources retain the fixture authors’ situation and expected-behavior notes. The displayed comparisons include focused editorial changes where a test counterexample alone would not provide a useful remedy.

To inspect the problem fixture, save its source and fact file in one directory and run:

```bash
sisakulint --root . --rule ai-action-prompt-injection \
  --facts prompt.facts.json \
  prompt.yml
```

**Related checks:** [ai-action-unrestricted-trigger]({{< ref "docs/rules/ai-action-unrestricted-trigger.md" >}}) · [ai-action-excessive-tools]({{< ref "docs/rules/ai-action-excessive-tools.md" >}}) · [ai-action-unsafe-sandbox]({{< ref "docs/rules/ai-action-unsafe-sandbox.md" >}}).

<!-- sisakulint-rule-lesson:end -->

## Scope and selection

| Property | Behavior |
|---|---|
| Rule ID | `ai-action-prompt-injection` |
| Inputs | workflow files, action metadata files (`action.yml` / `action.yaml`) |
| Default selection | `always` |
| Maximum severity | `high`; individual finding kinds are listed below |

Runs in the default selection unless `--skip-rule` excludes it.

Severity belongs to the finding kind. Certainty is separate: a finding can be `confirmed` or depend on an unanswered fact (`conditional`); a place that the rule cannot decide is reported as `inconclusive`. See [reading results]({{< ref "docs/rules/_index.md" >}}#reading-results).

**Expected state:** What an attacker writes does not reach the agent: the step runs only on events whose payload holds only what those who can write wrote and inputs of workflow_dispatch that the prompt does not read, or the agent is given the number of an issue and not its text.

## Findings and remedies

The detection text below is the release registry’s template. Braced names stand for report arguments; it is not an example of scan output.

### `ai-action-prompt-injection.prompt`

**Severity:** `high`.

```text
{expr_ref} in {input} of {action} puts what an attacker wrote into the agent's prompt
```

**Consequence:** The attacker's text steers the agent over the workflow's prompt: it runs what the step lets it run, with the run's token and the agent's API key, and writes what it is told to.

**Remedy:** Keep what an attacker writes out of the agent: run it only on events whose payload holds only what those who can write wrote, give it the number of the issue and not its text, and allow it only the tools the task needs; moving the value into env does not help, as the agent reads it there.

**Facts used by this finding kind:** `repo.public`, `repo.pull-request-target-allowed`.

[Finding fixture](https://github.com/gh-intel/sisakulint/blob/v0.4.5/actions/rules/examples/true-positive/ai-action-prompt-injection/prompt.yml) · [Counterexample fixture](https://github.com/gh-intel/sisakulint/blob/v0.4.5/actions/rules/examples/true-negative/ai-action-prompt-injection/prompt.yml).

### `ai-action-prompt-injection.env`

**Severity:** `high`.

```text
{expr_ref} in env {env} of {action} gives the agent what an attacker wrote
```

**Consequence:** The agent reads the env through its tools, as the workflow means it to, and the attacker's text in it steers the agent with the run's token and its API key.

**Remedy:** Keep what an attacker writes out of the agent: run it only on events whose payload holds only what those who can write wrote, and allow it only the tools the task needs.

**Facts used by this finding kind:** `repo.public`, `repo.pull-request-target-allowed`.

[Finding fixture](https://github.com/gh-intel/sisakulint/blob/v0.4.5/actions/rules/examples/true-positive/ai-action-prompt-injection/env.yml) · [Counterexample fixture](https://github.com/gh-intel/sisakulint/blob/v0.4.5/actions/rules/examples/true-negative/ai-action-prompt-injection/env.yml).

## Automatic fixes

This rule declares **no automatic fix**. Follow the remedy for the finding and review the workflow’s behavior after changing it.

## Coverage and uncertainty

These declarations are part of the rule, not exceptions to ignore. An undetected form produces no finding of the stated kind. An inconclusive result identifies a place the analysis could not decide. A false-positive form describes a known case where the reported consequence does not occur.

### Undetected forms

The registry explains why each form does not produce the finding kinds listed. `no-added-gain` concerns this rule’s threat; it is not a general safe-workflow verdict. Forms marked `todo` or `limitation` can still have the reported consequence.

{{< details "22 declared undetected forms" >}}

- **`fork-review`** — A job on pull_request_review or pull_request_review_comment that runs only for a pull request from a fork, such as a job whose if: condition is github.event.pull_request.head.repo.full_name != github.repository: the run of a review that the attacker writes on the pull request of another person from a fork has the secrets of the repository or a token that writes only where a private repository gives secrets or a token that writes to the runs of pull requests from forks (repo.fork-pr-secrets, repo.fork-pr-write-tokens). The rule does not read the facts repo.fork-pr-secrets and repo.fork-pr-write-tokens for the runs of a review, and does not count the run of a review of a pull request from a fork as a run of the attacker. When the attacker opened the pull request from a fork, a review of that pull request gives the attacker nothing more than the pull request itself gives: the run takes the workflow of the merge commit of the pull request (GitHub's documentation gives refs/pull/&lt;n&gt;/merge as the ref of the run of a review), and the attacker can change that workflow in the pull request. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.
- **`repository-dispatch`** — A value of the client_payload of repository_dispatch (github.event.client_payload): only a credential with write access to the permission Contents of the repository can send repository_dispatch, and the credential premise assumes that no attacker holds such a credential; the sender chooses the whole client_payload. Applies to all finding kinds of this rule. Registry status: `no-added-gain`.
- **`app-commit-event`** — A value of the payload of status, check_suite or check_run, such as the message of the commit (commit.commit.message of status, check_suite.head_commit.message of check_suite), when an app outside GitHub Actions, such as an outside CI, makes a commit status or a check run for a commit whose message an attacker writes: the run of status, check_suite or check_run starts on the default branch with the commit in the payload, and the actor of the run is the app. This rule reads a run of a privileged event only in two cases, as the attacker run table says: the attacker is the actor of the run, or another person (such as a maintainer) acts on what the attacker wrote, and the act starts the run. The attacker run table has no rows of a run whose actor is an app. The rule also does not read a value of the payload of deployment_status, because the rule does not read deployment_status as an event that an attacker starts. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`dispatch-relay`** — A workflow on an event of an attacker that puts a value the attacker writes into the client_payload of a repository_dispatch that the workflow sends (gh api with client_payload to the endpoint dispatches, peter-evans/repository-dispatch), and a workflow on repository_dispatch that uses the value: the flaw is in the workflow that sends the repository_dispatch, and the rule does not read what a workflow sends to another workflow. Applies to all finding kinds of this rule. Registry status: `todo`; requires `repo-file`.
- **`dispatch-input-call`** — An input of workflow_dispatch that a caller of the same repository passes, as an input of the call (under the key with: of the calling job or step), to a reusable workflow or a composite action, which uses the input as a value: the one who dispatches the caller chooses the value, and the rule reads the events of a called workflow or action from the table of the callers, and does not follow the value of an input of workflow_dispatch that the caller gives. Applies to all finding kinds of this rule. Registry status: `todo`; requires `repo-file`.
- **`dispatch-derived`** — A value that an env or the output of a step makes from an input of workflow_dispatch, in a job that runs only on workflow_dispatch (env: REF: refs/pull/${{ inputs.pr }}/head; the output of gh pr view with the input pr), used as the ref of a checkout, the run that a download takes (the input run-id of actions/download-artifact), the key or the path of the cache, or a prompt: the one who dispatches the workflow chooses the value too, and the rule reports only an input of workflow_dispatch that the value refers to directly (input-dispatch). Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`job-env-composite`** — A value that an attacker writes, which the workflow puts in the env of the job or in the env of the workflow, where the job runs a composite action, in the same repository or in another repository, and a step of the composite action runs the agent: the process of the agent also gets the env of the job and the env of the workflow, but the rule reads only the env of the step of the composite action. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`windows-label-other-os`** — A value that an attacker writes in the env of the job or in the env of the workflow, in a job whose runs-on has the label windows, or has only labels of GitHub-hosted Windows runners (such as windows-latest), when the env of the step or the env of the job also has a variable whose name is the same as the name of the variable that holds the attacker's value except for upper and lower case (for example, body: fixed text in the env of the step, and BODY: ${{ github.event.issue.body }} in the env of the job), and when the runner that runs the job is a Linux runner or a macOS runner that has the label windows or the label windows-latest as a custom label (a self-hosted runner that is made without the default labels may have such a custom label). The rule reads the runs-on as a Windows runner, and a Windows runner ignores upper and lower case when the Windows runner compares the names of variables, so the rule reads the variable of the nearer env as the variable that replaces the variable that holds the attacker's value. A Linux runner and a macOS runner keep upper and lower case distinct, so on the Linux runner or on the macOS runner both variables reach the agent. Applies to all finding kinds of this rule. Registry status: `limitation`; decided by `run-time`.
- **`action-fetches`** — What the action fetches itself into the prompt: claude-code-action's tag mode (no prompt input) puts the title, the body and the comments of the issue or the pull request in it. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`agent-reads`** — What the agent reads through its tools on its own, such as gh issue view: the prompt and the agent decide it. Applies to all finding kinds of this rule. Registry status: `limitation`; decided by `run-time`.
- **`other-agent-action`** — An action that runs an AI agent and is not in the linter's table of the actions that run an AI agent, such as a wrapper action in another repository. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.
- **`remote-composite`** — A step that runs an AI agent in a composite action of another repository, when action.definition has no answer for the action (a run without --online and without the answer in --facts): the rule reads the steps of a composite action of another repository only from the answer. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.
- **`prompt-file`** — An input that names a file of the prompt (prompt_file, prompt-file, system-prompt-file, file_input): what the file holds is not read. Applies to all finding kinds of this rule. Registry status: `todo`; requires `repo-file`.
- **`args-value`** — A value an attacker writes in claude_args: the value of --system-prompt or --append-system-prompt is a prompt, and another flag it adds may allow tools; ai-action-excessive-tools reports it. Applies to all finding kinds of this rule. Registry status: `other-rule`.
- **`whole-with`** — A with or an env of the step, or an env of the job or of the workflow, that is one whole ${{ }}, when no value that reaches the agent is outside that ${{ }}. The rule does not know which inputs the action gets and the values of those inputs, or the names and the values of the variables of the env that is one whole ${{ }}, so the rule does not know the values that reach the agent. An env that is one whole ${{ }} may also set a variable with the same name as a variable of an outer env (the env of the job and the env of the workflow are outer envs of an env of the step; the env of the workflow is the outer env of an env of the job), and the variable of the inner env replaces the variable of the outer env, so the rule does not count the values of the outer envs of an env that is one whole ${{ }} either. The form where a value outside the whole ${{ }} of the with, such as a value in an env of the step, reaches the agent, and the rule does not know whom the gate lets in, is gate-expr. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`merged-commit`** — A value an attacker writes on push or merge_group, such as the message of their commit a maintainer merged: the run's actor is the maintainer, whom a check of the actor lets in, but the rule reads the events of the attacker run table, which has no rows of them. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`wiki-title`** — A value an attacker writes only on gollum, the title of a wiki page. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.
- **`old-cli-env`** — An env of run-gemini-cli whose name gemini-cli drops from its tools now, which an older version of the CLI, pinned by gemini_cli_version, passes. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.
- **`pull-request`** — A job that runs only on pull_request, in one of two cases. In the first case, only the pull requests of the repository run the workflow: the author of a pull request can change the workflow itself, so the run of the job gives the author what the run has (read-only from a fork, or what a private repository sends to the runs of pull requests from forks: secrets, a token that writes) without the flaw of the rule, and the flaw of the rule adds nothing to what the author gets. In the second case, a ruleset of the organization or the enterprise runs the workflow on the pull requests of its other repositories (Require workflows to pass before merging, of GitHub Enterprise): the author of such a pull request cannot change the workflow, and whether the run has more than the pull_request workflow of the author would get (the token, secrets) is known from GitHub's documentation only, as no such run was observed; making a required check pass is outside the threat model of the rule. The workflow does not say which case holds, and the rule does not read which case holds. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.
- **`merged-pusher`** — A value that the author of a pull request writes in the profile of the account of the author (the profile name, the public email of the profile), in github.event.pull_request.merged_by of a merged pull request, or in github.event.pusher of the push that GitHub makes when GitHub merges a pull request by a rebase, by auto-merge or from a merge queue: the rule reads merged_by and the pusher as the account that merged or pushed, and the account that merged or pushed holds a credential that can merge or push; whether GitHub sets merged_by of a merged pull request, or the pusher of the push that GitHub makes when GitHub merges a pull request by a rebase, by auto-merge or from a merge queue, to the account of the author of the merged pull request was not checked. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.
- **`remote-callee`** — A job or a step inside a reusable workflow of another repository (uses: owner/repo/.github/workflows/&lt;file&gt;@&lt;ref&gt;) whose content the fact workflow.definition does not give. For every rule: a run that does not ask the fact (a run without --online and without the answer in --facts). For a quality rule, also: a run where the linter asked the fact and got no answer (an answer of unknown: the GitHub API did not give the file), and a call deeper than the 3 levels of reusable workflows that the linter reads, for which the linter does not ask the fact. The rule reads a reusable workflow of another repository only from the answer of workflow.definition. For a rule that is not a quality rule (a rule with a threat), the last two forms are the inconclusive kind remote-callee-unknown, not this form. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.
- **`remote-caller`** — A reusable workflow or a composite action that a caller in another repository runs (uses: owner/repo/path@ref): the caller runs it with its own event, its own token, its own secrets and its own with values, which the linter does not read, so the rule reads the callee only through the callers that are among the inputs and through the worst case of the events. Applies to all finding kinds of this rule. Registry status: `limitation`; decided by `remote-caller`.

{{< /details >}}

### Inconclusive results

These places are surfaced as inconclusive. Review the place; when the declared uncertainty concerns an external fact, supplying it may resolve the result. `--accept` records a reviewed inconclusive result.

{{< details "6 declared inconclusive results" >}}

- **`remote-unknown`** — An action of another repository that a step uses, which runs on a privileged event that an attacker triggers, whose action.definition was asked and has no answer (the archive is larger than the limit, the run has used up the requests it may send to the GitHub API, the token cannot read the repository, or the action is deeper than the 4 levels of actions the linter reads): whether a step of the action runs an AI agent is not known. Registry status: `todo`; requires `fact`.
- **`archive-substituted`** — A step that runs an AI agent in a composite action of another repository whose action.yml (or action.yaml) in the archive the runner downloads is unlike its blob (export-subst): placeholders such as %d and %(describe) take the names of refs created after the commit, so the step the runner runs may differ from the one the linter read. Registry status: `limitation`; decided by `run-time`.
- **`value-unknown`** — A value whose ${{ }} is not analyzed: the output of a step or a job, an input of a reusable workflow or a composite action, a matrix, an env the workflow does not set. Registry status: `todo`; requires `same-file`, `repo-file`, `fact`.
- **`input-dispatch`** — A value that reaches the agent with a ${{ }} that refers to an input of workflow_dispatch (inputs, github.event.inputs), on a step that can run on workflow_dispatch: whoever dispatches the workflow chooses the value of the input. A credential whose only write access is to the permission Actions can dispatch the workflow, and the credential premise keeps the holder of such a credential as a possible attacker; the linter does not know whether such a credential exists or who holds it. The rule reports the value in a job with an environment that has required reviewers too, where a required reviewer of the environment can stop the run. The rule does not read the check of the actor for such a run: the one who dispatches the workflow uses a credential of the one who dispatches, the actor of the run is the holder of that credential, and the check of the actor admits the run when that holder passes the check. Registry status: `limitation`; decided by `dispatcher`.
- **`gate-expr`** — A value that reaches the agent only in a run the attacker triggers, where allowed_non_write_users, allow-users or the whole with is a ${{ }} whose value in that run is not decided: the value that reaches the agent is known (when the whole with is a ${{ }}, that value is outside the with, such as in an env of the step), and whom the gate lets in is not known (whole-with is the form where no value that reaches the agent is outside the whole ${{ }}). Registry status: `todo`; requires `same-file`.
- **`remote-callee-unknown`** — A job that calls a reusable workflow of another repository, when the linter asked the fact workflow.definition for the reusable workflow and got no answer (the token that the linter uses cannot read the file, the file is larger than the limit, or the linter has used up the requests it may send to the GitHub API), or when the call is deeper than the 3 levels of reusable workflows that the linter reads, for which the linter does not ask the fact: the rule does not read the jobs and the steps of the reusable workflow. Registry status: `todo`; requires `fact`.

{{< /details >}}

### Known false-positive forms

A fact listed for a form can remove that finding when the answer rules out its consequence.

{{< details "14 declared known false-positive forms" >}}

- **`fork-flag-review`** — A job on pull_request_review or pull_request_review_comment whose if: condition lets the job run only when the head repository of the pull request is a fork, such as a job whose if: condition is github.event.pull_request.head.repo.fork: on a pull request from a branch of the repository, the head repository is the repository itself, so in a repository that is not a fork the job runs only for a review of a pull request from a fork. The run of a review of a pull request from a fork has the secrets of the repository or a token that writes only where a private repository gives secrets or a token that writes to the runs of pull requests from forks (the undetected form fork-review). The rule does not read whether the repository that runs the workflow (not the head repository of the pull request) is a fork, and reports the job as if the job ran for a review of a pull request from a branch of the repository. Applies to: `ai-action-prompt-injection.prompt`. Registry status: `todo`; requires `fact`.
- **`unknown-os-case`** — A value that an attacker writes in the env of the job or in the env of the workflow, in a job whose runs-on does not decide the OS of the runner (for example, a runs-on that is a ${{ }} of a matrix, or the labels of a self-hosted runner without the label windows), when the env of the step or the env of the job also has a variable whose name is the same as the name of the variable that holds the attacker's value except for upper and lower case (for example, body: fixed text in the env of the step, and BODY: ${{ github.event.issue.body }} in the env of the job). A Windows runner ignores upper and lower case when the Windows runner compares the names of variables, so on a Windows runner the variable in the env of the step replaces the variable in the env of the job, the variable in the env of the job replaces the variable in the env of the workflow, and the attacker's value does not reach the agent. A Linux runner and a macOS runner keep upper and lower case distinct, so on a Linux runner and on a macOS runner both variables reach the agent. The rule ignores upper and lower case only in a job whose runs-on decides a Windows runner. Applies to: `ai-action-prompt-injection.env`. Registry status: `todo`; requires `same-file`.
- **`github-env-write`** — A value that an attacker writes in the env of the job or in the env of the workflow, when a step before the step of the agent writes to $GITHUB_ENV, in every run, a value that is not the attacker's value under the name of the variable that holds the attacker's value (on a Windows runner, also under a name that is the same except for upper and lower case). A variable that a step writes to $GITHUB_ENV replaces the variable of the same name in the env of the job and in the env of the workflow for the steps after the step that writes, so the attacker's value does not reach the agent. The rule does not read a write to $GITHUB_ENV as a write that replaces a variable of the env of the job or of the env of the workflow, because whether the write happens in every run depends on the if of the step, the branches of the run and the steps before, which the rule does not read in full. Applies to: `ai-action-prompt-injection.env`. Registry status: `todo`; requires `same-file`.
- **`no-env-tool`** — An env of the step, of the job or of the workflow, where the agent of the step has no tool to read the env: ai-inference without copilot-allow-tools, claude-code-action's tag mode, which allows no shell but git. Applies to: `ai-action-prompt-injection.env`. Registry status: `todo`; requires `same-file`.
- **`indirect-value`** — A value through an env or an input (${{ env.X }}, ${{ inputs.x }}) that is the attacker's only in their own run, such as the body of a comment, read as theirs in a maintainer's run too, past a closed gate. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`writer-string`** — A string only those who can write to the repository, or moderate or administer its organization, set, which the webhook schema leaves free and the table reads as arbitrary, such as the name of a label (https://docs.github.com/en/issues/using-labels-and-milestones-to-track-work/managing-labels), the reason a comment is hidden (https://docs.github.com/en/communities/moderating-comments-and-conversations/managing-disruptive-comments), the name of an issue field or of its option (https://docs.github.com/en/issues/tracking-your-work-with-issues/using-issues/managing-issue-fields-in-your-organization). Applies to all finding kinds of this rule. Registry status: `todo`; requires `table`.
- **`if-unnarrowed`** — A value that an if compares with strings that the workflow writes in the if (strings compared by == with the value and joined by ||, or the strings of contains(fromJSON('[...]'), value)), where each string has only ASCII letters, digits, spaces, -, _, . and /, does not start with -, and has no - right after a space, where the rule reports the value although the if limits the value to those strings, because the rule does not read the if in one of three forms. (1) A reusable workflow or a composite action gets the value through an input, and the if of a caller that the rule does not read compares the value: a job of another repository that calls the reusable workflow, a job of the repository whose file is not read in the run (paths without the file of the caller and without --read-all), or a step that calls the composite action. The rule reads the if of a calling job of the repository whose file it reads. The rule reports the value in the file of the reusable workflow or the composite action. The value is harmless when the if of every caller of that file, inside and outside the repository, compares the value. (2) The if compares the value under one name, and the script writes the value under another name: for example, the if compares env.BODY, which the env of the step sets to ${{ github.event.comment.body }}, and the script writes ${{ github.event.comment.body }}; or the if compares ${{ github.head_ref }}, and the script writes ${{ github.event.pull_request.head.ref }}. The value is harmless when the two names hold the same value in the step; the rule does not check that the two names hold the same value. (3) The if of a step that uses an action compares a value that the with or the env of the same step holds. At the start of the job, the runner runs the pre step of each action from another repository whose action.yml has runs.pre, under the condition runs.pre-if of that action.yml and not under the if of the step. For the pre step, the runner evaluates the with and the env of the step, and the code of the pre step may read the inputs. The runner runs no pre step of a local action (./). The value is harmless when the action has no pre step, or when the code of the pre step does not read the value. In each form, the value is harmless only where the case of the letters does not change what the value names (the undetected form if-compared). Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`callers-unknown`** — A reusable workflow or a composite action when all of the following are true: the rule does not know all of the callers of the reusable workflow or the composite action; every workflow that runs the reusable workflow or the composite action (directly, or through another reusable workflow or composite action) is a workflow in the same repository; and the rule would report no finding of the finding kind if the rule read the reusable workflow or the composite action only on the events on which the workflows in the same repository run the reusable workflow or the composite action (for example, every workflow that runs the reusable workflow or the composite action runs only on push). When the rule does not know all of the callers, the rule can read the reusable workflow or the composite action on every event (the worst case). For example, the rule does not know all of the callers when no caller is among the inputs; when the inputs are not the whole repository; for a composite action, when an input is excluded or cannot be read; when a caller names the reusable workflow or the composite action by a name of the form owner/repo/path@ref instead of by a ./ path, in which owner/repo is the repository that the --repo flag names, or is any repository when no --repo flag is given; when a step names the composite action by a ./ path, and either no checkout step runs before that step or the last checkout step before that step is not a plain checkout step (a plain checkout step has no ref input, no repository input and no path input); when a step inside a composite action names another composite action by a ./ path; or when the rule does not know all of the callers of a caller. Applies to all finding kinds of this rule. Registry status: `todo`; requires `repo-file`.
- **`pull-request-target-blocked`** — A workflow whose on has pull_request_target and no other event (no workflow_call event either), in a repository whose Actions policies block the runs of the workflow on pull_request_target (repo.pull-request-target-allowed false): an event policy that an administrator sets without pull_request_target among the allowed events, or the default policy that GitHub adds to a public repository without an applicable event policy, from the time when GitHub enforces the default policy on the repository. GitHub's documents say that GitHub evaluates the policies before a run, and that a run that a policy does not allow fails with an error. The documents do not say whether a job of such a run starts before the run fails; the rule assumes that no job of such a run starts. Applies to all finding kinds of this rule. Facts that can resolve this form: `repo.pull-request-target-allowed` (the answer `false` removes the finding).
- **`actions-policy`** — A run that the Actions policies of the repository block, in four cases where the rule does not take the policies into account. First, an event policy that blocks an event of the attackers other than pull_request_target (such as issue_comment) in a workflow whose on has that event: the rules ask a fact only for pull_request_target. Second, an actor rule that does not allow the account of the attacker (for example, an actor rule that allows only the repository roles with write access): repo.pull-request-target-allowed is one value for all the runs of a workflow file on pull_request_target, and an actor rule blocks a run by the account that starts the run, so the fact cannot tell what an actor rule blocks. Third, a workflow whose on has pull_request_target and another event: the rule does not ask repo.pull-request-target-allowed for such a workflow, because a run on the other event can reach the job. When the if of the job is false on the other event, so that the job runs only on pull_request_target, and a policy blocks pull_request_target, the finding is a false positive. Fourth, a reusable workflow (on workflow_call) or an action that only workflows on pull_request_target call: the rule asks repo.pull-request-target-allowed only of a workflow whose on has pull_request_target, not of the reusable workflow or the action, so a finding in the reusable workflow or the action is still reported when the policies block the runs of every caller. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.
- **`actions-not-allowed`** — A workflow whose run GitHub does not start, or a job that GitHub fails in the step "Set up job", because of the setting of allowed actions of GitHub (the fact repo.allowed-actions, which the quality rule allowed-actions reads): GitHub does not start a run of a workflow that has a uses, or that calls a reusable workflow that has a uses, that the setting does not allow, and fails a job before any step of the job runs when a step of a composite action that the job runs has a uses that the setting does not allow, or when the setting requires a full commit SHA and a step names an action by a tag or a branch. The harm that the finding reports happens only when GitHub runs the workflow or the job, and the rule does not read repo.allowed-actions. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.
- **`refused-actor`** — A job or a step whose if lets in only the workflow runs whose actor is a bot (such as github.actor == 'dependabot[bot]'), where the step of claude-code-action has no input allowed_bots: the rule does not know the actor of a workflow run that an account other than the account of the attacker starts, such as the workflow run that starts when a maintainer adds a label to the issue of the attacker, so the rule reads the if as an if that may let in the workflow run that the account other than the account of the attacker starts, and reads the check of claude-code-action that the actor of the workflow run is a human as a check that lets in the workflow run that the account other than the account of the attacker starts. claude-code-action checks that the actor of each workflow run is a human, and claude-code-action stops in a workflow run whose actor is a bot that the input allowed_bots does not list (https://github.com/anthropics/claude-code-action/blob/6fed3ca145920b639991cb756090506e1bcaf515/src/github/validation/actor.ts), so the agent starts in no workflow run that the if lets in. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`fork-pull-request`** — A job that runs only for a pull request from a fork (pull_request, pull_request_review or pull_request_review_comment, with an if that compares github.event.pull_request.head.repo.fork with true, or github.event.pull_request.head.repo.full_name with github.repository), in a repository that is not a fork, in a run of the linter that adds variables-writer or secrets-writer: the rule reads each value of vars and secrets as a value that the attacker writes in every workflow run of the event; the workflow run for a pull request from a fork has no secret except GITHUB_TOKEN, and the GITHUB_TOKEN of such a workflow run only reads, unless the settings of a private repository send secrets, or a GITHUB_TOKEN with write access, to the workflow runs for pull requests from forks (the facts repo.fork-pr-secrets and repo.fork-pr-write-tokens), and the attacker who writes a variable or a secret gets nothing from the job that the author of the pull request does not get from the code of the pull request. A job with no such if, in a repository where every pull request comes from a fork, is a false positive in the same way. The linter reads a workflow run for a pull request from a fork and a workflow run for a pull request from a branch of the repository in the same way. A fix: the linter splits the workflow runs of the three events into the runs for a pull request from a fork and the runs for a pull request from a branch of the repository, reads the comparisons of the if with the fork in each, and counts a run for a pull request from a fork only when the facts repo.fork-pr-secrets or repo.fork-pr-write-tokens say that the run gets secrets or a GITHUB_TOKEN with write access. A job with no such if keeps the runs for a pull request from a branch of the repository, and the finding stays. A fact of the rulesets of the repository (a ruleset with the rule Restrict creations on every branch and no actor that may bypass the ruleset) could say that no new branch, and so no pull request from a new branch, can be made, and remove a part of the false positives of a job with no such if; the actors that may bypass a ruleset, the branches made before the ruleset and the names of branches outside the patterns of the ruleset remain. The fix is not observed on GitHub. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`, `fact`; reported when adding `variables-writer`, `secrets-writer`.
- **`refused-actor-value-run`** — In a run of the linter that adds variables-writer or secrets-writer, a job or a step in which a value of vars or secrets reaches the agent, and whose if lets in only the workflow runs whose actor is a bot (such as github.actor == 'dependabot[bot]'), where the step of claude-code-action has no input allowed_bots: claude-code-action stops in a workflow run whose actor is a bot that the input allowed_bots does not list (https://github.com/anthropics/claude-code-action/blob/6fed3ca145920b639991cb756090506e1bcaf515/src/github/validation/actor.ts). The rule evaluates the if with the values of github.event_name and github.event.action only, and reads every other value in the if as unknown; then the rule reads every workflow run of an event on which the if is not false by the values of github.event_name and github.event.action alone as a workflow run that an account with write access to the repository starts and that the checks of claude-code-action let in. On GitHub, the if lets in only the workflow runs whose actor is a bot, and claude-code-action stops in each of those workflow runs because the step that uses claude-code-action has no input allowed_bots, so the agent starts in no workflow run that the if lets in. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`; reported when adding `variables-writer`, `secrets-writer`.

{{< /details >}}

## Inspect this rule

With `sisakulint` on `PATH`:

```bash
sisakulint --explain ai-action-prompt-injection
sisakulint --root . --rule ai-action-prompt-injection --format json
sisakulint --examples=ai-action-prompt-injection --html ai-action-prompt-injection-examples.html
```

The first command prints the complete rule contract. The second runs only this rule on the current repository. The third renders the release’s embedded examples using each example’s own fact answers. When a repository fact is needed, supply `--repo owner/name` together with appropriate `--facts`, `--fact`, or `--online` options.

## Sources

- [Rule declaration and implementation, v0.4.5](https://github.com/gh-intel/sisakulint/blob/v0.4.5/actions/rules/aiactionpromptinjection.go).
- [Released finding fixtures](https://github.com/gh-intel/sisakulint/tree/v0.4.5/actions/rules/examples/true-positive/ai-action-prompt-injection).
- [Released counterexample fixtures](https://github.com/gh-intel/sisakulint/tree/v0.4.5/actions/rules/examples/true-negative/ai-action-prompt-injection).
- [Registry contract](https://github.com/gh-intel/sisakulint/blob/v0.4.5/actions/lint/schema/registry-v0.json) and [rule selection](https://github.com/gh-intel/sisakulint/blob/v0.4.5/actions/lint/defaultrun.go).
- [CLI and report behavior](https://github.com/gh-intel/sisakulint/blob/v0.4.5/README.md).
