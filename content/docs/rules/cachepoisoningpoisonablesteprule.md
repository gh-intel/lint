---
title: "Migration: cachepoisoningpoisonablesteprule"
weight: 1000
bookHidden: true
---

# Migration: cachepoisoningpoisonablesteprule

This URL is preserved for links to the previous documentation. The current documentation is versioned against **sisakulint v0.4.2**.

## Current rule

- [`untrusted-checkout`]({{< ref "docs/rules/untrusted-checkout.md" >}}) — A privileged job that no one approves checks out the code of a pull request, which a step after it may run with the job's secrets and token.

The old `cache-poisoning-poisonable-step` ID maps to `untrusted-checkout`. Cache persistence is handled separately by `cache-poisoning`.

Use the current ID:

```bash
sisakulint --root . --rule untrusted-checkout --format json
```

See the [published migration mapping](https://github.com/gh-intel/sisakulint/blob/v0.4.2/MIGRATION.md#6-rule-names-and-the-rules-that-run) for the change of names. The linked current pages document the detection contract, known limitations, released fixtures, and automatic-fix availability.

[Browse all 48 current rules]({{< ref "docs/rules/_index.md" >}}).
