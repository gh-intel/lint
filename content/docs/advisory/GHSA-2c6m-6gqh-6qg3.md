---
title: "Actions runner: Docker argument encoding"
weight: 3
---

# GHSA-2c6m-6gqh-6qg3: Actions runner: Docker argument encoding

## Advisory

The Actions runner encoded environment variables incorrectly when constructing Docker invocations. Untrusted environment values used with container actions, job containers, or service containers could alter the Docker command. This is a runner implementation vulnerability, not an injection into the GITHUB_ENV file.

The [GitHub Advisory Database record](https://github.com/advisories/GHSA-2c6m-6gqh-6qg3) is the source for the affected versions and publication date below. Advisory severity is separate from sisakulint finding severity.

| Field | Advisory record |
|---|---|
| CVE | CVE-2022-39321 |
| Advisory severity | high |
| Database publication | 2022-10-25 |

| Package | Affected versions | First patched version in this range |
|---|---|---|
| `actions/runner` | `>= 2.294.0, < 2.296.1` | `2.296.2` |
| `actions/runner` | `>= 2.290.0, < 2.293.1` | `2.293.1` |
| `actions/runner` | `>= 2.286.0, < 2.289.4` | `2.289.4` |
| `actions/runner` | `>= 2.284.0, < 2.285.2` | `2.285.2` |
| `actions/runner` | `< 2.283.4` | `2.283.4` |

## How the vulnerability works

Here the workflow supplies a value as environment data, but the runner later serializes that value into a Docker invocation. The security boundary is inside that serialization code. Moving a value from `run` into `env` is normally useful for shell-source injection; it does not repair a vulnerable implementation that reconstructs another command from that environment value.

Container actions, job containers and service containers share the relevant runner mechanism. Establish the runner version and platform involved before deciding exposure. Updating only the action tag or container digest cannot replace a runner security update. This case is useful precisely because the YAML can look properly separated while the infrastructure that executes it mishandles the boundary.

## Illustrative fragment

This fragment supplies context for the discussion; it is not a runnable fixture.

```yaml
jobs:
  vulnerable:
    runs-on: ubuntu-latest
    container:
      image: node:18
      env:
        # Untrusted input in container environment
        USER_INPUT: ${{ github.event.pull_request.title }}

    steps:
      - name: Process user input in container
        run: echo "Processing: $USER_INPUT"
```

## Current analysis scope

The example is a fragment, not a complete workflow. It was **not executed as a scanner fixture** in this update. No v0.4.2 detection result is claimed for it.

## Relationship to the advisory

v0.4.2 has no rule that determines the installed runner’s exposure to this Docker-encoding bug. [envvar-injection]({{< ref "docs/rules/envvar-injection.md" >}}), [unpinned-images]({{< ref "docs/rules/unpinned-images.md" >}}) concern other workflow properties. A trigger or image-pinning finding is not detection of CVE-2022-39321.

## Remediation

Update the runner to a patched release in the table, or follow the advisory workaround of removing affected container use until it can be updated. The earlier page incorrectly named runner 2.299.1 as the patch. Moving an expression to a different YAML field or pinning a container image is not a substitute for the runner patch.

A rule appearing in a result does not imply an automatic fix is available. Consult the current rule page for its fix kinds and review requirements.

## Sources and reproducibility

- [Primary advisory](https://github.com/advisories/GHSA-2c6m-6gqh-6qg3)
- [v0.4.2 README](https://github.com/gh-intel/sisakulint/blob/v0.4.2/README.md) and [migration guide](https://github.com/gh-intel/sisakulint/blob/v0.4.2/MIGRATION.md)
- [Released envvar-injection implementation](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/rules/envvarinjection.go)
- [Released unpinned-images implementation](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/rules/unpinnedimages.go)
- [Case-example methodology]({{< ref "docs/advisory/_index.md" >}}#reproducing-the-examples)
