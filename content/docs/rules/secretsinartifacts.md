---
title: "Migration: secretsinartifacts"
weight: 1000
bookHidden: true
---

# Migration: secretsinartifacts

This URL is preserved for links to the previous implementation. See the [current rule catalog]({{< ref "docs/rules/_index.md" >}}) for the rewritten engine introduced in v0.4.0.

## Current rule

- [`secrets-in-artifacts`]({{< ref "docs/rules/secrets-in-artifacts.md" >}}) — A step leaves a credential in a file of the workspace, and actions/upload-artifact after it puts the file in an artifact, which anyone who can read the repository downloads.

Use the current ID:

```bash
sisakulint --root . --rule secrets-in-artifacts --format json
```

See the [published migration mapping](https://github.com/gh-intel/sisakulint/blob/v0.4.2/MIGRATION.md#6-rule-names-and-the-rules-that-run) for the change of names. The linked current pages document the detection contract, known limitations, released fixtures, and automatic-fix availability.

[Browse the current rules]({{< ref "docs/rules/_index.md" >}}).
