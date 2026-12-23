---
title: "Migration: reusableworkflowtaint"
weight: 1000
bookHidden: true
---

# Migration: reusableworkflowtaint

This URL is preserved for links to the previous implementation. See the [current rule catalog]({{< ref "docs/rules/_index.md" >}}) for the rewritten engine introduced in v0.4.0.

## Current rules

- [`code-injection`]({{< ref "docs/rules/code-injection.md" >}}) — A value an attacker controls is written by ${{ }} into a run script or the script of actions/github-script, where it runs as code; or the script of a run of bash passes such a value, through a variable of env, to a command or a place that reads the value as code.
- [`envvar-injection`]({{< ref "docs/rules/envvar-injection.md" >}}) — A value an attacker writes with line breaks is written to $GITHUB_ENV, where each line break starts another variable of the steps after it.
- [`output-clobbering`]({{< ref "docs/rules/output-clobbering.md" >}}) — A value an attacker writes with line breaks is written to $GITHUB_OUTPUT, where each line break starts another output of the step; a value before the =, where the name is, is reported without a line break too.
- [`envpath-injection`]({{< ref "docs/rules/envpath-injection.md" >}}) — A value an attacker controls is written to $GITHUB_PATH, whose lines are directories put before the PATH of the steps after it.

There is no `reusable-workflow-taint` rule in the documented registry. Findings at injection sinks are reported by the rules below. The presence of a call does not establish that every value crossing it is traced; see each rule’s inconclusive and undetected forms.

Use the current IDs:

```bash
sisakulint --root . --rule code-injection,envvar-injection,output-clobbering,envpath-injection --format json
```

See the [published migration mapping](https://github.com/gh-intel/sisakulint/blob/v0.5.0/MIGRATION.md#6-rule-names-and-the-rules-that-run) for the change of names. The linked current pages document the detection contract, known limitations, released fixtures, and automatic-fix availability.

[Browse the current rules]({{< ref "docs/rules/_index.md" >}}).
