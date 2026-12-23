---
title: "Verify Changed Files: unsafe output consumption"
weight: 21
---

# GHSA-ghm2-rq8q-wrhc: Verify Changed Files: unsafe output consumption

## Advisory

verify-changed-files returned attacker-controlled filenames that could become shell code if a consuming workflow inserted the output directly into run. The vulnerability depends on the consumer, not merely on the existence of an output.

The [GitHub Advisory Database record](https://github.com/advisories/GHSA-ghm2-rq8q-wrhc) is the source for the affected versions and publication date below. Advisory severity is separate from sisakulint finding severity.

| Field | Advisory record |
|---|---|
| CVE | CVE-2023-52137 |
| Advisory severity | high |
| Database publication | 2024-01-02 |

| Package | Affected versions | First patched version in this range |
|---|---|---|
| `tj-actions/verify-changed-files` | `< 17` | `17` |

## How the vulnerability works

The producer reports filenames, while the consumer decides whether those filenames remain data. Direct substitution into `run` causes the output's bytes to become shell source before the command executes. A filename escaping scheme designed for another representation cannot be assumed to preserve this boundary.

Inspect every consumer, including loops and logging statements. Use a structured list or an explicitly defined filename transport, and pass each filename as an argument. A quoted environment variable containing the whole list prevents source injection but does not magically split the list into the original files; representation and execution safety both need attention.

## Documentation example

This simplified example is retained from the site’s earlier case study. It is not a complete checkout of the affected project or an exact copy of the advisory’s proof of concept. The result below applies only to this YAML.

<!-- sisakulint-case-example:start -->
```yaml
on:
  pull_request_target:
    types: [opened, synchronize]

jobs:
  verify-files:
    runs-on: ubuntu-latest
    permissions:
      contents: read
      pull-requests: read
    steps:
      - uses: actions/checkout@v4
        with:
          ref: ${{ github.event.pull_request.head.sha }}

      - name: Verify changed files
        id: verify-changed-files
        run: |
          CHANGED_FILES="file1.txt file2.txt"
          echo "changed_files=$CHANGED_FILES" >> "$GITHUB_OUTPUT"

      - name: Process changed files
        run: |
          # Vulnerable: Direct substitution without env variable
          echo "Changed files: ${{ steps.verify-changed-files.outputs.changed_files }}"

          # Vulnerable: Iteration without proper quoting
          for file in ${{ steps.verify-changed-files.outputs.changed_files }}; do
            echo "Processing: $file"
          done
```
<!-- sisakulint-case-example:end -->

## Reproduced result with v0.5.0 {#reproduced-result-with-v042}

This is an offline scan of the single example above, saved as `.github/workflows/example.yml` in an otherwise empty directory. No repository facts, external action files, acceptance file or network access were supplied.

```sh
sisakulint --root example-root --format json
```

| Reported kind | Certainty | Severity | Locations |
|---|---|---|---|
| [code-injection]({{< ref "docs/rules/code-injection.md" >}}) · `step-output-run` | inconclusive | critical | 28:27, 25:36 |
| [commit-sha]({{< ref "docs/rules/commit-sha.md" >}}) · `unpinned` | confirmed | high | 12:32 |

Exit code: **9**. Locations are `line:column` in the displayed example. `conditional` requires an unanswered fact; `inconclusive` means the scanner did not establish whether the reported location has the vulnerability. Neither means a confirmed exploit.

### Quality results

| Reported kind | Certainty | Locations |
|---|---|---|
| [dependabot-github-actions]({{< ref "docs/rules/dependabot-github-actions.md" >}}) · `no-update-tool` | confirmed | 12:32 |

These have no security severity and set no exit-code bit in this run. The empty example directory contains no Dependabot or Renovate configuration, so update-tool findings describe that fixture, not the original project.

## Relationship to the advisory

[code-injection]({{< ref "docs/rules/code-injection.md" >}}) reports direct source interpolation it can analyze. An unknown third-party action output can instead be inconclusive (the `step-output-remote-action` form). The scanner must not be described as proving every producer-to-consumer taint path.

The [known-vulnerable-actions]({{< ref "docs/rules/known-vulnerable-actions.md" >}}) rule is fact-dependent and is skipped by this default offline run. Use action/advisory facts or an online scan to evaluate version matches. A database match and a demonstrated exploit are different conclusions.

## Remediation

Update the action and avoid treating its output as shell source. Use a data interface that preserves filenames correctly; shell word splitting is not a reliable filename parser.

A rule appearing in a result does not imply an automatic fix is available. Consult the current rule page for its fix kinds and review requirements.

## Sources and reproducibility

- [Primary advisory](https://github.com/advisories/GHSA-ghm2-rq8q-wrhc)
- [v0.5.0 README](https://github.com/gh-intel/sisakulint/blob/v0.5.0/README.md) and [migration guide](https://github.com/gh-intel/sisakulint/blob/v0.5.0/MIGRATION.md)
- [Released code-injection implementation](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/codeinjection.go)
- [Released known-vulnerable-actions implementation](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/knownvulnerableactions.go)
- [Case-example methodology]({{< ref "docs/advisory/_index.md" >}}#reproducing-the-examples)
