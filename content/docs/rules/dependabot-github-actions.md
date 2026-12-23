---
title: "dependabot-github-actions"
weight: 104
---

# `dependabot-github-actions`

**Quality rule**

No update tool keeps the uses of a workflow or an action metadata file current: no entry of Dependabot version updates reads the file, and Renovate does not update the uses (the rule keeps the name of the rule of sisakulint, and reads the configuration of Renovate too).

This page follows the [Rule declaration](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/dependabotgithubactions.go) and its released registry. [All current rules and reference version]({{< ref "docs/rules/_index.md" >}}).

<!-- sisakulint-rule-lesson:start -->

## Understand the problem

A pinned SHA provides stability only if the team has a process for reviewing and applying updates. Without a compatible update configuration, an action can remain at the same commit indefinitely. This quality rule asks whether Dependabot or Renovate covers the file and the reference form being used.

### Follow the example

The example assumes Renovate handles GitHub Actions and Dependabot does not cover the file. A bare SHA lacks the version comment needed by the modeled Renovate reference handling. Merely having a Renovate configuration somewhere is therefore not sufficient for this reference.

The following YAML is an analysis example adapted from the released fixtures. Its action references, sample files, and supplied facts illustrate the rule; they are not a deployment recipe.

```yaml
on: push
jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@11bd71901bbe5b1630ceea73d27597364c9af683
      - uses: actions/setup-node@v4
```

### Change the relevant boundary

Keep a recognized version comment beside the SHA when using Renovate, as shown in the comparison, or configure Dependabot version updates for the appropriate GitHub Actions directory. The comparison shows only the checkout reference being changed; retain the existing setup-node and build steps in a real workflow. Check that your updater actually opens and maintains the expected PRs. An ignored dependency, disabled manager, or inherited external configuration can change the outcome.

```yaml
on: push
jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@11bd71901bbe5b1630ceea73d27597364c9af683 # v4.2.2
```

### Read the result in context

The rule name is historical; its implementation considers Renovate too. These example runs explicitly supply the two updater facts because a temporary fixture directory has no real repository configuration. In a normal local scan, sisakulint reads supported repository configuration files before consulting saved fact answers. The updater must remain configured after the YAML edit.

| Input | Selected-rule result | Exit status |
|---|---|---|
| Problem example | `dependabot-github-actions.unversioned-sha` (1 quality confirmed) | `0` |
| Comparison example | No finding from this selected rule | `0` |

These results were reproduced with the official **v0.5.0** binary, selecting only this rule and using the corresponding fixture facts. No workflow command was executed. A zero result for the comparison is scoped to this rule and these facts; other rules can still report findings. Quality findings do not set security exit bits.

[Problem source](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-positive/dependabot-github-actions/unversioned-sha.yml) · [Problem facts](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-positive/dependabot-github-actions/unversioned-sha.facts.json) · [Comparison source](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-negative/dependabot-github-actions/unversioned-sha.yml) · [Comparison facts](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-negative/dependabot-github-actions/unversioned-sha.facts.json). The sources retain the fixture authors’ situation and expected-behavior notes. The displayed comparisons include focused editorial changes where a test counterexample alone would not provide a useful remedy.

To inspect the problem fixture, save its source and fact file in one directory and run:

```bash
sisakulint --root . --rule dependabot-github-actions \
  --facts unversioned-sha.facts.json \
  --fact 'dependabot.version-updates[package_ecosystem=github-actions,input_path=unversioned-sha.yml]=false' \
  --fact 'renovate.manager-enabled[manager=github-actions,input_path=unversioned-sha.yml]=true' \
  unversioned-sha.yml
```

**Related checks:** [commit-sha]({{< ref "docs/rules/commit-sha.md" >}}) · [known-vulnerable-actions]({{< ref "docs/rules/known-vulnerable-actions.md" >}}) · [archived-uses]({{< ref "docs/rules/archived-uses.md" >}}).

<!-- sisakulint-rule-lesson:end -->

## Scope and selection

