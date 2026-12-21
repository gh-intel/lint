---
title: "GitHub Security Advisories"
weight: 20
bookCollapseSection: true
---

# GitHub Security Advisory Case Studies

These **38 selected advisory records** explain distinct vulnerabilities and how sisakulint behaves on the site’s illustrative examples. They are not an exhaustive inventory of the GitHub Actions ecosystem. **31 examples are complete workflows and were reproduced; seven are fragments and were not run.**

## Choose a technical question

| What you want to understand | Start here | Boundary to inspect |
|---|---|---|
| Why quoting an expression is insufficient | [OZI publish]({{< ref "GHSA-2487-9f55-2vg9.md" >}}), [Branch Names]({{< ref "GHSA-8v8w-v8xg-79rf.md" >}}) | Expression replacement before shell parsing |
| Why a producer's escaping is not a consumer guarantee | [Changed Files]({{< ref "GHSA-mcph-m25j-8j63.md" >}}), [Verify Changed Files]({{< ref "GHSA-ghm2-rq8q-wrhc.md" >}}) | Filename representation and later interpretation |
| What an outer action pin leaves open | [Reviewdog incident]({{< ref "GHSA-qmg3-hpqr-gqvc.md" >}}), [Changed Files incident]({{< ref "GHSA-mrrh-fwg8-r2c3.md" >}}) | Dependency identity and historical resolution |
| How secrets leak without an explicit workflow echo | [Vault multiline masking]({{< ref "GHSA-4mgv-m5cm-f9h7.md" >}}), [SteamCMD cleanup]({{< ref "GHSA-c5qx-p38x-qf5w.md" >}}), [Gradle cache]({{< ref "GHSA-h3qr-39j9-4r5v.md" >}}) | Logs, post-job code and persisted state |
| Why artifact trust needs more than a name | [Fork-origin selection]({{< ref "GHSA-5xr6-xhww-33m4.md" >}}), [Path traversal]({{< ref "GHSA-cxww-7g56-2vh6.md" >}}) | Producer identity and extraction paths |
| Where workflow analysis stops | [Runner Docker encoding]({{< ref "GHSA-2c6m-6gqh-6qg3.md" >}}), [OpenEXR parser]({{< ref "GHSA-99jg-r3f4-rpxj.md" >}}) | Runner implementation and application memory safety |

Each case first explains the failure mechanism, then identifies the exact input scanned and its measured result. Read those two parts together: the historical exploit and the documentation fixture are often different programs. The [coverage guide]({{< ref "docs/coverage.md" >}}) explains how to turn such examples into a defensible evaluation.

## Case index

