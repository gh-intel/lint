---
title: "Case 11: Derived Secrets in Logs"
weight: 11
---

# Case 11: Derived Secrets in Logs

## Checked inputs

The results below use [GOAT commit `4da23c8602b4`](https://github.com/step-security/github-actions-goat/tree/4da23c8602b4589bacdf7de77240113e02cdb884) and sisakulint **v0.4.2**, with default offline settings and no supplied facts.

- [secret-in-build-log.yml](https://github.com/step-security/github-actions-goat/blob/4da23c8602b4589bacdf7de77240113e02cdb884/.github/workflows/secret-in-build-log.yml)

## Understanding the scenario

The secret starts as a structured service-account document. `jq` extracts a sensitive field, and the shell stores that derived value in `PRIVATE_KEY`. The final `echo` is the disclosure sink. The original JSON secret and the extracted key are different byte strings, so masking the original value is not a reason to print the derived one.

{{< mermaid >}}
flowchart TD
    A["Service-account secret"] --> B["jq extracts private_key"]
    B --> C["Shell variable"]
    C --> D["echo writes to the job log"]
    D --> E["Log audience depends on repository visibility"]
{{< /mermaid >}}

The direct repair is to remove the sensitive print and pass the value only to the intended consumer. Verify logging with a synthetic sentinel, including error paths. The public/private alternatives in the report explain different audience assumptions for the same sink.

## Current behavior and interpretation

The workflow extracts `.private_key` with `jq` from `secrets.GCP_SERVICE_ACCOUNT_KEY`, stores it in a shell variable, and prints it. v0.4.2 **does analyze this shell-derived secret**: it reports `secret-in-log.public` and `secret-in-log.private`, conditional on opposite values of `repo.public`.

The old claim that the linter cannot track this `jq` derivation is incorrect. The two records express alternative visibility/impact assumptions for one location, not two independently exposed secrets.

Remove the sensitive log output. If a derived secret must pass through a logging tool, review masking before any output and verify the result without printing a real secret. The current rule has **no automatic fix**; `secret-exfiltration` is not the rule responsible for this stdout finding.

Current rules: [secret-in-log]({{< ref "docs/rules/secret-in-log.md" >}}).

| Kind | Certainty | Severity/category | Count |
|---|---|---|---|
| `secret-in-log.private` | conditional | high | 1 |
| `secret-in-log.public` | conditional | critical | 1 |

## Sources and reproduction

- [Pinned GOAT repository](https://github.com/step-security/github-actions-goat/tree/4da23c8602b4589bacdf7de77240113e02cdb884)
- [v0.4.2 README](https://github.com/gh-intel/sisakulint/blob/v0.4.2/README.md)
- [Released secret-in-log implementation](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/rules/secretinlog.go)
- [Full scan method and limitations]({{< ref "docs/goat/_index.md" >}}#reproduce-the-scan)
