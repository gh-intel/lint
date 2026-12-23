---
title: "Gradle configuration cache: secret retention"
weight: 23
---

# GHSA-h3qr-39j9-4r5v: Gradle configuration cache: secret retention

## Advisory

Gradle configuration-cache data could retain environment variables containing secrets. An Actions cache entry containing that data could then be read by an untrusted workflow. This is secret disclosure through cached content, not necessarily cache poisoning.

The [GitHub Advisory Database record](https://github.com/advisories/GHSA-h3qr-39j9-4r5v) is the source for the affected versions and publication date below. Advisory severity is separate from sisakulint finding severity.

| Field | Advisory record |
|---|---|
| CVE | CVE-2023-30853 |
| Advisory severity | high |
| Database publication | 2023-05-01 |

| Package | Affected versions | First patched version in this range |
|---|---|---|
| `gradle/gradle-build-action` | `< 2.4.2` | `2.4.2` |

## How the vulnerability works

The secret crosses a storage boundary when configuration state is serialized into the cache. A later reader need not poison or overwrite that cache to learn its contents. This is a confidentiality problem involving what the privileged run saved and which workflows can restore it.

Upgrade the Gradle action according to the advisory and review existing cache entries that may contain sensitive configuration state. Avoid caching credentials and use the action's documented protection for configuration-cache contents. A more specific cache key does not by itself encrypt the data or establish that every reader is trusted.

## Documentation example

This simplified example is retained from the site’s earlier case study. It is not a complete checkout of the affected project or an exact copy of the advisory’s proof of concept. The result below applies only to this YAML.

<!-- sisakulint-case-example:start -->
```yaml
name: Vulnerable Pattern
on:
  pull_request_target:

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
        with:
          ref: ${{ github.event.pull_request.head.sha }}

      # Vulnerable: Secrets passed to Gradle with cache writes enabled
      # Configuration cache will include API_KEY and SIGNING_KEY
      - uses: gradle/gradle-build-action@v2
        env:
          API_KEY: ${{ secrets.API_KEY }}
          SIGNING_KEY: ${{ secrets.SIGNING_KEY }}
        with:
          arguments: build
          cache-read-only: false  # Allows writing cache with secrets

      - name: Run tests
        env:
          API_KEY: ${{ secrets.API_KEY }}
        run: ./gradlew test
```
<!-- sisakulint-case-example:end -->

## Reproduced result with v0.5.0 {#reproduced-result-with-v042}

This is an offline scan of the single example above, saved as `.github/workflows/example.yml` in an otherwise empty directory. No repository facts, external action files, acceptance file or network access were supplied.

```sh
sisakulint --root example-root --format json
```

| Reported kind | Certainty | Severity | Locations |
|---|---|---|---|
| [commit-sha]({{< ref "docs/rules/commit-sha.md" >}}) · `unpinned` | confirmed | high | 9:32, 15:42 |
| [dangerous-triggers]({{< ref "docs/rules/dangerous-triggers.md" >}}) · `secrets` | conditional | high | 7:5 |
| [dangerous-triggers]({{< ref "docs/rules/dangerous-triggers.md" >}}) · `token-write` | conditional | high | 7:5 |
| [permissions]({{< ref "docs/rules/permissions.md" >}}) · `unwritten` | conditional | high | 7:5 |

Exit code: **3**. Locations are `line:column` in the displayed example. `conditional` requires an unanswered fact; `inconclusive` means the scanner did not establish whether the reported location has the vulnerability. Neither means a confirmed exploit.

The conditional results depend on these unanswered facts (JSON conditions from the report):

- `{"all":[{"eq":true,"query":{"kind":"repo.default-token-write"}},{"eq":true,"query":{"input_path":".github/workflows/example.yml","kind":"repo.pull-request-target-allowed"}}]}`
- `{"eq":true,"query":{"input_path":".github/workflows/example.yml","kind":"repo.pull-request-target-allowed"}}`
- `{"eq":true,"query":{"kind":"repo.default-token-write"}}`

### Quality results

| Reported kind | Certainty | Locations |
|---|---|---|
| [dependabot-github-actions]({{< ref "docs/rules/dependabot-github-actions.md" >}}) · `no-update-tool` | confirmed | 9:32 |

These have no security severity and set no exit-code bit in this run. The empty example directory contains no Dependabot or Renovate configuration, so update-tool findings describe that fixture, not the original project.

## Relationship to the advisory

The affected implementation is inside an action or reusable workflow. An offline scan of a caller does not read that external implementation. [cache-poisoning]({{< ref "docs/rules/cache-poisoning.md" >}}) may identify related visible patterns, but generic trigger, permission and tag findings are not detection of this advisory’s underlying defect.

The [known-vulnerable-actions]({{< ref "docs/rules/known-vulnerable-actions.md" >}}) rule is fact-dependent and is skipped by this default offline run. Use action/advisory facts or an online scan to evaluate version matches. A database match and a demonstrated exploit are different conclusions.

## Remediation

Upgrade Gradle Build Action, delete affected existing cache entries as directed by the advisory, and assess exposed secrets for rotation. Upgrading alone does not remove previously stored cache contents.

A rule appearing in a result does not imply an automatic fix is available. Consult the current rule page for its fix kinds and review requirements.

## Sources and reproducibility

- [Primary advisory](https://github.com/advisories/GHSA-h3qr-39j9-4r5v)
- [v0.5.0 README](https://github.com/gh-intel/sisakulint/blob/v0.5.0/README.md) and [migration guide](https://github.com/gh-intel/sisakulint/blob/v0.5.0/MIGRATION.md)
- [Released cache-poisoning implementation](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/cachepoisoning.go)
- [Released known-vulnerable-actions implementation](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/knownvulnerableactions.go)
- [Case-example methodology]({{< ref "docs/advisory/_index.md" >}}#reproducing-the-examples)
