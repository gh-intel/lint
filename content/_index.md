+++
title = 'sisakulint'
description = 'Static analysis for GitHub Actions workflows and actions.'
+++

# sisakulint

sisakulint reads GitHub Actions workflows and action files, reports security threats and workflow quality findings, and offers fixes for supported forms. This continuously maintained documentation covers the rewritten engine introduced in **v0.4.0**. See the [documentation overview](docs/) for the reference release and version-specific changes.

Start with the [documentation](docs/) and [installation guide](docs/getting-started/). The [architecture guide](docs/architecture/) explains the workflow model, shared analysis, facts, threat model, and fix validation. The [rule catalog](docs/rules/) groups tutorials by the trust boundary being reviewed, with YAML examples and remediation before the detailed rule contract.

The [CI integration guide](docs/ci-integration/) shows how to pin the scanner and retain reports after a failed check. Existing users should read the [v0.4 migration guide](docs/migration/): v0.4.0 introduced a rewritten engine with breaking changes to the CLI, rule IDs, configuration, reports, and exit statuses.

Local analysis is offline by default. Findings distinguish confirmed threats, conditions that depend on unanswered facts, and analysis that is inconclusive. Fixes declare their side effects, and you choose which fix kinds to write; a rule's availability does not mean every finding is automatically fixable.

The [case-study guide](docs/case-studies/) connects the [GHSL](docs/ghsl/), [GHSA](docs/advisory/), and [training case](docs/goat/) collections. Each page separates the original attack, a documented example, measured output, and repair. [Coverage and evaluation](docs/coverage/) explains how to assess those results, relate the rules to OWASP CI/CD risks, and combine complementary tools.

## Source and releases

- [v0.5.0 source and README](https://github.com/gh-intel/sisakulint/tree/v0.5.0)
- [Migration specification](https://github.com/gh-intel/sisakulint/blob/v0.5.0/MIGRATION.md)
- [v0.4.0 release](https://github.com/gh-intel/sisakulint/releases/tag/v0.4.0)
- [v0.4.1 release](https://github.com/gh-intel/sisakulint/releases/tag/v0.4.1)
- [v0.4.2 release](https://github.com/gh-intel/sisakulint/releases/tag/v0.4.2)
- [v0.4.3 release](https://github.com/gh-intel/sisakulint/releases/tag/v0.4.3)
- [v0.4.4 release](https://github.com/gh-intel/sisakulint/releases/tag/v0.4.4)
- [v0.4.5 release](https://github.com/gh-intel/sisakulint/releases/tag/v0.4.5)
- [v0.5.0 release](https://github.com/gh-intel/sisakulint/releases/tag/v0.5.0)
