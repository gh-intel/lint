---
title: "ai-action-excessive-tools"
weight: 11
---

# `ai-action-excessive-tools`

**Security rule**

A step of an action that runs an AI agent allows it tools that give an attacker whose text steers it more than the task needs: any code, writes with the token where the agent chooses, sending to a host it chooses; or a value an attacker writes is in an input the action splits into flags or reads as JSON, which adds tools or takes the sandbox off.

This page follows the [Rule declaration](https://github.com/gh-intel/sisakulint/blob/v0.4.5/actions/rules/aiactionexcessivetools.go) and its released registry. [All current rules and reference version]({{< ref "docs/rules/_index.md" >}}).

<!-- sisakulint-rule-lesson:start -->

## Understand the problem

Prompt injection becomes more consequential when the agent has tools that turn a suggestion into a command, a repository write, or a network request. The security question is what a tool can do with attacker-influenced arguments. A tool allowlist that includes unrestricted `Bash` permits much more than reading an issue, even if the prompt asks for a harmless summary.

### Follow the example

The issue author can start this agent and supply text it may read. `--allowedTools "Bash,Read"` gives it a general command runner. If the agent follows an instruction to install an attacker-controlled package, the package manager can execute that package's lifecycle script with the step's access. The finding identifies the enabled capability; it is not a prediction that a model will obey every malicious instruction.

The following YAML is an analysis example adapted from the released fixtures. Its action references, sample files, and supplied facts illustrate the rule; they are not a deployment recipe.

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
          github_token: ${{ secrets.GITHUB_TOKEN }}
          allowed_non_write_users: "*"
          prompt: "Triage issue #${{ github.event.issue.number }}"
          claude_args: --allowedTools "Bash,Read"
```

### Change the relevant boundary

Give the task only the operations it needs. The comparison narrows Bash to `git status` and keeps the action's protected-path behavior relevant to that command: Edit cannot write in `.git`, so the agent's edits add no hook or configuration that `git status` runs. This is a test of a particular tool restriction, not a recommended permission bundle for every agent. A narrowly named command can still execute project code: for example, `npm test` reads scripts that workspace edits can change. A `*` can also allow an option that writes a file: this rule reports `Bash(git log:*)`, because `git log --output=.git/config` can put a command that a later git run executes into the git configuration, and the `.git` protection covers Edit, not shell commands.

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
          github_token: ${{ secrets.GITHUB_TOKEN }}
          allowed_non_write_users: "*"
          prompt: "Answer issue #${{ github.event.issue.number }}"
          claude_args: --allowedTools "Read,Edit,Bash(git status:*)"
```

### Read the result in context

Check tool scope together with actor admission, prompt sources, the action's sandbox, and later workflow steps. The rule models recognized action inputs and supported tool syntax. An unrecognized AI action or a custom wrapper needs its own review; no finding is not evidence that its tools are constrained.

| Input | Selected-rule result | Exit status |
|---|---|---|
| Problem example | `ai-action-excessive-tools.run-code` (1 confirmed) | `1` |
| Comparison example | No finding from this selected rule | `0` |

These results were reproduced with the official **v0.4.5** binary, selecting only this rule and using the corresponding fixture facts. No workflow command was executed. A zero result for the comparison is scoped to this rule and these facts; other rules can still report findings. Quality findings do not set security exit bits.

[Problem source](https://github.com/gh-intel/sisakulint/blob/v0.4.5/actions/rules/examples/true-positive/ai-action-excessive-tools/run-code.yml) · [Problem facts](https://github.com/gh-intel/sisakulint/blob/v0.4.5/actions/rules/examples/true-positive/ai-action-excessive-tools/run-code.facts.json) · [Comparison source](https://github.com/gh-intel/sisakulint/blob/v0.4.5/actions/rules/examples/true-negative/ai-action-excessive-tools/run-code.yml) · [Comparison facts](https://github.com/gh-intel/sisakulint/blob/v0.4.5/actions/rules/examples/true-negative/ai-action-excessive-tools/run-code.facts.json). The sources retain the fixture authors’ situation and expected-behavior notes. The displayed comparisons include focused editorial changes where a test counterexample alone would not provide a useful remedy.

To inspect the problem fixture, save its source and fact file in one directory and run:

```bash
sisakulint --root . --rule ai-action-excessive-tools \
  --facts run-code.facts.json \
  run-code.yml
```

**Related checks:** [ai-action-prompt-injection]({{< ref "docs/rules/ai-action-prompt-injection.md" >}}) · [ai-action-unrestricted-trigger]({{< ref "docs/rules/ai-action-unrestricted-trigger.md" >}}) · [ai-action-unsafe-sandbox]({{< ref "docs/rules/ai-action-unsafe-sandbox.md" >}}) · [ai-action-execution-order]({{< ref "docs/rules/ai-action-execution-order.md" >}}).

<!-- sisakulint-rule-lesson:end -->

## Scope and selection

| Property | Behavior |
|---|---|
| Rule ID | `ai-action-excessive-tools` |
| Inputs | workflow files, action metadata files (`action.yml` / `action.yaml`) |
| Default selection | `always` |
| Maximum severity | `critical`; individual finding kinds are listed below |

Runs in the default selection unless `--skip-rule` excludes it.

Severity belongs to the finding kind. Certainty is separate: a finding can be `confirmed` or depend on an unanswered fact (`conditional`); a place that the rule cannot decide is reported as `inconclusive`. See [reading results]({{< ref "docs/rules/_index.md" >}}#reading-results).

**Expected state:** The agent is allowed only the tools the task needs, with their arguments and targets fixed, and the setting inputs hold no value an attacker writes.

## Findings and remedies

The detection text below is the release registry’s template. Braced names stand for report arguments; it is not an example of scan output.

### `ai-action-excessive-tools.auto-mode`

**Severity:** `high`.

```text
{source} starts the agent of {action} in a mode where a classifier, not its permissions, decides what runs
```

**Consequence:** An agent an attacker's text steers runs their commands unless the classifier stops them, with the run's token, the secrets in its env, the token actions/checkout leaves in .git/config and, with the sudo of GitHub-hosted runners, the job's secrets in the runner's memory, and sends them out.

**Remedy:** Start the agent in a mode that runs only what its permissions allow (--permission-mode dontAsk, which denies each tool call that the allowed tools do not allow, with the tools the task needs), or run it only on events whose payload holds only what those who can write wrote.

**Facts used by this finding kind:** `repo.public`, `repo.pull-request-target-allowed`.

[Finding fixture](https://github.com/gh-intel/sisakulint/blob/v0.4.5/actions/rules/examples/true-positive/ai-action-excessive-tools/auto-mode.yml) · [Counterexample fixture](https://github.com/gh-intel/sisakulint/blob/v0.4.5/actions/rules/examples/true-negative/ai-action-excessive-tools/auto-mode.yml).

### `ai-action-excessive-tools.run-code`

**Severity:** `high`.

```text
{tool} lets the agent of {action} run any code it chooses
```

**Consequence:** An agent an attacker's text steers runs their commands, with the run's token, the secrets in its env, the token actions/checkout leaves in .git/config and, with the sudo of GitHub-hosted runners, the job's secrets in the runner's memory, and sends them out.

**Remedy:** Allow only the commands the task needs, with their arguments fixed, and, when the agent has a tool that edits files, do not allow a shell, an interpreter or a build; or run the agent only on events whose payload holds only what those who can write wrote.

**Facts used by this finding kind:** `repo.public`, `repo.pull-request-target-allowed`.

[Finding fixture](https://github.com/gh-intel/sisakulint/blob/v0.4.5/actions/rules/examples/true-positive/ai-action-excessive-tools/run-code.yml) · [Counterexample fixture](https://github.com/gh-intel/sisakulint/blob/v0.4.5/actions/rules/examples/true-negative/ai-action-excessive-tools/run-code.yml).

### `ai-action-excessive-tools.write-token`

**Severity:** `high`.

```text
{tool} lets the agent of {action} write with the token where it chooses
```

**Consequence:** An attacker's text makes the agent comment, label, push or merge wherever the token can write, not only on what it works on.

**Remedy:** Fix the target in the permission (no *), use tools whose target the action fixes (claude-code-action's use_commit_signing), or give the step a token that writes only what the task needs.

**Facts used by this finding kind:** `repo.public`, `repo.pull-request-target-allowed`.

[Finding fixture](https://github.com/gh-intel/sisakulint/blob/v0.4.5/actions/rules/examples/true-positive/ai-action-excessive-tools/write-token.yml) · [Counterexample fixture](https://github.com/gh-intel/sisakulint/blob/v0.4.5/actions/rules/examples/true-negative/ai-action-excessive-tools/write-token.yml).

### `ai-action-excessive-tools.send-network`

**Severity:** `high`.

```text
{tool} lets the agent of {action} send to a host it chooses
```

**Consequence:** An attacker's text makes the agent send what it reads, the files of the workspace and of the runner, to the attacker's host.

**Remedy:** Allow fetching only from fixed domains (WebFetch(domain:…)), or not at all.

**Facts used by this finding kind:** `repo.public`, `repo.pull-request-target-allowed`.

[Finding fixture](https://github.com/gh-intel/sisakulint/blob/v0.4.5/actions/rules/examples/true-positive/ai-action-excessive-tools/send-network.yml) · [Counterexample fixture](https://github.com/gh-intel/sisakulint/blob/v0.4.5/actions/rules/examples/true-negative/ai-action-excessive-tools/send-network.yml).

### `ai-action-excessive-tools.setting-value`

**Severity:** `critical`.

```text
{expr_ref} in {input} of {action} lets an attacker add flags or keys to the agent's settings
```

**Consequence:** Closing the quote around the value, the attacker allows the agent any tool or takes its sandbox off, and the agent need not follow them.

**Remedy:** Keep what an attacker writes out of the setting inputs: give it to the agent as text, through the prompt or env, behind the action's check of the actor.

**Facts used by this finding kind:** `repo.public`, `repo.pull-request-target-allowed`.

[Finding fixture](https://github.com/gh-intel/sisakulint/blob/v0.4.5/actions/rules/examples/true-positive/ai-action-excessive-tools/setting-value.yml) · [Counterexample fixture](https://github.com/gh-intel/sisakulint/blob/v0.4.5/actions/rules/examples/true-negative/ai-action-excessive-tools/setting-value.yml).

## Automatic fixes

This rule declares **no automatic fix**. Follow the remedy for the finding and review the workflow’s behavior after changing it.

## Coverage and uncertainty

These declarations are part of the rule, not exceptions to ignore. An undetected form produces no finding of the stated kind. An inconclusive result identifies a place the analysis could not decide. A false-positive form describes a known case where the reported consequence does not occur.

### Undetected forms

The registry explains why each form does not produce the finding kinds listed. `no-added-gain` concerns this rule’s threat; it is not a general safe-workflow verdict. Forms marked `todo` or `limitation` can still have the reported consequence.

{{< details "20 declared undetected forms" >}}

- **`job-env-composite`** — In a run of the linter that adds variables-writer or secrets-writer, a value of vars or secrets, which the workflow puts in the env of the job or in the env of the workflow, where the job runs a composite action, in the same repository or in another repository, and a step of the composite action runs the agent: the process of the agent also gets the env of the job and the env of the workflow, but the rule reads only the env of the step of the composite action. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`windows-label-other-os`** — In a run of the linter that adds variables-writer or secrets-writer, a value of vars or secrets that the workflow writes in the env of the job or in the env of the workflow, in a job whose runs-on has the label windows, or has only labels of GitHub-hosted Windows runners (such as windows-latest), when the env of the step or the env of the job also has a variable whose name is the same as the name of the variable that holds the attacker's value except for upper and lower case (for example, guide: fixed text in the env of the step, and GUIDE: ${{ vars.GUIDE }} in the env of the job), and when the runner that runs the job is a Linux runner or a macOS runner that has the label windows or the label windows-latest as a custom label (a self-hosted runner that is made without the default labels may have such a custom label). The rule reads the runs-on as a Windows runner, and a Windows runner ignores upper and lower case when the Windows runner compares the names of variables, so the rule reads the variable of the nearer env as the variable that replaces the variable that holds the attacker's value. A Linux runner and a macOS runner keep upper and lower case distinct, so on the Linux runner or on the macOS runner both variables reach the agent. Applies to all finding kinds of this rule. Registry status: `limitation`; decided by `run-time`.
- **`whole-env`** — In a run of the linter that adds variables-writer or secrets-writer, a value of vars or secrets in an env that is one whole ${{ }} (an env of the step, an env of the job or an env of the workflow), or in an outer env of an env that is one whole ${{ }} (the env of the job and the env of the workflow are outer envs of an env of the step; the env of the workflow is the outer env of an env of the job). The names and the values of the variables of an env that is one whole ${{ }} are not known, and the env that is one whole ${{ }} may set a variable with the same name as a variable of an outer env, and the variable that the env that is one whole ${{ }} sets then replaces the variable of the outer env, so the rule counts neither the values of the whole ${{ }} nor the values of the outer envs as values that reach the agent. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`npm-abbreviation`** — A command that runs npm followed by an abbreviation of the name of an npm command that runs code of the checked out tree (for example, npm tes for npm test), in a run step or in a permission of an agent. npm runs a word as an npm command when the word is the beginning of exactly one command name or alias name of the npm release that the job uses. The rule does not read abbreviations of npm command names. Applies to: `ai-action-excessive-tools.run-code`. Registry status: `limitation`; decided by `run-time`.
- **`npm-option-value-command`** — A command that runs npm with an option placed before the npm command, when the value of the option is the name of an npm command and the npm command runs code of the checked out tree (for example, npm --cache view ci, in which view is the name of a directory), in a run step or in a permission of an agent. The rule reads the first word after npm, other than the value of the option --prefix or -C, that is the name or the alias name of an npm command as the npm command, and so reads the value view as the npm command. Applies to: `ai-action-excessive-tools.run-code`. Registry status: `limitation`; decided by `run-time`.
- **`app-commit-event`** — A value of the payload of status, check_suite or check_run, such as the message of the commit (commit.commit.message of status, check_suite.head_commit.message of check_suite), when an app outside GitHub Actions, such as an outside CI, makes a commit status or a check run for a commit whose message an attacker writes: the run of status, check_suite or check_run starts on the default branch with the commit in the payload, and the actor of the run is the app. This rule reads a run of a privileged event only in two cases, as the attacker run table says: the attacker is the actor of the run, or another person (such as a maintainer) acts on what the attacker wrote, and the act starts the run. The attacker run table has no rows of a run whose actor is an app. The rule also does not read a value of the payload of deployment_status, because the rule does not read deployment_status as an event that an attacker starts. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`if-compared`** — A value that an if compares with strings that the workflow writes in the if (strings compared by == with the value and joined by ||, or the strings of contains(fromJSON('[...]'), value)), where each string has only ASCII letters, digits, spaces, -, _, . and /, does not start with -, and has no - right after a space. The if of the job limits the value in every step of the job, and the if of a step with a run: script limits the value in that step only. In those steps the value equals one of the strings when the case of the letters is ignored, so the rule does not report the value. The attacker still chooses the case of each letter of the value. GitHub's server, which evaluates the if of a job, also takes the Kelvin sign as equal to the letter k and the long s as equal to the letter s; the runner, which evaluates the if of a step, takes the Kelvin sign as equal to the letter k. Where the case of a letter changes what the value names, such as a command, a variable, a file on a file system that tells names apart by their case (the default file system of a Linux runner), a host or a tool, the choice of the case can cause harm. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`codex-rules`** — Codex-action's permissions of commands: execpolicy rules (prefix_rule) in the files of codex-home, whose allow runs a command outside the sandbox. Applies to all finding kinds of this rule. Registry status: `todo`; requires `repo-file`.
- **`project-settings`** — A setting in a file of the repository the agent reads: the defaultMode of claude's .claude/settings.json (acceptEdits lets the agent edit what a command it is allowed runs), its hooks, codex's config in codex-home. Applies to all finding kinds of this rule. Registry status: `todo`; requires `repo-file`.
- **`other-mcp`** — An MCP server the step adds from a file (--mcp-config with a path, the repository's .mcp.json), through claude-code-action's plugins, or in gemini-cli's settings (mcpServers): its tools are not read. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`, `repo-file`.
- **`pr-workspace`** — A command that runs the workspace's code, allowed without an edit, on a workspace with a pull request's code checked out: the attacker's code runs without the agent writing it. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`option-effects`** — An option the table of commands does not declare that writes a file or runs a program, after a * (sort -o package.json writes what echo gives it into package.json, whose script npm test runs); find past a * on Claude Code, whose -exec, -execdir, -ok, -okdir and -delete Claude Code refuses to run, is reported as unknown-command, since whether it refuses -fprint, -fprint0, -fprintf and -fls, which write a file the agent names (.git/config, whose diff.external git runs), is not decided. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`other-agent-action`** — An action that runs an AI agent and is not in the linter's table of the actions that run an AI agent, such as a wrapper action in another repository. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.
- **`remote-composite`** — A step that runs an AI agent in a composite action of another repository, when action.definition has no answer for the action (a run without --online and without the answer in --facts): the rule reads the steps of a composite action of another repository only from the answer. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.
- **`wiki-title`** — A value an attacker writes only on gollum, the title of a wiki page, in a setting input. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.
- **`pull-request`** — A job that runs only on pull_request, in one of two cases. In the first case, only the pull requests of the repository run the workflow: the author of a pull request can change the workflow itself, so the run of the job gives the author what the run has (read-only from a fork, or what a private repository sends to the runs of pull requests from forks: secrets, a token that writes) without the flaw of the rule, and the flaw of the rule adds nothing to what the author gets. In the second case, a ruleset of the organization or the enterprise runs the workflow on the pull requests of its other repositories (Require workflows to pass before merging, of GitHub Enterprise): the author of such a pull request cannot change the workflow, and whether the run has more than the pull_request workflow of the author would get (the token, secrets) is known from GitHub's documentation only, as no such run was observed; making a required check pass is outside the threat model of the rule. The workflow does not say which case holds, and the rule does not read which case holds. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.
- **`scrub-opt-out`** — A step of claude-code-action with allowed_non_write_users whose subprocess env scrub an earlier step turns off by writing CLAUDE_CODE_SUBPROCESS_ENV_SCRUB=0 to $GITHUB_ENV, or whose scrub the env of the caller of an action metadata file or the env key of the step's settings (the settings input, --settings) turns off: the rule holds that the scrub keeps the CLI in the default mode, and does not report the auto mode, nor the command that the edits of acceptEdits change. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`old-cli`** — A step that runs a Claude Code CLI older than the one of the action of now, by an older commit of the action or by path_to_claude_code_executable: a CLI before v2.1.302 starts in auto mode with no permission mode on a third-party provider or with telemetry off; a CLI older than the versions that keep the default mode under the subprocess env scrub may start under the scrub in the permission mode the step gives the CLI; the rule reads the start mode as the CLI of the action of now reads the start mode, and does not report the auto mode. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.
- **`remote-callee`** — A job or a step inside a reusable workflow of another repository (uses: owner/repo/.github/workflows/&lt;file&gt;@&lt;ref&gt;) whose content the fact workflow.definition does not give. For every rule: a run that does not ask the fact (a run without --online and without the answer in --facts). For a quality rule, also: a run where the linter asked the fact and got no answer (an answer of unknown: the GitHub API did not give the file), and a call deeper than the 3 levels of reusable workflows that the linter reads, for which the linter does not ask the fact. The rule reads a reusable workflow of another repository only from the answer of workflow.definition. For a rule that is not a quality rule (a rule with a threat), the last two forms are the inconclusive kind remote-callee-unknown, not this form. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.
- **`remote-caller`** — A reusable workflow or a composite action that a caller in another repository runs (uses: owner/repo/path@ref): the caller runs it with its own event, its own token, its own secrets and its own with values, which the linter does not read, so the rule reads the callee only through the callers that are among the inputs and through the worst case of the events. Applies to all finding kinds of this rule. Registry status: `limitation`; decided by `remote-caller`.

{{< /details >}}

### Inconclusive results

These places are surfaced as inconclusive. Review the place; when the declared uncertainty concerns an external fact, supplying it may resolve the result. `--accept` records a reviewed inconclusive result.

{{< details "9 declared inconclusive results" >}}

- **`remote-unknown`** — An action of another repository that a step uses, which runs on a privileged event that an attacker triggers, whose action.definition was asked and has no answer (the archive is larger than the limit, the run has used up the requests it may send to the GitHub API, the token cannot read the repository, or the action is deeper than the 4 levels of actions the linter reads): whether a step of the action runs an AI agent is not known. Registry status: `todo`; requires `fact`.
- **`archive-substituted`** — A step that runs an AI agent in a composite action of another repository whose action.yml (or action.yaml) in the archive the runner downloads is unlike its blob (export-subst): placeholders such as %d and %(describe) take the names of refs created after the commit, so the step the runner runs may differ from the one the linter read. Registry status: `limitation`; decided by `run-time`.
- **`reach-unknown`** — A permission, or a mode the agent starts in, of a step where no run that gets past the check of the actor of the step has a payload with text that an attacker wrote: whether the agent reads, through its tools, text that an attacker wrote elsewhere (in an issue, a pull request or a file) is decided when it runs. On workflow_dispatch, the one who dispatches the workflow writes the inputs of the payload, and input-dispatch reports an input of workflow_dispatch in the prompt; the sender of repository_dispatch holds a credential with write access to the permission Contents, and the credential premise assumes that no attacker holds such a credential. Registry status: `limitation`; decided by `run-time`.
- **`input-dispatch`** — A permission, or a mode the agent starts in, of a step that can run on workflow_dispatch and whose prompt has a ${{ }} that refers to an input of workflow_dispatch (inputs, github.event.inputs): whoever dispatches the workflow chooses the value of the input. A credential whose only write access is to the permission Actions can dispatch the workflow, and the credential premise keeps the holder of such a credential as a possible attacker; the linter does not know whether such a credential exists or who holds it. The rule reports the value in a job with an environment that has required reviewers too, where a required reviewer of the environment can stop the run. Registry status: `limitation`; decided by `dispatcher`.
- **`setting-expr`** — An input of the permissions (claude_args, settings, copilot-allow-tools) or the whole with is a ${{ }} or names a file, a ${{ }} is where a flag, a permission or the permission mode is, a setting input has a ${{ }} whose value is not analyzed (the output of a step, an input), or allowed_non_write_users or the variable CLAUDE_CODE_SUBPROCESS_ENV_SCRUB of env, which decide the subprocess env scrub, is a ${{ }} on a step whose permission mode is auto, plan or acceptEdits. Registry status: `todo`; requires `same-file`, `repo-file`.
- **`unknown-command`** — A permission of a command the table of commands does not know, or with an option it does not declare. Registry status: `todo`; requires `same-file`.
- **`custom-mcp`** — A tool of an MCP server the step adds in claude_args' --mcp-config, or a server of the Copilot CLI: what its tools do is not known. Registry status: `todo`; requires `fact`.
- **`gate-expr`** — A permission, a setting value or a mode the agent starts in that what an attacker writes reaches only in a run they trigger, where allowed_non_write_users, allow-users or the whole with is a ${{ }} whose value in that run is not decided. Registry status: `todo`; requires `same-file`.
- **`remote-callee-unknown`** — A job that calls a reusable workflow of another repository, when the linter asked the fact workflow.definition for the reusable workflow and got no answer (the token that the linter uses cannot read the file, the file is larger than the limit, or the linter has used up the requests it may send to the GitHub API), or when the call is deeper than the 3 levels of reusable workflows that the linter reads, for which the linter does not ask the fact: the rule does not read the jobs and the steps of the reusable workflow. Registry status: `todo`; requires `fact`.

{{< /details >}}

### Known false-positive forms

A fact listed for a form can remove that finding when the answer rules out its consequence.

{{< details "25 declared known false-positive forms" >}}

- **`fork-flag-review`** — A job on pull_request_review or pull_request_review_comment whose if: condition lets the job run only when the head repository of the pull request is a fork, such as a job whose if: condition is github.event.pull_request.head.repo.fork: on a pull request from a branch of the repository, the head repository is the repository itself, so in a repository that is not a fork the job runs only for a review of a pull request from a fork. The run of a review of a pull request from a fork has the secrets of the repository or a token that writes only where a private repository gives secrets or a token that writes to the runs of pull requests from forks (the undetected form fork-review). The rule does not read whether the repository that runs the workflow (not the head repository of the pull request) is a fork, and reports the job as if the job ran for a review of a pull request from a branch of the repository. Applies to: `ai-action-excessive-tools.write-token`. Registry status: `todo`; requires `fact`.
- **`unknown-os-case`** — In a run of the linter that adds variables-writer or secrets-writer, a value of vars or secrets that the workflow writes in the env of the job or in the env of the workflow, in a job whose runs-on does not decide the OS of the runner (for example, a runs-on that is a ${{ }} of a matrix, or the labels of a self-hosted runner without the label windows), when the env of the step or the env of the job also has a variable whose name is the same as the name of the variable that holds the attacker's value except for upper and lower case (for example, guide: fixed text in the env of the step, and GUIDE: ${{ vars.GUIDE }} in the env of the job). A Windows runner ignores upper and lower case when the Windows runner compares the names of variables, so on a Windows runner the variable in the env of the step replaces the variable in the env of the job, the variable in the env of the job replaces the variable in the env of the workflow, and the attacker's value does not reach the agent. A Linux runner and a macOS runner keep upper and lower case distinct, so on a Linux runner and on a macOS runner both variables reach the agent. The rule ignores upper and lower case only in a job whose runs-on decides a Windows runner. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`; reported when adding `variables-writer`, `secrets-writer`.
- **`github-env-write`** — In a run of the linter that adds variables-writer or secrets-writer, a value of vars or secrets that the workflow writes in the env of the job or in the env of the workflow, when a step before the step of the agent writes to $GITHUB_ENV, in every run, a value that is not the attacker's value under the name of the variable that holds the attacker's value (on a Windows runner, also under a name that is the same except for upper and lower case). A variable that a step writes to $GITHUB_ENV replaces the variable of the same name in the env of the job and in the env of the workflow for the steps after the step that writes, so the attacker's value does not reach the agent. The rule does not read a write to $GITHUB_ENV as a write that replaces a variable of the env of the job or of the env of the workflow, because whether the write happens in every run depends on the if of the step, the branches of the run and the steps before, which the rule does not read in full. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`; reported when adding `variables-writer`, `secrets-writer`.
- **`npm-unknown-command`** — A command that runs npm with a word that is not an option and is not the name, an alias name, or the beginning of exactly one name of an npm command, before the name of an npm command that runs code of the checked out tree (for example, npm web ci), in a run step or in a permission of an agent. npm stops with an error at the first word that is not an option when the word is not the name of an npm command, and runs no code of the tree. The rule reads the first word after npm, other than the value of the option --prefix or -C, that is the name or the alias name of an npm command as the npm command. Applies to: `ai-action-excessive-tools.run-code`. Registry status: `todo`; requires `same-file`.
- **`npm-option-value-operand`** — A command that runs npm version, npm uninstall, npm explore or npm edit with no operand, but with an option whose value the rule reads as an operand (for example, npm version --preid beta), in a run step or in a permission of an agent. In that case, npm runs no code of the checked out tree. The rule reads every word after the npm command that is not an option, other than the value of the option --prefix or -C, as an operand. Applies to: `ai-action-excessive-tools.run-code`. Registry status: `todo`; requires `same-file`.
- **`ignored-pnpmfile`** — A command that runs a pnpm command that runs no code of the checked out tree, with the pnpm setting ignore-pnpmfile set to true (for example, pnpm --config.ignore-pnpmfile=true store prune), in a run step or in a permission of an agent. pnpm loads no .pnpmfile.cjs of the tree when the pnpm setting ignore-pnpmfile is true. The rule reads every run of pnpm as a run that runs code of the tree. Applies to: `ai-action-excessive-tools.run-code`. Registry status: `todo`; requires `same-file`.
- **`absolute-path-out-of-tree`** — A command that runs a tool in a directory, or runs a file, that a path out of the checked out tree names, when the path is an absolute path that names the directory of a tool or a file given to an interpreter, or a path that leaves the workspace by .. (for example, pnpm --dir /opt/tool install, bash /opt/x.sh, or npm --prefix ../other ci after a checkout of the tree into the directory pr), in a run step or in a permission of an agent. The rule reads an absolute path, and a path that leaves the workspace by .., as a path that may name a directory of the tree, because the workspace that holds the tree also has an absolute path, and a path that leaves the workspace by .. may come back into the workspace. Applies to: `ai-action-excessive-tools.run-code`. Registry status: `todo`; requires `same-file`.
- **`pytest-path-out-of-tree`** — A command that runs pytest, in a directory of the checked out tree or in a directory that holds the tree, with only paths out of the tree as its arguments (for example, pytest /opt/tests run in the root of the tree, or pytest tests run in the root of the workspace when the tree is in the directory pr), in a run step or in a permission of an agent. In that case, pytest collects no test and loads no conftest.py of the tree. The rule reads the directory that pytest runs in, and every directory under it, as directories whose tests pytest collects. Applies to: `ai-action-excessive-tools.run-code`. Registry status: `todo`; requires `same-file`.
- **`tool-directory-out-of-tree`** — A command that runs a tool, or runs a file by a relative path, in a directory out of the checked out tree that the working-directory of the step, the defaults of the job or of the workflow, or an option of the tool names (for example, npm ci with the working-directory ${{ runner.temp }}, or pnpm -C ${{ runner.temp }}/tool install), in a run step or in a permission of an agent. The rule also reads the tool as a tool that may run in the root of the workspace, because the tool may read the tree in a way that the rule does not read. Applies to: `ai-action-excessive-tools.run-code`. Registry status: `todo`; requires `same-file`.
- **`read-only-token`** — A permission to write with the token, in a job whose token cannot write there: the rule does not read the token's permissions, as an App's token or a PAT may be given. Applies to: `ai-action-excessive-tools.write-token`. Registry status: `todo`; requires `same-file`.
- **`protected-branch`** — Claude-code-action's tag mode push to a branch the agent chooses, in a repository whose rules keep its branches from the run's token. Applies to: `ai-action-excessive-tools.write-token`. Registry status: `todo`; requires `fact`.
- **`old-version`** — A version of the action or its CLI that reads the input otherwise: ai-inference before v2 has no copilot-allow-tools; a gemini-cli pinned by gemini_cli_version to one that reads a coreTools at the top of settings. Applies to: `ai-action-excessive-tools.run-code`, `ai-action-excessive-tools.write-token`, `ai-action-excessive-tools.send-network`. Registry status: `todo`; requires `fact`.
- **`auto-unavailable`** — An auto or a plan mode the run does not start in: a model the provider does not support in auto mode, managed settings that set defaultMode or disableAutoMode, an organization whose policy withholds the auto default, auto mode turned off on the server, or a settings file the step names that sets disableAutoMode; the session starts in Manual, and plan mode without its classifier. Applies to: `ai-action-excessive-tools.auto-mode`. Registry status: `limitation`; decided by `run-time`.
- **`project-mode`** — Claude-code-action whose workspace has a .claude/settings.json or .claude/settings.local.json that sets defaultMode or disableAutoMode, which wins over the settings input; auto there makes the CLI use its built-in default. Applies to: `ai-action-excessive-tools.auto-mode`. Registry status: `todo`; requires `repo-file`.
- **`repo-settings`** — Run-gemini-cli without settings, on a workspace whose .gemini/settings.json, which gemini-cli reads then, limits the tools. Applies to: `ai-action-excessive-tools.run-code`, `ai-action-excessive-tools.send-network`. Registry status: `todo`; requires `repo-file`.
- **`scrub-opt-in`** — A step of claude-code-action or its base-action whose subprocess env scrub an earlier step turns on by writing CLAUDE_CODE_SUBPROCESS_ENV_SCRUB=1 to $GITHUB_ENV, or a container's env or the env key of the step's settings turns on: the CLI starts in the default mode whatever permission mode the step gives the CLI, and the rule, which does not read the scrub from $GITHUB_ENV, from a container's env or from the settings, reports the auto mode, and a command that the edits of acceptEdits change. Applies to: `ai-action-excessive-tools.auto-mode`, `ai-action-excessive-tools.run-code`. Registry status: `todo`; requires `same-file`.
- **`writer-string`** — A string only those who can write to the repository, or moderate or administer its organization, set, which the webhook schema leaves free and the table reads as arbitrary, such as the name of a label (https://docs.github.com/en/issues/using-labels-and-milestones-to-track-work/managing-labels), the reason a comment is hidden (https://docs.github.com/en/communities/moderating-comments-and-conversations/managing-disruptive-comments), the name of an issue field or of its option (https://docs.github.com/en/issues/tracking-your-work-with-issues/using-issues/managing-issue-fields-in-your-organization). Applies to: `ai-action-excessive-tools.setting-value`. Registry status: `todo`; requires `table`.
- **`if-unnarrowed`** — A value that an if compares with strings that the workflow writes in the if (strings compared by == with the value and joined by ||, or the strings of contains(fromJSON('[...]'), value)), where each string has only ASCII letters, digits, spaces, -, _, . and /, does not start with -, and has no - right after a space, where the rule reports the value although the if limits the value to those strings, because the rule does not read the if in one of three forms. (1) A reusable workflow or a composite action gets the value through an input, and the if of a caller that the rule does not read compares the value: a job of another repository that calls the reusable workflow, a job of the repository whose file is not read in the run (paths without the file of the caller and without --read-all), or a step that calls the composite action. The rule reads the if of a calling job of the repository whose file it reads. The rule reports the value in the file of the reusable workflow or the composite action. The value is harmless when the if of every caller of that file, inside and outside the repository, compares the value. (2) The if compares the value under one name, and the script writes the value under another name: for example, the if compares env.BODY, which the env of the step sets to ${{ github.event.comment.body }}, and the script writes ${{ github.event.comment.body }}; or the if compares ${{ github.head_ref }}, and the script writes ${{ github.event.pull_request.head.ref }}. The value is harmless when the two names hold the same value in the step; the rule does not check that the two names hold the same value. (3) The if of a step that uses an action compares a value that the with or the env of the same step holds. At the start of the job, the runner runs the pre step of each action from another repository whose action.yml has runs.pre, under the condition runs.pre-if of that action.yml and not under the if of the step. For the pre step, the runner evaluates the with and the env of the step, and the code of the pre step may read the inputs. The runner runs no pre step of a local action (./). The value is harmless when the action has no pre step, or when the code of the pre step does not read the value. In each form, the value is harmless only where the case of the letters does not change what the value names (the undetected form if-compared). Applies to: `ai-action-excessive-tools.setting-value`. Registry status: `todo`; requires `same-file`.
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
sisakulint --explain ai-action-excessive-tools
sisakulint --root . --rule ai-action-excessive-tools --format json
sisakulint --examples=ai-action-excessive-tools --html ai-action-excessive-tools-examples.html
```

The first command prints the complete rule contract. The second runs only this rule on the current repository. The third renders the release’s embedded examples using each example’s own fact answers. When a repository fact is needed, supply `--repo owner/name` together with appropriate `--facts`, `--fact`, or `--online` options.

## Sources

- [Rule declaration and implementation, v0.4.5](https://github.com/gh-intel/sisakulint/blob/v0.4.5/actions/rules/aiactionexcessivetools.go).
- [Released finding fixtures](https://github.com/gh-intel/sisakulint/tree/v0.4.5/actions/rules/examples/true-positive/ai-action-excessive-tools).
- [Released counterexample fixtures](https://github.com/gh-intel/sisakulint/tree/v0.4.5/actions/rules/examples/true-negative/ai-action-excessive-tools).
- [Registry contract](https://github.com/gh-intel/sisakulint/blob/v0.4.5/actions/lint/schema/registry-v0.json) and [rule selection](https://github.com/gh-intel/sisakulint/blob/v0.4.5/actions/lint/defaultrun.go).
- [CLI and report behavior](https://github.com/gh-intel/sisakulint/blob/v0.4.5/README.md).
