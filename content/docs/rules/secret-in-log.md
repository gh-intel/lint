---
title: "secret-in-log"
weight: 34
---

# `secret-in-log`

**Security rule**

A value the shell made from a secret is printed to the log of the run; the runner registers the secret, each line of the secret and encoded forms of the secret such as the base64 of the secret, and masks only those strings.

This page follows the [Rule declaration](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/rules/secretinlog.go) and its released registry. [All current rules and reference version]({{< ref "docs/rules/_index.md" >}}).

<!-- sisakulint-rule-lesson:start -->

## Understand the problem

Log masking matches registered secret strings and supported derived encodings. A transformation can produce a new sensitive value that is not one of those strings. Extracting a private key from a JSON secret, slicing a token, or otherwise changing the text can therefore defeat the expectation that every derived value is automatically masked.

### Follow the example

The example extracts `.private_key` from `GCP_SA_KEY` with jq and then prints the result. The runner knows the original JSON secret; the extracted key is a different string. In a public repository, readers of the run log can obtain the derived credential even though the original secret is stored correctly.

The following YAML is an analysis example adapted from the released fixtures. Its action references, sample files, and supplied facts illustrate the rule; they are not a deployment recipe.

```yaml
on: push
permissions: {}
jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - env:
          GCP_SA_KEY: ${{ secrets.GCP_SA_KEY }}
        run: |
          PRIVATE_KEY=$(echo "$GCP_SA_KEY" | jq -r '.private_key')
          echo "key: $PRIVATE_KEY"
```

### Change the relevant boundary

Avoid logging credential values, including transformed ones. The comparison keeps the extraction but prints only a non-sensitive status message. If a derived value must pass through a context that logs it, register masking before the first possible output and review debug tracing and error paths too. Do not rely on a redacted-looking local example as proof of production masking.

```yaml
on: push
permissions: {}
jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - env:
          GCP_SA_KEY: ${{ secrets.GCP_SA_KEY }}
        run: |
          PRIVATE_KEY=$(echo "$GCP_SA_KEY" | jq -r '.private_key')
          printf '%s\n' "private key loaded"
          # Give PRIVATE_KEY only to the command that needs it; do not log it.
```

### Read the result in context

Public and private repositories have different log audiences, represented by repository facts. A whole-secret print being masked in a counterexample is not a recommendation to print secrets. The rule models supported shell transformations and output paths; arbitrary programs can expose values in ways the analysis does not resolve.

| Input | Selected-rule result | Exit status |
|---|---|---|
| Problem example | `secret-in-log.public` (1 confirmed) | `1` |
| Comparison example | No finding from this selected rule | `0` |

These results were reproduced with the official **v0.4.2** binary, selecting only this rule and using the corresponding fixture facts. No workflow command was executed. A zero result for the comparison is scoped to this rule and these facts; other rules can still report findings. Quality findings do not set security exit bits.

[Problem source](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/rules/examples/true-positive/secret-in-log/public.yml) · [Problem facts](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/rules/examples/true-positive/secret-in-log/public.facts.json) · [Comparison source](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/rules/examples/true-negative/secret-in-log/public.yml) · [Comparison facts](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/rules/examples/true-negative/secret-in-log/public.facts.json). The sources retain the fixture authors’ situation and expected-behavior notes. The displayed comparisons include focused editorial changes where a test counterexample alone would not provide a useful remedy.

To inspect the problem fixture, save its source and fact file in one directory and run:

```bash
sisakulint --root . --rule secret-in-log \
  --facts public.facts.json \
  public.yml
```

**Related checks:** [unmasked-secret-exposure]({{< ref "docs/rules/unmasked-secret-exposure.md" >}}) · [secrets-in-artifacts]({{< ref "docs/rules/secrets-in-artifacts.md" >}}) · [secret-exfiltration]({{< ref "docs/rules/secret-exfiltration.md" >}}).

<!-- sisakulint-rule-lesson:end -->

## Scope and selection

| Property | Behavior |
|---|---|
| Rule ID | `secret-in-log` |
| Inputs | workflow files, action metadata files (`action.yml` / `action.yaml`) |
| Default selection | `always` |
| Maximum severity | `critical`; individual finding kinds are listed below |

Runs in the default selection unless `--skip-rule` excludes it.

