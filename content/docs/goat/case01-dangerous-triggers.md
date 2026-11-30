---
title: "Case 01: Dangerous Triggers"
weight: 1
---

# Case 01: Dangerous Triggers

## Checked inputs

The results below use [GOAT commit `4da23c8602b4`](https://github.com/step-security/github-actions-goat/tree/4da23c8602b4589bacdf7de77240113e02cdb884) and sisakulint **v0.4.2**, with default offline settings and no supplied facts.

- [PRTargetWorkflow.yml](https://github.com/step-security/github-actions-goat/blob/4da23c8602b4589bacdf7de77240113e02cdb884/.github/workflows/PRTargetWorkflow.yml)

## Understanding the scenario

A trigger chooses an execution context; the steps decide what crosses into it. In this snapshot the checkout has no PR-head ref, so the file demonstrates a privileged trigger and unanswered permission settings without demonstrating execution of contributor code. Adding an attacker-controlled script to the narrative would change the experiment.

When reviewing your own workflow, trace three things in order: the event a contributor can cause, the data or code the job consumes, and the authority available to that job. A `pull_request_target` workflow that only labels a request has a different attack surface from one that installs its dependencies. Use the rule result to identify the relevant premise, then inspect the actual consumer.

## Current behavior and interpretation

The workflow runs on `pull_request_target`, checks out with no explicit `ref`, and sleeps. The checkout therefore does not by itself establish that pull request code was selected; the previous page incorrectly described submission of a PR as sufficient for arbitrary code execution in this example.

v0.4.2 reports a **conditional** `dangerous-triggers.token-write` result. It depends on both `repo.default-token-write` and `repo.pull-request-target-allowed`. The run supplies neither fact. No `untrusted-checkout` finding is reported for this file.

Review what untrusted data or code the job actually consumes, which token permissions it has, and any required approvals. Explicitly grant only the permissions the job needs. Adding a label check or a checkout ref is not a universal security fix.

Current rules: [dangerous-triggers]({{< ref "docs/rules/dangerous-triggers.md" >}}), [permissions]({{< ref "docs/rules/permissions.md" >}}).

| Kind | Certainty | Severity/category | Count |
|---|---|---|---|
| `dangerous-triggers.token-write` | conditional | high | 1 |
| `permissions.unwritten` | conditional | high | 1 |

## Sources and reproduction

- [Pinned GOAT repository](https://github.com/step-security/github-actions-goat/tree/4da23c8602b4589bacdf7de77240113e02cdb884)
- [v0.4.2 README](https://github.com/gh-intel/sisakulint/blob/v0.4.2/README.md)
- [Released dangerous-triggers implementation](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/rules/dangeroustriggers.go)
- [Released permissions implementation](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/rules/permissions.go)
- [Full scan method and limitations]({{< ref "docs/goat/_index.md" >}}#reproduce-the-scan)
