---
title: "unsecure-commands"
weight: 41
---

# `unsecure-commands`

**Security rule**

A value an attacker controls is printed to the log of a step where ACTIONS_ALLOW_UNSECURE_COMMANDS is true, and the runner reads a set-env or add-path command in the log.

This page follows the [Rule declaration](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/unsecurecommands.go) and its released registry. [All current rules and reference version]({{< ref "docs/rules/_index.md" >}}).

<!-- sisakulint-rule-lesson:start -->

## Understand the problem

`ACTIONS_ALLOW_UNSECURE_COMMANDS` re-enables a legacy runner channel in which text printed to the log can change later steps' environment or executable search path. If untrusted input is logged, that input can become a runner instruction even though the shell prints it as quoted data.

### Follow the example

The workflow sets the flag for the job, then echoes an issue title. A title containing a legacy set-env or add-path command can affect the next step. The dangerous setting and the attacker-controlled log write work together; the title need not break the shell's quoting.

The following YAML is an analysis example adapted from the released fixtures. Its action references, sample files, and supplied facts illustrate the rule; they are not a deployment recipe.

```yaml
on: issues
permissions: {}
jobs:
  j:
    runs-on: ubuntu-latest
    env:
      ACTIONS_ALLOW_UNSECURE_COMMANDS: true
    steps:
      - env:
          TITLE: ${{ github.event.issue.title }}
        run: |
          echo "issue: $TITLE"
      - run: echo next
```

### Change the relevant boundary

Remove the enabling flag and migrate intentional state transfer to `GITHUB_ENV` or `GITHUB_PATH` using a correct data format. The comparison removes the flag. The runner rejecting a legacy command can still fail the writing step, so test the workflow's error behavior as well as removing the security exposure.

```yaml
on: issues
permissions: {}
jobs:
  j:
    runs-on: ubuntu-latest
    steps:
      - env:
          TITLE: ${{ github.event.issue.title }}
        run: |
          echo "issue: $TITLE"
      - run: echo next
```

### Read the result in context

The modern files still need protection from untrusted newlines or paths. The current `deprecated-commands` ID also remains available as a quality rule for explicit obsolete command use; it is not a removed rule ID. Security reporting for attacker-controlled legacy set-env/add-path logging belongs here.

| Input | Selected-rule result | Exit status |
|---|---|---|
| Problem example | `unsecure-commands.controlled` (1 confirmed) | `1` |
| Comparison example | No finding from this selected rule | `0` |

These results were reproduced with the official **v0.5.0** binary, selecting only this rule and using the corresponding fixture facts. No workflow command was executed. A zero result for the comparison is scoped to this rule and these facts; other rules can still report findings. Quality findings do not set security exit bits.

[Problem source](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-positive/unsecure-commands/controlled.yml) · [Problem facts](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-positive/unsecure-commands/controlled.facts.json) · [Comparison source](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-negative/unsecure-commands/controlled.yml) · [Comparison facts](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-negative/unsecure-commands/controlled.facts.json). The sources retain the fixture authors’ situation and expected-behavior notes. The displayed comparisons include focused editorial changes where a test counterexample alone would not provide a useful remedy.

To inspect the problem fixture, save its source and fact file in one directory and run:

```bash
sisakulint --root . --rule unsecure-commands \
  --facts controlled.facts.json \
  controlled.yml
```

**Related checks:** [deprecated-commands]({{< ref "docs/rules/deprecated-commands.md" >}}) · [set-output-injection]({{< ref "docs/rules/set-output-injection.md" >}}) · [envvar-injection]({{< ref "docs/rules/envvar-injection.md" >}}) · [envpath-injection]({{< ref "docs/rules/envpath-injection.md" >}}).

<!-- sisakulint-rule-lesson:end -->

## Scope and selection

| Property | Behavior |
|---|---|
| Rule ID | `unsecure-commands` |
| Inputs | workflow files, action metadata files (`action.yml` / `action.yaml`) |
| Default selection | `always` |
| Maximum severity | `critical`; individual finding kinds are listed below |

Runs in the default selection unless `--skip-rule` excludes it.

