---
title: "Coverage and evaluation"
weight: 80
---

# Understand what a scan establishes

A useful security evaluation asks whether a tool recognizes the vulnerable operation in a particular input, under stated attacker capabilities and facts. A large number of warnings can be useful for hardening, but it cannot by itself establish that the root cause of an advisory was detected.

This page connects the [rule catalog]({{< relref "rules/_index.md" >}}) to the [case studies]({{< relref "advisory/_index.md" >}}), explains the recorded evaluation, and shows where workflow analysis fits alongside other controls. The reference implementation is the public v0.5.0 release; measured results retain their source commits and command settings.

## Read the coverage contract before counting findings

Every security rule has a declared expected state and finding kinds. Its declarations also distinguish several reasons why a location might need further review:

| Declaration or report field | What it tells a reviewer |
|---|---|
| True-positive example | A concrete supported form with the input and facts needed to reproduce the finding. |
| True-negative example | A nearby form for which that finding's consequence does not occur, such as a supported repair or a missing prerequisite. |
| Undetected form | A documented shape on which the rule does not emit a finding, with the reason and example. Some belong to another rule or add no gain under this rule's threat model. |
| Inconclusive kind | A class of locations where the analysis cannot decide, surfaced in the report instead of a decided finding. |
| False-positive form | A documented form where a reported consequence does not occur. Fact-dependent cases may be resolved by a verified answer. |
| Skipped rule | The run did not activate that rule. Its silence says nothing about the input. |
| `unread_uses` | External definitions the run did not request. This field does not contribute an exit bit and is not included in SARIF. |

Use the rule's tutorial to understand the mechanism, then its declaration details to understand the supported forms. An inconclusive producer is different from a missing repository setting: the first needs investigation of code or a more capable analysis, while the second has a declared fact condition that can be answered. See [architecture and certainty]({{< relref "architecture.md#certainty-and-severity-answer-different-questions" >}}).

Sources: [registry contract](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/lint/schema/registry-v0.json), [terms and dispositions](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/lint/terms.go), [report schema](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/lint/schema/report-v0.json).

## What the case library measures

The library contains 38 GitHub Security Advisory pages, 20 GitHub Security Lab pages, and 13 GOAT scenario pages. Those are editorial groupings, not a benchmark denominator. A case page distinguishes the original advisory, the example present on the page, the exact scan result, and the relationship between that result and the original vulnerability.

The current reproducible checks cover **51 complete inline workflow examples** from the GHSA/GHSL pages. **Seven fragments are not executed by the scanner** because they are not complete workflow inputs. Some examples are simplified illustrations, and an application vulnerability appearing in a GHSA record is not automatically a GitHub Actions vulnerability. These distinctions remain part of each case's explanation.

