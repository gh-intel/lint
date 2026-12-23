---
title: "GitHub Slug Action: legacy runner commands"
weight: 11
---

# GHSA-7f32-hm4h-w77q: GitHub Slug Action: legacy runner commands

## Advisory

Older github-slug-action releases wrote set-env runner commands to stdout. The fixed releases changed to environment files. Use of a deprecated command and attacker-controlled data reaching an enabled unsafe command are separate findings in the current linter.

The [GitHub Advisory Database record](https://github.com/advisories/GHSA-7f32-hm4h-w77q) is the source for the affected versions and publication date below. Advisory severity is separate from sisakulint finding severity.

| Field | Advisory record |
|---|---|
| CVE | Not assigned in the record |
| Advisory severity | medium |
| Database publication | 2024-02-03 |

| Package | Affected versions | First patched version in this range |
|---|---|---|
| `rlespinasse/github-slug-action` | `<= 1.1.0` | `1.1.1` |
| `rlespinasse/github-slug-action` | `>= 2.0.0, <= 2.1.0` | `2.1.1` |

## How the vulnerability works

The old runner-command protocol multiplexed log text and control messages on stdout. A producer that emitted environment-changing commands created a control channel whose handling differed from ordinary logging. This explains why replacing a deprecated API and preventing an attacker from injecting control syntax are related but distinct tasks.

Use a maintained action version and the runner's environment files. Writing a single-line key/value record still requires rejecting embedded newlines when the value is untrusted; changing the transport alone does not validate its record format. In sisakulint, maintenance findings from `deprecated-commands` should not be described as security findings from `unsecure-commands`.

## Documentation example

This simplified example is retained from the site’s earlier case study. It is not a complete checkout of the affected project or an exact copy of the advisory’s proof of concept. The result below applies only to this YAML.

<!-- sisakulint-case-example:start -->
```yaml
on:
  pull_request_target:

jobs:
  process:
    runs-on: ubuntu-latest
    steps:
      - name: Set environment variable
        run: |
          echo "::set-env name=BRANCH_NAME::${{ github.event.pull_request.head.ref }}"
          echo "::set-env name=PR_TITLE::${{ github.event.pull_request.title }}"
```
<!-- sisakulint-case-example:end -->

## Reproduced result with v0.5.0 {#reproduced-result-with-v042}

This is an offline scan of the single example above, saved as `.github/workflows/example.yml` in an otherwise empty directory. No repository facts, external action files, acceptance file or network access were supplied.

```sh
sisakulint --root example-root --format json
```

| Reported kind | Certainty | Severity | Locations |
|---|---|---|---|
| [code-injection]({{< ref "docs/rules/code-injection.md" >}}) · `controlled` | conditional | critical | 11:46, 10:49 |
| [dangerous-triggers]({{< ref "docs/rules/dangerous-triggers.md" >}}) · `token-write` | conditional | high | 6:5 |
| [permissions]({{< ref "docs/rules/permissions.md" >}}) · `unwritten` | conditional | high | 6:5 |

Exit code: **2**. Locations are `line:column` in the displayed example. `conditional` requires an unanswered fact; `inconclusive` means the scanner did not establish whether the reported location has the vulnerability. Neither means a confirmed exploit.

The conditional results depend on these unanswered facts (JSON conditions from the report):

- `{"all":[{"eq":true,"query":{"kind":"repo.default-token-write"}},{"eq":true,"query":{"input_path":".github/workflows/example.yml","kind":"repo.pull-request-target-allowed"}}]}`
- `{"eq":true,"query":{"input_path":".github/workflows/example.yml","kind":"repo.pull-request-target-allowed"}}`
- `{"eq":true,"query":{"kind":"repo.default-token-write"}}`

### Quality results

| Reported kind | Certainty | Locations |
|---|---|---|
| [deprecated-commands]({{< ref "docs/rules/deprecated-commands.md" >}}) · `disabled-command` | confirmed | 10:19, 11:19 |

These have no security severity and set no exit-code bit in this run. The empty example directory contains no Dependabot or Renovate configuration, so update-tool findings describe that fixture, not the original project.

## Relationship to the advisory

[deprecated-commands]({{< ref "docs/rules/deprecated-commands.md" >}}), [unsecure-commands]({{< ref "docs/rules/unsecure-commands.md" >}}) distinguish maintenance problems from attacker-controlled runner commands. The example’s direct expressions are also analyzed independently; they do not establish the behavior of an unread external action.

The [known-vulnerable-actions]({{< ref "docs/rules/known-vulnerable-actions.md" >}}) rule is fact-dependent and is skipped by this default offline run. Use action/advisory facts or an online scan to evaluate version matches. A database match and a demonstrated exploit are different conclusions.

## Remediation

Upgrade the action. When reviewing a workflow, distinguish the quality warning for deprecated commands from the security rule that requires attacker-controlled output and ACTIONS_ALLOW_UNSECURE_COMMANDS.

A rule appearing in a result does not imply an automatic fix is available. Consult the current rule page for its fix kinds and review requirements.

## Sources and reproducibility

- [Primary advisory](https://github.com/advisories/GHSA-7f32-hm4h-w77q)
- [v0.5.0 README](https://github.com/gh-intel/sisakulint/blob/v0.5.0/README.md) and [migration guide](https://github.com/gh-intel/sisakulint/blob/v0.5.0/MIGRATION.md)
- [Released deprecated-commands implementation](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/deprecatedcommands.go)
- [Released unsecure-commands implementation](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/unsecurecommands.go)
- [Released known-vulnerable-actions implementation](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/knownvulnerableactions.go)
- [Case-example methodology]({{< ref "docs/advisory/_index.md" >}}#reproducing-the-examples)
