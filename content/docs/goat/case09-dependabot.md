---
title: "Case 09: Dependency Update Configuration"
weight: 9
---

# Case 09: Dependency Update Configuration

## Checked inputs

The results below use [GOAT commit `4da23c8602b4`](https://github.com/step-security/github-actions-goat/tree/4da23c8602b4589bacdf7de77240113e02cdb884) and sisakulint **v0.5.0**, with default offline settings and no supplied facts.

Scope: all 24 workflow inputs in that fixed repository snapshot.

## Understanding the scenario

Immutability and maintenance solve different problems. A commit pin makes the chosen dependency reproducible, while an update tool creates a process for learning about and reviewing a newer revision. Without that process, a pinned action can remain on an old vulnerable commit indefinitely.

For a repository using Dependabot at its root, the basic configuration shape is:

```yaml
version: 2
updates:
  - package-ecosystem: github-actions
    directory: /
    schedule:
      interval: weekly
```

Place the configuration in the repository's supported Dependabot configuration file and adapt its schedule and directories. A repository using Renovate should keep its own configuration instead of adding a second update tool merely to silence a finding.

## Current behavior and interpretation

The run reports **24 confirmed quality findings** for `dependabot-github-actions`. In the checked snapshot, neither a matching Dependabot version-update entry nor a Renovate configuration updates the relevant workflow references.

The rule retains its historic name but checks both update tools. Absence of a particular Dependabot filename alone is not sufficient to describe a repository as unmaintained. A SHA-pinned action also needs an update process; pinning does not keep it current.

These quality findings have no security severity and set no exit-code bit in this run. v0.5.0 provides **no automatic fix** for this rule. Configure the intended update tool, directories and schedule manually, then rescan the complete repository so its configuration files are available.

Current rules: [dependabot-github-actions]({{< ref "docs/rules/dependabot-github-actions.md" >}}).

| Kind | Certainty | Severity/category | Count |
|---|---|---|---|
| `dependabot-github-actions.no-update-tool` | confirmed | quality | 24 |

## Sources and reproduction

- [Pinned GOAT repository](https://github.com/step-security/github-actions-goat/tree/4da23c8602b4589bacdf7de77240113e02cdb884)
- [v0.5.0 README](https://github.com/gh-intel/sisakulint/blob/v0.5.0/README.md)
- [Released dependabot-github-actions implementation](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/dependabotgithubactions.go)
- [Full scan method and limitations]({{< ref "docs/goat/_index.md" >}}#reproduce-the-scan)
