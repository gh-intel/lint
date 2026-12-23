---
title: "private-key-in-secrets"
weight: 112
---

# `private-key-in-secrets`

**Quality rule**

A step passes a secret to private-key of actions/create-github-app-token, ssh-key of actions/checkout or ssh-private-key of webfactory/ssh-agent, so a private key that does not expire is kept in the secrets of the repository or the organization.

This page follows the [Rule declaration](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/privatekeyinsecrets.go) and its released registry. [All current rules and reference version]({{< ref "docs/rules/_index.md" >}}).

<!-- sisakulint-rule-lesson:start -->

## Understand the problem

A private key does not expire. When the secrets of a repository or an organization hold the private key of a GitHub App or an SSH key, whoever reads the secret can use the key until someone revokes it. With the App key, they can make installation tokens with every permission of the App. With an SSH key, they can fetch from every repository that accepts the key, and push with a deploy key that can write. This rule reports a step that passes a secret to `private-key` of `actions/create-github-app-token`, `ssh-key` of `actions/checkout`, or `ssh-private-key` of `webfactory/ssh-agent`.

### Follow the example

The released fixture `ssh-key.release.yml` is a release job that passes three private keys from secrets: a deploy key to `actions/checkout`, an SSH key to `webfactory/ssh-agent`, and an App key to `actions/create-github-app-token`. On that fixture, the rule gives one `private-key-in-secrets.app-token` finding and two `private-key-in-secrets.ssh-key` findings. The example keeps only the checkout step, which fetches the repository with the deploy key in `secrets.DEPLOY_KEY`. The rule does not read the name of the secret. A secret named `RELEASE_BOT` in the same input gets the same finding, because the input itself takes a private key.

The following YAML is an analysis example adapted from the released fixtures. Its action references, sample files, and supplied facts illustrate the rule; they are not a deployment recipe.

```yaml
on: push
jobs:
  release:
    runs-on: ubuntu-latest
    timeout-minutes: 10
    permissions: {}
    steps:
      - uses: actions/checkout@11d5960a326750d5838078e36cf38b85af677262 # v4
        with:
          ssh-key: ${{ secrets.DEPLOY_KEY }}
          persist-credentials: false
```

### Change the relevant boundary

A job that only fetches its own repository does not need an SSH key. The comparison removes the `ssh-key` input, so `actions/checkout` fetches with the job's `GITHUB_TOKEN`, which expires when the job ends. It also grants that token `contents: read` in place of `permissions: {}`. This YAML is adapted from the released true-negative fixture `ssh-key.yml`. It keeps the fixture's `actions/checkout` step without its `ssh-key: ${{ vars.DEPLOY_KEY }}` input, and drops the two look-alike actions that test whether the rule compares the whole action name.

Do not move the key into a configuration variable to clear the finding. The rule reads only a secret in the input, so `vars.DEPLOY_KEY` gives no finding, but GitHub keeps the value of a configuration variable as plain text. An installation token of a GitHub App also expires. When `actions/create-github-app-token` makes that token from a private key in secrets, the rule reports `private-key-in-secrets.app-token` instead.

For the App key, the remedy moves the key out of the repository secrets, for example into a key management service that signs the App's JWT. The remedy also allows a secret in an environment with required reviewers. The rule does not read the job's `environment`, so the step still gets the finding in that case.

```yaml
on: push
jobs:
  release:
    runs-on: ubuntu-latest
    timeout-minutes: 10
    permissions: {contents: read}
    steps:
      - uses: actions/checkout@11d5960a326750d5838078e36cf38b85af677262 # v4
        with:
          persist-credentials: false
```

### Read the result in context

