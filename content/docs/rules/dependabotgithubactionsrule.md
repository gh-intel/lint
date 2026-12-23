---
title: "Migration: dependabotgithubactionsrule"
weight: 1000
bookHidden: true
---

# Migration: dependabotgithubactionsrule

This URL is preserved for links to the previous implementation. See the [current rule catalog]({{< ref "docs/rules/_index.md" >}}) for the rewritten engine introduced in v0.4.0.

## Current rule

- [`dependabot-github-actions`]({{< ref "docs/rules/dependabot-github-actions.md" >}}) — Quality rule. No update tool keeps the uses of a workflow or an action metadata file current: no entry of Dependabot version updates reads the file, and Renovate does not update the uses (the rule keeps the name of the rule of sisakulint, and reads the configuration of Renovate too).

Quality findings have no security severity or CVSS and set no exit-code bit unless `--fail-on-quality` names the rule. The current pages describe when the rules run and their detection limits.

Use the current ID:

```bash
sisakulint --root . --rule dependabot-github-actions --format json
```

See the [published migration mapping](https://github.com/gh-intel/sisakulint/blob/v0.5.0/MIGRATION.md#6-rule-names-and-the-rules-that-run) for the change of names. The linked current pages document the detection contract, known limitations, released fixtures, and automatic-fix availability.

[Browse the current rules]({{< ref "docs/rules/_index.md" >}}).
