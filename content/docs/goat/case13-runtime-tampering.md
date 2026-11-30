---
title: "Case 13: Build-Time File Tampering"
weight: 13
---

# Case 13: Build-Time File Tampering

## Checked inputs

The results below use [GOAT commit `4da23c8602b4`](https://github.com/step-security/github-actions-goat/tree/4da23c8602b4589bacdf7de77240113e02cdb884) and sisakulint **v0.4.2**, with default offline settings and no supplied facts.

- [arc-solarwinds-simulation.yml](https://github.com/step-security/github-actions-goat/blob/4da23c8602b4589bacdf7de77240113e02cdb884/.github/workflows/arc-solarwinds-simulation.yml)
- [hosted-file-monitor-with-hr.yml](https://github.com/step-security/github-actions-goat/blob/4da23c8602b4589bacdf7de77240113e02cdb884/.github/workflows/hosted-file-monitor-with-hr.yml)
- [hosted-file-monitor-without-hr.yml](https://github.com/step-security/github-actions-goat/blob/4da23c8602b4589bacdf7de77240113e02cdb884/.github/workflows/hosted-file-monitor-without-hr.yml)
- [self-hosted-file-monitor-with-hr.yml](https://github.com/step-security/github-actions-goat/blob/4da23c8602b4589bacdf7de77240113e02cdb884/.github/workflows/self-hosted-file-monitor-with-hr.yml)

## Current behavior and interpretation

These demonstrations concern code in a build tool or dependency modifying files during a run. The recorded sisakulint scan parses workflows and action definitions; it does not execute an npm lifecycle script or compare a runner’s filesystem before and after the build.

The report contains no finding that proves the simulated file tampering. Generic action-pinning, permission or runner findings concern different properties. Likewise, a clean workflow scan would not establish that every build input or produced artifact is trustworthy.

Use the actual dependency code, build inputs, provenance and runtime file evidence to evaluate this scenario. Pinning a workflow action identifies its revision but is not a complete software dependency audit or a proof of reproducible output.

## Sources and reproduction

- [Pinned GOAT repository](https://github.com/step-security/github-actions-goat/tree/4da23c8602b4589bacdf7de77240113e02cdb884)
- [v0.4.2 README](https://github.com/gh-intel/sisakulint/blob/v0.4.2/README.md)
- [Full scan method and limitations]({{< ref "docs/goat/_index.md" >}}#reproduce-the-scan)
