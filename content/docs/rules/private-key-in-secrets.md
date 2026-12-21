---
title: "private-key-in-secrets"
weight: 112
---

# `private-key-in-secrets`

**Quality rule**

A step passes a secret to private-key of actions/create-github-app-token, ssh-key of actions/checkout or ssh-private-key of webfactory/ssh-agent, so a private key that does not expire is kept in the secrets of the repository or the organization.

This page follows the [Rule declaration](https://github.com/gh-intel/sisakulint/blob/v0.4.5/actions/rules/privatekeyinsecrets.go) and its released registry. [All current rules and reference version]({{< ref "docs/rules/_index.md" >}}).

<!-- sisakulint-rule-lesson:start -->

<!-- The lesson for private-key-in-secrets is still to be written. -->

<!-- sisakulint-rule-lesson:end -->

## Scope and selection

| Property | Behavior |
|---|---|
| Rule ID | `private-key-in-secrets` |
| Inputs | workflow files |
| Default selection | `named` |

Runs only when `--rule private-key-in-secrets` explicitly selects it.

This is a reliability or maintainability rule. Its findings appear in `quality_findings`. They have no security severity or CVSS, and do not set an exit-code bit.

**Expected state:** A private key is kept where a workflow does not read it whole, such as a key management service that signs the JWT of a GitHub App, or a token that expires is used in place of an SSH key.

## Findings and remedies

The detection text below is the release registry’s template. Braced names stand for report arguments; it is not an example of scan output.

### `private-key-in-secrets.app-token`

```text
a step of the job {job} passes a secret to private-key of actions/create-github-app-token
```

**Consequence:** The private key of the GitHub App lasts until someone revokes it, and whoever reads the secret can make installation tokens with every permission of the App.

**Remedy:** Keep the private key outside the repository secrets, for example in a key management service that signs the JWT of the App, or keep the secret in an environment with required reviewers.

[Finding fixture](https://github.com/gh-intel/sisakulint/blob/v0.4.5/actions/rules/examples/true-positive/private-key-in-secrets/app-token.yml) · [Counterexample fixture](https://github.com/gh-intel/sisakulint/blob/v0.4.5/actions/rules/examples/true-negative/private-key-in-secrets/app-token.yml).

### `private-key-in-secrets.ssh-key`

```text
a step of the job {job} passes a secret to {input} of {action}
```

**Consequence:** The private SSH key lasts until someone removes its public key, and whoever reads the secret can fetch, and with a deploy key that can write, push to every repository that accepts the key.

**Remedy:** Keep the private key outside the repository secrets, use the GITHUB_TOKEN or an installation token of a GitHub App that expires, or keep the secret in an environment with required reviewers.

[Finding fixture](https://github.com/gh-intel/sisakulint/blob/v0.4.5/actions/rules/examples/true-positive/private-key-in-secrets/ssh-key.release.yml) · [Counterexample fixture](https://github.com/gh-intel/sisakulint/blob/v0.4.5/actions/rules/examples/true-negative/private-key-in-secrets/ssh-key.yml).

## Automatic fixes

This rule declares **no automatic fix**. Follow the remedy for the finding and review the workflow’s behavior after changing it.

## Coverage and uncertainty

These declarations are part of the rule, not exceptions to ignore. An undetected form produces no finding of the stated kind. An inconclusive result identifies a place the analysis could not decide. A false-positive form describes a known case where the reported consequence does not occur.

### Undetected forms

The registry explains why each form does not produce the finding kinds listed. `no-added-gain` concerns this rule’s threat; it is not a general safe-workflow verdict. Forms marked `todo` or `limitation` can still have the reported consequence.

{{< details "3 declared undetected forms" >}}

- **`key-file-run`** — A run step that writes a secret to a key file and reads the file, such as echo "$KEY" &gt; key.pem followed by openssl, ssh -i or a signer of a JWT: the rule reads only the private key inputs of the actions it knows, and does not read what a run does with a secret. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`other-action-key`** — A secret in the private key input of an action other than actions/create-github-app-token, actions/checkout and webfactory/ssh-agent, such as key of shimataro/ssh-key-action: the rule reads only private-key, ssh-key and ssh-private-key of those three actions. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`remote-callee`** — A job or a step inside a reusable workflow of another repository (uses: owner/repo/.github/workflows/&lt;file&gt;@&lt;ref&gt;) whose content the fact workflow.definition does not give. For every rule: a run that does not ask the fact (a run without --online and without the answer in --facts). For a quality rule, also: a run where the linter asked the fact and got no answer (an answer of unknown: the GitHub API did not give the file), and a call deeper than the 3 levels of reusable workflows that the linter reads, for which the linter does not ask the fact. The rule reads a reusable workflow of another repository only from the answer of workflow.definition. For a rule that is not a quality rule (a rule with a threat), the last two forms are the inconclusive kind remote-callee-unknown, not this form. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.

{{< /details >}}

### Known false-positive forms

A fact listed for a form can remove that finding when the answer rules out its consequence.

The documented registry declares no entries in this category. This is not a claim of complete detection.

## Inspect this rule

With `sisakulint` on `PATH`:

```bash
sisakulint --explain private-key-in-secrets
sisakulint --root . --rule private-key-in-secrets --format json
sisakulint --examples=private-key-in-secrets --html private-key-in-secrets-examples.html
```

The first command prints the complete rule contract. The second runs only this rule on the current repository. The third renders the release’s embedded examples using each example’s own fact answers. When a repository fact is needed, supply `--repo owner/name` together with appropriate `--facts`, `--fact`, or `--online` options.

## Sources

- [Rule declaration and implementation, v0.4.5](https://github.com/gh-intel/sisakulint/blob/v0.4.5/actions/rules/privatekeyinsecrets.go).
- [Released finding fixtures](https://github.com/gh-intel/sisakulint/tree/v0.4.5/actions/rules/examples/true-positive/private-key-in-secrets).
- [Released counterexample fixtures](https://github.com/gh-intel/sisakulint/tree/v0.4.5/actions/rules/examples/true-negative/private-key-in-secrets).
- [Registry contract](https://github.com/gh-intel/sisakulint/blob/v0.4.5/actions/lint/schema/registry-v0.json) and [rule selection](https://github.com/gh-intel/sisakulint/blob/v0.4.5/actions/lint/defaultrun.go).
- [CLI and report behavior](https://github.com/gh-intel/sisakulint/blob/v0.4.5/README.md).
