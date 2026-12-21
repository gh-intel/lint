---
title: "GitHub Security Lab"
weight: 30
bookCollapseSection: true
---

# GitHub Security Lab Case Studies

This section contains **20 GHSL case studies**, with all 20 displayed workflow examples reproduced using the recorded scanner release. The cases link to the original GitHub Security Lab reports and distinguish their real attack chains from the simplified examples on this site.

The previous claim of “100% detection (18/18)” did not describe this 20-page corpus or the current engine. For example, GHSL-2025-077 involves a runtime approval race, and GHSL-2025-087 produces an inconclusive result for a remote action output. No advisory detection percentage is inferred from generic warnings.

## Read by attack mechanism

| Mechanism | Representative cases | What to follow |
|---|---|---|
| Executing a local action from a PR checkout | [Actual]({{< ref "GHSL-2024-325.md" >}}), [PowerCalc]({{< ref "GHSL-2025-006.md" >}}), [AG Grid]({{< ref "GHSL-2025-082.md" >}}) | Which revision supplies the action implementation |
| Approval and revision races | [Branch Deploy]({{< ref "GHSL-2025-038.md" >}}), [Beeware]({{< ref "GHSL-2025-077.md" >}}) | The commit reviewed versus the commit executed |
| A downstream workflow with stronger privileges | [Datadog Metrics]({{< ref "GHSL-2025-084.md" >}}), [PX4]({{< ref "GHSL-2025-087.md" >}}), [Cross-platform Actions]({{< ref "GHSL-2025-099.md" >}}) | Code, artifacts and metadata crossing between runs |
| Data inserted into a program | [YDB composite action]({{< ref "GHSL-2025-089.md" >}}), [PyMAPDL JavaScript]({{< ref "GHSL-2025-091.md" >}}), [ACL heredoc]({{< ref "GHSL-2025-103.md" >}}) | The interpreter and the time it parses the input |
| An incomplete fix across branches | [Nx]({{< ref "GHSL-2025-111.md" >}}) | Which copies of the workflow remain executable |

Use the diagrams and remediation sketches to understand the trust boundary, and use the recorded result to understand the scanner's current evidence. A supported pattern, an unanswered repository fact and an unmodeled value require different next steps; see [Architecture]({{< ref "docs/architecture.md" >}}).

## Case index

| Case | Subject | Example status |
|---|---|---|
| [GHSL-2024-325]({{< ref "GHSL-2024-325.md" >}}) | Actual: execution of an untrusted local action | Offline example reproduced |
| [GHSL-2024-326]({{< ref "GHSL-2024-326.md" >}}) | Actual: branch-name injection | Offline example reproduced |
| [GHSL-2025-006]({{< ref "GHSL-2025-006.md" >}}) | Home Assistant PowerCalc: untrusted composite action | Offline example reproduced |
| [GHSL-2025-038]({{< ref "GHSL-2025-038.md" >}}) | Branch Deploy: approval race | Offline example reproduced |
| [GHSL-2025-077]({{< ref "GHSL-2025-077.md" >}}) | Beeware: review-to-label race | Offline example reproduced |
| [GHSL-2025-082]({{< ref "GHSL-2025-082.md" >}}) | ag-grid: untrusted local action | Offline example reproduced |
| [GHSL-2025-084]({{< ref "GHSL-2025-084.md" >}}) | Datadog Actions Metrics: untrusted workflow_run code | Offline example reproduced |
| [GHSL-2025-087]({{< ref "GHSL-2025-087.md" >}}) | PX4-Autopilot: artifact-derived script input | Offline example reproduced |
| [GHSL-2025-089]({{< ref "GHSL-2025-089.md" >}}) | YDB: composite-action input injection | Offline example reproduced |
| [GHSL-2025-090]({{< ref "GHSL-2025-090.md" >}}) | Harvester: pull request title in a heredoc | Offline example reproduced |
| [GHSL-2025-091]({{< ref "GHSL-2025-091.md" >}}) | PyMAPDL: comment in JavaScript source | Offline example reproduced |
| [GHSL-2025-094]({{< ref "GHSL-2025-094.md" >}}) | FastStream: untrusted checkout before package installation | Offline example reproduced |
| [GHSL-2025-099]({{< ref "GHSL-2025-099.md" >}}) | Cross-platform Actions: workflow_run branch injection | Offline example reproduced |
| [GHSL-2025-101]({{< ref "GHSL-2025-101.md" >}}) | Tapo Control: issue body in a shell condition | Offline example reproduced |
| [GHSL-2025-102]({{< ref "GHSL-2025-102.md" >}}) | ACL Anthology: pull request title injection | Offline example reproduced |
| [GHSL-2025-103]({{< ref "GHSL-2025-103.md" >}}) | ACL Anthology: heredoc injection | Offline example reproduced |
| [GHSL-2025-104]({{< ref "GHSL-2025-104.md" >}}) | Weaviate: issue title in notification script | Offline example reproduced |
| [GHSL-2025-105]({{< ref "GHSL-2025-105.md" >}}) | Vets API: branch-name interpolation | Offline example reproduced |
| [GHSL-2025-106]({{< ref "GHSL-2025-106.md" >}}) | ESPHome docs: comment-body assignment | Offline example reproduced |
| [GHSL-2025-111]({{< ref "GHSL-2025-111.md" >}}) | Nx: vulnerable workflows on other target branches | Offline example reproduced |

## Reproducing the examples

The recorded engine is the official **sisakulint v0.4.5** binary, commit `7bcc7c6732dbd58a6e7668bae15f4cbd02eaa0d3`. Each complete example is saved as `.github/workflows/example.yml` in a new, otherwise empty directory and scanned with:

```sh
sisakulint --root example-root --format json
```

The run uses default rules, no supplied facts or acceptances, and no `--online`. It never executes the workflow. External actions and reusable workflow definitions are therefore not fetched. Repository settings remain unknown unless the scanner can read them from the input; do not treat conditional results as confirmed facts about the original project.

From the documentation repository, reproduce all **51 complete examples** in the GHSA and GHSL sections with:

```sh
python3 scripts/check-case-examples.py --binary /path/to/sisakulint
```

The script checks the binary version and commit, the SHA-256 of every displayed example, and the actual result against `data/case-example-results.json`. Seven fragments are explicitly not run. The manifest also records the separate GOAT repository scan.

### Reading a result

- **confirmed**: the rule found its supported pattern under the available inputs and facts. It is not proof of successful exploitation of the historical project.
- **conditional**: the result depends on an unanswered fact, shown on the case page.
- **inconclusive**: the scanner identified a location it could not decide. This is not a confirmed detection or a clean result.
- **quality findings**: maintenance or correctness observations, with no security severity and no exit-code bit.

The default offline run skips fact-dependent rules such as `known-vulnerable-actions`. A generic `permissions`, `commit-sha` or trigger finding does not demonstrate the advisory's root cause. Counting those as detected advisories would produce a misleading percentage. See the [CLI reference]({{< ref "docs/cli.md" >}}) and [released migration guide](https://github.com/gh-intel/sisakulint/blob/v0.4.5/MIGRATION.md) for exit codes and rule-selection behavior.

### Fixes

Use `sisakulint --fix=review --dry-run` to preview the fixes the scanner actually offers. v0.4.5 classifies no fix kind as safe, so `--fix --dry-run` previews nothing. There is no guarantee that a case has an automatic fix. Re-run analysis after reviewing the change and verify the complete workflow and its repository settings.
