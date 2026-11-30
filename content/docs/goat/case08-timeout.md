---
title: "Case 08: Job Timeouts"
weight: 8
---

# Case 08: Job Timeouts

## Checked inputs

The results below use [GOAT commit `4da23c8602b4`](https://github.com/step-security/github-actions-goat/tree/4da23c8602b4589bacdf7de77240113e02cdb884) and sisakulint **v0.4.2**, with default offline settings and no supplied facts.

Scope: all 24 workflow inputs in that fixed repository snapshot.

## Current behavior and interpretation

`missing-timeout-minutes` is a **quality rule**, not a security-severity rule. Its `DefaultRun` is `named`, so the default run recorded here skips it. Select it explicitly when evaluating timeout policy:

```sh
sisakulint --root github-actions-goat --rule missing-timeout-minutes --format json
```

This command runs only that named rule. A missing timeout means the job uses GitHub’s default of 360 minutes; the appropriate limit depends on the job. Quality findings set no exit-code bit.

v0.4.2 provides **no timeout auto-fix**. The old promise to insert `timeout-minutes: 5` is not a current feature, and five minutes is not a universal safe limit.

Current rules: [missing-timeout-minutes]({{< ref "docs/rules/missing-timeout-minutes.md" >}}).

No findings from the listed rule(s) were reported for these targets in the recorded run.

## Sources and reproduction

- [Pinned GOAT repository](https://github.com/step-security/github-actions-goat/tree/4da23c8602b4589bacdf7de77240113e02cdb884)
- [v0.4.2 README](https://github.com/gh-intel/sisakulint/blob/v0.4.2/README.md)
- [Released missing-timeout-minutes implementation](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/rules/missingtimeoutminutes.go)
- [Full scan method and limitations]({{< ref "docs/goat/_index.md" >}}#reproduce-the-scan)
