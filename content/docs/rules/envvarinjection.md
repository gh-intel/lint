---
title: "Migration: envvarinjection"
weight: 1000
bookHidden: true
---

# Migration: envvarinjection

This URL is preserved for links to the previous implementation. See the [current rule catalog]({{< ref "docs/rules/_index.md" >}}) for the rewritten engine introduced in v0.4.0.

## Current rule

- [`envvar-injection`]({{< ref "docs/rules/envvar-injection.md" >}}) — A value an attacker writes with line breaks is written to $GITHUB_ENV, where each line break starts another variable of the steps after it.

Use the current ID:

```bash
sisakulint --root . --rule envvar-injection --format json
```

See the [published migration mapping](https://github.com/gh-intel/sisakulint/blob/v0.4.2/MIGRATION.md#6-rule-names-and-the-rules-that-run) for the change of names. The linked current pages document the detection contract, known limitations, released fixtures, and automatic-fix availability.

[Browse the current rules]({{< ref "docs/rules/_index.md" >}}).
