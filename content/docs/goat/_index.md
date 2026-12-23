---
title: "GitHub Actions GOAT"
weight: 100
bookCollapseSection: true
---

# GitHub Actions GOAT: static analysis

This is a reproducible static scan of a fixed snapshot of [StepSecurity’s GitHub Actions GOAT](https://github.com/step-security/github-actions-goat), an intentionally vulnerable demonstration repository. The workflow commands were not executed.

## What this lab teaches

Read the cases as controlled questions about a fixed repository snapshot. The trigger and checkout cases teach how execution context differs from code provenance. The output and secret-log cases follow data into interpreters and disclosure sinks. The final two cases explain what additional evidence runtime observation can provide.

| Learning path | Cases | Question to answer |
|---|---|---|
| Execution and approval | [Triggers]({{< ref "case01-dangerous-triggers.md" >}}), [checkout races]({{< ref "case02-toctou.md" >}}), [runners]({{< ref "case07-self-hosted-runners.md" >}}) | Who can cause which code to run, and where? |
| Dependencies and credentials | [Advisories]({{< ref "case03-vulnerable-actions.md" >}}), [pins]({{< ref "case04-unpinned-actions.md" >}}), [permissions]({{< ref "case05-permissions.md" >}}), [artifacts]({{< ref "case06-artipacked.md" >}}) | Which code and authority are selected or transferred? |
| Data interpretation | [Action outputs]({{< ref "case10-code-injection-output.md" >}}), [derived secrets]({{< ref "case11-secret-in-log.md" >}}) | Does data become source code or sensitive output? |
| Operational evidence | [Timeouts]({{< ref "case08-timeout.md" >}}), [updates]({{< ref "case09-dependabot.md" >}}), [network]({{< ref "case12-runtime-network.md" >}}), [file tampering]({{< ref "case13-runtime-tampering.md" >}}) | What policy or runtime observation is still needed? |

The explanatory snippets are separate from the measured snapshot. Changing rules, facts or repository contents is a new experiment, so preserve that input when comparing results.

## Recorded scope

- **Source commit:** [`4da23c8602b4589bacdf7de77240113e02cdb884`](https://github.com/step-security/github-actions-goat/tree/4da23c8602b4589bacdf7de77240113e02cdb884)
- **Scanner:** sisakulint v0.5.0, commit `00fb26fdc2bb46cf0578e6d1fe40852906cd16e5`
- **Inputs:** 24 workflow files, all read successfully
- **Mode:** default rules, offline, no supplied repository facts or acceptances
- **Exit code:** 11 (`1 + 2 + 8`: confirmed, conditional and inconclusive results)

## Report counts

| Result class | Records | Meaning |
|---|---|---|
| Confirmed security findings | 72 | Supported patterns under the available facts |
| Conditional security findings | 39 | Require unanswered facts |
| Inconclusive locations | 3 | Scanner could not decide the output’s attacker control |
| Quality findings | 24 | No security severity; no exit-code bit in this run |

These are report records, not counts of independently exploitable vulnerabilities. Some conditional records describe mutually exclusive public/private repository settings for the same location. The baseline intentionally supplies no `repo.public` fact even though the source repository is publicly accessible.

| Kind | Certainty | Severity/category | Count |
|---|---|---|---|
| `code-injection.step-output-remote-action` | inconclusive | critical | 3 |
| `commit-sha.unpinned` | confirmed | high | 72 |
| `dangerous-triggers.token-write` | conditional | high | 1 |
| `dependabot-github-actions.no-update-tool` | confirmed | quality | 24 |
| `permissions.unwritten` | conditional | high | 21 |
| `secret-in-log.private` | conditional | high | 1 |
| `secret-in-log.public` | conditional | critical | 1 |
| `self-hosted-runner.private` | conditional | high | 7 |
| `self-hosted-runner.public` | conditional | high | 7 |
| `untrusted-checkout-toctou.mutable-ref` | conditional | medium | 1 |

The previous unpinned March 2026 report’s 295-findings total and 83%/59% detection rates are not carried forward as v0.5.0 measurements. Runtime demonstrations, quality checks, known-version matches and supported vulnerability patterns do not form one interchangeable detection denominator.

## Case index

| Case | What the recorded scan establishes |
|---|---|
| [Dangerous Triggers]({{< ref "case01-dangerous-triggers.md" >}}) | Conditional token/trigger exposure; no proof of untrusted checkout |
| [Approval and Checkout Races]({{< ref "case02-toctou.md" >}}) | One conditional checkout-race finding for the gh pr checkout demonstration |
| [Known Vulnerable Actions]({{< ref "case03-vulnerable-actions.md" >}}) | Fact-dependent advisory rule skipped |
| [Unpinned Action References]({{< ref "case04-unpinned-actions.md" >}}) | 72 confirmed action-reference findings |
| [Token Permissions]({{< ref "case05-permissions.md" >}}) | 21 conditional permission findings |
| [Credential Files in Artifacts]({{< ref "case06-artipacked.md" >}}) | No credential-artifact finding |
| [Self-Hosted Runner Access]({{< ref "case07-self-hosted-runners.md" >}}) | 14 conditional records across seven files |
| [Job Timeouts]({{< ref "case08-timeout.md" >}}) | Named quality rule skipped |
| [Dependency Update Configuration]({{< ref "case09-dependabot.md" >}}) | 24 quality findings; Dependabot and Renovate considered |
| [Action Output in Shell Source]({{< ref "case10-code-injection-output.md" >}}) | Three inconclusive remote-action-output locations |
| [Derived Secrets in Logs]({{< ref "case11-secret-in-log.md" >}}) | Two conditional alternatives for one jq-derived secret location |
| [Runtime Network Activity]({{< ref "case12-runtime-network.md" >}}) | No recorded request/exfiltration finding; runtime traffic unobserved |
| [Build-Time File Tampering]({{< ref "case13-runtime-tampering.md" >}}) | Runtime filesystem behavior not evaluated |

## Reproduce the scan

Use the recorded source commit and official v0.5.0 binary. The commands below check out source and run static analysis; they do not run the demonstration workflows.

```sh
git clone https://github.com/step-security/github-actions-goat.git
git -C github-actions-goat checkout --detach 4da23c8602b4589bacdf7de77240113e02cdb884
sisakulint --root github-actions-goat --format json > goat-report.json
```

The nonzero exit code is expected for this fixture. From the documentation repository, verify both the 51 inline case examples and the GOAT checkout against the recorded manifest:

```sh
python3 scripts/check-case-examples.py \
  --binary /path/to/sisakulint \
  --goat-root /path/to/github-actions-goat
```

The script verifies the engine version and commit, the GOAT commit and input hashes, and normalized report contents. Online scans, supplied facts, named rules or another source revision can change the results. In particular, `known-vulnerable-actions` needs facts and `missing-timeout-minutes` must be selected explicitly.

## Interpretation limits

This scan does not observe network traffic, execute package lifecycle scripts, test runner isolation or prove that runtime controls are enforced. Conversely, it is too broad to claim that static analysis cannot detect any exfiltration: supported visible request patterns are covered by specific rules. Read each case’s scope and the [current rule catalog]({{< ref "docs/rules/_index.md" >}}), not a universal detected/not-detected label.
