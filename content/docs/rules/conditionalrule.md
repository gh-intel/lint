---
title: "Migration: conditionalrule"
weight: 1000
bookHidden: true
---

# Migration: conditionalrule

This URL is preserved for links to the previous documentation. The current documentation is versioned against **sisakulint v0.4.2**.

## Current rule

- [`cond`]({{< ref "docs/rules/cond.md" >}}) — Quality rule. An if has text outside its ${{ }} (white space counts as text in an action.yml, not in a workflow), or more than one ${{ }}, and GitHub reads such an if as a string, which is true whatever the expressions in the if give.

Quality findings have no security severity or CVSS and do not set an exit-code bit. The current pages describe when the rules run and their detection limits.

Use the current ID:

```bash
sisakulint --root . --rule cond --format json
```

See the [published migration mapping](https://github.com/gh-intel/sisakulint/blob/v0.4.2/MIGRATION.md#6-rule-names-and-the-rules-that-run) for the change of names. The linked current pages document the detection contract, known limitations, released fixtures, and automatic-fix availability.

[Browse all 48 current rules]({{< ref "docs/rules/_index.md" >}}).
