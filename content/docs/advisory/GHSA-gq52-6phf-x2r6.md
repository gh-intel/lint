---
title: "Branch Names: eval and downstream outputs"
weight: 22
---

# GHSA-gq52-6phf-x2r6: Branch Names: eval and downstream outputs

## Advisory

branch-names used an eval-based unescaping step and exposed branch-related outputs that downstream workflows could evaluate as shell source. Escaping inside a producer does not make every later interpolation safe.

The [GitHub Advisory Database record](https://github.com/advisories/GHSA-gq52-6phf-x2r6) is the source for the affected versions and publication date below. Advisory severity is separate from sisakulint finding severity.

| Field | Advisory record |
|---|---|
| CVE | CVE-2025-54416 |
| Advisory severity | critical |
| Database publication | 2025-07-25 |

| Package | Affected versions | First patched version in this range |
|---|---|---|
| `tj-actions/branch-names` | `<= 8.2.1` | `9.0.0` |

## How the vulnerability works

An `eval`-based unescaping step introduces another parse of text that originated as a branch name. Separately, a caller can create its own evaluation step by inserting the resulting output into `run`. Fixing one stage does not automatically fix the other.

Upgrade the producer, remove evaluation from the data path, and inspect output consumers in the actual calling workflows. A branch value can be valid for Git while containing characters that are meaningful to a shell. Treat it as an opaque identifier until an operation needs a narrower, explicitly checked format.

## Documentation example

This simplified example is retained from the site’s earlier case study. It is not a complete checkout of the affected project or an exact copy of the advisory’s proof of concept. The result below applies only to this YAML.

<!-- sisakulint-case-example:start -->
```yaml
on:
  pull_request_target:
    types: [opened, synchronize]

jobs:
  process-branch:
    runs-on: ubuntu-latest
    steps:
      - name: Get branch names
        id: branch-names
        run: |
          BASE_REF="${{ github.base_ref }}"
          HEAD_REF="${{ github.head_ref }}"

          # Vulnerable: eval printf with unsanitized input
          echo "base_ref_branch=$(eval printf "%s" "$BASE_REF")" >> "$GITHUB_OUTPUT"
          echo "head_ref_branch=$(eval printf "%s" "$HEAD_REF")" >> "$GITHUB_OUTPUT"
```
<!-- sisakulint-case-example:end -->

## Reproduced result with v0.5.0 {#reproduced-result-with-v042}

This is an offline scan of the single example above, saved as `.github/workflows/example.yml` in an otherwise empty directory. No repository facts, external action files, acceptance file or network access were supplied.

```sh
sisakulint --root example-root --format json
```

| Reported kind | Certainty | Severity | Locations |
|---|---|---|---|
| [code-injection]({{< ref "docs/rules/code-injection.md" >}}) · `controlled` | conditional | critical | 13:25 |
| [dangerous-triggers]({{< ref "docs/rules/dangerous-triggers.md" >}}) · `token-write` | conditional | high | 7:5 |
| [permissions]({{< ref "docs/rules/permissions.md" >}}) · `unwritten` | conditional | high | 7:5 |

Exit code: **2**. Locations are `line:column` in the displayed example. `conditional` requires an unanswered fact; `inconclusive` means the scanner did not establish whether the reported location has the vulnerability. Neither means a confirmed exploit.

The conditional results depend on these unanswered facts (JSON conditions from the report):

- `{"all":[{"eq":true,"query":{"kind":"repo.default-token-write"}},{"eq":true,"query":{"input_path":".github/workflows/example.yml","kind":"repo.pull-request-target-allowed"}}]}`
- `{"eq":true,"query":{"input_path":".github/workflows/example.yml","kind":"repo.pull-request-target-allowed"}}`
- `{"eq":true,"query":{"kind":"repo.default-token-write"}}`

## Relationship to the advisory

[code-injection]({{< ref "docs/rules/code-injection.md" >}}) reports direct source interpolation it can analyze. An unknown third-party action output can instead be inconclusive (the `step-output-remote-action` form). The scanner must not be described as proving every producer-to-consumer taint path.

The [known-vulnerable-actions]({{< ref "docs/rules/known-vulnerable-actions.md" >}}) rule is fact-dependent and is skipped by this default offline run. Use action/advisory facts or an online scan to evaluate version matches. A database match and a demonstrated exploit are different conclusions.

## Remediation

Follow the advisory’s patched-version guidance and inspect downstream uses of branch outputs. Do not use eval or insert an output into generated shell source.

A rule appearing in a result does not imply an automatic fix is available. Consult the current rule page for its fix kinds and review requirements.

## Sources and reproducibility

- [Primary advisory](https://github.com/advisories/GHSA-gq52-6phf-x2r6)
- [v0.5.0 README](https://github.com/gh-intel/sisakulint/blob/v0.5.0/README.md) and [migration guide](https://github.com/gh-intel/sisakulint/blob/v0.5.0/MIGRATION.md)
- [Released code-injection implementation](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/codeinjection.go)
- [Released known-vulnerable-actions implementation](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/knownvulnerableactions.go)
- [Case-example methodology]({{< ref "docs/advisory/_index.md" >}}#reproducing-the-examples)
