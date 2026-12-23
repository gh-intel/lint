---
title: "Migration: expressionrule"
weight: 1000
bookHidden: true
---

# Migration: expressionrule

This URL is preserved for links to the previous implementation. See the [current rule catalog]({{< ref "docs/rules/_index.md" >}}) for the rewritten engine introduced in v0.4.0.

## Current rule

- [`expression`]({{< ref "docs/rules/expression.md" >}}) — Quality rule. A ${{ }} that GitHub accepts in the file does not work when the workflow runs: the value of the ${{ }} has a type that the key of the ${{ }} does not take, a call of format(), case() or fromJSON() in the ${{ }} fails, the value of a ${{ }} in a text is an object or an array (the text of an if is the rule cond's, not this rule's), or the ${{ }} reads a configuration variable by a name that no level of GitHub can define.

The former `expression` checks are split between invalid-input model diagnostics and the current `expression` quality rule. A model diagnostic is not suppressible with `--skip-rule`.

Quality findings have no security severity or CVSS and set no exit-code bit unless `--fail-on-quality` names the rule. The current pages describe when the rules run and their detection limits.

Use the current ID:

```bash
sisakulint --root . --rule expression --format json
```

See the [published migration mapping](https://github.com/gh-intel/sisakulint/blob/v0.5.0/MIGRATION.md#6-rule-names-and-the-rules-that-run) for the change of names. The linked current pages document the detection contract, known limitations, released fixtures, and automatic-fix availability.

[Browse the current rules]({{< ref "docs/rules/_index.md" >}}).
