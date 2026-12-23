---
title: "artifact-poisoning"
weight: 17
---

# `artifact-poisoning`

**Security rule**

A job that no one approves, and that has the repository's secrets or a token that may write, downloads the artifact of a run that a pull request from a fork drives, either into the workspace of the job or to a directory from which a step after the download runs the files of the artifact.

This page follows the [Rule declaration](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/artifactpoisoning.go) and its released registry. [All current rules and reference version]({{< ref "docs/rules/_index.md" >}}).

<!-- sisakulint-rule-lesson:start -->

## Understand the problem

An artifact is a file transfer, not a trust endorsement. A low-privilege workflow can produce files that a later privileged workflow downloads. If those files replace executable code, package metadata, or configuration consumed by a command, the producer has influenced code that runs with the consumer's privileges.

### Follow the example

The `workflow_run` job selects an artifact by the run that triggered it and downloads into the workspace. The producer supplies the `build` artifact with `package.json` and a corresponding valid `package-lock.json`; the explicit artifact name makes the downloader extract its contents directly at the selected destination. Its next `npm ci` reads that package metadata and can run installation scripts. An attacker-controlled producer can therefore supply a `package.json` that the privileged consumer executes. Checking that the producer completed successfully does not establish that its files were reviewed. The consumer first checks out trusted base-repository code, then exposes `DEPLOY_TOKEN` in its job environment. Assume that this repository secret exists and the producer cannot read it. An install script from the replaced package files now runs with that secret, even though the job token is limited to `actions: read` and `contents: read`.

The following YAML is an analysis example adapted from the released fixtures. Its action references, sample files, and supplied facts illustrate the rule; they are not a deployment recipe.

```yaml
on:
  workflow_run:
    workflows: [ci]
    types: [completed]
permissions:
  actions: read
  contents: read
jobs:
  a:
    runs-on: ubuntu-latest
    env:
      DEPLOY_TOKEN: ${{ secrets.DEPLOY_TOKEN }}
    steps:
      - uses: actions/checkout@d23441a48e516b6c34aea4fa41551a30e30af803 # v6
        with:
          persist-credentials: false
      - uses: actions/download-artifact@v4
        with:
          name: build
          run-id: ${{ github.event.workflow_run.id }}
          github-token: ${{ github.token }}
      - run: npm ci
```

{{< mermaid >}}
flowchart TD
  A["Fork pull request run"] --> B["Artifact files"]
  B --> C["Privileged workflow download"]
  C --> D["Workspace package metadata"]
  D --> E["Installation script execution"]
{{< /mermaid >}}

### Change the relevant boundary

Download into a dedicated directory outside the trusted code path, then process only the expected data with validation appropriate to its format. The comparison separates the artifact directory from the workspace where `npm ci` runs. Both snippets check out the trusted base-repository context without selecting the PR head. Assume that base tree contains the legitimate package files and lockfile needed by `npm ci`. The different download path blocks the illustrated replacement of that metadata; it does not authorize executing a script inside the artifact directory later.

```yaml
on:
  workflow_run:
    workflows: [ci]
    types: [completed]
permissions:
  actions: read
  contents: read
jobs:
  a:
    runs-on: ubuntu-latest
    env:
      DEPLOY_TOKEN: ${{ secrets.DEPLOY_TOKEN }}
    steps:
      - uses: actions/checkout@d23441a48e516b6c34aea4fa41551a30e30af803 # v6
        with:
          persist-credentials: false
      - uses: actions/download-artifact@v4
        with:
          name: build
          run-id: ${{ github.event.workflow_run.id }}
          github-token: ${{ github.token }}
          path: ${{ runner.temp }}/artifacts
      - run: npm ci
```

### Read the result in context

Review which run produced the artifact, which event and actor controlled it, the download destination, and every later consumer. Archive traversal vulnerabilities in a download action are a separate version-advisory concern. The linter reasons about supported downloaders and subsequent commands, not the arbitrary contents of an archive or every custom parser.

| Input | Selected-rule result | Exit status |
|---|---|---|
| Problem example | `artifact-poisoning.executed` (1 confirmed) | `1` |
| Comparison example | No finding from this selected rule | `0` |

These results were reproduced with the official **v0.5.0** binary, selecting only this rule and using the corresponding fixture facts. No workflow command was executed. A zero result for the comparison is scoped to this rule and these facts; other rules can still report findings. Quality findings do not set security exit bits.

[Problem source](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-positive/artifact-poisoning/executed.yml) · [Problem facts](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-positive/artifact-poisoning/executed.facts.json) · [Comparison source](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-negative/artifact-poisoning/executed.yml) · [Comparison facts](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-negative/artifact-poisoning/executed.facts.json). The sources retain the fixture authors’ situation and expected-behavior notes. The displayed comparisons include focused editorial changes where a test counterexample alone would not provide a useful remedy.

To inspect the problem fixture, save its source and fact file in one directory and run:

```bash
sisakulint --root . --rule artifact-poisoning \
  --facts executed.facts.json \
  executed.yml
```

