---
title: "Migration: argumentinjection"
weight: 1000
bookHidden: true
---

# Migration: argumentinjection

This URL is preserved for links to the previous documentation. The current documentation is versioned against **sisakulint v0.4.2**.

## Current rule

- [`argument-injection`]({{< ref "docs/rules/argument-injection.md" >}}) — An attacker's value is passed to a command so that a word the command gets starts with the attacker's value; the command reads a word that starts with - as an option, and some options make the command run a program or code that is written after the name of the option.

Use the current ID:

```bash
sisakulint --root . --rule argument-injection --format json
```

See the [published migration mapping](https://github.com/gh-intel/sisakulint/blob/v0.4.2/MIGRATION.md#6-rule-names-and-the-rules-that-run) for the change of names. The linked current pages document the detection contract, known limitations, released fixtures, and automatic-fix availability.

[Browse all 48 current rules]({{< ref "docs/rules/_index.md" >}}).
