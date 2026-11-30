---
title: "Migration: workflowcall"
weight: 1000
bookHidden: true
---

# Migration: workflowcall

This URL is preserved for links to the previous implementation. See the [current rule catalog]({{< ref "docs/rules/_index.md" >}}) for the rewritten engine introduced in v0.4.0.

## Reusable workflow call validation

Reusable workflow call structure and model diagnostics are validated when the workflow model is read.

The legacy `workflow-call` rule is now a **model diagnostic**, not a selectable rule. Invalid inputs are recorded in the report and set exit-code bit `16`. `--skip-rule workflow-call` is not a way to suppress them.

Run the input through the current model and inspect its diagnostics:

```bash
sisakulint --root . --format json
```

See the [workflow model](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/workflow/doc.go), [report schema](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/lint/schema/report-v0.json), and [migration mapping](https://github.com/gh-intel/sisakulint/blob/v0.4.2/MIGRATION.md#6-rule-names-and-the-rules-that-run).

[Browse the current rules]({{< ref "docs/rules/_index.md" >}}).
