---
title: "Migration: dangeroustriggersrulecritical"
weight: 1000
bookHidden: true
---

# Migration: dangeroustriggersrulecritical

This URL is preserved for links to the previous implementation. See the [current rule catalog]({{< ref "docs/rules/_index.md" >}}) for the rewritten engine introduced in v0.4.0.

## Current rule

- [`dangerous-triggers`]({{< ref "docs/rules/dangerous-triggers.md" >}}) — A job that an attacker's event runs, which no one approves, holds a GITHUB_TOKEN that may write or the repository's secrets: a flaw that runs the attacker's code there gives them all of it.

The older severity-suffixed IDs are merged. Select the current rule ID and read severity and certainty from the individual finding; a trigger name alone does not determine a fixed severity.

Use the current ID:

```bash
sisakulint --root . --rule dangerous-triggers --format json
```

See the [published migration mapping](https://github.com/gh-intel/sisakulint/blob/v0.4.2/MIGRATION.md#6-rule-names-and-the-rules-that-run) for the change of names. The linked current pages document the detection contract, known limitations, released fixtures, and automatic-fix availability.

[Browse the current rules]({{< ref "docs/rules/_index.md" >}}).
