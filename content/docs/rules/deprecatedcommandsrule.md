---
title: "Migration: deprecatedcommandsrule"
weight: 1000
bookHidden: true
---

# Migration: deprecatedcommandsrule

This URL is preserved for links to the previous implementation. See the [current rule catalog]({{< ref "docs/rules/_index.md" >}}) for the rewritten engine introduced in v0.4.0.

## Current rules

- [`deprecated-commands`]({{< ref "docs/rules/deprecated-commands.md" >}}) — Quality rule. The run script of a step prints to the log of the step, as ::name at the head of a line or ##[name anywhere in a line (such as ##[set-output name=x;]v), a workflow command that GitHub deprecated (set-output, save-state) or disabled (set-env, add-path).
- [`unsecure-commands`]({{< ref "docs/rules/unsecure-commands.md" >}}) — A value an attacker controls is printed to the log of a step where ACTIONS_ALLOW_UNSECURE_COMMANDS is true, and the runner reads a set-env or add-path command in the log.

Deprecated command use is a quality finding. Attacker-controlled `set-env` / `add-path` command injection is covered by `unsecure-commands`. [`set-output-injection`]({{< ref "docs/rules/set-output-injection.md" >}}) separately covers attacker-controlled output commands.

Use the current IDs:

```bash
sisakulint --root . --rule deprecated-commands,unsecure-commands --format json
```

See the [published migration mapping](https://github.com/gh-intel/sisakulint/blob/v0.4.2/MIGRATION.md#6-rule-names-and-the-rules-that-run) for the change of names. The linked current pages document the detection contract, known limitations, released fixtures, and automatic-fix availability.

[Browse the current rules]({{< ref "docs/rules/_index.md" >}}).
