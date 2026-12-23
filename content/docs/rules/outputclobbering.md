---
title: "Migration: outputclobbering"
weight: 1000
bookHidden: true
---

# Migration: outputclobbering

This URL is preserved for links to the previous implementation. See the [current rule catalog]({{< ref "docs/rules/_index.md" >}}) for the rewritten engine introduced in v0.4.0.

## Current rule

- [`output-clobbering`]({{< ref "docs/rules/output-clobbering.md" >}}) — A value an attacker writes with line breaks is written to $GITHUB_OUTPUT, where each line break starts another output of the step; a value before the =, where the name is, is reported without a line break too.

Use the current ID:

```bash
sisakulint --root . --rule output-clobbering --format json
```

See the [published migration mapping](https://github.com/gh-intel/sisakulint/blob/v0.5.0/MIGRATION.md#6-rule-names-and-the-rules-that-run) for the change of names. The linked current pages document the detection contract, known limitations, released fixtures, and automatic-fix availability.

[Browse the current rules]({{< ref "docs/rules/_index.md" >}}).