Severity belongs to the finding kind. Certainty is separate: a finding can be `confirmed` or depend on an unanswered fact (`conditional`); a place that the rule cannot decide is reported as `inconclusive`. See [reading results]({{< ref "docs/rules/_index.md" >}}#reading-results).

**Expected state:** Either no value made from a secret is printed, or each line of a value made from a secret is registered with ::add-mask:: before the value is printed.

## Findings and remedies

The detection text below is the release registry’s template. Braced names stand for report arguments; it is not an example of scan output.

### `secret-in-log.private`

**Severity:** `high`.

```text
{transform} makes a value from the secret {secret}, and the value is printed in {place}
```

**Consequence:** The runner registers the secret, each line of the secret and encoded forms of the secret such as the base64 of the secret, and masks only those strings, not a value the shell makes from the secret: whoever has read access to the repository reads the value in the log; the log of the run is kept for 90 days by default.

**Remedy:** Do not print the value; if the value must be printed, register each line of the value with ::add-mask:: before the value is printed; delete the logs of the runs that printed the value, and rotate the secret.

**Facts used by this finding kind:** `repo.public`.

[Finding fixture](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/rules/examples/true-positive/secret-in-log/private.yml) · [Counterexample fixture](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/rules/examples/true-negative/secret-in-log/private.yml).

### `secret-in-log.public`

**Severity:** `critical`.

```text
{transform} makes a value from the secret {secret}, and the value is printed in {place}
```

**Consequence:** The runner registers the secret, each line of the secret and encoded forms of the secret such as the base64 of the secret, and masks only those strings, not a value the shell makes from the secret: anyone signed in to GitHub reads the value in the log; the log of the run is kept for 90 days by default.

**Remedy:** Do not print the value; if the value must be printed, register each line of the value with ::add-mask:: before the value is printed; delete the logs of the runs that printed the value, and rotate the secret.

**Facts used by this finding kind:** `repo.public`.

[Finding fixture](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/rules/examples/true-positive/secret-in-log/public.yml) · [Counterexample fixture](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/rules/examples/true-negative/secret-in-log/public.yml).

## Automatic fixes

This rule declares **no automatic fix**. Follow the remedy for the finding and review the workflow’s behavior after changing it.

## Coverage and uncertainty

These declarations are part of the rule, not exceptions to ignore. An undetected form produces no finding of the stated kind. An inconclusive result identifies a place the analysis could not decide. A false-positive form describes a known case where the reported consequence does not occur.

### Undetected forms

The registry explains why each form does not produce the finding kinds listed. `no-added-gain` concerns this rule’s threat; it is not a general safe-workflow verdict. Forms marked `todo` or `limitation` can still have the reported consequence.

{{< details "20 declared undetected forms" >}}

- **`lastpipe-not-literal`** — An assignment or an exec in the last command of a pipeline after a shopt -s lastpipe whose option name the script does not write as a literal word (shopt -s "$o"): bash runs the last command of the pipeline in the shell that runs the pipeline, so the assignment or the exec stays after the pipeline, and the rule reads the last command as a command in a subshell. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`name-not-literal`** — An assignment whose variable name the script does not write as a literal word, and whose name n does not hold one literal name on every path to it (n=$(printf key); declare "$n=$X"; or read -r "$n"): bash assigns the word after = (with declare) or the line that read reads (with read) to the variable whose name is the value of n, and the rule does not read the assignment. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`recursive-unset-local`** — A variable that a shell function unsets inside a recursive call of a function, where a function between the two calls made the variable local (f() { if [ -z "$inner" ]; then inner=1; h; else g; fi; }; h() { s=x; local s=y; f; }; g() { unset s; }): bash takes away the local of the nearest calling function that made the variable local, and the variable then holds the value from before the nearest calling function made the variable local; the rule reads the recursive call where the first call of the function runs, without the calls in between, and does not read the value that the unset reveals. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`unset-caller-local`** — A variable that a shell function unsets after a calling function made the variable local, when an assignment to the variable or a second unset of the variable follows the unset (s=x; reset() { unset s; }; point() { local s=y; reset; s=z; }; point): bash takes away the local of the calling function, so that the assignment after the unset sets the variable outside the calling function, and a second unset takes away the local of the next calling function or unsets the variable outside the functions; the rule keeps the local of the calling function after the unset, gives the variable back the value from before the calling function made the variable local when the calling function returns, and reads the second unset as the first unset. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`split-env-name`** — A variable named by the part of a key of env before the first =, such as A for the key A=B, which the runner sets to the rest of the key, =, and the value (in a step in a job's container, to the rest of the key alone): the rule reads a variable of env by a key equal to the name of the variable. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`secret-input`** — A secret that a step of an action reads by inputs.&lt;name&gt;, either because a caller among the files that the linter reads gives the secret under with:, or because the default of inputs.&lt;name&gt; is ${{ github.token }}: the rule does not follow the value under with: into inputs.&lt;name&gt; and does not read the default of inputs.&lt;name&gt;; when no caller of the action is among the files that the linter reads, whether inputs.&lt;name&gt; holds a secret is not known. Applies to all finding kinds of this rule. Registry status: `todo`; requires `repo-file`.
- **`extracted`** — A value fromJSON takes out of a secret in a ${{ }}, and a value the shell makes from that value: the header of the step prints the value first. Applies to all finding kinds of this rule. Registry status: `other-rule`.
- **`other-command`** — A value printed by a command that the table of commands built into this linter does not declare to write a value made from its input, such as awk, a python -c or a command line of a service: the rule does not know whether the command writes what it reads. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`debug-if`** — A value that the shell makes from a secret and writes to an output of a step, which the if of a later step reads: a rerun with debug logging prints, in the log of the run, the values that the if evaluates; a credential with read access to the repository can open the log, and a credential whose only write access is to the permission Actions can start the rerun; on 2026-10-23 a rerun with debug logging printed the values that the if of a step evaluated, in the lines ##[debug]Evaluating and ##[debug]Expanded. In the workflow file, the rule reads the commands of a run script that print to the log, and not the if of a step. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`file`** — A value made from a secret written to a file and printed from the file. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`called-outputs`** — A value made from a secret in an output of a called workflow or a called action, printed by the caller. Applies to all finding kinds of this rule. Registry status: `todo`; requires `repo-file`.
- **`multi-line-mask`** — A value of more than one line that the script registers with ::add-mask:: and one variable (not a secret of the secrets context): ::add-mask:: registers the first line of the value alone, and the echo of ::add-mask:: prints the lines after the first, which stay unmasked; the rule takes the value as masked, as the rule does not know how many lines the value has. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`whole-context`** — A value made from toJSON(secrets): the value may be a registered secret, a part of one, or the JSON around the secrets, which the rule does not tell apart. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`other-shell`** — A run of a shell that is not bash or sh, of bash or sh with an option that the rule does not read, such as bash -v {0}, or of bash or sh named by a path, such as /bin/bash -x {0}, on a runner where the rule does not know that the path exists or in a step of a composite action. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`shell-form`** — A form of the shell the rule does not read as a change of the value: printf with a precision (%.4s), an expansion of an array (${A[@]:0:4}), what a descriptor that exec points at the log prints (exec 3&gt;&amp;1 and &gt;&amp;3), and a function called twice with an assignment between the calls. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`process-substitution`** — What a step prints after exec sends the output to a process substitution (exec &gt; &gt;(tee -a build.log)), or what a redirect to a process substitution prints: tee in the process substitution writes the output to the log. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`writer-function-output`** — A value made from a secret that the body of a shell function prints, where a call of the function with no arguments is a command of a pipeline whose last command is not a simple command and writes to $GITHUB_STEP_SUMMARY (f | { cat; } &gt;&gt;"$GITHUB_STEP_SUMMARY"), or where the body of a function that a call with arguments runs calls the function (g() { f; }; g a &gt;&gt;"$GITHUB_STEP_SUMMARY"): the rule reads such a pipeline and such a call by every simple command, without the bodies of the called functions, and reads only the bodies of the function the call with arguments names. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`case-arm`** — A value made from a secret that an assignment in an arm of a case statement of the shell makes, or that a command in an arm of a case statement prints (case "$GITHUB_EVENT_NAME" in push) X="${KEY:1}";; esac; echo "$X"): the rule finds the case statement and does not read the commands in the arms of the case statement. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`action-output`** — An action whose code prints a value made from a secret, where the code of the action is the own code of the action, a program that the action starts, or the post step of the action, which the runner runs at the end of the job, and where the code of the action reads the secret from an input of the action, from the environment of the step or from a file. Examples of a secret from an input of the action: GHSA-26wh-cc3r-w6pj, GHSA-4mgv-m5cm-f9h7, and the GITHUB_TOKEN that shivammathur/setup-php gives to Composer, a program that setup-php starts, where Composer prints the GITHUB_TOKEN (GHSA-5wxr-w449-57cm). Examples of a secret from a file: the post step of setup-steamcmd prints config/config.vdf, where running steamcmd +login in a step after the main step of setup-steamcmd saved the token of the Steam account (GHSA-c5qx-p38x-qf5w), and a parse error of tmatens/compose-lint up to 0.31.0 quotes the first characters of the value of a secret in a file of credentials outside the checkout, which a symlink of a pull request names in place of .compose-lint.yml (GHSA-88f4-frh5-gmcr). Applies to all finding kinds of this rule. Registry status: `limitation`; decided by `run-time`.
- **`remote-callee`** — A job or a step inside a reusable workflow of another repository (uses: owner/repo/.github/workflows/&lt;file&gt;@&lt;ref&gt;) whose content the fact workflow.definition does not give. For every rule: a run that does not ask the fact (a run without --online and without the answer in --facts). For a quality rule, also: a run where the linter asked the fact and got no answer (an answer of unknown: the GitHub API did not give the file), and a call deeper than the 3 levels of reusable workflows that the linter reads, for which the linter does not ask the fact. The rule reads a reusable workflow of another repository only from the answer of workflow.definition. For a rule that is not a quality rule (a rule with a threat), the last two forms are the inconclusive kind remote-callee-unknown, not this form. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.

{{< /details >}}

### Inconclusive results

These places are surfaced as inconclusive. Review the place; when the declared uncertainty concerns an external fact, supplying it may resolve the result. `--accept` records a reviewed inconclusive result.

{{< details "2 declared inconclusive results" >}}

- **`call-body-unknown`** — A call of a function after the rule has read the bodies of the functions at 4,096 calls in the script, such as a call after a chain of functions in which each function calls the next function twice (f1() { f0; f0; }; ... f13() { f12; f12; }; f13; w): the rule does not read the bodies of the functions at the calls past the 4,096 calls, so the rule does not decide the assignments, the writes, the prints and the requests in the bodies of the functions at the calls past the 4,096 calls. Registry status: `todo`; requires `same-file`.
- **`remote-callee-unknown`** — A job that calls a reusable workflow of another repository, when the linter asked the fact workflow.definition for the reusable workflow and got no answer (the token that the linter uses cannot read the file, the file is larger than the limit, or the linter has used up the requests it may send to the GitHub API), or when the call is deeper than the 3 levels of reusable workflows that the linter reads, for which the linter does not ask the fact: the rule does not read the jobs and the steps of the reusable workflow. Registry status: `todo`; requires `fact`.

{{< /details >}}

### Known false-positive forms

A fact listed for a form can remove that finding when the answer rules out its consequence.

{{< details "14 declared known false-positive forms" >}}

- **`branch-not-run`** — An assignment in a branch of if, after &amp;&amp; or ||, in the body of a loop, or in the body of a function called there, that bash does not run (if false; then s=$KEY; fi): the rule does not read the value of a condition, so the rule reads the assignment as one that may run, and reads the variable as one that may hold the value of the assignment. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`writer-body`** — A value made from a secret that the body of a shell function prints after an exec in the body points the standard output elsewhere, after a return in the body, or with a redirect of the print that points the standard output elsewhere, where a call of the function with arguments writes to $GITHUB_STEP_SUMMARY (f() { exec &gt;/dev/null; echo "${KEY:1}"; }; f a &gt;&gt;"$GITHUB_STEP_SUMMARY"): the job summary gets nothing from the print; the rule reads what such a call writes from every command of the body of the function, and does not read where the commands of the body point the standard output or which commands of the body run. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`pipeline-descriptor`** — A value made from a secret that a command of a $( ) prints after an exec in the $( ) points the standard output at a file descriptor that an exec before a pipeline opened, where the $( ) is in a word of a command of the pipeline and the last command of the pipeline writes to $GITHUB_STEP_SUMMARY (exec 3&gt;/dev/null; echo "$(exec &gt;&amp;3; echo "${KEY:1}")" | cat &gt;&gt;"$GITHUB_STEP_SUMMARY"): the print goes where the file descriptor points, not to the value of the $( ), so the job summary gets nothing from the print; the rule reads such a pipeline without the file descriptors that the commands before the pipeline opened. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`pipeline-compound`** — A value made from a secret that a command of a pipeline prints elsewhere than the pipe, by a redirect of the command or after an exec in a $( ) of the command, where the last command of the pipeline is not a simple command and writes to $GITHUB_STEP_SUMMARY (echo "$(exec &gt;/dev/null; echo "${KEY:1}")" | { cat; } &gt;&gt;"$GITHUB_STEP_SUMMARY"): the job summary gets nothing from the print; the rule reads such a pipeline by every simple command, and does not read where the commands point the standard output. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`failing-pipe-redirect`** — A value made from a secret that a pipeline writes to $GITHUB_STEP_SUMMARY, where a redirect of the last command of the pipeline copies a file descriptor that is not open (echo "${KEY:1}" | cat &gt;&amp;3 &gt;&gt;"$GITHUB_STEP_SUMMARY"): bash does not run the last command, so the job summary gets nothing; the rule reads the last command of such a pipeline as writing to the job summary, and does not read whether a redirect of the last command fails. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`background-write`** — A value made from a secret that a command, which the script runs in the background (&amp;) with no wait for the command, writes to $GITHUB_ENV after the shell of the script ends (for example: (sleep 5; echo "P=${KEY:1}" &gt;&gt; "$GITHUB_ENV") &amp;): a write that the command makes after the shell of the script ends does not reach the steps after the step, so the header of a later step does not print the value; the rule reads the write as a write that reaches $GITHUB_ENV, because whether the command writes before the shell of the script ends depends on how long the commands take when the step runs. Applies to all finding kinds of this rule. Registry status: `limitation`; decided by `run-time`.
- **`masked-encoding`** — A value the shell made that is a form the runner registers: the base64 of the value without a line break and not folded (base64 -w0, echo -n), the base64 of a value whose length is a multiple of 3, with the line break base64 writes (the head of the output is the base64 of the value, which the runner masks; the last characters left in the log encode the line break alone), or jq -c . of a secret whose JSON is already in the form jq -c writes. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`secret-lines`** — Whole lines of a secret of the secrets context with more than one line, taken by head, tail, grep or sed -n: for a secret of the secrets context, the runner registers each line of the secret. Applies to all finding kinds of this rule. Registry status: `limitation`; decided by `run-time`.
- **`other-mask`** — A value registered by a ::add-mask:: of an expression or of another variable holding the same value, by core.setSecret of actions/github-script, or by an action. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`unchanged-value`** — A command or an expansion that gives a value of one line as the value was: tr -d '\n', head -n1, sort or uniq of one line, ${X%$'\n'}, a sed that does not match; the runner masks the value of the secret. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`filter-result`** — A command that changes the input, whose program gives a value that holds nothing of the input: jq 'type == "array"', jq length and the like; the output does not give the value of the secret. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`function-calls`** — The body of a function that prints an argument or a variable, where the call that carries the value made from a secret sends the output to a file, or where a ::add-mask:: that comes before the call, but after the body in the text, registers the value: the rule reads the body with the arguments of every call, and compares a ::add-mask:: with the body by the place in the text. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`private-repository`** — A private or internal repository, where the value is secret-in-log.private: whoever may read the repository reads the value. Applies to: `secret-in-log.public`. Facts that can resolve this form: `repo.public`.
- **`actions-not-allowed`** — A workflow whose run GitHub does not start, or a job that GitHub fails in the step "Set up job", because of the setting of allowed actions of GitHub (the fact repo.allowed-actions, which the quality rule allowed-actions reads): GitHub does not start a run of a workflow that has a uses, or that calls a reusable workflow that has a uses, that the setting does not allow, and fails a job before any step of the job runs when a step of a composite action that the job runs has a uses that the setting does not allow, or when the setting requires a full commit SHA and a step names an action by a tag or a branch. The harm that the finding reports happens only when GitHub runs the workflow or the job, and the rule does not read repo.allowed-actions. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.

{{< /details >}}

## Inspect this rule

With `sisakulint` on `PATH`:

```bash
sisakulint --explain secret-in-log
sisakulint --root . --rule secret-in-log --format json
sisakulint --examples=secret-in-log --html secret-in-log-examples.html
```

The first command prints the complete rule contract. The second runs only this rule on the current repository. The third renders the release’s embedded examples using each example’s own fact answers. When a repository fact is needed, supply `--repo owner/name` together with appropriate `--facts`, `--fact`, or `--online` options.

## Sources

- [Rule declaration and implementation, v0.4.2](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/rules/secretinlog.go).
- [Released finding fixtures](https://github.com/gh-intel/sisakulint/tree/v0.4.2/actions/rules/examples/true-positive/secret-in-log).
- [Released counterexample fixtures](https://github.com/gh-intel/sisakulint/tree/v0.4.2/actions/rules/examples/true-negative/secret-in-log).
- [Registry contract](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/lint/schema/registry-v0.json) and [rule selection](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/lint/defaultrun.go).
- [CLI and report behavior](https://github.com/gh-intel/sisakulint/blob/v0.4.2/README.md).
