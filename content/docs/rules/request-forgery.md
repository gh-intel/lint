---
title: "request-forgery"
weight: 31
---

# `request-forgery`

**Security rule**

An attacker's value decides the host to which a command or an action sends a request. When the request carries a secret or the job's token, the attacker's server receives the secret or the token. When the job runs on a self-hosted runner, the request reaches services of the runner's network, with or without a credential.

This page follows the [Rule declaration](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/requestforgery.go) and its released registry. [All current rules and reference version]({{< ref "docs/rules/_index.md" >}}).

<!-- sisakulint-rule-lesson:start -->

## Understand the problem

A request can leak credentials without any shell injection. If an attacker controls the URL host while the workflow attaches an authorization header, the client sends that header to the attacker-selected server. On a self-hosted runner, an attacker-selected destination can also reach internal services even when no secret is attached.

### Follow the example

The URL places the issue title in its host position. The credential header accompanies the request to whichever host the attacker chooses. Direct expression expansion here also deserves a code-injection review. Moving the title into a quoted environment variable would address that shell boundary but still leave the destination attacker-controlled.

The following YAML is an analysis example adapted from the released fixtures. Its action references, sample files, and supplied facts illustrate the rule; they are not a deployment recipe.

```yaml
on: issues
jobs:
  j:
    runs-on: ubuntu-latest
    env:
      DEPLOY_TOKEN: ${{ secrets.DEPLOY_TOKEN }}
    steps:
      - run: |
          curl -fsS -H "Authorization: Bearer $DEPLOY_TOKEN" "https://${{ github.event.issue.title }}/status"
```

### Change the relevant boundary

Keep the credential-bearing request's origin under trusted control. The comparison uses a fixed destination and places the variable in a narrower position. For a real endpoint, validate the allowed scheme, host, port, redirects, and path semantics as appropriate; a string prefix check alone can misidentify a URL authority.

```yaml
on: issues
jobs:
  j:
    runs-on: ubuntu-latest
    steps:
      - env:
          DEPLOY_TOKEN: ${{ secrets.DEPLOY_TOKEN }}
          TITLE: ${{ github.event.issue.title }}
        run: |
          curl -fsS --get -H "Authorization: Bearer $DEPLOY_TOKEN" \
            --data-urlencode "q=$TITLE" https://api.example.com/search
```

### Read the result in context

A fixed destination can still be inappropriate for a particular secret, which is the separate secret-exfiltration trust question. The rule covers supported request commands and action inputs, not every HTTP client or arbitrary library. On self-hosted runners, network isolation remains relevant to requests the source analysis cannot model.

| Input | Selected-rule result | Exit status |
|---|---|---|
| Problem example | `request-forgery.credential-host` (1 confirmed) | `1` |
| Comparison example | No finding from this selected rule | `0` |

These results were reproduced with the official **v0.5.0** binary, selecting only this rule and using the corresponding fixture facts. No workflow command was executed. A zero result for the comparison is scoped to this rule and these facts; other rules can still report findings. Quality findings do not set security exit bits.

[Problem source](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-positive/request-forgery/credential-host.yml) · [Problem facts](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-positive/request-forgery/credential-host.facts.json) · [Comparison source](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-negative/request-forgery/credential-host.yml) · [Comparison facts](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-negative/request-forgery/credential-host.facts.json). The sources retain the fixture authors’ situation and expected-behavior notes. The displayed comparisons include focused editorial changes where a test counterexample alone would not provide a useful remedy.

To inspect the problem fixture, save its source and fact file in one directory and run:

```bash
sisakulint --root . --rule request-forgery \
  --facts credential-host.facts.json \
  credential-host.yml
```

**Related checks:** [secret-exfiltration]({{< ref "docs/rules/secret-exfiltration.md" >}}) · [argument-injection]({{< ref "docs/rules/argument-injection.md" >}}) · [self-hosted-runner]({{< ref "docs/rules/self-hosted-runner.md" >}}).

<!-- sisakulint-rule-lesson:end -->

## Scope and selection

| Property | Behavior |
|---|---|
| Rule ID | `request-forgery` |
| Inputs | workflow files, action metadata files (`action.yml` / `action.yaml`) |
| Default selection | `always` |
| Maximum severity | `critical`; individual finding kinds are listed below |

Runs in the default selection unless `--skip-rule` excludes it.