| Property | Behavior |
|---|---|
| Rule ID | `dependabot-github-actions` |
| Inputs | workflow files, action metadata files (`action.yml` / `action.yaml`) |
| Default selection | `always` |

Runs in the default selection unless `--skip-rule` excludes it.

This is a reliability or maintainability rule. Its findings appear in `quality_findings`. They have no security severity or CVSS, and set no exit-code bit unless `--fail-on-quality dependabot-github-actions` names the rule, which adds 32 to the exit code when it reports a finding.

**Expected state:** Every file whose uses name an action of another repository or a reusable workflow of another repository by a commit SHA or a version is a file that an entry of .github/dependabot.yml with package-ecosystem github-actions makes Dependabot read, or a file whose every such uses Renovate updates.

## Findings and remedies

The detection text below is the release registry’s template. Braced names stand for report arguments; it is not an example of scan output.

### `dependabot-github-actions.no-update-tool`

```text
no update tool updates {uses} and every other such uses of the same file, if there are any: no entry of .github/dependabot.yml with package-ecosystem github-actions lists {directory}, the directory that an entry would have to list for Dependabot to read the file, with version updates enabled (an entry whose open-pull-requests-limit is 0 does not count), and no Renovate configuration in the repository updates the file
```

**Consequence:** When a new version of an action or a reusable workflow is released, no pull request updates the uses; a uses pinned to a commit SHA never gets a Dependabot alert or a security update, whatever the configuration, so version updates are the only updates of such a uses, and without them the workflow keeps running the old commit until a person changes the uses.

**Remedy:** Create .github/dependabot.yml with version: 2 if the repository has none, and add to the updates of .github/dependabot.yml an entry with package-ecosystem: github-actions whose key directory: or key directories: lists the directory named in the finding; or configure Renovate to update the file.

**Facts used by this finding kind:** `dependabot.version-updates`, `renovate.manager-enabled`.

[Finding fixture](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-positive/dependabot-github-actions/no-update-tool.yml) · [Counterexample fixture](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-negative/dependabot-github-actions/no-update-tool.dependabot.yml).

### `dependabot-github-actions.unversioned-sha`

```text
Renovate updates the file, but does not update {uses} and every other uses of the same file that is pinned to a commit SHA without a version comment, if there are any; and no entry of .github/dependabot.yml with package-ecosystem github-actions lists {directory}, the directory that an entry would have to list for Dependabot to read the file, with version updates enabled (an entry whose open-pull-requests-limit is 0 does not count)
```

**Consequence:** Renovate skips a uses pinned to a commit SHA when the line of the uses has no comment that names a version; a uses pinned to a commit SHA never gets a Dependabot alert or a security update, whatever the configuration, so when a new version is released, no pull request updates the uses, and the workflow keeps running the old commit until a person changes the uses.

**Remedy:** Write the version of the commit as a comment at the end of the line of each such uses, such as # v4.1.0, so that Renovate updates the uses; or create .github/dependabot.yml with version: 2 if the repository has none, and add to the updates of .github/dependabot.yml an entry with package-ecosystem: github-actions whose key directory: or key directories: lists the directory named in the finding.

**Facts used by this finding kind:** `dependabot.version-updates`, `renovate.manager-enabled`.

[Finding fixture](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-positive/dependabot-github-actions/unversioned-sha.yml) · [Counterexample fixture](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-negative/dependabot-github-actions/unversioned-sha.yml).

## Automatic fixes

This rule declares **no automatic fix**. Follow the remedy for the finding and review the workflow’s behavior after changing it.

## Coverage and uncertainty

These declarations are part of the rule, not exceptions to ignore. An undetected form produces no finding of the stated kind. An inconclusive result identifies a place the analysis could not decide. A false-positive form describes a known case where the reported consequence does not occur.

### Undetected forms

The registry explains why each form does not produce the finding kinds listed. `no-added-gain` concerns this rule’s threat; it is not a general safe-workflow verdict. Forms marked `todo` or `limitation` can still have the reported consequence.

