---
title: "Migration: secretexfiltration"
weight: 1000
bookHidden: true
---

# Migration: secretexfiltration

This URL is preserved for links to the previous implementation. See the [current rule catalog]({{< ref "docs/rules/_index.md" >}}) for the rewritten engine introduced in v0.4.0.

## Current rule

- [`secret-exfiltration`]({{< ref "docs/rules/secret-exfiltration.md" >}}) — A request of the workflow is configured to carry a secret or the job's token to a named destination. The finding depends on whether that destination is trusted with that secret. Unless another condition rules it out, an unanswered request.destination-trusted fact leaves it conditional; a true answer suppresses it. A false answer can confirm the finding when its other conditions also hold.

Use the current ID:

```bash
sisakulint --root . --rule secret-exfiltration --format json
```

See the [published migration mapping](https://github.com/gh-intel/sisakulint/blob/v0.4.2/MIGRATION.md#6-rule-names-and-the-rules-that-run) for the change of names. The linked current pages document the detection contract, known limitations, released fixtures, and automatic-fix availability.

[Browse the current rules]({{< ref "docs/rules/_index.md" >}}).
