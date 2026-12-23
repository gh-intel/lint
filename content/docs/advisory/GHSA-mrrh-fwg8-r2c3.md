---
title: "Changed Files: compromised release references"
weight: 28
---

# GHSA-mrrh-fwg8-r2c3: Changed Files: compromised release references

## Advisory

In March 2025, compromised changed-files tags resolved to code that extracted secrets from runner memory and printed them in logs. A historical compromised reference is different from a currently mutable tag or a generic shell-injection pattern.

The [GitHub Advisory Database record](https://github.com/advisories/GHSA-mrrh-fwg8-r2c3) is the source for the affected versions and publication date below. Advisory severity is separate from sisakulint finding severity.

| Field | Advisory record |
|---|---|
| CVE | CVE-2025-30066 |
| Advisory severity | high |
| Database publication | 2025-03-15 |

| Package | Affected versions | First patched version in this range |
|---|---|---|
| `tj-actions/changed-files` | `<= 45.0.7` | `46.0.1` |

## How the vulnerability works

This incident crossed the dependency trust boundary before the caller's ordinary steps could help: a selected action revision itself contained malicious code. An action executes with access provided by its job, so credential material accessible to that process can be exposed through the logs even when the workflow never intentionally prints it.

Separate three questions during response: which commit a historical run resolved, what that commit did, and which credentials were accessible at the time. A mutable-reference finding answers none of those historical questions by itself. Pinning a reviewed revision reduces future ref movement; incident investigation and credential rotation address past exposure.

## Documentation example

This simplified example is retained from the site’s earlier case study. It is not a complete checkout of the affected project or an exact copy of the advisory’s proof of concept. The result below applies only to this YAML.

<!-- sisakulint-case-example:start -->
```yaml
name: Vulnerable Pattern
on:
  pull_request:

jobs:
  process:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4

      # Historical incident involved mutable changed-files tags
      # The compromised implementation printed secret data to logs
      - uses: tj-actions/changed-files@v45
        with:
          files: |
            **/*.go
            **/*.ts

      - name: Process changed files
        env:
          GITHUB_TOKEN: ${{ secrets.GITHUB_TOKEN }}
          NPM_TOKEN: ${{ secrets.NPM_TOKEN }}
        run: |
          echo "Changed files: ${{ steps.changed-files.outputs.all_changed_files }}"
```
<!-- sisakulint-case-example:end -->

## Reproduced result with v0.5.0 {#reproduced-result-with-v042}

This is an offline scan of the single example above, saved as `.github/workflows/example.yml` in an otherwise empty directory. No repository facts, external action files, acceptance file or network access were supplied.

```sh
sisakulint --root example-root --format json
```

| Reported kind | Certainty | Severity | Locations |
|---|---|---|---|
| [commit-sha]({{< ref "docs/rules/commit-sha.md" >}}) · `unpinned` | confirmed | high | 9:32, 13:40 |
| [permissions]({{< ref "docs/rules/permissions.md" >}}) · `unwritten` | conditional | high | 7:5 |

Exit code: **3**. Locations are `line:column` in the displayed example. `conditional` requires an unanswered fact; `inconclusive` means the scanner did not establish whether the reported location has the vulnerability. Neither means a confirmed exploit.

The conditional results depend on these unanswered facts (JSON conditions from the report):

- `{"eq":true,"query":{"kind":"repo.default-token-write"}}`

### Quality results

| Reported kind | Certainty | Locations |
|---|---|---|
| [dependabot-github-actions]({{< ref "docs/rules/dependabot-github-actions.md" >}}) · `no-update-tool` | confirmed | 9:32 |

These have no security severity and set no exit-code bit in this run. The empty example directory contains no Dependabot or Renovate configuration, so update-tool findings describe that fixture, not the original project.

## Relationship to the advisory

[known-vulnerable-actions]({{< ref "docs/rules/known-vulnerable-actions.md" >}}), [commit-sha]({{< ref "docs/rules/commit-sha.md" >}}) distinguish a known affected version from a mutable reference. Neither finding proves that a particular historical job executed a compromised commit. That requires the actual resolved commit, incident window and run evidence.

The [known-vulnerable-actions]({{< ref "docs/rules/known-vulnerable-actions.md" >}}) rule is fact-dependent and is skipped by this default offline run. Use action/advisory facts or an online scan to evaluate version matches. A database match and a demonstrated exploit are different conclusions.

## Remediation

Review which commits affected runs actually executed, inspect exposure and rotate compromised credentials. Pin a reviewed patched commit and examine transitive dependencies; pinning an already malicious commit preserves the malicious code.

A rule appearing in a result does not imply an automatic fix is available. Consult the current rule page for its fix kinds and review requirements.

## Sources and reproducibility

- [Primary advisory](https://github.com/advisories/GHSA-mrrh-fwg8-r2c3)
- [v0.5.0 README](https://github.com/gh-intel/sisakulint/blob/v0.5.0/README.md) and [migration guide](https://github.com/gh-intel/sisakulint/blob/v0.5.0/MIGRATION.md)
- [Released known-vulnerable-actions implementation](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/knownvulnerableactions.go)
- [Released commit-sha implementation](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/commitsha.go)
- [Case-example methodology]({{< ref "docs/advisory/_index.md" >}}#reproducing-the-examples)
