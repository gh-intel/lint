---
title: "Reviewdog: a mutable transitive dependency"
weight: 33
---

# GHSA-qmg3-hpqr-gqvc: Reviewdog: a mutable transitive dependency

## Advisory

reviewdog/action-setup@v1 was compromised on March 11, 2025, from 18:42 to 20:31 UTC. Actions that called that mutable reference could be affected even if the outer action was pinned.

The [GitHub Advisory Database record](https://github.com/advisories/GHSA-qmg3-hpqr-gqvc) is the source for the affected versions and publication date below. Advisory severity is separate from sisakulint finding severity.

| Field | Advisory record |
|---|---|
| CVE | CVE-2025-30154 |
| Advisory severity | high |
| Database publication | 2025-03-19 |

| Package | Affected versions | First patched version in this range |
|---|---|---|
| `reviewdog/action-setup` | `= 1` | Not listed; consult the advisory |

## How the vulnerability works

A caller can pin its outer action and still execute a mutable dependency selected inside that action. The reviewed outer tree may contain `reviewdog/action-setup@v1`; resolving that nested reference during the incident window supplied different code without any change to the caller's own YAML.

Investigate the dependency chain and the commits resolved at run time. Current tag resolution cannot reconstruct every historical run after a tag is restored. Updating and pinning the outer action is useful only after reviewing its nested references as well. This is also why a generic top-level pinning count is not a measurement of incident detection.

### Where the pin stops

{{< mermaid >}}
flowchart TD
    A["Caller workflow"] --> B["Outer action at reviewed SHA"]
    B --> C["Nested action-setup at mutable v1"]
    C --> D["Code resolved during the incident window"]
    D --> E["Runner credentials and logs"]
{{< /mermaid >}}

Use the resolved dependency graph when reviewing exposure. The diagram explains a general consequence of the documented nested reference: immutability at one edge does not make later edges immutable. The scanner's own dependency-reading limits still apply; a reference that appears in `unread_uses` was not inspected, and the released `commit-sha` rule does not promise exhaustive auditing of remote composite internals.

## Documentation example

This simplified example is retained from the site’s earlier case study. It is not a complete checkout of the affected project or an exact copy of the advisory’s proof of concept. The result below applies only to this YAML.

<!-- sisakulint-case-example:start -->
```yaml
name: Vulnerable Pattern
on:
  pull_request:

jobs:
  lint:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@b4ffde65f46336ab88eb53be808477a3936bae11 # v4

      # Vulnerable: Using mutable tag v1
      # If tag is moved to malicious commit, workflow is compromised
      - uses: reviewdog/action-setup@v1

      - name: Run linter
        run: reviewdog -reporter=github-pr-review -runners=golint
```
<!-- sisakulint-case-example:end -->

## Reproduced result with v0.5.0 {#reproduced-result-with-v042}

This is an offline scan of the single example above, saved as `.github/workflows/example.yml` in an otherwise empty directory. No repository facts, external action files, acceptance file or network access were supplied.

```sh
sisakulint --root example-root --format json
```

| Reported kind | Certainty | Severity | Locations |
|---|---|---|---|
| [commit-sha]({{< ref "docs/rules/commit-sha.md" >}}) · `unpinned` | confirmed | high | 13:38 |
| [permissions]({{< ref "docs/rules/permissions.md" >}}) · `unwritten` | conditional | high | 7:5 |

Exit code: **3**. Locations are `line:column` in the displayed example. `conditional` requires an unanswered fact; `inconclusive` means the scanner did not establish whether the reported location has the vulnerability. Neither means a confirmed exploit.

The conditional results depend on these unanswered facts (JSON conditions from the report):

- `{"eq":true,"query":{"kind":"repo.default-token-write"}}`

### Quality results

| Reported kind | Certainty | Locations |
|---|---|---|
| [dependabot-github-actions]({{< ref "docs/rules/dependabot-github-actions.md" >}}) · `no-update-tool` | confirmed | 9:32 |

These have no security severity and set no exit-code bit in this run. The empty example directory contains no Dependabot or Renovate configuration, so update-tool findings describe that fixture, not the original project.

## Relationship to the advisory

[known-vulnerable-actions]({{< ref "docs/rules/known-vulnerable-actions.md" >}}), [commit-sha]({{< ref "docs/rules/commit-sha.md" >}}) distinguish a known affected version from a mutable reference. Neither finding proves that a particular historical job executed a compromised commit. That requires the actual resolved commit, incident window and run evidence.

The [known-vulnerable-actions]({{< ref "docs/rules/known-vulnerable-actions.md" >}}) rule is fact-dependent and is skipped by this default offline run. Use action/advisory facts or an online scan to evaluate version matches. A database match and a demonstrated exploit are different conclusions.

## Remediation

Investigate the executed transitive action commits and the incident window, review logs and rotate exposed credentials. Pinning only a wrapper action does not pin its mutable dependencies.

A rule appearing in a result does not imply an automatic fix is available. Consult the current rule page for its fix kinds and review requirements.

## Sources and reproducibility

- [Primary advisory](https://github.com/advisories/GHSA-qmg3-hpqr-gqvc)
- [v0.5.0 README](https://github.com/gh-intel/sisakulint/blob/v0.5.0/README.md) and [migration guide](https://github.com/gh-intel/sisakulint/blob/v0.5.0/MIGRATION.md)
- [Released known-vulnerable-actions implementation](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/knownvulnerableactions.go)
- [Released commit-sha implementation](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/commitsha.go)
- [Case-example methodology]({{< ref "docs/advisory/_index.md" >}}#reproducing-the-examples)
