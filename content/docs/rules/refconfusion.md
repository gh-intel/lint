---
title: "Migration: refconfusion"
weight: 1000
bookHidden: true
---

# Migration: refconfusion

This URL is preserved for links to the previous documentation. The current documentation is versioned against **sisakulint v0.4.2**.

## Current rule

- [`commit-sha`]({{< ref "docs/rules/commit-sha.md" >}}) — A uses of another repository names its ref by anything but a full commit SHA (a tag, a branch, a shortened SHA); a tag or a branch can be moved to other code by whoever controls that repository.

The old `ref-confusion` ID maps to `commit-sha`. The fix resolves a ref to a commit using facts; it does not certify the contents of that commit.

Use the current ID:

```bash
sisakulint --root . --rule commit-sha --format json
```

See the [published migration mapping](https://github.com/gh-intel/sisakulint/blob/v0.4.2/MIGRATION.md#6-rule-names-and-the-rules-that-run) for the change of names. The linked current pages document the detection contract, known limitations, released fixtures, and automatic-fix availability.

[Browse all 48 current rules]({{< ref "docs/rules/_index.md" >}}).
