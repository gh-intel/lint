+++
title = 'sisakulint'
description = 'Static analysis for GitHub Actions workflows and actions.'
+++

# sisakulint

sisakulint reads GitHub Actions workflows and action files, reports security threats and workflow quality findings, and offers fixes for supported forms. This continuously maintained documentation covers the rewritten engine introduced in **v0.4.0**. See the [documentation overview](docs/) for the reference release and version-specific changes.

Start with the [documentation](docs/), [installation guide](docs/getting-started/), or [current rule catalog](docs/rules/). Existing users should read the [v0.4 migration guide](docs/migration/): v0.4.0 introduced a rewritten engine with breaking changes to the CLI, rule IDs, configuration, reports, and exit statuses.

Local analysis is offline by default. Findings distinguish confirmed threats, conditions that depend on unanswered facts, and analysis that is inconclusive. Fixes declare their safety and side effects; a rule's availability does not mean every finding is automatically fixable.

The [GHSL](docs/ghsl/), [GHSA](docs/advisory/), and [training case](docs/goat/) pages distinguish the documented input, supplied facts, current output, and detection limits. Their examples are not a universal detection-rate benchmark.

## Source and releases

- [v0.4.2 source and README](https://github.com/gh-intel/sisakulint/tree/v0.4.2)
- [Migration specification](https://github.com/gh-intel/sisakulint/blob/v0.4.2/MIGRATION.md)
- [v0.4.0 release](https://github.com/gh-intel/sisakulint/releases/tag/v0.4.0)
- [v0.4.1 release](https://github.com/gh-intel/sisakulint/releases/tag/v0.4.1)
- [v0.4.2 release](https://github.com/gh-intel/sisakulint/releases/tag/v0.4.2)
