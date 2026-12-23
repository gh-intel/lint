---
title: "Migration: timeoutminutesrule"
weight: 1000
bookHidden: true
---

# Migration: timeoutminutesrule

This URL is preserved for links to the previous implementation. See the [current rule catalog]({{< ref "docs/rules/_index.md" >}}) for the rewritten engine introduced in v0.4.0.

## Current rule

- [`missing-timeout-minutes`]({{< ref "docs/rules/missing-timeout-minutes.md" >}}) — Quality rule. A job on a runner writes no timeout-minutes, so a job that stops making progress runs for 360 minutes before GitHub cancels the job.

Quality findings have no security severity or CVSS and set no exit-code bit unless `--fail-on-quality` names the rule. The current pages describe when the rules run and their detection limits.

Use the current ID:

```bash
sisakulint --root . --rule missing-timeout-minutes --format json
```

See the [published migration mapping](https://github.com/gh-intel/sisakulint/blob/v0.5.0/MIGRATION.md#6-rule-names-and-the-rules-that-run) for the change of names. The linked current pages document the detection contract, known limitations, released fixtures, and automatic-fix availability.

[Browse the current rules]({{< ref "docs/rules/_index.md" >}}).
