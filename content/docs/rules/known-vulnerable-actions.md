---
title: "known-vulnerable-actions"
weight: 28
---

# `known-vulnerable-actions`

**Security rule**

A uses of another repository runs a version that an advisory of the GitHub Advisory Database says is vulnerable.

This page follows the [Rule declaration](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/knownvulnerableactions.go) and its released registry. [All current rules and reference version]({{< ref "docs/rules/_index.md" >}}).

<!-- sisakulint-rule-lesson:start -->

## Understand the problem

Pinning a dependency does not remove vulnerabilities already present in that version. This rule resolves an action reference to version information and checks advisory facts. It answers whether the selected version falls in an advisory's affected range, rather than statically proving or disproving the vulnerability inside the action implementation.

### Follow the example

The fixture pins download-artifact to a version affected by the advisory for artifact path traversal. The SHA is immutable, so commit-sha need not complain. The advisory check can still identify that a crafted archive may write outside its intended destination when this version handles it.

The following YAML is an analysis example adapted from the released fixtures. Its action references, sample files, and supplied facts illustrate the rule; they are not a deployment recipe.

```yaml
on: push
jobs:
  a:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/download-artifact@eaceaf801fd36c7dee90939fad912460b18a1ffe # v4.1.2
```

### Change the relevant boundary

Review the advisory and move to a version that fixes the relevant issue, pinning its reviewed SHA. The comparison uses the fixed version from the same advisory fixture. Confirm compatibility and consider whether earlier runs processed untrusted artifacts; changing future dependency resolution does not undo files or credentials already exposed.

```yaml
on: push
jobs:
  a:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/download-artifact@87c55149d96e628cc2ef7e6fc2aab372015aec85 # v4.1.3
```

### Read the result in context

The result depends on advisory and version-resolution facts. An empty advisory response does not certify all action internals, and a generic unpinned-reference warning is not equivalent to this version-specific finding. Write the action's name in the case that GitHub uses: `samsung/credsweeper` runs the same action as `Samsung/CredSweeper`, but with `--online` GitHub returns no advisory for that spelling, and the rule reports nothing (the undetected form `package-case`). An advisory that a facts file gives for either spelling still applies. Keep the advisory data fresh and distinguish a version match from proof that a particular workflow exercised the vulnerable path.

| Input | Selected-rule result | Exit status |
|---|---|---|
| Problem example | `known-vulnerable-actions.advisory-high` (1 confirmed) | `1` |
| Comparison example | No finding from this selected rule | `0` |

These results were reproduced with the official **v0.5.0** binary, selecting only this rule and using the corresponding fixture facts. No workflow command was executed. A zero result for the comparison is scoped to this rule and these facts; other rules can still report findings. Quality findings do not set security exit bits.

[Problem source](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-positive/known-vulnerable-actions/advisory-high.yml) · [Problem facts](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-positive/known-vulnerable-actions/advisory-high.facts.json) · [Comparison source](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-negative/known-vulnerable-actions/advisory-high.yml) · [Comparison facts](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-negative/known-vulnerable-actions/advisory-high.facts.json). The sources retain the fixture authors’ situation and expected-behavior notes. The displayed comparisons include focused editorial changes where a test counterexample alone would not provide a useful remedy.

To inspect the problem fixture, save its source and fact file in one directory and run:

```bash
sisakulint --root . --rule known-vulnerable-actions \
  --facts advisory-high.facts.json \
  advisory-high.yml
```

**Related checks:** [commit-sha]({{< ref "docs/rules/commit-sha.md" >}}) · [artifact-poisoning]({{< ref "docs/rules/artifact-poisoning.md" >}}) · [impostor-commit]({{< ref "docs/rules/impostor-commit.md" >}}).

<!-- sisakulint-rule-lesson:end -->

## Scope and selection

| Property | Behavior |
|---|---|
| Rule ID | `known-vulnerable-actions` |
| Inputs | workflow files, action metadata files (`action.yml` / `action.yaml`) |
| Default selection | `facts` |
| Maximum severity | `critical`; individual finding kinds are listed below |

Runs when explicitly selected, when `--online` is enabled, or when `--facts` / `--fact` supplies a found or absent answer for `package.advisories`.

