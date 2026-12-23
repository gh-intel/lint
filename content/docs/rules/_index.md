---
title: "Rules"
weight: 2
---

# Rules

The catalog documents the current registry of the rewritten engine introduced in v0.4.0. The [verification baseline]({{< ref "docs/_index.md" >}}#release-sources) currently contains **35 security rules and 15 quality rules**. The pages below follow the registry emitted by the released binary; rule IDs, finding kinds, default selection, fixes, examples, and limitations can change between releases. Use `sisakulint --registry=full` and `sisakulint --explain RULE` for the installed binary's exact contract. [Release source](https://github.com/gh-intel/sisakulint/tree/v0.5.0/) · [Migration from older releases](https://github.com/gh-intel/sisakulint/blob/v0.5.0/MIGRATION.md).

## Reading results

A security finding carries both a **severity** and a **certainty**. Severity comes from its finding kind; the maximum severity shown in the catalog is the rule’s worst case. `confirmed` means its condition holds under the analysis inputs and supplied facts. `conditional` means it depends on an unanswered fact. `inconclusive` means the rule examined a place but could not decide it. A confirmed finding is not a claim that an exploit was executed.

Quality findings concern reliability or maintainability. They have no security severity, CVSS, or threat declaration, appear in `quality_findings`, and set no exit-code bit unless `--fail-on-quality` names the rule. Invalid workflow structure is handled separately as a model diagnostic; the old `syntax`, `needs`, `id`, and `workflow-call` names are not selectable rules.

The default attacker model and each rule’s threat declaration determine the attack being assessed. `--add-attacker` can add supported credentials individually. Neither a clean result nor a released fixture implies coverage of every attacker, input, runtime value, or dependency. A form marked `no-added-gain` means this rule’s flaw adds no gain for the stated attacker; the workflow may still be dangerous, and another rule may report it. Each rule page includes its declared undetected, inconclusive, and false-positive forms. [Public model and CLI description](https://github.com/gh-intel/sisakulint/blob/v0.5.0/README.md).

## Explore by topic

Start with the boundary you are reviewing. Each current rule page explains the mechanism, shows concrete YAML, and describes a repair or a narrower counterexample before its detailed reference. The categories below organize reading; they do not add rule-selection aliases to the CLI.

{{< rule-categories >}}

## Read related rules together

Several checks often apply to the same workflow because they ask different questions. Fixing one finding does not settle the others.

| Situation | Checks to consider | Why the distinction matters |
|---|---|---|
| A third-party action is pinned to a commit | `commit-sha`, `impostor-commit`, `known-vulnerable-actions` | Immutability, membership in the named repository, and a known vulnerable version are separate properties. |
| A privileged job checks out a pull request | `dangerous-triggers`, `untrusted-checkout`, `untrusted-checkout-toctou` | The job's authority, execution of the checked-out code, and whether the reviewed revision is the executed revision have different evidence. |
| An untrusted title is passed to a command | `code-injection`, `argument-injection`, `request-forgery` | Moving a value out of script source can remove one interpreter boundary while leaving a dangerous option or destination under attacker control. |
| A job uploads its workspace | `artipacked`, `secrets-in-artifacts`, `secret-exposure` | Persisted checkout credentials, secret-bearing files, and secret availability are related but distinct paths. |
| An AI action edits code before a build | The five AI action rules | Prompt input, tool grants, trigger authorization, sandboxing, and later execution each determine a different part of the attack path. |

For the common analysis behind these checks, read [Architecture]({{< ref "docs/architecture.md" >}}). For case-study methodology and complementary tools, read [Coverage and evaluation]({{< ref "docs/coverage.md" >}}).

## Selecting rules

```bash
sisakulint --registry
sisakulint --explain code-injection
sisakulint --root . --rule code-injection,commit-sha --format json
```

`--rule` runs only the exact rule IDs named. `--add-rule` runs the named rules in addition to the default selection. `--skip-rule` excludes exact IDs. A finding kind such as `code-injection.controlled` is not a valid rule-selection ID. The default-selection labels below mean:

| Selection | When the rule runs without an explicit `--rule` or `--add-rule` |
|---|---|
| `always` | Unless excluded with `--skip-rule` |
| `facts` | With `--online`, or an applicable found/absent answer supplied through `--facts` or `--fact` |
| `given-facts` | With an applicable found/absent answer supplied through `--facts` or `--fact`; `--online` alone does not select it |
| `named` | It does not run until explicitly selected |

An explicitly selected rule runs even when its required facts are unavailable; its declared uncertainty behavior still applies. [Selection contract](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/lint/defaultrun.go).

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
| [`artifact-poisoning`]({{< ref "docs/rules/artifact-poisoning.md" >}}) | `critical` | `always` | Available |
| [`artipacked`]({{< ref "docs/rules/artipacked.md" >}}) | `critical` | `always` | Available |
| [`bot-conditions`]({{< ref "docs/rules/bot-conditions.md" >}}) | `critical` | `always` | Available |
| [`cache-poisoning`]({{< ref "docs/rules/cache-poisoning.md" >}}) | `high` | `always` | Available |
| [`code-injection`]({{< ref "docs/rules/code-injection.md" >}}) | `critical` | `always` | Available |
| [`commit-sha`]({{< ref "docs/rules/commit-sha.md" >}}) | `high` | `always` | Available |
| [`credentials`]({{< ref "docs/rules/credentials.md" >}}) | `critical` | `always` | None |
| [`dangerous-triggers`]({{< ref "docs/rules/dangerous-triggers.md" >}}) | `high` | `always` | None |
| [`envpath-injection`]({{< ref "docs/rules/envpath-injection.md" >}}) | `high` | `always` | None |
| [`envvar-injection`]({{< ref "docs/rules/envvar-injection.md" >}}) | `critical` | `always` | Available |
| [`impostor-commit`]({{< ref "docs/rules/impostor-commit.md" >}}) | `high` | `facts` | None |
| [`known-vulnerable-actions`]({{< ref "docs/rules/known-vulnerable-actions.md" >}}) | `critical` | `facts` | Available |
| [`output-clobbering`]({{< ref "docs/rules/output-clobbering.md" >}}) | `critical` | `always` | Available |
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
| [`unsound-contains`]({{< ref "docs/rules/unsound-contains.md" >}}) | `critical` | `always` | Available |
| [`untrusted-checkout`]({{< ref "docs/rules/untrusted-checkout.md" >}}) | `critical` | `always` | Available |
| [`untrusted-checkout-toctou`]({{< ref "docs/rules/untrusted-checkout-toctou.md" >}}) | `medium` | `always` | Available |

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
| [`never-true-job-if`]({{< ref "docs/rules/never-true-job-if.md" >}}) | `always` | None |
| [`private-key-in-secrets`]({{< ref "docs/rules/private-key-in-secrets.md" >}}) | `named` | None |
| [`unset-configuration-variable`]({{< ref "docs/rules/unset-configuration-variable.md" >}}) | `given-facts` | None |
| [`uses-path`]({{< ref "docs/rules/uses-path.md" >}}) | `always` | None |

## Fixes

The documented registry declares **15 fix kinds across 12 security rules**. A fix kind does not promise a fix for every finding. Each fix kind declares its possible side effects. v0.5.0 removed the earlier `safe` and `review` classes. Quality rules declare no automatic fixes in the documented registry.

`--fix=commit-sha.pin-sha` writes only the named fix kind, and `--fix=all` writes every kind. `--fix` without a value stops with status 64. The report states the side effects of each fix. Combine `--fix` with `--dry-run` to emit a diff without applying it; `--dry-run` alone is not a valid invocation. Unknown facts, unsupported edit forms, and findings in another repository can prevent a fix. The engine rechecks selected rules; this is not proof of every runtime property. [Fix contract](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/lint/registry.go) · [Fix application](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/lint/apply.go).

## Reproduce the tutorial examples

Each current page contains a marked problem/comparison pair. The documentation repository records the exact YAML, public fixture facts, and selected-rule outcomes in `data/rule-example-results.json`. Reproduce all 100 examples with the official recorded binary and the matching public source checkout:

```sh
python3 scripts/check-rule-examples.py \
  --binary /path/to/sisakulint \
  --source /path/to/sisakulint-source
```

The checker analyzes the displayed examples without running their commands. A comparison can be a repair or an illustration of a narrower boundary; read its explanation before adapting it. [Coverage and evaluation]({{< ref "docs/coverage.md" >}}#rule-tutorials-are-a-separate-experiment) explains why these rule-level checks and the advisory case studies are separate measurements.

## Older documentation URLs

Previous page URLs remain available as migration pages. Severity-suffixed rule names, `reusable-workflow-taint`, `improper-access-control`, and other renamed checks must be translated to current IDs. `dependabot-ecosystem` has no current rule. See the [complete published mapping](https://github.com/gh-intel/sisakulint/blob/v0.5.0/MIGRATION.md#6-rule-names-and-the-rules-that-run).
