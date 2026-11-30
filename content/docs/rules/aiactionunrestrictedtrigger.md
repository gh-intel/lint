---
title: "Migration: aiactionunrestrictedtrigger"
weight: 1000
bookHidden: true
---

# Migration: aiactionunrestrictedtrigger

This URL is preserved for links to the previous implementation. See the [current rule catalog]({{< ref "docs/rules/_index.md" >}}) for the rewritten engine introduced in v0.4.0.

## Current rule

- [`ai-action-unrestricted-trigger`]({{< ref "docs/rules/ai-action-unrestricted-trigger.md" >}}) — A step of an action that runs an AI agent (claude-code-action, codex-action, claude-code's base-action, run-gemini-cli, ai-inference) lets an outsider who opens an issue, comments or reviews start the agent: an input opens the action's check of the actor, or the action has none.

Use the current ID:

```bash
sisakulint --root . --rule ai-action-unrestricted-trigger --format json
```

See the [published migration mapping](https://github.com/gh-intel/sisakulint/blob/v0.4.2/MIGRATION.md#6-rule-names-and-the-rules-that-run) for the change of names. The linked current pages document the detection contract, known limitations, released fixtures, and automatic-fix availability.

[Browse the current rules]({{< ref "docs/rules/_index.md" >}}).
