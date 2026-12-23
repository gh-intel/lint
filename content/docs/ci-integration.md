---
title: "CI integration"
weight: 13
---

# Add a repeatable CI check

A useful CI integration preserves both the scanner's failure status and the evidence needed to review it. Pin the executable and policy, retain machine-readable reports after a finding, and make the distinction between an offline check and an online investigation explicit.

The workflow below runs the documented v0.5.0 baseline on a GitHub-hosted Linux x64 runner. It installs a checksum-verified release archive, reads the checked-out repository without running its workflow commands, and uploads the JSON and SARIF files even when analysis fails.

## Complete GitHub Actions example

Save this as `.github/workflows/sisakulint.yml`:

```yaml
name: sisakulint
on:
  pull_request:
  push:
    branches: [main]

permissions:
  contents: read

jobs:
  analyze:
    runs-on: ubuntu-24.04
    timeout-minutes: 10
    steps:
      - name: Check out the repository
        uses: actions/checkout@d23441a48e516b6c34aea4fa41551a30e30af803 # v6
        with:
          persist-credentials: false

      - name: Install the verified scanner
        shell: bash
        env:
          SISAKULINT_VERSION: 0.5.0
          SISAKULINT_SHA256: 8c2aac28c08b654c876288f6215af3366891df7f36fff3b1b497e8f885b4655e
        run: |
          set -euo pipefail
          archive="sisakulint_${SISAKULINT_VERSION}_linux_amd64.tar.gz"
          install_dir="$RUNNER_TEMP/sisakulint-bin"
          mkdir -p "$install_dir"
          curl --fail --location --retry 3 \
            "https://github.com/gh-intel/sisakulint/releases/download/v${SISAKULINT_VERSION}/${archive}" \
            --output "$RUNNER_TEMP/$archive"
          printf '%s  %s\n' "$SISAKULINT_SHA256" "$RUNNER_TEMP/$archive" | sha256sum --check -
          tar -xzf "$RUNNER_TEMP/$archive" -C "$install_dir" sisakulint
          "$install_dir/sisakulint" --version
          printf '%s\n' "$install_dir" >> "$GITHUB_PATH"

      - name: Analyze workflows and local actions
        shell: bash
        run: |
          mkdir -p "$RUNNER_TEMP/sisakulint-reports"
          sisakulint --root . \
            --report "$RUNNER_TEMP/sisakulint-reports/report.json" \
            --sarif "$RUNNER_TEMP/sisakulint-reports/report.sarif"

      - name: Retain analysis reports
        if: always()
        uses: actions/upload-artifact@cf430e030ddbb5b0abf93d22962f4752f3646cd9 # v7.0.2
        with:
          name: sisakulint-reports
          path: ${{ runner.temp }}/sisakulint-reports/
          if-no-files-found: warn
          retention-days: 7
```

The archive checksum is specific to v0.5.0 Linux `amd64`; update the version and the independently checked checksum together. The action references are immutable commits, with human-readable version comments. Review those dependencies when updating the example for your environment. `ubuntu-24.04` here is a GitHub-hosted x64 runner; a different operating system or architecture needs the corresponding release archive.

The scanner step has no `continue-on-error`, so any nonzero scanner status fails the job. `if: always()` allows the report upload to run after that failure. The upload step warns when an installation or argument failure prevented report creation; it does not turn the preceding failed step into a successful check. SARIF is retained as an artifact here. Uploading SARIF to GitHub code scanning is a separate integration with its own availability and permission requirements.

This checks the revision supplied by `actions/checkout` for the event. For `pull_request`, that normally means GitHub's test merge revision. The scanner's [remote PR mode]({{< relref "cli.md#remote-repositories-and-pull-requests" >}}) instead reads the PR head and can verify an expected head SHA. Choose the revision appropriate to the check you publish.

