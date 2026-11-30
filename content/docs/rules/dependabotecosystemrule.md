---
title: "Migration: dependabotecosystemrule"
weight: 1000
bookHidden: true
---

# Migration: dependabotecosystemrule

This URL is preserved for links to the previous documentation. The current documentation is versioned against **sisakulint v0.4.2**.

## Removed rule

`dependabot-ecosystem` does not exist in v0.4.2. There is no equivalent general package-ecosystem rule in the current registry.

[`dependabot-github-actions`]({{< ref "docs/rules/dependabot-github-actions.md" >}}) is a separate quality rule about updating `uses` references in workflows and action metadata. It is not a replacement for checking every package manager’s update configuration.

See the [published migration mapping](https://github.com/gh-intel/sisakulint/blob/v0.4.2/MIGRATION.md#6-rule-names-and-the-rules-that-run).

[Browse all 48 current rules]({{< ref "docs/rules/_index.md" >}}).
