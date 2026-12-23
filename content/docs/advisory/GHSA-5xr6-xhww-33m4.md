---
title: "Download Artifact: fork-origin confusion"
weight: 7
---

# GHSA-5xr6-xhww-33m4: Download Artifact: fork-origin confusion

## Advisory

Older dawidd6/action-download-artifact releases searched forks by default when selecting artifacts. A fork author could supply an artifact that a privileged workflow later consumed. Whether the artifact is executed, and how the download is selected, matter separately.

The [GitHub Advisory Database record](https://github.com/advisories/GHSA-5xr6-xhww-33m4) is the source for the affected versions and publication date below. Advisory severity is separate from sisakulint finding severity.

| Field | Advisory record |
|---|---|
| CVE | Not assigned in the record |
| Advisory severity | high |
| Database publication | 2024-11-25 |

| Package | Affected versions | First patched version in this range |
|---|---|---|
| `dawidd6/action-download-artifact` | `< 6` | `6` |

## How the vulnerability works

An artifact name identifies a requested object, not the trustworthiness of its producer. When a downloader searches forks, an attacker can create a matching object in a different trust domain. The critical transition occurs when a privileged consumer treats the returned bytes as build output it can execute, publish or use to make an authorization decision.

An upgrade addresses the action's selection behavior. The caller still needs to constrain the repository, workflow, run and commit it accepts, and to decide whether an artifact from a pull request is suitable for that use. A successful upstream run does not make all of its artifacts trusted. See the separate extraction-path issue below in [GHSA-cxww-7g56-2vh6]({{< ref "docs/advisory/GHSA-cxww-7g56-2vh6.md" >}}).

## Documentation example

This simplified example is retained from the site’s earlier case study. It is not a complete checkout of the affected project or an exact copy of the advisory’s proof of concept. The result below applies only to this YAML.

<!-- sisakulint-case-example:start -->
```yaml
name: Vulnerable Pattern
on:
  pull_request_target:

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4

      # Vulnerable: allow_forks defaults to true
      # Attacker can upload malicious artifact from fork
      - uses: dawidd6/action-download-artifact@v5
        with:
          workflow: build.yml
          name: dist
          path: ./dist

      - name: Execute downloaded code
        run: |
          chmod +x ./dist/deploy.sh
          ./dist/deploy.sh
        env:
          DEPLOY_TOKEN: ${{ secrets.DEPLOY_TOKEN }}
```
<!-- sisakulint-case-example:end -->

## Reproduced result with v0.5.0 {#reproduced-result-with-v042}

This is an offline scan of the single example above, saved as `.github/workflows/example.yml` in an otherwise empty directory. No repository facts, external action files, acceptance file or network access were supplied.

```sh
sisakulint --root example-root --format json
```

| Reported kind | Certainty | Severity | Locations |
|---|---|---|---|
| [artifact-poisoning]({{< ref "docs/rules/artifact-poisoning.md" >}}) · `executed` | conditional | critical | 13:15 |
| [commit-sha]({{< ref "docs/rules/commit-sha.md" >}}) · `unpinned` | confirmed | high | 9:32, 13:48 |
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

[artifact-poisoning]({{< ref "docs/rules/artifact-poisoning.md" >}}) examines artifact selection and subsequent use within its supported forms. The example reports the `executed` kind: the later `Execute downloaded code` step runs a file of the artifact, so the result is conditional only on `repo.default-token-write` and `repo.pull-request-target-allowed`. The `download` kind, for an artifact taken into the workspace, is the one conditional on the `download.executed` fact about how the artifact is used. A separate advisory/version match may be possible with supplied facts.

The [known-vulnerable-actions]({{< ref "docs/rules/known-vulnerable-actions.md" >}}) rule is fact-dependent and is skipped by this default offline run. Use action/advisory facts or an online scan to evaluate version matches. A database match and a demonstrated exploit are different conclusions.

## Remediation

Upgrade to the patched release. If upgrading is not possible, the advisory specifies allow_forks: false. Bind the download to the intended repository, run and artifact, and inspect how the downloaded content is subsequently used.

A rule appearing in a result does not imply an automatic fix is available. Consult the current rule page for its fix kinds and review requirements.

## Sources and reproducibility

- [Primary advisory](https://github.com/advisories/GHSA-5xr6-xhww-33m4)
- [v0.5.0 README](https://github.com/gh-intel/sisakulint/blob/v0.5.0/README.md) and [migration guide](https://github.com/gh-intel/sisakulint/blob/v0.5.0/MIGRATION.md)
- [Released artifact-poisoning implementation](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/artifactpoisoning.go)
- [Released known-vulnerable-actions implementation](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/knownvulnerableactions.go)
- [Case-example methodology]({{< ref "docs/advisory/_index.md" >}}#reproducing-the-examples)