Severity belongs to the finding kind. Certainty is separate: a finding can be `confirmed` or depend on an unanswered fact (`conditional`); a place that the rule cannot decide is reported as `inconclusive`. See [reading results]({{< ref "docs/rules/_index.md" >}}#reading-results).

**Expected state:** Every uses runs a version no advisory names, or one the advisories say is fixed.

## Findings and remedies

The detection text below is the release registry’s template. Braced names stand for report arguments; it is not an example of scan output.

### `known-vulnerable-actions.advisory-critical`

**Severity:** `critical`.

```text
{uses} runs {version} of {package}, which {ghsa_id} (rated critical by GitHub) says is vulnerable ({vulnerable_version_range})
```

**Consequence:** An attacker may use the vulnerability the advisory describes; GitHub's rating of the advisory is its own, and the severity of this finding is found by another table.

**Remedy:** Upgrade to a version the advisory says is fixed, or stop using the action.

[Finding fixture](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-positive/known-vulnerable-actions/advisory-critical.yml) · [Counterexample fixture](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-negative/known-vulnerable-actions/advisory-critical.yml).

### `known-vulnerable-actions.advisory-high`

**Severity:** `critical`.

```text
{uses} runs {version} of {package}, which {ghsa_id} (rated high by GitHub) says is vulnerable ({vulnerable_version_range})
```

**Consequence:** An attacker may use the vulnerability the advisory describes; GitHub's rating of the advisory is its own, and the severity of this finding is found by another table.

**Remedy:** Upgrade to a version the advisory says is fixed, or stop using the action.

[Finding fixture](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-positive/known-vulnerable-actions/advisory-high.yml) · [Counterexample fixture](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-negative/known-vulnerable-actions/advisory-high.yml).

### `known-vulnerable-actions.advisory-medium`

**Severity:** `high`.

```text
{uses} runs {version} of {package}, which {ghsa_id} (rated medium by GitHub) says is vulnerable ({vulnerable_version_range})
```

**Consequence:** An attacker may use the vulnerability the advisory describes; GitHub's rating of the advisory is its own, and the severity of this finding is found by another table.

**Remedy:** Upgrade to a version the advisory says is fixed, or stop using the action.

[Finding fixture](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-positive/known-vulnerable-actions/advisory-medium.yml) · [Counterexample fixture](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-negative/known-vulnerable-actions/advisory-medium.yml).

### `known-vulnerable-actions.advisory-low`

**Severity:** `medium`.

```text
{uses} runs {version} of {package}, which {ghsa_id} (rated low by GitHub) says is vulnerable ({vulnerable_version_range})
```

**Consequence:** An attacker may use the vulnerability the advisory describes; GitHub's rating of the advisory is its own, and the severity of this finding is found by another table.

**Remedy:** Upgrade to a version the advisory says is fixed, or stop using the action.

[Finding fixture](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-positive/known-vulnerable-actions/advisory-low.yml) · [Counterexample fixture](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-negative/known-vulnerable-actions/advisory-low.yml).

### `known-vulnerable-actions.advisory-unknown`

**Severity:** `critical`.

```text
{uses} runs {version} of {package}, which {ghsa_id} (not rated by GitHub) says is vulnerable ({vulnerable_version_range})
```

**Consequence:** An attacker may use the vulnerability the advisory describes; GitHub's rating of the advisory is its own, and the severity of this finding is found by another table.

**Remedy:** Upgrade to a version the advisory says is fixed, or stop using the action.

[Finding fixture](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-positive/known-vulnerable-actions/advisory-unknown.yml) · [Counterexample fixture](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-negative/known-vulnerable-actions/advisory-unknown.yml).

## Automatic fixes

Fix availability is decided for each finding. A declared fix can still be unavailable when the required facts or a supported edit are missing; the report then explains `no_fix`.

| Fix kind | Change |
|---|---|
| `known-vulnerable-actions.upgrade-version` | Pin a uses pinned to a full SHA to the commit of the first version that fixes every advisory found and is in the range of no advisory of the package, and name the version of the commit in the comment at the end of the line of the uses. |

`--fix=known-vulnerable-actions.upgrade-version` writes only the fix kind it names; separate several names with commas. `--fix=all` writes every fix kind of the selected rules. `--fix` without a value writes nothing and exits with 64. Review the side effects, and use `--dry-run` to inspect a diff before writing files.

**`upgrade-version` required facts:** `git.ref-commit`.

**`upgrade-version` possible side effects:**

- `version-changed`: The action or the reusable workflow runs another version, whose inputs, outputs and behavior may differ.

These declarations are the release’s fix contract. They do not certify every possible workflow behavior or the contents of a called dependency. See the [fix engine](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/lint/apply.go).

## Coverage and uncertainty

These declarations are part of the rule, not exceptions to ignore. An undetected form produces no finding of the stated kind. An inconclusive result identifies a place the analysis could not decide. A false-positive form describes a known case where the reported consequence does not occur.

### Undetected forms

The registry explains why each form does not produce the finding kinds listed. `no-added-gain` concerns this rule’s threat; it is not a general safe-workflow verdict. Forms marked `todo` or `limitation` can still have the reported consequence.

{{< details "6 declared undetected forms" >}}

- **`url-package`** — An advisory whose package is named by a URL (https://github.com/owner/repo/path) rather than owner/repo: GitHub does not give it for affects=owner/repo, and the rule does not ask by URL. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.
- **`remote-composite`** — A vulnerable action that a composite action of another repository uses, when action.definition has no answer for the composite action (a run without --online and without the answer in --facts): the rule reads the steps of a composite action of another repository only from the answer. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.
- **`package-case`** — A uses whose owner/repo differs in case from the name of the package in the advisory (samsung/credsweeper for Samsung/CredSweeper): the runner runs the same action, but GitHub compares the name with case when the question has a version, so GitHub gives no advisory for the version, and the rule asks with the name as the uses writes the name. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.
- **`docker`** — A uses of a Docker image (docker://): the actions ecosystem of the GitHub Advisory Database names packages by repository, not by image. Applies to all finding kinds of this rule. Registry status: `no-added-gain`.
- **`installed-version`** — An action whose code installs a tool at the version that an input of the step gives, not at the version that the version tag of the action gives, where the version of the tool is in the range of an advisory and the version tag of the action is not (tmatens/compose-lint from v0.18.0 installs the version of the compose-lint package that the input whose name is version gives): the rule compares the ranges of the advisories with the version tag of the action, and does not read the code of the action, though the code of the action decides the version of the tool that the step installs. Applies to all finding kinds of this rule. Registry status: `limitation`; decided by `run-time`.
- **`remote-callee`** — A job or a step inside a reusable workflow of another repository (uses: owner/repo/.github/workflows/&lt;file&gt;@&lt;ref&gt;) whose content the fact workflow.definition does not give. For every rule: a run that does not ask the fact (a run without --online and without the answer in --facts). For a quality rule, also: a run where the linter asked the fact and got no answer (an answer of unknown: the GitHub API did not give the file), and a call deeper than the 3 levels of reusable workflows that the linter reads, for which the linter does not ask the fact. The rule reads a reusable workflow of another repository only from the answer of workflow.definition. For a rule that is not a quality rule (a rule with a threat), the last two forms are the inconclusive kind remote-callee-unknown, not this form. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.

{{< /details >}}

### Inconclusive results

These places are surfaced as inconclusive. Review the place; when the declared uncertainty concerns an external fact, supplying it may resolve the result. `--accept` records a reviewed inconclusive result.

{{< details "5 declared inconclusive results" >}}

- **`advisories-unknown`** — The advisories of the package are not known: no file of facts answers, and --online was not given or failed. Registry status: `todo`; requires `fact`.
- **`remote-unknown`** — A uses of another repository that a step reaches through composite actions, whose action.definition was asked and has no answer (the archive is larger than the limit, the run has used up the requests it may send to the GitHub API, the token cannot read the repository, or the action is deeper than the 4 levels of actions the linter reads): whether a step of the action uses a vulnerable action is not known. Registry status: `todo`; requires `fact`.
- **`archive-substituted`** — A composite action of another repository whose action.yml (or action.yaml) in the archive the runner downloads is unlike its blob (export-subst): placeholders such as %d and %(describe) take the names of refs created after the commit, so the actions its steps use may differ from those read. Registry status: `limitation`; decided by `run-time`.
- **`version-unknown`** — The package has advisories, but the version the uses runs is not known: no version tag points to its commit (the head of a branch, a commit between releases), only a major tag does (v2) while a range has a bound within that major (&lt; 2.7.5), or the commit or its tags are not known. Registry status: `todo`; requires `fact`.
- **`remote-callee-unknown`** — A job that calls a reusable workflow of another repository, when the linter asked the fact workflow.definition for the reusable workflow and got no answer (the token that the linter uses cannot read the file, the file is larger than the limit, or the linter has used up the requests it may send to the GitHub API), or when the call is deeper than the 3 levels of reusable workflows that the linter reads, for which the linter does not ask the fact: the rule does not read the jobs and the steps of the reusable workflow. Registry status: `todo`; requires `fact`.

{{< /details >}}

### Known false-positive forms

A fact listed for a form can remove that finding when the answer rules out its consequence.

{{< details "6 declared known false-positive forms" >}}

- **`compromise-window`** — An advisory of tags that were moved to malicious commits for a time and then moved back: its range has the versions whose tags were moved, though the commits they name now are not malicious (the advisory of tj-actions/changed-files says the tags are safe to use again). Applies to all finding kinds of this rule. Registry status: `limitation`; decided by `run-time`.
- **`other-path`** — An advisory of owner/repo, of the action at the root of the repository, read of an action at a path of the same repository whose code the vulnerability is not in. Applies to all finding kinds of this rule. Registry status: `limitation`; decided by `run-time`.
- **`repository-workflow`** — An advisory whose vulnerability is in a workflow of the repository of the action, not in action.yml or the code that action.yml runs: a step that uses the action runs action.yml and the code that action.yml runs, not the workflows of the repository of the action, so the step does not run the vulnerable workflow; the answer of the GitHub Advisory Database does not say where the vulnerability is (the field vulnerable_functions is empty), so the rule cannot tell such an advisory from an advisory whose vulnerability is in action.yml or the code that action.yml runs. Applies to all finding kinds of this rule. Registry status: `limitation`; decided by `run-time`.
- **`installed-version`** — An action whose code installs a tool at the version that an input of the step gives, or at the newest version in the registry of the tool when the job runs, not at the version that the version tag of the action gives, where the version tag of the action is in the range of an advisory and the version of the tool is not (tmatens/compose-lint from v0.18.0 with the input whose name is version set to latest, and tmatens/compose-lint up to v0.17.0 without the input whose name is version, install the newest version of the compose-lint package): the rule compares the ranges of the advisories with the version tag of the action, and does not read the code of the action, though the code of the action decides the version of the tool that the step installs. Applies to all finding kinds of this rule. Registry status: `limitation`; decided by `run-time`.
- **`advisory-condition`** — An advisory whose vulnerability needs an input, an event or a setting the step does not have: the rule does not read what the advisory says it needs. Applies to all finding kinds of this rule. Registry status: `limitation`; decided by `run-time`.
- **`actions-not-allowed`** — A workflow whose run GitHub does not start, or a job that GitHub fails in the step "Set up job", because of the setting of allowed actions of GitHub (the fact repo.allowed-actions, which the quality rule allowed-actions reads): GitHub does not start a run of a workflow that has a uses, or that calls a reusable workflow that has a uses, that the setting does not allow, and fails a job before any step of the job runs when a step of a composite action that the job runs has a uses that the setting does not allow, or when the setting requires a full commit SHA and a step names an action by a tag or a branch. The harm that the finding reports happens only when GitHub runs the workflow or the job, and the rule does not read repo.allowed-actions. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.

{{< /details >}}

## Inspect this rule

With `sisakulint` on `PATH`:

```bash
sisakulint --explain known-vulnerable-actions
sisakulint --root . --rule known-vulnerable-actions --format json
sisakulint --examples=known-vulnerable-actions --html known-vulnerable-actions-examples.html
```

The first command prints the complete rule contract. The second runs only this rule on the current repository. The third renders the release’s embedded examples using each example’s own fact answers. When a repository fact is needed, supply `--repo owner/name` together with appropriate `--facts`, `--fact`, or `--online` options.

Preview the available fixes:

```bash
sisakulint --root . --rule known-vulnerable-actions --fix=all --dry-run
```

The fix check covers the selected rules. Run the full rule selection as well before relying on the change.

## Sources

- [Rule declaration and implementation, v0.5.0](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/knownvulnerableactions.go).
- [Released finding fixtures](https://github.com/gh-intel/sisakulint/tree/v0.5.0/actions/rules/examples/true-positive/known-vulnerable-actions).
- [Released counterexample fixtures](https://github.com/gh-intel/sisakulint/tree/v0.5.0/actions/rules/examples/true-negative/known-vulnerable-actions).
- [Registry contract](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/lint/schema/registry-v0.json) and [rule selection](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/lint/defaultrun.go).
- [CLI and report behavior](https://github.com/gh-intel/sisakulint/blob/v0.5.0/README.md).
