---
title: "Migration: unmaskedsecretexposure"
weight: 1000
bookHidden: true
---

# Migration: unmaskedsecretexposure

This URL is preserved for links to the previous documentation. The current documentation is versioned against **sisakulint v0.4.2**.

## Current rule

- [`unmasked-secret-exposure`]({{< ref "docs/rules/unmasked-secret-exposure.md" >}}) — A value taken out of a secret by fromJSON is written where the runner prints it, and the runner masks only whole secrets.

Use the current ID:

```bash
sisakulint --root . --rule unmasked-secret-exposure --format json
```

See the [published migration mapping](https://github.com/gh-intel/sisakulint/blob/v0.4.2/MIGRATION.md#6-rule-names-and-the-rules-that-run) for the change of names. The linked current pages document the detection contract, known limitations, released fixtures, and automatic-fix availability.

[Browse all 48 current rules]({{< ref "docs/rules/_index.md" >}}).
