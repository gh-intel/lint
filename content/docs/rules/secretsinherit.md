---
title: "Migration: secretsinherit"
weight: 1000
bookHidden: true
---

# Migration: secretsinherit

This URL is preserved for links to the previous implementation. See the [current rule catalog]({{< ref "docs/rules/_index.md" >}}) for the rewritten engine introduced in v0.4.0.

## Current rule

- [`secrets-inherit`]({{< ref "docs/rules/secrets-inherit.md" >}}) — A job lets the reusable workflow that it calls reference every secret that the job has, of the organization and the repository, not only the secrets that the workflow needs.

Use the current ID:

```bash
sisakulint --root . --rule secrets-inherit --format json
```

See the [published migration mapping](https://github.com/gh-intel/sisakulint/blob/v0.4.2/MIGRATION.md#6-rule-names-and-the-rules-that-run) for the change of names. The linked current pages document the detection contract, known limitations, released fixtures, and automatic-fix availability.

[Browse the current rules]({{< ref "docs/rules/_index.md" >}}).
