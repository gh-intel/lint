---
title: "Case 06: Credential Files in Artifacts"
weight: 6
---

# Case 06: Credential Files in Artifacts

## Checked inputs

The results below use [GOAT commit `4da23c8602b4`](https://github.com/step-security/github-actions-goat/tree/4da23c8602b4589bacdf7de77240113e02cdb884) and sisakulint **v0.5.0**, with default offline settings and no supplied facts.

Scope: all 24 workflow inputs in that fixed repository snapshot.

## Understanding the scenario

Credential persistence and artifact selection must meet for this disclosure path to exist. Checkout can leave authentication state for later Git commands. An upload that includes the relevant file can then carry it outside the runner. Removing only the visible workflow token from logs does not remove a credential already stored on disk.

Review the actual checkout version, credential location, uploaded paths and hidden-file handling together. An upload of a narrow build directory differs from uploading the whole workspace. If a later push genuinely needs credentials, moving or narrowing the upload may be more appropriate than disabling authentication indiscriminately. The recorded zero findings should be read against those conditions, not as approval of every broad artifact upload.

## Current behavior and interpretation

The recorded scan reports **zero `artipacked` findings**. Missing `persist-credentials: false` alone is not the rule’s finding condition. The rule looks for a persisted Git credential file that a later `actions/upload-artifact` step includes in an artifact. Its handling also distinguishes checkout versions that place credentials under `RUNNER_TEMP`.

The old page incorrectly counted every credential-persisting checkout as artifact disclosure. It also attached CVE-2023-51664 to Artipacked; that identifier belongs to the changed-files injection advisory [GHSA-mcph-m25j-8j63]({{< ref "docs/advisory/GHSA-mcph-m25j-8j63.md" >}}).

Inspect the uploaded paths, hidden-file handling and actual credential location. The rule can offer a `persist-credentials-false` fix for supported findings, but review its side effect first: later Git operations may need authentication. No such fix is implied for this recorded run.

Current rules: [artipacked]({{< ref "docs/rules/artipacked.md" >}}).

No findings from the listed rule(s) were reported for these targets in the recorded run.

## Sources and reproduction

- [Pinned GOAT repository](https://github.com/step-security/github-actions-goat/tree/4da23c8602b4589bacdf7de77240113e02cdb884)
- [v0.5.0 README](https://github.com/gh-intel/sisakulint/blob/v0.5.0/README.md)
- [Released artipacked implementation](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/artipacked.go)
- [Full scan method and limitations]({{< ref "docs/goat/_index.md" >}}#reproduce-the-scan)