| Case | Subject | Example status |
|---|---|---|
| [GHSA-2487-9f55-2vg9]({{< ref "GHSA-2487-9f55-2vg9.md" >}}) | OZI-Project/publish | Offline example reproduced |
| [GHSA-26wh-cc3r-w6pj]({{< ref "GHSA-26wh-cc3r-w6pj.md" >}}) | canonical/get-workflow-version-action | Offline example reproduced |
| [GHSA-2c6m-6gqh-6qg3]({{< ref "GHSA-2c6m-6gqh-6qg3.md" >}}) | actions/runner | Fragment; not run |
| [GHSA-4mgv-m5cm-f9h7]({{< ref "GHSA-4mgv-m5cm-f9h7.md" >}}) | hashicorp/vault-action | Offline example reproduced |
| [GHSA-4xqx-pqpj-9fqw]({{< ref "GHSA-4xqx-pqpj-9fqw.md" >}}) | atlassian/gajira-create | Offline example reproduced |
| [GHSA-5xq9-5g24-4g6f]({{< ref "GHSA-5xq9-5g24-4g6f.md" >}}) | SonarSource/sonarqube-scan-action | Historical fixture reproduced; corrected excerpt not run |
| [GHSA-5xr6-xhww-33m4]({{< ref "GHSA-5xr6-xhww-33m4.md" >}}) | dawidd6/action-download-artifact | Offline example reproduced |
| [GHSA-634p-93h9-92vh]({{< ref "GHSA-634p-93h9-92vh.md" >}}) | some-natalie/ghas-to-csv | Fragment; not run |
| [GHSA-65rg-554r-9j5x]({{< ref "GHSA-65rg-554r-9j5x.md" >}}) | lycheeverse/lychee-action | Offline example reproduced |
| [GHSA-6q4m-7476-932w]({{< ref "GHSA-6q4m-7476-932w.md" >}}) | rlespinasse/github-slug-action | Offline example reproduced |
| [GHSA-7f32-hm4h-w77q]({{< ref "GHSA-7f32-hm4h-w77q.md" >}}) | rlespinasse/github-slug-action | Offline example reproduced |
| [GHSA-7x29-qqmq-v6qc]({{< ref "GHSA-7x29-qqmq-v6qc.md" >}}) | ultralytics/actions | Offline example reproduced |
| [GHSA-8v8w-v8xg-79rf]({{< ref "GHSA-8v8w-v8xg-79rf.md" >}}) | tj-actions/branch-names | Offline example reproduced |
| [GHSA-99jg-r3f4-rpxj]({{< ref "GHSA-99jg-r3f4-rpxj.md" >}}) | afichet/openexr-viewer | Fragment; not run |
| [GHSA-c5qx-p38x-qf5w]({{< ref "GHSA-c5qx-p38x-qf5w.md" >}}) | RageAgainstThePixel/setup-steamcmd | Offline example reproduced |
| [GHSA-cxww-7g56-2vh6]({{< ref "GHSA-cxww-7g56-2vh6.md" >}}) | actions/download-artifact | Offline example reproduced |
| [GHSA-f79p-9c5r-xg88]({{< ref "GHSA-f79p-9c5r-xg88.md" >}}) | SonarSource/sonarqube-scan-action | Offline example reproduced |
| [GHSA-f9qj-7gh3-mhj4]({{< ref "GHSA-f9qj-7gh3-mhj4.md" >}}) | kartverket/github-workflows | Offline example reproduced |
| [GHSA-g85v-wf27-67xc]({{< ref "GHSA-g85v-wf27-67xc.md" >}}) | step-security/harden-runner | Fragment; not run |
| [GHSA-g86g-chm8-7r2p]({{< ref "GHSA-g86g-chm8-7r2p.md" >}}) | check-spelling/check-spelling | Offline example reproduced |
| [GHSA-ghm2-rq8q-wrhc]({{< ref "GHSA-ghm2-rq8q-wrhc.md" >}}) | tj-actions/verify-changed-files | Offline example reproduced |
| [GHSA-gq52-6phf-x2r6]({{< ref "GHSA-gq52-6phf-x2r6.md" >}}) | tj-actions/branch-names | Offline example reproduced |
| [GHSA-h3qr-39j9-4r5v]({{< ref "GHSA-h3qr-39j9-4r5v.md" >}}) | gradle/gradle-build-action | Offline example reproduced |
| [GHSA-hw6r-g8gj-2987]({{< ref "GHSA-hw6r-g8gj-2987.md" >}}) | https://github.com/pytorch/pytorch/.github/actions/filter-test-configs | Offline example reproduced |
| [GHSA-m32f-fjw2-37v3]({{< ref "GHSA-m32f-fjw2-37v3.md" >}}) | bullfrogsec/bullfrog | Fragment; not run |
| [GHSA-mcph-m25j-8j63]({{< ref "GHSA-mcph-m25j-8j63.md" >}}) | tj-actions/changed-files | Offline example reproduced |
| [GHSA-mj96-mh85-r574]({{< ref "GHSA-mj96-mh85-r574.md" >}}) | buildalon/setup-steamcmd | Offline example reproduced |
| [GHSA-mrrh-fwg8-r2c3]({{< ref "GHSA-mrrh-fwg8-r2c3.md" >}}) | tj-actions/changed-files | Offline example reproduced |
| [GHSA-mxr3-8whj-j74r]({{< ref "GHSA-mxr3-8whj-j74r.md" >}}) | step-security/harden-runner | Fragment; not run |
| [GHSA-p756-rfxh-x63h]({{< ref "GHSA-p756-rfxh-x63h.md" >}}) | Azure/setup-kubectl | Fragment; not run |
| [GHSA-phf6-hm3h-x8qp]({{< ref "GHSA-phf6-hm3h-x8qp.md" >}}) | broadinstitute/cromwell | Offline example reproduced |
| [GHSA-pwf7-47c3-mfhx]({{< ref "GHSA-pwf7-47c3-mfhx.md" >}}) | j178/prek-action | Offline example reproduced |
| [GHSA-qmg3-hpqr-gqvc]({{< ref "GHSA-qmg3-hpqr-gqvc.md" >}}) | reviewdog/action-setup | Offline example reproduced |
| [GHSA-rg3q-prf8-qxmp]({{< ref "GHSA-rg3q-prf8-qxmp.md" >}}) | embano1/wip | Offline example reproduced |
| [GHSA-vqf5-2xx6-9wfm]({{< ref "GHSA-vqf5-2xx6-9wfm.md" >}}) | github/codeql-action | Offline example reproduced |
| [GHSA-vxmw-7h4f-hqxh]({{< ref "GHSA-vxmw-7h4f-hqxh.md" >}}) | pypa/gh-action-pypi-publish | Offline example reproduced |
| [GHSA-x6gv-2rvh-qmp6]({{< ref "GHSA-x6gv-2rvh-qmp6.md" >}}) | m00nl1ght-dev/steam-workshop-deploy, BoldestDungeon/steam-workshop-deploy | Offline example reproduced |
| [GHSA-xj87-mqvh-88w2]({{< ref "GHSA-xj87-mqvh-88w2.md" >}}) | fish-shop/syntax-check | Offline example reproduced |

