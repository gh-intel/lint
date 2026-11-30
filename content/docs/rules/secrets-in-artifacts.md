---
title: "secrets-in-artifacts"
weight: 35
---

# `secrets-in-artifacts`

**Security rule**

A step leaves a credential in a file of the workspace, and actions/upload-artifact after it puts the file in an artifact, which anyone who can read the repository downloads.

This page follows the [Rule declaration](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/rules/secretsinartifacts.go) and its released registry. [All current rules and reference version]({{< ref "docs/rules/_index.md" >}}).

<!-- sisakulint-rule-lesson:start -->

## Understand the problem

Authentication actions often create credential files so that later tools can authenticate. An artifact upload can preserve those files beyond the process that needed them. Artifact readers may then obtain credentials independently of the workflow's intended task and sometimes after the job has ended.

### Follow the example

The Google authentication action writes a `gha-creds-*.json` file in the workspace. Uploading `.` includes it. In the fixture, that file contains a service account key whose lifetime is not limited to the job, so completion of the run does not remove the exposure.

The following YAML is an analysis example adapted from the released fixtures. Its action references, sample files, and supplied facts illustrate the rule; they are not a deployment recipe.

```yaml
on: push
jobs:
  a:
    runs-on: ubuntu-latest
    steps:
      - uses: google-github-actions/auth@v2
        with:
          credentials_json: ${{ secrets.GCP_KEY }}
      - uses: actions/upload-artifact@v4
        with:
          path: .
```

### Change the relevant boundary

Upload a dedicated output directory that contains only intended deliverables. The comparison changes the upload path to `dist/`, leaving the credential file outside it. Also inspect archive-building commands: a clean-looking final upload directory can still contain credentials copied into a ZIP or tarball earlier.

```yaml
on: push
jobs:
  a:
    runs-on: ubuntu-latest
    steps:
      - uses: google-github-actions/auth@v2
        with:
          credentials_json: ${{ secrets.GCP_KEY }}
      - uses: actions/upload-artifact@v4
        with:
          path: dist/
```

### Read the result in context

Long-lived and job-scoped credentials require different incident responses. If a live credential has already been published, remove the artifact and revoke or rotate the credential as appropriate. The rule recognizes supported writers and upload paths; it is not a scanner of every file's contents.

| Input | Selected-rule result | Exit status |
|---|---|---|
| Problem example | `secrets-in-artifacts.lasting` (1 confirmed) | `1` |
| Comparison example | No finding from this selected rule | `0` |

These results were reproduced with the official **v0.4.2** binary, selecting only this rule and using the corresponding fixture facts. No workflow command was executed. A zero result for the comparison is scoped to this rule and these facts; other rules can still report findings. Quality findings do not set security exit bits.

[Problem source](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/rules/examples/true-positive/secrets-in-artifacts/lasting.yml) · [Problem facts](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/rules/examples/true-positive/secrets-in-artifacts/lasting.facts.json) · [Comparison source](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/rules/examples/true-negative/secrets-in-artifacts/lasting.yml) · [Comparison facts](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/rules/examples/true-negative/secrets-in-artifacts/lasting.facts.json). The sources retain the fixture authors’ situation and expected-behavior notes. The displayed comparisons include focused editorial changes where a test counterexample alone would not provide a useful remedy.

To inspect the problem fixture, save its source and fact file in one directory and run:

```bash
sisakulint --root . --rule secrets-in-artifacts \
  --facts lasting.facts.json \
  lasting.yml
```

**Related checks:** [artipacked]({{< ref "docs/rules/artipacked.md" >}}) · [credentials]({{< ref "docs/rules/credentials.md" >}}) · [artifact-poisoning]({{< ref "docs/rules/artifact-poisoning.md" >}}).

<!-- sisakulint-rule-lesson:end -->

## Scope and selection

| Property | Behavior |
|---|---|
| Rule ID | `secrets-in-artifacts` |
| Inputs | workflow files, action metadata files (`action.yml` / `action.yaml`) |
| Default selection | `always` |
| Maximum severity | `critical`; individual finding kinds are listed below |

Runs in the default selection unless `--skip-rule` excludes it.

