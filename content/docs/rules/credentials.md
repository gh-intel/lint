---
title: "credentials"
weight: 23
---

# `credentials`

**Security rule**

The password of a registry is written in the workflow, where whoever reads the repository reads it, and its history keeps it, or is read from a configuration variable (vars.NAME), whose value GitHub keeps as plain text.

This page follows the [Rule declaration](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/credentials.go) and its released registry. [All current rules and reference version]({{< ref "docs/rules/_index.md" >}}).

<!-- sisakulint-rule-lesson:start -->

## Understand the problem

A container registry password is a credential even when it appears only in a setup field and never reaches a `run:` script. A literal password becomes part of repository history. A configuration variable is also the wrong storage boundary for a secret: `vars` values are configuration, not GitHub encrypted secrets.

### Follow the example

This example supplies registry authentication from configuration variables. Moving a password out of a literal YAML string has not moved it into secret storage. Anyone with access to the relevant plain-text configuration can recover it, and the workflow continues authenticating with that value.

The following YAML is an analysis example adapted from the released fixtures. Its action references, sample files, and supplied facts illustrate the rule; they are not a deployment recipe.

```yaml
on: push
jobs:
  a:
    runs-on: ubuntu-latest
    container:
      image: ghcr.io/o/build@sha256:0000000000000000000000000000000000000000000000000000000000000000
      credentials:
        username: u
        password: ${{ vars.REGISTRY_PASSWORD }}
    steps:
      - run: echo "$REGISTRY_PASSWORD"
        env:
          REGISTRY_PASSWORD: ${{ vars.REGISTRY_PASSWORD }}
```

### Change the relevant boundary

Store the password in an appropriately scoped secret and reference that secret in `credentials.password`, as in the comparison. Use only the registry permissions and lifetime that the job needs. If the credential was previously committed or otherwise exposed, revoke or rotate it; changing the YAML does not remove copies in commits, forks, or logs.

```yaml
on: push
jobs:
  a:
    runs-on: ubuntu-latest
    container:
      image: ghcr.io/o/build@sha256:0000000000000000000000000000000000000000000000000000000000000000
      credentials:
        username: ${{ vars.REGISTRY_USER }}
        password: ${{ secrets.REGISTRY_PASSWORD }}
    steps:
      - run: echo "$REGISTRY_USER"
        env:
          REGISTRY_USER: ${{ vars.REGISTRY_USER }}
```

### Read the result in context

A password expression that reads `vars` only to choose between secrets, such as `vars.USE_A == 'true' && secrets.A || secrets.B`, gives the inconclusive `password-expr`, not this finding. This rule checks the supported container and service credential fields. It is not a general repository secret scanner and cannot determine whether an arbitrary string elsewhere is a real credential. There is no automatic fix because selecting, provisioning, and rotating a replacement credential requires an external decision.

| Input | Selected-rule result | Exit status |
|---|---|---|
| Problem example | `credentials.configuration-variable` (1 confirmed) | `1` |
| Comparison example | No finding from this selected rule | `0` |

These results were reproduced with the official **v0.5.0** binary, selecting only this rule and using the corresponding fixture facts. No workflow command was executed. A zero result for the comparison is scoped to this rule and these facts; other rules can still report findings. Quality findings do not set security exit bits.

[Problem source](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-positive/credentials/configuration-variable.yml) · [Problem facts](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-positive/credentials/configuration-variable.facts.json) · [Comparison source](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-negative/credentials/configuration-variable.yml) · [Comparison facts](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-negative/credentials/configuration-variable.facts.json). The sources retain the fixture authors’ situation and expected-behavior notes. The displayed comparisons include focused editorial changes where a test counterexample alone would not provide a useful remedy.

To inspect the problem fixture, save its source and fact file in one directory and run:

```bash
sisakulint --root . --rule credentials \
  --facts configuration-variable.facts.json \
  configuration-variable.yml
```

**Related checks:** [secret-exposure]({{< ref "docs/rules/secret-exposure.md" >}}) · [secret-in-log]({{< ref "docs/rules/secret-in-log.md" >}}) · [secrets-in-artifacts]({{< ref "docs/rules/secrets-in-artifacts.md" >}}).

<!-- sisakulint-rule-lesson:end -->

## Scope and selection

| Property | Behavior |
|---|---|
| Rule ID | `credentials` |
| Inputs | workflow files |
| Default selection | `always` |
| Maximum severity | `critical`; individual finding kinds are listed below |

Runs in the default selection unless `--skip-rule` excludes it.

