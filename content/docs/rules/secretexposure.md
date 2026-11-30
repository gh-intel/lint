---
title: "Migration: secretexposure"
weight: 1000
bookHidden: true
---

# Migration: secretexposure

This URL is preserved for links to the previous implementation. See the [current rule catalog]({{< ref "docs/rules/_index.md" >}}) for the rewritten engine introduced in v0.4.0.

## Current rule

- [`secret-exposure`]({{< ref "docs/rules/secret-exposure.md" >}}) — A ${{ }} reads the secrets without naming a secret, and GitHub then sends the job every secret of the repository, including the secrets that no expression of the job names, and also every secret of the environment of the job when the job references an environment (the key environment of the job).

Use the current ID:

```bash
sisakulint --root . --rule secret-exposure --format json
```

See the [published migration mapping](https://github.com/gh-intel/sisakulint/blob/v0.4.2/MIGRATION.md#6-rule-names-and-the-rules-that-run) for the change of names. The linked current pages document the detection contract, known limitations, released fixtures, and automatic-fix availability.

[Browse the current rules]({{< ref "docs/rules/_index.md" >}}).
