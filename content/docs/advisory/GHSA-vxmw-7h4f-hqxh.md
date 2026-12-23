---
title: "PyPI publish: dynamic container-action selection"
weight: 36
---

# GHSA-vxmw-7h4f-hqxh: PyPI publish: dynamic container-action selection

## Advisory

The PyPI publish composite action expanded potentially attacker-controlled expressions while selecting the repository and ref for a container action. Exploitability depends on the caller’s trigger and how those values are supplied.

The [GitHub Advisory Database record](https://github.com/advisories/GHSA-vxmw-7h4f-hqxh) is the source for the affected versions and publication date below. Advisory severity is separate from sisakulint finding severity.

| Field | Advisory record |
|---|---|
| CVE | Not assigned in the record |
| Advisory severity | low |
| Database publication | 2025-09-04 |

| Package | Affected versions | First patched version in this range |
|---|---|---|
| `pypa/gh-action-pypi-publish` | `< 1.13.0` | `1.13.0` |

## How the vulnerability works

The composite wrapper computes repository and ref information before it selects a container action. Values that look like dependency coordinates can still be interpreted by the wrapper's shell logic. The caller's trigger and input source determine whether a contributor can influence that construction.

Upgrade the wrapper and review how dynamic coordinates are formed. Separate input values from shell source, constrain the repositories and revisions the publisher may select, and keep publishing credentials in a job whose inputs have the intended trust. Pinning one outer action does not validate arbitrary coordinates it later constructs.

## Documentation example

This simplified example is retained from the site’s earlier case study. It is not a complete checkout of the affected project or an exact copy of the advisory’s proof of concept. The result below applies only to this YAML.

<!-- sisakulint-case-example:start -->
```yaml
on:
  pull_request_target:

jobs:
  publish:
    runs-on: ubuntu-latest
    steps:
      - name: Set version from ref
        run: |
          REF=${{ env.ACTION_REF || env.PR_REF || github.ref_name }}
          echo "VERSION=${REF}" >> $GITHUB_ENV
```
<!-- sisakulint-case-example:end -->

## Reproduced result with v0.5.0 {#reproduced-result-with-v042}

This is an offline scan of the single example above, saved as `.github/workflows/example.yml` in an otherwise empty directory. No repository facts, external action files, acceptance file or network access were supplied.

```sh
sisakulint --root example-root --format json
```

| Reported kind | Certainty | Severity | Locations |
|---|---|---|---|
| [code-injection]({{< ref "docs/rules/code-injection.md" >}}) · `env-unset` | inconclusive | critical | 10:19, 10:37 |
| [dangerous-triggers]({{< ref "docs/rules/dangerous-triggers.md" >}}) · `token-write` | conditional | high | 6:5 |
| [permissions]({{< ref "docs/rules/permissions.md" >}}) · `unwritten` | conditional | high | 6:5 |

Exit code: **10**. Locations are `line:column` in the displayed example. `conditional` requires an unanswered fact; `inconclusive` means the scanner did not establish whether the reported location has the vulnerability. Neither means a confirmed exploit.

The conditional results depend on these unanswered facts (JSON conditions from the report):

- `{"all":[{"eq":true,"query":{"kind":"repo.default-token-write"}},{"eq":true,"query":{"input_path":".github/workflows/example.yml","kind":"repo.pull-request-target-allowed"}}]}`
- `{"eq":true,"query":{"kind":"repo.default-token-write"}}`

## Relationship to the advisory

The affected implementation is inside an action or reusable workflow. An offline scan of a caller does not read that external implementation. [code-injection]({{< ref "docs/rules/code-injection.md" >}}), [untrusted-checkout]({{< ref "docs/rules/untrusted-checkout.md" >}}) may identify related visible patterns, but generic trigger, permission and tag findings are not detection of this advisory’s underlying defect.

The [known-vulnerable-actions]({{< ref "docs/rules/known-vulnerable-actions.md" >}}) rule is fact-dependent and is skipped by this default offline run. Use action/advisory facts or an online scan to evaluate version matches. A database match and a demonstrated exploit are different conclusions.

## Remediation

Use a patched release of the affected package listed above, then review the actual workflow and action inputs. Where attacker text is needed as data, pass it through an appropriate data interface rather than inserting it into shell or JavaScript source. Review the action’s implementation as well as the caller.

A rule appearing in a result does not imply an automatic fix is available. Consult the current rule page for its fix kinds and review requirements.

## Sources and reproducibility

- [Primary advisory](https://github.com/advisories/GHSA-vxmw-7h4f-hqxh)
- [v0.5.0 README](https://github.com/gh-intel/sisakulint/blob/v0.5.0/README.md) and [migration guide](https://github.com/gh-intel/sisakulint/blob/v0.5.0/MIGRATION.md)
- [Released code-injection implementation](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/codeinjection.go)
- [Released untrusted-checkout implementation](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/untrustedcheckout.go)
- [Released known-vulnerable-actions implementation](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/knownvulnerableactions.go)
- [Case-example methodology]({{< ref "docs/advisory/_index.md" >}}#reproducing-the-examples)
