---
title: "permissions"
weight: 30
---

# `permissions`

**Security rule**

A job's GITHUB_TOKEN may write more than the job needs, write-all or the repository's default when no permissions are written; every action, reusable workflow and package the job runs holds it, and one whose maintainer turns or is taken over writes to the repository with it.

This page follows the [Rule declaration](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/permissions.go) and its released registry. [All current rules and reference version]({{< ref "docs/rules/_index.md" >}}).

<!-- sisakulint-rule-lesson:start -->

## Understand the problem

`GITHUB_TOKEN` is a capability available to code executing in the job. A job can run third-party actions, package install scripts, and other dependencies. If that code is compromised, its effective token permissions determine what it can change in the repository. Broad permissions increase the impact of an otherwise separate supply-chain compromise.

### Follow the example

The example grants `write-all`, making every available token scope writable. The declaration is a policy-level exposure; the linter has not demonstrated that the action in this example is malicious. An omitted declaration can be conditional because its effect depends on the repository's default-token setting.

The following YAML is an analysis example adapted from the released fixtures. Its action references, sample files, and supplied facts illustrate the rule; they are not a deployment recipe.

```yaml
on: push
permissions: write-all
jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
      - run: npm ci && npm test
```

### Change the relevant boundary

Declare only the scopes the job actually needs. The comparison uses a read-only permission set. A build-only job can often start from `permissions: {}` or `contents: read`, while a release job may need a targeted write scope. Review its real API operations rather than copying one permission set into all jobs.

```yaml
on: push
permissions:
  contents: read
jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
      - run: npm ci && npm test
```

### Read the result in context

The released rule reports `write-all` and unwritten permissions; it does not infer every minimum scope from arbitrary scripts or report every excessive explicit grant. In particular, OIDC and custom secrets need their own review. There is no automatic fix because reducing scopes can break necessary behavior that is not visible from the YAML alone.

| Input | Selected-rule result | Exit status |
|---|---|---|
| Problem example | `permissions.write-all` (1 confirmed) | `1` |
| Comparison example | No finding from this selected rule | `0` |

These results were reproduced with the official **v0.5.0** binary, selecting only this rule and using the corresponding fixture facts. No workflow command was executed. A zero result for the comparison is scoped to this rule and these facts; other rules can still report findings. Quality findings do not set security exit bits.

[Problem source](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-positive/permissions/write-all.yml) · [Problem facts](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-positive/permissions/write-all.facts.json) · [Comparison source](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-negative/permissions/write-all.yml) · [Comparison facts](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-negative/permissions/write-all.facts.json). The sources retain the fixture authors’ situation and expected-behavior notes. The displayed comparisons include focused editorial changes where a test counterexample alone would not provide a useful remedy.

To inspect the problem fixture, save its source and fact file in one directory and run:

```bash
sisakulint --root . --rule permissions \
  --facts write-all.facts.json \
  write-all.yml
```

**Related checks:** [dangerous-triggers]({{< ref "docs/rules/dangerous-triggers.md" >}}) · [secret-exposure]({{< ref "docs/rules/secret-exposure.md" >}}) · [commit-sha]({{< ref "docs/rules/commit-sha.md" >}}).

<!-- sisakulint-rule-lesson:end -->

## Scope and selection

| Property | Behavior |
|---|---|
| Rule ID | `permissions` |
| Inputs | workflow files |
| Default selection | `always` |
| Maximum severity | `high`; individual finding kinds are listed below |

Runs in the default selection unless `--skip-rule` excludes it.

