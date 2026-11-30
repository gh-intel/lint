---
title: "Migration: aiactionexcessivetools"
weight: 1000
bookHidden: true
---

# Migration: aiactionexcessivetools

This URL is preserved for links to the previous implementation. See the [current rule catalog]({{< ref "docs/rules/_index.md" >}}) for the rewritten engine introduced in v0.4.0.

## Current rule

- [`ai-action-excessive-tools`]({{< ref "docs/rules/ai-action-excessive-tools.md" >}}) — A step of an action that runs an AI agent allows it tools that give an attacker whose text steers it more than the task needs: any code, writes with the token where the agent chooses, sending to a host it chooses; or a value an attacker writes is in an input the action splits into flags or reads as JSON, which adds tools or takes the sandbox off.

Use the current ID:

```bash
sisakulint --root . --rule ai-action-excessive-tools --format json
```

See the [published migration mapping](https://github.com/gh-intel/sisakulint/blob/v0.4.2/MIGRATION.md#6-rule-names-and-the-rules-that-run) for the change of names. The linked current pages document the detection contract, known limitations, released fixtures, and automatic-fix availability.

[Browse the current rules]({{< ref "docs/rules/_index.md" >}}).
