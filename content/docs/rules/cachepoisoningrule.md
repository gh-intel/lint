---
title: "Migration: cachepoisoningrule"
weight: 1000
bookHidden: true
---

# Migration: cachepoisoningrule

This URL is preserved for links to the previous implementation. See the [current rule catalog]({{< ref "docs/rules/_index.md" >}}) for the rewritten engine introduced in v0.4.0.

## Current rule

- [`cache-poisoning`]({{< ref "docs/rules/cache-poisoning.md" >}}) — A job that an attacker's event runs, which no one approves, has a cache-mode that saves to the cache of the default branch's scope: what the attacker saves there, through a flaw that runs their code or by the job's own steps, later runs of the repository restore and run.

Use the current ID:

```bash
sisakulint --root . --rule cache-poisoning --format json
```

See the [published migration mapping](https://github.com/gh-intel/sisakulint/blob/v0.4.2/MIGRATION.md#6-rule-names-and-the-rules-that-run) for the change of names. The linked current pages document the detection contract, known limitations, released fixtures, and automatic-fix availability.

[Browse the current rules]({{< ref "docs/rules/_index.md" >}}).
