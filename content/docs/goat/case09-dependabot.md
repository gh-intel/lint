---
title: "Case 09: Dependency Update Configuration"
weight: 9
---

# Case 09: Dependency Update Configuration

## Checked inputs

The results below use [GOAT commit `4da23c8602b4`](https://github.com/step-security/github-actions-goat/tree/4da23c8602b4589bacdf7de77240113e02cdb884) and sisakulint **v0.4.2**, with default offline settings and no supplied facts.

Scope: all 24 workflow inputs in that fixed repository snapshot.

## Current behavior and interpretation

The run reports **24 confirmed quality findings** for `dependabot-github-actions`. In the checked snapshot, neither a matching Dependabot version-update entry nor a Renovate configuration updates the relevant workflow references.

The rule retains its historic name but checks both update tools. Absence of a particular Dependabot filename alone is not sufficient to describe a repository as unmaintained. A SHA-pinned action also needs an update process; pinning does not keep it current.

These quality findings have no security severity and set no exit-code bit. v0.4.2 provides **no automatic fix** for this rule. Configure the intended update tool, directories and schedule manually, then rescan the complete repository so its configuration files are available.

Current rules: [dependabot-github-actions]({{< ref "docs/rules/dependabot-github-actions.md" >}}).

| Kind | Certainty | Severity/category | Count |
|---|---|---|---|
| `dependabot-github-actions.no-update-tool` | confirmed | quality | 24 |

## Sources and reproduction

- [Pinned GOAT repository](https://github.com/step-security/github-actions-goat/tree/4da23c8602b4589bacdf7de77240113e02cdb884)
- [v0.4.2 README](https://github.com/gh-intel/sisakulint/blob/v0.4.2/README.md)
- [Released dependabot-github-actions implementation](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/rules/dependabotgithubactions.go)
- [Full scan method and limitations]({{< ref "docs/goat/_index.md" >}}#reproduce-the-scan)
