---
title: "Getting started"
weight: 10
---

# Getting started with sisakulint

This guide covers the rewritten engine introduced in v0.4.0. Install a current release, and check the [documentation overview]({{< relref "_index.md" >}}) for the verification baseline and version-specific differences. Commands and configuration from v0.3.8 and earlier need [migration]({{< relref "migration.md" >}}).

## Install a release

With a Go toolchain that satisfies the selected release's `go.mod` requirement:

```sh
go install github.com/gh-intel/sisakulint/cmd/sisakulint@latest
```

Make sure your Go binary installation directory is on `PATH`. The module path for these releases is `github.com/gh-intel/sisakulint`.

For reproducible CI builds, replace `@latest` with the specific release tag you have tested. You can also download a prebuilt executable and its checksums from the [releases page](https://github.com/gh-intel/sisakulint/releases). Available operating system and architecture combinations are listed on each release. Choose the archive for your operating system and processor, verify it against the published checksums, and put the extracted `sisakulint` executable on `PATH`.

The Homebrew tap provides another installation route:

```sh
brew install gh-intel/sisakulint/sisakulint
```

Homebrew follows the [tap's current version](https://github.com/gh-intel/homebrew-sisakulint). To install a specific release, use a tagged `go install` command or the corresponding release archive.

Check the executable you will run:

```sh
sisakulint --version
```

For example, the official Linux `amd64` executable for v0.5.0 prints:

```text
sisakulint v0.5.0
commit 00fb26fdc2bb46cf0578e6d1fe40852906cd16e5
go go1.26.12 linux/amd64
schemas sisakulint/report/v0 sisakulint/registry/v0 sisakulint/facts/v0 sisakulint/acceptances/v0
```

Sources: [module and Go version](https://github.com/gh-intel/sisakulint/blob/00fb26fdc2bb46cf0578e6d1fe40852906cd16e5/go.mod), [release build targets](https://github.com/gh-intel/sisakulint/blob/00fb26fdc2bb46cf0578e6d1fe40852906cd16e5/.goreleaser.yml), [version output](https://github.com/gh-intel/sisakulint/blob/00fb26fdc2bb46cf0578e6d1fe40852906cd16e5/actions/cli/version.go).

## Read a repository

From the repository root:

```sh
sisakulint --root .
```

A local run is offline unless you add `--online`. The root defaults to the working directory; sisakulint does not walk up to find a Git repository. It reads workflows directly inside `.github/workflows/` with a `.yml` or `.yaml` extension, and `action.yml` files throughout the repository (`action.yaml` is used when there is no `action.yml`). A workflow in a subdirectory of `.github/workflows/` is not a workflow input.

To inspect one workflow while preserving the context of local actions and reusable workflows, use:

```sh
sisakulint --root . --read-all .github/workflows/ci.yml
```

Replace the path with your workflow. `--read-all` reads the whole repository and narrows the report to related findings. Since v0.4.2, that includes findings in local callees when the named file lies on one of their call paths. Passing a path without `--read-all` reads only that file; an unread local callee can make analysis inconclusive.

Source: [v0.5.0 usage and input selection](https://github.com/gh-intel/sisakulint/blob/00fb26fdc2bb46cf0578e6d1fe40852906cd16e5/MIGRATION.md#2-how-inputs-are-selected), [call paths and `--read-all`](https://github.com/gh-intel/sisakulint/blob/00fb26fdc2bb46cf0578e6d1fe40852906cd16e5/README.md#usage).

## Read the result

Security and quality rules have different default activation conditions. A default offline run does not run every rule. The [rule catalog]({{< relref "rules/_index.md" >}}) describes their scope and activation.

| Result | Meaning | What to review |
|---|---|---|
| `confirmed` | The finding holds under the rule's model and the answers available to this run. | Its consequence, evidence, and remedy. |
| `conditional` | Whether the finding holds depends on facts that have no answer. | The condition and the missing facts. |
| `inconclusive` | The rule examined the location but cannot decide it within its supported analysis. | The reported limitation and the relevant code. |
| Quality finding | A quality rule reports a problem without an attacker threat model. | `quality_findings` in JSON; these findings set no exit-code bit unless `--fail-on-quality` names the rule. |

These are different analysis outcomes. The table describes the fact-resolution behavior introduced in v0.4.1. A finding's certainty does not replace its severity. A run with no reported security findings is not a proof that every workflow behavior is safe: rule declarations also describe undetected forms, and `unread_uses` records external actions or workflows whose definitions were not requested.

The simplest CI gate fails on any nonzero exit status. Review the [exit-status reference]({{< relref "cli.md#exit-status" >}}) before changing that policy; checking only bit 1 misses conditional findings and other incomplete results.

Source: [report schema and certainty definitions](https://github.com/gh-intel/sisakulint/blob/00fb26fdc2bb46cf0578e6d1fe40852906cd16e5/actions/lint/schema/report-v0.json), [rule registry contract](https://github.com/gh-intel/sisakulint/blob/00fb26fdc2bb46cf0578e6d1fe40852906cd16e5/actions/lint/schema/registry-v0.json).

## Supply missing facts

To ask GitHub for available facts, set `GITHUB_TOKEN` in the environment and identify the repository:

```sh
sisakulint --root . --online --repo OWNER/REPOSITORY
```

Replace `OWNER/REPOSITORY`. In a workflow, use `--repo "$GITHUB_REPOSITORY"`. The CLI does not infer this name from Git or the environment, and reads no token variable other than `GITHUB_TOKEN`.

`--online` cannot answer every fact. For example, `checkout.executed` and `request.destination-trusted` require answers from a user. Reading `repo.default-token-write` requires access to the repository's Actions settings that a workflow's `GITHUB_TOKEN` does not provide. Since v0.4.1, unanswered facts stay unknown and dependent findings remain conditional. See [configuration and facts]({{< relref "configuration.md" >}}) for explicit answers and repeatable offline runs.

Source: [fact resolution and GitHub API behavior](https://github.com/gh-intel/sisakulint/blob/00fb26fdc2bb46cf0578e6d1fe40852906cd16e5/README.md#usage).

## Review and apply fixes

Preview all available fixes as a unified diff:

```sh
sisakulint --root . --fix=all --dry-run
```

After reading the diff and each fix's declared side effects, write the fixes:

```sh
sisakulint --root . --fix=all
```

`--fix=all` without `--dry-run` writes all available fixes. To write only some kinds, name them, as in `--fix=commit-sha.pin-sha`; the output tags each fixable finding with its value. `--fix` without a value stops with status 64. Review their declared side effects and the resulting diff. Fix availability depends on the finding, the supported form, and the facts supplied; many findings have no automatic fix. The CLI reruns the selected rules when checking fixes. Selecting fewer rules also narrows that verification.

Source: [fix options](https://github.com/gh-intel/sisakulint/blob/00fb26fdc2bb46cf0578e6d1fe40852906cd16e5/actions/cli/fix.go), [rule selection and fix verification](https://github.com/gh-intel/sisakulint/blob/00fb26fdc2bb46cf0578e6d1fe40852906cd16e5/README.md#usage).

## Keep reports in CI

This command retains the text output, writes JSON and SARIF files, and sets the security threshold to `high`:

```sh
sisakulint --root . --fail-on high \
  --report sisakulint-report.json \
  --sarif sisakulint.sarif
```

Report files are outputs of the analysis; writing them does not turn a failing result into success. Configure any CI artifact or SARIF upload step to run after a failed analysis step when you need those files. The [CLI reference]({{< relref "cli.md" >}}) explains report formats and statuses. When replacing an older wrapper action, verify that its selected version passes the current CLI flags and preserves these statuses.

Source: [output and migration](https://github.com/gh-intel/sisakulint/blob/00fb26fdc2bb46cf0578e6d1fe40852906cd16e5/MIGRATION.md#5-output).
