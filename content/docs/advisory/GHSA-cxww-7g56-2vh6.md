---
title: "Download Artifact: extraction path traversal"
weight: 16
---

# GHSA-cxww-7g56-2vh6: Download Artifact: extraction path traversal

## Advisory

Affected download-artifact releases could write outside the intended extraction directory when an archive contained path traversal filenames. The vulnerable extraction implementation is distinct from selecting an untrusted artifact.

The [GitHub Advisory Database record](https://github.com/advisories/GHSA-cxww-7g56-2vh6) is the source for the affected versions and publication date below. Advisory severity is separate from sisakulint finding severity.

| Field | Advisory record |
|---|---|
| CVE | CVE-2024-42471 |
| Advisory severity | high |
| Database publication | 2024-09-03 |

| Package | Affected versions | First patched version in this range |
|---|---|---|
| `actions/download-artifact` | `>= 4.0.0, < 4.1.3` | `4.1.3` |

## How the vulnerability works

An archive entry has a destination path as well as contents. A vulnerable extractor can let that path escape the intended directory, so an artifact expected to populate one workspace area may overwrite files used by later steps. This can matter even if the downloader selected the intended run.

Upgrade the extraction implementation, then review artifact provenance and subsequent execution separately. Restricting an artifact name does not sanitize entry paths; sanitizing paths does not authenticate the producer. The fork-selection advisory and this extraction advisory illustrate two different controls along the same download-and-consume chain.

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

      # Vulnerable: v4.1.2 and earlier have zip-slip vulnerability
      # Malicious artifact can write to ../../../../.github/workflows/
      - uses: actions/download-artifact@v4.1.2
        with:
          name: build-output
          path: ./artifacts

      - name: Process artifacts
        run: |
          ls -R ./artifacts
          # If artifact contains ../../../.github/workflows/backdoor.yml
          # it overwrites workflow files with malicious code
```
<!-- sisakulint-case-example:end -->

## Reproduced result with v0.5.0 {#reproduced-result-with-v042}

This is an offline scan of the single example above, saved as `.github/workflows/example.yml` in an otherwise empty directory. No repository facts, external action files, acceptance file or network access were supplied.

```sh
sisakulint --root example-root --format json
```

| Reported kind | Certainty | Severity | Locations |
|---|---|---|---|
| [commit-sha]({{< ref "docs/rules/commit-sha.md" >}}) · `unpinned` | confirmed | high | 9:32, 13:41 |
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

The affected implementation is inside an action or reusable workflow. An offline scan of a caller does not read that external implementation. [artifact-poisoning]({{< ref "docs/rules/artifact-poisoning.md" >}}) may identify related visible patterns, but generic trigger, permission and tag findings are not detection of this advisory’s underlying defect.

The [known-vulnerable-actions]({{< ref "docs/rules/known-vulnerable-actions.md" >}}) rule is fact-dependent and is skipped by this default offline run. Use action/advisory facts or an online scan to evaluate version matches. A database match and a demonstrated exploit are different conclusions.

## Remediation

Upgrade the downloader. Also review the provenance and intended use of downloaded artifacts; fixing path traversal does not establish that an artifact’s contents are trustworthy.

A rule appearing in a result does not imply an automatic fix is available. Consult the current rule page for its fix kinds and review requirements.

## Sources and reproducibility

- [Primary advisory](https://github.com/advisories/GHSA-cxww-7g56-2vh6)
- [v0.5.0 README](https://github.com/gh-intel/sisakulint/blob/v0.5.0/README.md) and [migration guide](https://github.com/gh-intel/sisakulint/blob/v0.5.0/MIGRATION.md)
- [Released artifact-poisoning implementation](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/artifactpoisoning.go)
- [Released known-vulnerable-actions implementation](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/knownvulnerableactions.go)
- [Case-example methodology]({{< ref "docs/advisory/_index.md" >}}#reproducing-the-examples)
