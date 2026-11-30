---
title: "Migration from earlier releases"
weight: 40
---

# Migrating to the rewritten linter

**v0.4.0 introduced the rewritten v1 linter.** The implementation name “v1” does not mean a v1.0.0 release. Versions up to v0.3.8 use the earlier implementation; v0.4.0 introduced the new one, which subsequent releases build on. There is no compatibility wrapper for the old flags, exit codes, rule IDs, report formats, or configuration.

Some old flag names still parse with a different meaning. Review the commands and consumers around the executable, including wrapper actions, report parsers, and CI gates.

Source: [upstream migration guide at v0.4.2](https://github.com/gh-intel/sisakulint/blob/3e8edc7b3716ce532a42f67b4d05ed3aafcab5e8/MIGRATION.md).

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

| v0.3.8 and earlier | Rewritten CLI (v0.4+) |
|---|---|
| `-fix on` | `--fix` for safe fixes; `--fix=review` for all available fixes. |
| `-fix off` | Omit `--fix`. |
| `-fix dry-run` | `--fix --dry-run` or `--fix=review --dry-run`; stdout is a unified diff. |
| `-format '{{json .}}'` | `--format json`. |
| `-format '{{sarif .}}'` | `--format sarif`, or `--sarif FILE` alongside another stdout format. |
| `-ignore REGEX` | `--skip-rule ID[,ID...]`; exact current rule IDs, no regex. |
| `-enable-rule NAME` | `--rule ID[,ID...]` runs only those rules. List all desired rules; this is not an additive enable flag. |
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

Source: [flag mapping and input selection](https://github.com/gh-intel/sisakulint/blob/3e8edc7b3716ce532a42f67b4d05ed3aafcab5e8/MIGRATION.md#3-flag-mapping).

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
| `missing-timeout-minutes` | Quality rule, explicitly selected; its findings set no security exit bit. |

The full [upstream rule mapping](https://github.com/gh-intel/sisakulint/blob/3e8edc7b3716ce532a42f67b4d05ed3aafcab5e8/MIGRATION.md#6-rule-names-and-the-rules-that-run) includes splits, removals, and rules now categorized as quality checks. Query `sisakulint --registry` for the installed executable's actual IDs. Do not derive a severity from a rule-name suffix.

Source: [configuration migration](https://github.com/gh-intel/sisakulint/blob/3e8edc7b3716ce532a42f67b4d05ed3aafcab5e8/README.md#configuration-file).

## Update gates and report consumers

The old 0/1/2/3 status interpretation no longer applies. Successful report production can return a combination of bits 1, 2, 4, 8, and 16; operational failures use standalone statuses 64, 66, 70, 74, and 75. A gate that fails on any nonzero status preserves failure handling. A gate that checks only bit 1 can pass conditional findings and incomplete analysis. See the [complete status table]({{< relref "cli.md#exit-status" >}}).

JSON output is a structured report, not an old template result. Read `certainty` alongside `severity`, retain `quality_findings`, and inspect input state and coverage. SARIF rule IDs use `<rule>.<kind>`, and fingerprints differ from the old implementation. Compare old and new SARIF under separate upload categories if you need to retain both result sets during migration; do not assume alert identity survives the upgrade. The upstream migration guide explicitly treats some GitHub alert lifecycle behavior as unverified inference.

Sources: [exit-code migration](https://github.com/gh-intel/sisakulint/blob/3e8edc7b3716ce532a42f67b4d05ed3aafcab5e8/MIGRATION.md#4-exit-codes), [output and SARIF migration](https://github.com/gh-intel/sisakulint/blob/3e8edc7b3716ce532a42f67b4d05ed3aafcab5e8/MIGRATION.md#5-output).

## Changes within the v0.4 series

| Release | Changes relevant to integration |
|---|---|
| [v0.4.0](https://github.com/gh-intel/sisakulint/releases/tag/v0.4.0) | First release of the rewritten v1 linter. New CLI, report model, rule declarations, facts, and safe/review fix modes. |
| [v0.4.1](https://github.com/gh-intel/sisakulint/releases/tag/v0.4.1) | Stops assuming answers to unknown facts. Dependent findings become conditional. Removes `--no-assumptions` and the configuration key `no-assumptions`. Adds required report field `unread_uses`, the `credentials.configuration-variable` finding kind, and `repo.runner-label-trusted`. |
| [v0.4.2](https://github.com/gh-intel/sisakulint/releases/tag/v0.4.2) | Adds required `call_paths` to ordinary and inconclusive findings, with SARIF `codeFlows`. Extends `--read-all` reporting through local call paths. Some fingerprints change once because anchors count every reference in a sink. Restores the Linux ARM build. |

When moving from v0.4.0, remove `--no-assumptions` and its configuration key. The new behavior is the default; keeping the flag fails with 64 and keeping the key fails with 66. A finding previously confirmed only by an assumed fact can now contribute bit 2 instead of bit 1. Supply verified answers through `--fact`, `--facts`, repository files, or `--online` where supported.

The report schema name stays `sisakulint/report/v0` across these releases, but the schema content changes. For example, use the [schema from v0.4.2](https://github.com/gh-intel/sisakulint/blob/3e8edc7b3716ce532a42f67b4d05ed3aafcab5e8/actions/lint/schema/report-v0.json) with v0.4.2 reports; a v0.4.1 validator rejects the new `call_paths` field. See [configuration and facts]({{< relref "configuration.md" >}}) and [CLI and reports]({{< relref "cli.md" >}}) for the current behavior.
