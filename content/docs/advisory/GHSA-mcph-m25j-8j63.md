---
title: "Changed Files: filenames in shell source"
weight: 26
---

# GHSA-mcph-m25j-8j63: Changed Files: filenames in shell source

## Advisory

changed-files returned filenames that a consuming run step could interpret as shell syntax. JSON-oriented escaping did not make arbitrary direct shell interpolation safe.

The [GitHub Advisory Database record](https://github.com/advisories/GHSA-mcph-m25j-8j63) is the source for the affected versions and publication date below. Advisory severity is separate from sisakulint finding severity.

| Field | Advisory record |
|---|---|
| CVE | CVE-2023-51664 |
| Advisory severity | high |
| Database publication | 2024-01-02 |

| Package | Affected versions | First patched version in this range |
|---|---|---|
| `tj-actions/changed-files` | `< 41` | `41` |

## How the vulnerability works

The original chain has two stages: a pull request supplies filenames, then a workflow inserts the action's filename output into a shell program. JSON escaping only answers a JSON-string question. It does not establish that those same bytes can be inserted safely into Bash source.

Moving the output to `env` prevents its contents from becoming shell syntax during expression replacement. However, a space-separated string is still an ambiguous representation for filenames containing spaces. A sound consumer needs both a data interface and a representation that preserves each filename. The measured fixture below intentionally does not reproduce the original producer; its inconclusive result is evidence about analysis scope, not proof of an exploit.

### Preserve both code and filename boundaries

{{< mermaid >}}
flowchart TD
    A["Contributor-controlled filenames"] --> B["Action output"]
    B --> C["Expression inserted into run source"]
    C --> D["Shell parses the generated program"]
    B --> E["Structured data consumed by a fixed program"]
{{< /mermaid >}}

A shell loop over one quoted string is not a general replacement for a list of filenames. The following consumer sketch requires its producer to return a **JSON array of strings** under an explicitly documented output contract. It shows how to retain boundaries without inserting the array into source; it does not claim that the measured fixture or every changed-files version emits this format.

```yaml
- name: Read a structured filename list
  env:
    FILES_JSON: ${{ steps.producer.outputs.files_json }}
  shell: bash
  run: |
    python3 - <<'PY'
    import json
    import os
    paths = json.loads(os.environ['FILES_JSON'])
    if not isinstance(paths, list) or any(not isinstance(p, str) for p in paths):
        raise SystemExit('Expected an array of filename strings')
    for path in paths:
        print(repr(path))
    PY
```

An actual file-processing consumer must additionally enforce its permitted path scope and pass each path as an argument to the intended tool. JSON parsing does not prevent a path from naming a sensitive file, and argument passing does not decide which files the workflow is authorized to access.

## Documentation example

This simplified example is retained from the site’s earlier case study. It is not a complete checkout of the affected project or an exact copy of the advisory’s proof of concept. The result below applies only to this YAML.

Here, a `run` step writes two fixed filenames to an output. It does not call `tj-actions/changed-files` or obtain filenames from an attacker-controlled change. It illustrates the scanner’s handling of an output-producing `run` step, not a reproduction of this advisory.

<!-- sisakulint-case-example:start -->
```yaml
on:
  pull_request_target:
    types: [opened, synchronize]

jobs:
  check-files:
    runs-on: ubuntu-latest
    permissions:
      contents: read
      pull-requests: read
    steps:
      - uses: actions/checkout@v4
        with:
          fetch-depth: 0

      - name: Get changed files
        id: changed-files
        run: |
          ALL_CHANGED_FILES="src/main.go src/test.go"
          echo "all_changed_files=$ALL_CHANGED_FILES" >> "$GITHUB_OUTPUT"

      - name: Process files
        run: |
          # Source interpolation; injection risk depends on who controls the producer
          for file in ${{ steps.changed-files.outputs.all_changed_files }}; do
            echo "Linting: $file"
          done

      - name: Count files
        run: |
          # The producer above writes fixed filenames, not attacker-controlled input
          FILE_COUNT=$(echo "${{ steps.changed-files.outputs.all_changed_files }}" | wc -w)
          echo "Changed $FILE_COUNT files"
```
<!-- sisakulint-case-example:end -->

## Reproduced result with v0.5.0 {#reproduced-result-with-v042}

This is an offline scan of the single example above, saved as `.github/workflows/example.yml` in an otherwise empty directory. No repository facts, external action files, acceptance file or network access were supplied.

```sh
sisakulint --root example-root --format json
```

| Reported kind | Certainty | Severity | Locations |
|---|---|---|---|
| [code-injection]({{< ref "docs/rules/code-injection.md" >}}) · `step-output-run` | inconclusive | critical | 25:27, 32:34 |
| [commit-sha]({{< ref "docs/rules/commit-sha.md" >}}) · `unpinned` | confirmed | high | 12:32 |

Exit code: **9**. Locations are `line:column` in the displayed example. `conditional` requires an unanswered fact; `inconclusive` means the scanner did not establish whether the reported location has the vulnerability. Neither means a confirmed exploit.

### Quality results

| Reported kind | Certainty | Locations |
|---|---|---|
| [dependabot-github-actions]({{< ref "docs/rules/dependabot-github-actions.md" >}}) · `no-update-tool` | confirmed | 12:32 |

These have no security severity and set no exit-code bit in this run. The empty example directory contains no Dependabot or Renovate configuration, so update-tool findings describe that fixture, not the original project.

## Relationship to the advisory

[code-injection]({{< ref "docs/rules/code-injection.md" >}}) reports two `step-output-run` locations as **inconclusive**. This illustrates the rule’s analysis boundary for values produced by a `run` step: it does not establish attacker control of the two fixed filenames in this example. The fixture therefore does not demonstrate the advisory’s unsafe filename flow or a confirmed injection. A third-party action output is a separate `step-output-remote-action` form.

The [known-vulnerable-actions]({{< ref "docs/rules/known-vulnerable-actions.md" >}}) rule is fact-dependent and is skipped by this default offline run. Use action/advisory facts or an online scan to evaluate version matches. A database match and a demonstrated exploit are different conclusions.

## Remediation

For workflows that consume an affected `tj-actions/changed-files` version, upgrade the action and replace source interpolation with a data interface suitable for filenames. Review how consumers split and process the returned list. The fixed-string fixture above does not itself use that affected action.

A rule appearing in a result does not imply an automatic fix is available. Consult the current rule page for its fix kinds and review requirements.

## Sources and reproducibility

- [Primary advisory](https://github.com/advisories/GHSA-mcph-m25j-8j63)
- [v0.5.0 README](https://github.com/gh-intel/sisakulint/blob/v0.5.0/README.md) and [migration guide](https://github.com/gh-intel/sisakulint/blob/v0.5.0/MIGRATION.md)
- [Released code-injection implementation](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/codeinjection.go)
- [Released known-vulnerable-actions implementation](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/knownvulnerableactions.go)
- [Case-example methodology]({{< ref "docs/advisory/_index.md" >}}#reproducing-the-examples)
