---
title: "Migration: actionlist"
weight: 1000
bookHidden: true
---

# Migration: actionlist

This URL is preserved for links to the previous implementation. See the [current rule catalog]({{< ref "docs/rules/_index.md" >}}) for the rewritten engine introduced in v0.4.0.

## Current rule

- [`action-list`]({{< ref "docs/rules/action-list.md" >}}) — A uses names an action, a reusable workflow or a Docker image, or a job names the image of its container or of a service, that the repository's list of allowed uses (the fact repo.action-list) does not allow, so that code of someone the repository did not list as trusted can run in the job, or in a service container beside the job.

Use the current ID:

```bash
sisakulint --root . --rule action-list --format json
```

See the [published migration mapping](https://github.com/gh-intel/sisakulint/blob/v0.4.2/MIGRATION.md#6-rule-names-and-the-rules-that-run) for the change of names. The linked current pages document the detection contract, known limitations, released fixtures, and automatic-fix availability.

[Browse the current rules]({{< ref "docs/rules/_index.md" >}}).
