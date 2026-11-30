---
title: "Case 10: Action Output in Shell Source"
weight: 10
---

# Case 10: Action Output in Shell Source

## Checked inputs

The results below use [GOAT commit `4da23c8602b4`](https://github.com/step-security/github-actions-goat/tree/4da23c8602b4589bacdf7de77240113e02cdb884) and sisakulint **v0.4.2**, with default offline settings and no supplied facts.

- [changed-files-vulnerability-with-hr.yml](https://github.com/step-security/github-actions-goat/blob/4da23c8602b4589bacdf7de77240113e02cdb884/.github/workflows/changed-files-vulnerability-with-hr.yml)
- [changed-files-vulnerability-without-hr.yml](https://github.com/step-security/github-actions-goat/blob/4da23c8602b4589bacdf7de77240113e02cdb884/.github/workflows/changed-files-vulnerability-without-hr.yml)
- [tj-actions-changed-files-incident.yaml](https://github.com/step-security/github-actions-goat/blob/4da23c8602b4589bacdf7de77240113e02cdb884/.github/workflows/tj-actions-changed-files-incident.yaml)

## Understanding the scenario

The changed-files demonstrations have a visible consumer boundary: the action output is substituted into the shell program. The missing part of the static proof is what the remote producer can return under the selected inputs and revision. The scanner reports that uncertainty instead of inventing a complete taint trace.

The distinction matters during triage. Read the action's output contract and inspect whether pull request filenames can reach it. Then remove source interpolation and preserve filename boundaries in the replacement. The [changed-files advisory]({{< ref "docs/advisory/GHSA-mcph-m25j-8j63.md" >}}) explains why JSON-oriented escaping and shell-source safety are not interchangeable.

## Current behavior and interpretation

All three examples insert `steps.changed-files.outputs.all_changed_files` directly into `run`. v0.4.2 reports three **inconclusive** `code-injection.step-output-remote-action` locations: it sees the source interpolation but does not establish attacker control of that remote action output.

This replaces the old “not detected” description without claiming a confirmed taint trace. It is also not a fundamental impossibility of all static analysis; it is a documented boundary of this rule and this input/fact set.

Inspect the action version, the output producer and the filename-consuming code. Keep filenames out of generated shell source and use a representation that preserves filename boundaries. Updating the producer does not make every downstream interpolation safe.

Current rules: [code-injection]({{< ref "docs/rules/code-injection.md" >}}).

| Kind | Certainty | Severity/category | Count |
|---|---|---|---|
| `code-injection.step-output-remote-action` | inconclusive | critical | 3 |

## Sources and reproduction

- [Pinned GOAT repository](https://github.com/step-security/github-actions-goat/tree/4da23c8602b4589bacdf7de77240113e02cdb884)
- [v0.4.2 README](https://github.com/gh-intel/sisakulint/blob/v0.4.2/README.md)
- [Released code-injection implementation](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/rules/codeinjection.go)
- [Full scan method and limitations]({{< ref "docs/goat/_index.md" >}}#reproduce-the-scan)
