---
title: "Migration: botconditions"
weight: 1000
bookHidden: true
---

# Migration: botconditions

This URL is preserved for links to the previous implementation. See the [current rule catalog]({{< ref "docs/rules/_index.md" >}}) for the rewritten engine introduced in v0.4.0.

## Current rule

- [`bot-conditions`]({{< ref "docs/rules/bot-conditions.md" >}}) — An if lets only Dependabot in by comparing the actor of the run with dependabot[bot], but the actor is whoever made the latest change: an attacker has Dependabot push to their own pull request, and the run of that push passes the if.

Use the current ID:

```bash
sisakulint --root . --rule bot-conditions --format json
```

See the [published migration mapping](https://github.com/gh-intel/sisakulint/blob/v0.4.2/MIGRATION.md#6-rule-names-and-the-rules-that-run) for the change of names. The linked current pages document the detection contract, known limitations, released fixtures, and automatic-fix availability.

[Browse the current rules]({{< ref "docs/rules/_index.md" >}}).