{{< details "8 declared undetected forms" >}}

- **`other-ref`** — A uses whose ref is a tag that is neither a commit SHA nor a version (v and digits such as v4, digits with dots such as 1.2, or a date such as 20240101), such as stable: the rule does not report the uses, also in a repository with no update tool, since whether Dependabot or Renovate updates such a tag is not known. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.
- **`fork`** — A file of a fork: Dependabot version updates do not run on a fork that has .github/dependabot.yml until Dependabot version updates are enabled under Code security and analysis in the settings of the fork, and the rule does not read the settings. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.
- **`not-running`** — A repository where the update tool does not run: Dependabot paused for a repository without activity, Dependabot turned off by an administrator or a policy of GitHub Enterprise Server, or a configuration file of Renovate in a repository where Renovate is not installed: the rule does not read whether the update tool runs. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.
- **`renovate-line-form`** — A uses that Renovate does not read in the form the uses is written in, such as a uses in a flow mapping or in a scalar of several lines: Renovate reads the line of uses:, and the rule reads the uses as updated. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`folded-uses`** — A uses written as ${{ }} around a string literal, such as ${{ 'actions/setup-node@v4' }} (not a folded scalar of YAML): the rule does not know whether the update tools read such a uses, and does not report the uses, also in a repository with no update tool. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`hex-ref`** — A uses pinned to 8 to 39 hexadecimal digits, such as abcdef12, in a file that Renovate updates: Dependabot reads the ref as a commit SHA, Renovate does not (Renovate reads 40 or 64 digits, or 6 or 7), and whether Renovate updates such a ref is not known: the rule reads the uses as updated by Renovate. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.
- **`ignored-dependency`** — A uses of an action that the key ignore: of .github/dependabot.yml or a package rule of Renovate names: the update tool does not update the action, and the rule reads the file as updated. Applies to all finding kinds of this rule. Registry status: `todo`; requires `repo-file`.
- **`default-branch`** — A run on a branch that is not the default branch, whose .github/dependabot.yml is not on the default branch yet: Dependabot reads .github/dependabot.yml of the default branch, and the rule reads .github/dependabot.yml under --root. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.

{{< /details >}}

### Known false-positive forms

A fact listed for a form can remove that finding when the answer rules out its consequence.

{{< details "1 declared known false-positive forms" >}}

- **`outside-config`** — A repository that Renovate updates by a configuration from outside the repository (a global configuration, an inherited configuration), with no configuration file in the repository: the rule reads the files of the repository only; for such a repository, pass --fact renovate.manager-enabled[manager=github-actions,input_path=&lt;path&gt;]=true once for each workflow and action metadata file that Renovate updates. Applies to: `dependabot-github-actions.no-update-tool`. Registry status: `todo`; requires `fact`.

{{< /details >}}

## Inspect this rule

With `sisakulint` on `PATH`:

```bash
sisakulint --explain dependabot-github-actions
sisakulint --root . --rule dependabot-github-actions --format json
sisakulint --examples=dependabot-github-actions --html dependabot-github-actions-examples.html
```

The first command prints the complete rule contract. The second runs only this rule on the current repository. The third renders the release’s embedded examples using each example’s own fact answers. When a repository fact is needed, supply `--repo owner/name` together with appropriate `--facts`, `--fact`, or `--online` options.

## Sources

- [Rule declaration and implementation, v0.5.0](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/dependabotgithubactions.go).
- [Released finding fixtures](https://github.com/gh-intel/sisakulint/tree/v0.5.0/actions/rules/examples/true-positive/dependabot-github-actions).
- [Released counterexample fixtures](https://github.com/gh-intel/sisakulint/tree/v0.5.0/actions/rules/examples/true-negative/dependabot-github-actions).
- [Registry contract](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/lint/schema/registry-v0.json) and [rule selection](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/lint/defaultrun.go).
- [CLI and report behavior](https://github.com/gh-intel/sisakulint/blob/v0.5.0/README.md).
