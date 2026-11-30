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

## Understanding the scenario

A build output can be altered after source checkout, for example by a tool or dependency running during the build. Reviewing workflow YAML identifies the operations allowed to run; it does not reveal every file write made by their implementation.

Investigate which process changed which file and when, and whether the final artifact corresponds to the reviewed inputs. A reproducibility check, dependency review and runtime file observation provide different pieces of that evidence. SHA-pinning a setup action stabilizes one dependency choice but does not establish the provenance of every file produced later.

## Current behavior and interpretation

These demonstrations concern code in a build tool or dependency modifying files during a run. The recorded sisakulint scan parses workflows and action definitions; it does not execute an npm lifecycle script or compare a runner’s filesystem before and after the build.

The report contains no finding that proves the simulated file tampering. Generic action-pinning, permission or runner findings concern different properties. Likewise, a clean workflow scan would not establish that every build input or produced artifact is trustworthy.

Use the actual dependency code, build inputs, provenance and runtime file evidence to evaluate this scenario. Pinning a workflow action identifies its revision but is not a complete software dependency audit or a proof of reproducible output.

## Sources and reproduction

- [Pinned GOAT repository](https://github.com/step-security/github-actions-goat/tree/4da23c8602b4589bacdf7de77240113e02cdb884)
- [v0.4.2 README](https://github.com/gh-intel/sisakulint/blob/v0.4.2/README.md)
- [Full scan method and limitations]({{< ref "docs/goat/_index.md" >}}#reproduce-the-scan)
