---
title: "Migration: unpinnedimages"
weight: 1000
bookHidden: true
---

# Migration: unpinnedimages

This URL is preserved for links to the previous implementation. See the [current rule catalog]({{< ref "docs/rules/_index.md" >}}) for the rewritten engine introduced in v0.4.0.

## Current rule

- [`unpinned-images`]({{< ref "docs/rules/unpinned-images.md" >}}) — An image to run (a job's container or service, a step's docker://, an action's runs.image) is named by a tag or by nothing, which whoever can push to the image's repository moves to another image.

Use the current ID:

```bash
sisakulint --root . --rule unpinned-images --format json
```

See the [published migration mapping](https://github.com/gh-intel/sisakulint/blob/v0.4.2/MIGRATION.md#6-rule-names-and-the-rules-that-run) for the change of names. The linked current pages document the detection contract, known limitations, released fixtures, and automatic-fix availability.

[Browse the current rules]({{< ref "docs/rules/_index.md" >}}).
