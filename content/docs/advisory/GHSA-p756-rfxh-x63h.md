---
title: "Setup Kubectl: writable tool replacement"
weight: 30
---

# GHSA-p756-rfxh-x63h: Setup Kubectl: writable tool replacement

## Advisory

Older setup-kubectl releases created a world-writable kubectl binary. Another actor already able to run on the runner could replace it before a more privileged invocation.

The [GitHub Advisory Database record](https://github.com/advisories/GHSA-p756-rfxh-x63h) is the source for the affected versions and publication date below. Advisory severity is separate from sisakulint finding severity.

| Field | Advisory record |
|---|---|
| CVE | CVE-2023-23939 |
| Advisory severity | low |
| Database publication | 2023-03-07 |

| Package | Affected versions | First patched version in this range |
|---|---|---|
| `Azure/setup-kubectl` | `< 3` | `3` |

## How the vulnerability works

A tool installed into a writable location can be replaced after installation and before a later command invokes it. The attack requires another process with write access on the runner, making the filesystem permissions and the timing of subsequent privileged uses central to the case.

Upgrade the installer and verify the ownership and mode of the resulting executable. Pinning the setup action identifies installer code but does not repair an old installer's file permissions. A shared runner also needs an isolation model that prevents unrelated workloads from modifying executables consumed by later jobs.

## Illustrative fragment

This fragment supplies context for the discussion; it is not a runnable fixture.

```yaml
- name: Setup kubectl
  uses: Azure/setup-kubectl@v2
  with:
    version: 'v1.28.0'

- name: Use kubectl
  run: kubectl version --client
```

## Current analysis scope

The example is a fragment, not a complete workflow. It was **not executed as a scanner fixture** in this update. No v0.4.2 detection result is claimed for it.

## Relationship to the advisory

[known-vulnerable-actions]({{< ref "docs/rules/known-vulnerable-actions.md" >}}) can identify a matching affected action version when the necessary facts are available. The scanner does not run the action, observe packet filtering, inspect host permissions or prove a runtime policy bypass.

The [known-vulnerable-actions]({{< ref "docs/rules/known-vulnerable-actions.md" >}}) rule is fact-dependent and is skipped by a default offline scan without the required facts. Use action/advisory facts or an online scan to evaluate version matches. A database match and a demonstrated exploit are different conclusions.

## Remediation

Upgrade the action and isolate the runner from untrusted local actors. The advisory body and package range identify v2 and earlier as affected and v3 as patched; the older headline’s “v3 and lower” wording should not override those details.

A rule appearing in a result does not imply an automatic fix is available. Consult the current rule page for its fix kinds and review requirements.

## Sources and reproducibility

- [Primary advisory](https://github.com/advisories/GHSA-p756-rfxh-x63h)
- [v0.4.2 README](https://github.com/gh-intel/sisakulint/blob/v0.4.2/README.md) and [migration guide](https://github.com/gh-intel/sisakulint/blob/v0.4.2/MIGRATION.md)
- [Released known-vulnerable-actions implementation](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/rules/knownvulnerableactions.go)
- [Case-example methodology]({{< ref "docs/advisory/_index.md" >}}#reproducing-the-examples)
