---
title: "Harden-Runner: Docker privilege boundary"
weight: 29
---

# GHSA-mxr3-8whj-j74r: Harden-Runner: Docker privilege boundary

## Advisory

Harden-Runner’s disable-sudo control could be bypassed by code that already ran as a user with Docker access. That code could use the Docker daemon to recover host privileges despite the sudo restriction.

The [GitHub Advisory Database record](https://github.com/advisories/GHSA-mxr3-8whj-j74r) is the source for the affected versions and publication date below. Advisory severity is separate from sisakulint finding severity.

| Field | Advisory record |
|---|---|
| CVE | CVE-2025-32955 |
| Advisory severity | medium |
| Database publication | 2025-04-22 |

| Package | Affected versions | First patched version in this range |
|---|---|---|
| `step-security/harden-runner` | `>= 0.12.0, < 2.12.0` | `2.12.0` |

## How the vulnerability works

Removing access to the `sudo` command does not remove every route to privileged host operations. A process that can control a privileged Docker daemon may obtain capabilities outside the restriction imposed on direct sudo use. The relevant attacker already has code execution on the runner.

Upgrade the runtime component and assess all privilege-bearing interfaces available to untrusted steps, including the daemon socket. A YAML setting that enables a restriction is a request to the component, not independent evidence that the requested boundary is complete. Keep untrusted workloads isolated from privileged host services.

## Illustrative fragment

This fragment supplies context for the discussion; it is not a runnable fixture.

```yaml
- name: Harden Runner with disable-sudo
  uses: step-security/harden-runner@v2
  with:
    egress-policy: audit
    disable-sudo: true

- name: Execute privileged command via docker
  run: |
    # Bypasses disable-sudo policy
    docker run --rm -v /:/host alpine sh -c "echo 'Privileged access' > /host/tmp/pwned"
```

## Current analysis scope

The example is a fragment, not a complete workflow. It was **not executed as a scanner fixture** in this update. No v0.4.2 detection result is claimed for it.

## Relationship to the advisory

[known-vulnerable-actions]({{< ref "docs/rules/known-vulnerable-actions.md" >}}) can identify a matching affected action version when the necessary facts are available. The scanner does not run the action, observe packet filtering, inspect host permissions or prove a runtime policy bypass.

The [known-vulnerable-actions]({{< ref "docs/rules/known-vulnerable-actions.md" >}}) rule is fact-dependent and is skipped by a default offline scan without the required facts. Use action/advisory facts or an online scan to evaluate version matches. A database match and a demonstrated exploit are different conclusions.

## Remediation

Upgrade to a patched release and review runner isolation. The advisory assumes an attacker already has code execution; the presence of disable-sudo in YAML is not proof of a complete sandbox.

A rule appearing in a result does not imply an automatic fix is available. Consult the current rule page for its fix kinds and review requirements.

## Sources and reproducibility

- [Primary advisory](https://github.com/advisories/GHSA-mxr3-8whj-j74r)
- [v0.4.2 README](https://github.com/gh-intel/sisakulint/blob/v0.4.2/README.md) and [migration guide](https://github.com/gh-intel/sisakulint/blob/v0.4.2/MIGRATION.md)
- [Released known-vulnerable-actions implementation](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/rules/knownvulnerableactions.go)
- [Case-example methodology]({{< ref "docs/advisory/_index.md" >}}#reproducing-the-examples)
