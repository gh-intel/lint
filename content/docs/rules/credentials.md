---
title: "credentials"
weight: 23
---

# `credentials`

**sisakulint v0.4.2 · Security rule**

The password of a registry is written in the workflow, where whoever reads the repository reads it, and its history keeps it, or is read from a configuration variable (vars.NAME), whose value GitHub keeps as plain text.

This page follows the [v0.4.2 rule declaration](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/rules/credentials.go) and the registry emitted by that release. [All current rules]({{< ref "docs/rules/_index.md" >}}).

## Scope and selection

| Property | v0.4.2 behavior |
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

[Finding fixture](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/rules/examples/true-positive/credentials/public.yml) · [Counterexample fixture](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/rules/examples/true-negative/credentials/private+public.yml). These are files in the public v0.4.2 tag.

### `credentials.private`

**Severity:** `high`.

```text
the password of {container} is written in the workflow
```

**Consequence:** Whoever reads the repository reads it, and its history keeps it if the repository is made public.

**Remedy:** Revoke the password, and pass a new one from a secret of the repository.

**Facts used by this finding kind:** `repo.public`.

[Finding fixture](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/rules/examples/true-positive/credentials/private.yml) · [Counterexample fixture](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/rules/examples/true-negative/credentials/private+public.yml). These are files in the public v0.4.2 tag.

### `credentials.configuration-variable`

**Severity:** `medium`.

```text
the password of {container} is read from a configuration variable: {password}
```

**Consequence:** GitHub keeps the value of a configuration variable as plain text: the runner does not mask the value in the log of a workflow run, and the REST API gives the value to whoever may read the configuration variables of the repository, such as an app that has the Variables permission on the repository.

**Remedy:** Revoke the password, and pass a new one from a secret of the repository, ${{ secrets.NAME }}.

[Finding fixture](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/rules/examples/true-positive/credentials/configuration-variable.yml) · [Counterexample fixture](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/rules/examples/true-negative/credentials/configuration-variable.yml). These are files in the public v0.4.2 tag.

## Automatic fixes

This rule declares **no automatic fix** in v0.4.2. Follow the remedy for the finding and review the workflow’s behavior after changing it.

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

- **`password-expr`** — A password read from a context other than secrets and vars: env, inputs, matrix; also a container, or the services, written as a whole ${{ }}, whose credentials the rule does not see. Registry status: `todo`; requires `same-file`.
- **`remote-callee-unknown`** — A job that calls a reusable workflow of another repository, when the linter asked the fact workflow.definition for the reusable workflow and got no answer (the token that the linter uses cannot read the file, the file is larger than the limit, or the linter has used up the requests it may send to the GitHub API), or when the call is deeper than the 3 levels of reusable workflows that the linter reads, for which the linter does not ask the fact: the rule does not read the jobs and the steps of the reusable workflow. Registry status: `todo`; requires `fact`.

{{< /details >}}

### Known false-positive forms

A fact listed for a form can remove that finding when the answer rules out its consequence.

{{< details "1 declared known false-positive forms" >}}

- **`private-repository`** — A private or internal repository, where the password is credentials.private: whoever may read the repository reads it. Applies to: `credentials.public`. Facts that can resolve this form: `repo.public`.

{{< /details >}}

## Inspect this rule

With the v0.4.2 binary on `PATH`:

```bash
sisakulint --explain credentials
sisakulint --root . --rule credentials --format json
sisakulint --examples=credentials --html credentials-examples.html
```

The first command prints the complete rule contract. The second runs only this rule on the current repository. The third renders the release’s embedded examples using each example’s own fact answers. When a repository fact is needed, supply `--repo owner/name` together with appropriate `--facts`, `--fact`, or `--online` options.

## Sources

- [Rule declaration and implementation, v0.4.2](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/rules/credentials.go).
- [Released finding fixtures](https://github.com/gh-intel/sisakulint/tree/v0.4.2/actions/rules/examples/true-positive/credentials).
- [Released counterexample fixtures](https://github.com/gh-intel/sisakulint/tree/v0.4.2/actions/rules/examples/true-negative/credentials).
- [Registry contract](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/lint/schema/registry-v0.json) and [rule selection](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/lint/defaultrun.go).
- [CLI and report behavior](https://github.com/gh-intel/sisakulint/blob/v0.4.2/README.md).
