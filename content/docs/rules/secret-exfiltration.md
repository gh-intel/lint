---
title: "secret-exfiltration"
weight: 32
---

# `secret-exfiltration`

**Security rule**

A request of the workflow is configured to carry a secret or the job's token to a named destination. The finding depends on whether that destination is trusted with that secret. Unless another condition rules it out, an unanswered request.destination-trusted fact leaves it conditional; a true answer suppresses it. A false answer can confirm the finding when its other conditions also hold.

This page follows the [Rule declaration](https://github.com/gh-intel/sisakulint/blob/v0.4.5/actions/rules/secretexfiltration.go) and its released registry. [All current rules and reference version]({{< ref "docs/rules/_index.md" >}}).

<!-- sisakulint-rule-lesson:start -->

**Version note:** The released rule metadata still contains older assumption wording. This page describes the [v0.4.5 resolver](https://github.com/gh-intel/sisakulint/blob/v0.4.5/actions/cli/facts.go#L19) and [the condition the rule actually builds](https://github.com/gh-intel/sisakulint/blob/v0.4.5/actions/rules/secretexfiltration.go#L75): unanswered facts remain unknown. The summary and fork-pull-request explanation below reflect those conditions.

## Understand the problem

Some requests intentionally carry a secret to an external service. Whether that is acceptable depends on the pairing of the particular secret and the destination. A host that is trusted with one API key is not automatically entitled to a deployment token or every secret in the repository.

### Follow the example

The example uploads a file to VirusTotal and sends `API_KEY` in a header. The request is visible in the workflow, but the source does not establish whether that key is intended for that service. With no trust answer, the rule leaves the finding conditional. This is a request for a trust decision, not a declaration that the service is malicious.

The following YAML is an analysis example adapted from the released fixtures. Its action references, sample files, and supplied facts illustrate the rule; they are not a deployment recipe.

```yaml
on: push
jobs:
  j:
    runs-on: ubuntu-latest
    steps:
      - shell: bash
        env:
          API_KEY: ${{ secrets.API_KEY }}
        run: |
          curl -fsS -H "x-apikey: $API_KEY" https://www.virustotal.com/api/v3/files -F file=@dist/app.zip
```

### Change the relevant boundary

Verify the secret's purpose, then record the relevant `request.destination-trusted` fact, or remove the secret from the request if the pairing is not approved. The comparison illustrates a special boundary: a request to the GitHub API does not give GitHub a secret it did not already hold. It is not a suggestion to redirect a working service integration to an unrelated endpoint.

```yaml
on: push
jobs:
  j:
    runs-on: ubuntu-latest
    steps:
      - shell: bash
        env:
          API_KEY: ${{ secrets.API_KEY }}
        run: |
          curl -fsS -H "Authorization: Bearer $API_KEY" "$GITHUB_API_URL/repos/o/r/releases"
```

### Read the result in context

An unanswered fact stays unknown. A true destination-trust answer suppresses the modeled finding; a false answer can confirm it when the other conditions hold. Fork-secret availability and other execution conditions still matter. This rule is neither a network monitor nor proof that a live server will keep a credential confidential.

| Input | Selected-rule result | Exit status |
|---|---|---|
| Problem example | `secret-exfiltration.untrusted-destination` (1 conditional) | `2` |
| Comparison example | No finding from this selected rule | `0` |

These results were reproduced with the official **v0.4.5** binary, selecting only this rule and using the corresponding fixture facts. No workflow command was executed. A zero result for the comparison is scoped to this rule and these facts; other rules can still report findings. Quality findings do not set security exit bits.

Unanswered facts in the problem example: `request.destination-trusted`. The result table keeps the uncertainty instead of assuming those answers.

[Problem source](https://github.com/gh-intel/sisakulint/blob/v0.4.5/actions/rules/examples/true-positive/secret-exfiltration/untrusted-destination.yml) · [Problem facts](https://github.com/gh-intel/sisakulint/blob/v0.4.5/actions/rules/examples/true-positive/secret-exfiltration/untrusted-destination.facts.json) · [Comparison source](https://github.com/gh-intel/sisakulint/blob/v0.4.5/actions/rules/examples/true-negative/secret-exfiltration/untrusted-destination.github.yml) · [Comparison facts](https://github.com/gh-intel/sisakulint/blob/v0.4.5/actions/rules/examples/true-negative/secret-exfiltration/untrusted-destination.github.facts.json). The sources retain the fixture authors’ situation and expected-behavior notes. The displayed comparisons include focused editorial changes where a test counterexample alone would not provide a useful remedy.

To inspect the problem fixture, save its source and fact file in one directory and run:

```bash
sisakulint --root . --rule secret-exfiltration \
  --facts untrusted-destination.facts.json \
  untrusted-destination.yml
```

### Detection condition

The registry's message template under [Findings and remedies](#findings-and-remedies) keeps the older file-of-facts-only wording, which is reported upstream as [sisakulint#1037](https://github.com/gh-intel/sisakulint/issues/1037). The condition below describes v0.4.5 behavior.

**Detection condition:** A modeled request carries a named secret or the job's token, and request.destination-trusted for that secret and destination equals false. For a non-GITHUB_TOKEN secret in a fork-only pull-request job, repo.fork-pr-secrets must also equal true. If no other condition rules the finding out, unanswered required facts leave this condition unresolved and the finding conditional.

### Verified fact behavior

The [released fork-pull-request fixture](https://github.com/gh-intel/sisakulint/blob/v0.4.5/actions/rules/examples/false-positive/secret-exfiltration/fork-pull-request.yml) was run with the official v0.4.5 and v0.4.2 binaries and only `--rule secret-exfiltration`. Both gave the same results for its `DEPLOY_TOKEN` and destination pair:

| Destination trusted | Fork-run secrets | Result | Exit code |
|---|---|---|---|
| Unknown | Unknown | `conditional` | `2` |
| Unknown | `false` | No finding | `0` |
| `false` | `true` | `confirmed` | `1` |
| `true` | Unknown | No finding | `0` |

The fact answers in these rows were supplied with `--fact`. This table describes that fixture, not a promise that every workflow has only those two conditions.

**Related checks:** [request-forgery]({{< ref "docs/rules/request-forgery.md" >}}) · [secret-exposure]({{< ref "docs/rules/secret-exposure.md" >}}) · [secret-in-log]({{< ref "docs/rules/secret-in-log.md" >}}).

<!-- sisakulint-rule-lesson:end -->

## Scope and selection

| Property | Behavior |
|---|---|
| Rule ID | `secret-exfiltration` |
| Inputs | workflow files, action metadata files (`action.yml` / `action.yaml`) |
| Default selection | `always` |
| Maximum severity | `medium`; individual finding kinds are listed below |

Runs in the default selection unless `--skip-rule` excludes it.

Severity belongs to the finding kind. Certainty is separate: a finding can be `confirmed` or depend on an unanswered fact (`conditional`); a place that the rule cannot decide is reported as `inconclusive`. See [reading results]({{< ref "docs/rules/_index.md" >}}#reading-results).

**Expected state:** Every destination that receives a secret is the service that the secret is for. Record trust for each secret and destination pair with request.destination-trusted, using --fact or a file passed with --facts (including configuration-file entries).

## Findings and remedies

The detection text below is the release registry’s template. Braced names stand for report arguments; it is not an example of scan output.

### `secret-exfiltration.untrusted-destination`

**Severity:** `medium`.

```text
{command} sends {secret} to {destination}, and no file of facts says to trust {destination} with {secret}
```

**Consequence:** Whoever runs the server of the destination, or takes the server over (a breached vendor, or whoever registers a lapsed domain), receives the secret or the job's token and can use the secret or the token as the job would.

**Remedy:** If the destination is the service that the secret is for, answer true for the pair of the secret (GITHUB_TOKEN for the job's token) and the destination, with --fact 'request.destination-trusted[secret=API_KEY,destination=api.example.com]=true' or the same query in a file of facts given with --facts; if the destination is not, remove the secret from the request.

**Facts used by this finding kind:** `request.destination-trusted`, `repo.fork-pr-secrets`.

[Finding fixture](https://github.com/gh-intel/sisakulint/blob/v0.4.5/actions/rules/examples/true-positive/secret-exfiltration/untrusted-destination.yml) · [Counterexample fixture](https://github.com/gh-intel/sisakulint/blob/v0.4.5/actions/rules/examples/true-negative/secret-exfiltration/untrusted-destination.subshell-assignment.yml).

## Automatic fixes

This rule declares **no automatic fix**. Follow the remedy for the finding and review the workflow’s behavior after changing it.

## Coverage and uncertainty

These declarations are part of the rule, not exceptions to ignore. An undetected form produces no finding of the stated kind. An inconclusive result identifies a place the analysis could not decide. A false-positive form describes a known case where the reported consequence does not occur.

### Undetected forms

The registry explains why each form does not produce the finding kinds listed. `no-added-gain` concerns this rule’s threat; it is not a general safe-workflow verdict. Forms marked `todo` or `limitation` can still have the reported consequence.

{{< details "19 declared undetected forms" >}}

- **`split-env-name`** — A variable named by the part of a key of env before the first =, such as A for the key A=B, which the runner sets to the rest of the key, =, and the value (in a step in a job's container, to the rest of the key alone): the rule reads a variable of env by a key equal to the name of the variable. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`secret-input`** — A secret that a step of an action reads by inputs.&lt;name&gt;, either because a caller among the files that the linter reads gives the secret under with:, or because the default of inputs.&lt;name&gt; is ${{ github.token }}: the rule does not follow the value under with: into inputs.&lt;name&gt; and does not read the default of inputs.&lt;name&gt;; when no caller of the action is among the files that the linter reads, whether inputs.&lt;name&gt; holds a secret is not known. Applies to all finding kinds of this rule. Registry status: `todo`; requires `repo-file`.
- **`attacker-destination`** — A request whose host an attacker's value may decide, or whose control is not analyzed. Applies to all finding kinds of this rule. Registry status: `other-rule`.
- **`whole-secrets`** — The whole secrets context in a request (toJSON(secrets)): the fact names one secret. Applies to all finding kinds of this rule. Registry status: `other-rule`.
- **`other-command`** — A request sent by a command other than curl, wget and gh api: httpie, nc, dig, a script of python or node. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`action-request`** — A secret an action sends where its with or its code says, such as an upload of a coverage report. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.
- **`file`** — A secret that reaches the request through a file. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`config-file`** — A credential from a file curl reads: -K, the default .curlrc, --netrc. Applies to all finding kinds of this rule. Registry status: `limitation`; decided by `run-time`.
- **`unwalked-place`** — A command in a place the rule does not walk: the commands of an arm of case, $( ) in the words of case. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`proxy`** — A secret sent to a proxy, such as with -U or --proxy-user of curl: the rule reads the destination of the request, not its proxy. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`other-shell`** — A run of pwsh, cmd or python, and a run whose shell the rule cannot determine to be bash or sh: a shell: value whose command is not bash or sh, such as pwsh -File {0}; a shell: value of bash or sh with an option that the rule does not read, such as bash -c 'make' {0}, bash -v {0} or bash -O extglob {0}; a shell: value that names bash or sh by a path, such as /usr/bin/bash -e {0}, on a runner where the rule does not know that the path exists (any runner other than one whose runs-on is a single label that starts with ubuntu-, or with macos- for /bin/bash and /bin/sh) or in a step of a composite action; a shell: that is an expression; or a step without shell: whose job and workflow have no defaults.run.shell and whose job has a runs-on that is not a single label that starts with ubuntu-, macos- or windows-, such as self-hosted or an expression: the rule reads the runs of bash and sh only. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`lastpipe-not-literal`** — An assignment or an exec in the last command of a pipeline after a shopt -s lastpipe whose option name the script does not write as a literal word (shopt -s "$o"): bash runs the last command of the pipeline in the shell that runs the pipeline, so the assignment or the exec stays after the pipeline, and the rule reads the last command as a command in a subshell. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`name-not-literal`** — An assignment whose variable name the script does not write as a literal word, and whose name n does not hold one literal name on every path to it (n=$(printf key); declare "$n=$X"; or read -r "$n"): bash assigns the word after = (with declare) or the line that read reads (with read) to the variable whose name is the value of n, and the rule does not read the assignment. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`recursive-unset-local`** — A variable that a shell function unsets inside a recursive call of a function, where a function between the two calls made the variable local (f() { if [ -z "$inner" ]; then inner=1; h; else g; fi; }; h() { s=x; local s=y; f; }; g() { unset s; }): bash takes away the local of the nearest calling function that made the variable local, and the variable then holds the value from before the nearest calling function made the variable local; the rule reads the recursive call where the first call of the function runs, without the calls in between, and does not read the value that the unset reveals. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`unset-caller-local`** — A variable that a shell function unsets after a calling function made the variable local, when an assignment to the variable or a second unset of the variable follows the unset (s=x; reset() { unset s; }; point() { local s=y; reset; s=z; }; point): bash takes away the local of the calling function, so that the assignment after the unset sets the variable outside the calling function, and a second unset takes away the local of the next calling function or unsets the variable outside the functions; the rule keeps the local of the calling function after the unset, gives the variable back the value from before the calling function made the variable local when the calling function returns, and reads the second unset as the first unset. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`several-destination-values`** — A request whose host comes from a variable that copies another variable that more than one assignment of the script may set before the copy (if c; then A=https://hooks.example.com; else A=https://api.github.com; fi; U=$A; curl -H "x-apikey: $KEY" "$U/x"): the rule judges each assignment of U that reaches the request, but reads the value of A in U=$A from the assignment of A that comes last in the text of the script, and does not judge the hosts of the other assignments of A. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`destination-value-limit`** — A request whose host comes from a variable that more than 8 assignments of the script may set before the request (an if with 11 arms, the 8th of which sets U=https://hooks.example.com): the rule judges the host of the assignment that comes last in the text of the script and of 7 others, and does not judge the hosts of the rest. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`several-destination-variables`** — A request whose destination word reads two or more variables that more than one assignment of the script each may set before the request (if c; then A=hooks; B=example.com; else A=api; B=github.com; fi; curl -H "x-apikey: $KEY" "https://$A.$B/x"): a run may set the variables together, so the rule does not combine their values, and reads each variable from its assignment that comes last in the text of the script. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`remote-callee`** — A job or a step inside a reusable workflow of another repository (uses: owner/repo/.github/workflows/&lt;file&gt;@&lt;ref&gt;) whose content the fact workflow.definition does not give. For every rule: a run that does not ask the fact (a run without --online and without the answer in --facts). For a quality rule, also: a run where the linter asked the fact and got no answer (an answer of unknown: the GitHub API did not give the file), and a call deeper than the 3 levels of reusable workflows that the linter reads, for which the linter does not ask the fact. The rule reads a reusable workflow of another repository only from the answer of workflow.definition. For a rule that is not a quality rule (a rule with a threat), the last two forms are the inconclusive kind remote-callee-unknown, not this form. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.

{{< /details >}}

### Inconclusive results

These places are surfaced as inconclusive. Review the place; when the declared uncertainty concerns an external fact, supplying it may resolve the result. `--accept` records a reviewed inconclusive result.

{{< details "3 declared inconclusive results" >}}

- **`destination-unknown`** — A request that carries a secret to a destination whose host has no name a file of facts can answer for: the output of $( ), a value the script builds, the response of an API. Registry status: `limitation`; decided by `run-time`.
- **`call-body-unknown`** — A call of a function after the rule has read the bodies of the functions at 4,096 calls in the script, such as a call after a chain of functions in which each function calls the next function twice (f1() { f0; f0; }; ... f13() { f12; f12; }; f13; w): the rule does not read the bodies of the functions at the calls past the 4,096 calls, so the rule does not decide the assignments, the writes, the prints and the requests in the bodies of the functions at the calls past the 4,096 calls. Registry status: `todo`; requires `same-file`.
- **`remote-callee-unknown`** — A job that calls a reusable workflow of another repository, when the linter asked the fact workflow.definition for the reusable workflow and got no answer (the token that the linter uses cannot read the file, the file is larger than the limit, or the linter has used up the requests it may send to the GitHub API), or when the call is deeper than the 3 levels of reusable workflows that the linter reads, for which the linter does not ask the fact: the rule does not read the jobs and the steps of the reusable workflow. Registry status: `todo`; requires `fact`.

{{< /details >}}

### Known false-positive forms

A fact listed for a form can remove that finding when the answer rules out its consequence.

{{< details "5 declared known false-positive forms" >}}

- **`branch-not-run`** — An assignment in a branch of if, after &amp;&amp; or ||, in the body of a loop, or in the body of a function called there, that bash does not run (if false; then s=$KEY; fi): the rule does not read the value of a condition, so the rule reads the assignment as one that may run, and reads the variable as one that may hold the value of the assignment. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`trusted-destination`** — A destination that is the service the secret is for, such as an API key sent to the API that issued the key. Applies to all finding kinds of this rule. Facts that can resolve this form: `request.destination-trusted` (the answer `true` removes the finding).
- **`fork-pull-request`** — A job that runs only for a pull request from a fork (pull_request, pull_request_review or pull_request_review_comment, with a fork-only if condition), in a base repository that is not a fork, can send a secret other than GITHUB_TOKEN only when repository settings supply that secret to the run. The finding therefore requires both repo.fork-pr-secrets=true and request.destination-trusted=false for the secret and destination pair. If a required fact is unanswered and neither condition is disproved, the finding is conditional. Answering repo.fork-pr-secrets=false suppresses the finding for that non-GITHUB_TOKEN secret; the token of the job does not require the fork-secret condition. Applies to all finding kinds of this rule. Facts that can resolve this form: `repo.fork-pr-secrets` (the answer `false` removes the finding).
- **`job-listener`** — A destination on the runner itself or in the job's network that only the job listens on, such as a server the job starts, on a runner that is not known to be GitHub's. Applies to all finding kinds of this rule. Facts that can resolve this form: `request.destination-trusted` (the answer `true` removes the finding).
- **`actions-not-allowed`** — A workflow whose run GitHub does not start, or a job that GitHub fails in the step "Set up job", because of the setting of allowed actions of GitHub (the fact repo.allowed-actions, which the quality rule allowed-actions reads): GitHub does not start a run of a workflow that has a uses, or that calls a reusable workflow that has a uses, that the setting does not allow, and fails a job before any step of the job runs when a step of a composite action that the job runs has a uses that the setting does not allow, or when the setting requires a full commit SHA and a step names an action by a tag or a branch. The harm that the finding reports happens only when GitHub runs the workflow or the job, and the rule does not read repo.allowed-actions. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.

{{< /details >}}

## Inspect this rule

With `sisakulint` on `PATH`:

```bash
sisakulint --explain secret-exfiltration
sisakulint --root . --rule secret-exfiltration --format json
sisakulint --examples=secret-exfiltration --html secret-exfiltration-examples.html
```

The first command prints the complete rule contract. The second runs only this rule on the current repository. The third renders the release’s embedded examples using each example’s own fact answers. When a repository fact is needed, supply `--repo owner/name` together with appropriate `--facts`, `--fact`, or `--online` options.

## Sources

- [Rule declaration and implementation, v0.4.5](https://github.com/gh-intel/sisakulint/blob/v0.4.5/actions/rules/secretexfiltration.go).
- [Released finding fixtures](https://github.com/gh-intel/sisakulint/tree/v0.4.5/actions/rules/examples/true-positive/secret-exfiltration).
- [Released counterexample fixtures](https://github.com/gh-intel/sisakulint/tree/v0.4.5/actions/rules/examples/true-negative/secret-exfiltration).
- [Registry contract](https://github.com/gh-intel/sisakulint/blob/v0.4.5/actions/lint/schema/registry-v0.json) and [rule selection](https://github.com/gh-intel/sisakulint/blob/v0.4.5/actions/lint/defaultrun.go).
- [CLI and report behavior](https://github.com/gh-intel/sisakulint/blob/v0.4.5/README.md).
