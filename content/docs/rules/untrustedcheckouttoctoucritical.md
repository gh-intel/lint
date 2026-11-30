---
title: "Migration: untrustedcheckouttoctoucritical"
weight: 1000
bookHidden: true
---

# Migration: untrustedcheckouttoctoucritical

This URL is preserved for links to the previous implementation. See the [current rule catalog]({{< ref "docs/rules/_index.md" >}}) for the rewritten engine introduced in v0.4.0.

## Current rule

- [`untrusted-checkout-toctou`]({{< ref "docs/rules/untrusted-checkout-toctou.md" >}}) — A privileged job that a person approves checks out the code of a pull request by what its author can move, so a push after the approval runs code no one approved.

The current rule ID is `untrusted-checkout-toctou`, and its declared finding severity is `medium`. The older critical/high split is not used in the rewritten model.

Use the current ID:

```bash
sisakulint --root . --rule untrusted-checkout-toctou --format json
```

See the [published migration mapping](https://github.com/gh-intel/sisakulint/blob/v0.4.2/MIGRATION.md#6-rule-names-and-the-rules-that-run) for the change of names. The linked current pages document the detection contract, known limitations, released fixtures, and automatic-fix availability.

[Browse the current rules]({{< ref "docs/rules/_index.md" >}}).
