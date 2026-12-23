---
title: "Migration: environmentvariablerule"
weight: 1000
bookHidden: true
---

# Migration: environmentvariablerule

This URL is preserved for links to the previous implementation. See the [current rule catalog]({{< ref "docs/rules/_index.md" >}}) for the rewritten engine introduced in v0.4.0.

## Current rule

- [`env-var`]({{< ref "docs/rules/env-var.md" >}}) — Quality rule. A key of env has = in it, or names a variable that the runner writes in each step after the env of the step is set, with a value other than the value that the runner writes, so no step gets the variable with the name and the value as written.

Quality findings have no security severity or CVSS and set no exit-code bit unless `--fail-on-quality` names the rule. The current pages describe when the rules run and their detection limits.

Use the current ID:

```bash
sisakulint --root . --rule env-var --format json
```

See the [published migration mapping](https://github.com/gh-intel/sisakulint/blob/v0.5.0/MIGRATION.md#6-rule-names-and-the-rules-that-run) for the change of names. The linked current pages document the detection contract, known limitations, released fixtures, and automatic-fix availability.

[Browse the current rules]({{< ref "docs/rules/_index.md" >}}).