## Reproducing the examples

The recorded engine is the official **sisakulint v0.4.5** binary, commit `7bcc7c6732dbd58a6e7668bae15f4cbd02eaa0d3`. Each complete example is saved as `.github/workflows/example.yml` in a new, otherwise empty directory and scanned with:

```sh
sisakulint --root example-root --format json
```

The run uses default rules, no supplied facts or acceptances, and no `--online`. It never executes the workflow. External actions and reusable workflow definitions are therefore not fetched. Repository settings remain unknown unless the scanner can read them from the input; do not treat conditional results as confirmed facts about the original project.

From the documentation repository, reproduce all **51 complete examples** in the GHSA and GHSL sections with:

```sh
python3 scripts/check-case-examples.py --binary /path/to/sisakulint
```

The script checks the binary version and commit, the SHA-256 of every displayed example, and the actual result against `data/case-example-results.json`. Seven fragments are explicitly not run. The manifest also records the separate GOAT repository scan.

### Reading a result

- **confirmed**: the rule found its supported pattern under the available inputs and facts. It is not proof of successful exploitation of the historical project.
- **conditional**: the result depends on an unanswered fact, shown on the case page.
- **inconclusive**: the scanner identified a location it could not decide. This is not a confirmed detection or a clean result.
- **quality findings**: maintenance or correctness observations, with no security severity and no exit-code bit.

The default offline run skips fact-dependent rules such as `known-vulnerable-actions`. A generic `permissions`, `commit-sha` or trigger finding does not demonstrate the advisory's root cause. Counting those as detected advisories would produce a misleading percentage. See the [CLI reference]({{< ref "docs/cli.md" >}}) and [released migration guide](https://github.com/gh-intel/sisakulint/blob/v0.4.5/MIGRATION.md) for exit codes and rule-selection behavior.

### Fixes

Use `sisakulint --fix=review --dry-run` to preview the fixes the scanner actually offers. v0.4.5 classifies no fix kind as safe, so `--fix --dry-run` previews nothing. There is no guarantee that a case has an automatic fix. Re-run analysis after reviewing the change and verify the complete workflow and its repository settings.