Severity belongs to the finding kind. Certainty is separate: a finding can be `confirmed` or depend on an unanswered fact (`conditional`); a place that the rule cannot decide is reported as `inconclusive`. See [reading results]({{< ref "docs/rules/_index.md" >}}#reading-results).

**Expected state:** The file left out of the artifact's path, or the upload before the step that writes it.

## Findings and remedies

The detection text below is the release registry’s template. Braced names stand for report arguments; it is not an example of scan output.

### `secrets-in-artifacts.lasting`

**Severity:** `critical`.

```text
{uses} leaves a credential that does not expire in the workspace, and {upload} puts it in an artifact
```

**Consequence:** Anyone who can read the repository's artifacts takes the credential and uses what it opens.

**Remedy:** Leave the file out of the path (a line !gha-creds-*.json), upload before the step that writes it, or have the step not write it (create_credentials_file: false).

[Finding fixture](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/rules/examples/true-positive/secrets-in-artifacts/lasting.yml) · [Counterexample fixture](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/rules/examples/true-negative/secrets-in-artifacts/lasting.yml).

### `secrets-in-artifacts.job-scoped`

**Severity:** `critical`.

```text
{uses} leaves a credential that works while the job runs in the workspace, and {upload} puts it in an artifact while the job goes on
```

**Consequence:** Anyone who can read the repository's artifacts takes the credential and uses what it opens until the job ends.

**Remedy:** Leave the file out of the path (a line !gha-creds-*.json), or upload before the step that writes it.

[Finding fixture](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/rules/examples/true-positive/secrets-in-artifacts/job-scoped.yml) · [Counterexample fixture](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/rules/examples/true-negative/secrets-in-artifacts/job-scoped.yml).

## Automatic fixes

This rule declares **no automatic fix**. Follow the remedy for the finding and review the workflow’s behavior after changing it.

## Coverage and uncertainty

These declarations are part of the rule, not exceptions to ignore. An undetected form produces no finding of the stated kind. An inconclusive result identifies a place the analysis could not decide. A false-positive form describes a known case where the reported consequence does not occur.

### Undetected forms

The registry explains why each form does not produce the finding kinds listed. `no-added-gain` concerns this rule’s threat; it is not a general safe-workflow verdict. Forms marked `todo` or `limitation` can still have the reported consequence.

{{< details "9 declared undetected forms" >}}

- **`run-command`** — A credential a command of a run writes into the workspace (git clone with a token in the URL, git config), or files a command uploads (gh release upload). Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`other-upload`** — An action other than actions/upload-artifact that makes files of the workspace readable: actions/upload-pages-artifact, a release or a registry. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`unlisted-action`** — An action outside the table that writes a credential into the workspace. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.
- **`other-job`** — A credential left in one job and put in an artifact in another (an artifact downloaded and uploaded again), or left and uploaded inside a composite action the job calls, whose steps are paired only when its action.yml is an input on its own. Applies to all finding kinds of this rule. Registry status: `todo`; requires `repo-file`.
- **`action-code`** — An action whose code puts a file that holds secrets of the job in a place where others read the file: the debug artifact of github/codeql-action, which holds the environment of the job (GHSA-vqf5-2xx6-9wfm), or the cache of GitHub Actions, where gradle/gradle-build-action saves the configuration cache of Gradle, which a run of a pull request from a fork restores (GHSA-h3qr-39j9-4r5v); known-vulnerable-actions reports a step that uses a version in the range of such an advisory. Applies to all finding kinds of this rule. Registry status: `limitation`; decided by `run-time`.
- **`git-config`** — A git credential in .git/config. Applies to all finding kinds of this rule. Registry status: `other-rule`.
- **`before-v4`** — A credential that works while the job runs, in an artifact of actions/upload-artifact v1 to v3, an artifact that the REST API and the web page give only after the run, when the credential has expired. Applies to all finding kinds of this rule. Registry status: `no-added-gain`.
- **`same-run-job`** — A credential that works while the job runs, in an artifact of actions/upload-artifact v1 to v3 that another job of the same run downloads with actions/download-artifact v1 to v3 before the job that uploads ends, where the job that downloads runs code of an attacker: whether the download finds the artifact before the job that uploads ends is decided by GitHub Enterprise Server, the only place where v1 to v3 run (v1 to v3 do not run on github.com), and GitHub's documentation does not say. Applies to all finding kinds of this rule. Registry status: `limitation`; decided by `run-time`.
- **`remote-callee`** — A job or a step inside a reusable workflow of another repository (uses: owner/repo/.github/workflows/&lt;file&gt;@&lt;ref&gt;) whose content the fact workflow.definition does not give. For every rule: a run that does not ask the fact (a run without --online and without the answer in --facts). For a quality rule, also: a run where the linter asked the fact and got no answer (an answer of unknown: the GitHub API did not give the file), and a call deeper than the 3 levels of reusable workflows that the linter reads, for which the linter does not ask the fact. The rule reads a reusable workflow of another repository only from the answer of workflow.definition. For a rule that is not a quality rule (a rule with a threat), the last two forms are the inconclusive kind remote-callee-unknown, not this form. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.

{{< /details >}}

### Inconclusive results

These places are surfaced as inconclusive. Review the place; when the declared uncertainty concerns an external fact, supplying it may resolve the result. `--accept` records a reviewed inconclusive result.

{{< details "3 declared inconclusive results" >}}

- **`upload-input-unknown`** — An upload whose with, a line of path, or include-hidden-files is a ${{ }}, or a path not of the workspace: what it takes is not analyzed. Registry status: `todo`; requires `same-file`.
- **`credential-input-unknown`** — A step of google-github-actions/auth whose with gives the input credentials_json or the input workload_identity_provider and whose input create_credentials_file is a ${{ }}, or whose whole with is a ${{ }}: whether the step writes the file of the credential in the workspace is not analyzed. Registry status: `todo`; requires `same-file`.
- **`remote-callee-unknown`** — A job that calls a reusable workflow of another repository, when the linter asked the fact workflow.definition for the reusable workflow and got no answer (the token that the linter uses cannot read the file, the file is larger than the limit, or the linter has used up the requests it may send to the GitHub API), or when the call is deeper than the 3 levels of reusable workflows that the linter reads, for which the linter does not ask the fact: the rule does not read the jobs and the steps of the reusable workflow. Registry status: `todo`; requires `fact`.

{{< /details >}}

### Known false-positive forms

A fact listed for a form can remove that finding when the answer rules out its consequence.

{{< details "2 declared known false-positive forms" >}}

- **`hidden-files-case`** — Include-hidden-files written in a case other than true, True and TRUE (tRuE): core.getBooleanInput refuses it, so the step fails and uploads nothing. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`actions-not-allowed`** — A workflow whose run GitHub does not start, or a job that GitHub fails in the step "Set up job", because of the setting of allowed actions of GitHub (the fact repo.allowed-actions, which the quality rule allowed-actions reads): GitHub does not start a run of a workflow that has a uses, or that calls a reusable workflow that has a uses, that the setting does not allow, and fails a job before any step of the job runs when a step of a composite action that the job runs has a uses that the setting does not allow, or when the setting requires a full commit SHA and a step names an action by a tag or a branch. The harm that the finding reports happens only when GitHub runs the workflow or the job, and the rule does not read repo.allowed-actions. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.

{{< /details >}}

## Inspect this rule

With `sisakulint` on `PATH`:

```bash
sisakulint --explain secrets-in-artifacts
sisakulint --root . --rule secrets-in-artifacts --format json
sisakulint --examples=secrets-in-artifacts --html secrets-in-artifacts-examples.html
```

The first command prints the complete rule contract. The second runs only this rule on the current repository. The third renders the release’s embedded examples using each example’s own fact answers. When a repository fact is needed, supply `--repo owner/name` together with appropriate `--facts`, `--fact`, or `--online` options.

## Sources

- [Rule declaration and implementation, v0.4.2](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/rules/secretsinartifacts.go).
- [Released finding fixtures](https://github.com/gh-intel/sisakulint/tree/v0.4.2/actions/rules/examples/true-positive/secrets-in-artifacts).
- [Released counterexample fixtures](https://github.com/gh-intel/sisakulint/tree/v0.4.2/actions/rules/examples/true-negative/secrets-in-artifacts).
- [Registry contract](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/lint/schema/registry-v0.json) and [rule selection](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/lint/defaultrun.go).
- [CLI and report behavior](https://github.com/gh-intel/sisakulint/blob/v0.4.2/README.md).
