---
title: "Migration from earlier releases"
weight: 40
---

# Migrating to the rewritten linter

**v0.4.0 introduced the rewritten v1 linter.** The implementation name “v1” does not mean a v1.0.0 release. Versions up to v0.3.8 use the earlier implementation; v0.4.0 introduced the new one, which subsequent releases build on. There is no compatibility wrapper for the old flags, exit codes, rule IDs, report formats, or configuration.

Some old flag names still parse with a different meaning. Review the commands and consumers around the executable, including wrapper actions, report parsers, and CI gates.

Source: [upstream migration guide at v0.5.0](https://github.com/gh-intel/sisakulint/blob/00fb26fdc2bb46cf0578e6d1fe40852906cd16e5/MIGRATION.md).

## Install the new module

```sh
go install github.com/gh-intel/sisakulint/cmd/sisakulint@latest
sisakulint --version
```

The old releases declare the old module path. To deliberately retain v0.3.8 for a comparison, its command is:

```sh
go install github.com/sisaku-security/sisakulint/cmd/sisakulint@v0.3.8
```

For repeatable upgrades, pin the new command to the release tag you have tested. Both commands install an executable named `sisakulint`; keep separate copies if comparing them. Using the new `gh-intel` module path with `@v0.3.8` fails because the declared module path differs. See [installation]({{< relref "getting-started.md" >}}) for the toolchain requirement and prebuilt releases.

## Replace old CLI usage

The right column is for v0.5.0. In v0.4.x, `--fix=<rule>.<fix kind>`, `--fix=all`, and `--add-rule` do not exist and stop with status 64; use `--fix=review` there for all available fixes.

| v0.3.8 and earlier | Current CLI |
|---|---|
| `-fix on` | `--fix=all` for all available fixes; `--fix=<rule>.<fix kind>[,...]` for the named kinds. |
| `-fix off` | Omit `--fix`. |
| `-fix dry-run` | `--fix=all --dry-run`; stdout is a unified diff. |
| `-format '{{json .}}'` | `--format json`. |
| `-format '{{sarif .}}'` | `--format sarif`, or `--sarif FILE` alongside another stdout format. |
| `-ignore REGEX` | `--skip-rule ID[,ID...]`; exact current rule IDs, no regex. |
| `-enable-rule NAME` | `--rule ID[,ID...]` runs only those rules; `--add-rule ID[,ID...]` adds rules to the default selection. |
| `-config-file FILE` | `--config FILE`; no automatic configuration discovery. |
| `-init` | `--init > FILE`; the template is written to stdout. |
| `-verbose` | `--detail full`; shows every finding, not progress/timing logs. |
| `-debug` | Removed. |
| `-remote OWNER/REPO` | `--remote OWNER/REPO[@REF]`; one repository, read through the API without cloning. |
| `-remote QUERY`, `-l`, `-p` | Removed; no GitHub search-query scanning mode. |
| `-pr N` | `--remote OWNER/REPO --pull-request N`. |
| `-expected-head-sha SHA` | `--pull-request-head SHA`; mismatch exits 75. |
| `-remote-checkout-dir DIR` | `--write-snapshot DIR`; the directory must not exist. |
| `-r`, `-D` | Removed; `--online` or supplied facts provides supported external definitions. |
| `-github-token TOKEN` | Set the environment variable `GITHUB_TOKEN`. |
| `-stdin-filename NAME` | Use `--stdin-name NAME` to actually read stdin. |

`-fix on` is particularly misleading: the new CLI reads `on` as a path, while `-fix=on` is an invalid option value. Check wrappers that construct these arguments even when the executable version itself has been updated.

The new root defaults to the current directory, with no ancestor search. Only workflows directly inside `.github/workflows/` are discovered, and local action metadata is also read. For a targeted report with repository context, prefer `--read-all PATH...` over a bare path.

Source: [flag mapping and input selection](https://github.com/gh-intel/sisakulint/blob/00fb26fdc2bb46cf0578e6d1fe40852906cd16e5/MIGRATION.md#3-flag-mapping).

## Migrate configuration and rule IDs

From the repository root:

```sh
sisakulint --init \
  --legacy-configuration .github/sisakulint.yaml \
  --root . > .github/sisakulint-config.yaml
sisakulint --root . --config .github/sisakulint-config.yaml
```

Review the generated comments and stderr messages. The converter maps `action-list` to `repo.action-list`, and `config-variables` to `repo.configuration-variables`. Legacy allowed-host settings and supported comment directives become `request.destination-trusted` answers for the secret/destination pairs found in the current workflows. They do not become an unrestricted permission to send any secret to that host. `self-hosted-runner.labels` is not migrated.

Use current rule IDs in selection and reporting. Examples:

| Earlier IDs | Current representation |
|---|---|
| `code-injection-critical`, `code-injection-medium` | Rule `code-injection`; severity belongs to each finding. |
| `envvar-injection-critical`, `envvar-injection-medium` | Rule `envvar-injection`. |
| `artifact-poisoning-critical`, `artifact-poisoning-medium` | Rule `artifact-poisoning`. |
| `untrusted-checkout-toctou-critical`, `untrusted-checkout-toctou-high` | Rule `untrusted-checkout-toctou`. |
| `syntax`, `id`, `needs`, `workflow-call` | Model diagnostics, not skippable rule IDs; invalid inputs contribute bit 16. |
| `missing-timeout-minutes` | Quality rule, selected with `--rule` or `--add-rule`; its findings set an exit bit (32) only with `--fail-on-quality`. |

The full [upstream rule mapping](https://github.com/gh-intel/sisakulint/blob/00fb26fdc2bb46cf0578e6d1fe40852906cd16e5/MIGRATION.md#6-rule-names-and-the-rules-that-run) includes splits, removals, and rules now categorized as quality checks. Query `sisakulint --registry` for the installed executable's actual IDs. Do not derive a severity from a rule-name suffix.

Source: [configuration migration](https://github.com/gh-intel/sisakulint/blob/00fb26fdc2bb46cf0578e6d1fe40852906cd16e5/README.md#configuration-file).

## Update gates and report consumers

The old 0/1/2/3 status interpretation no longer applies. Successful report production can return a combination of bits 1, 2, 4, 8, 16, and 32; operational failures use standalone statuses 64, 66, 70, 74, and 75. A gate that fails on any nonzero status preserves failure handling. A gate that checks only bit 1 can pass conditional findings and incomplete analysis. See the [complete status table]({{< relref "cli.md#exit-status" >}}).

JSON output is a structured report, not an old template result. Read `certainty` alongside `severity`, retain `quality_findings`, and inspect input state and coverage. SARIF rule IDs use `<rule>.<kind>`, and fingerprints differ from the old implementation. Compare old and new SARIF under separate upload categories if you need to retain both result sets during migration; do not assume alert identity survives the upgrade. The upstream migration guide explicitly treats some GitHub alert lifecycle behavior as unverified inference.

Sources: [exit-code migration](https://github.com/gh-intel/sisakulint/blob/00fb26fdc2bb46cf0578e6d1fe40852906cd16e5/MIGRATION.md#4-exit-codes), [output and SARIF migration](https://github.com/gh-intel/sisakulint/blob/00fb26fdc2bb46cf0578e6d1fe40852906cd16e5/MIGRATION.md#5-output).

## Changes since v0.4.0 {#changes-within-the-v04-series}

| Release | Changes relevant to integration |
|---|---|
| [v0.4.0](https://github.com/gh-intel/sisakulint/releases/tag/v0.4.0) | First release of the rewritten v1 linter. New CLI, report model, rule declarations, facts, and safe/review fix modes. |
| [v0.4.1](https://github.com/gh-intel/sisakulint/releases/tag/v0.4.1) | Stops assuming answers to unknown facts. Dependent findings become conditional. Removes `--no-assumptions` and the configuration key `no-assumptions`. Adds required report field `unread_uses`, the `credentials.configuration-variable` finding kind, and `repo.runner-label-trusted`. |
| [v0.4.2](https://github.com/gh-intel/sisakulint/releases/tag/v0.4.2) | Adds required `call_paths` to ordinary and inconclusive findings, with SARIF `codeFlows`. Extends `--read-all` reporting through local call paths. Some fingerprints change once because anchors count every reference in a sink. Restores the Linux ARM build. |
| [v0.4.3](https://github.com/gh-intel/sisakulint/releases/tag/v0.4.3) | Adds the fact `input.repository`, which `--repo`, the configuration key `repo`, and `--remote` answer and `--write-facts` writes; a facts file that answers it applies its answers without `repo` to that repository and fails with 66 for another one. Reads an absolute `PATH` under `--root` as relative to it; a path outside fails with 64. Text and line output mark `[inconclusive: todo]` or `[inconclusive: limitation]` instead of `[inconclusive]`. The report schema adds the condition leaf `{"kind": ..., "unasked": true}`, which makes some formerly confirmed findings conditional, and the optional field `private_keys`. A finding of an AI agent step that a workflow reaches through a local composite action is reported once, at the step of the composite action. `ai-action-excessive-tools` reports `Bash(git log *)`, `Bash(git diff *)` and `Bash(git show *)`, because `--output` can write `.git/config`. Adds the named-only quality rule `private-key-in-secrets`. |
| [v0.4.4](https://github.com/gh-intel/sisakulint/releases/tag/v0.4.4) | `untrusted-checkout` also reports `run` steps that bring in the pull request's code, such as `gh pr checkout` and `git fetch` with `git checkout`, and gives an inconclusive finding when it cannot resolve their ref. `secrets-inherit` gives an inconclusive finding instead of a confirmed one for a local callee that was not read. |
| [v0.4.5](https://github.com/gh-intel/sisakulint/releases/tag/v0.4.5) | Adds the quality rule `never-true-job-if`, which runs by default. Adds `workflow_disabled` to findings in JSON and SARIF properties, and the tag `workflow disabled` to text and line output, when the fact `workflow.enabled` is false; certainty, severity, and exit status do not change. `untrusted-checkout-toctou` also reports a mutable pull request ref that a `run` step fetches with `git` or `gh` after a label or an environment approves the run. Classifies `commit-sha.pin-sha` and `untrusted-checkout-toctou.pin-head-sha` as review fixes, so `--fix` without `=review` writes no change. In the registry, the false positive form `callee` is renamed `callers-unknown`. `--explain` groups limitations that several rules share under `shared limitations`. |
| [v0.5.0](https://github.com/gh-intel/sisakulint/releases/tag/v0.5.0) | `--fix` takes the fix kinds to write; the safety class of a fix kind is removed from the registry, the JSON report, SARIF, and `--explain`. Registry JSON writes limitations that rules share once, in `shared_limitations`. Adds `--add-rule` and `--fail-on-quality` (exit bit 32) and their configuration keys. See the two sections below. |

### Update automatic fixes for v0.5.0

`--fix` without a value, `--fix=safe`, and `--fix=review` now write nothing and stop with status 64. Replace them as follows:

| Earlier command | v0.5.0 command |
|---|---|
| `--fix=review` | `--fix=all` |
| `--fix` through v0.4.4 | `--fix=commit-sha.pin-sha,untrusted-checkout-toctou.pin-head-sha` |
| `--fix` through v0.4.4, only to pin actions | `--fix=commit-sha.pin-sha` |
| `--fix` in v0.4.5, which wrote no change | Omit `--fix`, or name the kinds to write |

`--dry-run` still needs `--fix` with a value. A program that reads `fix.safety` from the report, `properties.safety` from a SARIF fix, or `safety` from the registry must stop reading it.

Source: [change of `--fix` after v0.4.5](https://github.com/gh-intel/sisakulint/blob/v0.5.0/MIGRATION.md#change-of---fix-after-v045).

### Expect different findings in v0.5.0

A CI job that passed with v0.4.5 can fail with v0.5.0 because these forms are now reported:

- `argument-injection` follows an input of a composite action or a reusable workflow through a step's `env` into a command argument, when a caller passes a value that an attacker controls.
- `known-vulnerable-actions` finds advisories for actions whose names have upper-case letters, such as `Samsung/CredSweeper`. With `--online`, a `uses:` that writes the name in another case than the advisory gives no finding.
- `code-injection` and the other rules that follow attacker-controlled values read the payload of the `issues` activity type `status_changed`. In a workflow that runs only on that type, `github.event.issue.title` in a script is now a critical finding; v0.4.5 reported nothing.
- `never-true-job-if.step` also reports `uses:` steps. This is a quality finding, so it changes the exit status only with `--fail-on-quality`.

These forms give fewer findings or inconclusive results:

- A `workflow_dispatch` input of the type `choice` is read as its options in `action-list`, `self-hosted-runner`, `unpinned-images`, the injection rules, four AI action rules, and the cache key and path of `cache-poisoning`. It is not when `workflow_call` declares an input of the same name. The `ref` or `repository` of a checkout stays inconclusive in `untrusted-checkout` and `cache-poisoning`.
- A matrix key whose value is an expression that gives arrays of strings written in the workflow, such as `fromJSON('["alpha","beta"]')`, is read as those strings.
- A step output that a script writes only from literal text and expressions that no attacker controls no longer gives `step-output-run` or `job-output`.
- `credentials` gives the inconclusive `password-expr` instead of `configuration-variable` when the password expression reads `vars` only to choose a secret.
- `ai-action-prompt-injection`, `ai-action-excessive-tools`, `ai-action-unsafe-sandbox`, and `ai-action-execution-order` no longer report a `claude-code-action` step without `allowed_bots` in a job whose `if` admits only a bot, such as `github.actor == 'dependabot[bot]'`. The action stops when a bot starts the run.

In `envvar-injection`, `output-clobbering`, and `envpath-injection`, the fingerprint of a finding can change when an earlier reference to the same expression in the script gives no finding. Code scanning can then show the finding as a new alert.

Source: [v0.5.0 release notes](https://github.com/gh-intel/sisakulint/releases/tag/v0.5.0).

### Move from v0.4.0

When moving from v0.4.0, remove `--no-assumptions` and its configuration key. The new behavior is the default; keeping the flag fails with 64 and keeping the key fails with 66. A finding previously confirmed only by an assumed fact can now contribute bit 2 instead of bit 1. Supply verified answers through `--fact`, `--facts`, repository files, or `--online` where supported.

The report schema name stays `sisakulint/report/v0` across these releases, but the schema content changes. For example, use the [schema from v0.5.0](https://github.com/gh-intel/sisakulint/blob/00fb26fdc2bb46cf0578e6d1fe40852906cd16e5/actions/lint/schema/report-v0.json) with v0.5.0 reports; a v0.4.1 validator rejects the `call_paths` field, and a v0.4.2 validator rejects the `unasked` condition leaf and the `private_keys` and `workflow_disabled` fields. The v0.4.5 schema requires `safety` in the top-level `fix` result, so it rejects a v0.5.0 report of a run that wrote fixes. See [configuration and facts]({{< relref "configuration.md" >}}) and [CLI and reports]({{< relref "cli.md" >}}) for the current behavior.