Severity belongs to the finding kind. Certainty is separate: a finding can be `confirmed` or depend on an unanswered fact (`conditional`); a place that the rule cannot decide is reported as `inconclusive`. See [reading results]({{< ref "docs/rules/_index.md" >}}#reading-results).

**Expected state:** The workflow writes the host of every request, and any value an attacker controls appears only after the / that ends the host (https://api.example.com/&lt;the value&gt;).

## Findings and remedies

The detection text below is the release registry’s template. Braced names stand for report arguments; it is not an example of scan output.

### `request-forgery.action-input`

**Severity:** `critical`.

```text
{action} sends {secrets} to the server that its input {input} names, and the input {input} has the value of {expr_ref}, which an attacker controls on the events {controlled_on}
```

**Consequence:** The attacker writes the address of a server of the attacker's own into the value: in args of SonarSource's scanner, one more argument -Dsonar.host.url=&lt;the server&gt;; in route or url of octokit/request-action, a full URL; the action sends the credential to that server, and the attacker uses the credential as the job would.

**Remedy:** Keep a value an attacker controls out of the input: in args of SonarSource's scanner, pass only values written literally in the workflow file; in route or url of octokit/request-action, write the host in the workflow and put the attacker's value only in the path after the host, or in a parameter of the request.

**Facts used by this finding kind:** `repo.wiki-open`, `repo.pull-request-target-allowed`, `repo.fork-pr-app-checks`, `repo.merge-commit-app-checks`.

[Finding fixture](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-positive/request-forgery/action-input.yml) · [Counterexample fixture](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-negative/request-forgery/action-input.yml).

### `request-forgery.credential-host`

**Severity:** `critical`.

```text
{command} sends a request whose host the value of {expr_ref} decides, and an attacker controls the value on the events {controlled_on}; the request carries {secrets}
```

**Consequence:** The attacker writes the host of a server of the attacker's own into the value; the command sends the request, with each secret the request carries, to that server, and the attacker uses each secret as the job would: reading what the secret gives access to, and, when the request carries the job's token (GITHUB_TOKEN) and the token can write, writing to the repository while the job runs.

**Remedy:** Do not let a value an attacker controls decide the host of a request that carries a credential: write the host in the workflow and put the attacker's value only after the / that ends the host (https://api.example.com/&lt;the value&gt;). A check in the script that ends the step with an error when the value is not one of the hosts the workflow expects also stops the attack, but the linter does not read such a check and keeps reporting the request.

**Facts used by this finding kind:** `repo.wiki-open`, `repo.pull-request-target-allowed`, `repo.fork-pr-app-checks`, `repo.merge-commit-app-checks`.

[Finding fixture](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-positive/request-forgery/credential-host.yml) · [Counterexample fixture](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-negative/request-forgery/credential-host.yml).

### `request-forgery.runner-network`

**Severity:** `high`.

```text
{command} sends a request whose host the value of {expr_ref} decides, and an attacker controls the value on the events {controlled_on}; the job runs on a self-hosted runner ({runner_labels})
```

**Consequence:** The attacker writes the address of a service of the runner's network into the value, such as a service of an internal network or a cloud's metadata service; the request reaches that service from the runner, although the attacker cannot reach that service from outside, and the attacker can make the service act or, where the response comes back to the attacker, read the response.

**Remedy:** Either write the host of the request in the workflow, so that a value an attacker controls does not decide the host, or run the job on a GitHub-hosted runner, which does not reach the network of the self-hosted runner, when the job does not need that network; either one alone removes the finding. A check in the script that ends the step with an error when the value is not one of the hosts the workflow expects also stops the attack, but the linter does not read such a check and keeps reporting the request.

**Facts used by this finding kind:** `repo.wiki-open`, `repo.pull-request-target-allowed`, `repo.fork-pr-app-checks`, `repo.merge-commit-app-checks`.

[Finding fixture](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-positive/request-forgery/runner-network.yml) · [Counterexample fixture](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-negative/request-forgery/runner-network.yml).

## Automatic fixes

This rule declares **no automatic fix**. Follow the remedy for the finding and review the workflow’s behavior after changing it.

## Coverage and uncertainty

These declarations are part of the rule, not exceptions to ignore. An undetected form produces no finding of the stated kind. An inconclusive result identifies a place the analysis could not decide. A false-positive form describes a known case where the reported consequence does not occur.

### Undetected forms

The registry explains why each form does not produce the finding kinds listed. `no-added-gain` concerns this rule’s threat; it is not a general safe-workflow verdict. Forms marked `todo` or `limitation` can still have the reported consequence.

{{< details "38 declared undetected forms" >}}

- **`wiki-summary`**: The summary of a wiki page (github.event.pages[*].summary) in a job that runs on gollum: the rule reads the summary as a value that nobody writes. The gollum payloads that the authors of the linter saw had a null summary each time: for pages made and edited on the web interface of GitHub and pushed by git, an edit message on the web interface and a commit message of git did not go into the summary. The authors saw only pages that the owner of a public repository made and edited, and did not try an edit by an account with no role in the repository. Applies to all finding kinds of this rule. Registry status: `limitation`; decided by `run-time`.
- **`fork-review`**: A job on pull_request_review or pull_request_review_comment that runs only for a pull request from a fork, such as a job whose if: condition is github.event.pull_request.head.repo.full_name != github.repository: the run of a review that the attacker writes on the pull request of another person from a fork has the secrets of the repository or a token that writes only where a private repository gives secrets or a token that writes to the runs of pull requests from forks (repo.fork-pr-secrets, repo.fork-pr-write-tokens). The rule does not read the facts repo.fork-pr-secrets and repo.fork-pr-write-tokens for the runs of a review, and does not count the run of a review of a pull request from a fork as a run of the attacker. When the attacker opened the pull request from a fork, a review of that pull request gives the attacker nothing more than the pull request itself gives: the run takes the workflow of the merge commit of the pull request (GitHub's documentation gives refs/pull/&lt;n&gt;/merge as the ref of the run of a review), and the attacker can change that workflow in the pull request. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.
- **`if-compared`**: A value that an if compares with strings that the workflow writes in the if (strings compared by == with the value and joined by ||, or the strings of contains(fromJSON('[...]'), value)), where each string has only ASCII letters, digits, spaces, -, _, . and /, does not start with -, and has no - right after a space. The if of the job limits the value in every step of the job, and the if of a step with a run: script limits the value in that step only. In those steps the value equals one of the strings when the case of the letters is ignored, so the rule does not report the value. The attacker still chooses the case of each letter of the value. GitHub's server, which evaluates the if of a job, also takes the Kelvin sign as equal to the letter k and the long s as equal to the letter s; the runner, which evaluates the if of a step, takes the Kelvin sign as equal to the letter k. Where the case of a letter changes what the value names, such as a command, a variable, a file on a file system that tells names apart by their case (the default file system of a Linux runner), a host or a tool, the choice of the case can cause harm. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`secret-input`**: A secret that a step of an action reads by inputs.&lt;name&gt;, either because a caller among the files that the linter reads gives the secret under with:, or because the default of inputs.&lt;name&gt; is ${{ github.token }}: the rule does not follow the value under with: into inputs.&lt;name&gt; and does not read the default of inputs.&lt;name&gt;; when no caller of the action is among the files that the linter reads, whether inputs.&lt;name&gt; holds a secret is not known. Applies to all finding kinds of this rule. Registry status: `todo`; requires `repo-file`.
- **`caller-runner`**: A request from a step of an action, where the runs-on of the job of the caller decides the runner: the rule reads runs-on only in a workflow, an action file has no runs-on, and the rule does not read the runs-on of the job of the caller, so a self-hosted runner of the caller is not seen. Applies to all finding kinds of this rule. Registry status: `todo`; requires `repo-file`.
- **`other-command`**: A request sent by a command other than curl, wget and gh api: httpie, nc, dig, a script of python or node. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`graphql-variables`**: BaseUrl in the variables of octokit/graphql-action, which becomes an option of the request when an attacker's value writes the key. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`path-only`**: An attacker's value only in the path, the query or the fragment of a request whose host the workflow writes, including a full URL to GitHub's API as the endpoint of gh api: what the attacker gains with the credential on the same host depends on the method and the endpoint, which are not checked. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.
- **`attacker-header`**: A request without a credential from a GitHub-hosted runner, whose header an attacker's value also writes: the metadata service of the runner's cloud answers a request with the header Metadata: true, which was not tried. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.
- **`hosted-no-credential`**: A request without a credential from a GitHub-hosted runner: the attacker's server receives nothing of the repository, and the metadata service of the runner's cloud answered 400 to a request without its header. This undetected form is only for a request whose response no step runs as code; a request whose response a step runs as code is the undetected form response-code. Applies to all finding kinds of this rule. Registry status: `no-added-gain`.
- **`action-no-credential`**: An input of an action of the table in a step that gives the action no secret, in a job on a GitHub-hosted runner. This undetected form is only for an action whose response no step runs as code; an action whose response a step runs as code is the undetected form response-code. Applies to all finding kinds of this rule. Registry status: `no-added-gain`.
- **`response-code`**: A request to the host that an attacker's value decides, whose response a step runs as code: in the same step (curl -fsS https://$HOST/x | bash), or in a later step (a file that curl -o writes and a later step runs, or an output of an action that the script of a later run: step contains). The server of the attacker writes the response. The rule reads the request and does not follow the response. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`runner-unknown`**: A request without a credential from a job whose runs-on is neither GitHub-hosted nor self-hosted by its labels: a runner group, labels of its own, a ${{ }}. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.
- **`shell-derived`**: An attacker's value the script makes: an assignment, $( ), a function's argument ($1), standard input. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`file`**: A secret that reaches the request through a file. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`redirect`**: A fixed destination that redirects the request to another host, where curl sends the headers of -H but Authorization and Cookie, and wget sends its --header: the holder of the fixed destination decides the redirect. Applies to all finding kinds of this rule. Registry status: `other-rule`.
- **`config-file`**: A credential from a file curl reads: -K, the default .curlrc, --netrc. Applies to all finding kinds of this rule. Registry status: `limitation`; decided by `run-time`.
- **`env-file-variable`**: A variable a step before sets through $GITHUB_ENV: the rule reads the variables of the workflow's env. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`param-operator`**: A variable with an operator that changes its value (${X#prefix}, ${X/a/b}). Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`unwalked-place`**: A command in a place the rule does not walk: the commands of an arm of case, $( ) in the words of case. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`host-env`**: An attacker's value in the env an action reads its server from, such as SONAR_HOST_URL of SonarSource's scanner: the rule reads the inputs of the table, not the env of the step. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`workspace-config`**: A host named in a file of the working tree, where an action or a command reads the file as the settings of the action or the command (sonar.host.url in a project file of SonarSource's scanner): the rule reads the hosts written in the inputs and the commands of the workflow, not the files that an action or a command reads. A file of an attacker reaches the working tree through a checkout of a pull request's code, which untrusted-checkout reports unless the fact checkout.executed is false for the checkout, or through an artifact, which artifact-poisoning reports. Applies to all finding kinds of this rule. Registry status: `other-rule`.
- **`other-shell`**: A run of pwsh, cmd or python, and a run whose shell the rule cannot determine to be bash or sh: a shell: value whose command is not bash or sh, such as pwsh -File {0}; a shell: value of bash or sh with an option that the rule does not read, such as bash -c 'make' {0}, bash -v {0} or bash -O extglob {0}; a shell: value that names bash or sh by a path, such as /usr/bin/bash -e {0}, on a runner where the rule does not know that the path exists (any runner other than one whose runs-on is a single label that starts with ubuntu-, or with macos- for /bin/bash and /bin/sh) or in a step of a composite action; a shell: that is an expression; or a step without shell: whose job and workflow have no defaults.run.shell and whose job has a runs-on that is not a single label that starts with ubuntu-, macos- or windows-, such as self-hosted or an expression: the rule reads the runs of bash and sh only. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`pull-request`**: A job that runs only on pull_request, in one of two cases. In the first case, only the pull requests of the repository run the workflow: the author of a pull request can change the workflow itself, so the run of the job gives the author what the run has (read-only from a fork, or what a private repository sends to the runs of pull requests from forks: secrets, a token that writes) without the flaw of the rule, and the flaw of the rule adds nothing to what the author gets. In the second case, a ruleset of the organization or the enterprise runs the workflow on the pull requests of its other repositories (Require workflows to pass before merging, of GitHub Enterprise): the author of such a pull request cannot change the workflow, and whether the run has more than the pull_request workflow of the author would get (the token, secrets) is known from GitHub's documentation only, as no such run was observed; making a required check pass is outside the threat model of the rule. The workflow does not say which case holds, and the rule does not read which case holds. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.
- **`dispatch`**: A value of the event of workflow_dispatch other than its inputs, in a job that runs only on workflow_dispatch: the event has the ref, which is a branch or a tag that the repository already has, and values that GitHub fills, such as the login of the account that dispatches the workflow; the event has no text of an issue, a comment or a pull request. Whoever dispatches the workflow chooses the ref and the inputs of the dispatch, and nothing else of the event. A token that cannot change the files of the repository can dispatch the workflow, such as a fine-grained token that has the permission Actions with write access and no permission Contents. The rule reports an input of the dispatch with the inconclusive kind input-dispatch. Applies to all finding kinds of this rule. Registry status: `no-added-gain`.
- **`repository-dispatch`**: A value of the client_payload of repository_dispatch (github.event.client_payload): only a credential with write access to the permission Contents of the repository can send repository_dispatch, and the credential premise assumes that no attacker holds such a credential; the sender chooses the whole client_payload. Applies to all finding kinds of this rule. Registry status: `no-added-gain`.
- **`app-written`**: A value that an app outside GitHub Actions writes into a field of a commit status or a check run (the fields context, description and target_url of status; the fields name, output, details_url and external_id of check_run): the app may copy a value of a pull request from a fork into the field, such as the name of a job that a configuration file of the pull request gives to an outside CI; the rule reads the field as a field whose value the app chooses. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.
- **`deployment-status`**: A value of the payload of deployment_status, such as the SHA of the deployment (deployment.sha), when an app outside GitHub Actions makes a deployment and a status of the deployment for a commit of a pull request from a fork: no run of deployment_status started when the authors of the linter tried this, and why the run did not start was not found; the rule does not read deployment_status as an event that an attacker starts. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.
- **`dispatch-relay`**: A workflow on an event of an attacker that puts a value the attacker writes into the client_payload of a repository_dispatch that the workflow sends (gh api with client_payload to the endpoint dispatches, peter-evans/repository-dispatch), and a workflow on repository_dispatch that uses the value: the flaw is in the workflow that sends the repository_dispatch, and the rule does not read what a workflow sends to another workflow. Applies to all finding kinds of this rule. Registry status: `todo`; requires `repo-file`.
- **`dispatch-input-call`**: An input of workflow_dispatch that a caller of the same repository passes, as an input of the call (under the key with: of the calling job or step), to a reusable workflow or a composite action, which uses the input as a value: the one who dispatches the caller chooses the value, and the rule reads the events of a called workflow or action from the table of the callers, and does not follow the value of an input of workflow_dispatch that the caller gives. Applies to all finding kinds of this rule. Registry status: `todo`; requires `repo-file`.
- **`outside-caller`**: A reusable workflow or composite action that has a caller outside the inputs or outside the repository, which is the condition that separates this form from the false positive form callers-unknown (every caller is among the inputs and in the same repository): a caller in another repository runs it on an event, or with a value, an attacker controls: the caller's run has the caller's token and secrets, not the repository's. Applies to all finding kinds of this rule. Registry status: `no-added-gain`.
- **`not-attacker`**: Secrets, vars, runner, the outcome of a step, the result of a job. A run of the linter that adds the attacker variables-writer reports a reference of vars where the rule reads the value as written by the attacker, and a run of the linter that adds the attacker secrets-writer reports such a reference of secrets except secrets.GITHUB_TOKEN (--add-attacker); no run reports runner, the outcome of a step or the result of a job. Applies to all finding kinds of this rule. Registry status: `no-added-gain`; reported when adding `variables-writer`, `secrets-writer`.
- **`merged-pusher`**: A value that the author of a pull request writes in the profile of the account of the author (the profile name, the public email of the profile), in github.event.pull_request.merged_by of a merged pull request, or in github.event.pusher of the push that GitHub makes when GitHub merges a pull request by a rebase, by auto-merge or from a merge queue: the rule reads merged_by and the pusher as the account that merged or pushed, and the account that merged or pushed holds a credential that can merge or push; whether GitHub sets merged_by of a merged pull request, or the pusher of the push that GitHub makes when GitHub merges a pull request by a rebase, by auto-merge or from a merge queue, to the account of the author of the merged pull request was not checked. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.
- **`compared`**: A sub-expression that is a bool or a hash, because the context is compared, negated, or given to contains, startsWith, endsWith or hashFiles: only that sub-expression is exempt, and a context that &amp;&amp; or || writes out as the value itself (github.event.issue.title || 'x') is still reported. Applies to all finding kinds of this rule. Registry status: `no-added-gain`.
- **`new-activity-type`**: An activity type GitHub added after the schemas the tables are made from, written in types: a value of types the tables do not have is dropped, as GitHub drops one it has no such activity type for. Applies to all finding kinds of this rule. Registry status: `todo`; requires `pin-update`.
- **`insider-association`**: An if that lets in MEMBER or COLLABORATOR by the author_association of the issue, the pull request or the discussion the run is of, which the following pass: a member or a collaborator whose repository role is Read only, who gets, in the run, a token that writes and the secrets, more than what the Read role gives; the account of such a member or collaborator, taken over; and an outsider who becomes a MEMBER with the Read role, in an organization that lets anyone become a member (a bot that invites whoever asks). A member or a collaborator whose role is Triage or above holds a credential that can add a label or write to the repository, which the credential premise assumes no attacker holds. Who is a member, and with what role, is not in the workflow. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`; reported when adding `read-member`, `triage-account`, `writer-issues-token`, `required-reviewer`.
- **`remote-callee`**: A job or a step inside a reusable workflow of another repository (uses: owner/repo/.github/workflows/&lt;file&gt;@&lt;ref&gt;) whose content the fact workflow.definition does not give. For every rule: a run that does not ask the fact (a run without --online and without the answer in --facts). For a quality rule, also: a run where the linter asked the fact and got no answer (an answer of unknown: the GitHub API did not give the file), and a call deeper than the 3 levels of reusable workflows that the linter reads, for which the linter does not ask the fact. The rule reads a reusable workflow of another repository only from the answer of workflow.definition. For a rule that is not a quality rule (a rule with a threat), the last two forms are the inconclusive kind remote-callee-unknown, not this form. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.
- **`remote-caller`**: A reusable workflow or a composite action that a caller in another repository runs (uses: owner/repo/path@ref): the caller runs it with its own event, its own token, its own secrets and its own with values, which the linter does not read, so the rule reads the callee only through the callers that are among the inputs and through the worst case of the events. Applies to all finding kinds of this rule. Registry status: `limitation`; decided by `remote-caller`.

{{< /details >}}

### Inconclusive results

These places are surfaced as inconclusive. Review the place; when the declared uncertainty concerns an external fact, supplying it may resolve the result. `--accept` records a reviewed inconclusive result.

{{< details "15 declared inconclusive results" >}}

- **`step-output-run`**: The output of a step that runs a script (steps.&lt;id&gt;.outputs), which the script writes to $GITHUB_OUTPUT, unless the script writes the output only as literal text and ${{ }} of which no reference is one that an attacker controls or one that is inconclusive. Registry status: `todo`; requires `same-file`.
- **`step-output-local-action`**: The output of a step that uses a local action (./, in the workspace of the job, which is the repository that the job checks out; $/, the repository of the action). Registry status: `todo`; requires `repo-file`.
- **`step-output-remote-action`**: The output of a step that uses an action of another repository. Registry status: `todo`; requires `fact`.
- **`step-output-docker`**: The output of a step that runs a Docker image (docker://), which the image writes at run time. Registry status: `limitation`; decided by `run-time`.
- **`job-output`**: The output of another job of the workflow (needs.&lt;id&gt;.outputs), unless the value of the output in jobs.&lt;id&gt;.outputs is literal text and outputs of steps that run a script, and each of the scripts writes the output of the step only as literal text and ${{ }} of which no reference is one that an attacker controls or one that is inconclusive. Registry status: `todo`; requires `same-file`.
- **`job-output-local-call`**: The output of a job that calls a reusable workflow of the same repository. Registry status: `todo`; requires `repo-file`.
- **`job-output-remote-call`**: The output of a job that calls a reusable workflow of another repository. Registry status: `todo`; requires `fact`.
- **`input-dispatch`**: An input of workflow_dispatch (inputs, github.event.inputs): whoever dispatches the workflow chooses the value of the input. A credential whose only write access is to the permission Actions can dispatch the workflow, and the credential premise keeps the holder of such a credential as a possible attacker; the linter does not know whether such a credential exists or who holds it. The rule reports the value in a job with an environment that has required reviewers too, where a required reviewer of the environment can stop the run. An input of the type choice gives no such place when each option is written out of ASCII letters, digits and -_.,:/@+= alone and workflow_call declares no input of the same name: GitHub refuses a dispatch whose value of an input of the type choice is not one of the options of the input (HTTP 422, observed on 2026-12-01 with gh workflow run and with the REST API, also for a default that is not one of the options), and the input is empty on a run of another event. Registry status: `limitation`; decided by `dispatcher`.
- **`input-call`**: An input of a reusable workflow or a composite action (inputs), which the caller gives. Registry status: `todo`; requires `repo-file`, `fact`.
- **`matrix`**: A value of a matrix that is not written out in the workflow, in a matrix where a ${{ }} gives values (a matrix value written out of letters, digits and -_.,:/@+= alone is no code). Registry status: `todo`; requires `same-file`.
- **`env-unset`**: An env the workflow does not set, which a step before may set at run time ($GITHUB_ENV). Registry status: `todo`; requires `same-file`, `fact`.
- **`env-dynamic`**: A variable of the env of the workflow, a job or a step, where the whole env of the workflow, the job or the step is one ${{ }}. Registry status: `todo`; requires `same-file`.
- **`env-whole`**: The whole env (toJSON(env)), or an env whose name is not known, which has what steps set at run time. Registry status: `todo`; requires `same-file`, `fact`.
- **`call-body-unknown`**: A call of a function after the rule has read the bodies of the functions at 4,096 calls in the script, such as a call after a chain of functions in which each function calls the next function twice (f1() { f0; f0; }; ... f13() { f12; f12; }; f13; w): the rule does not read the bodies of the functions at the calls past the 4,096 calls, so the rule does not decide the assignments, the writes, the prints and the requests in the bodies of the functions at the calls past the 4,096 calls. Registry status: `todo`; requires `same-file`.
- **`remote-callee-unknown`**: A job that calls a reusable workflow of another repository, when the linter asked the fact workflow.definition for the reusable workflow and got no answer (the token that the linter uses cannot read the file, the file is larger than the limit, or the linter has used up the requests it may send to the GitHub API), or when the call is deeper than the 3 levels of reusable workflows that the linter reads, for which the linter does not ask the fact: the rule does not read the jobs and the steps of the reusable workflow. Registry status: `todo`; requires `fact`.

{{< /details >}}

### Known false-positive forms

A fact listed for a form can remove that finding when the answer rules out its consequence.

{{< details "16 declared known false-positive forms" >}}

- **`fork-flag-review`**: A job on pull_request_review or pull_request_review_comment whose if: condition lets the job run only when the head repository of the pull request is a fork, such as a job whose if: condition is github.event.pull_request.head.repo.fork: on a pull request from a branch of the repository, the head repository is the repository itself, so in a repository that is not a fork the job runs only for a review of a pull request from a fork. The run of a review of a pull request from a fork has the secrets of the repository or a token that writes only where a private repository gives secrets or a token that writes to the runs of pull requests from forks (the undetected form fork-review). The rule does not read whether the repository that runs the workflow (not the head repository of the pull request) is a fork, and reports the job as if the job ran for a review of a pull request from a branch of the repository. Applies to: `request-forgery.action-input`. Registry status: `todo`; requires `fact`.
- **`lastpipe-not-literal`**: A variable of the env of the step that the script sets again in the last command of a pipeline after a shopt -s lastpipe whose option name the script does not write as a literal word (shopt -s "$o"): bash runs the last command of the pipeline in the shell that runs the pipeline, so after the pipeline the variable holds the value that the script sets, and the rule reads the variable as holding the value of the env. Applies to: `request-forgery.credential-host`. Registry status: `todo`; requires `same-file`.
- **`name-not-literal`**: A variable of the env of the step that the script sets again by an assignment whose variable name the script does not write as a literal word, and whose name n does not hold one literal name on every path to it (n=$(printf TITLE); declare "$n=echo safe"): bash assigns the word after = to the variable whose name is the value of n, so after the assignment the variable of the env holds the word that the script assigns, and the rule still reads the variable as holding the value of the env of the step. Applies to: `request-forgery.credential-host`. Registry status: `todo`; requires `same-file`.
- **`args-word-value`**: A value that cannot hold a blank, such as a branch's name, inside a word of args of SonarSource's scanner after literal text (-Dsonar.pullrequest.branch=&lt;the value&gt;): the scanner splits args at blanks, so the value cannot add an argument -Dsonar.host.url of its own. Applies to: `request-forgery.action-input`. Registry status: `todo`; requires `same-file`.
- **`curl-next`**: Curl with --next, after which the credentials go only to the URLs after it: the rule reads every credential of the command as going to every URL. Applies to: `request-forgery.credential-host`. Registry status: `todo`; requires `same-file`.
- **`checked-earlier`**: A script that stops before the request when the value is not a host the workflow expects: the rule does not read the flow of the script. Applies to: `request-forgery.credential-host`, `request-forgery.runner-network`. Registry status: `limitation`; decided by `run-time`.
- **`wiki-closed`**: Gollum in a repository whose wiki is off or that only collaborators may edit. Applies to all finding kinds of this rule. Facts that can resolve this form: `repo.wiki-open` (the answer `false` removes the finding).
- **`github-url`**: When the whole URL is at the start of the address of the request: a URL that GitHub builds from owner/name of a repository whose name an attacker chooses, such as the attacker's fork (github.event.pull_request.head.repo.url). The host of the URL is a host of GitHub (api.github.com or github.com on GitHub.com), and neither the owner nor the name of the repository can change the host. The rule reports the value because the rule's table of the contexts an attacker controls puts the URL in the class named structured, the class that the table also gives the name of a branch. A value of the class structured is one whose form an attacker may shape in part, and the rule does not tell whether such a value holds the host, so the rule reads the value at the start of the address as one that can change the host. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`writer-string`**: A string only those who can write to the repository, or moderate or administer its organization, set, which the webhook schema leaves free and the table reads as arbitrary, such as the name of a label (https://docs.github.com/en/issues/using-labels-and-milestones-to-track-work/managing-labels), the reason a comment is hidden (https://docs.github.com/en/communities/moderating-comments-and-conversations/managing-disruptive-comments), the name of an issue field or of its option (https://docs.github.com/en/issues/tracking-your-work-with-issues/using-issues/managing-issue-fields-in-your-organization). Applies to all finding kinds of this rule. Registry status: `todo`; requires `table`.
- **`if-unnarrowed`**: A value that an if compares with strings that the workflow writes in the if (strings compared by == with the value and joined by ||, or the strings of contains(fromJSON('[...]'), value)), where each string has only ASCII letters, digits, spaces, -, _, . and /, does not start with -, and has no - right after a space, where the rule reports the value although the if limits the value to those strings, because the rule does not read the if in one of three forms. (1) A reusable workflow or a composite action gets the value through an input, and the if of a caller that the rule does not read compares the value: a job of another repository that calls the reusable workflow, a job of the repository whose file is not read in the run (paths without the file of the caller and without --read-all), or a step that calls the composite action. The rule reads the if of a calling job of the repository whose file it reads. The rule reports the value in the file of the reusable workflow or the composite action. The value is harmless when the if of every caller of that file, inside and outside the repository, compares the value. (2) The if compares the value under one name, and the script writes the value under another name: for example, the if compares env.BODY, which the env of the step sets to ${{ github.event.comment.body }}, and the script writes ${{ github.event.comment.body }}; or the if compares ${{ github.head_ref }}, and the script writes ${{ github.event.pull_request.head.ref }}. The value is harmless when the two names hold the same value in the step; the rule does not check that the two names hold the same value. (3) The if of a step that uses an action compares a value that the with or the env of the same step holds. At the start of the job, the runner runs the pre step of each action from another repository whose action.yml has runs.pre, under the condition runs.pre-if of that action.yml and not under the if of the step. For the pre step, the runner evaluates the with and the env of the step, and the code of the pre step may read the inputs. The runner runs no pre step of a local action (./). The value is harmless when the action has no pre step, or when the code of the pre step does not read the value. In each form, the value is harmless only where the case of the letters does not change what the value names (the undetected form if-compared). Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`callers-unknown`**: A reusable workflow or a composite action when all of the following are true: the rule does not know all of the callers of the reusable workflow or the composite action; every workflow that runs the reusable workflow or the composite action (directly, or through another reusable workflow or composite action) is a workflow in the same repository; and the rule would report no finding of the finding kind if the rule read the reusable workflow or the composite action only on the events on which the workflows in the same repository run the reusable workflow or the composite action (for example, every workflow that runs the reusable workflow or the composite action runs only on push). When the rule does not know all of the callers, the rule can read the reusable workflow or the composite action on every event (the worst case). For example, the rule does not know all of the callers when no caller is among the inputs; when the inputs are not the whole repository; for a composite action, when an input is excluded or cannot be read; when a caller names the reusable workflow or the composite action by a name of the form owner/repo/path@ref instead of by a ./ path, in which owner/repo is the repository that the --repo flag names, or is any repository when no --repo flag is given; when a step names the composite action by a ./ path, and either no checkout step runs before that step or the last checkout step before that step is not a plain checkout step (a plain checkout step has no ref input, no repository input and no path input); when a step inside a composite action names another composite action by a ./ path; or when the rule does not know all of the callers of a caller. Applies to all finding kinds of this rule. Registry status: `todo`; requires `repo-file`.
- **`pull-request-target-blocked`**: A workflow whose on has pull_request_target and no other event (no workflow_call event either), in a repository whose Actions policies block the runs of the workflow on pull_request_target (repo.pull-request-target-allowed false): an event policy that an administrator sets without pull_request_target among the allowed events, or the default policy that GitHub adds to a public repository without an applicable event policy, from the time when GitHub enforces the default policy on the repository. GitHub's documents say that GitHub evaluates the policies before a run, and that a run that a policy does not allow fails with an error. The documents do not say whether a job of such a run starts before the run fails; the rule assumes that no job of such a run starts. Applies to all finding kinds of this rule. Facts that can resolve this form: `repo.pull-request-target-allowed` (the answer `false` removes the finding).
- **`actions-policy`**: A run that the Actions policies of the repository block, in four cases where the rule does not take the policies into account. First, an event policy that blocks an event of the attackers other than pull_request_target (such as issue_comment) in a workflow whose on has that event: the rules ask a fact only for pull_request_target. Second, an actor rule that does not allow the account of the attacker (for example, an actor rule that allows only the repository roles with write access): repo.pull-request-target-allowed is one value for all the runs of a workflow file on pull_request_target, and an actor rule blocks a run by the account that starts the run, so the fact cannot tell what an actor rule blocks. Third, a workflow whose on has pull_request_target and another event: the rule does not ask repo.pull-request-target-allowed for such a workflow, because a run on the other event can reach the job. When the if of the job is false on the other event, so that the job runs only on pull_request_target, and a policy blocks pull_request_target, the finding is a false positive. Fourth, a reusable workflow (on workflow_call) or an action that only workflows on pull_request_target call: the rule asks repo.pull-request-target-allowed only of a workflow whose on has pull_request_target, not of the reusable workflow or the action, so a finding in the reusable workflow or the action is still reported when the policies block the runs of every caller. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.
- **`app-checks-unasked`**: A run of status, check_suite or check_run in a repository where no app outside GitHub Actions makes a commit status or a check run for a commit that the attacker of the finding writes: the facts that the finding kind asks are false (repo.fork-pr-app-checks for a commit of a pull request from a fork, repo.merge-commit-app-checks for a commit that the merge of a pull request puts in a branch of the repository). In two cases, the rule does not ask these facts, and reports the finding whatever the values of the facts are. First, a workflow whose on has an event other than status, check_suite and check_run: the rule decides whether to ask the facts from the events of on alone, and does not read the if of the job, so the rule does not ask the facts even when the if of the job lets the job run only on status, check_suite or check_run. Second, a reusable workflow (on workflow_call) or an action (an action has no on) that only workflows on status, check_suite or check_run call: the rule asks the facts only of a workflow whose on has only events among these three, not of the reusable workflow or the action, so the rule reports a finding in the reusable workflow or the action whatever the values of the facts are. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`, `repo-file`.
- **`actions-not-allowed`**: A workflow whose run GitHub does not start, or a job that GitHub fails in the step "Set up job", because of the setting of allowed actions of GitHub (the fact repo.allowed-actions, which the quality rule allowed-actions reads): GitHub does not start a run of a workflow that has a uses, or that calls a reusable workflow that has a uses, that the setting does not allow, and fails a job before any step of the job runs when a step of a composite action that the job runs has a uses that the setting does not allow, or when the setting requires a full commit SHA and a step names an action by a tag or a branch. The harm that the finding reports happens only when GitHub runs the workflow or the job, and the rule does not read repo.allowed-actions. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.
- **`fork-pull-request`**: A job that runs only for a pull request from a fork (pull_request, pull_request_review or pull_request_review_comment, with an if that compares github.event.pull_request.head.repo.fork with true, or github.event.pull_request.head.repo.full_name with github.repository), in a repository that is not a fork, in a run of the linter that adds variables-writer or secrets-writer: the rule reads each value of vars and secrets as a value that the attacker writes in every workflow run of the event; the workflow run for a pull request from a fork has no secret except GITHUB_TOKEN, and the GITHUB_TOKEN of such a workflow run only reads, unless the settings of a private repository send secrets, or a GITHUB_TOKEN with write access, to the workflow runs for pull requests from forks (the facts repo.fork-pr-secrets and repo.fork-pr-write-tokens), and the attacker who writes a variable or a secret gets nothing from the job that the author of the pull request does not get from the code of the pull request. A job with no such if, in a repository where every pull request comes from a fork, is a false positive in the same way. The linter reads a workflow run for a pull request from a fork and a workflow run for a pull request from a branch of the repository in the same way. A fix: the linter splits the workflow runs of the three events into the runs for a pull request from a fork and the runs for a pull request from a branch of the repository, reads the comparisons of the if with the fork in each, and counts a run for a pull request from a fork only when the facts repo.fork-pr-secrets or repo.fork-pr-write-tokens say that the run gets secrets or a GITHUB_TOKEN with write access. A job with no such if keeps the runs for a pull request from a branch of the repository, and the finding stays. A fact of the rulesets of the repository (a ruleset with the rule Restrict creations on every branch and no actor that may bypass the ruleset) could say that no new branch, and so no pull request from a new branch, can be made, and remove a part of the false positives of a job with no such if; the actors that may bypass a ruleset, the branches made before the ruleset and the names of branches outside the patterns of the ruleset remain. The fix is not observed on GitHub. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`, `fact`; reported when adding `variables-writer`, `secrets-writer`.

{{< /details >}}

## Inspect this rule

With `sisakulint` on `PATH`:

```bash
sisakulint --explain request-forgery
sisakulint --root . --rule request-forgery --format json
sisakulint --examples=request-forgery --html request-forgery-examples.html
```

The first command prints the complete rule contract. The second runs only this rule on the current repository. The third renders the release’s embedded examples using each example’s own fact answers. When a repository fact is needed, supply `--repo owner/name` together with appropriate `--facts`, `--fact`, or `--online` options.

## Migration from older rule IDs

Earlier releases used `request-forgery-critical`, `request-forgery-medium` for checks now covered wholly or partly by this rule. Those legacy IDs are not selectable in the documented registry. See the [published migration mapping](https://github.com/gh-intel/sisakulint/blob/v0.5.0/MIGRATION.md#6-rule-names-and-the-rules-that-run).

## Sources

- [Rule declaration and implementation, v0.5.0](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/requestforgery.go).
- [Released finding fixtures](https://github.com/gh-intel/sisakulint/tree/v0.5.0/actions/rules/examples/true-positive/request-forgery).
- [Released counterexample fixtures](https://github.com/gh-intel/sisakulint/tree/v0.5.0/actions/rules/examples/true-negative/request-forgery).
- [Registry contract](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/lint/schema/registry-v0.json) and [rule selection](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/lint/defaultrun.go).
- [CLI and report behavior](https://github.com/gh-intel/sisakulint/blob/v0.5.0/README.md).
