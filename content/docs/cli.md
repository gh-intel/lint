---
title: "CLI and reports"
weight: 20
---

# CLI and reports

```text
sisakulint [flags] [PATH...]
```

Place flags before positional paths. `sisakulint --help` prints the full option list; the help path exits with status 64 in the documented baseline. The commands below use the CLI introduced in v0.4.0, whose flags and report format differ from v0.3.8 and earlier. See the [documentation overview]({{< relref "_index.md" >}}) for the reference baseline.

## Inputs and rule selection

| Option | Behavior |
|---|---|
| `--root DIR` | Read a local repository, default `.`; no ancestor search. |
| `PATH...` | Read the named files relative to the root. Since v0.4.3, an absolute path under the root is read as the path relative to it; a path outside the root stops with status 64. |
| `--read-all PATH...` | Read the whole repository and report findings related to these paths, including local call paths since v0.4.2. |
| `--stdin-name PATH` | Read one file from standard input under this repository-relative name. |
| `--exclude PATH` | Exclude a repository path and its descendants from discovery; repeatable. `.github/workflows` cannot be excluded. |
| `--rule ID[,ID...]` | Run **only** the named rules; repeatable. |
| `--add-rule ID[,ID...]` | Run the named rules in addition to the default selection, or to the one that `--rule` or `--skip-rule` makes; repeatable. A rule that `--skip-rule` names still does not run. Added in v0.5.0. |
| `--skip-rule ID[,ID...]` | Skip named rules; the other rules retain their default activation conditions. |
| `--fail-on SEVERITY` | Lowest severity setting bits 1, 2, and 8: `info`, `low`, `medium`, `high`, or `critical`. Default: `info`. |
| `--fail-on-quality ID[,ID...]` | Add 32 to the exit status when a named quality rule reports a finding; repeatable. It does not make the rule run. An ID that is not a quality rule stops with status 64. Added in v0.5.0. |

Rule selection accepts exact rule IDs, such as `code-injection`, rather than regular expressions or finding-kind IDs such as `code-injection.controlled`. `--rule missing-timeout-minutes` runs that quality rule alone; `--add-rule missing-timeout-minutes` runs it together with the default rules. The registry's `default_run` explains which rules require supplied facts, `--online`, or explicit selection.

```sh
sisakulint --root . --rule code-injection,commit-sha
sisakulint --root . --skip-rule commit-sha
sisakulint --root . --add-rule missing-timeout-minutes --fail-on-quality missing-timeout-minutes
sisakulint --root . --read-all .github/workflows/ci.yml
```

