---
title: "GHSA-99jg-r3f4-rpxj"
weight: 14
---

# GHSA-99jg-r3f4-rpxj

## Advisory

Opening a crafted EXR image could trigger memory corruption in the OpenEXR-viewer application. Its presence in the advisory database does not make the issue a GitHub Actions workflow vulnerability.

The [GitHub Advisory Database record](https://github.com/advisories/GHSA-99jg-r3f4-rpxj) is the source for the affected versions and publication date below. Advisory severity is separate from sisakulint finding severity.

| Field | Advisory record |
|---|---|
| CVE | CVE-2023-50245 |
| Advisory severity | critical |
| Database publication | 2023-12-12 |

| Package | Affected versions | First patched version in this range |
|---|---|---|
| `afichet/openexr-viewer` | `< 0.6.1` | `0.6.1` |

## Illustrative fragment

This fragment supplies context for the discussion; it is not a runnable fixture.

```yaml
# This workflow does not demonstrate a workflow vulnerability
# The vulnerability is in the openexr-viewer application itself
- name: Process image file
  run: openexr-viewer malicious.exr  # The app may crash or be exploited
```

## Current analysis scope

The example is a fragment, not a complete workflow. It was **not executed as a scanner fixture** in this update. No v0.4.2 detection result is claimed for it.

## Relationship to the advisory

This application parser issue is outside the workflow and action-definition analysis performed by sisakulint. It must not be included in a denominator described as “all GitHub Actions workflow vulnerabilities.”

## Remediation

Update the affected application according to the advisory. Workflow permissions, action pinning and sisakulint auto-fixes do not repair an image parser’s memory safety bug.

A rule appearing in a result does not imply an automatic fix is available. Consult the current rule page for its fix kinds and review requirements.

## Sources and reproducibility

- [Primary advisory](https://github.com/advisories/GHSA-99jg-r3f4-rpxj)
- [v0.4.2 README](https://github.com/gh-intel/sisakulint/blob/v0.4.2/README.md) and [migration guide](https://github.com/gh-intel/sisakulint/blob/v0.4.2/MIGRATION.md)
- [Case-example methodology]({{< ref "docs/advisory/_index.md" >}}#reproducing-the-examples)
