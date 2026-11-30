---
title: "Migration: improperaccesscontrol"
weight: 1000
bookHidden: true
---

# Migration: improperaccesscontrol

This URL is preserved for links to the previous implementation. See the [current rule catalog]({{< ref "docs/rules/_index.md" >}}) for the rewritten engine introduced in v0.4.0.

## Current rules

- [`untrusted-checkout`]({{< ref "docs/rules/untrusted-checkout.md" >}}) — A privileged job that no one approves checks out the code of a pull request, which a step after it may run with the job's secrets and token.
- [`untrusted-checkout-toctou`]({{< ref "docs/rules/untrusted-checkout-toctou.md" >}}) — A privileged job that a person approves checks out the code of a pull request by what its author can move, so a push after the approval runs code no one approved.

The old `improper-access-control` ID maps to the checkout rules below. Whether approval occurs and whether the checked-out ref can move are separate conditions.

Use the current IDs:

```bash
sisakulint --root . --rule untrusted-checkout,untrusted-checkout-toctou --format json
```

See the [published migration mapping](https://github.com/gh-intel/sisakulint/blob/v0.4.2/MIGRATION.md#6-rule-names-and-the-rules-that-run) for the change of names. The linked current pages document the detection contract, known limitations, released fixtures, and automatic-fix availability.

[Browse the current rules]({{< ref "docs/rules/_index.md" >}}).
