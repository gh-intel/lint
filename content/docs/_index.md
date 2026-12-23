---
title: "Documentation"
weight: 1
bookFlatSection: true
---

# sisakulint documentation

sisakulint analyzes the security and quality of GitHub Actions workflows and actions. Its rules connect a suspicious operation to the inputs, permissions, and execution context that make it matter. The documentation explains both the vulnerability mechanism and the exact analysis contract, so you can decide what to change and what still needs review.

For example, a pull request title used in a script, a checkout followed by package installation, and a secret uploaded in an artifact are different paths across a trust boundary. They call for different evidence and different fixes. Begin with a concrete example, then use the architecture and rule reference to understand how the analyzer reaches its result.

This is the continuously maintained documentation for the rewritten engine introduced in **v0.4.0**. The upstream migration guide calls this implementation the **v1 linter**; that name does not mean a v1.0.0 release. Source links and reproduced outputs retain their release provenance.

## Start here

| Guide | What you can do |
| --- | --- |
| [Getting started](getting-started/) | Install the binary, check its version, and run the first scan. |
| [CI integration](ci-integration/) | Pin the scanner, preserve reports, and turn its exit status into a deliberate CI policy. |
| [CLI and output](cli/) | Select inputs and rules, interpret exit statuses, write JSON/SARIF, and preview fixes. |
| [Configuration and facts](configuration/) | Load an explicit configuration, answer missing facts, and understand online analysis. |
| [Architecture](architecture/) | Follow YAML parsing, workflow modeling, shared analysis, facts, and fix validation. |
| [Rule catalog](rules/) | Learn an attack or failure pattern from YAML examples, then inspect its detection contract and limits. |
| [Case studies](case-studies/) | Follow a public disclosure or training scenario from root cause to remediation and measured output. |
| [Coverage and evaluation](coverage/) | Assess what a scan establishes, read the OWASP mapping, and combine analysis tools. |
| [Migrating to v0.4](migration/) | Update old flags, configuration, integrations, and report consumers. |

## Follow a question through the documentation

| Your question | Suggested reading |
|---|---|
| Why does quoting an expression still allow code injection? | [Worked example]({{< ref "/" >}}#worked-example), then [code injection]({{< ref "docs/rules/code-injection.md" >}}). |
| Why does a dangerous-looking line produce a conditional finding? | [Configuration and facts](configuration/), then the fact-resolution explanation in [Architecture](architecture/). |
| Is a checkout revision the same revision a reviewer approved? | [Untrusted checkout]({{< ref "docs/rules/untrusted-checkout.md" >}}), [TOCTOU]({{< ref "docs/rules/untrusted-checkout-toctou.md" >}}), and the [Beeware case]({{< ref "docs/ghsl/GHSL-2025-077.md" >}}). |
| Does pinning an action prove its contents are safe? | [Commit pinning]({{< ref "docs/rules/commit-sha.md" >}}), [impostor commits]({{< ref "docs/rules/impostor-commit.md" >}}), and [known vulnerable actions]({{< ref "docs/rules/known-vulnerable-actions.md" >}}). Each answers a different question. |
| Can an AI action write code and a later step execute it? | [AI action execution order]({{< ref "docs/rules/ai-action-execution-order.md" >}}), alongside prompt, tool, trigger, and sandbox rules in the [AI category](rules/#category-ai-actions). |
| What does a successful scan actually mean? | [Rule selection](rules/#selecting-rules), [exit statuses](cli/#exit-status), and [Coverage and evaluation](coverage/). |

## A practical review loop

1. **Read the repository with its context.** Start from the repository root. When focusing on a workflow, `--read-all PATH` retains the surrounding local action and reusable-workflow context.
2. **Read the consequence and evidence.** Decide which input is controlled, which authority is exposed, and whether the reported condition matches the intended workflow.
3. **Resolve missing information.** Supply verified facts or inspect an inconclusive location. An unknown repository setting and an unsupported output value require different follow-up.
4. **Change the relevant boundary.** Preview available fixes or make the documented manual change. A token restriction, a data-channel rewrite, and a dependency upgrade solve different problems.
5. **Re-run and review the diff.** Check the selected rules, remaining conditions, and workflow behavior. Keep the report and exact scanner version with your review.

The [architecture guide](architecture/) explains why the engine keeps these steps separate. The [CI guide](ci-integration/) shows how to automate the repeatable parts.

## Interpret the result

A security finding can be **confirmed** or **conditional** on missing facts. An **inconclusive** finding records a place the analyzer could not decide. Quality findings cover reliability and maintainability, have no security severity, and set no exit-code bit unless `--fail-on-quality` names the rule. Invalid or unreadable inputs are reported separately; they must not be treated as successful scans.

Since **v0.4.1**, unanswered facts remain conditions; the removed `--no-assumptions` flag is no longer needed. **v0.4.2** adds required `call_paths` arrays to JSON findings and corresponding SARIF `codeFlows`. The JSON schema identifier remains `sisakulint/report/v0`, so consumers must use the schema from the matching release.

## Case library

- [GitHub Security Lab disclosures](ghsl/): public cases and results for the documented examples.
- [GitHub Advisory Database cases](advisory/): vulnerable actions, workflow patterns, and their different detection requirements.
- [Training scenarios](goat/): static checks and cases that need runtime evidence.
- [Historical triage methodology](blog/triage-dataset/): the scope and limits of a dated analysis.

An example's output applies to that input and its supplied facts. A generic hardening finding such as an unpinned action does not, by itself, establish detection of the advisory's vulnerability.

The [case-study reading guide](case-studies/) groups useful starting points by the boundary being crossed. The individual pages explain the original attack, the example's relationship to it, the current scanner result, and the remedy's scope.

## Release sources

**Verification baseline:** the current rule catalog and general reference were checked against [v0.5.0](https://github.com/gh-intel/sisakulint/tree/00fb26fdc2bb46cf0578e6d1fe40852906cd16e5). Individual features can differ between releases: version-specific changes are noted where relevant, source links are pinned, and reproduced examples identify the binary used. For your installed version, consult `sisakulint --version`, `--help`, `--registry=full`, and the matching release notes.

Reference sources include the [released README](https://github.com/gh-intel/sisakulint/blob/v0.5.0/README.md), [migration specification](https://github.com/gh-intel/sisakulint/blob/v0.5.0/MIGRATION.md), and the registry emitted by `sisakulint --registry=full`.

The [v0.4.0](https://github.com/gh-intel/sisakulint/releases/tag/v0.4.0), [v0.4.1](https://github.com/gh-intel/sisakulint/releases/tag/v0.4.1), [v0.4.2](https://github.com/gh-intel/sisakulint/releases/tag/v0.4.2), [v0.4.3](https://github.com/gh-intel/sisakulint/releases/tag/v0.4.3), [v0.4.4](https://github.com/gh-intel/sisakulint/releases/tag/v0.4.4), [v0.4.5](https://github.com/gh-intel/sisakulint/releases/tag/v0.4.5), and [v0.5.0](https://github.com/gh-intel/sisakulint/releases/tag/v0.5.0) release notes explain the changes between those versions.
