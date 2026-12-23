---
title: "Migration: cachebloatrule"
weight: 1000
bookHidden: true
---

# Migration: cachebloatrule

This URL is preserved for links to the previous implementation. See the [current rule catalog]({{< ref "docs/rules/_index.md" >}}) for the rewritten engine introduced in v0.4.0.

## Current rule

- [`cache-bloat`]({{< ref "docs/rules/cache-bloat.md" >}}) — Quality rule. A step saves under a new key the content of a cache that restore-keys restored from another key, so the content of the older caches stays in each new cache.

Quality findings have no security severity or CVSS and set no exit-code bit unless `--fail-on-quality` names the rule. The current pages describe when the rules run and their detection limits.

Use the current ID:

```bash
sisakulint --root . --rule cache-bloat --format json
```

See the [published migration mapping](https://github.com/gh-intel/sisakulint/blob/v0.5.0/MIGRATION.md#6-rule-names-and-the-rules-that-run) for the change of names. The linked current pages document the detection contract, known limitations, released fixtures, and automatic-fix availability.

[Browse the current rules]({{< ref "docs/rules/_index.md" >}}).