The separate GOAT evaluation uses commit [`4da23c8602b4589bacdf7de77240113e02cdb884`](https://github.com/step-security/github-actions-goat/tree/4da23c8602b4589bacdf7de77240113e02cdb884), reads 24 workflow inputs, and performs static analysis only. The default offline run supplies no repository facts or acceptances:

| GOAT result class | Records | Interpretation |
|---|---|---|
| Confirmed security findings | 72 | All are `commit-sha.unpinned`: action references can move. |
| Conditional security findings | 39 | The result depends on unanswered repository or other facts. |
| Inconclusive findings | 3 | Remote action outputs used in shell source could not be decided. |
| Quality findings | 24 | Maintenance findings, without security severity or exit bits. |

The exit status is `11`, combining confirmed, conditional and inconclusive bits. The 72 unpinned references do not mean 72 independent exploits were reproduced, and they do not establish detection of every GOAT scenario. Some conditional records are alternative public/private settings for one location. The [GOAT report]({{< relref "goat/_index.md" >}}) provides the per-kind counts and links to each scenario.

The input hashes, normalized findings, conditions, locations, skipped rules and engine version are recorded in the [result manifest](https://github.com/gh-intel/lint/blob/main/data/case-example-results.json). Use that manifest and the [check script](https://github.com/gh-intel/lint/blob/main/scripts/check-case-examples.py) from the same documentation revision as the examples. The script verifies them without executing the workflow commands:

```sh
python3 scripts/check-case-examples.py \
  --binary /path/to/sisakulint \
  --goat-root /path/to/github-actions-goat
```

The GOAT argument is optional; when supplied, its checkout must match the recorded commit. The verifier rejects a different engine version or commit, changed example bytes, and changed normalized results. Updating the scanner, facts or inputs means recording a new evaluation, not silently carrying forward the old counts.

### Rule tutorials are a separate experiment

The [50 rule tutorials]({{< relref "rules/_index.md" >}}) add **100 inline YAML examples**: one problem and one comparison for each rule. They isolate the selected rule with the recorded public fixture facts. Some comparisons illustrate a missing prerequisite or a narrower analysis boundary, rather than a functionally equivalent repaired workflow; the page explains which interpretation applies.

These examples use the YAML actually displayed in the tutorial, including editorial corrections to the upstream fixtures. The [rule-example manifest](https://github.com/gh-intel/lint/blob/main/data/rule-example-results.json) records the input and fact-file hashes, overrides, and expected results. With the official binary and a public source checkout at the recorded commit, run:

```sh
python3 scripts/check-rule-examples.py \
  --binary /path/to/sisakulint \
  --source /path/to/sisakulint-source
```

This checks the tutorials' declared results; it does not add 100 independent vulnerabilities to the advisory corpus. A quality-rule problem can produce a finding and still exit with status zero. A security-rule comparison can remove the selected finding while leaving another threat for a different rule to assess.

## How to evaluate your own workflows

Start with a concrete question, such as “Does this check detect untrusted PR files being executed with a privileged token?” Keep the subject small enough that the source and intended consequence can be reviewed.

1. **Record the inputs.** Pin the repository revision and include local actions and reusable workflows needed to understand the caller. Keep the original vulnerable shape when evaluating an advisory.
2. **Record the analysis environment.** Save `--version`, selected rules, severity threshold, exclusions, attacker additions, facts and acceptance policy. A default offline run and an online run are different experiments.
3. **Separate the outcomes.** Identify the finding kind that corresponds to the vulnerable operation. Keep generic hardening findings, conditional findings, inconclusive locations and quality findings in separate columns.
4. **Check a nearby repaired example.** Confirm that the targeted finding changes for the intended reason. Review other findings and side effects; removing one warning does not establish overall safety.
5. **Investigate gaps.** Match a miss to a declared undetected form or an inconclusive kind where possible. Record an unexplained mismatch with the exact source and facts.

For repeatability, export JSON and the facts actually asked during the run:

```sh
sisakulint --root . --format json \
  --write-facts sisakulint-facts.json > sisakulint-report.json
```

An offline run can export unknown answers; the export does not create knowledge. If you use `--online --repo OWNER/REPOSITORY`, retain that setting and the resolved source revision too. Replay the same repository and facts with the same release, and inspect the fact provenance: explicit arguments and current repository-file answers take precedence over a saved facts file. See [configuration and facts]({{< relref "configuration.md" >}}).

A detection percentage needs a defined population of independently reviewed vulnerabilities, a definition of a successful detection, and explicit handling of uncertain or inapplicable cases. The case library does not claim such a population, an overall recall rate, or a speed ranking between tools.

## Relate findings to OWASP CI/CD risks

The [OWASP Top 10 CI/CD Security Risks](https://owasp.org/projects/top-10-cicd-security-risks) describes system-wide risks that include people, identity, infrastructure and release processes. The mapping below is this documentation's interpretation of how particular sisakulint rules can contribute evidence. It is not an OWASP certification, a compliance score, or a claim that a static workflow scan covers each risk completely.

| OWASP risk | Relevant workflow evidence from sisakulint | What still needs separate assessment |
|---|---|---|
| CICD-SEC-1: Flow control | [Untrusted checkout]({{< relref "rules/untrusted-checkout.md" >}}), [checkout races]({{< relref "rules/untrusted-checkout-toctou.md" >}}) and [bot conditions]({{< relref "rules/bot-conditions.md" >}}) help identify supported ways a run crosses a review boundary. | Branch rules, required reviews, bypass actors and the actual commit a person approved. |
| CICD-SEC-2: Identity and access management | [Token permissions]({{< relref "rules/permissions.md" >}}) and [self-hosted runners]({{< relref "rules/self-hosted-runner.md" >}}) expose particular access paths in a workflow. | Organization membership, account compromise, service identities and permission administration. |
| CICD-SEC-3: Dependency chain abuse | [Action SHA pinning]({{< relref "rules/commit-sha.md" >}}), [known vulnerable actions]({{< relref "rules/known-vulnerable-actions.md" >}}), [commit identity]({{< relref "rules/impostor-commit.md" >}}) and [image pinning]({{< relref "rules/unpinned-images.md" >}}). | Malicious behavior inside a pinned dependency, transitive package content and newly compromised releases without advisory facts. |
| CICD-SEC-4: Poisoned pipeline execution | [Code injection]({{< relref "rules/code-injection.md" >}}), [environment-file injection]({{< relref "rules/envvar-injection.md" >}}), [cache poisoning]({{< relref "rules/cache-poisoning.md" >}}) and [artifact poisoning]({{< relref "rules/artifact-poisoning.md" >}}). | Unsupported script forms, arbitrary action internals and the runtime execution of payloads. |
| CICD-SEC-5: Pipeline-based access controls | [Permissions]({{< relref "rules/permissions.md" >}}), [inherited secrets]({{< relref "rules/secrets-inherit.md" >}}) and [dangerous triggers]({{< relref "rules/dangerous-triggers.md" >}}) show selected privilege boundaries. | Whether each explicitly granted scope is necessary, cloud trust policies, deployment approvals and access between systems. |
| CICD-SEC-6: Credential hygiene | [Plaintext credentials]({{< relref "rules/credentials.md" >}}), [secret logging]({{< relref "rules/secret-in-log.md" >}}), [credential artifacts]({{< relref "rules/artipacked.md" >}}) and [secret exfiltration]({{< relref "rules/secret-exfiltration.md" >}}). | Credential rotation, historical disclosure, external secret stores and revocation after an incident. |
| CICD-SEC-7: System configuration | [Runner selection]({{< relref "rules/self-hosted-runner.md" >}}), [unsecure commands]({{< relref "rules/unsecure-commands.md" >}}) and quality checks on workflow configuration. | Runner patching, network segmentation, host isolation, installed software and infrastructure hardening. |
| CICD-SEC-8: Third-party service governance | [Action allowlists]({{< relref "rules/action-list.md" >}}), [allowed-action settings]({{< relref "rules/allowed-actions.md" >}}) and supported [request destinations]({{< relref "rules/request-forgery.md" >}}). | The organization's approved-service inventory, contracts, granted app permissions and actual outbound traffic. |
| CICD-SEC-9: Artifact integrity | [Artifact poisoning]({{< relref "rules/artifact-poisoning.md" >}}) and [cache poisoning]({{< relref "rules/cache-poisoning.md" >}}) identify supported trust crossings before execution. | Build provenance, signature or attestation verification, registry integrity and the exact artifact deployed. |
| CICD-SEC-10: Logging and visibility | JSON, SARIF and explicit unknown/inconclusive results make the scan's evidence and gaps available for review. | Organization audit logs, runtime telemetry, retention, alert response and monitoring coverage. There is no claim that a rule enforces these controls. |

The OWASP category names are shortened in the table. Use the linked project definitions for the complete risk descriptions, and each rule page for the exact detection contract.

## Combine tools around the evidence you need

Several tools analyze GitHub Actions, and their capabilities overlap. Choose based on the inputs, checks, reporting contract and operational context you need. The following is a source-based comparison of roles, not a measured ranking:

| Tool | Documented role | Practical relationship to a sisakulint review |
|---|---|---|
| **sisakulint** | Static workflow/action analysis with declared threats, explicit fact conditions, inconclusive results, source-aware edits and JSON/SARIF reports. | Use the rule declarations and exact inputs/facts to explain what a result establishes. |
| **actionlint** | Workflow syntax and expression checks, context and dependency validation, ShellCheck/Pyflakes integration, and checks including untrusted script input. | Useful for workflow correctness and script diagnostics; inspect overlapping security checks instead of assuming it only validates YAML. |
| **zizmor** | GitHub Actions security audits including template injection, dangerous checkout, permissions, artifacts and dependency-related rules, with rule-specific fix support. Its template-injection analysis uses data flow. | Compare the actual audit, persona, configuration and supported forms on a shared fixture. Data-flow analysis is not unique to sisakulint. |
| **CodeQL** | Query-based static analysis with dedicated GitHub Actions workflow and action-metadata support; its Actions queries include injection, poisoned artifacts/caches and untrusted checkout. | Evaluate the selected query suite and data-flow model alongside the workflow review. Actions analysis is part of CodeQL's documented scope. |
| **StepSecurity Harden-Runner** | Runtime monitoring of runner activity, including network, process and file activity, with supported egress controls. | Supplies execution-time evidence and controls that a source-only scan does not observe; deployment mode and configured policy affect what is monitored or blocked. |

Primary sources: [actionlint v1.7.12 checks](https://github.com/rhysd/actionlint/blob/v1.7.12/docs/checks.md), [zizmor audit reference](https://docs.zizmor.sh/audits/) and [data-flow release note](https://docs.zizmor.sh/release-notes/), [CodeQL supported inputs](https://codeql.github.com/docs/codeql-overview/supported-languages-and-frameworks/) and [Actions queries](https://codeql.github.com/codeql-query-help/actions/), [Harden-Runner documentation](https://docs.stepsecurity.io/github-actions/harden-runner). These are the documented capabilities consulted for this comparison; no head-to-head benchmark is implied. Recheck the linked versions and current documentation when making a deployment decision.

For example, a workflow scanner can identify a visible secret-bearing request or a dangerous checkout before the run. Runtime controls can observe connections or file changes produced by downloaded code during the run. Repository and cloud policy review can establish who was allowed to approve and deploy. Each contributes different evidence to the same trust-boundary investigation.
