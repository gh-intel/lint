---
title: "SonarQube Scan: Windows argument bypass"
weight: 6
caseExampleLabel: "Historical fixture reproduced"
---

# GHSA-5xq9-5g24-4g6f: SonarQube Scan: Windows argument bypass

## Advisory

On Windows runners, user-controlled args passed to SonarQube Scan Action could bypass an earlier fix and execute commands. The platform and action implementation are part of this advisory’s conditions.

The [GitHub Advisory Database record](https://github.com/advisories/GHSA-5xq9-5g24-4g6f) is the source for the affected versions and publication date below. Advisory severity is separate from sisakulint finding severity.

| Field | Advisory record |
|---|---|
| CVE | CVE-2025-59844 |
| Advisory severity | high |
| Database publication | 2025-09-26 |

| Package | Affected versions | First patched version in this range |
|---|---|---|
| `SonarSource/sonarqube-scan-action` | `>= 4.0.0, < 6.0.0` | `6.0.0` |

## How the vulnerability works

Argument handling must be correct for the interpreter that actually launches the scanner. An escaping strategy suitable for a Unix shell does not establish safety for a Windows command path. This advisory concerns a bypass of an earlier remediation, which is why testing only the original payload or platform is insufficient.

Determine whether external data can reach `args`, and include the runner platform in the assessment. Upgrade to a release that covers the Windows issue, then prefer a fixed set of scanner options over an arbitrary user-supplied command fragment. A version that fixed the earlier SonarQube advisory can still fall in this advisory's affected range.

## Documentation example

The following illustrative excerpt shows the relevant conditions together: a Windows runner, an action release in the advisory's affected range, and a pull-request title flowing into the scanner's `args` input. It is **not a complete reproduction or a tested exploit**. It omits checkout, project setup, and scanner configuration; do not deploy it. No scan result is asserted for this excerpt.

```yaml
on: pull_request
jobs:
  scan:
    runs-on: windows-latest
    steps:
      - uses: SonarSource/sonarqube-scan-action@v5.3.1
        with:
          args: ${{ github.event.pull_request.title }}
```

A real workflow must also reach the affected action implementation with suitable input. The version and platform alone do not demonstrate command execution. The fix is to upgrade to v6.0.0 or later, pin the reviewed release by full commit SHA, and avoid passing arbitrary external text as scanner options.

### Historical scanner fixture (not an advisory reproduction)

The older site scanned the YAML below. It uses `@v2`, outside this advisory's listed affected range, and reads `github.event.issue.title` in a pull-request event, which does not provide that field. It is retained only to make the previously recorded static-analysis result reproducible. **It does not demonstrate the advisory's vulnerable conditions.** The report below refers exclusively to this historical fixture, not to the illustrative excerpt above.

<!-- sisakulint-case-example:start -->
```yaml
on:
  pull_request_target:

jobs:
  scan:
    runs-on: windows-latest
    steps:
      - uses: SonarSource/sonarqube-scan-action@v2
        with:
          args: ${{ github.event.issue.title }}
```
<!-- sisakulint-case-example:end -->

## Reproduced result with v0.5.0 {#reproduced-result-with-v042}

This is the recorded offline scan of the marked historical fixture immediately above, saved as `.github/workflows/example.yml` in an otherwise empty directory. No repository facts, external action files, acceptance file or network access were supplied.

```sh
sisakulint --root example-root --format json
```

| Reported kind | Certainty | Severity | Locations |
|---|---|---|---|
| [commit-sha]({{< ref "docs/rules/commit-sha.md" >}}) · `unpinned` | confirmed | high | 8:49 |
| [dangerous-triggers]({{< ref "docs/rules/dangerous-triggers.md" >}}) · `token-write` | conditional | high | 6:5 |
| [permissions]({{< ref "docs/rules/permissions.md" >}}) · `unwritten` | conditional | high | 6:5 |

Exit code: **3**. Locations are `line:column` in the displayed example. `conditional` requires an unanswered fact; `inconclusive` means the scanner did not establish whether the reported location has the vulnerability. Neither means a confirmed exploit.

The conditional results depend on these unanswered facts (JSON conditions from the report):

- `{"all":[{"eq":true,"query":{"kind":"repo.default-token-write"}},{"eq":true,"query":{"input_path":".github/workflows/example.yml","kind":"repo.pull-request-target-allowed"}}]}`
- `{"eq":true,"query":{"kind":"repo.default-token-write"}}`

### Quality results

| Reported kind | Certainty | Locations |
|---|---|---|
| [dependabot-github-actions]({{< ref "docs/rules/dependabot-github-actions.md" >}}) · `no-update-tool` | confirmed | 8:49 |

These have no security severity and set no exit-code bit in this run. The empty example directory contains no Dependabot or Renovate configuration, so update-tool findings describe that fixture, not the original project.

## Relationship to the advisory

The affected implementation is inside the SonarQube Scan Action. The historical fixture is outside the affected version range and does not model an attacker-controlled PR title; its findings are general workflow hardening results, not evidence for this CVE. An offline scan of a caller does not read that external implementation. [argument-injection]({{< ref "docs/rules/argument-injection.md" >}}), [code-injection]({{< ref "docs/rules/code-injection.md" >}}) may identify related visible patterns, but generic trigger, permission and tag findings are not detection of this advisory’s underlying defect.

The [known-vulnerable-actions]({{< ref "docs/rules/known-vulnerable-actions.md" >}}) rule is fact-dependent and is skipped by this default offline run. Use action/advisory facts or an online scan to evaluate version matches. A database match and a demonstrated exploit are different conclusions.

## Remediation

Use a release that includes the Windows fix. The earlier 5.3.1 fix for GHSA-f79p-9c5r-xg88 is not the patch for this advisory; this record names 6.0.0.

A rule appearing in a result does not imply an automatic fix is available. Consult the current rule page for its fix kinds and review requirements.

## Sources and reproducibility

- [Primary advisory](https://github.com/advisories/GHSA-5xq9-5g24-4g6f)
- [v0.5.0 README](https://github.com/gh-intel/sisakulint/blob/v0.5.0/README.md) and [migration guide](https://github.com/gh-intel/sisakulint/blob/v0.5.0/MIGRATION.md)
- [Released argument-injection implementation](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/argumentinjection.go)
- [Released code-injection implementation](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/codeinjection.go)
- [Released known-vulnerable-actions implementation](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/knownvulnerableactions.go)
- [Case-example methodology]({{< ref "docs/advisory/_index.md" >}}#reproducing-the-examples)
