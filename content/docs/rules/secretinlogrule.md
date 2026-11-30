---
title: "Migration: secretinlogrule"
weight: 1000
bookHidden: true
---

# Migration: secretinlogrule

This URL is preserved for links to the previous implementation. See the [current rule catalog]({{< ref "docs/rules/_index.md" >}}) for the rewritten engine introduced in v0.4.0.

## Current rule

- [`secret-in-log`]({{< ref "docs/rules/secret-in-log.md" >}}) — A value the shell made from a secret is printed to the log of the run; the runner registers the secret, each line of the secret and encoded forms of the secret such as the base64 of the secret, and masks only those strings.

Use the current ID:

```bash
sisakulint --root . --rule secret-in-log --format json
```

See the [published migration mapping](https://github.com/gh-intel/sisakulint/blob/v0.4.2/MIGRATION.md#6-rule-names-and-the-rules-that-run) for the change of names. The linked current pages document the detection contract, known limitations, released fixtures, and automatic-fix availability.

[Browse the current rules]({{< ref "docs/rules/_index.md" >}}).
