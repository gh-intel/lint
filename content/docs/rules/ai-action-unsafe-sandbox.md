---
title: "ai-action-unsafe-sandbox"
weight: 15
---

# `ai-action-unsafe-sandbox`

**Security rule**

A setting of an action that runs an AI agent takes a layer of its sandbox off: the limits on the commands it runs (claude's bypassPermissions, codex's danger-full-access), or the privileges of its process (codex's safety-strategy unsafe), so that nothing holds back an agent an attacker's text steers.

This page follows the [Rule declaration](https://github.com/gh-intel/sisakulint/blob/v0.4.5/actions/rules/aiactionunsafesandbox.go) and its released registry. [All current rules and reference version]({{< ref "docs/rules/_index.md" >}}).

<!-- sisakulint-rule-lesson:start -->

## Understand the problem

Tool availability and process isolation protect different boundaries. A command tool may be useful for a task while the sandbox limits which files and network destinations that command can reach. Disabling those limits gives an agent that follows attacker text access beyond the working tree. This rule also distinguishes command restrictions from process-privilege settings.

### Follow the example

The example explicitly sets `sandbox: danger-full-access` for codex-action. If untrusted issue content reaches an admitted agent and steers its command execution, that setting removes the command sandbox boundary modeled by the rule. The report concerns this configuration choice; it does not claim that a prompt injection succeeded in a live run.

The following YAML is an analysis example adapted from the released fixtures. Its action references, sample files, and supplied facts illustrate the rule; they are not a deployment recipe.

```yaml
on:
  issues:
    types: [opened]
jobs:
  triage:
    runs-on: ubuntu-latest
    steps:
      - uses: openai/codex-action@v1
        with:
          openai-api-key: ${{ secrets.OPENAI_API_KEY }}
          prompt: "Answer issue #${{ github.event.issue.number }}"
          sandbox: danger-full-access
```

### Change the relevant boundary

Retain a sandbox appropriate to the task. The comparison uses `workspace-write`, the narrower setting represented by the released fixture. Check the deployed action's settings before relying on a particular filesystem or network boundary. Also review `safety-strategy` and action-specific permission-bypass options, rather than assuming all sandbox controls are interchangeable.

```yaml
on:
  issues:
    types: [opened]
jobs:
  triage:
    runs-on: ubuntu-latest
    steps:
      - uses: openai/codex-action@v1
        with:
          openai-api-key: ${{ secrets.OPENAI_API_KEY }}
          prompt: "Answer issue #${{ github.event.issue.number }}"
          sandbox: workspace-write
```

### Read the result in context

Workspace-write still permits workspace edits. A later workflow step that runs those edits can execute outside the agent's restrictions, which is why execution order has its own rule. A sandbox setting is also not a substitute for limiting the secrets intentionally given to the agent.

| Input | Selected-rule result | Exit status |
|---|---|---|
| Problem example | `ai-action-unsafe-sandbox.commands` (1 confirmed) | `1` |
| Comparison example | No finding from this selected rule | `0` |

These results were reproduced with the official **v0.4.5** binary, selecting only this rule and using the corresponding fixture facts. No workflow command was executed. A zero result for the comparison is scoped to this rule and these facts; other rules can still report findings. Quality findings do not set security exit bits.

[Problem source](https://github.com/gh-intel/sisakulint/blob/v0.4.5/actions/rules/examples/true-positive/ai-action-unsafe-sandbox/commands.yml) · [Problem facts](https://github.com/gh-intel/sisakulint/blob/v0.4.5/actions/rules/examples/true-positive/ai-action-unsafe-sandbox/commands.facts.json) · [Comparison source](https://github.com/gh-intel/sisakulint/blob/v0.4.5/actions/rules/examples/true-negative/ai-action-unsafe-sandbox/commands.yml) · [Comparison facts](https://github.com/gh-intel/sisakulint/blob/v0.4.5/actions/rules/examples/true-negative/ai-action-unsafe-sandbox/commands.facts.json). The sources retain the fixture authors’ situation and expected-behavior notes. The displayed comparisons include focused editorial changes where a test counterexample alone would not provide a useful remedy.

To inspect the problem fixture, save its source and fact file in one directory and run:

```bash
sisakulint --root . --rule ai-action-unsafe-sandbox \
  --facts commands.facts.json \
  commands.yml
```

**Related checks:** [ai-action-execution-order]({{< ref "docs/rules/ai-action-execution-order.md" >}}) · [ai-action-excessive-tools]({{< ref "docs/rules/ai-action-excessive-tools.md" >}}) · [ai-action-prompt-injection]({{< ref "docs/rules/ai-action-prompt-injection.md" >}}).

<!-- sisakulint-rule-lesson:end -->

## Scope and selection

| Property | Behavior |
|---|---|
| Rule ID | `ai-action-unsafe-sandbox` |
| Inputs | workflow files, action metadata files (`action.yml` / `action.yaml`) |
| Default selection | `always` |
| Maximum severity | `high`; individual finding kinds are listed below |

Runs in the default selection unless `--skip-rule` excludes it.

Severity belongs to the finding kind. Certainty is separate: a finding can be `confirmed` or depend on an unanswered fact (`conditional`); a place that the rule cannot decide is reported as `inconclusive`. See [reading results]({{< ref "docs/rules/_index.md" >}}#reading-results).

**Expected state:** The agent keeps its sandbox and its checks of permissions, and runs without sudo.

## Findings and remedies

The detection text below is the release registry’s template. Braced names stand for report arguments; it is not an example of scan output.

### `ai-action-unsafe-sandbox.commands`

**Severity:** `high`.

```text
{value} in {input} of {action} lets the agent run any command
```

**Consequence:** An agent that text an attacker wrote steers runs any command on the runner, with the network: it reads and sends out the token and the secrets of the step.

**Remedy:** Keep the sandbox (codex: workspace-write or read-only) and the checks of permissions (claude: allowedTools for what the task needs).

**Facts used by this finding kind:** `repo.pull-request-target-allowed`, `repo.fork-pr-app-checks`, `repo.merge-commit-app-checks`.

[Finding fixture](https://github.com/gh-intel/sisakulint/blob/v0.4.5/actions/rules/examples/true-positive/ai-action-unsafe-sandbox/commands.yml) · [Counterexample fixture](https://github.com/gh-intel/sisakulint/blob/v0.4.5/actions/rules/examples/true-negative/ai-action-unsafe-sandbox/commands.yml).

### `ai-action-unsafe-sandbox.privileges`

**Severity:** `high`.

```text
{input} {value} of {action} leaves the agent its sudo
```

**Consequence:** An agent that text an attacker wrote steers reads the API key from memory with sudo and prints it, and the steps after it keep sudo.

**Remedy:** Use safety-strategy drop-sudo or unprivileged-user.

**Facts used by this finding kind:** `repo.pull-request-target-allowed`, `repo.fork-pr-app-checks`, `repo.merge-commit-app-checks`.

[Finding fixture](https://github.com/gh-intel/sisakulint/blob/v0.4.5/actions/rules/examples/true-positive/ai-action-unsafe-sandbox/privileges.yml) · [Counterexample fixture](https://github.com/gh-intel/sisakulint/blob/v0.4.5/actions/rules/examples/true-negative/ai-action-unsafe-sandbox/privileges.yml).

## Automatic fixes

This rule declares **no automatic fix**. Follow the remedy for the finding and review the workflow’s behavior after changing it.

## Coverage and uncertainty

These declarations are part of the rule, not exceptions to ignore. An undetected form produces no finding of the stated kind. An inconclusive result identifies a place the analysis could not decide. A false-positive form describes a known case where the reported consequence does not occur.

### Undetected forms

The registry explains why each form does not produce the finding kinds listed. `no-added-gain` concerns this rule’s threat; it is not a general safe-workflow verdict. Forms marked `todo` or `limitation` can still have the reported consequence.

{{< details "11 declared undetected forms" >}}

- **`job-env-composite`** — In a run of the linter that adds variables-writer or secrets-writer, a value of vars or secrets, which the workflow puts in the env of the job or in the env of the workflow, where the job runs a composite action, in the same repository or in another repository, and a step of the composite action runs the agent: the process of the agent also gets the env of the job and the env of the workflow, but the rule reads only the env of the step of the composite action. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`windows-label-other-os`** — In a run of the linter that adds variables-writer or secrets-writer, a value of vars or secrets that the workflow writes in the env of the job or in the env of the workflow, in a job whose runs-on has the label windows, or has only labels of GitHub-hosted Windows runners (such as windows-latest), when the env of the step or the env of the job also has a variable whose name is the same as the name of the variable that holds the attacker's value except for upper and lower case (for example, guide: fixed text in the env of the step, and GUIDE: ${{ vars.GUIDE }} in the env of the job), and when the runner that runs the job is a Linux runner or a macOS runner that has the label windows or the label windows-latest as a custom label (a self-hosted runner that is made without the default labels may have such a custom label). The rule reads the runs-on as a Windows runner, and a Windows runner ignores upper and lower case when the Windows runner compares the names of variables, so the rule reads the variable of the nearer env as the variable that replaces the variable that holds the attacker's value. A Linux runner and a macOS runner keep upper and lower case distinct, so on the Linux runner or on the macOS runner both variables reach the agent. Applies to all finding kinds of this rule. Registry status: `limitation`; decided by `run-time`.
- **`whole-env`** — In a run of the linter that adds variables-writer or secrets-writer, a value of vars or secrets in an env that is one whole ${{ }} (an env of the step, an env of the job or an env of the workflow), or in an outer env of an env that is one whole ${{ }} (the env of the job and the env of the workflow are outer envs of an env of the step; the env of the workflow is the outer env of an env of the job). The names and the values of the variables of an env that is one whole ${{ }} are not known, and the env that is one whole ${{ }} may set a variable with the same name as a variable of an outer env, and the variable that the env that is one whole ${{ }} sets then replaces the variable of the outer env, so the rule counts neither the values of the whole ${{ }} nor the values of the outer envs as values that reach the agent. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`merged-commit-push`** — A value that the author of a merged commit writes, such as the message of the head commit of a push (github.event.head_commit.message), in a run of push or merge_group: the message of a commit that merges a pull request can have the title of the pull request, which the author of the pull request writes; the rule reads the author of a merged commit only in a run of status, check_suite or check_run. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`other-agent-action`** — An action that runs an AI agent and is not in the linter's table of the actions that run an AI agent, such as a wrapper action in another repository. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.
- **`remote-composite`** — A step that runs an AI agent in a composite action of another repository, when action.definition has no answer for the action (a run without --online and without the answer in --facts): the rule reads the steps of a composite action of another repository only from the answer. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.
- **`project-settings`** — A setting in a file of the repository: codex's codex-home config, claude's .claude/settings.json. Applies to all finding kinds of this rule. Registry status: `todo`; requires `repo-file`.
- **`tool-capability`** — What the tools an agent is allowed decide: run-gemini-cli always runs with --yolo, ai-inference's copilot-allow-tools; ai-action-excessive-tools reports them. Applies to all finding kinds of this rule. Registry status: `other-rule`.
- **`scrub-opt-out`** — A step of claude-code-action with allowed_non_write_users whose subprocess env scrub an earlier step turns off by writing CLAUDE_CODE_SUBPROCESS_ENV_SCRUB=0 to $GITHUB_ENV, or whose scrub the env of the caller of an action metadata file or the env key of the step's settings (the settings input, --settings) turns off: the rule holds that the scrub keeps the CLI in the default mode, and does not report claude's bypass. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`remote-callee`** — A job or a step inside a reusable workflow of another repository (uses: owner/repo/.github/workflows/&lt;file&gt;@&lt;ref&gt;) whose content the fact workflow.definition does not give. For every rule: a run that does not ask the fact (a run without --online and without the answer in --facts). For a quality rule, also: a run where the linter asked the fact and got no answer (an answer of unknown: the GitHub API did not give the file), and a call deeper than the 3 levels of reusable workflows that the linter reads, for which the linter does not ask the fact. The rule reads a reusable workflow of another repository only from the answer of workflow.definition. For a rule that is not a quality rule (a rule with a threat), the last two forms are the inconclusive kind remote-callee-unknown, not this form. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.
- **`remote-caller`** — A reusable workflow or a composite action that a caller in another repository runs (uses: owner/repo/path@ref): the caller runs it with its own event, its own token, its own secrets and its own with values, which the linter does not read, so the rule reads the callee only through the callers that are among the inputs and through the worst case of the events. Applies to all finding kinds of this rule. Registry status: `limitation`; decided by `remote-caller`.

{{< /details >}}

### Inconclusive results

These places are surfaced as inconclusive. Review the place; when the declared uncertainty concerns an external fact, supplying it may resolve the result. `--accept` records a reviewed inconclusive result.

{{< details "6 declared inconclusive results" >}}

- **`remote-unknown`** — An action of another repository that a step uses, which runs on a privileged event that an attacker triggers, whose action.definition was asked and has no answer (the archive is larger than the limit, the run has used up the requests it may send to the GitHub API, the token cannot read the repository, or the action is deeper than the 4 levels of actions the linter reads): whether a step of the action runs an AI agent is not known. Registry status: `todo`; requires `fact`.
- **`archive-substituted`** — A step that runs an AI agent in a composite action of another repository whose action.yml (or action.yaml) in the archive the runner downloads is unlike its blob (export-subst): placeholders such as %d and %(describe) take the names of refs created after the commit, so the step the runner runs may differ from the one the linter read. Registry status: `limitation`; decided by `run-time`.
- **`setting-expr`** — Claude_args, settings, safety-strategy, sandbox, permission-profile, codex-args or the whole with is a ${{ }}, settings names a file, or allowed_non_write_users or the variable CLAUDE_CODE_SUBPROCESS_ENV_SCRUB of env, which decide the subprocess env scrub, is a ${{ }} on a step with claude's bypass. Registry status: `todo`; requires `same-file`, `repo-file`.
- **`reach-unknown`** — A setting that turns off a layer of the sandbox of the agent (the sandbox of the commands, or the limit of the privileges), of a step where no run has a payload with text that an attacker wrote: whether the agent reads, through its tools, text that an attacker wrote elsewhere (in an issue, a pull request or a file) is decided when it runs. On workflow_dispatch, the one who dispatches the workflow writes the inputs of the payload, and input-dispatch reports an input of workflow_dispatch in the prompt; the sender of repository_dispatch holds a credential with write access to the permission Contents, and the credential premise assumes that no attacker holds such a credential. Registry status: `limitation`; decided by `run-time`.
- **`input-dispatch`** — A setting that turns off a layer of the sandbox of the agent (the sandbox of the commands, or the limit of the privileges), of a step that can run on workflow_dispatch and whose prompt has a ${{ }} that refers to an input of workflow_dispatch (inputs, github.event.inputs): whoever dispatches the workflow chooses the value of the input. A credential whose only write access is to the permission Actions can dispatch the workflow, and the credential premise keeps the holder of such a credential as a possible attacker; the linter does not know whether such a credential exists or who holds it. The rule reports the value in a job with an environment that has required reviewers too, where a required reviewer of the environment can stop the run. Registry status: `limitation`; decided by `dispatcher`.
- **`remote-callee-unknown`** — A job that calls a reusable workflow of another repository, when the linter asked the fact workflow.definition for the reusable workflow and got no answer (the token that the linter uses cannot read the file, the file is larger than the limit, or the linter has used up the requests it may send to the GitHub API), or when the call is deeper than the 3 levels of reusable workflows that the linter reads, for which the linter does not ask the fact: the rule does not read the jobs and the steps of the reusable workflow. Registry status: `todo`; requires `fact`.

{{< /details >}}

### Known false-positive forms

A fact listed for a form can remove that finding when the answer rules out its consequence.

{{< details "14 declared known false-positive forms" >}}

- **`fork-flag-review`** — A job on pull_request_review or pull_request_review_comment whose if: condition lets the job run only when the head repository of the pull request is a fork, such as a job whose if: condition is github.event.pull_request.head.repo.fork: on a pull request from a branch of the repository, the head repository is the repository itself, so in a repository that is not a fork the job runs only for a review of a pull request from a fork. The run of a review of a pull request from a fork has the secrets of the repository or a token that writes only where a private repository gives secrets or a token that writes to the runs of pull requests from forks (the undetected form fork-review). The rule does not read whether the repository that runs the workflow (not the head repository of the pull request) is a fork, and reports the job as if the job ran for a review of a pull request from a branch of the repository. Applies to: `ai-action-unsafe-sandbox.privileges`. Registry status: `todo`; requires `fact`.
- **`unknown-os-case`** — In a run of the linter that adds variables-writer or secrets-writer, a value of vars or secrets that the workflow writes in the env of the job or in the env of the workflow, in a job whose runs-on does not decide the OS of the runner (for example, a runs-on that is a ${{ }} of a matrix, or the labels of a self-hosted runner without the label windows), when the env of the step or the env of the job also has a variable whose name is the same as the name of the variable that holds the attacker's value except for upper and lower case (for example, guide: fixed text in the env of the step, and GUIDE: ${{ vars.GUIDE }} in the env of the job). A Windows runner ignores upper and lower case when the Windows runner compares the names of variables, so on a Windows runner the variable in the env of the step replaces the variable in the env of the job, the variable in the env of the job replaces the variable in the env of the workflow, and the attacker's value does not reach the agent. A Linux runner and a macOS runner keep upper and lower case distinct, so on a Linux runner and on a macOS runner both variables reach the agent. The rule ignores upper and lower case only in a job whose runs-on decides a Windows runner. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`; reported when adding `variables-writer`, `secrets-writer`.
- **`github-env-write`** — In a run of the linter that adds variables-writer or secrets-writer, a value of vars or secrets that the workflow writes in the env of the job or in the env of the workflow, when a step before the step of the agent writes to $GITHUB_ENV, in every run, a value that is not the attacker's value under the name of the variable that holds the attacker's value (on a Windows runner, also under a name that is the same except for upper and lower case). A variable that a step writes to $GITHUB_ENV replaces the variable of the same name in the env of the job and in the env of the workflow for the steps after the step that writes, so the attacker's value does not reach the agent. The rule does not read a write to $GITHUB_ENV as a write that replaces a variable of the env of the job or of the env of the workflow, because whether the write happens in every run depends on the if of the step, the branches of the run and the steps before, which the rule does not read in full. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`; reported when adding `variables-writer`, `secrets-writer`.
- **`old-version`** — A version of the action without the input, which it ignores: codex-action before v1.10 has no permission-profile. Applies to: `ai-action-unsafe-sandbox.commands`. Registry status: `todo`; requires `fact`.
- **`scrub-opt-in`** — A step of claude-code-action or its base-action whose subprocess env scrub an earlier step turns on by writing CLAUDE_CODE_SUBPROCESS_ENV_SCRUB=1 to $GITHUB_ENV, or a container's env or the env key of the step's settings turns on: the CLI starts in the default mode whatever permission mode the step gives the CLI, and the rule, which does not read the scrub from $GITHUB_ENV, from a container's env or from the settings, reports claude's bypass. Applies to: `ai-action-unsafe-sandbox.commands`. Registry status: `todo`; requires `same-file`.
- **`tag-mode-settings`** — The defaultMode of settings on a step of claude-code-action in its tag mode, whose --permission-mode acceptEdits wins over settings. Applies to: `ai-action-unsafe-sandbox.commands`. Registry status: `todo`; requires `same-file`.
- **`callers-unknown`** — A reusable workflow or a composite action when all of the following are true: the rule does not know all of the callers of the reusable workflow or the composite action; every workflow that runs the reusable workflow or the composite action (directly, or through another reusable workflow or composite action) is a workflow in the same repository; and the rule would report no finding of the finding kind if the rule read the reusable workflow or the composite action only on the events on which the workflows in the same repository run the reusable workflow or the composite action (for example, every workflow that runs the reusable workflow or the composite action runs only on push). When the rule does not know all of the callers, the rule can read the reusable workflow or the composite action on every event (the worst case). For example, the rule does not know all of the callers when no caller is among the inputs; when the inputs are not the whole repository; for a composite action, when an input is excluded or cannot be read; when a caller names the reusable workflow or the composite action by a name of the form owner/repo/path@ref instead of by a ./ path, in which owner/repo is the repository that the --repo flag names, or is any repository when no --repo flag is given; when a step names the composite action by a ./ path, and either no checkout step runs before that step or the last checkout step before that step is not a plain checkout step (a plain checkout step has no ref input, no repository input and no path input); when a step inside a composite action names another composite action by a ./ path; or when the rule does not know all of the callers of a caller. Applies to all finding kinds of this rule. Registry status: `todo`; requires `repo-file`.
- **`pull-request-target-blocked`** — A workflow whose on has pull_request_target and no other event (no workflow_call event either), in a repository whose Actions policies block the runs of the workflow on pull_request_target (repo.pull-request-target-allowed false): an event policy that an administrator sets without pull_request_target among the allowed events, or the default policy that GitHub adds to a public repository without an applicable event policy, from the time when GitHub enforces the default policy on the repository. GitHub's documents say that GitHub evaluates the policies before a run, and that a run that a policy does not allow fails with an error. The documents do not say whether a job of such a run starts before the run fails; the rule assumes that no job of such a run starts. Applies to all finding kinds of this rule. Facts that can resolve this form: `repo.pull-request-target-allowed` (the answer `false` removes the finding).
- **`actions-policy`** — A run that the Actions policies of the repository block, in four cases where the rule does not take the policies into account. First, an event policy that blocks an event of the attackers other than pull_request_target (such as issue_comment) in a workflow whose on has that event: the rules ask a fact only for pull_request_target. Second, an actor rule that does not allow the account of the attacker (for example, an actor rule that allows only the repository roles with write access): repo.pull-request-target-allowed is one value for all the runs of a workflow file on pull_request_target, and an actor rule blocks a run by the account that starts the run, so the fact cannot tell what an actor rule blocks. Third, a workflow whose on has pull_request_target and another event: the rule does not ask repo.pull-request-target-allowed for such a workflow, because a run on the other event can reach the job. When the if of the job is false on the other event, so that the job runs only on pull_request_target, and a policy blocks pull_request_target, the finding is a false positive. Fourth, a reusable workflow (on workflow_call) or an action that only workflows on pull_request_target call: the rule asks repo.pull-request-target-allowed only of a workflow whose on has pull_request_target, not of the reusable workflow or the action, so a finding in the reusable workflow or the action is still reported when the policies block the runs of every caller. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.
- **`app-checks-unasked`** — A run of status, check_suite or check_run in a repository where no app outside GitHub Actions makes a commit status or a check run for a commit that the attacker of the finding writes: the facts that the finding kind asks are false (repo.fork-pr-app-checks for a commit of a pull request from a fork, repo.merge-commit-app-checks for a commit that the merge of a pull request puts in a branch of the repository). In two cases, the rule does not ask these facts, and reports the finding whatever the values of the facts are. First, a workflow whose on has an event other than status, check_suite and check_run: the rule decides whether to ask the facts from the events of on alone, and does not read the if of the job, so the rule does not ask the facts even when the if of the job lets the job run only on status, check_suite or check_run. Second, a reusable workflow (on workflow_call) or an action (an action has no on) that only workflows on status, check_suite or check_run call: the rule asks the facts only of a workflow whose on has only events among these three, not of the reusable workflow or the action, so the rule reports a finding in the reusable workflow or the action whatever the values of the facts are. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`, `repo-file`.
- **`actions-not-allowed`** — A workflow whose run GitHub does not start, or a job that GitHub fails in the step "Set up job", because of the setting of allowed actions of GitHub (the fact repo.allowed-actions, which the quality rule allowed-actions reads): GitHub does not start a run of a workflow that has a uses, or that calls a reusable workflow that has a uses, that the setting does not allow, and fails a job before any step of the job runs when a step of a composite action that the job runs has a uses that the setting does not allow, or when the setting requires a full commit SHA and a step names an action by a tag or a branch. The harm that the finding reports happens only when GitHub runs the workflow or the job, and the rule does not read repo.allowed-actions. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.
- **`refused-actor`** — A job or a step whose if lets in only the workflow runs whose actor is a bot (such as github.actor == 'dependabot[bot]'), where the step of claude-code-action has no input allowed_bots: the rule does not know the actor of a workflow run that an account other than the account of the attacker starts, such as the workflow run that starts when a maintainer adds a label to the issue of the attacker, so the rule reads the if as an if that may let in the workflow run that the account other than the account of the attacker starts, and reads the check of claude-code-action that the actor of the workflow run is a human as a check that lets in the workflow run that the account other than the account of the attacker starts. claude-code-action checks that the actor of each workflow run is a human, and claude-code-action stops in a workflow run whose actor is a bot that the input allowed_bots does not list (https://github.com/anthropics/claude-code-action/blob/6fed3ca145920b639991cb756090506e1bcaf515/src/github/validation/actor.ts), so the agent starts in no workflow run that the if lets in. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`fork-pull-request`** — A job that runs only for a pull request from a fork (pull_request, pull_request_review or pull_request_review_comment, with an if that compares github.event.pull_request.head.repo.fork with true, or github.event.pull_request.head.repo.full_name with github.repository), in a repository that is not a fork, in a run of the linter that adds variables-writer or secrets-writer: the rule reads each value of vars and secrets as a value that the attacker writes in every workflow run of the event; the workflow run for a pull request from a fork has no secret except GITHUB_TOKEN, and the GITHUB_TOKEN of such a workflow run only reads, unless the settings of a private repository send secrets, or a GITHUB_TOKEN with write access, to the workflow runs for pull requests from forks (the facts repo.fork-pr-secrets and repo.fork-pr-write-tokens), and the attacker who writes a variable or a secret gets nothing from the job that the author of the pull request does not get from the code of the pull request. A job with no such if, in a repository where every pull request comes from a fork, is a false positive in the same way. The linter reads a workflow run for a pull request from a fork and a workflow run for a pull request from a branch of the repository in the same way. A fix: the linter splits the workflow runs of the three events into the runs for a pull request from a fork and the runs for a pull request from a branch of the repository, reads the comparisons of the if with the fork in each, and counts a run for a pull request from a fork only when the facts repo.fork-pr-secrets or repo.fork-pr-write-tokens say that the run gets secrets or a GITHUB_TOKEN with write access. A job with no such if keeps the runs for a pull request from a branch of the repository, and the finding stays. A fact of the rulesets of the repository (a ruleset with the rule Restrict creations on every branch and no actor that may bypass the ruleset) could say that no new branch, and so no pull request from a new branch, can be made, and remove a part of the false positives of a job with no such if; the actors that may bypass a ruleset, the branches made before the ruleset and the names of branches outside the patterns of the ruleset remain. The fix is not observed on GitHub. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`, `fact`; reported when adding `variables-writer`, `secrets-writer`.
- **`refused-actor-value-run`** — In a run of the linter that adds variables-writer or secrets-writer, a job or a step in which a value of vars or secrets reaches the agent, and whose if lets in only the workflow runs whose actor is a bot (such as github.actor == 'dependabot[bot]'), where the step of claude-code-action has no input allowed_bots: claude-code-action stops in a workflow run whose actor is a bot that the input allowed_bots does not list (https://github.com/anthropics/claude-code-action/blob/6fed3ca145920b639991cb756090506e1bcaf515/src/github/validation/actor.ts). The rule evaluates the if with the values of github.event_name and github.event.action only, and reads every other value in the if as unknown; then the rule reads every workflow run of an event on which the if is not false by the values of github.event_name and github.event.action alone as a workflow run that an account with write access to the repository starts and that the checks of claude-code-action let in. On GitHub, the if lets in only the workflow runs whose actor is a bot, and claude-code-action stops in each of those workflow runs because the step that uses claude-code-action has no input allowed_bots, so the agent starts in no workflow run that the if lets in. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`; reported when adding `variables-writer`, `secrets-writer`.

{{< /details >}}

## Inspect this rule

With `sisakulint` on `PATH`:

```bash
sisakulint --explain ai-action-unsafe-sandbox
sisakulint --root . --rule ai-action-unsafe-sandbox --format json
sisakulint --examples=ai-action-unsafe-sandbox --html ai-action-unsafe-sandbox-examples.html
```

The first command prints the complete rule contract. The second runs only this rule on the current repository. The third renders the release’s embedded examples using each example’s own fact answers. When a repository fact is needed, supply `--repo owner/name` together with appropriate `--facts`, `--fact`, or `--online` options.

## Sources

- [Rule declaration and implementation, v0.4.5](https://github.com/gh-intel/sisakulint/blob/v0.4.5/actions/rules/aiactionunsafesandbox.go).
- [Released finding fixtures](https://github.com/gh-intel/sisakulint/tree/v0.4.5/actions/rules/examples/true-positive/ai-action-unsafe-sandbox).
- [Released counterexample fixtures](https://github.com/gh-intel/sisakulint/tree/v0.4.5/actions/rules/examples/true-negative/ai-action-unsafe-sandbox).
- [Registry contract](https://github.com/gh-intel/sisakulint/blob/v0.4.5/actions/lint/schema/registry-v0.json) and [rule selection](https://github.com/gh-intel/sisakulint/blob/v0.4.5/actions/lint/defaultrun.go).
- [CLI and report behavior](https://github.com/gh-intel/sisakulint/blob/v0.4.5/README.md).