Severity belongs to the finding kind. Certainty is separate: a finding can be `confirmed` or depend on an unanswered fact (`conditional`); a place that the rule cannot decide is reported as `inconclusive`. See [reading results]({{< ref "docs/rules/_index.md" >}}#reading-results).

**Expected state:** Permissions written on the workflow or the job with only the scopes the job needs.

## Findings and remedies

The detection text below is the release registry’s template. Braced names stand for report arguments; it is not an example of scan output.

### `permissions.write-all`

**Severity:** `high`.

```text
the permissions of {write_all} are write-all: the job's GITHUB_TOKEN may write every scope
```

**Consequence:** Code of others that the job runs, an action, a reusable workflow or a package a script installs, writes to the repository with the token if its maintainer turns it or loses it to an attacker: pushes, releases, packages.

**Remedy:** Write permissions on the job with only the scopes it needs.

[Finding fixture](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-positive/permissions/write-all.yml) · [Counterexample fixture](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-negative/permissions/write-all.yml).

### `permissions.unwritten`

**Severity:** `high`.

```text
neither the job nor the workflow writes permissions: the job's GITHUB_TOKEN has the repository's default, which may write
```

**Consequence:** Code of others that the job runs, an action, a reusable workflow or a package a script installs, writes to the repository with the token if its maintainer turns it or loses it to an attacker: pushes, releases, packages.

**Remedy:** Write permissions on the workflow or the job with only the scopes it needs, permissions: {} when it needs none.

**Facts used by this finding kind:** `repo.default-token-write`.

[Finding fixture](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-positive/permissions/unwritten.yml) · [Counterexample fixture](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-negative/permissions/unwritten.yml).

## Automatic fixes

This rule declares **no automatic fix**. Follow the remedy for the finding and review the workflow’s behavior after changing it.

## Coverage and uncertainty

These declarations are part of the rule, not exceptions to ignore. An undetected form produces no finding of the stated kind. An inconclusive result identifies a place the analysis could not decide. A false-positive form describes a known case where the reported consequence does not occur.

### Undetected forms

The registry explains why each form does not produce the finding kinds listed. `no-added-gain` concerns this rule’s threat; it is not a general safe-workflow verdict. Forms marked `todo` or `limitation` can still have the reported consequence.

{{< details "3 declared undetected forms" >}}

- **`id-token`** — A job that writes id-token write and no other scope: the rule does not report written scopes, yet code there takes an OIDC token for the clouds that trust the repository. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`written-scopes`** — A job whose written permissions give write on scopes it does not need: what it needs is what the code it runs calls with the token, which the workflow does not say; the rule reports only write-all and permissions not written. Applies to all finding kinds of this rule. Registry status: `limitation`; decided by `run-time`.
- **`remote-callee`** — A job or a step inside a reusable workflow of another repository (uses: owner/repo/.github/workflows/&lt;file&gt;@&lt;ref&gt;) whose content the fact workflow.definition does not give. For every rule: a run that does not ask the fact (a run without --online and without the answer in --facts). For a quality rule, also: a run where the linter asked the fact and got no answer (an answer of unknown: the GitHub API did not give the file), and a call deeper than the 3 levels of reusable workflows that the linter reads, for which the linter does not ask the fact. The rule reads a reusable workflow of another repository only from the answer of workflow.definition. For a rule that is not a quality rule (a rule with a threat), the last two forms are the inconclusive kind remote-callee-unknown, not this form. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.

{{< /details >}}

### Inconclusive results

These places are surfaced as inconclusive. Review the place; when the declared uncertainty concerns an external fact, supplying it may resolve the result. `--accept` records a reviewed inconclusive result.

{{< details "1 declared inconclusive results" >}}

- **`remote-callee-unknown`** — A job that calls a reusable workflow of another repository, when the linter asked the fact workflow.definition for the reusable workflow and got no answer (the token that the linter uses cannot read the file, the file is larger than the limit, or the linter has used up the requests it may send to the GitHub API), or when the call is deeper than the 3 levels of reusable workflows that the linter reads, for which the linter does not ask the fact: the rule does not read the jobs and the steps of the reusable workflow. Registry status: `todo`; requires `fact`.

{{< /details >}}

### Known false-positive forms

A fact listed for a form can remove that finding when the answer rules out its consequence.

{{< details "4 declared known false-positive forms" >}}

- **`no-third-party-code`** — A job that runs no code of others, only commands of the runner: no one else holds the token, which the rule does not tell apart. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`called-narrows`** — A job that only calls a reusable workflow of the same repository, which writes permissions that narrow the token before any code of others runs: the called workflow can only downgrade the caller's token, and the rule does not read it. Applies to all finding kinds of this rule. Registry status: `todo`; requires `repo-file`.
- **`default-token-read`** — A job that writes no permissions, in a repository whose default token is read. Applies to: `permissions.unwritten`. Facts that can resolve this form: `repo.default-token-write` (the answer `false` removes the finding).
- **`actions-not-allowed`** — A workflow whose run GitHub does not start, or a job that GitHub fails in the step "Set up job", because of the setting of allowed actions of GitHub (the fact repo.allowed-actions, which the quality rule allowed-actions reads): GitHub does not start a run of a workflow that has a uses, or that calls a reusable workflow that has a uses, that the setting does not allow, and fails a job before any step of the job runs when a step of a composite action that the job runs has a uses that the setting does not allow, or when the setting requires a full commit SHA and a step names an action by a tag or a branch. The harm that the finding reports happens only when GitHub runs the workflow or the job, and the rule does not read repo.allowed-actions. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.

{{< /details >}}

## Inspect this rule

With `sisakulint` on `PATH`:

```bash
sisakulint --explain permissions
sisakulint --root . --rule permissions --format json
sisakulint --examples=permissions --html permissions-examples.html
```

The first command prints the complete rule contract. The second runs only this rule on the current repository. The third renders the release’s embedded examples using each example’s own fact answers. When a repository fact is needed, supply `--repo owner/name` together with appropriate `--facts`, `--fact`, or `--online` options.

## Sources

- [Rule declaration and implementation, v0.5.0](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/permissions.go).
- [Released finding fixtures](https://github.com/gh-intel/sisakulint/tree/v0.5.0/actions/rules/examples/true-positive/permissions).
- [Released counterexample fixtures](https://github.com/gh-intel/sisakulint/tree/v0.5.0/actions/rules/examples/true-negative/permissions).
- [Registry contract](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/lint/schema/registry-v0.json) and [rule selection](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/lint/defaultrun.go).
- [CLI and report behavior](https://github.com/gh-intel/sisakulint/blob/v0.5.0/README.md).
