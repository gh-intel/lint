---
title: "Migration: outputclobbering"
weight: 1000
bookHidden: true
---

# Migration: outputclobbering

This URL is preserved for links to the previous documentation. The current documentation is versioned against **sisakulint v0.4.2**.

## Current rule

- [`output-clobbering`]({{< ref "docs/rules/output-clobbering.md" >}}) — A value an attacker writes with line breaks is written to $GITHUB_OUTPUT, where each line break starts another output of the step.

Use the current ID:

```bash
sisakulint --root . --rule output-clobbering --format json
```

See the [published migration mapping](https://github.com/gh-intel/sisakulint/blob/v0.4.2/MIGRATION.md#6-rule-names-and-the-rules-that-run) for the change of names. The linked current pages document the detection contract, known limitations, released fixtures, and automatic-fix availability.

[Browse all 48 current rules]({{< ref "docs/rules/_index.md" >}}).