Severity belongs to the finding kind. Certainty is separate: a finding can be `confirmed` or depend on an unanswered fact (`conditional`); a place that the rule cannot decide is reported as `inconclusive`. See [reading results]({{< ref "docs/rules/_index.md" >}}#reading-results).

**Expected state:** The password is read from a secret of the repository, ${{ secrets.NAME }}.

## Findings and remedies

The detection text below is the release registry’s template. Braced names stand for report arguments; it is not an example of scan output.

### `credentials.public`

**Severity:** `critical`.

```text
the password of {container} is written in the workflow
```

**Consequence:** Anyone reads it in a public repository, and its history keeps it.

**Remedy:** Revoke the password, and pass a new one from a secret of the repository.

**Facts used by this finding kind:** `repo.public`.

[Finding fixture](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-positive/credentials/public.yml) · [Counterexample fixture](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-negative/credentials/private+public.yml).

### `credentials.private`

**Severity:** `high`.

```text
the password of {container} is written in the workflow
```

**Consequence:** Whoever reads the repository reads it, and its history keeps it if the repository is made public.

**Remedy:** Revoke the password, and pass a new one from a secret of the repository.

**Facts used by this finding kind:** `repo.public`.

[Finding fixture](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-positive/credentials/private.yml) · [Counterexample fixture](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-negative/credentials/private+public.yml).

### `credentials.configuration-variable`

**Severity:** `medium`.

```text
the password of {container} is read from a configuration variable: {password}
```

**Consequence:** GitHub keeps the value of a configuration variable as plain text: the runner does not mask the value in the log of a workflow run, and the REST API gives the value to whoever may read the configuration variables of the repository, such as an app that has the Variables permission on the repository.

**Remedy:** Revoke the password, and pass a new one from a secret of the repository, ${{ secrets.NAME }}.

[Finding fixture](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-positive/credentials/configuration-variable.yml) · [Counterexample fixture](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-negative/credentials/configuration-variable.yml).

## Automatic fixes

This rule declares **no automatic fix**. Follow the remedy for the finding and review the workflow’s behavior after changing it.

## Coverage and uncertainty

These declarations are part of the rule, not exceptions to ignore. An undetected form produces no finding of the stated kind. An inconclusive result identifies a place the analysis could not decide. A false-positive form describes a known case where the reported consequence does not occur.

### Undetected forms

The registry explains why each form does not produce the finding kinds listed. `no-added-gain` concerns this rule’s threat; it is not a general safe-workflow verdict. Forms marked `todo` or `limitation` can still have the reported consequence.

{{< details "3 declared undetected forms" >}}

- **`action-input`** — A credential written in the with of a step, such as the password of docker/login-action: which inputs of an action are credentials is not known. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.
- **`run-command`** — A password written in a run: docker login -p. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`remote-callee`** — A job or a step inside a reusable workflow of another repository (uses: owner/repo/.github/workflows/&lt;file&gt;@&lt;ref&gt;) whose content the fact workflow.definition does not give. For every rule: a run that does not ask the fact (a run without --online and without the answer in --facts). For a quality rule, also: a run where the linter asked the fact and got no answer (an answer of unknown: the GitHub API did not give the file), and a call deeper than the 3 levels of reusable workflows that the linter reads, for which the linter does not ask the fact. The rule reads a reusable workflow of another repository only from the answer of workflow.definition. For a rule that is not a quality rule (a rule with a threat), the last two forms are the inconclusive kind remote-callee-unknown, not this form. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.

{{< /details >}}

### Inconclusive results

These places are surfaced as inconclusive. Review the place; when the declared uncertainty concerns an external fact, supplying it may resolve the result. `--accept` records a reviewed inconclusive result.

{{< details "2 declared inconclusive results" >}}

- **`password-expr`** — A password read from a context other than secrets and vars: env, inputs, matrix; a password that reads vars only to decide which value is the password, as in vars.USE_A == 'true' &amp;&amp; secrets.A || secrets.B, where the rule does not follow which values the expression gives; also a container, or the services, written as a whole ${{ }}, whose credentials the rule does not see. Registry status: `todo`; requires `same-file`.
- **`remote-callee-unknown`** — A job that calls a reusable workflow of another repository, when the linter asked the fact workflow.definition for the reusable workflow and got no answer (the token that the linter uses cannot read the file, the file is larger than the limit, or the linter has used up the requests it may send to the GitHub API), or when the call is deeper than the 3 levels of reusable workflows that the linter reads, for which the linter does not ask the fact: the rule does not read the jobs and the steps of the reusable workflow. Registry status: `todo`; requires `fact`.

{{< /details >}}

### Known false-positive forms

A fact listed for a form can remove that finding when the answer rules out its consequence.

{{< details "1 declared known false-positive forms" >}}

- **`private-repository`** — A private or internal repository, where the password is credentials.private: whoever may read the repository reads it. Applies to: `credentials.public`. Facts that can resolve this form: `repo.public` (the answer `false` removes the finding).

{{< /details >}}

## Inspect this rule

With `sisakulint` on `PATH`:

```bash
sisakulint --explain credentials
sisakulint --root . --rule credentials --format json
sisakulint --examples=credentials --html credentials-examples.html
```

The first command prints the complete rule contract. The second runs only this rule on the current repository. The third renders the release’s embedded examples using each example’s own fact answers. When a repository fact is needed, supply `--repo owner/name` together with appropriate `--facts`, `--fact`, or `--online` options.

## Sources

- [Rule declaration and implementation, v0.5.0](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/credentials.go).
- [Released finding fixtures](https://github.com/gh-intel/sisakulint/tree/v0.5.0/actions/rules/examples/true-positive/credentials).
- [Released counterexample fixtures](https://github.com/gh-intel/sisakulint/tree/v0.5.0/actions/rules/examples/true-negative/credentials).
- [Registry contract](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/lint/schema/registry-v0.json) and [rule selection](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/lint/defaultrun.go).
- [CLI and report behavior](https://github.com/gh-intel/sisakulint/blob/v0.5.0/README.md).
