---
title: "Migration: unsoundcontains"
weight: 1000
bookHidden: true
---

# Migration: unsoundcontains

This URL is preserved for links to the previous implementation. See the [current rule catalog]({{< ref "docs/rules/_index.md" >}}) for the rewritten engine introduced in v0.4.0.

## Current rule

- [`unsound-contains`]({{< ref "docs/rules/unsound-contains.md" >}}) — An if compares a reference with a string by contains, startsWith or endsWith, which is true for a part of a value: with the string first, a value the attacker chooses, such as the attacker's login, passes when the value is only a part of a name in the string; with the reference first, a value of the attacker's that has the string as a part passes.

Use the current ID:

```bash
sisakulint --root . --rule unsound-contains --format json
```

See the [published migration mapping](https://github.com/gh-intel/sisakulint/blob/v0.4.2/MIGRATION.md#6-rule-names-and-the-rules-that-run) for the change of names. The linked current pages document the detection contract, known limitations, released fixtures, and automatic-fix availability.

[Browse the current rules]({{< ref "docs/rules/_index.md" >}}).
