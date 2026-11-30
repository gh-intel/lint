---
title: "Case 03: Known Vulnerable Actions"
weight: 3
---

# Case 03: Known Vulnerable Actions

## Checked inputs

The results below use [GOAT commit `4da23c8602b4`](https://github.com/step-security/github-actions-goat/tree/4da23c8602b4589bacdf7de77240113e02cdb884) and sisakulint **v0.4.2**, with default offline settings and no supplied facts.

- [changed-files-vulnerability-with-hr.yml](https://github.com/step-security/github-actions-goat/blob/4da23c8602b4589bacdf7de77240113e02cdb884/.github/workflows/changed-files-vulnerability-with-hr.yml)
- [changed-files-vulnerability-without-hr.yml](https://github.com/step-security/github-actions-goat/blob/4da23c8602b4589bacdf7de77240113e02cdb884/.github/workflows/changed-files-vulnerability-without-hr.yml)
- [tj-actions-changed-files-incident.yaml](https://github.com/step-security/github-actions-goat/blob/4da23c8602b4589bacdf7de77240113e02cdb884/.github/workflows/tj-actions-changed-files-incident.yaml)
- [baseline_checks.yml](https://github.com/step-security/github-actions-goat/blob/4da23c8602b4589bacdf7de77240113e02cdb884/.github/workflows/baseline_checks.yml)

## Current behavior and interpretation

The default offline run **skips `known-vulnerable-actions`** because no advisory and version facts are supplied. This is not a result saying that the actions have no known vulnerabilities. To evaluate affected versions, use recorded facts or run the named rule with `--online`, and retain the exact ref and advisory data used.

Two different changed-files issues must be kept separate: [GHSA-mcph-m25j-8j63]({{< ref "docs/advisory/GHSA-mcph-m25j-8j63.md" >}}) concerns unsafe use of filename outputs, while [GHSA-mrrh-fwg8-r2c3]({{< ref "docs/advisory/GHSA-mrrh-fwg8-r2c3.md" >}}) documents the **March 2025** compromise. The old page’s “March 2023” date for that compromise was incorrect.

Select a reviewed patched version and pin its full commit SHA. A tag warning does not prove an advisory match, and pinning a malicious commit does not remediate it. Audit transitive action references and rotate credentials if an affected run exposed them.

Current rules: [known-vulnerable-actions]({{< ref "docs/rules/known-vulnerable-actions.md" >}}).

No findings from the listed rule(s) were reported for these targets in the recorded run.

## Sources and reproduction

- [Pinned GOAT repository](https://github.com/step-security/github-actions-goat/tree/4da23c8602b4589bacdf7de77240113e02cdb884)
- [v0.4.2 README](https://github.com/gh-intel/sisakulint/blob/v0.4.2/README.md)
- [Released known-vulnerable-actions implementation](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/rules/knownvulnerableactions.go)
- [Full scan method and limitations]({{< ref "docs/goat/_index.md" >}}#reproduce-the-scan)
