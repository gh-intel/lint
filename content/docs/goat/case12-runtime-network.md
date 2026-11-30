---
title: "Case 12: Runtime Network Activity"
weight: 12
---

# Case 12: Runtime Network Activity

## Checked inputs

The results below use [GOAT commit `4da23c8602b4`](https://github.com/step-security/github-actions-goat/tree/4da23c8602b4589bacdf7de77240113e02cdb884) and sisakulint **v0.4.2**, with default offline settings and no supplied facts.

- [anomalous-outbound-calls.yaml](https://github.com/step-security/github-actions-goat/blob/4da23c8602b4589bacdf7de77240113e02cdb884/.github/workflows/anomalous-outbound-calls.yaml)
- [unexpected-outbound-calls.yml](https://github.com/step-security/github-actions-goat/blob/4da23c8602b4589bacdf7de77240113e02cdb884/.github/workflows/unexpected-outbound-calls.yml)
- [hosted-network-without-hr.yml](https://github.com/step-security/github-actions-goat/blob/4da23c8602b4589bacdf7de77240113e02cdb884/.github/workflows/hosted-network-without-hr.yml)
- [hosted-network-monitoring-hr.yml](https://github.com/step-security/github-actions-goat/blob/4da23c8602b4589bacdf7de77240113e02cdb884/.github/workflows/hosted-network-monitoring-hr.yml)
- [hosted-network-filtering-hr.yml](https://github.com/step-security/github-actions-goat/blob/4da23c8602b4589bacdf7de77240113e02cdb884/.github/workflows/hosted-network-filtering-hr.yml)
- [hosted-https-monitoring-hr.yml](https://github.com/step-security/github-actions-goat/blob/4da23c8602b4589bacdf7de77240113e02cdb884/.github/workflows/hosted-https-monitoring-hr.yml)
- [self-hosted-network-monitoring-hr.yml](https://github.com/step-security/github-actions-goat/blob/4da23c8602b4589bacdf7de77240113e02cdb884/.github/workflows/self-hosted-network-monitoring-hr.yml)
- [self-hosted-network-filtering-hr.yml](https://github.com/step-security/github-actions-goat/blob/4da23c8602b4589bacdf7de77240113e02cdb884/.github/workflows/self-hosted-network-filtering-hr.yml)
- [arc-codecov-simulation.yml](https://github.com/step-security/github-actions-goat/blob/4da23c8602b4589bacdf7de77240113e02cdb884/.github/workflows/arc-codecov-simulation.yml)
- [arc-secure-by-default.yml](https://github.com/step-security/github-actions-goat/blob/4da23c8602b4589bacdf7de77240113e02cdb884/.github/workflows/arc-secure-by-default.yml)
- [arc-zero-effort-observability.yml](https://github.com/step-security/github-actions-goat/blob/4da23c8602b4589bacdf7de77240113e02cdb884/.github/workflows/arc-zero-effort-observability.yml)
- [block-dns-exfiltration.yaml](https://github.com/step-security/github-actions-goat/blob/4da23c8602b4589bacdf7de77240113e02cdb884/.github/workflows/block-dns-exfiltration.yaml)
- [publish.yml](https://github.com/step-security/github-actions-goat/blob/4da23c8602b4589bacdf7de77240113e02cdb884/.github/workflows/publish.yml)

## Understanding the scenario

Workflow source and observed traffic answer different questions. A visible request to an external destination can sometimes be analyzed statically. A request constructed inside a downloaded package or an opaque action may require dependency inspection or runtime evidence to know its destination and payload.

For these GOAT demonstrations, compare the actual process, destination and policy decision in a runtime trace with the intended network policy. Merely adding a network-monitoring action to YAML does not prove that a request was blocked. Conversely, the absence of a static finding does not establish that an unexpected request occurred. Keep the evidence from the two layers distinct so they can corroborate one another.

## Current behavior and interpretation

No `secret-exfiltration` or `request-forgery` finding is reported for these target files in the recorded scan. This does not establish what traffic a job sends when it runs. The baseline does not execute package-install scripts, resolve every dependency, observe DNS or HTTP traffic, or test a runtime network policy.

It is too broad to say that network exfiltration can never be detected statically. v0.4.2 has rules for supported request patterns visible in workflows, including secret-bearing requests and attacker-controlled destinations. Those rules have specific forms and fact requirements.

Review dependency code and the effective runner network policy, and use runtime evidence when judging actual egress. A YAML option named `egress-policy: block` expresses configuration intent; this static scan does not certify its enforcement.

Current rules: [secret-exfiltration]({{< ref "docs/rules/secret-exfiltration.md" >}}), [request-forgery]({{< ref "docs/rules/request-forgery.md" >}}).

No findings from the listed rule(s) were reported for these targets in the recorded run.

## Sources and reproduction

- [Pinned GOAT repository](https://github.com/step-security/github-actions-goat/tree/4da23c8602b4589bacdf7de77240113e02cdb884)
- [v0.4.2 README](https://github.com/gh-intel/sisakulint/blob/v0.4.2/README.md)
- [Released secret-exfiltration implementation](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/rules/secretexfiltration.go)
- [Released request-forgery implementation](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/rules/requestforgery.go)
- [Full scan method and limitations]({{< ref "docs/goat/_index.md" >}}#reproduce-the-scan)
