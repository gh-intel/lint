---
title: "artipacked"
weight: 18
---

# `artipacked`

**Security rule**

A step leaves a git credential in .git/config, or, for actions/checkout v6 and later, in a file of RUNNER_TEMP, and actions/upload-artifact after the step puts the file in an artifact, which anyone who can read the repository downloads.

This page follows the [Rule declaration](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/artipacked.go) and its released registry. [All current rules and reference version]({{< ref "docs/rules/_index.md" >}}).

<!-- sisakulint-rule-lesson:start -->

## Understand the problem

Checkout authentication can remain in a file after checkout completes. Uploading a broad directory can copy that credential into an artifact. The security chain requires both the credential-bearing file and an upload that includes it; `persist-credentials` by itself is not an artifact leak.

### Follow the example

The example checks out with a writable job token, uploads `.` including hidden files, and then continues running. For the checkout version illustrated, `.git/config` contains authentication material. The artifact can become downloadable before the job ends, leaving a period during which its copied token is still useful. Checkout versions that store credentials under `RUNNER_TEMP` have a different file-location analysis.

The following YAML is an analysis example adapted from the released fixtures. Its action references, sample files, and supplied facts illustrate the rule; they are not a deployment recipe.

```yaml
on: push
jobs:
  a:
    runs-on: ubuntu-latest
    permissions:
      contents: write
    steps:
      - uses: actions/checkout@v4
      - uses: actions/upload-artifact@v4
        with:
          path: .
          include-hidden-files: true
      - run: echo after the upload
```

### Change the relevant boundary

If later Git commands do not need authentication, set `persist-credentials: false`. The comparison removes that credential source even though the broad artifact upload remains. A more focused upload of build outputs also reduces exposure, but inspect every included file and any credentials written by other actions.

```yaml
on: push
jobs:
  a:
    runs-on: ubuntu-latest
    permissions:
      contents: write
    steps:
      - uses: actions/checkout@v4
        with:
          persist-credentials: false
      - uses: actions/upload-artifact@v4
        with:
          path: .
          include-hidden-files: true
      - run: echo after the upload
```

### Read the result in context

A job-scoped token and a long-lived user-provided token have different expiry risks. Removing a leaked artifact is not a substitute for revoking a credential that remains valid. This rule follows supported checkout/upload patterns; other credential files are covered in part by secrets-in-artifacts.

| Input | Selected-rule result | Exit status |
|---|---|---|
| Problem example | `artipacked.github-token` (1 confirmed) | `1` |
| Comparison example | No finding from this selected rule | `0` |

These results were reproduced with the official **v0.5.0** binary, selecting only this rule and using the corresponding fixture facts. No workflow command was executed. A zero result for the comparison is scoped to this rule and these facts; other rules can still report findings. Quality findings do not set security exit bits.

[Problem source](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-positive/artipacked/github-token.yml) · [Problem facts](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-positive/artipacked/github-token.facts.json) · [Comparison source](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-negative/artipacked/github-token.yml) · [Comparison facts](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-negative/artipacked/github-token.facts.json). The sources retain the fixture authors’ situation and expected-behavior notes. The displayed comparisons include focused editorial changes where a test counterexample alone would not provide a useful remedy.

To inspect the problem fixture, save its source and fact file in one directory and run:

```bash
sisakulint --root . --rule artipacked \
  --facts github-token.facts.json \
  github-token.yml
```

**Related checks:** [secrets-in-artifacts]({{< ref "docs/rules/secrets-in-artifacts.md" >}}) · [permissions]({{< ref "docs/rules/permissions.md" >}}) · [credentials]({{< ref "docs/rules/credentials.md" >}}).

<!-- sisakulint-rule-lesson:end -->

## Scope and selection

| Property | Behavior |
|---|---|
| Rule ID | `artipacked` |
| Inputs | workflow files, action metadata files (`action.yml` / `action.yaml`) |
| Default selection | `always` |
| Maximum severity | `critical`; individual finding kinds are listed below |

Runs in the default selection unless `--skip-rule` excludes it.

