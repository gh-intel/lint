---
title: "Steam Workshop deploy: Git metadata disclosure"
weight: 37
---

# GHSA-x6gv-2rvh-qmp6: Steam Workshop deploy: Git metadata disclosure

## Advisory

steam-workshop-deploy could package a .git directory along with deployment content. Repository metadata and credentials stored in that directory could be exposed, including longer-lived tokens supplied by a workflow.

The [GitHub Advisory Database record](https://github.com/advisories/GHSA-x6gv-2rvh-qmp6) is the source for the affected versions and publication date below. Advisory severity is separate from sisakulint finding severity.

| Field | Advisory record |
|---|---|
| CVE | Not assigned in the record |
| Advisory severity | critical |
| Database publication | 2025-08-13 |

| Package | Affected versions | First patched version in this range |
|---|---|---|
| `m00nl1ght-dev/steam-workshop-deploy` | `< 4` | `4` |
| `BoldestDungeon/steam-workshop-deploy` | `< 2.0.0` | `2.0.0` |

## How the vulnerability works

Deployment packaging is a file-selection operation. If it includes `.git`, it can copy both repository metadata and credentials persisted by checkout. That disclosure is different from a malicious command: a legitimate upload can deliver sensitive files because the selected directory is too broad.

Upgrade the deployment action and explicitly define the files that should leave the runner. Avoid persisting checkout credentials when later Git operations do not need them, but also inspect package contents; excluding a token does not make all repository metadata appropriate for distribution. Longer-lived supplied tokens need separate exposure review.

## Documentation example

This simplified example is retained from the site’s earlier case study. It is not a complete checkout of the affected project or an exact copy of the advisory’s proof of concept. The result below applies only to this YAML.

<!-- sisakulint-case-example:start -->
```yaml
name: Vulnerable Pattern
on:
  push:
    branches: [main]

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      # Vulnerable: Default checkout persists credentials
      # .git/config will contain credential helper with GITHUB_TOKEN
      - uses: actions/checkout@v4
        # persist-credentials: true (default)

      - name: Build mod
        run: |
          npm install
          npm run build

      # Vulnerable: Deploys entire workspace including .git
      # .git/config with credentials is uploaded to Steam Workshop
      - uses: BoldestDungeon/steam-workshop-deploy@v1
        with:
          username: ${{ secrets.STEAM_USERNAME }}
          password: ${{ secrets.STEAM_PASSWORD }}
          app_id: '123456'
          workshop_id: '789012'
          path: .  # Uploads everything including .git
```
<!-- sisakulint-case-example:end -->

## Reproduced result with v0.5.0 {#reproduced-result-with-v042}

This is an offline scan of the single example above, saved as `.github/workflows/example.yml` in an otherwise empty directory. No repository facts, external action files, acceptance file or network access were supplied.

```sh
sisakulint --root example-root --format json
```

| Reported kind | Certainty | Severity | Locations |
|---|---|---|---|
| [commit-sha]({{< ref "docs/rules/commit-sha.md" >}}) · `unpinned` | confirmed | high | 12:32, 22:52 |
| [permissions]({{< ref "docs/rules/permissions.md" >}}) · `unwritten` | conditional | high | 8:5 |

Exit code: **3**. Locations are `line:column` in the displayed example. `conditional` requires an unanswered fact; `inconclusive` means the scanner did not establish whether the reported location has the vulnerability. Neither means a confirmed exploit.

The conditional results depend on these unanswered facts (JSON conditions from the report):

- `{"eq":true,"query":{"kind":"repo.default-token-write"}}`

### Quality results

| Reported kind | Certainty | Locations |
|---|---|---|
| [dependabot-github-actions]({{< ref "docs/rules/dependabot-github-actions.md" >}}) · `no-update-tool` | confirmed | 12:32 |

These have no security severity and set no exit-code bit in this run. The empty example directory contains no Dependabot or Renovate configuration, so update-tool findings describe that fixture, not the original project.

## Relationship to the advisory

The affected implementation is inside an action or reusable workflow. An offline scan of a caller does not read that external implementation. [artipacked]({{< ref "docs/rules/artipacked.md" >}}), [secrets-in-artifacts]({{< ref "docs/rules/secrets-in-artifacts.md" >}}) may identify related visible patterns, but generic trigger, permission and tag findings are not detection of this advisory’s underlying defect.

The [known-vulnerable-actions]({{< ref "docs/rules/known-vulnerable-actions.md" >}}) rule is fact-dependent and is skipped by this default offline run. Use action/advisory facts or an online scan to evaluate version matches. A database match and a demonstrated exploit are different conclusions.

## Remediation

Upgrade the matching action package, inspect the actual packaged paths and exclude repository metadata and credentials. Revoke credentials that were already published; persist-credentials: false alone does not remove a pre-existing .git directory or other credential files.

A rule appearing in a result does not imply an automatic fix is available. Consult the current rule page for its fix kinds and review requirements.

## Sources and reproducibility

- [Primary advisory](https://github.com/advisories/GHSA-x6gv-2rvh-qmp6)
- [v0.5.0 README](https://github.com/gh-intel/sisakulint/blob/v0.5.0/README.md) and [migration guide](https://github.com/gh-intel/sisakulint/blob/v0.5.0/MIGRATION.md)
- [Released artipacked implementation](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/artipacked.go)
- [Released secrets-in-artifacts implementation](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/secretsinartifacts.go)
- [Released known-vulnerable-actions implementation](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/knownvulnerableactions.go)
- [Case-example methodology]({{< ref "docs/advisory/_index.md" >}}#reproducing-the-examples)
