---
title: "Case 04: Unpinned Action References"
weight: 4
---

# Case 04: Unpinned Action References

## Checked inputs

The results below use [GOAT commit `4da23c8602b4`](https://github.com/step-security/github-actions-goat/tree/4da23c8602b4589bacdf7de77240113e02cdb884) and sisakulint **v0.4.5**, with default offline settings and no supplied facts.

Scope: all 24 workflow inputs in that fixed repository snapshot.

## Understanding the scenario

A moving tag is a dependency update channel: the same workflow text can execute a different action commit after the tag moves. A full commit reference makes that selection explicit, which makes code review and later investigation more reproducible.

Pinning still leaves two review tasks. Someone must decide that the selected commit is appropriate, and an update process must replace it when fixes are needed. A pinned malicious or outdated revision stays malicious or outdated. Nested mutable dependencies and downloaded tools also need their own review; the 72 findings enumerate visible supported references, not a complete software bill of materials.

## Current behavior and interpretation

The recorded scan has **72 confirmed `commit-sha` findings**. The rule concerns remote action or reusable workflow references that are not full commit SHAs. A tag called `latest` has no special immutability guarantee and need not point to the most recent release; tags and branches are controlled by their maintainers.

Pinning identifies a particular commit. It does not establish that the code is trustworthy or freeze every transitive dependency. The rule’s `pin-sha` fix needs the ref-resolution fact `git.ref-commit` and has **review** safety: when a tag and a branch share the name, it pins the tag’s commit, which may not be the commit the runner ran. `--fix` alone does not apply it, so preview the actual proposed diff with `--fix=review` and review the resolved commit:

```sh
sisakulint --root github-actions-goat --online --rule commit-sha --fix=review --dry-run
```

This command is an additional online operation, not the offline run summarized here. The recorded scan did not fetch ref-resolution facts or apply any fixes.

Current rules: [commit-sha]({{< ref "docs/rules/commit-sha.md" >}}).

| Kind | Certainty | Severity/category | Count |
|---|---|---|---|
| `commit-sha.unpinned` | confirmed | high | 72 |

## Sources and reproduction

- [Pinned GOAT repository](https://github.com/step-security/github-actions-goat/tree/4da23c8602b4589bacdf7de77240113e02cdb884)
- [v0.4.5 README](https://github.com/gh-intel/sisakulint/blob/v0.4.5/README.md)
- [Released commit-sha implementation](https://github.com/gh-intel/sisakulint/blob/v0.4.5/actions/rules/commitsha.go)
- [Full scan method and limitations]({{< ref "docs/goat/_index.md" >}}#reproduce-the-scan)
