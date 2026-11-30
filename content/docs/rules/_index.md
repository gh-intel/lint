---
title: "Rules"
weight: 2
---

# Rules

The catalog documents the current registry of the rewritten engine introduced in v0.4.0. The [verification baseline]({{< ref "docs/_index.md" >}}#release-sources) currently contains **35 security rules and 13 quality rules**. The pages below follow the registry emitted by the released binary; rule IDs, finding kinds, default selection, fixes, examples, and limitations can change between releases. Use `sisakulint --registry=full` and `sisakulint --explain RULE` for the installed binary's exact contract. [Release source](https://github.com/gh-intel/sisakulint/tree/v0.4.2/) · [Migration from older releases](https://github.com/gh-intel/sisakulint/blob/v0.4.2/MIGRATION.md).

## Reading results

A security finding carries both a **severity** and a **certainty**. Severity comes from its finding kind; the maximum severity shown in the catalog is the rule’s worst case. `confirmed` means its condition holds under the analysis inputs and supplied facts. `conditional` means it depends on an unanswered fact. `inconclusive` means the rule examined a place but could not decide it. A confirmed finding is not a claim that an exploit was executed.

Quality findings concern reliability or maintainability. They have no security severity, CVSS, or threat declaration, appear in `quality_findings`, and set no exit-code bit. Invalid workflow structure is handled separately as a model diagnostic; the old `syntax`, `needs`, `id`, and `workflow-call` names are not selectable rules.

The default attacker model and each rule’s threat declaration determine the attack being assessed. `--add-attacker` can add supported credentials individually. Neither a clean result nor a released fixture implies coverage of every attacker, input, runtime value, or dependency. A form marked `no-added-gain` means this rule’s flaw adds no gain for the stated attacker; the workflow may still be dangerous, and another rule may report it. Each rule page includes its declared undetected, inconclusive, and false-positive forms. [Public model and CLI description](https://github.com/gh-intel/sisakulint/blob/v0.4.2/README.md).

## Selecting rules

```bash
sisakulint --registry
sisakulint --explain code-injection
sisakulint --root . --rule code-injection,commit-sha --format json
```

`--rule` runs only the exact rule IDs named. `--skip-rule` excludes exact IDs. A finding kind such as `code-injection.controlled` is not a valid rule-selection ID. The default-selection labels below mean:

| Selection | When the rule runs without an explicit `--rule` |
|---|---|
| `always` | Unless excluded with `--skip-rule` |
| `facts` | With `--online`, or an applicable found/absent answer supplied through `--facts` or `--fact` |
| `given-facts` | With an applicable found/absent answer supplied through `--facts` or `--fact`; `--online` alone does not select it |
| `named` | It does not run until explicitly selected |

An explicitly selected rule runs even when its required facts are unavailable; its declared uncertainty behavior still applies. [Selection contract](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/lint/defaultrun.go).

## Security rules

| Rule | Maximum severity | Default selection | Automatic fix |
|---|---|---|---|
| [`action-list`]({{< ref "docs/rules/action-list.md" >}}) | `high` | `given-facts` | None |
| [`ai-action-excessive-tools`]({{< ref "docs/rules/ai-action-excessive-tools.md" >}}) | `critical` | `always` | None |
| [`ai-action-execution-order`]({{< ref "docs/rules/ai-action-execution-order.md" >}}) | `high` | `always` | None |
| [`ai-action-prompt-injection`]({{< ref "docs/rules/ai-action-prompt-injection.md" >}}) | `high` | `always` | None |
| [`ai-action-unrestricted-trigger`]({{< ref "docs/rules/ai-action-unrestricted-trigger.md" >}}) | `high` | `always` | None |
| [`ai-action-unsafe-sandbox`]({{< ref "docs/rules/ai-action-unsafe-sandbox.md" >}}) | `high` | `always` | None |
| [`argument-injection`]({{< ref "docs/rules/argument-injection.md" >}}) | `critical` | `always` | None |
| [`artifact-poisoning`]({{< ref "docs/rules/artifact-poisoning.md" >}}) | `critical` | `always` | review |
| [`artipacked`]({{< ref "docs/rules/artipacked.md" >}}) | `critical` | `always` | review |
| [`bot-conditions`]({{< ref "docs/rules/bot-conditions.md" >}}) | `critical` | `always` | review |
| [`cache-poisoning`]({{< ref "docs/rules/cache-poisoning.md" >}}) | `high` | `always` | review |
| [`code-injection`]({{< ref "docs/rules/code-injection.md" >}}) | `critical` | `always` | review |
| [`commit-sha`]({{< ref "docs/rules/commit-sha.md" >}}) | `high` | `always` | safe |
| [`credentials`]({{< ref "docs/rules/credentials.md" >}}) | `critical` | `always` | None |
| [`dangerous-triggers`]({{< ref "docs/rules/dangerous-triggers.md" >}}) | `high` | `always` | None |
| [`envpath-injection`]({{< ref "docs/rules/envpath-injection.md" >}}) | `high` | `always` | None |
| [`envvar-injection`]({{< ref "docs/rules/envvar-injection.md" >}}) | `critical` | `always` | review |
| [`impostor-commit`]({{< ref "docs/rules/impostor-commit.md" >}}) | `high` | `facts` | None |
| [`known-vulnerable-actions`]({{< ref "docs/rules/known-vulnerable-actions.md" >}}) | `critical` | `facts` | review |
| [`output-clobbering`]({{< ref "docs/rules/output-clobbering.md" >}}) | `critical` | `always` | review |
| [`permissions`]({{< ref "docs/rules/permissions.md" >}}) | `high` | `always` | None |
| [`request-forgery`]({{< ref "docs/rules/request-forgery.md" >}}) | `critical` | `always` | None |
| [`secret-exfiltration`]({{< ref "docs/rules/secret-exfiltration.md" >}}) | `medium` | `always` | None |
| [`secret-exposure`]({{< ref "docs/rules/secret-exposure.md" >}}) | `high` | `always` | None |
| [`secret-in-log`]({{< ref "docs/rules/secret-in-log.md" >}}) | `critical` | `always` | None |
| [`secrets-in-artifacts`]({{< ref "docs/rules/secrets-in-artifacts.md" >}}) | `critical` | `always` | None |
| [`secrets-inherit`]({{< ref "docs/rules/secrets-inherit.md" >}}) | `high` | `always` | None |
| [`self-hosted-runner`]({{< ref "docs/rules/self-hosted-runner.md" >}}) | `high` | `always` | None |
| [`set-output-injection`]({{< ref "docs/rules/set-output-injection.md" >}}) | `critical` | `always` | None |
| [`unmasked-secret-exposure`]({{< ref "docs/rules/unmasked-secret-exposure.md" >}}) | `critical` | `always` | None |
| [`unpinned-images`]({{< ref "docs/rules/unpinned-images.md" >}}) | `high` | `always` | None |
| [`unsecure-commands`]({{< ref "docs/rules/unsecure-commands.md" >}}) | `critical` | `always` | None |
| [`unsound-contains`]({{< ref "docs/rules/unsound-contains.md" >}}) | `critical` | `always` | review |
| [`untrusted-checkout`]({{< ref "docs/rules/untrusted-checkout.md" >}}) | `critical` | `always` | review |
| [`untrusted-checkout-toctou`]({{< ref "docs/rules/untrusted-checkout-toctou.md" >}}) | `medium` | `always` | review; safe |

## Quality rules

| Rule | Default selection | Automatic fix |
|---|---|---|
| [`allowed-actions`]({{< ref "docs/rules/allowed-actions.md" >}}) | `given-facts` | None |
| [`archived-uses`]({{< ref "docs/rules/archived-uses.md" >}}) | `facts` | None |
| [`cache-bloat`]({{< ref "docs/rules/cache-bloat.md" >}}) | `always` | None |
| [`cond`]({{< ref "docs/rules/cond.md" >}}) | `always` | None |
| [`dependabot-github-actions`]({{< ref "docs/rules/dependabot-github-actions.md" >}}) | `always` | None |
| [`dependency-review-settings`]({{< ref "docs/rules/dependency-review-settings.md" >}}) | `always` | None |
| [`deprecated-commands`]({{< ref "docs/rules/deprecated-commands.md" >}}) | `always` | None |
| [`deprecated-node-runtime`]({{< ref "docs/rules/deprecated-node-runtime.md" >}}) | `facts` | None |
| [`env-var`]({{< ref "docs/rules/env-var.md" >}}) | `always` | None |
| [`expression`]({{< ref "docs/rules/expression.md" >}}) | `always` | None |
| [`missing-timeout-minutes`]({{< ref "docs/rules/missing-timeout-minutes.md" >}}) | `named` | None |
| [`unset-configuration-variable`]({{< ref "docs/rules/unset-configuration-variable.md" >}}) | `given-facts` | None |
| [`uses-path`]({{< ref "docs/rules/uses-path.md" >}}) | `always` | None |

## Fixes

The documented registry declares **15 fix kinds across 12 security rules**. A fix kind does not promise a fix for every finding. Only the `pin-sha` fix of `commit-sha` and the `pin-head-sha` fix of `untrusted-checkout-toctou` are classified `safe`; the other 13 fix kinds require review. Quality rules declare no automatic fixes in the documented registry.

`--fix` selects safe fixes. `--fix=review` also includes review fixes, with their side effects stated in the report. `--dry-run` emits a diff. Unknown facts, unsupported edit forms, and findings in another repository can prevent a fix. The engine rechecks selected rules; this is not proof of every runtime property. [Fix contract](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/lint/registry.go) · [Fix application](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/lint/apply.go).

## Older documentation URLs

Previous page URLs remain available as migration pages. Severity-suffixed rule names, `reusable-workflow-taint`, `improper-access-control`, and other renamed checks must be translated to current IDs. `dependabot-ecosystem` has no current rule. See the [complete published mapping](https://github.com/gh-intel/sisakulint/blob/v0.4.2/MIGRATION.md#6-rule-names-and-the-rules-that-run).
