---
title: "Migration: credentialrules"
weight: 1000
bookHidden: true
---

# Migration: credentialrules

This URL is preserved for links to the previous implementation. See the [current rule catalog]({{< ref "docs/rules/_index.md" >}}) for the rewritten engine introduced in v0.4.0.

## Current rule

- [`credentials`]({{< ref "docs/rules/credentials.md" >}}) — The password of a registry is written in the workflow, where whoever reads the repository reads it, and its history keeps it, or is read from a configuration variable (vars.NAME), whose value GitHub keeps as plain text.

The current rule is implemented in Go in `actions/rules/credentials.go`. It declares public/private plaintext-password findings and a configuration-variable finding. It has no automatic fix; the older Rego-based description on this URL does not describe v0.4.2.

Use the current ID:

```bash
sisakulint --root . --rule credentials --format json
```

See the [published migration mapping](https://github.com/gh-intel/sisakulint/blob/v0.4.2/MIGRATION.md#6-rule-names-and-the-rules-that-run) for the change of names. The linked current pages document the detection contract, known limitations, released fixtures, and automatic-fix availability.

[Browse the current rules]({{< ref "docs/rules/_index.md" >}}).
