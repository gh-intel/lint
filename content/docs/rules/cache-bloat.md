---
title: "cache-bloat"
weight: 102
---

# `cache-bloat`

**Quality rule**

A step saves under a new key the content of a cache that restore-keys restored from another key, so the content of the older caches stays in each new cache.

This page follows the [Rule declaration](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/cachebloat.go) and its released registry. [All current rules and reference version]({{< ref "docs/rules/_index.md" >}}).

<!-- sisakulint-rule-lesson:start -->

## Understand the problem

Cache keys determine not just reuse, but how old files are carried forward. Restoring an older cache by prefix and then saving its contents under a new per-run key can preserve every stale entry while adding more. Over time this can increase storage, transfer time, and cache eviction pressure.

### Follow the example

The fixture makes the primary key unique with `github.run_id` and supplies a broad restore prefix. Each run can restore the previous cache and publish the accumulated directory as a fresh cache. A unique key prevents an exact hit, but does not make the restored data a clean baseline.

The following YAML is an analysis example adapted from the released fixtures. Its action references, sample files, and supplied facts illustrate the rule; they are not a deployment recipe.

```yaml
on: push
jobs:
  primes:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - name: update cache on every commit
        uses: actions/cache@v4
        with:
          path: prime-numbers
          key: primes-${{ runner.os }}-${{ github.run_id }}
          restore-keys: |
            primes-${{ runner.os }}
      - run: ./generate-primes.sh
```

### Change the relevant boundary

Choose keys tied to the dependencies or inputs that define useful cache content, and avoid repeatedly republishing an accumulated fallback without cleanup. The comparison separates restore and save, restores by an exact key, and saves only when that key was not found. This is a schematic restore/save contrast: its example paths and omitted generate-primes step are not a replacement build recipe. Retain the real generation or build step between restore and save, and use its actual cache directory in both actions. Tune that strategy to the tool's actual cache behavior and required invalidation.

```yaml
on: push
jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - name: Restore cached Prime Numbers
        id: cache-prime-numbers-restore
        uses: actions/cache/restore@v5
        with:
          key: ${{ runner.os }}-prime-numbers
          path: |
            path/to/dependencies
            some/other/dependencies
      - name: Always Save Prime Numbers
        id: cache-prime-numbers-save
        if: always() && steps.cache-prime-numbers-restore.outputs.cache-hit != 'true'
        uses: actions/cache/save@v5
        with:
          key: ${{ steps.cache-prime-numbers-restore.outputs.cache-primary-key }}
          path: |
            path/to/dependencies
            some/other/dependencies
```

### Read the result in context

This is a quality finding about accumulation, not proof of cache poisoning. A clean cache can still have an untrusted writer, and a large cache can be intentional. Review storage and build behavior separately from the security boundaries of cache scope and write permission.

| Input | Selected-rule result | Exit status |
|---|---|---|
| Problem example | `cache-bloat.partial-restore` (1 quality confirmed) | `0` |
| Comparison example | No finding from this selected rule | `0` |

These results were reproduced with the official **v0.5.0** binary, selecting only this rule and using the corresponding fixture facts. No workflow command was executed. A zero result for the comparison is scoped to this rule and these facts; other rules can still report findings. Quality findings do not set security exit bits.

[Problem source](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-positive/cache-bloat/partial-restore.yml) · [Problem facts](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-positive/cache-bloat/partial-restore.facts.json) · [Comparison source](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-negative/cache-bloat/partial-restore.yml) · [Comparison facts](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-negative/cache-bloat/partial-restore.facts.json). The sources retain the fixture authors’ situation and expected-behavior notes. The displayed comparisons include focused editorial changes where a test counterexample alone would not provide a useful remedy.

To inspect the problem fixture, save its source and fact file in one directory and run:

```bash
sisakulint --root . --rule cache-bloat \
  --facts partial-restore.facts.json \
  partial-restore.yml
```

**Related checks:** [cache-poisoning]({{< ref "docs/rules/cache-poisoning.md" >}}) · [missing-timeout-minutes]({{< ref "docs/rules/missing-timeout-minutes.md" >}}).

<!-- sisakulint-rule-lesson:end -->

## Scope and selection

| Property | Behavior |
|---|---|
| Rule ID | `cache-bloat` |
| Inputs | workflow files |
| Default selection | `always` |

Runs in the default selection unless `--skip-rule` excludes it.

This is a reliability or maintainability rule. Its findings appear in `quality_findings`. They have no security severity or CVSS, and set no exit-code bit unless `--fail-on-quality cache-bloat` names the rule, which adds 32 to the exit code when it reports a finding.

**Expected state:** A cache is saved only by a run in which restore-keys restored no older cache.

## Findings and remedies

The detection text below is the release registry’s template. Braced names stand for report arguments; it is not an example of scan output.

### `cache-bloat.partial-restore`

```text
the step may save under a new key the content of an older cache that restore-keys restored; the events on which the step may save: {saves_on}
```

**Consequence:** The content of the older caches stays in each new cache, so the new cache grows and takes longer to restore and to save; when the caches of the repository pass the cache limit, GitHub deletes the caches used least recently.

**Remedy:** Save the cache only in runs in which restore-keys restores no older cache (for example, a push run that builds without a restore), or remove restore-keys from the step.

[Finding fixture](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-positive/cache-bloat/partial-restore.yml) · [Counterexample fixture](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/examples/true-negative/cache-bloat/partial-restore.yml).

## Automatic fixes

This rule declares **no automatic fix**. Follow the remedy for the finding and review the workflow’s behavior after changing it.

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

With `sisakulint` on `PATH`:

```bash
sisakulint --explain cache-bloat
sisakulint --root . --rule cache-bloat --format json
sisakulint --examples=cache-bloat --html cache-bloat-examples.html
```

The first command prints the complete rule contract. The second runs only this rule on the current repository. The third renders the release’s embedded examples using each example’s own fact answers. When a repository fact is needed, supply `--repo owner/name` together with appropriate `--facts`, `--fact`, or `--online` options.

## Sources

- [Rule declaration and implementation, v0.5.0](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/cachebloat.go).
- [Released finding fixtures](https://github.com/gh-intel/sisakulint/tree/v0.5.0/actions/rules/examples/true-positive/cache-bloat).
- [Released counterexample fixtures](https://github.com/gh-intel/sisakulint/tree/v0.5.0/actions/rules/examples/true-negative/cache-bloat).
- [Registry contract](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/lint/schema/registry-v0.json) and [rule selection](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/lint/defaultrun.go).
- [CLI and report behavior](https://github.com/gh-intel/sisakulint/blob/v0.5.0/README.md).