This rule runs when explicitly selected (`default_run: named`). The [v0.5.0 README](https://github.com/gh-intel/sisakulint/blob/v0.5.0/README.md) gives the reason: keeping the key in secrets is how the README of the action shows it, so the rule is for teams whose policy keeps the key elsewhere, such as in a key management service. It is a quality rule, so its finding has no severity and sets no exit-code bit unless `--fail-on-quality private-key-in-secrets` names it. The rule reads only the three inputs named above. A `run` step that writes a secret to a key file and reads the file, such as `echo "$KEY" > key.pem` followed by `openssl`, is not reported. Neither is the private key input of another action, such as `key` of `shimataro/ssh-key-action`.

| Input | Selected-rule result | Exit status |
|---|---|---|
| Problem example | `private-key-in-secrets.ssh-key` (1 quality confirmed) | `0` |
| Comparison example | No finding from this selected rule | `0` |

These results were reproduced with the official **v0.5.0** binary, selecting only this rule and using the corresponding fixture facts. No workflow command was executed. A zero result for the comparison is scoped to this rule and these facts; other rules can still report findings. Quality findings do not set security exit bits.

[Problem source](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-positive/private-key-in-secrets/ssh-key.release.yml) · [Problem facts](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-positive/private-key-in-secrets/ssh-key.release.facts.json) · [Comparison source](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-negative/private-key-in-secrets/ssh-key.yml) · [Comparison facts](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-negative/private-key-in-secrets/ssh-key.facts.json). The sources retain the fixture authors’ situation and expected-behavior notes. The displayed comparisons include focused editorial changes where a test counterexample alone would not provide a useful remedy.

To inspect the problem fixture, save its source and fact file in one directory and run:

```bash
sisakulint --root . --rule private-key-in-secrets \
  --facts ssh-key.release.facts.json \
  ssh-key.release.yml
```

**Related checks:** [permissions]({{< ref "docs/rules/permissions.md" >}}) · [artipacked]({{< ref "docs/rules/artipacked.md" >}}) · [credentials]({{< ref "docs/rules/credentials.md" >}}).

<!-- sisakulint-rule-lesson:end -->

## Scope and selection

| Property | Behavior |
|---|---|
| Rule ID | `private-key-in-secrets` |
| Inputs | workflow files |
| Default selection | `named` |

Runs only when explicitly selected: `--rule private-key-in-secrets` runs it alone, and `--add-rule private-key-in-secrets` runs it together with the default selection.

This is a reliability or maintainability rule. Its findings appear in `quality_findings`. They have no security severity or CVSS, and set no exit-code bit unless `--fail-on-quality private-key-in-secrets` names the rule, which adds 32 to the exit code when it reports a finding.

**Expected state:** A private key is kept where a workflow does not read it whole, such as a key management service that signs the JWT of a GitHub App, or a token that expires is used in place of an SSH key.

## Findings and remedies

The detection text below is the release registry’s template. Braced names stand for report arguments; it is not an example of scan output.

### `private-key-in-secrets.app-token`

```text
a step of the job {job} passes a secret to private-key of actions/create-github-app-token
```

**Consequence:** The private key of the GitHub App lasts until someone revokes it, and whoever reads the secret can make installation tokens with every permission of the App.

**Remedy:** Keep the private key outside the repository secrets, for example in a key management service that signs the JWT of the App, or keep the secret in an environment with required reviewers.

[Finding fixture](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-positive/private-key-in-secrets/app-token.yml) · [Counterexample fixture](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-negative/private-key-in-secrets/app-token.yml).

### `private-key-in-secrets.ssh-key`

```text
a step of the job {job} passes a secret to {input} of {action}
```

**Consequence:** The private SSH key lasts until someone removes its public key, and whoever reads the secret can fetch, and with a deploy key that can write, push to every repository that accepts the key.

**Remedy:** Keep the private key outside the repository secrets, use the GITHUB_TOKEN or an installation token of a GitHub App that expires, or keep the secret in an environment with required reviewers.

[Finding fixture](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-positive/private-key-in-secrets/ssh-key.release.yml) · [Counterexample fixture](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-negative/private-key-in-secrets/ssh-key.yml).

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

- [Rule declaration and implementation, v0.5.0](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/privatekeyinsecrets.go).
- [Released finding fixtures](https://github.com/gh-intel/sisakulint/tree/v0.5.0/actions/rules/examples/true-positive/private-key-in-secrets).
- [Released counterexample fixtures](https://github.com/gh-intel/sisakulint/tree/v0.5.0/actions/rules/examples/true-negative/private-key-in-secrets).
- [Registry contract](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/lint/schema/registry-v0.json) and [rule selection](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/lint/defaultrun.go).
- [CLI and report behavior](https://github.com/gh-intel/sisakulint/blob/v0.5.0/README.md).
