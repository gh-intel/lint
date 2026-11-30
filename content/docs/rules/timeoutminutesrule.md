---
title: "Migration: timeoutminutesrule"
weight: 1000
bookHidden: true
---

# Migration: timeoutminutesrule

This URL is preserved for links to the previous documentation. The current documentation is versioned against **sisakulint v0.4.2**.

## Current rule

- [`missing-timeout-minutes`]({{< ref "docs/rules/missing-timeout-minutes.md" >}}) — Quality rule. A job on a runner writes no timeout-minutes, so a job that stops making progress runs for 360 minutes before GitHub cancels the job.

Quality findings have no security severity or CVSS and do not set an exit-code bit. The current pages describe when the rules run and their detection limits.

Use the current ID:

```bash
sisakulint --root . --rule missing-timeout-minutes --format json
```

See the [published migration mapping](https://github.com/gh-intel/sisakulint/blob/v0.4.2/MIGRATION.md#6-rule-names-and-the-rules-that-run) for the change of names. The linked current pages document the detection contract, known limitations, released fixtures, and automatic-fix availability.

[Browse all 48 current rules]({{< ref "docs/rules/_index.md" >}}).
