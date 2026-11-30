---
title: "Migration: knownvulnerableactions"
weight: 1000
bookHidden: true
---

# Migration: knownvulnerableactions

This URL is preserved for links to the previous implementation. See the [current rule catalog]({{< ref "docs/rules/_index.md" >}}) for the rewritten engine introduced in v0.4.0.

## Current rule

- [`known-vulnerable-actions`]({{< ref "docs/rules/known-vulnerable-actions.md" >}}) — A uses of another repository runs a version that an advisory of the GitHub Advisory Database says is vulnerable.

Use the current ID:

```bash
sisakulint --root . --rule known-vulnerable-actions --format json
```

See the [published migration mapping](https://github.com/gh-intel/sisakulint/blob/v0.4.2/MIGRATION.md#6-rule-names-and-the-rules-that-run) for the change of names. The linked current pages document the detection contract, known limitations, released fixtures, and automatic-fix availability.

[Browse the current rules]({{< ref "docs/rules/_index.md" >}}).
