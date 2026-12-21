---
title: "unmasked-secret-exposure"
weight: 39
---

# `unmasked-secret-exposure`

**Security rule**

A value taken out of a secret by fromJSON is written where the runner prints it, and the runner masks only whole secrets.

This page follows the [Rule declaration](https://github.com/gh-intel/sisakulint/blob/v0.4.5/actions/rules/unmaskedsecretexposure.go) and its released registry. [All current rules and reference version]({{< ref "docs/rules/_index.md" >}}).

<!-- sisakulint-rule-lesson:start -->

## Understand the problem

Extracting a field from a JSON secret in a GitHub expression can expose it before the script starts. The runner prints some evaluated step metadata, including the environment header, and masks registered secret strings. A JSON field can differ from the complete secret that was registered for masking.

### Follow the example

The example uses `fromJSON(secrets.AZURE_CREDENTIALS)` to populate separate environment variables. The client secret can appear in the step header as its own value. Adding an `add-mask` command inside that same step is too late for a header already printed by the runner.

The following YAML is an analysis example adapted from the released fixtures. Its action references, sample files, and supplied facts illustrate the rule; they are not a deployment recipe.

```yaml
on: push
permissions: {}
jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - name: log in to azure
        env:
          CLIENT_ID: ${{ fromJSON(secrets.AZURE_CREDENTIALS).clientId }}
          CLIENT_SECRET: ${{ fromJSON(secrets.AZURE_CREDENTIALS).clientSecret }}
        run: az login --service-principal -u "$CLIENT_ID" -p "$CLIENT_SECRET" --tenant contoso.onmicrosoft.com
```

### Change the relevant boundary

Store sensitive fields as separate secrets when they must be used separately, as in the comparison. Another design is to pass the whole secret to a controlled process and extract the needed values without exposing them through logged expression fields; review masking before any subsequent output. Choose the design according to the action's actual input contract.

```yaml
on: push
permissions: {}
jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - name: log in to azure
        env:
          CLIENT_ID: ${{ secrets.AZURE_CLIENT_ID }}
          CLIENT_SECRET: ${{ secrets.AZURE_CLIENT_SECRET }}
        run: az login --service-principal -u "$CLIENT_ID" -p "$CLIENT_SECRET" --tenant contoso.onmicrosoft.com
```

### Read the result in context

This rule concerns expression-level extraction into supported logged places. Shell-derived leakage is handled by secret-in-log. Neither rule promises that all application errors, tracing, or third-party action logs will preserve secrecy, so avoid printing credential values even when masking is expected.

| Input | Selected-rule result | Exit status |
|---|---|---|
| Problem example | `unmasked-secret-exposure.public` (2 confirmed) | `1` |
| Comparison example | No finding from this selected rule | `0` |

These results were reproduced with the official **v0.4.5** binary, selecting only this rule and using the corresponding fixture facts. No workflow command was executed. A zero result for the comparison is scoped to this rule and these facts; other rules can still report findings. Quality findings do not set security exit bits.

[Problem source](https://github.com/gh-intel/sisakulint/blob/v0.4.5/actions/rules/examples/true-positive/unmasked-secret-exposure/public.yml) · [Problem facts](https://github.com/gh-intel/sisakulint/blob/v0.4.5/actions/rules/examples/true-positive/unmasked-secret-exposure/public.facts.json) · [Comparison source](https://github.com/gh-intel/sisakulint/blob/v0.4.5/actions/rules/examples/true-negative/unmasked-secret-exposure/private+public.yml) · [Comparison facts](https://github.com/gh-intel/sisakulint/blob/v0.4.5/actions/rules/examples/true-negative/unmasked-secret-exposure/private+public.facts.json). The sources retain the fixture authors’ situation and expected-behavior notes. The displayed comparisons include focused editorial changes where a test counterexample alone would not provide a useful remedy.

To inspect the problem fixture, save its source and fact file in one directory and run:

```bash
sisakulint --root . --rule unmasked-secret-exposure \
  --facts public.facts.json \
  public.yml
```

**Related checks:** [secret-in-log]({{< ref "docs/rules/secret-in-log.md" >}}) · [secret-exposure]({{< ref "docs/rules/secret-exposure.md" >}}) · [credentials]({{< ref "docs/rules/credentials.md" >}}).

<!-- sisakulint-rule-lesson:end -->

## Scope and selection

| Property | Behavior |
|---|---|
| Rule ID | `unmasked-secret-exposure` |
| Inputs | workflow files |
| Default selection | `always` |
| Maximum severity | `critical`; individual finding kinds are listed below |

Runs in the default selection unless `--skip-rule` excludes it.

Severity belongs to the finding kind. Certainty is separate: a finding can be `confirmed` or depend on an unanswered fact (`conditional`); a place that the rule cannot decide is reported as `inconclusive`. See [reading results]({{< ref "docs/rules/_index.md" >}}#reading-results).

**Expected state:** Each value is a secret of its own, secrets.NAME.

## Findings and remedies

The detection text below is the release registry’s template. Braced names stand for report arguments; it is not an example of scan output.

### `unmasked-secret-exposure.private`

**Severity:** `high`.

```text
a value taken out of the secrets {secrets} is written where the runner prints it
```

**Consequence:** The runner masks only whole secrets, and a value taken out of a secret is not a whole secret. When a step has such a value in its env, with or run, the runner prints the value unmasked in the header of the step, before the step runs. When a container has such a value in its env, or in the username of its credentials, the runner prints the value unmasked in the docker commands that the runner prints at the start of the job, before any step runs. Whoever has read access to the repository reads the value in the log, which is kept for 90 days by default.

**Remedy:** Store each value in a secret of its own, secrets.NAME; delete the logs that have it and rotate it.

**Facts used by this finding kind:** `repo.public`.

[Finding fixture](https://github.com/gh-intel/sisakulint/blob/v0.4.5/actions/rules/examples/true-positive/unmasked-secret-exposure/private.yml) · [Counterexample fixture](https://github.com/gh-intel/sisakulint/blob/v0.4.5/actions/rules/examples/true-negative/unmasked-secret-exposure/private+public.yml).

### `unmasked-secret-exposure.public`

**Severity:** `critical`.

```text
a value taken out of the secrets {secrets} is written where the runner prints it
```

**Consequence:** The runner masks only whole secrets, and a value taken out of a secret is not a whole secret. When a step has such a value in its env, with or run, the runner prints the value unmasked in the header of the step, before the step runs. When a container has such a value in its env, or in the username of its credentials, the runner prints the value unmasked in the docker commands that the runner prints at the start of the job, before any step runs. Anyone signed in to GitHub reads the value in the log, which is kept for 90 days by default.

**Remedy:** Store each value in a secret of its own, secrets.NAME; delete the logs that have it and rotate it.

**Facts used by this finding kind:** `repo.public`.

[Finding fixture](https://github.com/gh-intel/sisakulint/blob/v0.4.5/actions/rules/examples/true-positive/unmasked-secret-exposure/public.yml) · [Counterexample fixture](https://github.com/gh-intel/sisakulint/blob/v0.4.5/actions/rules/examples/true-negative/unmasked-secret-exposure/private+public.yml).

## Automatic fixes

This rule declares **no automatic fix**. Follow the remedy for the finding and review the workflow’s behavior after changing it.

## Coverage and uncertainty

These declarations are part of the rule, not exceptions to ignore. An undetected form produces no finding of the stated kind. An inconclusive result identifies a place the analysis could not decide. A false-positive form describes a known case where the reported consequence does not occur.

### Undetected forms

The registry explains why each form does not produce the finding kinds listed. `no-added-gain` concerns this rule’s threat; it is not a general safe-workflow verdict. Forms marked `todo` or `limitation` can still have the reported consequence.

{{< details "12 declared undetected forms" >}}

- **`debug-if`** — A value taken out of a secret by fromJSON in an if, through an env that holds the secret, as an if cannot refer to the secrets context (env: CONFIG: ${{ secrets.CONFIG }} and if: fromJSON(env.CONFIG).user != ''): a rerun with debug logging prints, in the log of the run, the values that the if evaluates; a credential with read access to the repository can open the log, and a credential whose only write access is to the permission Actions can start the rerun; on 2026-10-23 a rerun with debug logging printed the value that fromJSON took out of a JSON literal in an if, in the lines ##[debug]Evaluating and ##[debug]Expanded. In the workflow file, the rule reads only the places whose values the header of a step prints in the log (the env, the run, the with and the name of the step), and not the if. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`output-with-secret`** — An output of a job whose value the rule reads as having a masked value (part-unmasked) in every run, while the value has none in some runs: a whole secret that is empty in some runs (a secret that is not set). The rule assumes that the runner drops the output, and so the rule does not follow the output to the jobs that read the output; in a run where the value has no value that the runner masks, the value taken out of a secret reaches the later job. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`called-output`** — A value taken out of a secret in an output of a reusable workflow (on.workflow_call.outputs), which a job of the caller reads with needs and prints: the rule does not follow the outputs of a called workflow to the caller. Applies to all finding kinds of this rule. Registry status: `todo`; requires `repo-file`.
- **`needs-other-place`** — A value taken out of a secret in an output of a job, read with needs in a key where GitHub does not allow the secrets context in an expression but where the runner prints the value, such as the image, options, ports or volumes of a container or a service, or defaults.run.shell; or such a value passed to a reusable workflow in the with of a job that calls the reusable workflow, where a step of the called workflow may print the value: the rule inspects only the keys where GitHub allows the secrets context. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`escaped-twice`** — ToJSON(secrets), toJSON(secrets.X), or toJSON(env.X) where the variable X of the env holds a whole secret, in the env of the job's container or of a service: the runner prints the docker create command with each value of the JSON escaped a second time, the masking of part-unmasked does not match a value escaped twice, and so the runner prints a secret that has a double quote in its value unmasked. Whether unmasked-secret-exposure reports a toJSON in the env of a container or of a service is not decided, because the harm depends on whether a secret has a double quote in its value, which the workflow does not show. secret-exposure reports toJSON(secrets) for a different harm, every secret reaching the job; no rule reports toJSON(secrets.X) or toJSON(env.X) in the env of a container. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`github-env`** — A variable that a step writes to $GITHUB_ENV and that a later step or an output of the job reads with env.NAME: the runner puts the variables that the steps write to $GITHUB_ENV over the variables of the same name in the env of the job and of the workflow, and the rule reads env.NAME only from the env written in the workflow file. So the rule does not report fromJSON(env.NAME).key when a step writes a JSON secret to $GITHUB_ENV under NAME, and the rule reads an output of the job that has env.NAME as an output that the runner drops when the env of the job has a whole secret under NAME, even when a step writes another value to $GITHUB_ENV under NAME. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`env-object-property`** — A property of a value that case gives as the whole env in some runs and another value in other runs, such as case(github.ref == 'refs/heads/main', env, vars).DB: the rule reads the value as a value without the variables of the env, so the rule does not report a value taken out of a secret that a variable of the env holds. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`unknown-os-case`** — Env.NAME whose NAME differs only in upper and lower case from the name of a variable of the env (env.db and DB), in a job whose OS the runs-on does not decide, such as a ${{ }} of a matrix or the labels of a self-hosted runner without windows: the runner matches the names of the env context in any case on Windows and only in the same case on Linux and macOS, and the rule matches the names in any case only in a job whose runs-on decides Windows. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`shell-derived`** — A value taken out of a secret in the shell, such as by jq, and printed. Applies to all finding kinds of this rule. Registry status: `other-rule`.
- **`json-scalar`** — A secret whose value is a JSON number, or a JSON string of 8 characters or fewer with its quotes, read whole by fromJSON: a value without its quotes is masked (part-unmasked) only when it is longer than 8 characters, and the rule takes the value as an object it does not print. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`whole-map`** — A whole env, with, container env or container credentials written as one ${{ }} of a secret read by fromJSON, such as env: ${{ fromJSON(secrets.J) }}: the authors of the rule have not checked whether GitHub accepts that form, and whether the runner then prints each value of the secret. In the same way, env.NAME where the whole env of the step or of the job is written as one ${{ }}: the rule skips the env written as one ${{ }} and reads env.NAME from the env of the levels above the env written as one ${{ }} (the env of the job and of the workflow for a step, the env of the workflow for a job), so the rule misses a secret that the env written as one ${{ }} has under NAME. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`remote-callee`** — A job or a step inside a reusable workflow of another repository (uses: owner/repo/.github/workflows/&lt;file&gt;@&lt;ref&gt;) whose content the fact workflow.definition does not give. For every rule: a run that does not ask the fact (a run without --online and without the answer in --facts). For a quality rule, also: a run where the linter asked the fact and got no answer (an answer of unknown: the GitHub API did not give the file), and a call deeper than the 3 levels of reusable workflows that the linter reads, for which the linter does not ask the fact. The rule reads a reusable workflow of another repository only from the answer of workflow.definition. For a rule that is not a quality rule (a rule with a threat), the last two forms are the inconclusive kind remote-callee-unknown, not this form. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.

{{< /details >}}

### Inconclusive results

These places are surfaced as inconclusive. Review the place; when the declared uncertainty concerns an external fact, supplying it may resolve the result. `--accept` records a reviewed inconclusive result.

{{< details "1 declared inconclusive results" >}}

- **`remote-callee-unknown`** — A job that calls a reusable workflow of another repository, when the linter asked the fact workflow.definition for the reusable workflow and got no answer (the token that the linter uses cannot read the file, the file is larger than the limit, or the linter has used up the requests it may send to the GitHub API), or when the call is deeper than the 3 levels of reusable workflows that the linter reads, for which the linter does not ask the fact: the rule does not read the jobs and the steps of the reusable workflow. Registry status: `todo`; requires `fact`.

{{< /details >}}

### Known false-positive forms

A fact listed for a form can remove that finding when the answer rules out its consequence.

{{< details "11 declared known false-positive forms" >}}

- **`registered-earlier`** — A value an earlier step of the job registered with ::add-mask::, in the env, with, run or name of a later step: the value is masked there (part-unmasked). It is not masked, and so this rule reports with no false positive, a value in the env of the job or of the workflow, because the header of the step that registers the value prints that env before the registration, and a value in the env or in the username of the credentials of a container, because the runner prints those at the start of the job, before any step runs. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`registered-output`** — A value that a step of a job registered with ::add-mask::, in an output of the job, which a later job reads with needs: the runner drops an output whose value contains a value masked as part-unmasked says, and the later job gets an empty value. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`env-object-key`** — A value that fromJSON reads back out of the JSON of the whole env, such as fromJSON(toJSON(env)).TOKEN, where the variable TOKEN of the env holds the whole secret TOKEN or toJSON(secrets): the value is the whole secret TOKEN or the JSON of the secrets context, masked as part-unmasked says; the rule reads the JSON of the whole env as a JSON secret, and reads each value that fromJSON reads out of the JSON of the whole env as a value taken out of a secret. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`masked-alternative`** — An output of a job whose value has A || B where A is a whole secret and B is not a literal, such as ${{ secrets.TOKEN || github.ref }}-${{ fromJSON(secrets.DB).pass }}: a secret that is set is not empty, so A || B is the secret in every run, and the output has a masked value (part-unmasked), so the runner drops it; the rule reads A || B as the secret in every run only when A is secrets.NAME or secrets['NAME'] and each operand after A is a literal, such as secrets.TOKEN || '', and otherwise reads A || B as either A or B, and so reads the output as an output that the runner may keep. When the secret is not set, the output has no value that the runner masks, and the finding is right. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`env-property`** — An output of a job whose value has a property NAME of a value that is the whole env, such as (github.repository != '' &amp;&amp; env).TOKEN, where the variable TOKEN of the env holds a whole secret and the condition before env is true in every run: the value is the whole secret, and the runner drops the output; the rule reads (A &amp;&amp; env).NAME as the variable NAME of the env in every run only when A is a literal that is truthy or github.event_name != '', and otherwise as the variable or null, and so reads the output as an output that the runner may keep. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`env-index`** — Env[INDEX] whose INDEX the workflow file does not write as a name, such as env[matrix.key]: the rule reads env[INDEX] as any one variable of the env. So the rule reports a value taken out of a secret by fromJSON(env[INDEX]).key when a variable of the env holds a secret and INDEX names a variable without a secret in every run, and the rule reports an output of the job that has env[INDEX] and a value taken out of a secret when INDEX names a variable with a whole secret in every run, an output that the runner drops. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`unknown-os-case`** — Env.NAME in a job whose OS the runs-on does not decide, where the env of a nearer level has a variable whose name differs from NAME only in upper and lower case and the env of a farther level holds a secret under NAME (db: plain in the env of the job and DB: ${{ secrets.DB }} in the env of the workflow): on Windows, the variable of the nearer level replaces the variable of the farther level, so env.NAME has no secret; in a job whose OS the runs-on does not decide, the rule matches the names only in the same case and reads the secret of the farther level. In a job whose OS the runs-on does not decide, the rule also reports an output of the job that has env.NAME and a value taken out of a secret, as an output that the runner may keep, when one of the variables whose names differ only in upper and lower case holds a whole secret: the runner drops the output on the OS where env.NAME is the whole secret. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`whole-map`** — Env.NAME where the whole env of the step or of the job is written as one ${{ }} that may have a variable under NAME, and the env of a level above holds a secret under NAME: the variable of the env written as one ${{ }} replaces the variable of the level above, so env.NAME may have no secret; the rule skips the env written as one ${{ }} and reads the secret of the level above. In the same way, the rule reports an output of the job that has env.NAME and a value taken out of a secret, as an output that the runner may keep, when the env of a level above holds a whole secret under NAME; the runner drops the output when the env written as one ${{ }} has no variable under NAME. The authors of the rule have not checked whether GitHub accepts an env written as one ${{ }}. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`github-env`** — FromJSON(env.NAME).key, where the env of the job or of the workflow has a JSON secret under NAME and a step before writes a value without a secret to $GITHUB_ENV under NAME: the runner puts the value of $GITHUB_ENV over the env of the job and of the workflow, so env.NAME has no secret; the rule reads env.NAME only from the env written in the workflow file. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`private-repository`** — A private or internal repository, where the value is unmasked-secret-exposure.private: the readers of its log are those of the precondition readable-log (anyone signed in to GitHub reads the logs of a public repository (repo.public true), those with read access the logs of a private or internal one, where every member of the enterprise has read access to an internal one, for 90 days by default). Applies to: `unmasked-secret-exposure.public`. Facts that can resolve this form: `repo.public` (the answer `false` removes the finding).
- **`actions-not-allowed`** — A workflow whose run GitHub does not start, or a job that GitHub fails in the step "Set up job", because of the setting of allowed actions of GitHub (the fact repo.allowed-actions, which the quality rule allowed-actions reads): GitHub does not start a run of a workflow that has a uses, or that calls a reusable workflow that has a uses, that the setting does not allow, and fails a job before any step of the job runs when a step of a composite action that the job runs has a uses that the setting does not allow, or when the setting requires a full commit SHA and a step names an action by a tag or a branch. The harm that the finding reports happens only when GitHub runs the workflow or the job, and the rule does not read repo.allowed-actions. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.

{{< /details >}}

## Inspect this rule

With `sisakulint` on `PATH`:

```bash
sisakulint --explain unmasked-secret-exposure
sisakulint --root . --rule unmasked-secret-exposure --format json
sisakulint --examples=unmasked-secret-exposure --html unmasked-secret-exposure-examples.html
```

The first command prints the complete rule contract. The second runs only this rule on the current repository. The third renders the release’s embedded examples using each example’s own fact answers. When a repository fact is needed, supply `--repo owner/name` together with appropriate `--facts`, `--fact`, or `--online` options.

## Sources

- [Rule declaration and implementation, v0.4.5](https://github.com/gh-intel/sisakulint/blob/v0.4.5/actions/rules/unmaskedsecretexposure.go).
- [Released finding fixtures](https://github.com/gh-intel/sisakulint/tree/v0.4.5/actions/rules/examples/true-positive/unmasked-secret-exposure).
- [Released counterexample fixtures](https://github.com/gh-intel/sisakulint/tree/v0.4.5/actions/rules/examples/true-negative/unmasked-secret-exposure).
- [Registry contract](https://github.com/gh-intel/sisakulint/blob/v0.4.5/actions/lint/schema/registry-v0.json) and [rule selection](https://github.com/gh-intel/sisakulint/blob/v0.4.5/actions/lint/defaultrun.go).
- [CLI and report behavior](https://github.com/gh-intel/sisakulint/blob/v0.4.5/README.md).
