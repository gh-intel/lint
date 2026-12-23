---
title: "Branch Names: escaping after interpolation"
weight: 13
---

# GHSA-8v8w-v8xg-79rf: Branch Names: escaping after interpolation

## Advisory

tj-actions/branch-names interpolated branch-name contexts into shell source inside its composite action. Calling printf to escape the value after interpolation is too late: the shell has already parsed the inserted text.

The [GitHub Advisory Database record](https://github.com/advisories/GHSA-8v8w-v8xg-79rf) is the source for the affected versions and publication date below. Advisory severity is separate from sisakulint finding severity.

| Field | Advisory record |
|---|---|
| CVE | CVE-2023-49291 |
| Advisory severity | critical |
| Database publication | 2023-12-05 |

| Package | Affected versions | First patched version in this range |
|---|---|---|
| `tj-actions/branch-names` | `< 7.0.7` | `7.0.7` |

## How the vulnerability works

Escaping has an order: a value must be handled as data before it is parsed as program text. If an expression is inserted directly into the shell command that calls an escaping function, the shell processes the inserted text first. The escaping function never gets an opportunity to neutralize code that has already changed that command.

Review the action's input boundary and its output contract separately. An output advertised for one shell is not automatically a safe JavaScript string, option list or command fragment. Upgrade the affected action, and keep later consumers from substituting its output into executable source.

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
      - name: Process branch name
        run: |
          # Vulnerable: Direct substitution without env variable
          BRANCH_NAME=${{ github.head_ref }}
          echo "Processing branch: $BRANCH_NAME"

          if [ "$BRANCH_NAME" != "" ]; then
            echo "Branch validation passed"
          fi

      - name: Create tag
        run: |
          # Vulnerable: Using branch name directly
          TAG_NAME="release-${{ github.head_ref }}"
          echo "Would create tag: $TAG_NAME"
```
<!-- sisakulint-case-example:end -->

## Reproduced result with v0.5.0 {#reproduced-result-with-v042}

This is an offline scan of the single example above, saved as `.github/workflows/example.yml` in an otherwise empty directory. No repository facts, external action files, acceptance file or network access were supplied.

```sh
sisakulint --root example-root --format json
```

| Reported kind | Certainty | Severity | Locations |
|---|---|---|---|
| [code-injection]({{< ref "docs/rules/code-injection.md" >}}) · `controlled` | conditional | critical | 12:27, 22:33 |
| [dangerous-triggers]({{< ref "docs/rules/dangerous-triggers.md" >}}) · `token-write` | conditional | high | 7:5 |
| [permissions]({{< ref "docs/rules/permissions.md" >}}) · `unwritten` | conditional | high | 7:5 |

Exit code: **2**. Locations are `line:column` in the displayed example. `conditional` requires an unanswered fact; `inconclusive` means the scanner did not establish whether the reported location has the vulnerability. Neither means a confirmed exploit.

The conditional results depend on these unanswered facts (JSON conditions from the report):

- `{"all":[{"eq":true,"query":{"kind":"repo.default-token-write"}},{"eq":true,"query":{"input_path":".github/workflows/example.yml","kind":"repo.pull-request-target-allowed"}}]}`
- `{"eq":true,"query":{"input_path":".github/workflows/example.yml","kind":"repo.pull-request-target-allowed"}}`
- `{"eq":true,"query":{"kind":"repo.default-token-write"}}`

## Relationship to the advisory

The affected implementation is inside an action or reusable workflow. An offline scan of a caller does not read that external implementation. [code-injection]({{< ref "docs/rules/code-injection.md" >}}) may identify related visible patterns, but generic trigger, permission and tag findings are not detection of this advisory’s underlying defect.

The [known-vulnerable-actions]({{< ref "docs/rules/known-vulnerable-actions.md" >}}) rule is fact-dependent and is skipped by this default offline run. Use action/advisory facts or an online scan to evaluate version matches. A database match and a demonstrated exploit are different conclusions.

## Remediation

Use a patched release of the affected package listed above, then review the actual workflow and action inputs. Where attacker text is needed as data, pass it through an appropriate data interface rather than inserting it into shell or JavaScript source. Review the action’s implementation as well as the caller.

A rule appearing in a result does not imply an automatic fix is available. Consult the current rule page for its fix kinds and review requirements.

## Sources and reproducibility

- [Primary advisory](https://github.com/advisories/GHSA-8v8w-v8xg-79rf)
- [v0.5.0 README](https://github.com/gh-intel/sisakulint/blob/v0.5.0/README.md) and [migration guide](https://github.com/gh-intel/sisakulint/blob/v0.5.0/MIGRATION.md)
- [Released code-injection implementation](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/codeinjection.go)
- [Released known-vulnerable-actions implementation](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/knownvulnerableactions.go)
- [Case-example methodology]({{< ref "docs/advisory/_index.md" >}}#reproducing-the-examples)
