---
title: "Gajira Create: issue-data execution"
weight: 5
---

# GHSA-4xqx-pqpj-9fqw: Gajira Create: issue-data execution

## Advisory

A specially crafted GitHub issue could cause gajira-create to execute code in the runner. The advisory identifies the action’s handling of issue data, while the illustrative workflow below also contains direct script interpolation.

The [GitHub Advisory Database record](https://github.com/advisories/GHSA-4xqx-pqpj-9fqw) is the source for the affected versions and publication date below. Advisory severity is separate from sisakulint finding severity.

| Field | Advisory record |
|---|---|
| CVE | CVE-2020-14188 |
| Advisory severity | critical |
| Database publication | 2022-10-07 |

| Package | Affected versions | First patched version in this range |
|---|---|---|
| `atlassian/gajira-create` | `< 2.0.1` | `2.0.1` |

## How the vulnerability works

An issue author supplies text; an automation action handles it with the authority of the workflow. The exploit becomes possible when that text is interpreted by executable action logic instead of remaining a field in the Jira request. The trusted identity of the action publisher does not make an issue body trusted input.

Treat the action upgrade and the caller's own scripts as two review targets. A patched action cannot protect a separate `run` step that already interpolates the issue title into shell source. Conversely, cleaning up that caller step does not repair an older vulnerable action implementation. Validate both boundaries and restrict the credentials available to the issue-processing job to those its integration actually needs.

## Documentation example

This simplified example is retained from the site’s earlier case study. It is not a complete checkout of the affected project or an exact copy of the advisory’s proof of concept. The result below applies only to this YAML.

<!-- sisakulint-case-example:start -->
```yaml
on:
  issues:
    types: [opened]

jobs:
  create-jira-issue:
    runs-on: ubuntu-latest
    permissions:
      issues: write

    steps:
      - name: Create Jira issue
        run: |
          # Issue content directly interpolated - vulnerable!
          ISSUE_TITLE="${{ github.event.issue.title }}"
          ISSUE_BODY="${{ github.event.issue.body }}"

          curl -X POST https://jira.example.com/rest/api/2/issue \
            -H "Authorization: Bearer ${{ secrets.JIRA_TOKEN }}" \
            -d "{\"fields\": {\"summary\": \"$ISSUE_TITLE\", \"description\": \"$ISSUE_BODY\"}}"

      # Also vulnerable when using the action directly
      - uses: atlassian/gajira-create@v3
        with:
          summary: ${{ github.event.issue.title }}
          description: ${{ github.event.issue.body }}
```
<!-- sisakulint-case-example:end -->

## Reproduced result with v0.5.0 {#reproduced-result-with-v042}

This is an offline scan of the single example above, saved as `.github/workflows/example.yml` in an otherwise empty directory. No repository facts, external action files, acceptance file or network access were supplied.

```sh
sisakulint --root example-root --format json
```

| Reported kind | Certainty | Severity | Locations |
|---|---|---|---|
| [code-injection]({{< ref "docs/rules/code-injection.md" >}}) · `controlled` | confirmed | critical | 16:27, 15:28 |
| [commit-sha]({{< ref "docs/rules/commit-sha.md" >}}) · `unpinned` | confirmed | high | 23:39 |
| [dangerous-triggers]({{< ref "docs/rules/dangerous-triggers.md" >}}) · `secrets` | confirmed | high | 7:5 |
| [dangerous-triggers]({{< ref "docs/rules/dangerous-triggers.md" >}}) · `token-write` | confirmed | high | 7:5 |
| [secret-exfiltration]({{< ref "docs/rules/secret-exfiltration.md" >}}) · `untrusted-destination` | conditional | medium | 19:39 |

Exit code: **3**. Locations are `line:column` in the displayed example. `conditional` requires an unanswered fact; `inconclusive` means the scanner did not establish whether the reported location has the vulnerability. Neither means a confirmed exploit.

The conditional results depend on these unanswered facts (JSON conditions from the report):

- `{"eq":false,"query":{"destination":"jira.example.com","kind":"request.destination-trusted","secret":"JIRA_TOKEN"}}`

### Quality results

| Reported kind | Certainty | Locations |
|---|---|---|
| [dependabot-github-actions]({{< ref "docs/rules/dependabot-github-actions.md" >}}) · `no-update-tool` | confirmed | 23:39 |

These have no security severity and set no exit-code bit in this run. The empty example directory contains no Dependabot or Renovate configuration, so update-tool findings describe that fixture, not the original project.

## Relationship to the advisory

The affected implementation is inside an action or reusable workflow. An offline scan of a caller does not read that external implementation. [code-injection]({{< ref "docs/rules/code-injection.md" >}}) may identify related visible patterns, but generic trigger, permission and tag findings are not detection of this advisory’s underlying defect.

The [known-vulnerable-actions]({{< ref "docs/rules/known-vulnerable-actions.md" >}}) rule is fact-dependent and is skipped by this default offline run. Use action/advisory facts or an online scan to evaluate version matches. A database match and a demonstrated exploit are different conclusions.

## Remediation

Use a patched release of the affected package listed above, then review the actual workflow and action inputs. Where attacker text is needed as data, pass it through an appropriate data interface rather than inserting it into shell or JavaScript source. Review the action’s implementation as well as the caller.

A rule appearing in a result does not imply an automatic fix is available. Consult the current rule page for its fix kinds and review requirements.

## Sources and reproducibility

- [Primary advisory](https://github.com/advisories/GHSA-4xqx-pqpj-9fqw)
- [v0.5.0 README](https://github.com/gh-intel/sisakulint/blob/v0.5.0/README.md) and [migration guide](https://github.com/gh-intel/sisakulint/blob/v0.5.0/MIGRATION.md)
- [Released code-injection implementation](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/codeinjection.go)
- [Released known-vulnerable-actions implementation](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/knownvulnerableactions.go)
- [Case-example methodology]({{< ref "docs/advisory/_index.md" >}}#reproducing-the-examples)
