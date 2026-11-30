---
title: "Migration: unmaskedsecretexposure"
weight: 1000
bookHidden: true
---

# Migration: unmaskedsecretexposure

This URL is preserved for links to the previous implementation. See the [current rule catalog]({{< ref "docs/rules/_index.md" >}}) for the rewritten engine introduced in v0.4.0.

## Current rule

- [`unmasked-secret-exposure`]({{< ref "docs/rules/unmasked-secret-exposure.md" >}}) — A value taken out of a secret by fromJSON is written where the runner prints it, and the runner masks only whole secrets.

Use the current ID:

```bash
sisakulint --root . --rule unmasked-secret-exposure --format json
```

See the [published migration mapping](https://github.com/gh-intel/sisakulint/blob/v0.4.2/MIGRATION.md#6-rule-names-and-the-rules-that-run) for the change of names. The linked current pages document the detection contract, known limitations, released fixtures, and automatic-fix availability.

[Browse the current rules]({{< ref "docs/rules/_index.md" >}}).
