---
title: "Case 02: Approval and Checkout Races"
weight: 2
---

# Case 02: Approval and Checkout Races

## Checked inputs

The results below use [GOAT commit `4da23c8602b4`](https://github.com/step-security/github-actions-goat/tree/4da23c8602b4589bacdf7de77240113e02cdb884) and sisakulint **v0.4.5**, with default offline settings and no supplied facts.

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

The recorded v0.4.5 scan reports one **conditional** `untrusted-checkout-toctou.mutable-ref` finding, severity medium, at line 28: `gh pr checkout ${{ github.event.pull_request.number }}` in the `vulnerable-pattern` job. That job runs only on `pull_request_target` with the `labeled` activity type, so the rule reads the label as a person’s approval of the run. `gh pr checkout` fetches `refs/pull/<n>/head` when the step runs, not the head that was labeled, so a push after the label changes the commit the job checks out. The rule reports that movable checkout; it does not need a later step that runs the code, and this demonstration only prints the commit and `README.md`. The finding is conditional on `repo.pull-request-target-allowed`: the workflow runs only on `pull_request_target`, and the offline run does not know whether the repository’s Actions policies let a run start on that event. Answering that fact `false` for `toc-tou.yml` removes the finding. The `secure-pattern` job checks out `github.event.pull_request.head.sha`, which a later push cannot move, and is not reported.

`untrusted-checkout` reports nothing: it leaves the checkout of a job that a label approves to `untrusted-checkout-toctou`. v0.4.2 reported neither rule here, because it listed `gh pr checkout` in a `run:` step as the undetected form `git-in-run`. The finding has no automatic fix, and `--fix=review --dry-run` proposes no change; the report’s remedy is to fetch and check out `github.event.pull_request.head.sha` of the approved event in place of `gh pr checkout`. Unrelated `commit-sha` warnings concern action version references, not the reviewed pull request commit.

An event SHA does not establish that a maintainer reviewed that SHA. A push between review and labeling is the separate `sha-ref` runtime limitation described by the rule and by [GHSL-2025-077]({{< ref "docs/ghsl/GHSL-2025-077.md" >}}). Bind approval to the exact reviewed commit and keep untrusted code away from privileged credentials.

Current rules: [untrusted-checkout-toctou]({{< ref "docs/rules/untrusted-checkout-toctou.md" >}}), [untrusted-checkout]({{< ref "docs/rules/untrusted-checkout.md" >}}).

| Kind | Certainty | Severity/category | Count |
|---|---|---|---|
| `untrusted-checkout-toctou.mutable-ref` | conditional | medium | 1 |

## Sources and reproduction

- [Pinned GOAT repository](https://github.com/step-security/github-actions-goat/tree/4da23c8602b4589bacdf7de77240113e02cdb884)
- [v0.4.5 README](https://github.com/gh-intel/sisakulint/blob/v0.4.5/README.md)
- [Released untrusted-checkout-toctou implementation](https://github.com/gh-intel/sisakulint/blob/v0.4.5/actions/rules/untrustedcheckouttoctou.go)
- [Released untrusted-checkout implementation](https://github.com/gh-intel/sisakulint/blob/v0.4.5/actions/rules/untrustedcheckout.go)
- [Full scan method and limitations]({{< ref "docs/goat/_index.md" >}}#reproduce-the-scan)
