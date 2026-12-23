---
title: "cache-poisoning"
weight: 20
---

# `cache-poisoning`

**Security rule**

A job that an attacker's event runs, which no one approves, has a cache-mode that saves to the cache of the default branch's scope: what the attacker saves there, through a flaw that runs their code or by the job's own steps, later runs of the repository restore and run.

This page follows the [Rule declaration](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/cachepoisoning.go) and its released registry. [All current rules and reference version]({{< ref "docs/rules/_index.md" >}}).

<!-- sisakulint-rule-lesson:start -->

## Understand the problem

A cache crosses workflow-run boundaries. A job that writes files into a cache can influence a later job that restores and executes those files. The important combination is attacker influence over the saved content and permission to save into a cache scope that a more trusted run will consume.

### Follow the example

A comment on a pull request starts a job on the default branch's scope. The job checks out the pull request head and saves its `dist` directory. No injected shell command is necessary: the checked-out files are already controlled by the pull request author, and the cache action's save behavior can publish them for a later restore.

The following YAML is an analysis example adapted from the released fixtures. Its action references, sample files, and supplied facts illustrate the rule; they are not a deployment recipe.

```yaml
on: issue_comment
jobs:
  a:
    runs-on: ubuntu-latest
    cache-mode: write
    steps:
      - uses: actions/checkout@v4
        with:
          ref: refs/pull/${{ github.event.issue.number }}/head
      - uses: actions/cache@v4
        with:
          path: dist
          key: dist-${{ hashFiles('package-lock.json') }}
```

{{< mermaid >}}
flowchart TD
  A["Attacker-controlled checkout"] --> B["Cache save in trusted scope"]
  B --> C["Later trusted cache restore"]
  C --> D["Restored code executes"]
  E["Read-only cache mode"] -. "blocks save" .-> B
{{< /mermaid >}}

### Change the relevant boundary