**Related checks:** [known-vulnerable-actions]({{< ref "docs/rules/known-vulnerable-actions.md" >}}) · [untrusted-checkout]({{< ref "docs/rules/untrusted-checkout.md" >}}) · [secrets-in-artifacts]({{< ref "docs/rules/secrets-in-artifacts.md" >}}).

<!-- sisakulint-rule-lesson:end -->

## Scope and selection

| Property | Behavior |
|---|---|
| Rule ID | `artifact-poisoning` |
| Inputs | workflow files, action metadata files (`action.yml` / `action.yaml`) |
| Default selection | `always` |
| Maximum severity | `critical`; individual finding kinds are listed below |

Runs in the default selection unless `--skip-rule` excludes it.

Severity belongs to the finding kind. Certainty is separate: a finding can be `confirmed` or depend on an unanswered fact (`conditional`); a place that the rule cannot decide is reported as `inconclusive`. See [reading results]({{< ref "docs/rules/_index.md" >}}#reading-results).

**Expected state:** A job that has the repository's secrets or a token that may write downloads such an artifact outside the workspace, into ${{ runner.temp }}, and reads the files of the artifact as data only.

## Findings and remedies

The detection text below is the release registry’s template. Braced names stand for report arguments; it is not an example of scan output.

### `artifact-poisoning.executed`

**Severity:** `critical`.

```text
{uses} takes the artifact of {pr_run_ref} on {pr_code_on}, and {runs} runs it
```

**Consequence:** The author of a pull request from a fork makes the artifact, and runs their code with the job's secrets and its token.

**Remedy:** Download to ${{ runner.temp }}/artifacts and read the files as data only, or run the pull request's code in the pull_request workflow and pass only data.

**Facts used by this finding kind:** `repo.environment-protected`, `repo.default-token-write`, `git.commit-contains`, `repo.pull-request-target-allowed`.

[Finding fixture](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-positive/artifact-poisoning/executed.yml) · [Counterexample fixture](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-negative/artifact-poisoning/executed.yml).

### `artifact-poisoning.download`

**Severity:** `critical`.

```text
{uses} takes the artifact of {pr_run_ref} into the workspace on {pr_code_on}
```

**Consequence:** Its files replace those of the workspace; a step that runs any of them (a build, a test, a script) runs the pull request's author's code with the job's secrets and its token.

**Remedy:** Download to ${{ runner.temp }}/artifacts, or say in a file of facts that the files are only read as data.

**Facts used by this finding kind:** `repo.environment-protected`, `repo.default-token-write`, `git.commit-contains`, `download.executed`, `repo.pull-request-target-allowed`.

[Finding fixture](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-positive/artifact-poisoning/download.yml) · [Counterexample fixture](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-negative/artifact-poisoning/download.yml).

## Automatic fixes

Fix availability is decided for each finding. A declared fix can still be unavailable when the required facts or a supported edit are missing; the report then explains `no_fix`.

| Fix kind | Change |
|---|---|
| `artifact-poisoning.runner-temp-path` | Put the artifact's files out of the workspace: path: ${{ runner.temp }}/artifacts. |

`--fix=artifact-poisoning.runner-temp-path` writes only the fix kind it names; separate several names with commas. `--fix=all` writes every fix kind of the selected rules. `--fix` without a value writes nothing and exits with 64. Review the side effects, and use `--dry-run` to inspect a diff before writing files.

**`runner-temp-path` possible side effects:**

- `artifact-path-moved`: Steps that read the files of the artifact where they were no longer find them.

These declarations are the release’s fix contract. They do not certify every possible workflow behavior or the contents of a called dependency. See the [fix engine](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/lint/apply.go).

## Coverage and uncertainty

These declarations are part of the rule, not exceptions to ignore. An undetected form produces no finding of the stated kind. An inconclusive result identifies a place the analysis could not decide. A false-positive form describes a known case where the reported consequence does not occur.

### Undetected forms

The registry explains why each form does not produce the finding kinds listed. `no-added-gain` concerns this rule’s threat; it is not a general safe-workflow verdict. Forms marked `todo` or `limitation` can still have the reported consequence.

{{< details "27 declared undetected forms" >}}

- **`outside-caller`** — A reusable workflow or composite action that has a caller outside the inputs or outside the repository, which is the condition that separates this form from the false positive form callers-unknown (every caller is among the inputs and in the same repository): a caller in another repository runs it on an event, or with a value, an attacker controls: the caller's run has the caller's token and secrets, not the repository's. Applies to all finding kinds of this rule. Registry status: `no-added-gain`.
- **`run-command`** — An artifact downloaded by a command of a run: gh run download, gh api …/zip, curl. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`github-script`** — An artifact downloaded by github-script (downloadArtifact). Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`other-action`** — An artifact downloaded by an action other than actions/download-artifact and dawidd6/action-download-artifact. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.
- **`local-action`** — A download inside a local action the job uses, whose action.yml is another file of the repository. Applies to all finding kinds of this rule. Registry status: `todo`; requires `repo-file`.
- **`read-as-data`** — A file of the artifact read as a value: written to $GITHUB_ENV or $GITHUB_OUTPUT, or put in a run, which may run as code. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`same-run-pr-code`** — An artifact of the current run that another job made from a pull request's code that the other job checked out, where the job that downloads does not list the job that uploads in its needs, directly or through other jobs, or where an approval admits the job that uploads; also an upload that the rule does not read as such: an upload in a reusable workflow of another repository, an upload inside a composite action of another repository that a step uses, and an upload inside a composite action that another composite action uses. The rule reads such an upload when the job of the download lists the job of the upload in needs, directly or through other jobs, no approval admits the job of the upload, and the job uploads with actions/upload-artifact, with a composite action of the inputs whose steps use it, or by calling a reusable workflow of the inputs that does, or the job uses actions/upload-artifact/merge on such an artifact. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`dispatch-ref`** — An artifact of the current run that a job built from a ref that an input of workflow_dispatch names. Applies to all finding kinds of this rule. Registry status: `limitation`; decided by `dispatcher`.
- **`producer-dependency`** — An artifact whose producer took what is bad from a dependency it built with. Applies to all finding kinds of this rule. Registry status: `limitation`; decided by `run-time`.
- **`runner-temp-indirect`** — A download under runner.temp whose files a step runs without writing the path of the file as a command or as an argument of a command in the run: script of the step, for example by: the source command or its short form, the . (dot) command, a shell that gets the path inside the code of its -c option (bash -c '$RUNNER_TEMP/x.sh'), a path that format() makes (${{ format('{0}/x.sh', runner.temp) }}), a shell variable that holds the path (bash $S, where an earlier line or the env of the step sets S to $RUNNER_TEMP/x.sh), or a ${{ }} in the path whose value goes to a parent directory with .. and so points outside the directory written before the ${{ }} ($RUNNER_TEMP/pr/${{ matrix.f }}, where matrix.f is ../a/x.sh and the download is in runner.temp/a). Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`caller-omitted-input`** — An input of a reusable workflow, which callers in the repository call, used as the input run_id of dawidd6/action-download-artifact, when a caller does not give the input (an input that is not required), or an input of a composite action that the step that uses the action does not give: the value is then empty, and the action searches the runs of the workflow; the rule reads an input that the callers give as a value that is not empty. Applies to all finding kinds of this rule. Registry status: `todo`; requires `repo-file`.
- **`run-id-condition`** — An input run_id of dawidd6/action-download-artifact whose ${{ }} gives github.run_id on some events and an empty value on others (${{ github.event_name == 'push' &amp;&amp; github.run_id || '' }}): the action searches the runs of the workflow when the value is empty; the rule reads a run_id that writes github.run_id as a value that is never empty. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`runtime-token`** — An artifact of the current run replaced by code of the run that has ACTIONS_RUNTIME_TOKEN. Applies to all finding kinds of this rule. Registry status: `limitation`; decided by `run-time`.
- **`insider-association`** — An if that lets in MEMBER or COLLABORATOR by the author_association of the issue, the pull request or the discussion the run is of, which the following pass: a member or a collaborator whose repository role is Read only, who gets, in the run, a token that writes and the secrets, more than what the Read role gives; the account of such a member or collaborator, taken over; and an outsider who becomes a MEMBER with the Read role, in an organization that lets anyone become a member (a bot that invites whoever asks). A member or a collaborator whose role is Triage or above holds a credential that can add a label or write to the repository, which the credential premise assumes no attacker holds. Who is a member, and with what role, is not in the workflow. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`; reported when adding `read-member`, `triage-account`, `writer-issues-token`, `required-reviewer`.
- **`repository-dispatch`** — A value of the client_payload of repository_dispatch (github.event.client_payload): only a credential with write access to the permission Contents of the repository can send repository_dispatch, and the credential premise assumes that no attacker holds such a credential; the sender chooses the whole client_payload. Applies to all finding kinds of this rule. Registry status: `no-added-gain`.
- **`dispatch-relay`** — A workflow on an event of an attacker that puts a value the attacker writes into the client_payload of a repository_dispatch that the workflow sends (gh api with client_payload to the endpoint dispatches, peter-evans/repository-dispatch), and a workflow on repository_dispatch that uses the value: the flaw is in the workflow that sends the repository_dispatch, and the rule does not read what a workflow sends to another workflow. Applies to all finding kinds of this rule. Registry status: `todo`; requires `repo-file`.
- **`dispatch-input-call`** — An input of workflow_dispatch that a caller of the same repository passes, as an input of the call (under the key with: of the calling job or step), to a reusable workflow or a composite action, which uses the input as a value: the one who dispatches the caller chooses the value, and the rule reads the events of a called workflow or action from the table of the callers, and does not follow the value of an input of workflow_dispatch that the caller gives. Applies to all finding kinds of this rule. Registry status: `todo`; requires `repo-file`.
- **`dispatch-derived`** — A value that an env or the output of a step makes from an input of workflow_dispatch, in a job that runs only on workflow_dispatch (env: REF: refs/pull/${{ inputs.pr }}/head; the output of gh pr view with the input pr), used as the ref of a checkout, the run that a download takes (the input run-id of actions/download-artifact), the key or the path of the cache, or a prompt: the one who dispatches the workflow chooses the value too, and the rule reports only an input of workflow_dispatch that the value refers to directly (input-dispatch). Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`npm-abbreviation`** — A command that runs npm followed by an abbreviation of the name of an npm command that runs code of the checked out tree (for example, npm tes for npm test), in a run step or in a permission of an agent. npm runs a word as an npm command when the word is the beginning of exactly one command name or alias name of the npm release that the job uses. The rule does not read abbreviations of npm command names. Applies to: `artifact-poisoning.executed`. Registry status: `limitation`; decided by `run-time`.
- **`npm-option-value-command`** — A command that runs npm with an option placed before the npm command, when the value of the option is the name of an npm command and the npm command runs code of the checked out tree (for example, npm --cache view ci, in which view is the name of a directory), in a run step or in a permission of an agent. The rule reads the first word after npm, other than the value of the option --prefix or -C, that is the name or the alias name of an npm command as the npm command, and so reads the value view as the npm command. Applies to: `artifact-poisoning.executed`. Registry status: `limitation`; decided by `run-time`.
- **`script-label`** — A label that a workflow of the same repository adds from what an attacker wrote, with a token other than the GITHUB_TOKEN, by a script (gh pr edit --add-label, the labels endpoint of the REST API through gh api, addLabels of actions/github-script) or by an action other than actions/labeler: the label is on the pull request or the issue of the attacker, and the rule does not read the scripts and the actions that add labels. Applies to all finding kinds of this rule. Registry status: `todo`; requires `repo-file`.
- **`outside-bot-label`** — A label that a bot outside the repository adds, such as a bot that adds a label for a command in a comment: the settings of the bot are outside the repository, and the rule does not read whether the bot adds the label for a comment of any user. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.
- **`labeler-pull-request`** — Actions/labeler in a workflow on pull_request with a token other than the GITHUB_TOKEN: a run on the event pull_request for a pull request from a fork gets the secret of the token only when a private repository sends secrets to the runs of pull requests from forks (repo.fork-pr-secrets), and the rule does not read the workflows on pull_request that add labels. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.
- **`labeler-other-event`** — Actions/labeler in a workflow on an event that is not an event of a pull request (workflow_run, schedule), with the number of a pull request in pr-number: the step that finds the number of the pull request and gives the number to pr-number decides which pull request actions/labeler labels, and the rule does not read the step that finds the number. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`labeler-not-input`** — An execution of the linter on a list of files, not on the whole repository: the rule does not read the workflows that are not in the list, and so does not read a step of actions/labeler in a workflow that is not in the list. Applies to all finding kinds of this rule. Registry status: `todo`; requires `repo-file`.
- **`remote-callee`** — A job or a step inside a reusable workflow of another repository (uses: owner/repo/.github/workflows/&lt;file&gt;@&lt;ref&gt;) whose content the fact workflow.definition does not give. For every rule: a run that does not ask the fact (a run without --online and without the answer in --facts). For a quality rule, also: a run where the linter asked the fact and got no answer (an answer of unknown: the GitHub API did not give the file), and a call deeper than the 3 levels of reusable workflows that the linter reads, for which the linter does not ask the fact. The rule reads a reusable workflow of another repository only from the answer of workflow.definition. For a rule that is not a quality rule (a rule with a threat), the last two forms are the inconclusive kind remote-callee-unknown, not this form. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.
- **`remote-caller`** — A reusable workflow or a composite action that a caller in another repository runs (uses: owner/repo/path@ref): the caller runs it with its own event, its own token, its own secrets and its own with values, which the linter does not read, so the rule reads the callee only through the callers that are among the inputs and through the worst case of the events. Applies to all finding kinds of this rule. Registry status: `limitation`; decided by `remote-caller`.

{{< /details >}}

### Inconclusive results

These places are surfaced as inconclusive. Review the place; when the declared uncertainty concerns an external fact, supplying it may resolve the result. `--accept` records a reviewed inconclusive result.

{{< details "9 declared inconclusive results" >}}

- **`download-input-unknown`** — A download whose token, run-id, repository, run_id or repo has what a step or a job computes, an input other than one of workflow_dispatch (or an input of workflow_dispatch in a workflow that also has workflow_call, when a workflow on an event of a pull request calls the workflow), an env, a matrix or a variable, or whose with is a whole ${{ }}: which run it takes is not analyzed. Registry status: `todo`; requires `same-file`.
- **`same-run-upload-unknown`** — A download of the current run in one of these forms: the job of the download needs, directly or through other jobs, a job that calls a ./ reusable workflow that is not among the inputs, a job that calls a ./ reusable workflow in a workflow where the rule ends the reading of the calls early, because the calls of reusable workflows give more than 100000 uploads, a job that checks out the code of a pull request and then uses a ./ action that is not among the inputs, a job that uses actions/upload-artifact/merge with a pattern (or a with) that is a ${{ }} or with a pattern that the rule does not read, or a job that uses actions/upload-artifact/merge in a workflow where the rule ends the analysis of the merge steps early, because the analysis of the merge steps needs more than 100000 comparisons of an upload with a merge step; or the download is by actions/download-artifact with a name or a pattern that is a ${{ }} or with a pattern that the rule does not read, and a job that the job of the download needs uploads the code of a pull request. In both forms, whether the downloaded artifact holds the code of a pull request is not known. A pattern that the rule does not read is a pattern with an extglob inside an extglob, such as part-+(@(1|2)); a * that has an extglob on one side and, on the other side, the start of the pattern, the end of the pattern, or another extglob, such as @(part)*; braces together with a \ escape, such as {a,b}\-x; braces that expand to more than 100000 names; a POSIX character class, such as part-[[:digit:]]; or a pattern whose match takes more steps than the rule allows. Registry status: `todo`; requires `repo-file`.
- **`input-dispatch`** — A download whose token, run-id, repository, run_id or repo has a ${{ }} that refers to an input of workflow_dispatch (inputs, github.event.inputs), alone or with other values: whoever dispatches the workflow chooses the value of the input. A credential whose only write access is to the permission Actions can dispatch the workflow, and the credential premise keeps the holder of such a credential as a possible attacker; the linter does not know whether such a credential exists or who holds it. The rule reports the value in a job with an environment that has required reviewers too, where a required reviewer of the environment can stop the run. Registry status: `limitation`; decided by `dispatcher`.
- **`download-path-unknown`** — A download whose path is absolute, under ~, a ${{ }} other than runner.temp and github.workspace, a Windows path, or leaves by ..: whether it is in the workspace is not known from the workflow (on a self-hosted runner /tmp and /var can hold the workspace). Registry status: `todo`; requires `same-file`.
- **`label-paths`** — A job on pull_request_target with the activity type labeled, where the run of the job starts when a workflow of the repository of the job adds a label to the pull request of an attacker by running actions/labeler with a token other than the GITHUB_TOKEN (a label that a step adds with a token other than the GITHUB_TOKEN starts a run with the activity type labeled), where actions/labeler adds the label only when every file that the pull request changes matches globs of the configuration of actions/labeler: the rule does not read whether the job runs code from the files under the globs. Registry status: `todo`; requires `same-file`.
- **`label-base-branch`** — A job on pull_request_target with the activity type labeled, where the run of the job starts when a workflow of the repository of the job adds a label to the pull request of an attacker by running actions/labeler with a token other than the GITHUB_TOKEN (a label that a step adds with a token other than the GITHUB_TOKEN starts a run with the activity type labeled), where actions/labeler adds the label only when the name of the base branch of the pull request matches the configuration of actions/labeler: the attacker chooses the base branch among the branches of the repository, and the linter does not know the branches of the repository. Registry status: `todo`; requires `fact`.
- **`label-set`** — A job on pull_request_target with the activity type labeled, where the run of the job starts when a workflow of the repository of the job adds a label to the pull request of an attacker by running actions/labeler with a token other than the GITHUB_TOKEN (a label that a step adds with a token other than the GITHUB_TOKEN starts a run with the activity type labeled), where the if of the job requires both the label that starts the run and another label, and one run of actions/labeler adds both labels: GitHub's documents do not say, and the authors of the rule did not observe, whether the labels of the pull request in the payload of the labeled run include the other label. Registry status: `todo`; requires `fact`.
- **`labeler-unknown`** — A job on pull_request_target with the activity type labeled, where the run of the job starts when a workflow of the repository of the job adds a label to the pull request of an attacker by running actions/labeler with a token other than the GITHUB_TOKEN (a label that a step adds with a token other than the GITHUB_TOKEN starts a run with the activity type labeled), where the linter does not know at least one of the following: the release of actions/labeler; the path or the syntax of the configuration of actions/labeler; the pull request that actions/labeler labels; the source of the token of actions/labeler; whether a step of actions/checkout before the step of actions/labeler checks out the code of the pull request of the attacker; whether the step of actions/checkout runs; whether the step of actions/checkout fails and stops the job; when the if of the step of actions/labeler is true only when a step that runs before the step of actions/labeler, in the job that runs actions/labeler, has failed or the run of the workflow that runs actions/labeler is cancelled (for example, if: failure()), in a job where a step before the step of actions/labeler whose continue-on-error is not the literal true, the container or a service of the job, or the pre step of an action of any step of the job (before or after the step of actions/labeler) can fail the job, whether the attacker can make a step that runs before the step of actions/labeler fail, or can make the run of the workflow that runs actions/labeler cancelled; when the if of the job that runs actions/labeler, or the if of a job that the job that runs actions/labeler depends on through the needs key (directly or through other jobs), is true only when a job that the job with the if depends on through the needs key has not succeeded or the run of the workflow that runs actions/labeler is cancelled (for example, if: failure()), whether the attacker can make a job that the job with the if depends on through the needs key fail, be skipped, or be cancelled, or can make the run of the workflow that runs actions/labeler cancelled; or, when the step of actions/labeler has an if that runs the step of actions/labeler only in a cancelled run, such as cancelled(), whether the attacker can make the run of the workflow that runs actions/labeler cancelled. Registry status: `todo`; requires `same-file`.
- **`remote-callee-unknown`** — A job that calls a reusable workflow of another repository, when the linter asked the fact workflow.definition for the reusable workflow and got no answer (the token that the linter uses cannot read the file, the file is larger than the limit, or the linter has used up the requests it may send to the GitHub API), or when the call is deeper than the 3 levels of reusable workflows that the linter reads, for which the linter does not ask the fact: the rule does not read the jobs and the steps of the reusable workflow. Registry status: `todo`; requires `fact`.

{{< /details >}}

### Known false-positive forms

A fact listed for a form can remove that finding when the answer rules out its consequence.

{{< details "24 declared known false-positive forms" >}}

- **`approval-if`** — An if of the job that keeps out the runs of forks (github.event.workflow_run.head_repository.full_name == github.repository), when the run before it is of pull_request: a run of pull_request_target or issue_comment before it has the repository as its head too, and which it is is in that workflow. Applies to all finding kinds of this rule. Registry status: `todo`; requires `repo-file`.
- **`search-filter`** — A search of the runs of a workflow by dawidd6/action-download-artifact (no input run_id, or an input run_id that is empty on the event of the job) with the input event push, or, in a job on push, with the input commit ${{ github.sha }}: the search then lists only the push runs of the workflow, or only the runs of the commit pushed to the repository, and those runs run the workflow of a commit pushed to the repository. In contrast, with any other input event the finding holds: with pull_request, pull_request_target, pull_request_review or pull_request_review_comment, the list keeps the runs that a pull request from a fork starts, and with issue_comment or workflow_run, the list keeps runs whose artifacts can hold the files of a pull request from a fork (a run that builds the head of the pull request, or a run that uploads again the artifact of a run of a fork). Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`no-exec-bit`** — A file of the artifact run by its path with no chmod (./x.sh, or after a wrapper such as sudo ./x.sh): the files of an artifact lose their mode, so the step fails and runs nothing. Applies to: `artifact-poisoning.executed`. Registry status: `todo`; requires `same-file`.
- **`written-after-checkout`** — A job that uploads an artifact in the same workflow run as the job that downloads the artifact, checks out the code of the pull request into the root of the workspace (with no input path of actions/checkout), runs no code of the checkout, and uploads only files that a later step of the same job creates or overwrites with &gt; (not appends to with &gt;&gt;), such as a file into which echo writes the number of the pull request: the rule takes every file under the directory of the checkout as code of the pull request, and every file of the workspace is under the root of the workspace, so the rule reads the artifact as holding code of the pull request, though the artifact holds only the files that the job wrote. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`unknown-version`** — A ref of actions/download-artifact whose version is not known (a branch such as releases/v2, which moves), which the rule reads as v4 or later: the worst case, as v4 or later reads the inputs run-id and github-token and can take the artifact of another run. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.
- **`not-executed`** — A job that runs nothing it downloaded, such as one that only publishes it. Applies to: `artifact-poisoning.download`. Facts that can resolve this form: `download.executed` (the answer `false` removes the finding).
- **`remote-not-executed`** — A job of a reusable workflow of another repository that runs nothing it downloaded, as in the form not-executed: the fact download.executed names a step of the input and cannot name a step of a reusable workflow of another repository, so no answer of the fact removes the finding. Applies to: `artifact-poisoning.download`. Registry status: `todo`; requires `fact`.
- **`environment-protected`** — A job whose environment has required reviewers, who approve it before it runs. Applies to all finding kinds of this rule. Facts that can resolve this form: `repo.environment-protected` (the answer `true` removes the finding).
- **`default-token-read`** — A job that writes no permissions, in a repository whose default token is read: the token reads no artifact of another run. Applies to all finding kinds of this rule. Facts that can resolve this form: `repo.default-token-write` (the answer `false` removes the finding).
- **`npm-unknown-command`** — A command that runs npm with a word that is not an option and is not the name, an alias name, or the beginning of exactly one name of an npm command, before the name of an npm command that runs code of the checked out tree (for example, npm web ci), in a run step or in a permission of an agent. npm stops with an error at the first word that is not an option when the word is not the name of an npm command, and runs no code of the tree. The rule reads the first word after npm, other than the value of the option --prefix or -C, that is the name or the alias name of an npm command as the npm command. Applies to: `artifact-poisoning.executed`. Registry status: `todo`; requires `same-file`.
- **`npm-option-value-operand`** — A command that runs npm version, npm uninstall, npm explore or npm edit with no operand, but with an option whose value the rule reads as an operand (for example, npm version --preid beta), in a run step or in a permission of an agent. In that case, npm runs no code of the checked out tree. The rule reads every word after the npm command that is not an option, other than the value of the option --prefix or -C, as an operand. Applies to: `artifact-poisoning.executed`. Registry status: `todo`; requires `same-file`.
- **`cd-out-of-tree`** — A run step with a command that changes the directory of the shell or of a tool (cd, pushd, popd, env -C, sudo -D, and in pwsh a word that is Set-Location or one of its aliases), in which a tool runs in a directory out of the checked out tree (for example, cd ${{ runner.temp }} &amp;&amp; npm ci, after a checkout of the tree into the directory pr). The rule does not read the directory that the command changes to, and reads every tool of the step as a tool that may run in any directory. Applies to: `artifact-poisoning.executed`. Registry status: `todo`; requires `same-file`.
- **`ignored-pnpmfile`** — A command that runs a pnpm command that runs no code of the checked out tree, with the pnpm setting ignore-pnpmfile set to true (for example, pnpm --config.ignore-pnpmfile=true store prune), in a run step or in a permission of an agent. pnpm loads no .pnpmfile.cjs of the tree when the pnpm setting ignore-pnpmfile is true. The rule reads every run of pnpm as a run that runs code of the tree. Applies to: `artifact-poisoning.executed`. Registry status: `todo`; requires `same-file`.
- **`absolute-path-out-of-tree`** — A command that runs a tool in a directory, or runs a file, that a path out of the checked out tree names, when the path is an absolute path that names the directory of a tool or a file given to an interpreter, or a path that leaves the workspace by .. (for example, pnpm --dir /opt/tool install, bash /opt/x.sh, or npm --prefix ../other ci after a checkout of the tree into the directory pr), in a run step or in a permission of an agent. The rule reads an absolute path, and a path that leaves the workspace by .., as a path that may name a directory of the tree, because the workspace that holds the tree also has an absolute path, and a path that leaves the workspace by .. may come back into the workspace. Applies to: `artifact-poisoning.executed`. Registry status: `todo`; requires `same-file`.
- **`pytest-path-out-of-tree`** — A command that runs pytest, in a directory of the checked out tree or in a directory that holds the tree, with only paths out of the tree as its arguments (for example, pytest /opt/tests run in the root of the tree, or pytest tests run in the root of the workspace when the tree is in the directory pr), in a run step or in a permission of an agent. In that case, pytest collects no test and loads no conftest.py of the tree. The rule reads the directory that pytest runs in, and every directory under it, as directories whose tests pytest collects. Applies to: `artifact-poisoning.executed`. Registry status: `todo`; requires `same-file`.
- **`tool-directory-out-of-tree`** — A command that runs a tool, or runs a file by a relative path, in a directory out of the checked out tree that the working-directory of the step, the defaults of the job or of the workflow, or an option of the tool names (for example, npm ci with the working-directory ${{ runner.temp }}, or pnpm -C ${{ runner.temp }}/tool install), in a run step or in a permission of an agent. The rule also reads the tool as a tool that may run in the root of the workspace, because the tool may read the tree in a way that the rule does not read. Applies to: `artifact-poisoning.executed`. Registry status: `todo`; requires `same-file`.
- **`callers-unknown`** — A reusable workflow or a composite action when all of the following are true: the rule does not know all of the callers of the reusable workflow or the composite action; every workflow that runs the reusable workflow or the composite action (directly, or through another reusable workflow or composite action) is a workflow in the same repository; and the rule would report no finding of the finding kind if the rule read the reusable workflow or the composite action only on the events on which the workflows in the same repository run the reusable workflow or the composite action (for example, every workflow that runs the reusable workflow or the composite action runs only on push). When the rule does not know all of the callers, the rule can read the reusable workflow or the composite action on every event (the worst case). For example, the rule does not know all of the callers when no caller is among the inputs; when the inputs are not the whole repository; for a composite action, when an input is excluded or cannot be read; when a caller names the reusable workflow or the composite action by a name of the form owner/repo/path@ref instead of by a ./ path, in which owner/repo is the repository that the --repo flag names, or is any repository when no --repo flag is given; when a step names the composite action by a ./ path, and either no checkout step runs before that step or the last checkout step before that step is not a plain checkout step (a plain checkout step has no ref input, no repository input and no path input); when a step inside a composite action names another composite action by a ./ path; or when the rule does not know all of the callers of a caller. Applies to all finding kinds of this rule. Registry status: `todo`; requires `repo-file`.
- **`unmatchable-pattern`** — A label of the configuration of actions/labeler whose globs or regular expressions match no path or no branch name, such as the glob pages/** together with the negated glob !pages/**: the rule reads each glob and each regular expression as one that a pull request can match. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`labeled-actor-if`** — An if that compares the actor or the sender of the labeled run with a name or a type, such as github.event.sender.login == 'release-bot' or github.event.sender.type != 'Bot': the actor of a labeled run whose label actions/labeler adds is the account or the app of the token of actions/labeler, the linter does not know the name or the type of the actor, and the rule reads the if as one that the labeled run passes. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.
- **`labeler-skipped-need`** — A job whose if calls no status function, that runs actions/labeler or waits for the label that actions/labeler adds (on the activity type labeled, in the job itself or in a job of a reusable workflow that the job calls), and that depends through the needs key on a job whose if calls a status function (for example, if: always()), where the job whose if calls a status function depends through the needs key, directly or through other jobs, on a job that GitHub skips, or that fails, in the run on the pull request of the attacker. GitHub applies a failure or a skip to every job after the skipped or failed job in the chain of the needs key, also after the job whose if calls a status function, so GitHub skips the job that runs actions/labeler or waits for the label, and the step of actions/labeler in a skipped job adds no label. The rule reads the ifs of the chain of the needs key only up to the job whose if calls a status function, and reads the job that runs actions/labeler or waits for the label as a job that runs. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`label-combination`** — A label that actions/labeler adds only together with another label whose presence makes the if of the job false, such as a label blocked that the if excludes with !contains(github.event.pull_request.labels.*.name, 'blocked') and that actions/labeler adds on the same condition as the label that the job waits for; or a label that actions/labeler does not add, because the labels that actions/labeler would add together with the label are more than changed-files-labels-limit allows: the rule evaluates the if with the one label that the job waits for. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`pull-request-target-blocked`** — A workflow whose on has pull_request_target and no other event (no workflow_call event either), in a repository whose Actions policies block the runs of the workflow on pull_request_target (repo.pull-request-target-allowed false): an event policy that an administrator sets without pull_request_target among the allowed events, or the default policy that GitHub adds to a public repository without an applicable event policy, from the time when GitHub enforces the default policy on the repository. GitHub's documents say that GitHub evaluates the policies before a run, and that a run that a policy does not allow fails with an error. The documents do not say whether a job of such a run starts before the run fails; the rule assumes that no job of such a run starts. Applies to all finding kinds of this rule. Facts that can resolve this form: `repo.pull-request-target-allowed` (the answer `false` removes the finding).
- **`actions-policy`** — A run that the Actions policies of the repository block, in four cases where the rule does not take the policies into account. First, an event policy that blocks an event of the attackers other than pull_request_target (such as issue_comment) in a workflow whose on has that event: the rules ask a fact only for pull_request_target. Second, an actor rule that does not allow the account of the attacker (for example, an actor rule that allows only the repository roles with write access): repo.pull-request-target-allowed is one value for all the runs of a workflow file on pull_request_target, and an actor rule blocks a run by the account that starts the run, so the fact cannot tell what an actor rule blocks. Third, a workflow whose on has pull_request_target and another event: the rule does not ask repo.pull-request-target-allowed for such a workflow, because a run on the other event can reach the job. When the if of the job is false on the other event, so that the job runs only on pull_request_target, and a policy blocks pull_request_target, the finding is a false positive. Fourth, a reusable workflow (on workflow_call) or an action that only workflows on pull_request_target call: the rule asks repo.pull-request-target-allowed only of a workflow whose on has pull_request_target, not of the reusable workflow or the action, so a finding in the reusable workflow or the action is still reported when the policies block the runs of every caller. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.
- **`actions-not-allowed`** — A workflow whose run GitHub does not start, or a job that GitHub fails in the step "Set up job", because of the setting of allowed actions of GitHub (the fact repo.allowed-actions, which the quality rule allowed-actions reads): GitHub does not start a run of a workflow that has a uses, or that calls a reusable workflow that has a uses, that the setting does not allow, and fails a job before any step of the job runs when a step of a composite action that the job runs has a uses that the setting does not allow, or when the setting requires a full commit SHA and a step names an action by a tag or a branch. The harm that the finding reports happens only when GitHub runs the workflow or the job, and the rule does not read repo.allowed-actions. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.

{{< /details >}}

## Inspect this rule

With `sisakulint` on `PATH`:

```bash
sisakulint --explain artifact-poisoning
sisakulint --root . --rule artifact-poisoning --format json
sisakulint --examples=artifact-poisoning --html artifact-poisoning-examples.html
```

The first command prints the complete rule contract. The second runs only this rule on the current repository. The third renders the release’s embedded examples using each example’s own fact answers. When a repository fact is needed, supply `--repo owner/name` together with appropriate `--facts`, `--fact`, or `--online` options.

Preview the available fixes:

```bash
sisakulint --root . --rule artifact-poisoning --fix=all --dry-run
```

The fix check covers the selected rules. Run the full rule selection as well before relying on the change.

## Migration from older rule IDs

Earlier releases used `artifact-poisoning-critical`, `artifact-poisoning-medium` for checks now covered wholly or partly by this rule. Those legacy IDs are not selectable in the documented registry. See the [published migration mapping](https://github.com/gh-intel/sisakulint/blob/v0.5.0/MIGRATION.md#6-rule-names-and-the-rules-that-run).

## Sources

- [Rule declaration and implementation, v0.5.0](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/artifactpoisoning.go).
- [Released finding fixtures](https://github.com/gh-intel/sisakulint/tree/v0.5.0/actions/rules/examples/true-positive/artifact-poisoning).
- [Released counterexample fixtures](https://github.com/gh-intel/sisakulint/tree/v0.5.0/actions/rules/examples/true-negative/artifact-poisoning).
- [Registry contract](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/lint/schema/registry-v0.json) and [rule selection](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/lint/defaultrun.go).
- [CLI and report behavior](https://github.com/gh-intel/sisakulint/blob/v0.5.0/README.md).
