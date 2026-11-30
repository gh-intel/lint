---
title: "Case 02: Approval and Checkout Races"
weight: 2
---

# Case 02: Approval and Checkout Races

## Checked inputs

The results below use [GOAT commit `4da23c8602b4`](https://github.com/step-security/github-actions-goat/tree/4da23c8602b4589bacdf7de77240113e02cdb884) and sisakulint **v0.4.2**, with default offline settings and no supplied facts.

- [toc-tou.yml](https://github.com/step-security/github-actions-goat/blob/4da23c8602b4589bacdf7de77240113e02cdb884/.github/workflows/toc-tou.yml)

## Understanding the scenario

The demonstration separates a mutable branch lookup from an event-bound revision. With `gh pr checkout`, the branch can advance during the deliberate delay. A checkout using the event's head SHA selects the same revision despite a later push. That is a useful property, but it does not establish which revision the maintainer reviewed before the event.

| Question | What must be bound |
|---|---|
| Can checkout select a later branch head? | Execution to an immutable revision |
| Did the reviewer approve that revision? | Approval to that exact revision |
| May that code run with credentials? | Execution privileges to the approval policy |

The fixture's own “secure” comments concern its branch-lookup comparison. The separate review-to-label race remains relevant when translating the demonstration into a production approval process.

## Current behavior and interpretation

The demonstration compares `gh pr checkout` after a delay with `actions/checkout` using the event’s head SHA. These select code differently: the first can fetch a branch head changed after the label event, while the second identifies the commit recorded in that event.

The recorded v0.4.2 scan reports **neither `untrusted-checkout-toctou` nor `untrusted-checkout`** for this workflow. The TOCTOU rule’s supported checkout forms do not turn the `gh pr checkout` command in this example into a reported finding. Unrelated `commit-sha` warnings concern action version references, not the reviewed pull request commit.

An event SHA does not establish that a maintainer reviewed that SHA. A push between review and labeling is the separate `sha-ref` runtime limitation described by the rule and by [GHSL-2025-077]({{< ref "docs/ghsl/GHSL-2025-077.md" >}}). Bind approval to the exact reviewed commit and keep untrusted code away from privileged credentials.

Current rules: [untrusted-checkout-toctou]({{< ref "docs/rules/untrusted-checkout-toctou.md" >}}), [untrusted-checkout]({{< ref "docs/rules/untrusted-checkout.md" >}}).

No findings from the listed rule(s) were reported for these targets in the recorded run.

## Sources and reproduction

- [Pinned GOAT repository](https://github.com/step-security/github-actions-goat/tree/4da23c8602b4589bacdf7de77240113e02cdb884)
- [v0.4.2 README](https://github.com/gh-intel/sisakulint/blob/v0.4.2/README.md)
- [Released untrusted-checkout-toctou implementation](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/rules/untrustedcheckouttoctou.go)
- [Released untrusted-checkout implementation](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/rules/untrustedcheckout.go)
- [Full scan method and limitations]({{< ref "docs/goat/_index.md" >}}#reproduce-the-scan)
