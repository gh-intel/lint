---
title: "Migration: dependabotecosystemrule"
weight: 1000
bookHidden: true
---

# Migration: dependabotecosystemrule

This URL is preserved for links to the previous implementation. See the [current rule catalog]({{< ref "docs/rules/_index.md" >}}) for the rewritten engine introduced in v0.4.0.

## Removed rule

`dependabot-ecosystem` does not exist in the documented registry. There is no equivalent general package-ecosystem rule in the current registry.

[`dependabot-github-actions`]({{< ref "docs/rules/dependabot-github-actions.md" >}}) is a separate quality rule about updating `uses` references in workflows and action metadata. It is not a replacement for checking every package manager’s update configuration.

See the [published migration mapping](https://github.com/gh-intel/sisakulint/blob/v0.4.2/MIGRATION.md#6-rule-names-and-the-rules-that-run).

[Browse the current rules]({{< ref "docs/rules/_index.md" >}}).