Severity belongs to the finding kind. Certainty is separate: a finding can be `confirmed` or depend on an unanswered fact (`conditional`); a place that the rule cannot decide is reported as `inconclusive`. See [reading results]({{< ref "docs/rules/_index.md" >}}#reading-results).

**Expected state:** A checkout whose credential is not left (persist-credentials: false), or an upload of only the files the artifact needs.

## Findings and remedies

The detection text below is the release registry’s template. Braced names stand for report arguments; it is not an example of scan output.

### `artipacked.github-token`

**Severity:** `critical`.

```text
{uses} leaves the job's GITHUB_TOKEN in a file (.git/config, or, for actions/checkout v6 and later, a file of RUNNER_TEMP), and {upload} puts the file in an artifact while the job goes on
```

**Consequence:** Anyone who can read the repository's artifacts takes the token and writes what the job may write until the job ends.

**Remedy:** Set persist-credentials: false on the checkout, or upload only the files the artifact needs.

**Facts used by this finding kind:** `repo.default-token-write`, `git.commit-contains`.

[Finding fixture](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-positive/artipacked/github-token.yml) · [Counterexample fixture](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-negative/artipacked/github-token.yml).

### `artipacked.token-input`

**Severity:** `critical`.

```text
{uses} leaves the token given to the step in a file (.git/config, or, for actions/checkout v6 and later, a file of RUNNER_TEMP), and {upload} puts the file in an artifact
```

**Consequence:** Anyone who can read the repository's artifacts takes the token, which does not expire when the job ends.

**Remedy:** Set persist-credentials: false on the checkout, or upload only the files the artifact needs.

**Facts used by this finding kind:** `git.commit-contains`.

[Finding fixture](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-positive/artipacked/token-input.yml) · [Counterexample fixture](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-negative/artipacked/token-input.yml).

## Automatic fixes

Fix availability is decided for each finding. A declared fix can still be unavailable when the required facts or a supported edit are missing; the report then explains `no_fix`.

| Fix kind | Change |
|---|---|
| `artipacked.persist-credentials-false` | Keep the checkout's credential out of .git/config: persist-credentials: false. |

`--fix=artipacked.persist-credentials-false` writes only the fix kind it names; separate several names with commas. `--fix=all` writes every fix kind of the selected rules. `--fix` without a value writes nothing and exits with 64. Review the side effects, and use `--dry-run` to inspect a diff before writing files.

**`persist-credentials-false` possible side effects:**

- `credential-not-persisted`: Later steps that push or fetch with the credential of the checkout lose it.

These declarations are the release’s fix contract. They do not certify every possible workflow behavior or the contents of a called dependency. See the [fix engine](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/lint/apply.go).

## Coverage and uncertainty

These declarations are part of the rule, not exceptions to ignore. An undetected form produces no finding of the stated kind. An inconclusive result identifies a place the analysis could not decide. A false-positive form describes a known case where the reported consequence does not occur.

### Undetected forms

The registry explains why each form does not produce the finding kinds listed. `no-added-gain` concerns this rule’s threat; it is not a general safe-workflow verdict. Forms marked `todo` or `limitation` can still have the reported consequence.

{{< details "10 declared undetected forms" >}}

- **`run-command`** — A credential a command of a run writes into the workspace (git clone with a token in the URL, git config), or files a command uploads (gh release upload). Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`other-upload`** — An action other than actions/upload-artifact that makes files of the workspace readable: actions/upload-pages-artifact, a release or a registry. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`unlisted-action`** — An action outside the table that writes a credential into the workspace. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.
- **`other-job`** — A credential left in one job and put in an artifact in another (an artifact downloaded and uploaded again), or left and uploaded inside a composite action the job calls, whose steps are paired only when its action.yml is an input on its own. Applies to all finding kinds of this rule. Registry status: `todo`; requires `repo-file`.
- **`checkout-v6`** — Actions/checkout v6 and later, which keep the credential in RUNNER_TEMP, out of the workspace, with no upload whose path includes the file git-credentials-&lt;uuid&gt;.config of RUNNER_TEMP (a line of path that starts with ${{ runner.temp }} and includes the file is reported). Applies to all finding kinds of this rule. Registry status: `no-added-gain`.
- **`read-only-token`** — The GITHUB_TOKEN of a job whose permissions have no scope that writes. Applies to all finding kinds of this rule. Registry status: `no-added-gain`.
- **`before-v4`** — The GITHUB_TOKEN in an artifact of actions/upload-artifact v1 to v3, an artifact that the REST API and the web page give only after the run, when the token has expired. Applies to all finding kinds of this rule. Registry status: `no-added-gain`.
- **`same-run-job`** — The GITHUB_TOKEN in an artifact of actions/upload-artifact v1 to v3 that another job of the same run downloads with actions/download-artifact v1 to v3 before the job that uploads ends, where the job that downloads runs code of an attacker: whether the download finds the artifact before the job that uploads ends is decided by GitHub Enterprise Server, the only place where v1 to v3 run (v1 to v3 do not run on github.com), and GitHub's documentation does not say. Applies to all finding kinds of this rule. Registry status: `limitation`; decided by `run-time`.
- **`other-file`** — A credential in a file other than .git/config. Applies to all finding kinds of this rule. Registry status: `other-rule`.
- **`remote-callee`** — A job or a step inside a reusable workflow of another repository (uses: owner/repo/.github/workflows/&lt;file&gt;@&lt;ref&gt;) whose content the fact workflow.definition does not give. For every rule: a run that does not ask the fact (a run without --online and without the answer in --facts). For a quality rule, also: a run where the linter asked the fact and got no answer (an answer of unknown: the GitHub API did not give the file), and a call deeper than the 3 levels of reusable workflows that the linter reads, for which the linter does not ask the fact. The rule reads a reusable workflow of another repository only from the answer of workflow.definition. For a rule that is not a quality rule (a rule with a threat), the last two forms are the inconclusive kind remote-callee-unknown, not this form. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.

{{< /details >}}

### Inconclusive results

These places are surfaced as inconclusive. Review the place; when the declared uncertainty concerns an external fact, supplying it may resolve the result. `--accept` records a reviewed inconclusive result.

{{< details "3 declared inconclusive results" >}}

- **`upload-input-unknown`** — An upload whose with, a line of path, or include-hidden-files is a ${{ }}, or a path not of the workspace: what it takes is not analyzed. Registry status: `todo`; requires `same-file`.
- **`credential-input-unknown`** — A step of actions/checkout at a ref that may leave the git credential in .git/config of the workspace (a release before v6, a branch, or a SHA of no known release), where (a) the input persist-credentials, the input path or the whole with is a ${{ }}, or (b) the input path names a directory out of the workspace: neither whether the step leaves the git credential in a .git/config of the workspace nor the directory of that .git/config is analyzed; and a step of actions/checkout at a ref that may keep the git credential in the file git-credentials-&lt;uuid&gt;.config of RUNNER_TEMP (v6 and later, a branch, or a SHA of no known release), where the input persist-credentials is a ${{ }}, before an upload whose path includes that file: whether the step leaves the git credential in that file is not analyzed. Registry status: `todo`; requires `same-file`.
- **`remote-callee-unknown`** — A job that calls a reusable workflow of another repository, when the linter asked the fact workflow.definition for the reusable workflow and got no answer (the token that the linter uses cannot read the file, the file is larger than the limit, or the linter has used up the requests it may send to the GitHub API), or when the call is deeper than the 3 levels of reusable workflows that the linter reads, for which the linter does not ask the fact: the rule does not read the jobs and the steps of the reusable workflow. Registry status: `todo`; requires `fact`.

{{< /details >}}

### Known false-positive forms

A fact listed for a form can remove that finding when the answer rules out its consequence.

{{< details "6 declared known false-positive forms" >}}

- **`hidden-files-case`** — Include-hidden-files written in a case other than true, True and TRUE (tRuE): core.getBooleanInput refuses it, so the step fails and uploads nothing. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`credential-removed`** — A step before the upload that removes the credential that actions/checkout wrote to .git/config: a second checkout of the same path with persist-credentials false, or git config --unset-all http.https://github.com/.extraheader. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`fork-pull-request`** — Pull_request from a fork, whose token is read whatever permissions say, unless a private repository sends a token that writes to the runs of pull requests from forks: the rule reads permissions only. Applies to: `artipacked.github-token`. Registry status: `todo`; requires `same-file`, `fact`.
- **`unknown-version`** — A ref whose version is not known (@main) of actions/checkout or actions/upload-artifact, read in the worst case: the main of actions/checkout now keeps the token out of .git/config. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.
- **`default-token-read`** — A job that writes no permissions, in a repository whose default token is read. Applies to: `artipacked.github-token`. Facts that can resolve this form: `repo.default-token-write` (the answer `false` removes the finding).
- **`actions-not-allowed`** — A workflow whose run GitHub does not start, or a job that GitHub fails in the step "Set up job", because of the setting of allowed actions of GitHub (the fact repo.allowed-actions, which the quality rule allowed-actions reads): GitHub does not start a run of a workflow that has a uses, or that calls a reusable workflow that has a uses, that the setting does not allow, and fails a job before any step of the job runs when a step of a composite action that the job runs has a uses that the setting does not allow, or when the setting requires a full commit SHA and a step names an action by a tag or a branch. The harm that the finding reports happens only when GitHub runs the workflow or the job, and the rule does not read repo.allowed-actions. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.

{{< /details >}}

## Inspect this rule

With `sisakulint` on `PATH`:

```bash
sisakulint --explain artipacked
sisakulint --root . --rule artipacked --format json
sisakulint --examples=artipacked --html artipacked-examples.html
```

The first command prints the complete rule contract. The second runs only this rule on the current repository. The third renders the release’s embedded examples using each example’s own fact answers. When a repository fact is needed, supply `--repo owner/name` together with appropriate `--facts`, `--fact`, or `--online` options.

Preview the available fixes:

```bash
sisakulint --root . --rule artipacked --fix=all --dry-run
```

The fix check covers the selected rules. Run the full rule selection as well before relying on the change.

## Sources

- [Rule declaration and implementation, v0.5.0](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/artipacked.go).
- [Released finding fixtures](https://github.com/gh-intel/sisakulint/tree/v0.5.0/actions/rules/examples/true-positive/artipacked).
- [Released counterexample fixtures](https://github.com/gh-intel/sisakulint/tree/v0.5.0/actions/rules/examples/true-negative/artipacked).
- [Registry contract](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/lint/schema/registry-v0.json) and [rule selection](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/lint/defaultrun.go).
- [CLI and report behavior](https://github.com/gh-intel/sisakulint/blob/v0.5.0/README.md).