Source: [CLI argument parsing](https://github.com/gh-intel/sisakulint/blob/00fb26fdc2bb46cf0578e6d1fe40852906cd16e5/actions/cli/cli.go), [selection semantics](https://github.com/gh-intel/sisakulint/blob/00fb26fdc2bb46cf0578e6d1fe40852906cd16e5/README.md#usage).

## Output formats

| Option | Output |
|---|---|
| `--format text` | Default human-readable report, grouped by finding kind. |
| `--format line` | One finding per line: `path:line:column: severity kind: message`. |
| `--format json` | Structured report conforming to this release's `sisakulint/report/v0` schema. |
| `--format sarif` | SARIF 2.1.0. Rule descriptors use finding-kind IDs such as `code-injection.controlled`. |
| `--report FILE` | Also write the JSON report to a file, independently of stdout format. |
| `--sarif FILE` | Also write SARIF to a file, independently of stdout format. |
| `--html FILE` | Also write an HTML report with evidence paths and source excerpts. |
| `--serve` | Serve the report view on a loopback address until interrupted. |
| `--detail summary`, `normal`, or `full` | Choose text detail; `normal` is the default. `-v` and `--verbose` mean `full`. |
| `--color auto`, `always`, or `never` | Control text color; `auto` respects terminal detection and `NO_COLOR`. |

Go output templates are not supported. Use `--format json`, not `--format '{{json .}}'`; use `--format sarif`, not `--format '{{sarif .}}'`.

```sh
sisakulint --root . --format json > sisakulint-report.json
sisakulint --root . --format line --report sisakulint-report.json
sisakulint --root . --sarif sisakulint.sarif
sisakulint --root . --html sisakulint.html
```

An HTML report includes workflow source. A facts export can include the contents of fetched private actions or workflows. Choose where to publish these files with their actual contents in mind.

Source: [CLI output options](https://github.com/gh-intel/sisakulint/blob/00fb26fdc2bb46cf0578e6d1fe40852906cd16e5/actions/cli/cli.go), [SARIF mapping](https://github.com/gh-intel/sisakulint/blob/00fb26fdc2bb46cf0578e6d1fe40852906cd16e5/actions/cli/sarif.go).

### JSON consumers and call paths

Security results are in `findings`; read each result's `severity` and `certainty`. Quality results are in `quality_findings`. The report also records inputs, rules that ran or were skipped, facts, internal errors, and remote revision information when applicable. Use the [report schema for the reference release](https://github.com/gh-intel/sisakulint/blob/00fb26fdc2bb46cf0578e6d1fe40852906cd16e5/actions/lint/schema/report-v0.json) as the complete contract.

For findings inside local composite actions and reusable workflows, `call_paths` traces each workflow caller through its `uses` calls to the reported location. It is separate from `evidence` and `related`. The field is required for both ordinary and inconclusive findings since v0.4.2 and is an empty array when no workflow in the run calls that location. At most 64 paths per location are written. Text prints `call path:` lines, and SARIF represents each path as a `codeFlows` entry.

`--read-all` can therefore report an existing finding in a local callee when you name a caller workflow. This includes findings of any certainty. Fixing those reported findings can change a callee file outside the named paths.

`unread_uses`, added in v0.4.1, lists external action and reusable-workflow definitions that the run did not ask for. It is not a finding, sets no exit bit, and is absent from the `line` and SARIF views. Read JSON or the text report's `not read` entries to inspect this coverage limitation.

The schema identifier remains `sisakulint/report/v0`, but its shape changed: v0.4.1 requires `unread_uses`, v0.4.2 requires `call_paths` in findings, v0.4.3 adds the condition leaf `{"kind": "<fact kind>", "unasked": true}` and the optional finding field `private_keys`, v0.4.5 adds the optional finding field `workflow_disabled`, and v0.5.0 removes `safety` from the top-level `fix` result, which only a run that writes fixes has. A validator that uses the v0.4.2 schema rejects a report that holds any of the added fields, and the v0.4.5 schema rejects a v0.5.0 report of a run that wrote fixes, because it requires that `safety`. Validate with the schema shipped with the executable's release. The unchanged `v0` identifier does not guarantee compatibility with an older schema.

Sources: [v0.4.1 schema changes](https://github.com/gh-intel/sisakulint/releases/tag/v0.4.1), [v0.4.2 changes](https://github.com/gh-intel/sisakulint/releases/tag/v0.4.2), [v0.4.3 changes](https://github.com/gh-intel/sisakulint/releases/tag/v0.4.3), [v0.4.5 changes](https://github.com/gh-intel/sisakulint/releases/tag/v0.4.5), [v0.5.0 changes](https://github.com/gh-intel/sisakulint/releases/tag/v0.5.0), [call-path behavior](https://github.com/gh-intel/sisakulint/blob/00fb26fdc2bb46cf0578e6d1fe40852906cd16e5/README.md#usage).

## Automatic fixes

| Command | Effect |
|---|---|
| `sisakulint --root . --fix=all --dry-run` | Preview all available fixes as a unified diff; write no source changes. |
| `sisakulint --root . --fix=all` | Write all available fixes. |
| `sisakulint --root . --fix=commit-sha.pin-sha --dry-run` | Preview only the fixes of the named fix kind. |
| `sisakulint --root . --fix=commit-sha.pin-sha,code-injection.env-var` | Write only the fixes of the named fix kinds. |

The documented registry declares **15 fix kinds across 12 security rules**. Name a fix kind as `<rule>.<fix kind>`. Text and line output tag each finding that has a fix with the value that writes it, such as `[--fix=commit-sha.pin-sha]`. `--fix` without a value, `--fix=safe`, `--fix=review`, and an unknown name write nothing and stop with status 64. A declared fix is not available for every finding of its rule. Required facts must be known before analysis; missing facts can prevent a fix from being produced. Findings in a fetched external action or workflow have no automatic fix because that file is outside the repository being changed.

Before v0.5.0, each fix kind had a safety class, `safe` or `review`, and `--fix=review` wrote every fix. v0.5.0 removes the class. Use `--fix=all` where you used `--fix=review`; see the [migration guide]({{< relref "migration.md#update-automatic-fixes-for-v050" >}}).

Fixes expose their possible side effects in rule declarations and the report. The CLI reruns the selected rules to check the changes. It reports changed summaries that skipped rules did not check; skipping rules therefore narrows fix verification. `--add-attacker` cannot be combined with `--fix`.

The report and finding bits of a fix run describe the findings before the edits; the report's `fix` field records what was applied. Run the analysis again to inspect the resulting files. A successful write does not by itself turn the original finding status into 0.

Sources: [fix declarations in the rule registry](https://github.com/gh-intel/sisakulint/tree/00fb26fdc2bb46cf0578e6d1fe40852906cd16e5/actions/rules), [fix application](https://github.com/gh-intel/sisakulint/blob/00fb26fdc2bb46cf0578e6d1fe40852906cd16e5/actions/lint/apply.go), [CLI fix behavior](https://github.com/gh-intel/sisakulint/blob/00fb26fdc2bb46cf0578e6d1fe40852906cd16e5/actions/cli/fix.go).

## Exit status

After producing a report and completing the requested work, sisakulint returns the sum of the applicable bits, from 0 through 63:

| Bit | Meaning |
|---|---|
| `1` | A confirmed security finding meets `--fail-on`. |
| `2` | A conditional security finding meets `--fail-on`, or no input remains other than excluded inputs. |
| `4` | An internal error occurred. |
| `8` | An unaccepted inconclusive finding belongs to a rule whose highest severity meets `--fail-on`. |
| `16` | An input or a called local input is unreadable or invalid. PR analysis also uses this bit for relevant changes on the base after the merge base, or changed inputs left out by exclusion. |
| `32` | A quality rule named by `--fail-on-quality` reported a finding. Added in v0.5.0. |

For example, 3 means bits 1 and 2 are both set. Quality findings set none of these bits unless `--fail-on-quality` names their rule. `--fail-on` does not apply to them, because a quality rule has no severity. An accepted inconclusive finding stays in the report with its acceptance reason but no longer contributes bit 8.

In v0.5.0, the text output does not show bit 32. It prints `exit code 0` and says that the exit code does not count quality findings, even when the process exits with 32. Use the exit status of the process, not the text summary.

Failures outside that bitset use these standalone statuses:

| Status | Meaning |
|---|---|
| `64` | Invalid arguments or usage. |
| `66` | Input preparation or retrieval fails before a report can be emitted: for example, a missing explicitly requested file, an inaccessible repository root, unreadable or invalid configuration/facts/acceptances, or failed remote repository/ref/PR retrieval. |
| `70` | Not all requested fixes could be written. |
| `74` | A requested output could not be written. |
| `75` | The PR head differs from `--pull-request-head`. |

Statuses 64, 66, and 75 write no report to stdout. Do not interpret these standalone statuses as a report bitset. In particular, distinguish a preparation failure (66) from an input that reaches analysis and is recorded as unreadable or invalid (bit 16). For example, an explicitly requested nonexistent workflow returns 66, whereas a collected workflow containing malformed YAML can produce a report with bit 16. A bitset can contain other bits as well.

A CI command that fails on every nonzero status preserves conditional, inconclusive, and operational failures. Raising `--fail-on` affects security bits 1, 2, and 8; it does not suppress unreadable inputs or internal errors. If you intentionally accept conditional findings, define the remaining failure policy explicitly rather than checking only `status & 1`.

Sources: [classification implementation](https://github.com/gh-intel/sisakulint/blob/00fb26fdc2bb46cf0578e6d1fe40852906cd16e5/actions/lint/classify.go), [standalone statuses](https://github.com/gh-intel/sisakulint/blob/00fb26fdc2bb46cf0578e6d1fe40852906cd16e5/actions/cli/cli.go), [migration notes for CI gates](https://github.com/gh-intel/sisakulint/blob/00fb26fdc2bb46cf0578e6d1fe40852906cd16e5/MIGRATION.md#4-exit-codes).

## Remote repositories and pull requests

```sh
sisakulint --remote OWNER/REPOSITORY@REF
sisakulint --remote OWNER/REPOSITORY --pull-request 42
sisakulint --remote OWNER/REPOSITORY --pull-request 42 --pull-request-head HEAD_SHA
```

Replace the uppercase values and PR number. `--remote` resolves one repository/ref to a commit and reads its tree and blobs through the GitHub API, without cloning. This input retrieval uses the network even without `--online`; `--online` separately enables the fact resolver. Authentication uses `GITHUB_TOKEN` only.

A PR run reads the PR head, not the test merge commit. It reads the whole repository and reports locations related to changed inputs. Pin the expected head with `--pull-request-head` when attaching a result to a commit. A path argument in PR mode can narrow the printed results further, but hidden findings in other changed inputs still count toward the exit status.

To write the fetched files locally and fix them:

```sh
sisakulint --remote OWNER/REPOSITORY@REF --write-snapshot fixed --fix=all
```

`fixed` must not already exist. See the [upstream remote and PR documentation](https://github.com/gh-intel/sisakulint/blob/00fb26fdc2bb46cf0578e6d1fe40852906cd16e5/README.md#reading-a-github-repository-and-a-pull-request) for input limits, base-branch changes, exclusions, and gate deployment considerations.

## Inspect declarations and examples

```sh
sisakulint --registry > sisakulint-registry.json
sisakulint --registry=full > sisakulint-registry-full.json
sisakulint --explain code-injection
sisakulint --explain terms
sisakulint --examples --html sisakulint-examples.html
```

The registry is the machine-readable catalog of rules, finding kinds, activation conditions, fixes, and declared limitations. `--registry=full` also includes the fact answers used by each example. `--explain` produces human-readable Markdown. The example catalog runs the embedded examples with their declared facts; it does not analyze your repository.

Since v0.5.0, the registry JSON writes a limitation that several rules share once, in the top-level array `shared_limitations`. The declaration in each rule then has `shared`, the `ref` of that entry, in place of `text`. A reader of the registry must look up the text there. `--explain` still prints every limitation of a rule.

Source: [CLI declaration and example modes](https://github.com/gh-intel/sisakulint/blob/00fb26fdc2bb46cf0578e6d1fe40852906cd16e5/actions/cli/cli.go).
