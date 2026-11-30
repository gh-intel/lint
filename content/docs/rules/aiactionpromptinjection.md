---
title: "Migration: aiactionpromptinjection"
weight: 1000
bookHidden: true
---

# Migration: aiactionpromptinjection

This URL is preserved for links to the previous implementation. See the [current rule catalog]({{< ref "docs/rules/_index.md" >}}) for the rewritten engine introduced in v0.4.0.

## Current rule

- [`ai-action-prompt-injection`]({{< ref "docs/rules/ai-action-prompt-injection.md" >}}) — A value an attacker writes reaches an AI agent as text: a ${{ }} in an input the action writes into the agent's prompt, or a ${{ }} in the env of the step, in the env of the job or in the env of the workflow, which the agent reads, on a run that gets past the action's check of the actor.

Use the current ID:

```bash
sisakulint --root . --rule ai-action-prompt-injection --format json
```

See the [published migration mapping](https://github.com/gh-intel/sisakulint/blob/v0.4.2/MIGRATION.md#6-rule-names-and-the-rules-that-run) for the change of names. The linked current pages document the detection contract, known limitations, released fixtures, and automatic-fix availability.

[Browse the current rules]({{< ref "docs/rules/_index.md" >}}).
