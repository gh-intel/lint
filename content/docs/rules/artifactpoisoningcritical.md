---
title: "Migration: artifactpoisoningcritical"
weight: 1000
bookHidden: true
---

# Migration: artifactpoisoningcritical

This URL is preserved for links to the previous implementation. See the [current rule catalog]({{< ref "docs/rules/_index.md" >}}) for the rewritten engine introduced in v0.4.0.

## Current rule

- [`artifact-poisoning`]({{< ref "docs/rules/artifact-poisoning.md" >}}) — A job that no one approves, and that has the repository's secrets or a token that may write, downloads the artifact of a run that a pull request from a fork drives, either into the workspace of the job or to a directory from which a step after the download runs the files of the artifact.

The older severity-suffixed IDs are merged. Select the current rule ID and read severity and certainty from the individual finding; a trigger name alone does not determine a fixed severity.

Use the current ID:

```bash
sisakulint --root . --rule artifact-poisoning --format json
```

See the [published migration mapping](https://github.com/gh-intel/sisakulint/blob/v0.4.2/MIGRATION.md#6-rule-names-and-the-rules-that-run) for the change of names. The linked current pages document the detection contract, known limitations, released fixtures, and automatic-fix availability.

[Browse the current rules]({{< ref "docs/rules/_index.md" >}}).