Severity belongs to the finding kind. Certainty is separate: a finding can be `confirmed` or depend on an unanswered fact (`conditional`); a place that the rule cannot decide is reported as `inconclusive`. See [reading results]({{< ref "docs/rules/_index.md" >}}#reading-results).

**Expected state:** No step has ACTIONS_ALLOW_UNSECURE_COMMANDS true; environment variables are written to $GITHUB_ENV and paths to $GITHUB_PATH.

## Findings and remedies

The detection text below is the release registry’s template. Braced names stand for report arguments; it is not an example of scan output.

### `unsecure-commands.controlled`

**Severity:** `critical`.

```text
the value of {expr_ref} is printed to the log of a step where ACTIONS_ALLOW_UNSECURE_COMMANDS is true, as set in {flag}, and an attacker who controls the value on {controlled_on} can write a set-env or add-path command in the value
```

**Consequence:** The runner reads a line of the output that holds ##[set-env name=NAME;]value, or starts with ::set-env, as a command that sets the environment variable NAME of the steps after the step; a set-env of BASH_ENV makes the bash of each step after the step run code of the attacker, and an add-path puts a directory of the attacker before the PATH of the steps after the step.

**Remedy:** Rewrite the steps that print set-env or add-path commands to write $GITHUB_ENV and $GITHUB_PATH instead, then remove ACTIONS_ALLOW_UNSECURE_COMMANDS; if the flag must stay, print values an attacker controls only between ::stop-commands::TOKEN and ::TOKEN::, where TOKEN is a value the step chooses at random for each run (the rule does not read stop-commands and keeps reporting the step).

**Facts used by this finding kind:** `repo.pull-request-target-allowed`, `repo.fork-pr-app-checks`, `repo.merge-commit-app-checks`.

[Finding fixture](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-positive/unsecure-commands/controlled.yml) · [Counterexample fixture](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-negative/unsecure-commands/controlled.yml).

### `unsecure-commands.wiki`

**Severity:** `high`.

```text
the value of {expr_ref} is printed to the log of a step where ACTIONS_ALLOW_UNSECURE_COMMANDS is true, as set in {flag}, and an attacker who controls the value on gollum alone can make the value hold an add-path command; for the name of a wiki page (page_name), the attacker does so through the title of the page: GitHub makes the name of the page from the title that the attacker writes, turns each blank of the title into a - after trimming the blanks at the head and the end of the title, and turns each - that the attacker writes in the title into the character U+2010, so that the attacker writes a blank where the command needs a -: the title ::add path::DIR makes the name ::add-path::DIR, and the title ##[add path]DIR makes the name ##[add-path]DIR
```

**Consequence:** The runner reads a line of the output that holds ##[add-path]DIR anywhere in the line, or that starts with ::add-path::DIR, as a command that puts the directory DIR before the PATH of the steps after the step, so that an executable of the attacker in DIR runs in place of the program that a step after the step calls by name; the title ##[add path]DIR of a wiki page makes the name ##[add-path]DIR, and the title ::add path::DIR makes the name ::add-path::DIR.

**Remedy:** Rewrite the steps that print set-env or add-path commands to write $GITHUB_ENV and $GITHUB_PATH instead, then remove ACTIONS_ALLOW_UNSECURE_COMMANDS; if the flag must stay, print values an attacker controls only between ::stop-commands::TOKEN and ::TOKEN::, where TOKEN is a value the step chooses at random for each run (the rule does not read stop-commands and keeps reporting the step).

**Facts used by this finding kind:** `repo.wiki-open`.

[Finding fixture](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-positive/unsecure-commands/wiki.yml) · [Counterexample fixture](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-negative/unsecure-commands/wiki.yml).

## Automatic fixes

This rule declares **no automatic fix**. Follow the remedy for the finding and review the workflow’s behavior after changing it.

## Coverage and uncertainty

These declarations are part of the rule, not exceptions to ignore. An undetected form produces no finding of the stated kind. An inconclusive result identifies a place the analysis could not decide. A false-positive form describes a known case where the reported consequence does not occur.

### Undetected forms

The registry explains why each form does not produce the finding kinds listed. `no-added-gain` concerns this rule’s threat; it is not a general safe-workflow verdict. Forms marked `todo` or `limitation` can still have the reported consequence.

{{< details "28 declared undetected forms" >}}

- **`wiki-summary`** — The summary of a wiki page (github.event.pages[*].summary) in a job that runs on gollum: the rule reads the summary as a value that nobody writes. The gollum payloads that the authors of the linter saw had a null summary each time: for pages made and edited on the web interface of GitHub and pushed by git, an edit message on the web interface and a commit message of git did not go into the summary. The authors saw only pages that the owner of a public repository made and edited, and did not try an edit by an account with no role in the repository. Applies to all finding kinds of this rule. Registry status: `limitation`; decided by `run-time`.
- **`fork-review`** — A job on pull_request_review or pull_request_review_comment that runs only for a pull request from a fork, such as a job whose if: condition is github.event.pull_request.head.repo.full_name != github.repository: the run of a review that the attacker writes on the pull request of another person from a fork has the secrets of the repository or a token that writes only where a private repository gives secrets or a token that writes to the runs of pull requests from forks (repo.fork-pr-secrets, repo.fork-pr-write-tokens). The rule does not read the facts repo.fork-pr-secrets and repo.fork-pr-write-tokens for the runs of a review, and does not count the run of a review of a pull request from a fork as a run of the attacker. When the attacker opened the pull request from a fork, a review of that pull request gives the attacker nothing more than the pull request itself gives: the run takes the workflow of the merge commit of the pull request (GitHub's documentation gives refs/pull/&lt;n&gt;/merge as the ref of the run of a review), and the attacker can change that workflow in the pull request. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.
- **`if-compared`** — A value that an if compares with strings that the workflow writes in the if (strings compared by == with the value and joined by ||, or the strings of contains(fromJSON('[...]'), value)), where each string has only ASCII letters, digits, spaces, -, _, . and /, does not start with -, and has no - right after a space. The if of the job limits the value in every step of the job, and the if of a step with a run: script limits the value in that step only. In those steps the value equals one of the strings when the case of the letters is ignored, so the rule does not report the value. The attacker still chooses the case of each letter of the value. GitHub's server, which evaluates the if of a job, also takes the Kelvin sign as equal to the letter k and the long s as equal to the letter s; the runner, which evaluates the if of a step, takes the Kelvin sign as equal to the letter k. Where the case of a letter changes what the value names, such as a command, a variable, a file on a file system that tells names apart by their case (the default file system of a Linux runner), a host or a tool, the choice of the case can cause harm. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`split-env-name`** — A variable named by the part of a key of env before the first =, such as A for the key A=B, which the runner sets to the rest of the key, =, and the value (in a step in a job's container, to the rest of the key alone): the rule reads a variable of env by a key equal to the name of the variable. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`outside-caller`** — A reusable workflow or composite action that has a caller outside the inputs or outside the repository, which is the condition that separates this form from the false positive form callers-unknown (every caller is among the inputs and in the same repository): a caller in another repository runs it on an event, or with a value, an attacker controls: the caller's run has the caller's token and secrets, not the repository's. Applies to all finding kinds of this rule. Registry status: `no-added-gain`.
- **`pull-request`** — A job that runs only on pull_request, in one of two cases. In the first case, only the pull requests of the repository run the workflow: the author of a pull request can change the workflow itself, so the run of the job gives the author what the run has (read-only from a fork, or what a private repository sends to the runs of pull requests from forks: secrets, a token that writes) without the flaw of the rule, and the flaw of the rule adds nothing to what the author gets. In the second case, a ruleset of the organization or the enterprise runs the workflow on the pull requests of its other repositories (Require workflows to pass before merging, of GitHub Enterprise): the author of such a pull request cannot change the workflow, and whether the run has more than the pull_request workflow of the author would get (the token, secrets) is known from GitHub's documentation only, as no such run was observed; making a required check pass is outside the threat model of the rule. The workflow does not say which case holds, and the rule does not read which case holds. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.
- **`dispatch`** — A value of the event of workflow_dispatch other than its inputs, in a job that runs only on workflow_dispatch: the event has the ref, which is a branch or a tag that the repository already has, and values that GitHub fills, such as the login of the account that dispatches the workflow; the event has no text of an issue, a comment or a pull request. Whoever dispatches the workflow chooses the ref and the inputs of the dispatch, and nothing else of the event. A token that cannot change the files of the repository can dispatch the workflow, such as a fine-grained token that has the permission Actions with write access and no permission Contents. The rule reports an input of the dispatch with the inconclusive kind input-dispatch. Applies to all finding kinds of this rule. Registry status: `no-added-gain`.
- **`repository-dispatch`** — A value of the client_payload of repository_dispatch (github.event.client_payload): only a credential with write access to the permission Contents of the repository can send repository_dispatch, and the credential premise assumes that no attacker holds such a credential; the sender chooses the whole client_payload. Applies to all finding kinds of this rule. Registry status: `no-added-gain`.
- **`app-written`** — A value that an app outside GitHub Actions writes into a field of a commit status or a check run (the fields context, description and target_url of status; the fields name, output, details_url and external_id of check_run): the app may copy a value of a pull request from a fork into the field, such as the name of a job that a configuration file of the pull request gives to an outside CI; the rule reads the field as a field whose value the app chooses. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.
- **`deployment-status`** — A value of the payload of deployment_status, such as the SHA of the deployment (deployment.sha), when an app outside GitHub Actions makes a deployment and a status of the deployment for a commit of a pull request from a fork: no run of deployment_status started when the authors of the linter tried this, and why the run did not start was not found; the rule does not read deployment_status as an event that an attacker starts. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.
- **`dispatch-relay`** — A workflow on an event of an attacker that puts a value the attacker writes into the client_payload of a repository_dispatch that the workflow sends (gh api with client_payload to the endpoint dispatches, peter-evans/repository-dispatch), and a workflow on repository_dispatch that uses the value: the flaw is in the workflow that sends the repository_dispatch, and the rule does not read what a workflow sends to another workflow. Applies to all finding kinds of this rule. Registry status: `todo`; requires `repo-file`.
- **`dispatch-input-call`** — An input of workflow_dispatch that a caller of the same repository passes, as an input of the call (under the key with: of the calling job or step), to a reusable workflow or a composite action, which uses the input as a value: the one who dispatches the caller chooses the value, and the rule reads the events of a called workflow or action from the table of the callers, and does not follow the value of an input of workflow_dispatch that the caller gives. Applies to all finding kinds of this rule. Registry status: `todo`; requires `repo-file`.
- **`not-attacker`** — Secrets, vars, runner, the outcome of a step, the result of a job. A run of the linter that adds the attacker variables-writer reports a reference of vars where the rule reads the value as written by the attacker, and a run of the linter that adds the attacker secrets-writer reports such a reference of secrets except secrets.GITHUB_TOKEN (--add-attacker); no run reports runner, the outcome of a step or the result of a job. Applies to all finding kinds of this rule. Registry status: `no-added-gain`; reported when adding `variables-writer`, `secrets-writer`.
- **`merged-pusher`** — A value that the author of a pull request writes in the profile of the account of the author (the profile name, the public email of the profile), in github.event.pull_request.merged_by of a merged pull request, or in github.event.pusher of the push that GitHub makes when GitHub merges a pull request by a rebase, by auto-merge or from a merge queue: the rule reads merged_by and the pusher as the account that merged or pushed, and the account that merged or pushed holds a credential that can merge or push; whether GitHub sets merged_by of a merged pull request, or the pusher of the push that GitHub makes when GitHub merges a pull request by a rebase, by auto-merge or from a merge queue, to the account of the author of the merged pull request was not checked. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.
- **`compared`** — A sub-expression that is a bool or a hash, because the context is compared, negated, or given to contains, startsWith, endsWith or hashFiles: only that sub-expression is exempt, and a context that &amp;&amp; or || writes out as the value itself (github.event.issue.title || 'x') is still reported. Applies to all finding kinds of this rule. Registry status: `no-added-gain`.
- **`new-activity-type`** — An activity type GitHub added after the schemas the tables are made from, written in types: a value of types the tables do not have is dropped, as GitHub drops one it has no such activity type for. Applies to all finding kinds of this rule. Registry status: `todo`; requires `pin-update`.
- **`other-shell`** — A run of pwsh, cmd or python, and a run whose shell the rule cannot determine to be bash or sh: a shell: value whose command is not bash or sh, such as pwsh -File {0}; a shell: value of bash or sh with an option that the rule does not read, such as bash -c 'make' {0}, bash -v {0} or bash -O extglob {0}; a shell: value that names bash or sh by a path, such as /usr/bin/bash -e {0}, on a runner where the rule does not know that the path exists (any runner other than one whose runs-on is a single label that starts with ubuntu-, or with macos- for /bin/bash and /bin/sh) or in a step of a composite action; a shell: that is an expression; or a step without shell: whose job and workflow have no defaults.run.shell and whose job has a runs-on that is not a single label that starts with ubuntu-, macos- or windows-, such as self-hosted or an expression: the rule reads the runs of bash and sh only. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`script-var`** — A shell variable the script sets (from a file, an API, the value of env through an assignment) or a positional parameter of a function, printed to the log. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`decoded-escape`** — The title of a wiki page printed by a command that decodes escapes in the value (printf with the value in its format, echo -e, printf %b): the attacker writes \055 in the title, the command prints a - in its place, and the printed line can hold ##[set-env name=NAME;]value; the rule reads the title as holding no -. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`runner-environment`** — ACTIONS_ALLOW_UNSECURE_COMMANDS in the environment of the process of a self-hosted runner, which the runner reads first: the workflow does not hold the variable. Applies to all finding kinds of this rule. Registry status: `limitation`; decided by `run-time`.
- **`other-output`** — A value an attacker controls that a command other than echo, printf, cat and tee prints: cat of a file of a pull request, git log, jq of $GITHUB_EVENT_PATH, the output of an action; also what a descriptor that exec points at the log (exec 3&gt;&amp;1) prints, and what goes to the log through a process substitution (exec &gt; &gt;(tee -a build.log)). Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`background-step`** — A value printed by a background step, where the step after the background step starts before the background step is done: whether the env of a step that starts after the printed line gets the value was not checked. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`caller-flag`** — A value printed by a step of a composite action whose caller has ACTIONS_ALLOW_UNSECURE_COMMANDS true in the env of the job or the step: the rule reads the flag of the steps of the action alone; whether the steps of the action get the flag of the caller was not checked. Applies to all finding kinds of this rule. Registry status: `todo`; requires `repo-file`.
- **`post-step`** — A value printed in the last step of a job, when the post step of an action the job uses runs after the last step: whether set-env and add-path reach a post step was not checked. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.
- **`caller-steps`** — A value printed in the last step of a composite action: set-env and add-path reach the steps of the caller after the action, which the rule does not read. Applies to all finding kinds of this rule. Registry status: `todo`; requires `repo-file`.
- **`insider-association`** — An if that lets in MEMBER or COLLABORATOR by the author_association of the issue, the pull request or the discussion the run is of, which the following pass: a member or a collaborator whose repository role is Read only, who gets, in the run, a token that writes and the secrets, more than what the Read role gives; the account of such a member or collaborator, taken over; and an outsider who becomes a MEMBER with the Read role, in an organization that lets anyone become a member (a bot that invites whoever asks). A member or a collaborator whose role is Triage or above holds a credential that can add a label or write to the repository, which the credential premise assumes no attacker holds. Who is a member, and with what role, is not in the workflow. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`; reported when adding `read-member`, `triage-account`, `writer-issues-token`, `required-reviewer`.
- **`remote-callee`** — A job or a step inside a reusable workflow of another repository (uses: owner/repo/.github/workflows/&lt;file&gt;@&lt;ref&gt;) whose content the fact workflow.definition does not give. For every rule: a run that does not ask the fact (a run without --online and without the answer in --facts). For a quality rule, also: a run where the linter asked the fact and got no answer (an answer of unknown: the GitHub API did not give the file), and a call deeper than the 3 levels of reusable workflows that the linter reads, for which the linter does not ask the fact. The rule reads a reusable workflow of another repository only from the answer of workflow.definition. For a rule that is not a quality rule (a rule with a threat), the last two forms are the inconclusive kind remote-callee-unknown, not this form. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.
- **`remote-caller`** — A reusable workflow or a composite action that a caller in another repository runs (uses: owner/repo/path@ref): the caller runs it with its own event, its own token, its own secrets and its own with values, which the linter does not read, so the rule reads the callee only through the callers that are among the inputs and through the worst case of the events. Applies to all finding kinds of this rule. Registry status: `limitation`; decided by `remote-caller`.

{{< /details >}}

### Inconclusive results

These places are surfaced as inconclusive. Review the place; when the declared uncertainty concerns an external fact, supplying it may resolve the result. `--accept` records a reviewed inconclusive result.

{{< details "17 declared inconclusive results" >}}

- **`flag-expression`** — ACTIONS_ALLOW_UNSECURE_COMMANDS as a ${{ }}, or an env of the step that is all an expression, or written to $GITHUB_ENV with a value not in the run. Registry status: `limitation`; decided by `run-time`.
- **`structured-value`** — A value where whether an attacker can write ##[ and ] in the value was not checked, such as a structured value (a URL, or github.event.forkee.description, which is the description of a fork; the account that makes the fork writes the description, and the description holds no line break): the email of a git commit is checked and reported, and the names of refs and repositories hold no [. The title of a wiki page is not of this kind: the title holds no -, so the title as written holds no command whose name has a -, and the rule reports nothing on the title (a command that decodes escapes can make a - of the title: decoded-escape). Registry status: `todo`; requires `fact`.
- **`step-output-run`** — The output of a step that runs a script (steps.&lt;id&gt;.outputs), which the script writes to $GITHUB_OUTPUT, unless the script writes the output only as literal text and ${{ }} of which no reference is one that an attacker controls or one that is inconclusive. Registry status: `todo`; requires `same-file`.
- **`step-output-local-action`** — The output of a step that uses a local action (./, in the workspace of the job, which is the repository that the job checks out; $/, the repository of the action). Registry status: `todo`; requires `repo-file`.
- **`step-output-remote-action`** — The output of a step that uses an action of another repository. Registry status: `todo`; requires `fact`.
- **`step-output-docker`** — The output of a step that runs a Docker image (docker://), which the image writes at run time. Registry status: `limitation`; decided by `run-time`.
- **`job-output`** — The output of another job of the workflow (needs.&lt;id&gt;.outputs), unless the value of the output in jobs.&lt;id&gt;.outputs is literal text and outputs of steps that run a script, and each of the scripts writes the output of the step only as literal text and ${{ }} of which no reference is one that an attacker controls or one that is inconclusive. Registry status: `todo`; requires `same-file`.
- **`job-output-local-call`** — The output of a job that calls a reusable workflow of the same repository. Registry status: `todo`; requires `repo-file`.
- **`job-output-remote-call`** — The output of a job that calls a reusable workflow of another repository. Registry status: `todo`; requires `fact`.
- **`input-dispatch`** — An input of workflow_dispatch (inputs, github.event.inputs): whoever dispatches the workflow chooses the value of the input. A credential whose only write access is to the permission Actions can dispatch the workflow, and the credential premise keeps the holder of such a credential as a possible attacker; the linter does not know whether such a credential exists or who holds it. The rule reports the value in a job with an environment that has required reviewers too, where a required reviewer of the environment can stop the run. An input of the type choice gives no such place when each option is written out of ASCII letters, digits and -_.,:/@+= alone and workflow_call declares no input of the same name: GitHub refuses a dispatch whose value of an input of the type choice is not one of the options of the input (HTTP 422, observed on 2026-12-01 with gh workflow run and with the REST API, also for a default that is not one of the options), and the input is empty on a run of another event. Registry status: `limitation`; decided by `dispatcher`.
- **`input-call`** — An input of a reusable workflow or a composite action (inputs), which the caller gives. Registry status: `todo`; requires `repo-file`, `fact`.
- **`matrix`** — A value of a matrix that is not written out in the workflow, in a matrix where a ${{ }} gives values (a matrix value written out of letters, digits and -_.,:/@+= alone is no code). Registry status: `todo`; requires `same-file`.
- **`env-unset`** — An env the workflow does not set, which a step before may set at run time ($GITHUB_ENV). Registry status: `todo`; requires `same-file`, `fact`.
- **`env-dynamic`** — A variable of the env of the workflow, a job or a step, where the whole env of the workflow, the job or the step is one ${{ }}. Registry status: `todo`; requires `same-file`.
- **`env-whole`** — The whole env (toJSON(env)), or an env whose name is not known, which has what steps set at run time. Registry status: `todo`; requires `same-file`, `fact`.
- **`call-body-unknown`** — A call of a function after the rule has read the bodies of the functions at 4,096 calls in the script, such as a call after a chain of functions in which each function calls the next function twice (f1() { f0; f0; }; ... f13() { f12; f12; }; f13; w): the rule does not read the bodies of the functions at the calls past the 4,096 calls, so the rule does not decide the assignments, the writes, the prints and the requests in the bodies of the functions at the calls past the 4,096 calls. Registry status: `todo`; requires `same-file`.
- **`remote-callee-unknown`** — A job that calls a reusable workflow of another repository, when the linter asked the fact workflow.definition for the reusable workflow and got no answer (the token that the linter uses cannot read the file, the file is larger than the limit, or the linter has used up the requests it may send to the GitHub API), or when the call is deeper than the 3 levels of reusable workflows that the linter reads, for which the linter does not ask the fact: the rule does not read the jobs and the steps of the reusable workflow. Registry status: `todo`; requires `fact`.

{{< /details >}}

### Known false-positive forms

A fact listed for a form can remove that finding when the answer rules out its consequence.

{{< details "12 declared known false-positive forms" >}}

- **`lastpipe-not-literal`** — A variable of the env of the step that the script sets again in the last command of a pipeline after a shopt -s lastpipe whose option name the script does not write as a literal word (shopt -s "$o"): bash runs the last command of the pipeline in the shell that runs the pipeline, so after the pipeline the variable holds the value that the script sets, and the rule reads the variable as holding the value of the env. Applies to: `unsecure-commands.controlled`. Registry status: `todo`; requires `same-file`.
- **`name-not-literal`** — A variable of the env of the step that the script sets again by an assignment whose variable name the script does not write as a literal word, and whose name n does not hold one literal name on every path to it (n=$(printf TITLE); declare "$n=echo safe"): bash assigns the word after = to the variable whose name is the value of n, so after the assignment the variable of the env holds the word that the script assigns, and the rule still reads the variable as holding the value of the env of the step. Applies to: `unsecure-commands.controlled`. Registry status: `todo`; requires `same-file`.
- **`fork-flag-review`** — A job on pull_request_review or pull_request_review_comment whose if: condition lets the job run only when the head repository of the pull request is a fork, such as a job whose if: condition is github.event.pull_request.head.repo.fork: on a pull request from a branch of the repository, the head repository is the repository itself, so in a repository that is not a fork the job runs only for a review of a pull request from a fork. The run of a review of a pull request from a fork has the secrets of the repository or a token that writes only where a private repository gives secrets or a token that writes to the runs of pull requests from forks (the undetected form fork-review). The rule does not read whether the repository that runs the workflow (not the head repository of the pull request) is a fork, and reports the job as if the job ran for a review of a pull request from a branch of the repository. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.
- **`writer-string`** — A string only those who can write to the repository, or moderate or administer its organization, set, which the webhook schema leaves free and the table reads as arbitrary, such as the name of a label (https://docs.github.com/en/issues/using-labels-and-milestones-to-track-work/managing-labels), the reason a comment is hidden (https://docs.github.com/en/communities/moderating-comments-and-conversations/managing-disruptive-comments), the name of an issue field or of its option (https://docs.github.com/en/issues/tracking-your-work-with-issues/using-issues/managing-issue-fields-in-your-organization). Applies to all finding kinds of this rule. Registry status: `todo`; requires `table`.
- **`if-unnarrowed`** — A value that an if compares with strings that the workflow writes in the if (strings compared by == with the value and joined by ||, or the strings of contains(fromJSON('[...]'), value)), where each string has only ASCII letters, digits, spaces, -, _, . and /, does not start with -, and has no - right after a space, where the rule reports the value although the if limits the value to those strings, because the rule does not read the if in one of three forms. (1) A reusable workflow or a composite action gets the value through an input, and the if of a caller that the rule does not read compares the value: a job of another repository that calls the reusable workflow, a job of the repository whose file is not read in the run (paths without the file of the caller and without --read-all), or a step that calls the composite action. The rule reads the if of a calling job of the repository whose file it reads. The rule reports the value in the file of the reusable workflow or the composite action. The value is harmless when the if of every caller of that file, inside and outside the repository, compares the value. (2) The if compares the value under one name, and the script writes the value under another name: for example, the if compares env.BODY, which the env of the step sets to ${{ github.event.comment.body }}, and the script writes ${{ github.event.comment.body }}; or the if compares ${{ github.head_ref }}, and the script writes ${{ github.event.pull_request.head.ref }}. The value is harmless when the two names hold the same value in the step; the rule does not check that the two names hold the same value. (3) The if of a step that uses an action compares a value that the with or the env of the same step holds. At the start of the job, the runner runs the pre step of each action from another repository whose action.yml has runs.pre, under the condition runs.pre-if of that action.yml and not under the if of the step. For the pre step, the runner evaluates the with and the env of the step, and the code of the pre step may read the inputs. The runner runs no pre step of a local action (./). The value is harmless when the action has no pre step, or when the code of the pre step does not read the value. In each form, the value is harmless only where the case of the letters does not change what the value names (the undetected form if-compared). Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`stopped-commands`** — A value printed between ::stop-commands::TOKEN and ::TOKEN::, where TOKEN is a value the step chooses at random for each run, and the runner reads no command. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`callers-unknown`** — A reusable workflow or a composite action when all of the following are true: the rule does not know all of the callers of the reusable workflow or the composite action; every workflow that runs the reusable workflow or the composite action (directly, or through another reusable workflow or composite action) is a workflow in the same repository; and the rule would report no finding of the finding kind if the rule read the reusable workflow or the composite action only on the events on which the workflows in the same repository run the reusable workflow or the composite action (for example, every workflow that runs the reusable workflow or the composite action runs only on push). When the rule does not know all of the callers, the rule can read the reusable workflow or the composite action on every event (the worst case). For example, the rule does not know all of the callers when no caller is among the inputs; when the inputs are not the whole repository; for a composite action, when an input is excluded or cannot be read; when a caller names the reusable workflow or the composite action by a name of the form owner/repo/path@ref instead of by a ./ path, in which owner/repo is the repository that the --repo flag names, or is any repository when no --repo flag is given; when a step names the composite action by a ./ path, and either no checkout step runs before that step or the last checkout step before that step is not a plain checkout step (a plain checkout step has no ref input, no repository input and no path input); when a step inside a composite action names another composite action by a ./ path; or when the rule does not know all of the callers of a caller. Applies to all finding kinds of this rule. Registry status: `todo`; requires `repo-file`.
- **`pull-request-target-blocked`** — A workflow whose on has pull_request_target and no other event (no workflow_call event either), in a repository whose Actions policies block the runs of the workflow on pull_request_target (repo.pull-request-target-allowed false): an event policy that an administrator sets without pull_request_target among the allowed events, or the default policy that GitHub adds to a public repository without an applicable event policy, from the time when GitHub enforces the default policy on the repository. GitHub's documents say that GitHub evaluates the policies before a run, and that a run that a policy does not allow fails with an error. The documents do not say whether a job of such a run starts before the run fails; the rule assumes that no job of such a run starts. Applies to: `unsecure-commands.controlled`. Facts that can resolve this form: `repo.pull-request-target-allowed` (the answer `false` removes the finding).
- **`actions-policy`** — A run that the Actions policies of the repository block, in four cases where the rule does not take the policies into account. First, an event policy that blocks an event of the attackers other than pull_request_target (such as issue_comment) in a workflow whose on has that event: the rules ask a fact only for pull_request_target. Second, an actor rule that does not allow the account of the attacker (for example, an actor rule that allows only the repository roles with write access): repo.pull-request-target-allowed is one value for all the runs of a workflow file on pull_request_target, and an actor rule blocks a run by the account that starts the run, so the fact cannot tell what an actor rule blocks. Third, a workflow whose on has pull_request_target and another event: the rule does not ask repo.pull-request-target-allowed for such a workflow, because a run on the other event can reach the job. When the if of the job is false on the other event, so that the job runs only on pull_request_target, and a policy blocks pull_request_target, the finding is a false positive. Fourth, a reusable workflow (on workflow_call) or an action that only workflows on pull_request_target call: the rule asks repo.pull-request-target-allowed only of a workflow whose on has pull_request_target, not of the reusable workflow or the action, so a finding in the reusable workflow or the action is still reported when the policies block the runs of every caller. Applies to: `unsecure-commands.controlled`. Registry status: `todo`; requires `fact`.
- **`app-checks-unasked`** — A run of status, check_suite or check_run in a repository where no app outside GitHub Actions makes a commit status or a check run for a commit that the attacker of the finding writes: the facts that the finding kind asks are false (repo.fork-pr-app-checks for a commit of a pull request from a fork, repo.merge-commit-app-checks for a commit that the merge of a pull request puts in a branch of the repository). In two cases, the rule does not ask these facts, and reports the finding whatever the values of the facts are. First, a workflow whose on has an event other than status, check_suite and check_run: the rule decides whether to ask the facts from the events of on alone, and does not read the if of the job, so the rule does not ask the facts even when the if of the job lets the job run only on status, check_suite or check_run. Second, a reusable workflow (on workflow_call) or an action (an action has no on) that only workflows on status, check_suite or check_run call: the rule asks the facts only of a workflow whose on has only events among these three, not of the reusable workflow or the action, so the rule reports a finding in the reusable workflow or the action whatever the values of the facts are. Applies to: `unsecure-commands.controlled`. Registry status: `todo`; requires `same-file`, `repo-file`.
- **`actions-not-allowed`** — A workflow whose run GitHub does not start, or a job that GitHub fails in the step "Set up job", because of the setting of allowed actions of GitHub (the fact repo.allowed-actions, which the quality rule allowed-actions reads): GitHub does not start a run of a workflow that has a uses, or that calls a reusable workflow that has a uses, that the setting does not allow, and fails a job before any step of the job runs when a step of a composite action that the job runs has a uses that the setting does not allow, or when the setting requires a full commit SHA and a step names an action by a tag or a branch. The harm that the finding reports happens only when GitHub runs the workflow or the job, and the rule does not read repo.allowed-actions. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.
- **`fork-pull-request`** — A job that runs only for a pull request from a fork (pull_request, pull_request_review or pull_request_review_comment, with an if that compares github.event.pull_request.head.repo.fork with true, or github.event.pull_request.head.repo.full_name with github.repository), in a repository that is not a fork, in a run of the linter that adds variables-writer or secrets-writer: the rule reads each value of vars and secrets as a value that the attacker writes in every workflow run of the event; the workflow run for a pull request from a fork has no secret except GITHUB_TOKEN, and the GITHUB_TOKEN of such a workflow run only reads, unless the settings of a private repository send secrets, or a GITHUB_TOKEN with write access, to the workflow runs for pull requests from forks (the facts repo.fork-pr-secrets and repo.fork-pr-write-tokens), and the attacker who writes a variable or a secret gets nothing from the job that the author of the pull request does not get from the code of the pull request. A job with no such if, in a repository where every pull request comes from a fork, is a false positive in the same way. The linter reads a workflow run for a pull request from a fork and a workflow run for a pull request from a branch of the repository in the same way. A fix: the linter splits the workflow runs of the three events into the runs for a pull request from a fork and the runs for a pull request from a branch of the repository, reads the comparisons of the if with the fork in each, and counts a run for a pull request from a fork only when the facts repo.fork-pr-secrets or repo.fork-pr-write-tokens say that the run gets secrets or a GITHUB_TOKEN with write access. A job with no such if keeps the runs for a pull request from a branch of the repository, and the finding stays. A fact of the rulesets of the repository (a ruleset with the rule Restrict creations on every branch and no actor that may bypass the ruleset) could say that no new branch, and so no pull request from a new branch, can be made, and remove a part of the false positives of a job with no such if; the actors that may bypass a ruleset, the branches made before the ruleset and the names of branches outside the patterns of the ruleset remain. The fix is not observed on GitHub. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`, `fact`; reported when adding `variables-writer`, `secrets-writer`.

{{< /details >}}

## Inspect this rule

With `sisakulint` on `PATH`:

```bash
sisakulint --explain unsecure-commands
sisakulint --root . --rule unsecure-commands --format json
sisakulint --examples=unsecure-commands --html unsecure-commands-examples.html
```

The first command prints the complete rule contract. The second runs only this rule on the current repository. The third renders the release’s embedded examples using each example’s own fact answers. When a repository fact is needed, supply `--repo owner/name` together with appropriate `--facts`, `--fact`, or `--online` options.

## Migration from older rule IDs

Earlier releases used `deprecated-commands` for checks now covered wholly or partly by this rule. The ID `deprecated-commands` remains selectable as a **quality rule**. See the [published migration mapping](https://github.com/gh-intel/sisakulint/blob/v0.5.0/MIGRATION.md#6-rule-names-and-the-rules-that-run).

## Sources

- [Rule declaration and implementation, v0.5.0](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/unsecurecommands.go).
- [Released finding fixtures](https://github.com/gh-intel/sisakulint/tree/v0.5.0/actions/rules/examples/true-positive/unsecure-commands).
- [Released counterexample fixtures](https://github.com/gh-intel/sisakulint/tree/v0.5.0/actions/rules/examples/true-negative/unsecure-commands).
- [Registry contract](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/lint/schema/registry-v0.json) and [rule selection](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/lint/defaultrun.go).
- [CLI and report behavior](https://github.com/gh-intel/sisakulint/blob/v0.5.0/README.md).
