---
title: "Migration: requestforgery"
weight: 1000
bookHidden: true
---

# Migration: requestforgery

This URL is preserved for links to the previous documentation. The current documentation is versioned against **sisakulint v0.4.2**.

## Current rule

- [`request-forgery`]({{< ref "docs/rules/request-forgery.md" >}}) — An attacker's value decides the host to which a command or an action sends a request. When the request carries a secret or the job's token, the attacker's server receives the secret or the token. When the job runs on a self-hosted runner, the request reaches services of the runner's network, with or without a credential.

Use the current ID:

```bash
sisakulint --root . --rule request-forgery --format json
```

See the [published migration mapping](https://github.com/gh-intel/sisakulint/blob/v0.4.2/MIGRATION.md#6-rule-names-and-the-rules-that-run) for the change of names. The linked current pages document the detection contract, known limitations, released fixtures, and automatic-fix availability.

[Browse all 48 current rules]({{< ref "docs/rules/_index.md" >}}).
