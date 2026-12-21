---
title: "code-injection"
weight: 21
---

# `code-injection`

**Security rule**

A value an attacker controls is written by ${{ }} into a run script or the script of actions/github-script, where it runs as code; or the script of a run of bash passes such a value, through a variable of env, to a command or a place that reads the value as code.

This page follows the [Rule declaration](https://github.com/gh-intel/sisakulint/blob/v0.4.5/actions/rules/codeinjection.go) and its released registry. [All current rules and reference version]({{< ref "docs/rules/_index.md" >}}).

<!-- sisakulint-rule-lesson:start -->

## Understand the problem

GitHub expands `${{ }}` expressions before the runner gives a `run:` script to its shell. If an expression supplies attacker-controlled text, that text becomes part of the program being parsed. YAML quoting and a pair of shell quotes around the expression do not preserve the original boundary: a quote or a line break in the inserted value ends the quoted text, and inside double quotes the shell still runs a `$(...)` or backtick command substitution in the value.

### Follow the example

Anyone who can open an issue can choose its title in the event modeled here. A title such as `"; echo PWNED; echo "` changes `echo "${{ github.event.issue.title }}"` into three shell commands. This harmless marker illustrates parsing; the linter detects the source-to-code relationship without executing the title.

The following YAML is an analysis example adapted from the released fixtures. Its action references, sample files, and supplied facts illustrate the rule; they are not a deployment recipe.

```yaml
on:
  issues:
    types: [opened]
jobs:
  a:
    runs-on: ubuntu-latest
    steps:
      - run: echo "${{ github.event.issue.title }}"
```

{{< mermaid >}}
flowchart TD
  A["Issue title"] --> B["Expression expansion"]
  B --> C["Generated shell program"]
  C --> D["Shell parses attacker text"]
  A --> E["Environment variable as quoted data"]
{{< /mermaid >}}

### Change the relevant boundary

Put the title in `env` and read the variable as a quoted argument. The shell parses the fixed script before expanding the variable, so a quote or `$(...)` inside the variable remains data. Prefer a data-taking command such as `printf '%s\n' "$TITLE"`. Quoting still matters for word splitting and globbing, but ordinary expansion does not recursively execute command-substitution text contained in a variable.

```yaml
on:
  issues:
    types: [opened]
jobs:
  a:
    runs-on: ubuntu-latest
    steps:
      - run: echo "${ISSUE_TITLE}"
        env:
          ISSUE_TITLE: ${{ github.event.issue.title }}
```

### Read the result in context

Moving a value to `env` is insufficient if the script later passes it to `eval`, a shell's `-c` code argument, an interpreter, an executable command position, or another code-reading operation. Also check whether the receiving command treats a quoted value as an option. Step and job outputs whose producers cannot be resolved may produce inconclusive results; the engine does not trace arbitrary producer programs completely.

| Input | Selected-rule result | Exit status |
|---|---|---|
| Problem example | `code-injection.controlled` (1 confirmed) | `1` |
| Comparison example | No finding from this selected rule | `0` |

These results were reproduced with the official **v0.4.5** binary, selecting only this rule and using the corresponding fixture facts. No workflow command was executed. A zero result for the comparison is scoped to this rule and these facts; other rules can still report findings. Quality findings do not set security exit bits.

[Problem source](https://github.com/gh-intel/sisakulint/blob/v0.4.5/actions/rules/examples/true-positive/code-injection/controlled.yml) · [Problem facts](https://github.com/gh-intel/sisakulint/blob/v0.4.5/actions/rules/examples/true-positive/code-injection/controlled.facts.json) · [Comparison source](https://github.com/gh-intel/sisakulint/blob/v0.4.5/actions/rules/examples/true-negative/code-injection/controlled.yml) · [Comparison facts](https://github.com/gh-intel/sisakulint/blob/v0.4.5/actions/rules/examples/true-negative/code-injection/controlled.facts.json). The sources retain the fixture authors’ situation and expected-behavior notes. The displayed comparisons include focused editorial changes where a test counterexample alone would not provide a useful remedy.

To inspect the problem fixture, save its source and fact file in one directory and run:

```bash
sisakulint --root . --rule code-injection \
  --facts controlled.facts.json \
  controlled.yml
```

**Related checks:** [argument-injection]({{< ref "docs/rules/argument-injection.md" >}}) · [envvar-injection]({{< ref "docs/rules/envvar-injection.md" >}}) · [output-clobbering]({{< ref "docs/rules/output-clobbering.md" >}}) · [ai-action-prompt-injection]({{< ref "docs/rules/ai-action-prompt-injection.md" >}}).

<!-- sisakulint-rule-lesson:end -->

## Scope and selection

| Property | Behavior |
|---|---|
| Rule ID | `code-injection` |
| Inputs | workflow files, action metadata files (`action.yml` / `action.yaml`) |
| Default selection | `always` |
| Maximum severity | `critical`; individual finding kinds are listed below |

Runs in the default selection unless `--skip-rule` excludes it.

Severity belongs to the finding kind. Certainty is separate: a finding can be `confirmed` or depend on an unanswered fact (`conditional`); a place that the rule cannot decide is reported as `inconclusive`. See [reading results]({{< ref "docs/rules/_index.md" >}}#reading-results).

**Expected state:** No value an attacker controls is written by ${{ }} into such a script where it runs as code, and no script passes such a value, through a variable of env, to a command or a place that reads the value as code.

## Findings and remedies

The detection text below is the release registry’s template. Braced names stand for report arguments; it is not an example of scan output.

### `code-injection.controlled`

**Severity:** `critical`.

```text
{expr_ref} is written into {sink_kind} by ${{ }}, and an attacker controls it on {controlled_on}
```

**Consequence:** The value becomes code.

**Remedy:** Pass it through env and read the variable.

**Facts used by this finding kind:** `repo.pull-request-target-allowed`, `repo.fork-pr-app-checks`, `repo.merge-commit-app-checks`.

[Finding fixture](https://github.com/gh-intel/sisakulint/blob/v0.4.5/actions/rules/examples/true-positive/code-injection/controlled.yml) · [Counterexample fixture](https://github.com/gh-intel/sisakulint/blob/v0.4.5/actions/rules/examples/true-negative/code-injection/controlled.yml).

### `code-injection.env-variable`

**Severity:** `critical`.

```text
the script of the step (run:) passes the value of the variable {variable} to {code_reading}, and the value of the variable comes from {expr_ref}, which an attacker controls on {controlled_on}
```

**Consequence:** The value becomes code.

**Remedy:** Do not pass the variable to eval (eval "..."), to the code that a shell or an interpreter takes after -c (bash -c "...", python3 -c "..."), to the command name at the start of a command ($VAR arg), to the input of a shell (| bash) or to arithmetic ($(( ... )), [[ ... -eq ... ]]); pass the variable only as an argument of a command that reads the argument as data, such as printf '%s\n' "$VAR". Keep the variable inside double quotes there: without the quotes the value stays data, but bash splits the value into words and expands * and ?

**Facts used by this finding kind:** `repo.pull-request-target-allowed`, `repo.fork-pr-app-checks`, `repo.merge-commit-app-checks`.

[Finding fixture](https://github.com/gh-intel/sisakulint/blob/v0.4.5/actions/rules/examples/true-positive/code-injection/env-variable.yml) · [Counterexample fixture](https://github.com/gh-intel/sisakulint/blob/v0.4.5/actions/rules/examples/true-negative/code-injection/env-variable.yml).

### `code-injection.env-variable-wiki`

**Severity:** `critical`.

```text
the script of the step (run:) passes the value of the variable {variable} to {code_reading}, and the value of the variable comes from {expr_ref}, which an attacker controls on gollum
```

**Consequence:** The value becomes code.

**Remedy:** Do not pass the variable to eval (eval "..."), to the code that a shell or an interpreter takes after -c (bash -c "...", python3 -c "..."), to the command name at the start of a command ($VAR arg), to the input of a shell (| bash) or to arithmetic ($(( ... )), [[ ... -eq ... ]]); pass the variable only as an argument of a command that reads the argument as data, such as printf '%s\n' "$VAR". Keep the variable inside double quotes there: without the quotes the value stays data, but bash splits the value into words and expands * and ?

**Facts used by this finding kind:** `repo.wiki-open`.

[Finding fixture](https://github.com/gh-intel/sisakulint/blob/v0.4.5/actions/rules/examples/true-positive/code-injection/env-variable-wiki.yml) · [Counterexample fixture](https://github.com/gh-intel/sisakulint/blob/v0.4.5/actions/rules/examples/true-negative/code-injection/env-variable-wiki.yml).

### `code-injection.wiki`

**Severity:** `critical`.

```text
{expr_ref} is written into {sink_kind} by ${{ }}, and an attacker controls it on gollum
```

**Consequence:** The value becomes code.

**Remedy:** Pass it through env and read the variable.

**Facts used by this finding kind:** `repo.wiki-open`.

[Finding fixture](https://github.com/gh-intel/sisakulint/blob/v0.4.5/actions/rules/examples/true-positive/code-injection/wiki.yml) · [Counterexample fixture](https://github.com/gh-intel/sisakulint/blob/v0.4.5/actions/rules/examples/true-negative/code-injection/wiki.yml).

## Automatic fixes

Fix availability is decided for each finding. A declared fix can still be unavailable when the required facts or a supported edit are missing; the report then explains `no_fix`.

| Fix kind | Safety | Change |
|---|---|---|
| `env-var` | `review` | Move the expressions into the env of the step, and read the variables where they were, quoted as the shell needs (bash and sh). |
| `env-var-review` | `review` | For a script (code-injection): move the expressions into the env of the step and read them as "${NAME}" where they were unquoted (bash and sh), as $env:NAME (pwsh) or as process.env.NAME (github-script); for a value written to a file command (envvar-injection, output-clobbering): take the line breaks out of what is written to $GITHUB_ENV or $GITHUB_OUTPUT, or make the delimiter of name&lt;&lt;DELIM random. |

`--fix` selects only `safe` fixes. `--fix=review` includes fixes that require a person to review the side effects. Use `--dry-run` to inspect a diff before writing files.

**`env-var` possible side effects:**

- `value-not-read-as-script`: The value of the ${{ }} expression is no longer parsed by the program that reads the script (the shell, or the JavaScript runtime of actions/github-script) as part of the script text: characters of the value that the program interpreted before the fix (such as $, \`, \, double quotes and line breaks) are taken as plain characters, and a workflow that relied on the program interpreting those characters runs differently.

**`env-var-review` possible side effects:**

- `unquoted-one-word`: An unquoted place becomes one word: a value with blanks is no longer read as several words, and outside [[ ]] is no longer globbed.
- `pattern-literal`: On the right of ==, =, != or =~ inside [[ ]], the value is compared as a string, not matched as a pattern or a regular expression.
- `pwsh-unchecked`: The rule does not read the quoting of pwsh, so how $env:NAME is read at that place is not checked.
- `github-script-unchecked`: The rule does not read the JavaScript of github-script, so how process.env.NAME is read at that place is not checked.
- `line-breaks-removed`: The line breaks of a value written to $GITHUB_ENV or $GITHUB_OUTPUT are taken out, which changes a value that had them.
- `random-delimiter`: The random delimiter is made with od and /dev/urandom; in a container without them the step fails.
- `value-not-read-as-script`: The value of the ${{ }} expression is no longer parsed by the program that reads the script (the shell, or the JavaScript runtime of actions/github-script) as part of the script text: characters of the value that the program interpreted before the fix (such as $, \`, \, double quotes and line breaks) are taken as plain characters, and a workflow that relied on the program interpreting those characters runs differently.

The classification is the release’s fix contract. It does not certify every possible workflow behavior or the contents of a called dependency. See the [fix engine](https://github.com/gh-intel/sisakulint/blob/v0.4.5/actions/lint/apply.go).

## Coverage and uncertainty

These declarations are part of the rule, not exceptions to ignore. An undetected form produces no finding of the stated kind. An inconclusive result identifies a place the analysis could not decide. A false-positive form describes a known case where the reported consequence does not occur.

### Undetected forms

The registry explains why each form does not produce the finding kinds listed. `no-added-gain` concerns this rule’s threat; it is not a general safe-workflow verdict. Forms marked `todo` or `limitation` can still have the reported consequence.

{{< details "41 declared undetected forms" >}}

- **`wiki-summary`** — The summary of a wiki page (github.event.pages[*].summary) in a job that runs on gollum: the rule reads the summary as a value that nobody writes. The gollum payloads that the authors of the linter saw had a null summary each time: for pages made and edited on the web interface of GitHub and pushed by git, an edit message on the web interface and a commit message of git did not go into the summary. The authors saw only pages that the owner of a public repository made and edited, and did not try an edit by an account with no role in the repository. Applies to all finding kinds of this rule. Registry status: `limitation`; decided by `run-time`.
- **`fork-review`** — A job on pull_request_review or pull_request_review_comment that runs only for a pull request from a fork, such as a job whose if: condition is github.event.pull_request.head.repo.full_name != github.repository: the run of a review that the attacker writes on the pull request of another person from a fork has the secrets of the repository or a token that writes only where a private repository gives secrets or a token that writes to the runs of pull requests from forks (repo.fork-pr-secrets, repo.fork-pr-write-tokens). The rule does not read the facts repo.fork-pr-secrets and repo.fork-pr-write-tokens for the runs of a review, and does not count the run of a review of a pull request from a fork as a run of the attacker. When the attacker opened the pull request from a fork, a review of that pull request gives the attacker nothing more than the pull request itself gives: the run takes the workflow of the merge commit of the pull request (GitHub's documentation gives refs/pull/&lt;n&gt;/merge as the ref of the run of a review), and the attacker can change that workflow in the pull request. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.
- **`if-compared`** — A value that an if compares with strings that the workflow writes in the if (strings compared by == with the value and joined by ||, or the strings of contains(fromJSON('[...]'), value)), where each string has only ASCII letters, digits, spaces, -, _, . and /, does not start with -, and has no - right after a space. The if of the job limits the value in every step of the job, and the if of a step with a run: script limits the value in that step only. In those steps the value equals one of the strings when the case of the letters is ignored, so the rule does not report the value. The attacker still chooses the case of each letter of the value. GitHub's server, which evaluates the if of a job, also takes the Kelvin sign as equal to the letter k and the long s as equal to the letter s; the runner, which evaluates the if of a step, takes the Kelvin sign as equal to the letter k. Where the case of a letter changes what the value names, such as a command, a variable, a file on a file system that tells names apart by their case (the default file system of a Linux runner), a host or a tool, the choice of the case can cause harm. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`if`** — An expression in an if: the runner evaluates it, and no shell or JavaScript reads it. Applies to all finding kinds of this rule. Registry status: `no-added-gain`.
- **`env-value`** — An expression in a value of env, whose variable a run of bash or sh reads only where the value stays data: inside double quotes, or outside quotes, as an argument of a command that reads the argument as data (echo "$TITLE"); in an assignment; in the body of a heredoc that a command reads as data; or no script reads the variable. bash expands the variable after bash parses the script, and the command reads the value as text. The rule reports the variable where bash, or a program, reads the value as code (code-injection.env-variable). This undetected form is only for a value that no command writes into a file that a later command or step runs as code; a value written into such a file is the undetected form written-file. Applies to all finding kinds of this rule. Registry status: `no-added-gain`.
- **`env-variable-command-name`** — A variable of env inside quotes as the command word of a run of bash ("$TOOL" --version): the value names the program that runs, with the arguments that the script writes. Whether an attacker can cause harm by naming a program that the runner has was not checked. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`env-variable-source`** — A variable of env as the file name of source or . in a run of bash (source "$FILE"): the value names the file whose text runs as code. The rule reads the commands source and . (dot) only where the file name is the literal text /dev/stdin, and the value of the variable comes in as the input (code-input); whether an attacker can name a file that holds code on the runner was not checked. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`env-variable-nested`** — A variable of env at a place of a run of bash that the rule does not follow: the old arithmetic expansion $[ ], the patterns and the commands of each clause of case, a heredoc that starts inside $( ), a heredoc that the script leaves open until the end of the script and whose body a command runs as code (bash &lt;&lt;EOS with no closing EOS line: bash passes the rest of the script to that command as the body of the heredoc); and the script that another shell reads from the body of a heredoc whose delimiter is quoted, or from code after -c that the rule does not read as a script of its own, where that shell expands the variable: code that is not one word in single quotes (bash -c 'eval "$V"'"x"), the code of sh -c, the arguments after the code that the shell reads as $1 and the like (bash -c 'eval "$1"' _ "$V"), a -c after an option of the shell the rule does not read (bash -x -o pipefail -c '...'), and a variable the script assigns before the command, whose new value that shell gets (T="pre-$T"; bash -c 'eval "$T"'). Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`env-variable-runs-argument`** — A variable of env as an argument of a command that runs the argument as a command or as code, or in an assignment to an integer variable, where the rule's table of commands has no record that the value of a variable was seen to run as code with that command or option: xargs, find -exec, ssh, docker run with sh -c, and the code options of interpreters that the table does not list; and an assignment to a variable that declare -i, typeset -i or local -i gives the integer attribute, whose value bash reads as arithmetic; and the input of a shell or an interpreter that the rule does not read as code: after an option that the table does not declare (bash -o pipefail &lt;&lt;EOF), from a group of commands or a function before a pipe ({ echo "$V"; } | bash), or of an interpreter that the table does not declare as one that runs its input (node &lt;&lt;EOF). Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`env-variable-coproc`** — A variable of env that a run of bash writes to the input of a coproc whose command runs the input of the coproc as code (coproc bash; echo "$TITLE" &gt;&amp;${COPROC[1]}), directly or through a descriptor number that the script copies or stores (exec 4&gt;&amp;${COPROC[1]}; echo "$TITLE" &gt;&amp;4, or fd=${COPROC[1]}; echo "$TITLE" &gt;&amp;$fd, or exec &gt;&amp;${COPROC[1]}; echo "$TITLE"): the rule does not read the input of a coproc as code for the value of a variable. For a ${{ }} written in a command whose redirect target holds an element of the coproc's array as a parameter (&gt;&amp;${COPROC[1]}), the rule gives no fix; for a ${{ }} written in a command that writes through a copied or stored descriptor number, or through arithmetic on the array ($((COPROC[1]))), the fix moves the value to env, and the injection stays after the fix in this form. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`associative-scope`** — A variable of env in a subscript of an indexed array whose name a declare, typeset or local command of the script declares associative with -A where the declaration does not hold at the subscript: a declaration inside a function, a declaration after the subscript, a declaration followed by an unset of the name, or a declaration that bash refuses because the name already holds an indexed array (f() { declare -A m; }; m=(1); echo "${m[$KEY]}", or echo "${m[$KEY]}"; declare -A m, or declare -A m; unset m; m=(1); echo "${m[$KEY]}", or m=(1); declare -A m; echo "${m[$KEY]}"): the rule reads every name that such a command declares with -A as associative in the whole script, so the rule does not read the subscript as arithmetic. A ${{ }} written in such a subscript gets no fix. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`env-variable-structured`** — A value of env that an attacker shapes only within a structured form (the name of a branch, a URL that GitHub builds, the name of a repository), read as the command name at the start of a command outside quotes, or in arithmetic: there the value runs as code only when the value has a space or a tab (the command name) or a [ (arithmetic). Git does not allow a space or [ in the name of a branch; the characters of the other values were not checked. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`env-variable-sh`** — A variable of env in a run of sh (shell: sh, or a custom shell of sh such as sh -e {0}), or in a run whose shell the rule does not tell is bash (a shell: value of bash with an option that the rule does not read, such as bash -c 'make' {0}, a shell: value that names bash by a path on a runner that the rule does not know to have the path, a shell: that is an expression, or a runner that runs-on does not name, which can be a Windows runner, whose default shell is pwsh), read where bash reads the value as code: the rule reads the variables of runs of bash only, as the four ways in which bash reads the value of a variable as code (code_reading) were observed with bash only, and the sh of a runner can be another shell, such as dash. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`login-startup-file`** — A value that an attacker controls and that a step writes to a startup file of a login shell (~/.bash_profile, ~/.bash_login, ~/.profile, or a file under /etc/profile.d), where a later step has a shell: value that starts bash as a login shell (-l, +l or --login): bash runs the startup file before the script of the later step, and the rule does not read the write to the startup file as a write of code. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`env-variable-other-language`** — A variable of env that the script of actions/github-script, or a run of pwsh, cmd or python, reads as code of that language (eval(process.env.TITLE), Invoke-Expression $env:TITLE, exec(os.environ['TITLE'])): the rule reads the variables of runs of bash only. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`script-var`** — A shell variable that a run of bash sets, and whose value the run then reads as code (X=$TITLE; eval "$X"; a value that read or $( ) gives), the output of a command substitution read as code (eval "$(echo $TITLE)"), a file that the script writes with the value and then runs (echo "$TITLE" &gt; f.sh; bash f.sh), and a variable that an earlier step writes to the file $GITHUB_ENV, which the runner puts into the environment of the later steps: the rule reads a variable only where a key of env: (of the step, the job or the workflow) gives the value, or where the runner writes the variable in every step, and does not follow the value through the script. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`action-input-local`** — An input of a local composite action (./, in the workspace of the job, which is the repository that the job checks out; $/, the repository of the action), in a run of the linter that does not read the action.yml of the composite action: a run that reads only the files named on the command line (without --read-all) and does not name the action.yml, a run that reads the workflow from standard input (--stdin-name), or a run that leaves out the directory of the action with --exclude. The rule reads what the composite action does with the input from the steps of the action.yml, and the rule reads the steps of the action.yml only when the run reads the action.yml. A local action that runs JavaScript or a Docker image is the undetected form repository-program. Applies to all finding kinds of this rule. Registry status: `todo`; requires `repo-file`.
- **`action-input-remote`** — An input of an action of another repository, other than the script of actions/github-script: what the action does with it is in its action.yml, which the rule does not read. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.
- **`action-input-docker`** — An input of a Docker image (docker://): the image reads it when it runs. Applies to all finding kinds of this rule. Registry status: `limitation`; decided by `run-time`.
- **`repository-program`** — An attacker's value that a program of the repository reads and then misuses, for example by installing a package whose name is in the value or by writing a file at a path that is in the value: the program is a local action that runs JavaScript or a Docker image (which reads an input or the event payload), or a program that a run starts (node submit.js, which reads a variable of env). The rule reads the scripts of runs and of actions/github-script, not the code of other programs. Applies to all finding kinds of this rule. Registry status: `limitation`; decided by `run-time`.
- **`pull-request`** — A job that runs only on pull_request, in one of two cases. In the first case, only the pull requests of the repository run the workflow: the author of a pull request can change the workflow itself, so the run of the job gives the author what the run has (read-only from a fork, or what a private repository sends to the runs of pull requests from forks: secrets, a token that writes) without the flaw of the rule, and the flaw of the rule adds nothing to what the author gets. In the second case, a ruleset of the organization or the enterprise runs the workflow on the pull requests of its other repositories (Require workflows to pass before merging, of GitHub Enterprise): the author of such a pull request cannot change the workflow, and whether the run has more than the pull_request workflow of the author would get (the token, secrets) is known from GitHub's documentation only, as no such run was observed; making a required check pass is outside the threat model of the rule. The workflow does not say which case holds, and the rule does not read which case holds. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.
- **`dispatch`** — A value of the event of workflow_dispatch other than its inputs, in a job that runs only on workflow_dispatch: the event has the ref, which is a branch or a tag that the repository already has, and values that GitHub fills, such as the login of the account that dispatches the workflow; the event has no text of an issue, a comment or a pull request. Whoever dispatches the workflow chooses the ref and the inputs of the dispatch, and nothing else of the event. A token that cannot change the files of the repository can dispatch the workflow, such as a fine-grained token that has the permission Actions with write access and no permission Contents. The rule reports an input of the dispatch with the inconclusive kind input-dispatch. Applies to all finding kinds of this rule. Registry status: `no-added-gain`.
- **`repository-dispatch`** — A value of the client_payload of repository_dispatch (github.event.client_payload): only a credential with write access to the permission Contents of the repository can send repository_dispatch, and the credential premise assumes that no attacker holds such a credential; the sender chooses the whole client_payload. Applies to all finding kinds of this rule. Registry status: `no-added-gain`.
- **`app-written`** — A value that an app outside GitHub Actions writes into a field of a commit status or a check run (the fields context, description and target_url of status; the fields name, output, details_url and external_id of check_run): the app may copy a value of a pull request from a fork into the field, such as the name of a job that a configuration file of the pull request gives to an outside CI; the rule reads the field as a field whose value the app chooses. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.
- **`deployment-status`** — A value of the payload of deployment_status, such as the SHA of the deployment (deployment.sha), when an app outside GitHub Actions makes a deployment and a status of the deployment for a commit of a pull request from a fork: no run of deployment_status started when the authors of the linter tried this, and why the run did not start was not found; the rule does not read deployment_status as an event that an attacker starts. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.
- **`dispatch-relay`** — A workflow on an event of an attacker that puts a value the attacker writes into the client_payload of a repository_dispatch that the workflow sends (gh api with client_payload to the endpoint dispatches, peter-evans/repository-dispatch), and a workflow on repository_dispatch that uses the value: the flaw is in the workflow that sends the repository_dispatch, and the rule does not read what a workflow sends to another workflow. Applies to all finding kinds of this rule. Registry status: `todo`; requires `repo-file`.
- **`dispatch-input-call`** — An input of workflow_dispatch that a caller of the same repository passes, as an input of the call (under the key with: of the calling job or step), to a reusable workflow or a composite action, which uses the input as a value: the one who dispatches the caller chooses the value, and the rule reads the events of a called workflow or action from the table of the callers, and does not follow the value of an input of workflow_dispatch that the caller gives. Applies to all finding kinds of this rule. Registry status: `todo`; requires `repo-file`.
- **`outside-caller`** — A reusable workflow or composite action that has a caller outside the inputs or outside the repository, which is the condition that separates this form from the false positive form callers-unknown (every caller is among the inputs and in the same repository): a caller in another repository runs it on an event, or with a value, an attacker controls: the caller's run has the caller's token and secrets, not the repository's. Applies to all finding kinds of this rule. Registry status: `no-added-gain`.
- **`fixed`** — A context an attacker cannot shape into code: a SHA, a number, a date, the name of an account (github.actor, a login), a URL that GitHub builds from the name of an account or from the name of the repository the workflow runs in (github.event.sender.html_url, github.event.repository.html_url), and other values that GitHub or the repository sets (github.event.action, github.event.repository.default_branch). Applies to all finding kinds of this rule. Registry status: `no-added-gain`.
- **`not-attacker`** — Secrets, vars, runner, the outcome of a step, the result of a job. A run of the linter that adds the attacker variables-writer reports a reference of vars where the rule reads the value as written by the attacker, and a run of the linter that adds the attacker secrets-writer reports such a reference of secrets except secrets.GITHUB_TOKEN (--add-attacker); no run reports runner, the outcome of a step or the result of a job. Applies to all finding kinds of this rule. Registry status: `no-added-gain`; reported when adding `variables-writer`, `secrets-writer`.
- **`merged-pusher`** — A value that the author of a pull request writes in the profile of the account of the author (the profile name, the public email of the profile), in github.event.pull_request.merged_by of a merged pull request, or in github.event.pusher of the push that GitHub makes when GitHub merges a pull request by a rebase, by auto-merge or from a merge queue: the rule reads merged_by and the pusher as the account that merged or pushed, and the account that merged or pushed holds a credential that can merge or push; whether GitHub sets merged_by of a merged pull request, or the pusher of the push that GitHub makes when GitHub merges a pull request by a rebase, by auto-merge or from a merge queue, to the account of the author of the merged pull request was not checked. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.
- **`compared`** — A sub-expression that is a bool or a hash, because the context is compared, negated, or given to contains, startsWith, endsWith or hashFiles: only that sub-expression is exempt, and a context that &amp;&amp; or || writes out as the value itself (github.event.issue.title || 'x') is still reported. Applies to all finding kinds of this rule. Registry status: `no-added-gain`.
- **`new-activity-type`** — An activity type GitHub added after the schemas the tables are made from, written in types: a value of types the tables do not have is dropped, as GitHub drops one it has no such activity type for. Applies to all finding kinds of this rule. Registry status: `todo`; requires `pin-update`.
- **`tojson-heredoc`** — ToJson(...) as the whole of a ${{ }} in the body of a bash or sh heredoc that no shell or interpreter reads, whose delimiter is quoted and does not start with a space, a tab, {, }, [, ] or ": the body is taken as it is, and toJson writes no line that is the delimiter (as the runner's toJson writes JSON, 2.337.0). This undetected form is only for a heredoc whose file no command runs as code; a heredoc whose file a command runs as code is the undetected form written-file. Applies to all finding kinds of this rule. Registry status: `no-added-gain`.
- **`written-file`** — A value that a command writes as data into a file, such as echo "$TITLE" &gt; notes.sh or the body of a heredoc that cat writes to script.sh, where a later command or a later step runs the file as code (bash script.sh): the rule finds where bash takes a value as code inside the script of each run: step, and does not follow a value through a file. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`insider-association`** — An if that lets in MEMBER or COLLABORATOR by the author_association of the issue, the pull request or the discussion the run is of, which the following pass: a member or a collaborator whose repository role is Read only, who gets, in the run, a token that writes and the secrets, more than what the Read role gives; the account of such a member or collaborator, taken over; and an outsider who becomes a MEMBER with the Read role, in an organization that lets anyone become a member (a bot that invites whoever asks). A member or a collaborator whose role is Triage or above holds a credential that can add a label or write to the repository, which the credential premise assumes no attacker holds. Who is a member, and with what role, is not in the workflow. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`; reported when adding `read-member`, `triage-account`, `writer-issues-token`, `required-reviewer`.
- **`remote-composite-steps`** — A ${{ }} whose value an attacker shapes, such as ${{ github.event.issue.title }}, in a run, in a step inside the action.yml of a composite action of another repository that a uses names (owner/repo@ref or owner/repo/path@ref; a step of that composite action, not the uses that names the composite action): the rule does not read the steps of a composite action of another repository, even when the fact action.definition gives the action.yml. A ${{ }} of an input (${{ inputs.&lt;name&gt; }}), whose value the step that uses the composite action gives, is declared as the undetected form action-input-remote (a composite action that a uses names) or action-input-local (a composite action that a path that starts with ./ names). Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.
- **`checked-out-local`** — A ${{ }} whose value an attacker shapes, such as ${{ github.event.issue.title }}, in a run, in a step inside the action.yml of a composite action that a uses names by a path that starts with ./, when an earlier step of the job checks out another repository into the workspace (actions/checkout with repository: of another repository) at a full commit SHA: the action.yml is a file of the repository that the step checks out, and the linter reads only the files of the repository of the workflow. A ./ uses in a step of a reusable workflow of another repository also names the workspace of the job: by default, actions/checkout in the reusable workflow checks out the repository of the calling workflow, not the repository of the reusable workflow, so the ./ uses names an action.yml of the repository of the calling workflow, which the linter reads when the files of the repository of the calling workflow are given to the linter. The commit decides the action.yml, and the linter does not ask action.definition for the action. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.
- **`checked-out-local-moving`** — A ${{ }} whose value an attacker shapes, such as ${{ github.event.issue.title }}, in a run, in a step inside the action.yml of a composite action that a uses names by a path that starts with ./, when an earlier step of the job checks out another repository into the workspace (actions/checkout with repository: of another repository) at a branch, at a tag, at the default branch (no ref:) or at a ref given by a ${{ }}: the action.yml is a file of the repository that the step checks out, and the linter reads only the files of the repository of the workflow. A ./ uses in a step of a reusable workflow of another repository also names the workspace of the job: by default, actions/checkout in the reusable workflow checks out the repository of the calling workflow, not the repository of the reusable workflow, so the ./ uses names an action.yml of the repository of the calling workflow, which the linter reads when the files of the repository of the calling workflow are given to the linter. The commit that the checkout reads, and so the action.yml, is decided when the job runs. Applies to all finding kinds of this rule. Registry status: `limitation`; decided by `run-time`.
- **`remote-callee`** — A job or a step inside a reusable workflow of another repository (uses: owner/repo/.github/workflows/&lt;file&gt;@&lt;ref&gt;) whose content the fact workflow.definition does not give. For every rule: a run that does not ask the fact (a run without --online and without the answer in --facts). For a quality rule, also: a run where the linter asked the fact and got no answer (an answer of unknown: the GitHub API did not give the file), and a call deeper than the 3 levels of reusable workflows that the linter reads, for which the linter does not ask the fact. The rule reads a reusable workflow of another repository only from the answer of workflow.definition. For a rule that is not a quality rule (a rule with a threat), the last two forms are the inconclusive kind remote-callee-unknown, not this form. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.
- **`remote-caller`** — A reusable workflow or a composite action that a caller in another repository runs (uses: owner/repo/path@ref): the caller runs it with its own event, its own token, its own secrets and its own with values, which the linter does not read, so the rule reads the callee only through the callers that are among the inputs and through the worst case of the events. Applies to all finding kinds of this rule. Registry status: `limitation`; decided by `remote-caller`.

{{< /details >}}

### Inconclusive results

These places are surfaced as inconclusive. Review the place; when the declared uncertainty concerns an external fact, supplying it may resolve the result. `--accept` records a reviewed inconclusive result.

{{< details "15 declared inconclusive results" >}}

- **`step-output-run`** — The output of a step that runs a script (steps.&lt;id&gt;.outputs), which the script writes to $GITHUB_OUTPUT. Registry status: `todo`; requires `same-file`.
- **`step-output-local-action`** — The output of a step that uses a local action (./, in the workspace of the job, which is the repository that the job checks out; $/, the repository of the action). Registry status: `todo`; requires `repo-file`.
- **`step-output-remote-action`** — The output of a step that uses an action of another repository. Registry status: `todo`; requires `fact`.
- **`step-output-docker`** — The output of a step that runs a Docker image (docker://), which the image writes at run time. Registry status: `limitation`; decided by `run-time`.
- **`job-output`** — The output of another job of the workflow (needs.&lt;id&gt;.outputs). Registry status: `todo`; requires `same-file`.
- **`job-output-local-call`** — The output of a job that calls a reusable workflow of the same repository. Registry status: `todo`; requires `repo-file`.
- **`job-output-remote-call`** — The output of a job that calls a reusable workflow of another repository. Registry status: `todo`; requires `fact`.
- **`input-dispatch`** — An input of workflow_dispatch (inputs, github.event.inputs): whoever dispatches the workflow chooses the value of the input. A credential whose only write access is to the permission Actions can dispatch the workflow, and the credential premise keeps the holder of such a credential as a possible attacker; the linter does not know whether such a credential exists or who holds it. The rule reports the value in a job with an environment that has required reviewers too, where a required reviewer of the environment can stop the run. Registry status: `limitation`; decided by `dispatcher`.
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

{{< details "16 declared known false-positive forms" >}}

- **`wiki-closed`** — Gollum in a repository whose wiki is off or that only collaborators may edit. Applies to: `code-injection.wiki`, `code-injection.env-variable-wiki`. Facts that can resolve this form: `repo.wiki-open` (the answer `false` removes the finding).
- **`writer-string`** — A string only those who can write to the repository, or moderate or administer its organization, set, which the webhook schema leaves free and the table reads as arbitrary, such as the name of a label (https://docs.github.com/en/issues/using-labels-and-milestones-to-track-work/managing-labels), the reason a comment is hidden (https://docs.github.com/en/communities/moderating-comments-and-conversations/managing-disruptive-comments), the name of an issue field or of its option (https://docs.github.com/en/issues/tracking-your-work-with-issues/using-issues/managing-issue-fields-in-your-organization). Applies to: `code-injection.controlled`, `code-injection.env-variable`. Registry status: `todo`; requires `table`.
- **`if-unnarrowed`** — A value that an if compares with strings that the workflow writes in the if (strings compared by == with the value and joined by ||, or the strings of contains(fromJSON('[...]'), value)), where each string has only ASCII letters, digits, spaces, -, _, . and /, does not start with -, and has no - right after a space, where the rule reports the value although the if limits the value to those strings, because the rule does not read the if in one of three forms. (1) A reusable workflow or a composite action gets the value through an input, and the if of a caller that the rule does not read compares the value: a job of another repository that calls the reusable workflow, a job of the repository whose file is not read in the run (paths without the file of the caller and without --read-all), or a step that calls the composite action. The rule reads the if of a calling job of the repository whose file it reads. The rule reports the value in the file of the reusable workflow or the composite action. The value is harmless when the if of every caller of that file, inside and outside the repository, compares the value. (2) The if compares the value under one name, and the script writes the value under another name: for example, the if compares env.BODY, which the env of the step sets to ${{ github.event.comment.body }}, and the script writes ${{ github.event.comment.body }}; or the if compares ${{ github.head_ref }}, and the script writes ${{ github.event.pull_request.head.ref }}. The value is harmless when the two names hold the same value in the step; the rule does not check that the two names hold the same value. (3) The if of a step that uses an action compares a value that the with or the env of the same step holds. At the start of the job, the runner runs the pre step of each action from another repository whose action.yml has runs.pre, under the condition runs.pre-if of that action.yml and not under the if of the step. For the pre step, the runner evaluates the with and the env of the step, and the code of the pre step may read the inputs. The runner runs no pre step of a local action (./). The value is harmless when the action has no pre step, or when the code of the pre step does not read the value. In each form, the value is harmless only where the case of the letters does not change what the value names (the undetected form if-compared). Applies to: `code-injection.controlled`, `code-injection.env-variable`. Registry status: `todo`; requires `same-file`.
- **`fork-flag-review`** — A job on pull_request_review or pull_request_review_comment whose if: condition lets the job run only when the head repository of the pull request is a fork, such as a job whose if: condition is github.event.pull_request.head.repo.fork: on a pull request from a branch of the repository, the head repository is the repository itself, so in a repository that is not a fork the job runs only for a review of a pull request from a fork. The run of a review of a pull request from a fork has the secrets of the repository or a token that writes only where a private repository gives secrets or a token that writes to the runs of pull requests from forks (the undetected form fork-review). The rule does not read whether the repository that runs the workflow (not the head repository of the pull request) is a fork, and reports the job as if the job ran for a review of a pull request from a branch of the repository. Applies to: `code-injection.controlled`, `code-injection.env-variable`. Registry status: `todo`; requires `fact`.
- **`lastpipe-not-literal`** — A variable of the env of the step that the script sets again in the last command of a pipeline after a shopt -s lastpipe whose option name the script does not write as a literal word (shopt -s "$o"): bash runs the last command of the pipeline in the shell that runs the pipeline, so after the pipeline the variable holds the value that the script sets, and the rule reads the variable as holding the value of the env. Applies to: `code-injection.env-variable`. Registry status: `todo`; requires `same-file`.
- **`name-not-literal`** — A variable of the env of the step that the script sets again by an assignment whose variable name the script does not write as a literal word, and whose name n does not hold one literal name on every path to it (n=$(printf TITLE); declare "$n=echo safe"): bash assigns the word after = to the variable whose name is the value of n, so after the assignment the variable of the env holds the word that the script assigns, and the rule still reads the variable as holding the value of the env of the step. Applies to: `code-injection.env-variable`. Registry status: `todo`; requires `same-file`.
- **`git-config-value`** — A variable inside quotes given to git -c as the value of a configuration key that git keeps as data but that the rule's list of data keys (user.name, user.email and the like) does not name, such as git -c merge.conflictStyle="$X" merge: the rule reads the value of every key outside that list as code, as git runs the value of core.sshCommand, init.templateDir or imap.tunnel. Without the quotes, the shell splits the value of the variable into words, and a word of the value can add another -c with a key that names a program, so that form is not a false positive. Applies to: `code-injection.env-variable`. Registry status: `todo`; requires `same-file`.
- **`associative-key-not-literal`** — A key of an associative array that a declare, typeset or local command declares with an initial value written as a list in parentheses (declare -A m=([k]=v); echo "${m[$KEY]}"), where a variable of env is in the key: the rule reads the subscript as arithmetic, which bash does only for an indexed array, as the rule does not read which names such a command declares associative. Applies to: `code-injection.env-variable`. Registry status: `todo`; requires `same-file`.
- **`sha-suffix`** — A SHA whose name the table's **.sha does not match, such as code_search_index_status.lexical_commit_sha, read as arbitrary. Applies to: `code-injection.controlled`, `code-injection.env-variable`. Registry status: `todo`; requires `same-file`.
- **`repository-name`** — The name of a repository, as the name by itself (github.event.pull_request.head.repo.name), as owner/name (github.event.pull_request.head.repo.full_name) or inside a URL that GitHub builds from owner/name (github.event.pull_request.head.repo.html_url), written inside quotes or as an argument, not as the name of a command. GitHub allows only ASCII letters, digits, ., - and _ in the name of a repository, and no shell or JavaScript reads these characters as code in those positions. The rule reports the value because the rule's table of the contexts an attacker controls puts the name of a repository, and a URL built from the name, in the class named structured, the class that the table also gives the name of a branch. The name of a branch can contain the characters $( ); the name of a repository cannot contain them. Applies to: `code-injection.controlled`, `code-injection.env-variable`. Registry status: `todo`; requires `table`.
- **`callers-unknown`** — A reusable workflow or a composite action when all of the following are true: the rule does not know all of the callers of the reusable workflow or the composite action; every workflow that runs the reusable workflow or the composite action (directly, or through another reusable workflow or composite action) is a workflow in the same repository; and the rule would report no finding of the finding kind if the rule read the reusable workflow or the composite action only on the events on which the workflows in the same repository run the reusable workflow or the composite action (for example, every workflow that runs the reusable workflow or the composite action runs only on push). When the rule does not know all of the callers, the rule can read the reusable workflow or the composite action on every event (the worst case). For example, the rule does not know all of the callers when no caller is among the inputs; when the inputs are not the whole repository; for a composite action, when an input is excluded or cannot be read; when a caller names the reusable workflow or the composite action by a name of the form owner/repo/path@ref instead of by a ./ path, in which owner/repo is the repository that the --repo flag names, or is any repository when no --repo flag is given; when a step names the composite action by a ./ path, and either no checkout step runs before that step or the last checkout step before that step is not a plain checkout step (a plain checkout step has no ref input, no repository input and no path input); when a step inside a composite action names another composite action by a ./ path; or when the rule does not know all of the callers of a caller. Applies to all finding kinds of this rule. Registry status: `todo`; requires `repo-file`.
- **`pull-request-target-blocked`** — A workflow whose on has pull_request_target and no other event (no workflow_call event either), in a repository whose Actions policies block the runs of the workflow on pull_request_target (repo.pull-request-target-allowed false): an event policy that an administrator sets without pull_request_target among the allowed events, or the default policy that GitHub adds to a public repository without an applicable event policy, from the time when GitHub enforces the default policy on the repository. GitHub's documents say that GitHub evaluates the policies before a run, and that a run that a policy does not allow fails with an error. The documents do not say whether a job of such a run starts before the run fails; the rule assumes that no job of such a run starts. Applies to: `code-injection.controlled`, `code-injection.env-variable`. Facts that can resolve this form: `repo.pull-request-target-allowed` (the answer `false` removes the finding).
- **`actions-policy`** — A run that the Actions policies of the repository block, in four cases where the rule does not take the policies into account. First, an event policy that blocks an event of the attackers other than pull_request_target (such as issue_comment) in a workflow whose on has that event: the rules ask a fact only for pull_request_target. Second, an actor rule that does not allow the account of the attacker (for example, an actor rule that allows only the repository roles with write access): repo.pull-request-target-allowed is one value for all the runs of a workflow file on pull_request_target, and an actor rule blocks a run by the account that starts the run, so the fact cannot tell what an actor rule blocks. Third, a workflow whose on has pull_request_target and another event: the rule does not ask repo.pull-request-target-allowed for such a workflow, because a run on the other event can reach the job. When the if of the job is false on the other event, so that the job runs only on pull_request_target, and a policy blocks pull_request_target, the finding is a false positive. Fourth, a reusable workflow (on workflow_call) or an action that only workflows on pull_request_target call: the rule asks repo.pull-request-target-allowed only of a workflow whose on has pull_request_target, not of the reusable workflow or the action, so a finding in the reusable workflow or the action is still reported when the policies block the runs of every caller. Applies to: `code-injection.controlled`, `code-injection.env-variable`. Registry status: `todo`; requires `fact`.
- **`app-checks-unasked`** — A run of status, check_suite or check_run in a repository where no app outside GitHub Actions makes a commit status or a check run for a commit that the attacker of the finding writes: the facts that the finding kind asks are false (repo.fork-pr-app-checks for a commit of a pull request from a fork, repo.merge-commit-app-checks for a commit that the merge of a pull request puts in a branch of the repository). In two cases, the rule does not ask these facts, and reports the finding whatever the values of the facts are. First, a workflow whose on has an event other than status, check_suite and check_run: the rule decides whether to ask the facts from the events of on alone, and does not read the if of the job, so the rule does not ask the facts even when the if of the job lets the job run only on status, check_suite or check_run. Second, a reusable workflow (on workflow_call) or an action (an action has no on) that only workflows on status, check_suite or check_run call: the rule asks the facts only of a workflow whose on has only events among these three, not of the reusable workflow or the action, so the rule reports a finding in the reusable workflow or the action whatever the values of the facts are. Applies to: `code-injection.controlled`, `code-injection.env-variable`. Registry status: `todo`; requires `same-file`, `repo-file`.
- **`actions-not-allowed`** — A workflow whose run GitHub does not start, or a job that GitHub fails in the step "Set up job", because of the setting of allowed actions of GitHub (the fact repo.allowed-actions, which the quality rule allowed-actions reads): GitHub does not start a run of a workflow that has a uses, or that calls a reusable workflow that has a uses, that the setting does not allow, and fails a job before any step of the job runs when a step of a composite action that the job runs has a uses that the setting does not allow, or when the setting requires a full commit SHA and a step names an action by a tag or a branch. The harm that the finding reports happens only when GitHub runs the workflow or the job, and the rule does not read repo.allowed-actions. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.
- **`fork-pull-request`** — A job that runs only for a pull request from a fork (pull_request, pull_request_review or pull_request_review_comment, with an if that compares github.event.pull_request.head.repo.fork with true, or github.event.pull_request.head.repo.full_name with github.repository), in a repository that is not a fork, in a run of the linter that adds variables-writer or secrets-writer: the rule reads each value of vars and secrets as a value that the attacker writes in every workflow run of the event; the workflow run for a pull request from a fork has no secret except GITHUB_TOKEN, and the GITHUB_TOKEN of such a workflow run only reads, unless the settings of a private repository send secrets, or a GITHUB_TOKEN with write access, to the workflow runs for pull requests from forks (the facts repo.fork-pr-secrets and repo.fork-pr-write-tokens), and the attacker who writes a variable or a secret gets nothing from the job that the author of the pull request does not get from the code of the pull request. A job with no such if, in a repository where every pull request comes from a fork, is a false positive in the same way. The linter reads a workflow run for a pull request from a fork and a workflow run for a pull request from a branch of the repository in the same way. A fix: the linter splits the workflow runs of the three events into the runs for a pull request from a fork and the runs for a pull request from a branch of the repository, reads the comparisons of the if with the fork in each, and counts a run for a pull request from a fork only when the facts repo.fork-pr-secrets or repo.fork-pr-write-tokens say that the run gets secrets or a GITHUB_TOKEN with write access. A job with no such if keeps the runs for a pull request from a branch of the repository, and the finding stays. A fact of the rulesets of the repository (a ruleset with the rule Restrict creations on every branch and no actor that may bypass the ruleset) could say that no new branch, and so no pull request from a new branch, can be made, and remove a part of the false positives of a job with no such if; the actors that may bypass a ruleset, the branches made before the ruleset and the names of branches outside the patterns of the ruleset remain. The fix is not observed on GitHub. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`, `fact`; reported when adding `variables-writer`, `secrets-writer`.

{{< /details >}}

## Inspect this rule

With `sisakulint` on `PATH`:

```bash
sisakulint --explain code-injection
sisakulint --root . --rule code-injection --format json
sisakulint --examples=code-injection --html code-injection-examples.html
```

The first command prints the complete rule contract. The second runs only this rule on the current repository. The third renders the release’s embedded examples using each example’s own fact answers. When a repository fact is needed, supply `--repo owner/name` together with appropriate `--facts`, `--fact`, or `--online` options.

Preview the available fixes, including review fixes:

```bash
sisakulint --root . --rule code-injection --fix=review --dry-run
```

The fix check covers the selected rules. Run the full rule selection as well before relying on the change.

## Migration from older rule IDs

Earlier releases used `code-injection-critical`, `code-injection-medium`, `reusable-workflow-taint` for checks now covered wholly or partly by this rule. Those legacy IDs are not selectable in the documented registry. See the [published migration mapping](https://github.com/gh-intel/sisakulint/blob/v0.4.5/MIGRATION.md#6-rule-names-and-the-rules-that-run).

## Sources

- [Rule declaration and implementation, v0.4.5](https://github.com/gh-intel/sisakulint/blob/v0.4.5/actions/rules/codeinjection.go).
- [Released finding fixtures](https://github.com/gh-intel/sisakulint/tree/v0.4.5/actions/rules/examples/true-positive/code-injection).
- [Released counterexample fixtures](https://github.com/gh-intel/sisakulint/tree/v0.4.5/actions/rules/examples/true-negative/code-injection).
- [Registry contract](https://github.com/gh-intel/sisakulint/blob/v0.4.5/actions/lint/schema/registry-v0.json) and [rule selection](https://github.com/gh-intel/sisakulint/blob/v0.4.5/actions/lint/defaultrun.go).
- [CLI and report behavior](https://github.com/gh-intel/sisakulint/blob/v0.4.5/README.md).
