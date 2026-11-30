---
title: "Case studies"
weight: 60
---

# Case studies: follow the trust boundary

A disclosure explains what went wrong in a particular project. A scanner result explains what the analyzer can establish from particular inputs. These pages put the two side by side so that a reader can learn from the attack without confusing a related hardening warning with detection of the original vulnerability.

## Three collections, three kinds of evidence

| Collection | What it contains | How to read its results |
|---|---|---|
| [GitHub Security Lab]({{< ref "docs/ghsl/_index.md" >}}) | 20 public workflow-focused cases, with a complete example for each. | Follow the trigger, attacker-controlled value or revision, privileged operation, and original remediation. Compare that chain with the exact example scanned here. |
| [GitHub Security Advisories]({{< ref "docs/advisory/_index.md" >}}) | 38 advisory pages spanning action vulnerabilities, workflow patterns, and related components. | Distinguish a vulnerable action version from a caller's YAML pattern. Some pages contain illustrative fragments rather than runnable workflow inputs. |
| [GitHub Actions GOAT]({{< ref "docs/goat/_index.md" >}}) | 13 training scenarios, interpreted against a pinned repository snapshot containing 24 workflow inputs. | Compare static evidence with runtime observations that the demonstration requires. A network connection, file modification, or credential leak is not established merely by counting warnings. |

The recorded GHSA/GHSL corpus has **51 complete examples and seven fragments**. Complete examples are analyzed statically in isolated directories; fragments are explicitly excluded from scanner execution. The GOAT scan is a separate repository-level measurement. See each collection's methodology and the [evaluation guide]({{< ref "docs/coverage.md" >}}).

## Choose a starting point

| Boundary | Read this case | Question to carry into your own review |
|---|---|---|
| Untrusted text becomes script source | [OZI publish: GHSA-2487-9f55-2vg9]({{< ref "docs/advisory/GHSA-2487-9f55-2vg9.md" >}}) | Is attacker-controlled text inserted before the shell parses the program, or passed as a quoted data argument afterward? |
| A review decision becomes an execution decision | [Beeware: GHSL-2025-077]({{< ref "docs/ghsl/GHSL-2025-077.md" >}}) | Which exact commit was approved, and is it the same commit later executed? A SHA's immutability does not prove that it was reviewed. |
| Output from an external action becomes code | [PX4-Autopilot: GHSL-2025-087]({{< ref "docs/ghsl/GHSL-2025-087.md" >}}) | Can the analyzer establish the producer's output, or does this location require manual inspection? |
| A compromised dependency runs inside a job | [tj-actions/changed-files: GHSA-mrrh-fwg8-r2c3]({{< ref "docs/advisory/GHSA-mrrh-fwg8-r2c3.md" >}}) | What does pinning prevent, what requires advisory information, and what needs a runtime investigation? |
| A simplified example differs from the vulnerable action | [changed-files: GHSA-mcph-m25j-8j63]({{< ref "docs/advisory/GHSA-mcph-m25j-8j63.md" >}}) | Does the example actually reproduce the vulnerable producer, or only demonstrate a consumer pattern? |

## Read a page in four passes

1. **Original mechanism.** Identify the actor, the controlled input, the operation that consumes it, and the authority or data at risk. Follow the primary advisory for the affected versions and original patch.
2. **Example scope.** Read the complete YAML and its provenance. A shortened example may omit the vulnerable action's implementation, repository settings, other workflows, or the timing needed for an exploit.
3. **Measured output.** Check the scanner release, selected rules, supplied facts, certainty, locations, and exit status. A conditional result asks for missing evidence. An inconclusive result identifies an analysis limit.
4. **Remediation and remaining review.** Ask which edge of the attack chain a change breaks. Reducing token permissions does not remove script injection; pinning a dependency does not make known vulnerable code harmless.

## Reproduce before making a coverage claim

From the documentation repository, run the [case checker](https://github.com/gh-intel/lint/blob/main/scripts/check-case-examples.py) with the binary recorded in `data/case-example-results.json`:

```sh
python3 scripts/check-case-examples.py --binary /path/to/sisakulint
```

The checker verifies the binary's version and commit, hashes the marked inputs, and compares the normalized reports. It never executes workflow commands. To include GOAT, use the pinned checkout described in the [GOAT method]({{< ref "docs/goat/_index.md" >}}).

A meaningful detection claim must identify the vulnerability mechanism and the finding that establishes it. Counts of unpinned actions, quality observations, conditional alternatives, and original vulnerabilities do not share a common denominator. The [historical triage article]({{< ref "docs/blog/triage-dataset.md" >}}) is retained with its own dated scope; it is not a current precision or recall estimate.
