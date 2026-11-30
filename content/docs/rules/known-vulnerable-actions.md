---
title: "known-vulnerable-actions"
weight: 28
---

# `known-vulnerable-actions`

**sisakulint v0.4.2 · Security rule**

A uses of another repository runs a version that an advisory of the GitHub Advisory Database says is vulnerable.

This page follows the [v0.4.2 rule declaration](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/rules/knownvulnerableactions.go) and the registry emitted by that release. [All current rules]({{< ref "docs/rules/_index.md" >}}).

## Scope and selection

| Property | v0.4.2 behavior |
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

[Finding fixture](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/rules/examples/true-positive/known-vulnerable-actions/advisory-critical.yml) · [Counterexample fixture](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/rules/examples/true-negative/known-vulnerable-actions/advisory-critical.yml). These are files in the public v0.4.2 tag.

### `known-vulnerable-actions.advisory-high`

**Severity:** `critical`.

```text
{uses} runs {version} of {package}, which {ghsa_id} (rated high by GitHub) says is vulnerable ({vulnerable_version_range})
```

**Consequence:** An attacker may use the vulnerability the advisory describes; GitHub's rating of the advisory is its own, and the severity of this finding is found by another table.

**Remedy:** Upgrade to a version the advisory says is fixed, or stop using the action.

[Finding fixture](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/rules/examples/true-positive/known-vulnerable-actions/advisory-high.yml) · [Counterexample fixture](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/rules/examples/true-negative/known-vulnerable-actions/advisory-high.yml). These are files in the public v0.4.2 tag.

### `known-vulnerable-actions.advisory-medium`

**Severity:** `high`.

```text
{uses} runs {version} of {package}, which {ghsa_id} (rated medium by GitHub) says is vulnerable ({vulnerable_version_range})
```

**Consequence:** An attacker may use the vulnerability the advisory describes; GitHub's rating of the advisory is its own, and the severity of this finding is found by another table.

**Remedy:** Upgrade to a version the advisory says is fixed, or stop using the action.

[Finding fixture](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/rules/examples/true-positive/known-vulnerable-actions/advisory-medium.yml) · [Counterexample fixture](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/rules/examples/true-negative/known-vulnerable-actions/advisory-medium.yml). These are files in the public v0.4.2 tag.

### `known-vulnerable-actions.advisory-low`

**Severity:** `medium`.

```text
{uses} runs {version} of {package}, which {ghsa_id} (rated low by GitHub) says is vulnerable ({vulnerable_version_range})
```

**Consequence:** An attacker may use the vulnerability the advisory describes; GitHub's rating of the advisory is its own, and the severity of this finding is found by another table.

**Remedy:** Upgrade to a version the advisory says is fixed, or stop using the action.

[Finding fixture](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/rules/examples/true-positive/known-vulnerable-actions/advisory-low.yml) · [Counterexample fixture](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/rules/examples/true-negative/known-vulnerable-actions/advisory-low.yml). These are files in the public v0.4.2 tag.

### `known-vulnerable-actions.advisory-unknown`

**Severity:** `critical`.

```text
{uses} runs {version} of {package}, which {ghsa_id} (not rated by GitHub) says is vulnerable ({vulnerable_version_range})
```

**Consequence:** An attacker may use the vulnerability the advisory describes; GitHub's rating of the advisory is its own, and the severity of this finding is found by another table.

**Remedy:** Upgrade to a version the advisory says is fixed, or stop using the action.

[Finding fixture](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/rules/examples/true-positive/known-vulnerable-actions/advisory-unknown.yml) · [Counterexample fixture](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/rules/examples/true-negative/known-vulnerable-actions/advisory-unknown.yml). These are files in the public v0.4.2 tag.

## Automatic fixes

Fix availability is decided for each finding. A declared fix can still be unavailable when the required facts or a supported edit are missing; the report then explains `no_fix`.

| Fix kind | Safety | Change |
|---|---|---|
| `upgrade-version` | `review` | Pin a uses pinned to a full SHA to the commit of the first version that fixes every advisory found and is in the range of no advisory of the package, and name the version of the commit in the comment at the end of the line of the uses. |

`--fix` selects only `safe` fixes. `--fix=review` includes fixes that require a person to review the side effects. Use `--dry-run` to inspect a diff before writing files.

**`upgrade-version` required facts:** `git.ref-commit`.

**`upgrade-version` possible side effects:**

- `version-changed`: The action or the reusable workflow runs another version, whose inputs, outputs and behavior may differ.

The classification is the release’s fix contract. It does not certify every possible workflow behavior or the contents of a called dependency. See the [fix engine](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/lint/apply.go).

## Coverage and uncertainty

These declarations are part of the rule, not exceptions to ignore. An undetected form produces no finding of the stated kind. An inconclusive result identifies a place the analysis could not decide. A false-positive form describes a known case where the reported consequence does not occur.

### Undetected forms

The registry explains why each form does not produce the finding kinds listed. `no-added-gain` concerns this rule’s threat; it is not a general safe-workflow verdict. Forms marked `todo` or `limitation` can still have the reported consequence.

{{< details "5 declared undetected forms" >}}

- **`url-package`** — An advisory whose package is named by a URL (https://github.com/owner/repo/path) rather than owner/repo: GitHub does not give it for affects=owner/repo, and the rule does not ask by URL. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.
- **`remote-composite`** — A vulnerable action that a composite action of another repository uses, when action.definition has no answer for the composite action (a run without --online and without the answer in --facts): the rule reads the steps of a composite action of another repository only from the answer. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.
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

With the v0.4.2 binary on `PATH`:

```bash
sisakulint --explain known-vulnerable-actions
sisakulint --root . --rule known-vulnerable-actions --format json
sisakulint --examples=known-vulnerable-actions --html known-vulnerable-actions-examples.html
```

The first command prints the complete rule contract. The second runs only this rule on the current repository. The third renders the release’s embedded examples using each example’s own fact answers. When a repository fact is needed, supply `--repo owner/name` together with appropriate `--facts`, `--fact`, or `--online` options.

Preview the available fixes, including review fixes:

```bash
sisakulint --root . --rule known-vulnerable-actions --fix=review --dry-run
```

The fix check covers the selected rules. Run the full rule selection as well before relying on the change.

## Sources

- [Rule declaration and implementation, v0.4.2](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/rules/knownvulnerableactions.go).
- [Released finding fixtures](https://github.com/gh-intel/sisakulint/tree/v0.4.2/actions/rules/examples/true-positive/known-vulnerable-actions).
- [Released counterexample fixtures](https://github.com/gh-intel/sisakulint/tree/v0.4.2/actions/rules/examples/true-negative/known-vulnerable-actions).
- [Registry contract](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/lint/schema/registry-v0.json) and [rule selection](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/lint/defaultrun.go).
- [CLI and report behavior](https://github.com/gh-intel/sisakulint/blob/v0.4.2/README.md).
