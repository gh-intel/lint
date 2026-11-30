---
title: "Migration: impostorcommit"
weight: 1000
bookHidden: true
---

# Migration: impostorcommit

This URL is preserved for links to the previous implementation. See the [current rule catalog]({{< ref "docs/rules/_index.md" >}}) for the rewritten engine introduced in v0.4.0.

## Current rule

- [`impostor-commit`]({{< ref "docs/rules/impostor-commit.md" >}}) — A step's uses is pinned to a full SHA that no branch and no tag of the repository it names has, such as a commit only in a fork.

The current rule asks whether a SHA is contained in any branch or tag of the named repository, using `git.commit-ref`. It does not impose the old page’s default-branch-only reachability condition, and it declares no automatic fix.

Use the current ID:

```bash
sisakulint --root . --rule impostor-commit --format json
```

See the [published migration mapping](https://github.com/gh-intel/sisakulint/blob/v0.4.2/MIGRATION.md#6-rule-names-and-the-rules-that-run) for the change of names. The linked current pages document the detection contract, known limitations, released fixtures, and automatic-fix availability.

[Browse the current rules]({{< ref "docs/rules/_index.md" >}}).
