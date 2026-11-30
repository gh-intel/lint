---
title: "Case 05: Token Permissions"
weight: 5
---

# Case 05: Token Permissions

## Checked inputs

The results below use [GOAT commit `4da23c8602b4`](https://github.com/step-security/github-actions-goat/tree/4da23c8602b4589bacdf7de77240113e02cdb884) and sisakulint **v0.4.2**, with default offline settings and no supplied facts.

Scope: all 24 workflow inputs in that fixed repository snapshot.

## Understanding the scenario

An omitted `permissions` block delegates the token's effective default to repository or organization settings. The YAML alone therefore cannot answer whether that token is writable. That unanswered premise is why the offline result is conditional.

A job may need only `contents: read`, while another job deliberately creates a release or posts a comment. Write the scopes needed by each operation and keep credential-bearing jobs narrow. A token permission reduction does not remove a separate cloud credential or a personal access token supplied through `secrets`; review those independently.

For a job that only reads repository content, an illustrative starting point is:

```yaml
permissions:
  contents: read
```

This fragment is a policy choice for that job, not an automatic patch or a universal permission set for the GOAT workflows.

## Current behavior and interpretation

The run reports **21 conditional `permissions` findings**. When no applicable permissions are written, the result depends on `repo.default-token-write`; absence of a YAML block does not prove the actual repository default is writable.

`GITHUB_TOKEN` scopes and exposure of separately supplied secrets are different controls. Reducing token permissions does not remove a secret passed to a process, and an explicit permissions block is not automatically least privilege.

The v0.4.2 `permissions` rule provides **no automatic fix**. Determine the scopes each job needs and write them explicitly. The earlier promise that `-fix on` would safely add `permissions: {}` was incorrect for this release.

Current rules: [permissions]({{< ref "docs/rules/permissions.md" >}}).

| Kind | Certainty | Severity/category | Count |
|---|---|---|---|
| `permissions.unwritten` | conditional | high | 21 |

## Sources and reproduction

- [Pinned GOAT repository](https://github.com/step-security/github-actions-goat/tree/4da23c8602b4589bacdf7de77240113e02cdb884)
- [v0.4.2 README](https://github.com/gh-intel/sisakulint/blob/v0.4.2/README.md)
- [Released permissions implementation](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/rules/permissions.go)
- [Full scan method and limitations]({{< ref "docs/goat/_index.md" >}}#reproduce-the-scan)