Use the workflow's cache permission boundary when untrusted work must restore but must not publish into that scope. The comparison changes `cache-mode: write` to `cache-mode: read`. This addresses the cache write path; the checkout still needs separate review before any of its files are executed with credentials. See GitHub's [cache-mode reference](https://docs.github.com/en/actions/reference/workflows-and-actions/dependency-caching#controlling-cache-access-with-cache-mode) for the platform control this example uses.

```yaml
on: issue_comment
jobs:
  a:
    runs-on: ubuntu-latest
    cache-mode: read
    steps:
      - uses: actions/checkout@v4
        with:
          ref: refs/pull/${{ github.event.issue.number }}/head
      - uses: actions/cache@v4
        with:
          path: dist
          key: dist-${{ hashFiles('package-lock.json') }}
```

### Read the result in context

Changing a key does not establish trust in its contents, and a job token's repository permissions are not the same as its cache write mode. The rule checks modeled cache scope and save behavior. Review build outputs, tool caches, and fallback restore keys as potential consumers instead of treating all cached content as inert data.

| Input | Selected-rule result | Exit status |
|---|---|---|
| Problem example | `cache-poisoning.writable-job` (1 confirmed); `cache-poisoning.saved-checkout` (1 confirmed) | `1` |
| Comparison example | No finding from this selected rule | `0` |

These results were reproduced with the official **v0.5.0** binary, selecting only this rule and using the corresponding fixture facts. No workflow command was executed. A zero result for the comparison is scoped to this rule and these facts; other rules can still report findings. Quality findings do not set security exit bits.

[Problem source](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-positive/cache-poisoning/saved-checkout.yml) · [Problem facts](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-positive/cache-poisoning/saved-checkout.facts.json) · [Comparison source](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-negative/cache-poisoning/saved-checkout.yml) · [Comparison facts](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-negative/cache-poisoning/saved-checkout.facts.json). The sources retain the fixture authors’ situation and expected-behavior notes. The displayed comparisons include focused editorial changes where a test counterexample alone would not provide a useful remedy.

To inspect the problem fixture, save its source and fact file in one directory and run:

```bash
sisakulint --root . --rule cache-poisoning \
  --facts saved-checkout.facts.json \
  saved-checkout.yml
```

**Related checks:** [untrusted-checkout]({{< ref "docs/rules/untrusted-checkout.md" >}}) · [dangerous-triggers]({{< ref "docs/rules/dangerous-triggers.md" >}}) · [cache-bloat]({{< ref "docs/rules/cache-bloat.md" >}}).

<!-- sisakulint-rule-lesson:end -->

## Scope and selection

| Property | Behavior |
|---|---|
| Rule ID | `cache-poisoning` |
| Inputs | workflow files |
| Default selection | `always` |
| Maximum severity | `high`; individual finding kinds are listed below |

Runs in the default selection unless `--skip-rule` excludes it.

Severity belongs to the finding kind. Certainty is separate: a finding can be `confirmed` or depend on an unanswered fact (`conditional`); a place that the rule cannot decide is reported as `inconclusive`. See [reading results]({{< ref "docs/rules/_index.md" >}}#reading-results).

**Expected state:** A job of an attacker's event whose cache-mode is read or none, or that has no cache-mode, which GitHub reads as read on such an event (on workflow_dispatch, a job with no cache-mode saves); the cache saved by a workflow whose key, path and checkout no attacker decides: a workflow that the attacker does not trigger, or a workflow on workflow_dispatch whose key, path and ref of the checkout no input of workflow_dispatch decides.

## Findings and remedies

The detection text below is the release registry’s template. Braced names stand for report arguments; it is not an example of scan output.

### `cache-poisoning.writable-job`

**Severity:** `high`.

```text
the job runs on {cache_write_on}, which an attacker triggers, with no approval, and cache-mode {cache_mode} lets it save to the cache of the default branch's scope
```

**Consequence:** A flaw that runs the attacker's code in the job, such as an injection or a checkout of their code, lets them save to the cache what later runs of the repository restore and run, a release among them.

**Remedy:** Make the cache-mode read or none, and save the cache from a workflow the attacker does not trigger, such as one on push.

**Facts used by this finding kind:** `repo.environment-protected`, `repo.pull-request-target-allowed`, `repo.fork-pr-app-checks`.

[Finding fixture](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-positive/cache-poisoning/writable-job.yml) · [Counterexample fixture](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-negative/cache-poisoning/writable-job.yml).

### `cache-poisoning.saved-checkout`

**Severity:** `high`.

```text
{uses} checks out {checkout_ref} on {cache_write_on}, and {save} saves {path} to the cache of the default branch's scope
```

**Consequence:** The pull request's author puts their files in a cache that later runs of the repository restore and run, with no code of theirs run in the job.

**Remedy:** Check out the base's code, save to the cache only what the job builds from it, or make the cache-mode read or none.

**Facts used by this finding kind:** `repo.environment-protected`, `git.commit-contains`, `repo.pull-request-target-allowed`, `repo.fork-pr-app-checks`.

[Finding fixture](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-positive/cache-poisoning/saved-checkout.yml) · [Counterexample fixture](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-negative/cache-poisoning/saved-checkout.yml).

### `cache-poisoning.attacker-key`

**Severity:** `high`.

```text
{uses} saves to the cache of the default branch's scope on {cache_write_on} under a key with {expression}, which an attacker writes
```

**Consequence:** The attacker chooses the key, and saves first under one that later runs of the repository look up.

**Remedy:** Make the key of values the attacker does not write, or make the cache-mode read or none.

**Facts used by this finding kind:** `repo.environment-protected`, `repo.pull-request-target-allowed`, `repo.fork-pr-app-checks`, `repo.merge-commit-app-checks`.

[Finding fixture](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-positive/cache-poisoning/attacker-key.yml) · [Counterexample fixture](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-negative/cache-poisoning/attacker-key.yml).

### `cache-poisoning.attacker-path`

**Severity:** `high`.

```text
{uses} saves to the cache of the default branch's scope on {cache_write_on} the path {expression}, which an attacker writes
```

**Consequence:** The attacker chooses the files saved, such as the credential a checkout leaves in .git, and anyone who can open a pull request reads the caches of the default branch.

**Remedy:** Make the path of values the attacker does not write, or make the cache-mode read or none.

**Facts used by this finding kind:** `repo.environment-protected`, `repo.pull-request-target-allowed`, `repo.fork-pr-app-checks`, `repo.merge-commit-app-checks`.

[Finding fixture](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-positive/cache-poisoning/attacker-path.yml) · [Counterexample fixture](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-negative/cache-poisoning/attacker-path.yml).

## Automatic fixes

Fix availability is decided for each finding. A declared fix can still be unavailable when the required facts or a supported edit are missing; the report then explains `no_fix`.

| Fix kind | Change |
|---|---|
| `cache-poisoning.cache-mode-no-write` | Save nothing to the cache on the attacker's events: cache-mode read (or none for write-only). |

`--fix=cache-poisoning.cache-mode-no-write` writes only the fix kind it names; separate several names with commas. `--fix=all` writes every fix kind of the selected rules. `--fix` without a value writes nothing and exits with 64. Review the side effects, and use `--dry-run` to inspect a diff before writing files.

**`cache-mode-no-write` possible side effects:**

- `cache-not-saved`: The job no longer saves to the cache; later runs that restore what it saved miss, until a trusted workflow saves it.

These declarations are the release’s fix contract. They do not certify every possible workflow behavior or the contents of a called dependency. See the [fix engine](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/lint/apply.go).

## Coverage and uncertainty

These declarations are part of the rule, not exceptions to ignore. An undetected form produces no finding of the stated kind. An inconclusive result identifies a place the analysis could not decide. A false-positive form describes a known case where the reported consequence does not occur.

### Undetected forms

The registry explains why each form does not produce the finding kinds listed. `no-added-gain` concerns this rule’s threat; it is not a general safe-workflow verdict. Forms marked `todo` or `limitation` can still have the reported consequence.

{{< details "21 declared undetected forms" >}}

- **`merged-commit-push`** — A value that the author of a merged commit writes, such as the message of the head commit of a push (github.event.head_commit.message), in a run of push or merge_group: the message of a commit that merges a pull request can have the title of the pull request, which the author of the pull request writes; the rule reads the author of a merged commit only in a run of status, check_suite or check_run. Applies to: `cache-poisoning.attacker-key`, `cache-poisoning.attacker-path`. Registry status: `todo`; requires `same-file`.
- **`restore-keys`** — Restore-keys with a value an attacker writes: it chooses what is restored among the entries of the default branch's scope, which only the repository's runs or another flaw save; it saves nothing. Applies to all finding kinds of this rule. Registry status: `no-added-gain`.
- **`remote-composite-unanswered`** — A step of a composite action of another repository, run after a checkout of the pull request's code, that saves the checked out tree to the cache, when action.definition has no answer and the run did not ask GitHub (a run without --online and without the answer in --facts): the rule does not read the action; on the job the rule reports writable-job, not saved-checkout. Applies to: `cache-poisoning.saved-checkout`. Registry status: `todo`; requires `fact`.
- **`default-cache`** — A job with no cache-mode that runs on one of the events of an attacker that the rule reads (pull_request_target, workflow_run, issue_comment, issues, discussion, discussion_comment, fork, status, check_suite, check_run): GitHub gives a run of an event other than push, workflow_dispatch, repository_dispatch, delete, registry_package, page_build and schedule read access only to the cache of the default branch's scope, so GitHub denies the save of actions/cache without failing the step. Applies to all finding kinds of this rule. Registry status: `no-added-gain`.
- **`review-event`** — A job with cache-mode write or write-only that runs on pull_request_review or pull_request_review_comment: the rule reads the caches of a run of a review as saved to the merge ref of the pull request (refs/pull/&lt;n&gt;/merge), not to the scope of the default branch, as GitHub's documentation says of the caches of a run on a pull request; the authors of the linter saw no run of a review save a cache, and did not see whether a later run of the pull request, which has the secrets of the repository, restores such a cache. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`, `fact`.
- **`repository-dispatch`** — A value of the client_payload of repository_dispatch (github.event.client_payload): only a credential with write access to the permission Contents of the repository can send repository_dispatch, and the credential premise assumes that no attacker holds such a credential; the sender chooses the whole client_payload. Applies to all finding kinds of this rule. Registry status: `no-added-gain`.
- **`deployment-status`** — A value of the payload of deployment_status, such as the SHA of the deployment (deployment.sha), when an app outside GitHub Actions makes a deployment and a status of the deployment for a commit of a pull request from a fork: no run of deployment_status started when the authors of the linter tried this, and why the run did not start was not found; the rule does not read deployment_status as an event that an attacker starts. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.
- **`dispatch-relay`** — A workflow on an event of an attacker that puts a value the attacker writes into the client_payload of a repository_dispatch that the workflow sends (gh api with client_payload to the endpoint dispatches, peter-evans/repository-dispatch), and a workflow on repository_dispatch that uses the value: the flaw is in the workflow that sends the repository_dispatch, and the rule does not read what a workflow sends to another workflow. Applies to all finding kinds of this rule. Registry status: `todo`; requires `repo-file`.
- **`dispatch-input-call`** — An input of workflow_dispatch that a caller of the same repository passes, as an input of the call (under the key with: of the calling job or step), to a reusable workflow or a composite action, which uses the input as a value: the one who dispatches the caller chooses the value, and the rule reads the events of a called workflow or action from the table of the callers, and does not follow the value of an input of workflow_dispatch that the caller gives. Applies to all finding kinds of this rule. Registry status: `todo`; requires `repo-file`.
- **`dispatch-derived`** — A value that an env or the output of a step makes from an input of workflow_dispatch, in a job that runs only on workflow_dispatch (env: REF: refs/pull/${{ inputs.pr }}/head; the output of gh pr view with the input pr), used as the ref of a checkout, the run that a download takes (the input run-id of actions/download-artifact), the key or the path of the cache, or a prompt: the one who dispatches the workflow chooses the value too, and the rule reports only an input of workflow_dispatch that the value refers to directly (input-dispatch). Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`npm-abbreviation`** — A command that runs npm followed by an abbreviation of the name of an npm command that runs code of the checked out tree (for example, npm tes for npm test), in a run step or in a permission of an agent. npm runs a word as an npm command when the word is the beginning of exactly one command name or alias name of the npm release that the job uses. The rule does not read abbreviations of npm command names. Applies to all finding kinds of this rule. Registry status: `limitation`; decided by `run-time`.
- **`npm-option-value-command`** — A command that runs npm with an option placed before the npm command, when the value of the option is the name of an npm command and the npm command runs code of the checked out tree (for example, npm --cache view ci, in which view is the name of a directory), in a run step or in a permission of an agent. The rule reads the first word after npm, other than the value of the option --prefix or -C, that is the name or the alias name of an npm command as the npm command, and so reads the value view as the npm command. Applies to all finding kinds of this rule. Registry status: `limitation`; decided by `run-time`.
- **`dispatch-job`** — A job on workflow_dispatch that saves to the cache, or runs, the code of a ref of the repository, with no input of workflow_dispatch in the ref and the repository of its checkout: the one who dispatches the workflow chooses as the ref of the run only a branch or a tag of the repository, so the job saves what those who can write to the repository pushed. Applies to all finding kinds of this rule. Registry status: `no-added-gain`.
- **`script-label`** — A label that a workflow of the same repository adds from what an attacker wrote, with a token other than the GITHUB_TOKEN, by a script (gh pr edit --add-label, the labels endpoint of the REST API through gh api, addLabels of actions/github-script) or by an action other than actions/labeler: the label is on the pull request or the issue of the attacker, and the rule does not read the scripts and the actions that add labels. Applies to all finding kinds of this rule. Registry status: `todo`; requires `repo-file`; reported when adding `triage-account`, `writer-pull-requests-token`, `app-installation-token`.
- **`outside-bot-label`** — A label that a bot outside the repository adds, such as a bot that adds a label for a command in a comment: the settings of the bot are outside the repository, and the rule does not read whether the bot adds the label for a comment of any user. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`; reported when adding `triage-account`, `writer-pull-requests-token`, `app-installation-token`.
- **`labeler-pull-request`** — Actions/labeler in a workflow on pull_request with a token other than the GITHUB_TOKEN: a run on the event pull_request for a pull request from a fork gets the secret of the token only when a private repository sends secrets to the runs of pull requests from forks (repo.fork-pr-secrets), and the rule does not read the workflows on pull_request that add labels. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`; reported when adding `triage-account`, `writer-pull-requests-token`, `app-installation-token`.
- **`labeler-other-event`** — Actions/labeler in a workflow on an event that is not an event of a pull request (workflow_run, schedule), with the number of a pull request in pr-number: the step that finds the number of the pull request and gives the number to pr-number decides which pull request actions/labeler labels, and the rule does not read the step that finds the number. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`; reported when adding `triage-account`, `writer-pull-requests-token`, `app-installation-token`.
- **`labeler-not-input`** — An execution of the linter on a list of files, not on the whole repository: the rule does not read the workflows that are not in the list, and so does not read a step of actions/labeler in a workflow that is not in the list. Applies to all finding kinds of this rule. Registry status: `todo`; requires `repo-file`; reported when adding `triage-account`, `writer-pull-requests-token`, `app-installation-token`.
- **`remote-callee`** — A job or a step inside a reusable workflow of another repository (uses: owner/repo/.github/workflows/&lt;file&gt;@&lt;ref&gt;) whose content the fact workflow.definition does not give. For every rule: a run that does not ask the fact (a run without --online and without the answer in --facts). For a quality rule, also: a run where the linter asked the fact and got no answer (an answer of unknown: the GitHub API did not give the file), and a call deeper than the 3 levels of reusable workflows that the linter reads, for which the linter does not ask the fact. The rule reads a reusable workflow of another repository only from the answer of workflow.definition. For a rule that is not a quality rule (a rule with a threat), the last two forms are the inconclusive kind remote-callee-unknown, not this form. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.
- **`remote-caller`** — A reusable workflow or a composite action that a caller in another repository runs (uses: owner/repo/path@ref): the caller runs it with its own event, its own token, its own secrets and its own with values, which the linter does not read, so the rule reads the callee only through the callers that are among the inputs and through the worst case of the events. Applies to all finding kinds of this rule. Registry status: `limitation`; decided by `remote-caller`.
- **`combined-credentials`** — A job that runs only when a label is added to a pull request (pull_request_target with the activity type labeled), whose if needs both a label and the author_association MEMBER or COLLABORATOR of the author of the pull request, in a run of the linter that adds read-member and writer-pull-requests-token or app-installation-token, and does not add triage-account: one attacker who holds both credentials opens the pull request from the account with the read role and adds the label with the token, and the job runs for the pull request of the attacker in the same way that the job runs for a pull request after a person who can add labels adds the label to approve the pull request. The linter runs the rules once for each added attacker alone and reads each added attacker as a separate attacker, so no run lets one attacker past both the if of author_association and the approval by the label. A run that adds triage-account reports the job, as an account with the triage role both has the author_association MEMBER or COLLABORATOR and adds a label. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`; reported when adding `triage-account`.

{{< /details >}}

### Inconclusive results

These places are surfaced as inconclusive. Review the place; when the declared uncertainty concerns an external fact, supplying it may resolve the result. `--accept` records a reviewed inconclusive result.

{{< details "21 declared inconclusive results" >}}

- **`step-output-run`** — The output of a step that runs a script (steps.&lt;id&gt;.outputs), which the script writes to $GITHUB_OUTPUT, unless the script writes the output only as literal text and ${{ }} of which no reference is one that an attacker controls or one that is inconclusive. Registry status: `todo`; requires `same-file`.
- **`step-output-local-action`** — The output of a step that uses a local action (./, in the workspace of the job, which is the repository that the job checks out; $/, the repository of the action). Registry status: `todo`; requires `repo-file`.
- **`step-output-remote-action`** — The output of a step that uses an action of another repository. Registry status: `todo`; requires `fact`.
- **`step-output-docker`** — The output of a step that runs a Docker image (docker://), which the image writes at run time. Registry status: `limitation`; decided by `run-time`.
- **`job-output`** — The output of another job of the workflow (needs.&lt;id&gt;.outputs), unless the value of the output in jobs.&lt;id&gt;.outputs is literal text and outputs of steps that run a script, and each of the scripts writes the output of the step only as literal text and ${{ }} of which no reference is one that an attacker controls or one that is inconclusive. Registry status: `todo`; requires `same-file`.
- **`job-output-local-call`** — The output of a job that calls a reusable workflow of the same repository. Registry status: `todo`; requires `repo-file`.
- **`job-output-remote-call`** — The output of a job that calls a reusable workflow of another repository. Registry status: `todo`; requires `fact`.
- **`input-dispatch`** — An input of workflow_dispatch (inputs, github.event.inputs): whoever dispatches the workflow chooses the value of the input. A credential whose only write access is to the permission Actions can dispatch the workflow, and the credential premise keeps the holder of such a credential as a possible attacker; the linter does not know whether such a credential exists or who holds it. The rule reports the value in a job with an environment that has required reviewers too, where a required reviewer of the environment can stop the run. In the key or the path of a cache, an input of the type choice gives no such place when each option is written out of ASCII letters, digits and -_.,:/@+= alone and workflow_call declares no input of the same name: GitHub refuses a dispatch whose value of an input of the type choice is not one of the options of the input (HTTP 422, observed on 2026-12-01 with gh workflow run and with the REST API, also for a default that is not one of the options), and the input is empty on a run of another event. In the ref or the repository of a checkout, an input of the type choice gives the place still: an option names a ref, and the rule does not read the code of the ref. Registry status: `limitation`; decided by `dispatcher`.
- **`input-call`** — An input of a reusable workflow or a composite action (inputs), which the caller gives. Registry status: `todo`; requires `repo-file`, `fact`.
- **`matrix`** — A value of a matrix that is not written out in the workflow, in a matrix where a ${{ }} gives values (a matrix value written out of letters, digits and -_.,:/@+= alone is no code). Registry status: `todo`; requires `same-file`.
- **`env-unset`** — An env the workflow does not set, which a step before may set at run time ($GITHUB_ENV). Registry status: `todo`; requires `same-file`, `fact`.
- **`env-dynamic`** — A variable of the env of the workflow, a job or a step, where the whole env of the workflow, the job or the step is one ${{ }}. Registry status: `todo`; requires `same-file`.
- **`env-whole`** — The whole env (toJSON(env)), or an env whose name is not known, which has what steps set at run time. Registry status: `todo`; requires `same-file`, `fact`.
- **`label-paths`** — A job on pull_request_target with the activity type labeled, where the run of the job starts when a workflow of the repository of the job adds a label to the pull request of an attacker by running actions/labeler with a token other than the GITHUB_TOKEN (a label that a step adds with a token other than the GITHUB_TOKEN starts a run with the activity type labeled), where actions/labeler adds the label only when every file that the pull request changes matches globs of the configuration of actions/labeler: the rule does not read whether the job runs code from the files under the globs. Registry status: `todo`; requires `same-file`.
- **`label-base-branch`** — A job on pull_request_target with the activity type labeled, where the run of the job starts when a workflow of the repository of the job adds a label to the pull request of an attacker by running actions/labeler with a token other than the GITHUB_TOKEN (a label that a step adds with a token other than the GITHUB_TOKEN starts a run with the activity type labeled), where actions/labeler adds the label only when the name of the base branch of the pull request matches the configuration of actions/labeler: the attacker chooses the base branch among the branches of the repository, and the linter does not know the branches of the repository. Registry status: `todo`; requires `fact`.
- **`label-set`** — A job on pull_request_target with the activity type labeled, where the run of the job starts when a workflow of the repository of the job adds a label to the pull request of an attacker by running actions/labeler with a token other than the GITHUB_TOKEN (a label that a step adds with a token other than the GITHUB_TOKEN starts a run with the activity type labeled), where the if of the job requires both the label that starts the run and another label, and one run of actions/labeler adds both labels: GitHub's documents do not say, and the authors of the rule did not observe, whether the labels of the pull request in the payload of the labeled run include the other label. Registry status: `todo`; requires `fact`.
- **`labeler-unknown`** — A job on pull_request_target with the activity type labeled, where the run of the job starts when a workflow of the repository of the job adds a label to the pull request of an attacker by running actions/labeler with a token other than the GITHUB_TOKEN (a label that a step adds with a token other than the GITHUB_TOKEN starts a run with the activity type labeled), where the linter does not know at least one of the following: the release of actions/labeler; the path or the syntax of the configuration of actions/labeler; the pull request that actions/labeler labels; the source of the token of actions/labeler; whether a step of actions/checkout before the step of actions/labeler checks out the code of the pull request of the attacker; whether the step of actions/checkout runs; whether the step of actions/checkout fails and stops the job; when the if of the step of actions/labeler is true only when a step that runs before the step of actions/labeler, in the job that runs actions/labeler, has failed or the run of the workflow that runs actions/labeler is cancelled (for example, if: failure()), in a job where a step before the step of actions/labeler whose continue-on-error is not the literal true, the container or a service of the job, or the pre step of an action of any step of the job (before or after the step of actions/labeler) can fail the job, whether the attacker can make a step that runs before the step of actions/labeler fail, or can make the run of the workflow that runs actions/labeler cancelled; when the if of the job that runs actions/labeler, or the if of a job that the job that runs actions/labeler depends on through the needs key (directly or through other jobs), is true only when a job that the job with the if depends on through the needs key has not succeeded or the run of the workflow that runs actions/labeler is cancelled (for example, if: failure()), whether the attacker can make a job that the job with the if depends on through the needs key fail, be skipped, or be cancelled, or can make the run of the workflow that runs actions/labeler cancelled; or, when the step of actions/labeler has an if that runs the step of actions/labeler only in a cancelled run, such as cancelled(), whether the attacker can make the run of the workflow that runs actions/labeler cancelled. Registry status: `todo`; requires `same-file`.
- **`cache-path-unknown`** — The path of a step that saves to the cache after a checkout of a pull request's code, whose line a ${{ }} that is not the workspace's decides: whether it has the tree is not known. Registry status: `todo`; requires `same-file`.
- **`remote-unknown`** — A uses of another repository, run by a step that may save to the cache what a checkout of a pull request's code brings, whose action.definition was asked and has no answer (the archive is larger than the limit, the run has used up the requests it may send to the GitHub API, the token cannot read the repository, or the action is deeper than the 4 levels of actions the linter reads): whether a step of the action saves the checked out tree is not known. Registry status: `todo`; requires `fact`.
- **`archive-substituted`** — A step of a composite action of another repository that saves to the cache what a checkout of a pull request's code brings, whose action.yml (or action.yaml) in the archive the runner downloads is unlike its blob (export-subst): placeholders such as %d and %(describe) take the names of refs created after the commit, so the step the runner runs may differ from the step the linter read. Registry status: `limitation`; decided by `run-time`.
- **`remote-callee-unknown`** — A job that calls a reusable workflow of another repository, when the linter asked the fact workflow.definition for the reusable workflow and got no answer (the token that the linter uses cannot read the file, the file is larger than the limit, or the linter has used up the requests it may send to the GitHub API), or when the call is deeper than the 3 levels of reusable workflows that the linter reads, for which the linter does not ask the fact: the rule does not read the jobs and the steps of the reusable workflow. Registry status: `todo`; requires `fact`.

{{< /details >}}

### Known false-positive forms

A fact listed for a form can remove that finding when the answer rules out its consequence.

{{< details "14 declared known false-positive forms" >}}

- **`cache-mode-over-request`** — A job that calls a reusable workflow with cache-mode write-only, where the job of the reusable workflow writes cache-mode write: cache-mode write-only of the calling job does not grant the restore that cache-mode write asks for, so GitHub does not start the run, but the rule reads cache-mode write-only of the calling job as a mode that lets the reusable workflow save to the cache. Applies to: `cache-poisoning.writable-job`, `cache-poisoning.saved-checkout`. Registry status: `todo`; requires `same-file`.
- **`nested-caller-limit`** — A reusable workflow called through another one, whose first caller writes cache-mode read or none: that limit holds for every workflow it calls, and GitHub does not start a run that asks for more; the rule reads the limit of the caller next to the workflow only. Applies to all finding kinds of this rule. Registry status: `todo`; requires `repo-file`.
- **`writer-string`** — A string only those who can write to the repository, or moderate or administer its organization, set, which the webhook schema leaves free and the table reads as arbitrary, such as the name of a label (https://docs.github.com/en/issues/using-labels-and-milestones-to-track-work/managing-labels), the reason a comment is hidden (https://docs.github.com/en/communities/moderating-comments-and-conversations/managing-disruptive-comments), the name of an issue field or of its option (https://docs.github.com/en/issues/tracking-your-work-with-issues/using-issues/managing-issue-fields-in-your-organization). Applies to: `cache-poisoning.attacker-key`, `cache-poisoning.attacker-path`. Registry status: `todo`; requires `table`.
- **`if-unnarrowed`** — A value that an if compares with strings that the workflow writes in the if (strings compared by == with the value and joined by ||, or the strings of contains(fromJSON('[...]'), value)), where each string has only ASCII letters, digits, spaces, -, _, . and /, does not start with -, and has no - right after a space, where the rule reports the value although the if limits the value to those strings, because the rule does not read the if in one of three forms. (1) A reusable workflow or a composite action gets the value through an input, and the if of a caller that the rule does not read compares the value: a job of another repository that calls the reusable workflow, a job of the repository whose file is not read in the run (paths without the file of the caller and without --read-all), or a step that calls the composite action. The rule reads the if of a calling job of the repository whose file it reads. The rule reports the value in the file of the reusable workflow or the composite action. The value is harmless when the if of every caller of that file, inside and outside the repository, compares the value. (2) The if compares the value under one name, and the script writes the value under another name: for example, the if compares env.BODY, which the env of the step sets to ${{ github.event.comment.body }}, and the script writes ${{ github.event.comment.body }}; or the if compares ${{ github.head_ref }}, and the script writes ${{ github.event.pull_request.head.ref }}. The value is harmless when the two names hold the same value in the step; the rule does not check that the two names hold the same value. (3) The if of a step that uses an action compares a value that the with or the env of the same step holds. At the start of the job, the runner runs the pre step of each action from another repository whose action.yml has runs.pre, under the condition runs.pre-if of that action.yml and not under the if of the step. For the pre step, the runner evaluates the with and the env of the step, and the code of the pre step may read the inputs. The runner runs no pre step of a local action (./). The value is harmless when the action has no pre step, or when the code of the pre step does not read the value. In each form, the value is harmless only where the case of the letters does not change what the value names (the undetected form if-compared). Applies to: `cache-poisoning.attacker-key`, `cache-poisoning.attacker-path`. Registry status: `todo`; requires `same-file`.
- **`unmatchable-pattern`** — A label of the configuration of actions/labeler whose globs or regular expressions match no path or no branch name, such as the glob pages/** together with the negated glob !pages/**: the rule reads each glob and each regular expression as one that a pull request can match. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`labeled-actor-if`** — An if that compares the actor or the sender of the labeled run with a name or a type, such as github.event.sender.login == 'release-bot' or github.event.sender.type != 'Bot': the actor of a labeled run whose label actions/labeler adds is the account or the app of the token of actions/labeler, the linter does not know the name or the type of the actor, and the rule reads the if as one that the labeled run passes. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.
- **`labeler-skipped-need`** — A job whose if calls no status function, that runs actions/labeler or waits for the label that actions/labeler adds (on the activity type labeled, in the job itself or in a job of a reusable workflow that the job calls), and that depends through the needs key on a job whose if calls a status function (for example, if: always()), where the job whose if calls a status function depends through the needs key, directly or through other jobs, on a job that GitHub skips, or that fails, in the run on the pull request of the attacker. GitHub applies a failure or a skip to every job after the skipped or failed job in the chain of the needs key, also after the job whose if calls a status function, so GitHub skips the job that runs actions/labeler or waits for the label, and the step of actions/labeler in a skipped job adds no label. The rule reads the ifs of the chain of the needs key only up to the job whose if calls a status function, and reads the job that runs actions/labeler or waits for the label as a job that runs. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`label-combination`** — A label that actions/labeler adds only together with another label whose presence makes the if of the job false, such as a label blocked that the if excludes with !contains(github.event.pull_request.labels.*.name, 'blocked') and that actions/labeler adds on the same condition as the label that the job waits for; or a label that actions/labeler does not add, because the labels that actions/labeler would add together with the label are more than changed-files-labels-limit allows: the rule evaluates the if with the one label that the job waits for. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`callers-unknown`** — A reusable workflow or a composite action when all of the following are true: the rule does not know all of the callers of the reusable workflow or the composite action; every workflow that runs the reusable workflow or the composite action (directly, or through another reusable workflow or composite action) is a workflow in the same repository; and the rule would report no finding of the finding kind if the rule read the reusable workflow or the composite action only on the events on which the workflows in the same repository run the reusable workflow or the composite action (for example, every workflow that runs the reusable workflow or the composite action runs only on push). When the rule does not know all of the callers, the rule can read the reusable workflow or the composite action on every event (the worst case). For example, the rule does not know all of the callers when no caller is among the inputs; when the inputs are not the whole repository; for a composite action, when an input is excluded or cannot be read; when a caller names the reusable workflow or the composite action by a name of the form owner/repo/path@ref instead of by a ./ path, in which owner/repo is the repository that the --repo flag names, or is any repository when no --repo flag is given; when a step names the composite action by a ./ path, and either no checkout step runs before that step or the last checkout step before that step is not a plain checkout step (a plain checkout step has no ref input, no repository input and no path input); when a step inside a composite action names another composite action by a ./ path; or when the rule does not know all of the callers of a caller. Applies to all finding kinds of this rule. Registry status: `todo`; requires `repo-file`.
- **`pull-request-target-blocked`** — A workflow whose on has pull_request_target and no other event (no workflow_call event either), in a repository whose Actions policies block the runs of the workflow on pull_request_target (repo.pull-request-target-allowed false): an event policy that an administrator sets without pull_request_target among the allowed events, or the default policy that GitHub adds to a public repository without an applicable event policy, from the time when GitHub enforces the default policy on the repository. GitHub's documents say that GitHub evaluates the policies before a run, and that a run that a policy does not allow fails with an error. The documents do not say whether a job of such a run starts before the run fails; the rule assumes that no job of such a run starts. Applies to all finding kinds of this rule. Facts that can resolve this form: `repo.pull-request-target-allowed` (the answer `false` removes the finding).
- **`actions-policy`** — A run that the Actions policies of the repository block, in four cases where the rule does not take the policies into account. First, an event policy that blocks an event of the attackers other than pull_request_target (such as issue_comment) in a workflow whose on has that event: the rules ask a fact only for pull_request_target. Second, an actor rule that does not allow the account of the attacker (for example, an actor rule that allows only the repository roles with write access): repo.pull-request-target-allowed is one value for all the runs of a workflow file on pull_request_target, and an actor rule blocks a run by the account that starts the run, so the fact cannot tell what an actor rule blocks. Third, a workflow whose on has pull_request_target and another event: the rule does not ask repo.pull-request-target-allowed for such a workflow, because a run on the other event can reach the job. When the if of the job is false on the other event, so that the job runs only on pull_request_target, and a policy blocks pull_request_target, the finding is a false positive. Fourth, a reusable workflow (on workflow_call) or an action that only workflows on pull_request_target call: the rule asks repo.pull-request-target-allowed only of a workflow whose on has pull_request_target, not of the reusable workflow or the action, so a finding in the reusable workflow or the action is still reported when the policies block the runs of every caller. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.
- **`app-checks-unasked`** — A run of status, check_suite or check_run in a repository where no app outside GitHub Actions makes a commit status or a check run for a commit that the attacker of the finding writes: the facts that the finding kind asks are false (repo.fork-pr-app-checks for a commit of a pull request from a fork, repo.merge-commit-app-checks for a commit that the merge of a pull request puts in a branch of the repository). In two cases, the rule does not ask these facts, and reports the finding whatever the values of the facts are. First, a workflow whose on has an event other than status, check_suite and check_run: the rule decides whether to ask the facts from the events of on alone, and does not read the if of the job, so the rule does not ask the facts even when the if of the job lets the job run only on status, check_suite or check_run. Second, a reusable workflow (on workflow_call) or an action (an action has no on) that only workflows on status, check_suite or check_run call: the rule asks the facts only of a workflow whose on has only events among these three, not of the reusable workflow or the action, so the rule reports a finding in the reusable workflow or the action whatever the values of the facts are. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`, `repo-file`.
- **`actions-not-allowed`** — A workflow whose run GitHub does not start, or a job that GitHub fails in the step "Set up job", because of the setting of allowed actions of GitHub (the fact repo.allowed-actions, which the quality rule allowed-actions reads): GitHub does not start a run of a workflow that has a uses, or that calls a reusable workflow that has a uses, that the setting does not allow, and fails a job before any step of the job runs when a step of a composite action that the job runs has a uses that the setting does not allow, or when the setting requires a full commit SHA and a step names an action by a tag or a branch. The harm that the finding reports happens only when GitHub runs the workflow or the job, and the rule does not read repo.allowed-actions. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.
- **`absent-approval-label`** — A job that runs only when a label is added (pull_request_target with the activity type labeled), whose if compares the label with a name that no label of the repository has, in a run of the linter that adds the attacker triage-account: the rule reads every label that the if compares with as a label of the repository, and reads the attacker as able to add the label; when the repository has no such label, the attacker cannot add the label, because the triage role cannot create a label, and the job does not run on the pull request of the attacker. The linter does not read the labels of the repository. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`; reported when adding `triage-account`.

{{< /details >}}

## Inspect this rule

With `sisakulint` on `PATH`:

```bash
sisakulint --explain cache-poisoning
sisakulint --root . --rule cache-poisoning --format json
sisakulint --examples=cache-poisoning --html cache-poisoning-examples.html
```

The first command prints the complete rule contract. The second runs only this rule on the current repository. The third renders the release’s embedded examples using each example’s own fact answers. When a repository fact is needed, supply `--repo owner/name` together with appropriate `--facts`, `--fact`, or `--online` options.

Preview the available fixes:

```bash
sisakulint --root . --rule cache-poisoning --fix=all --dry-run
```

The fix check covers the selected rules. Run the full rule selection as well before relying on the change.

## Sources

- [Rule declaration and implementation, v0.5.0](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/cachepoisoning.go).
- [Released finding fixtures](https://github.com/gh-intel/sisakulint/tree/v0.5.0/actions/rules/examples/true-positive/cache-poisoning).
- [Released counterexample fixtures](https://github.com/gh-intel/sisakulint/tree/v0.5.0/actions/rules/examples/true-negative/cache-poisoning).
- [Registry contract](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/lint/schema/registry-v0.json) and [rule selection](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/lint/defaultrun.go).
- [CLI and report behavior](https://github.com/gh-intel/sisakulint/blob/v0.5.0/README.md).
