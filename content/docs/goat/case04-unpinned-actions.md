---
title: "Case 04: Unpinned Action References"
weight: 4
---

# Case 04: Unpinned Action References

## Checked inputs

The results below use [GOAT commit `4da23c8602b4`](https://github.com/step-security/github-actions-goat/tree/4da23c8602b4589bacdf7de77240113e02cdb884) and sisakulint **v0.4.2**, with default offline settings and no supplied facts.

Scope: all 24 workflow inputs in that fixed repository snapshot.

## Current behavior and interpretation

The recorded scan has **72 confirmed `commit-sha` findings**. The rule concerns remote action or reusable workflow references that are not full commit SHAs. A tag called `latest` has no special immutability guarantee and need not point to the most recent release; tags and branches are controlled by their maintainers.

Pinning identifies a particular commit. It does not establish that the code is trustworthy or freeze every transitive dependency. The rule’s `pin-sha` fix is classified as safe only when the necessary ref-resolution facts are available. Preview the actual proposed diff and review the resolved commit:

```sh
sisakulint --root github-actions-goat --online --rule commit-sha --fix --dry-run
```

This command is an additional online operation, not the offline run summarized here. The recorded scan did not fetch ref-resolution facts or apply any fixes.

Current rules: [commit-sha]({{< ref "docs/rules/commit-sha.md" >}}).

| Kind | Certainty | Severity/category | Count |
|---|---|---|---|
| `commit-sha.unpinned` | confirmed | high | 72 |

## Sources and reproduction

- [Pinned GOAT repository](https://github.com/step-security/github-actions-goat/tree/4da23c8602b4589bacdf7de77240113e02cdb884)
- [v0.4.2 README](https://github.com/gh-intel/sisakulint/blob/v0.4.2/README.md)
- [Released commit-sha implementation](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/rules/commitsha.go)
- [Full scan method and limitations]({{< ref "docs/goat/_index.md" >}}#reproduce-the-scan)
