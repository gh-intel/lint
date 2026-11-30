---
title: "Migration: selfhostedrunners"
weight: 1000
bookHidden: true
---

# Migration: selfhostedrunners

This URL is preserved for links to the previous implementation. See the [current rule catalog]({{< ref "docs/rules/_index.md" >}}) for the rewritten engine introduced in v0.4.0.

## Current rule

- [`self-hosted-runner`]({{< ref "docs/rules/self-hosted-runner.md" >}}) — A repository has a self-hosted runner, which the code of a pull request from a fork reaches, of anyone in a public repository, of whoever may read it in a private or internal one that runs the workflows of such pull requests, and whose state persists for the jobs after it.

Use the current ID:

```bash
sisakulint --root . --rule self-hosted-runner --format json
```

See the [published migration mapping](https://github.com/gh-intel/sisakulint/blob/v0.4.2/MIGRATION.md#6-rule-names-and-the-rules-that-run) for the change of names. The linked current pages document the detection contract, known limitations, released fixtures, and automatic-fix availability.

[Browse the current rules]({{< ref "docs/rules/_index.md" >}}).
