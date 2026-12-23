---
title: "Migration: obfuscation"
weight: 1000
bookHidden: true
---

# Migration: obfuscation

This URL is preserved for links to the previous implementation. See the [current rule catalog]({{< ref "docs/rules/_index.md" >}}) for the rewritten engine introduced in v0.4.0.

## Current rule

- [`uses-path`]({{< ref "docs/rules/uses-path.md" >}}) — Quality rule. A step's uses writes its owner, repository or path with parts that GitHub drops or resolves (empty parts such as // or a / before @, a part that is . or .., or, in a uses of another repository, a backslash, which GitHub reads as /), or with .. that goes above the root of the repository or of the workspace, so that the uses as written does not name the action that runs.

The `uses` path part of the old `obfuscation` rule maps to the quality rule `uses-path`. It has no security severity and sets no exit-code bit unless `--fail-on-quality uses-path` is given.

Quality findings have no security severity or CVSS and set no exit-code bit unless `--fail-on-quality` names the rule. The current pages describe when the rules run and their detection limits.

Use the current ID:

```bash
sisakulint --root . --rule uses-path --format json
```

See the [published migration mapping](https://github.com/gh-intel/sisakulint/blob/v0.5.0/MIGRATION.md#6-rule-names-and-the-rules-that-run) for the change of names. The linked current pages document the detection contract, known limitations, released fixtures, and automatic-fix availability.

[Browse the current rules]({{< ref "docs/rules/_index.md" >}}).
