---
title: "Migration: codeinjectioncritical"
weight: 1000
bookHidden: true
---

# Migration: codeinjectioncritical

This URL is preserved for links to the previous implementation. See the [current rule catalog]({{< ref "docs/rules/_index.md" >}}) for the rewritten engine introduced in v0.4.0.

## Example vulnerable workflow

The old example has been replaced by the current rule tutorial. See [Follow the example]({{< ref "docs/rules/code-injection.md" >}}#follow-the-example) for the problem workflow, its data boundary, and the comparison. The historical severity label does not carry over to the rewritten rule.

## Current rule

- [`code-injection`]({{< ref "docs/rules/code-injection.md" >}}) — A value an attacker controls is written by ${{ }} into a run script or the script of actions/github-script, where it runs as code; or the script of a run of bash passes such a value, through a variable of env, to a command or a place that reads the value as code.

The older severity-suffixed IDs are merged. Select the current rule ID and read severity and certainty from the individual finding; a trigger name alone does not determine a fixed severity.

Use the current ID:

```bash
sisakulint --root . --rule code-injection --format json
```

See the [published migration mapping](https://github.com/gh-intel/sisakulint/blob/v0.4.2/MIGRATION.md#6-rule-names-and-the-rules-that-run) for the change of names. The linked current pages document the detection contract, known limitations, released fixtures, and automatic-fix availability.

[Browse the current rules]({{< ref "docs/rules/_index.md" >}}).