Sources: [v0.5.0 release files and checksums](https://github.com/gh-intel/sisakulint/releases/tag/v0.5.0), [pinned checkout inputs and behavior](https://github.com/actions/checkout/tree/d23441a48e516b6c34aea4fa41551a30e30af803), [pinned artifact-upload inputs](https://github.com/actions/upload-artifact/blob/cf430e030ddbb5b0abf93d22962f4752f3646cd9/action.yml), [sisakulint output contract](https://github.com/gh-intel/sisakulint/blob/v0.5.0/MIGRATION.md#5-output).

## Decide what the gate means

The default check runs the rules whose activation conditions are met. It does not activate every rule in the registry. A facts-dependent rule may be skipped in an offline run, and a named-only quality rule requires explicit selection. Review the report's skipped rules as part of selecting your CI policy.

| CI policy choice | Consequence |
|---|---|
| Fail on every nonzero status | Includes confirmed, conditional and unaccepted inconclusive security results, invalid inputs and operational errors. |
| Add `--fail-on high` | Raises the security severity threshold for confirmed, conditional and inconclusive bits; input and internal errors still fail. |
| Add `--rule code-injection,commit-sha` | Runs only these named rules. It narrows both analysis and automatic-fix verification. |
| Add `--accept reviewed.json` | Records the reason for matched inconclusive results and removes their exit bit. It does not accept confirmed/conditional results or prove safety. |
| Add `--add-rule missing-timeout-minutes` | Runs that named quality rule together with the default rules; its findings set no exit bit. |
| Also add `--fail-on-quality missing-timeout-minutes` | Adds 32 to the exit status when that rule reports a finding. The flag does not run the rule by itself. The v0.5.0 text log still prints `exit code 0`; see [exit status]({{< relref "cli.md#exit-status" >}}). |

Do not test only `status & 1`: that loses conditional findings and several incomplete/error outcomes. Standalone failures such as invalid arguments (`64`) or invalid configuration (`66`) are not report bitsets. The complete [exit-status reference]({{< relref "cli.md#exit-status" >}}) is the contract for any custom gate.

If you pipe output through `tee` in another CI system, preserve the scanner's status. In Bash, enable `set -o pipefail`; otherwise the pipeline can report the success of `tee` even when analysis failed. Using `--report` and `--sarif` avoids that pipeline while keeping the normal console output.

## Add reviewed configuration explicitly

Create `.github/sisakulint-config.yaml` with the policy your team has chosen. For example:

```yaml
fail-on: high
exclude:
  - testdata
```

Then change the scan command to include the file:

```sh
sisakulint --root . --config .github/sisakulint-config.yaml \
  --report "$RUNNER_TEMP/sisakulint-reports/report.json" \
  --sarif "$RUNNER_TEMP/sisakulint-reports/report.sarif"
```

Configuration is never discovered automatically. The exclusion above affects repository discovery under `testdata`; `.github/workflows` cannot be excluded. Output paths and per-run flags such as `online` and `fix` are CLI options rather than configuration keys.

For an enforced repository policy, decide which revision supplies the configuration and acceptance files. A PR that can change its own `skip-rule`, `fail-on` or acceptance policy can change the check's meaning. Protect these policy files through review, or have the trusted CI integration supply an independently selected policy path. Do not assume that a checked-out policy file automatically comes from the base branch.

Sources: [configuration precedence and policy ownership](https://github.com/gh-intel/sisakulint/blob/v0.5.0/README.md#configuration-file), [configuration key validation](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/cli/configuration.go).

## Add online facts when the review needs them

The example is offline for analysis: `sisakulint` does not query GitHub merely because it runs in Actions. Installation and artifact upload still use the network. To enable the fact resolver, add `GITHUB_TOKEN` to the scanner step's environment and explicitly name the repository:

```yaml
      - name: Analyze with available API facts
        shell: bash
        env:
          GITHUB_TOKEN: ${{ github.token }}
        run: |
          mkdir -p "$RUNNER_TEMP/sisakulint-reports"
          sisakulint --root . --online --repo "$GITHUB_REPOSITORY" \
            --report "$RUNNER_TEMP/sisakulint-reports/report.json" \
            --sarif "$RUNNER_TEMP/sisakulint-reports/report.sarif"
```

The repository name is not inferred from Git or the environment. The CLI reads `GITHUB_TOKEN`, not `GH_TOKEN` or a Git credential helper. Available facts depend on token permissions and endpoint support. Some facts require a human answer, and a workflow token cannot read the repository Actions setting needed for `repo.default-token-write`. Unanswered facts remain unknown and dependent findings stay conditional.

Online analysis can also request supported external composite/reusable-workflow definitions. It does not execute those actions, inspect all third-party code, or automatically resolve every inconclusive producer. Review the [architecture boundaries]({{< relref "architecture.md#call-paths-and-boundaries" >}}) and [fact-provider guide]({{< relref "configuration.md#what-the-api-can-answer" >}}) when deciding whether an online run supplies the missing evidence.

When exporting facts with `--write-facts`, choose an artifact destination appropriate for their contents: fetched definitions can include private workflow source. HTML reports also contain source excerpts. The JSON/SARIF artifact choice should follow the repository's normal access policy.

## Review fixes as a separate change

Run `sisakulint --root . --fix=all --dry-run` to preview all available fixes, or name one kind, as in `--fix=commit-sha.pin-sha --dry-run`. Read the diff and the rule's side effects, apply the chosen changes, then run the CI check again on the resulting source.

The CLI does not open a pull request by itself. A service that creates remediation PRs must separately select the revision, apply and review changes, rerun checks, and publish the diff. The fact that the scanner offers a fix does not authorize a CI job to commit changes to an unreviewed branch. Keep the correction reviewable in the same way as any workflow change.

For a newly adopted check, first use the reports to resolve missing facts and understand inconclusive locations. Preserve those distinctions as you introduce an enforced gate; suppressing a whole rule discards its supported detections as well as the result that prompted the suppression.
