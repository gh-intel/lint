---
title: "Documentation"
weight: 1
bookFlatSection: true
---

# sisakulint documentation

This is the continuously maintained documentation for sisakulint's rewritten engine, introduced in **v0.4.0**. The upstream migration guide calls this implementation the **v1 linter**; that name does not mean a v1.0.0 release. This site follows the current released implementation rather than maintaining a separate manual for each patch release.

## Start here

| Guide | What you can do |
| --- | --- |
| [Getting started](getting-started/) | Install the binary, check its version, and run the first scan. |
| [CLI and output](cli/) | Select inputs and rules, interpret exit statuses, write JSON/SARIF, and preview fixes. |
| [Configuration and facts](configuration/) | Load an explicit configuration, answer missing facts, and understand online analysis. |
| [Migrating to v0.4](migration/) | Update old flags, configuration, integrations, and report consumers. |
| [Rule catalog](rules/) | Read the current detection conditions, fix safety, defaults, and limits of each rule. |

## Interpret the result

A security finding can be **confirmed** or **conditional** on missing facts. An **inconclusive** finding records a place the analyzer could not decide. Quality findings cover reliability and maintainability, have no security severity, and set no exit-code bit. Invalid or unreadable inputs are reported separately; they must not be treated as successful scans.

Since **v0.4.1**, unanswered facts remain conditions; the removed `--no-assumptions` flag is no longer needed. **v0.4.2** adds required `call_paths` arrays to JSON findings and corresponding SARIF `codeFlows`. The JSON schema identifier remains `sisakulint/report/v0`, so consumers must use the schema from the matching release.

## Case library

- [GitHub Security Lab disclosures](ghsl/): public cases and results for the documented examples.
- [GitHub Advisory Database cases](advisory/): vulnerable actions, workflow patterns, and their different detection requirements.
- [Training scenarios](goat/): static checks and cases that need runtime evidence.
- [Historical triage methodology](blog/triage-dataset/): the scope and limits of a dated analysis.

An example's output applies to that input and its supplied facts. A generic hardening finding such as an unpinned action does not, by itself, establish detection of the advisory's vulnerability.

## Release sources

**Verification baseline:** the current rule catalog and general reference were checked against [v0.4.2](https://github.com/gh-intel/sisakulint/tree/3e8edc7b3716ce532a42f67b4d05ed3aafcab5e8). Individual features can differ between releases: version-specific changes are noted where relevant, source links are pinned, and reproduced examples identify the binary used. For your installed version, consult `sisakulint --version`, `--help`, `--registry=full`, and the matching release notes.

Reference sources include the [released README](https://github.com/gh-intel/sisakulint/blob/v0.4.2/README.md), [migration specification](https://github.com/gh-intel/sisakulint/blob/v0.4.2/MIGRATION.md), and the registry emitted by `sisakulint --registry=full`.

The [v0.4.0](https://github.com/gh-intel/sisakulint/releases/tag/v0.4.0), [v0.4.1](https://github.com/gh-intel/sisakulint/releases/tag/v0.4.1), and [v0.4.2](https://github.com/gh-intel/sisakulint/releases/tag/v0.4.2) release notes explain the changes between those versions.
