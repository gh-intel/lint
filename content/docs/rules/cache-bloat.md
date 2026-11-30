---
title: "cache-bloat"
weight: 102
---

# `cache-bloat`

**sisakulint v0.4.2 · Quality rule**

A step saves under a new key the content of a cache that restore-keys restored from another key, so the content of the older caches stays in each new cache.

This page follows the [v0.4.2 rule declaration](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/rules/cachebloat.go) and the registry emitted by that release. [All current rules]({{< ref "docs/rules/_index.md" >}}).

## Scope and selection

| Property | v0.4.2 behavior |
|---|---|
| Rule ID | `cache-bloat` |
| Inputs | workflow files |
| Default selection | `always` |

Runs in the default selection unless `--skip-rule` excludes it.

This is a reliability or maintainability rule. Its findings appear in `quality_findings`. They have no security severity or CVSS, and do not set an exit-code bit.

**Expected state:** A cache is saved only by a run in which restore-keys restored no older cache.

## Findings and remedies

The detection text below is the release registry’s template. Braced names stand for report arguments; it is not an example of scan output.

### `cache-bloat.partial-restore`

```text
the step may save under a new key the content of an older cache that restore-keys restored; the events on which the step may save: {saves_on}
```

**Consequence:** The content of the older caches stays in each new cache, so the new cache grows and takes longer to restore and to save; when the caches of the repository pass the cache limit, GitHub deletes the caches used least recently.

**Remedy:** Save the cache only in runs in which restore-keys restores no older cache (for example, a push run that builds without a restore), or remove restore-keys from the step.

[Finding fixture](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/rules/examples/true-positive/cache-bloat/partial-restore.yml) · [Counterexample fixture](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/rules/examples/true-negative/cache-bloat/partial-restore.yml). These are files in the public v0.4.2 tag.

## Automatic fixes

This rule declares **no automatic fix** in v0.4.2. Follow the remedy for the finding and review the workflow’s behavior after changing it.

## Coverage and uncertainty

These declarations are part of the rule, not exceptions to ignore. An undetected form produces no finding of the stated kind. An inconclusive result identifies a place the analysis could not decide. A false-positive form describes a known case where the reported consequence does not occur.

### Undetected forms

The registry explains why each form does not produce the finding kinds listed. `no-added-gain` concerns this rule’s threat; it is not a general safe-workflow verdict. Forms marked `todo` or `limitation` can still have the reported consequence.

{{< details "5 declared undetected forms" >}}

- **`expression-restore-keys`** — Restore-keys written only as ${{ }}, whose value may be empty when the workflow runs; with an empty value, the step restores no cache of another key. Applies to all finding kinds of this rule. Registry status: `limitation`; decided by `run-time`.
- **`key-prefix`** — A restore without restore-keys whose key is a prefix of the key that a later step saves; GitHub restores a cache whose key starts with the prefix. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`other-action`** — A cache of another action, such as the cache input of actions/setup-node; or, in a composite action of another repository, an actions/cache/restore and a later save, or actions/cache when action.definition has no answer for the composite action (a run without --online and without the answer in --facts). Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.
- **`path-spelling`** — A restore and a save that name one directory in two spellings, such as ~/.npm and /home/runner/.npm; the rule compares the lines of path as text. Applies to all finding kinds of this rule. Registry status: `todo`; requires `same-file`.
- **`remote-callee`** — A job or a step inside a reusable workflow of another repository (uses: owner/repo/.github/workflows/&lt;file&gt;@&lt;ref&gt;) whose content the fact workflow.definition does not give. For every rule: a run that does not ask the fact (a run without --online and without the answer in --facts). For a quality rule, also: a run where the linter asked the fact and got no answer (an answer of unknown: the GitHub API did not give the file), and a call deeper than the 3 levels of reusable workflows that the linter reads, for which the linter does not ask the fact. The rule reads a reusable workflow of another repository only from the answer of workflow.definition. For a rule that is not a quality rule (a rule with a threat), the last two forms are the inconclusive kind remote-callee-unknown, not this form. Applies to all finding kinds of this rule. Registry status: `todo`; requires `fact`.

{{< /details >}}

### Known false-positive forms

A fact listed for a form can remove that finding when the answer rules out its consequence.

{{< details "1 declared known false-positive forms" >}}

- **`pruned-path`** — A path whose content the build or the tool prunes on each run, so that the content of the older caches does not stay in the new cache. Applies to all finding kinds of this rule. Registry status: `limitation`; decided by `run-time`.

{{< /details >}}

## Inspect this rule

With the v0.4.2 binary on `PATH`:

```bash
sisakulint --explain cache-bloat
sisakulint --root . --rule cache-bloat --format json
sisakulint --examples=cache-bloat --html cache-bloat-examples.html
```

The first command prints the complete rule contract. The second runs only this rule on the current repository. The third renders the release’s embedded examples using each example’s own fact answers. When a repository fact is needed, supply `--repo owner/name` together with appropriate `--facts`, `--fact`, or `--online` options.

## Sources

- [Rule declaration and implementation, v0.4.2](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/rules/cachebloat.go).
- [Released finding fixtures](https://github.com/gh-intel/sisakulint/tree/v0.4.2/actions/rules/examples/true-positive/cache-bloat).
- [Released counterexample fixtures](https://github.com/gh-intel/sisakulint/tree/v0.4.2/actions/rules/examples/true-negative/cache-bloat).
- [Registry contract](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/lint/schema/registry-v0.json) and [rule selection](https://github.com/gh-intel/sisakulint/blob/v0.4.2/actions/lint/defaultrun.go).
- [CLI and report behavior](https://github.com/gh-intel/sisakulint/blob/v0.4.2/README.md).
