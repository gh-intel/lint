---
title: "Migration: archiveduses"
weight: 1000
bookHidden: true
---

# Migration: archiveduses

This URL is preserved for links to the previous documentation. The current documentation is versioned against **sisakulint v0.4.2**.

## Current rule

- [`archived-uses`]({{< ref "docs/rules/archived-uses.md" >}}) — Quality rule. A uses names an action or a reusable workflow of a repository that is archived.

Quality findings have no security severity or CVSS and do not set an exit-code bit. The current pages describe when the rules run and their detection limits.

Use the current ID:

```bash
sisakulint --root . --rule archived-uses --format json
```

See the [published migration mapping](https://github.com/gh-intel/sisakulint/blob/v0.4.2/MIGRATION.md#6-rule-names-and-the-rules-that-run) for the change of names. The linked current pages document the detection contract, known limitations, released fixtures, and automatic-fix availability.

[Browse all 48 current rules]({{< ref "docs/rules/_index.md" >}}).
