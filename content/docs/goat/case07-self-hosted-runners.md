---
title: "Case 07: Self-Hosted Runner Access"
weight: 7
---

# Case 07: Self-Hosted Runner Access

## Checked inputs

The results below use [GOAT commit `4da23c8602b4`](https://github.com/step-security/github-actions-goat/tree/4da23c8602b4589bacdf7de77240113e02cdb884) and sisakulint **v0.4.2**, with default offline settings and no supplied facts.

- [arc-codecov-simulation.yml](https://github.com/step-security/github-actions-goat/blob/4da23c8602b4589bacdf7de77240113e02cdb884/.github/workflows/arc-codecov-simulation.yml)
- [arc-secure-by-default.yml](https://github.com/step-security/github-actions-goat/blob/4da23c8602b4589bacdf7de77240113e02cdb884/.github/workflows/arc-secure-by-default.yml)
- [arc-solarwinds-simulation.yml](https://github.com/step-security/github-actions-goat/blob/4da23c8602b4589bacdf7de77240113e02cdb884/.github/workflows/arc-solarwinds-simulation.yml)
- [arc-zero-effort-observability.yml](https://github.com/step-security/github-actions-goat/blob/4da23c8602b4589bacdf7de77240113e02cdb884/.github/workflows/arc-zero-effort-observability.yml)
- [self-hosted-file-monitor-with-hr.yml](https://github.com/step-security/github-actions-goat/blob/4da23c8602b4589bacdf7de77240113e02cdb884/.github/workflows/self-hosted-file-monitor-with-hr.yml)
- [self-hosted-network-filtering-hr.yml](https://github.com/step-security/github-actions-goat/blob/4da23c8602b4589bacdf7de77240113e02cdb884/.github/workflows/self-hosted-network-filtering-hr.yml)
- [self-hosted-network-monitoring-hr.yml](https://github.com/step-security/github-actions-goat/blob/4da23c8602b4589bacdf7de77240113e02cdb884/.github/workflows/self-hosted-network-monitoring-hr.yml)

## Current behavior and interpretation

The offline scan reports **14 conditional findings across seven workflow files**. Public-repository and private/internal fork-policy alternatives can be reported for the same job when `repo.public`, `repo.allow-forking` and `repo.fork-pr-run-workflows` are unanswered. Custom runner labels can also require `repo.runner-label-trusted`.

These are alternative conditions, not 14 demonstrated compromises. Although the source repository is public, that fact was deliberately not supplied to this baseline offline scan. An assessment with that fact supplied has a different result set.

Review whether an untrusted contributor can schedule a job on the runner, which resources the runner can reach, and how it is isolated and cleaned up. An ephemeral label or an ARC-related filename alone does not establish those properties.

Current rules: [self-hosted-runner]({{< ref "docs/rules/self-hosted-runner.md" >}}).

| Kind | Certainty | Severity/category | Count |
|---|---|---|---|
| `self-hosted-runner.private` | conditional | high | 7 |
| `self-hosted-runner.public` | conditional | high | 7 |

## Sources and reproduction

- [Pinned GOAT repository](https://github.com/step-security/github-actions-goat/tree/4da23c8602b4589bacdf7de77240113e02cdb884)
- [v0.4.2 README](https://github.com/gh-intel/sisakulint/blob/v0.4.2/README.md)
- [Released self-hosted-runner implementation](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/rules/selfhostedrunner.go)
- [Full scan method and limitations]({{< ref "docs/goat/_index.md" >}}#reproduce-the-scan)
