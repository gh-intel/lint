---
title: "Harden-Runner: environment-to-command boundary"
weight: 19
---

# GHSA-g85v-wf27-67xc: Harden-Runner: environment-to-command boundary

## Advisory

Harden-Runner constructed shell commands from environment values in its implementation. The advisory describes low exploitation likelihood under the documented pre-step execution order and recommends correcting those unsafe command constructions.

The [GitHub Advisory Database record](https://github.com/advisories/GHSA-g85v-wf27-67xc) is the source for the affected versions and publication date below. Advisory severity is separate from sisakulint finding severity.

| Field | Advisory record |
|---|---|
| CVE | CVE-2024-52587 |
| Advisory severity | low |
| Database publication | 2024-11-18 |

| Package | Affected versions | First patched version in this range |
|---|---|---|
| `step-security/harden-runner` | `< 2.10.2` | `2.10.2` |

## How the vulnerability works

Environment values are only data until an implementation builds a new executable command from them. This advisory concerns that internal construction, so the exploit assessment needs the action's process order and which actor could change the relevant values before its pre-step.

The published conditions limit likely exploitation; they do not make unsafe command construction a desirable contract. Upgrade the component, keep input values separate from command source in extensions, and avoid inferring an exploit merely from a suspicious YAML environment entry. The scanner does not reproduce the action's entire pre/main/post execution lifecycle.

## Illustrative fragment

This fragment supplies context for the discussion; it is not a runnable fixture.

```yaml
- name: Harden Runner
  uses: step-security/harden-runner@v2.6.0
  with:
    egress-policy: audit

# The vulnerability is internal to the action's implementation
# There's no visible vulnerable pattern in the workflow file
```

## Current analysis scope

The example is a fragment, not a complete workflow. It was **not executed as a scanner fixture** in this update. No v0.4.2 detection result is claimed for it.

## Relationship to the advisory

The affected implementation is inside an action or reusable workflow. An offline scan of a caller does not read that external implementation. [code-injection]({{< ref "docs/rules/code-injection.md" >}}) may identify related visible patterns, but generic trigger, permission and tag findings are not detection of this advisory’s underlying defect.

The [known-vulnerable-actions]({{< ref "docs/rules/known-vulnerable-actions.md" >}}) rule is fact-dependent and is skipped by a default offline scan without the required facts. Use action/advisory facts or an online scan to evaluate version matches. A database match and a demonstrated exploit are different conclusions.

## Remediation

Update Harden-Runner. A workflow-only scan does not establish whether an attacker can change an environment value before its pre-step, so do not treat a generic trigger finding as proof of this exploit.

A rule appearing in a result does not imply an automatic fix is available. Consult the current rule page for its fix kinds and review requirements.

## Sources and reproducibility

- [Primary advisory](https://github.com/advisories/GHSA-g85v-wf27-67xc)
- [v0.4.2 README](https://github.com/gh-intel/sisakulint/blob/v0.4.2/README.md) and [migration guide](https://github.com/gh-intel/sisakulint/blob/v0.4.2/MIGRATION.md)
- [Released code-injection implementation](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/rules/codeinjection.go)
- [Released known-vulnerable-actions implementation](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/rules/knownvulnerableactions.go)
- [Case-example methodology]({{< ref "docs/advisory/_index.md" >}}#reproducing-the-examples)
