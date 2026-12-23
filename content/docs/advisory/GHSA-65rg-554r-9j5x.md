---
title: "Lychee Action: version-input injection"
weight: 9
---

# GHSA-65rg-554r-9j5x: Lychee Action: version-input injection

## Advisory

An input named lycheeVersion was inserted into the lychee-setup portion of the composite action as executable shell text. If an attacker can influence that input, the action can run the attacker’s command.

The [GitHub Advisory Database record](https://github.com/advisories/GHSA-65rg-554r-9j5x) is the source for the affected versions and publication date below. Advisory severity is separate from sisakulint finding severity.

| Field | Advisory record |
|---|---|
| CVE | CVE-2024-48908 |
| Advisory severity | medium |
| Database publication | 2025-08-28 |

| Package | Affected versions | First patched version in this range |
|---|---|---|
| `lycheeverse/lychee-action` | `< 2.0.2` | `2.0.2` |

## How the vulnerability works

A version selector should describe which tool release to install. When the composite action substitutes `lycheeVersion` into `run`, the value can instead alter the installer program itself. A caller that forwards pull request metadata or another untrusted value into that input creates the source-to-sink path; a constant version in the caller is a different case.

Upgrade the composite action and inspect how versions are selected. An explicit allowed version format helps preserve the input's intended meaning, while an environment or argument interface prevents it from becoming shell source. Neither step authorizes an arbitrary download URL or proves the downloaded release trustworthy.

## Documentation example

This simplified example is retained from the site’s earlier case study. It is not a complete checkout of the affected project or an exact copy of the advisory’s proof of concept. The result below applies only to this YAML.

<!-- sisakulint-case-example:start -->
```yaml
on:
  pull_request:
    types: [opened, synchronize]

jobs:
  link-check:
    runs-on: ubuntu-latest

    steps:
      - name: Link Checker
        uses: lycheeverse/lychee-action@v1.9.0
        with:
          # Attacker can inject: $(printenv >> $GITHUB_STEP_SUMMARY && echo "v0.16.1")
          lycheeVersion: ${{ github.event.inputs.lycheeVersion || 'v0.16.1' }}
          args: '--verbose --no-progress .'
```
<!-- sisakulint-case-example:end -->

## Reproduced result with v0.5.0 {#reproduced-result-with-v042}

This is an offline scan of the single example above, saved as `.github/workflows/example.yml` in an otherwise empty directory. No repository facts, external action files, acceptance file or network access were supplied.

```sh
sisakulint --root example-root --format json
```

| Reported kind | Certainty | Severity | Locations |
|---|---|---|---|
| [commit-sha]({{< ref "docs/rules/commit-sha.md" >}}) · `unpinned` | confirmed | high | 11:41 |
| [permissions]({{< ref "docs/rules/permissions.md" >}}) · `unwritten` | conditional | high | 7:5 |

Exit code: **3**. Locations are `line:column` in the displayed example. `conditional` requires an unanswered fact; `inconclusive` means the scanner did not establish whether the reported location has the vulnerability. Neither means a confirmed exploit.

The conditional results depend on these unanswered facts (JSON conditions from the report):

- `{"eq":true,"query":{"kind":"repo.default-token-write"}}`

### Quality results

| Reported kind | Certainty | Locations |
|---|---|---|
| [dependabot-github-actions]({{< ref "docs/rules/dependabot-github-actions.md" >}}) · `no-update-tool` | confirmed | 11:41 |

These have no security severity and set no exit-code bit in this run. The empty example directory contains no Dependabot or Renovate configuration, so update-tool findings describe that fixture, not the original project.

## Relationship to the advisory

The affected implementation is inside an action or reusable workflow. An offline scan of a caller does not read that external implementation. [code-injection]({{< ref "docs/rules/code-injection.md" >}}) may identify related visible patterns, but generic trigger, permission and tag findings are not detection of this advisory’s underlying defect.

The [known-vulnerable-actions]({{< ref "docs/rules/known-vulnerable-actions.md" >}}) rule is fact-dependent and is skipped by this default offline run. Use action/advisory facts or an online scan to evaluate version matches. A database match and a demonstrated exploit are different conclusions.

## Remediation

Use a patched release of the affected package listed above, then review the actual workflow and action inputs. Where attacker text is needed as data, pass it through an appropriate data interface rather than inserting it into shell or JavaScript source. Review the action’s implementation as well as the caller.

A rule appearing in a result does not imply an automatic fix is available. Consult the current rule page for its fix kinds and review requirements.

## Sources and reproducibility

- [Primary advisory](https://github.com/advisories/GHSA-65rg-554r-9j5x)
- [v0.5.0 README](https://github.com/gh-intel/sisakulint/blob/v0.5.0/README.md) and [migration guide](https://github.com/gh-intel/sisakulint/blob/v0.5.0/MIGRATION.md)
- [Released code-injection implementation](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/codeinjection.go)
- [Released known-vulnerable-actions implementation](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/knownvulnerableactions.go)
- [Case-example methodology]({{< ref "docs/advisory/_index.md" >}}#reproducing-the-examples)
