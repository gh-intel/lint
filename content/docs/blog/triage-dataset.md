---
title: "Historical Triage Notes (2026)"
weight: 1
---

# Historical Triage Notes: January–March 2026

The original version of this page, dated **2026-03-06**, collected issue reports and pull requests associated with an external triage workflow. The public issue and PR references below are retained as a historical record. They concern the previous implementation; they are not a measurement of the rewritten engine.

## What these records show

A report and the pull request responding to it are different records about the same underlying problem. Counting both as “triaged findings” does not yield a false-positive rate, detection rate or independent evaluation sample. A merged fix also does not prove that every occurrence of a finding was exploitable or resolved.

The old page combined scanner bug reports, proposed fixes, agent classifications and scan-report summaries. It described “45 items” as 27 finding issues plus 18 fix PRs. That mixed count is useful for tracing work, but it must not be presented as 45 independent security assessments. The table also includes #378 as an additional reference.

## Relationship to the rewritten engine

The [released migration guide](https://github.com/gh-intel/sisakulint/blob/v0.5.0/MIGRATION.md) explains the replacement of the earlier implementation in v0.4.0. Rule identifiers, output, configuration, certainty and exit codes changed. Some former rules are now quality checks, some became model diagnostics, and some were removed.

The current CLI reports findings, conditions, inconclusive locations and offered fixes. It does not itself operate the separate issue-writing and pull-request triage service described by this historical dataset. A historical bot-authored PR is not evidence that a current CLI invocation automatically repairs the scanner or validates its own findings.

For current behavior, use the [rule catalog]({{< ref "docs/rules/_index.md" >}}), the [CLI reference]({{< ref "docs/cli.md" >}}), and the version-pinned [case studies]({{< ref "docs/advisory/_index.md" >}}). Evaluate a current report against the actual workflow, facts and engine version; do not translate an old “TP” or “FP” label into current certainty mechanically.

## Reading the historical table

The classifications and statuses below are those recorded in the March 2026 snapshot, not a fresh adjudication or a statement of present PR status. Rule names are historical labels. Follow the linked public record for its discussion and current state. “FP” means the earlier triage considered the reported issue a false positive; “Bug” includes scanner or infrastructure failures.

### Week 1 (2026-01-06 – 2026-01-11): 12 items {#week-1-2026-01-06--2026-01-11--12-items}

| # | Issue/PR | Type | Classification | Rule | Target Repo | Rationale |
|---|---------|------|----------------|------|-------------|-----------|
| 1 | [#234](https://github.com/gh-intel/sisakulint/issues/234) | Issue | FP | syntax (parser) | anthropics/claude-code | `description` is a valid workflow key. Missing from allowed keys list in parse_main.go |
| 2 | [#235](https://github.com/gh-intel/sisakulint/pull/235) | PR (HikaruEgashira) | Recorded as merged | syntax | — | Fix for #234 |
| 3 | [#240](https://github.com/gh-intel/sisakulint/issues/240) | Issue | FP | cache-poisoning | — | The historical report concerns `base.ref` (target branch), rather than the PR head |
| 4 | [#241](https://github.com/gh-intel/sisakulint/pull/241) | PR | Recorded as merged | cache-poisoning | — | Fix for #240 |
| 5 | [#242](https://github.com/gh-intel/sisakulint/issues/242) | Issue | FP (2 findings) | cond, expression | ophub/fnnas | (a) Multi-expression conditions `${{ A }} == ${{ B }}` flagged as "always true"; (b) `cancelled()` treated as undefined function |
| 6 | [#245](https://github.com/gh-intel/sisakulint/issues/245) | Issue | FP | cond | — | Same root cause as #242 |
| 7 | [#246](https://github.com/gh-intel/sisakulint/issues/246) | Issue | Bug | cond, expression | — | Auto-fix functionality broken for these rules |
| 8 | [#247](https://github.com/gh-intel/sisakulint/pull/247) | PR | Recorded as merged | cond | — | Fix for #242/#245/#246 |
| 9 | [#249](https://github.com/gh-intel/sisakulint/issues/249) | Issue | FP | permissions | — | `permissions: read-all` is valid (used by OpenSSF Scorecard). Missing from switch statement |
| 10 | [#250](https://github.com/gh-intel/sisakulint/pull/250) | PR | Recorded as merged | permissions | — | Fix for #249 |
| 11 | [#251](https://github.com/gh-intel/sisakulint/issues/251) | Issue | FP | artifact-poisoning | — | The historical report concerned a download to `/tmp`, outside the workspace path involved in that report |
| 12 | [#252](https://github.com/gh-intel/sisakulint/pull/252) | PR | Recorded as merged | artifact-poisoning | — | Fix for #251 |

### Week 3–4 (2026-01-24 – 2026-02-01): 6 items {#week-34-2026-01-24--2026-02-01--6-items}

| # | Issue/PR | Type | Classification | Rule | Target Repo | Rationale |
|---|---------|------|----------------|------|-------------|-----------|
| 13 | [#307](https://github.com/gh-intel/sisakulint/issues/307) | Issue | FP | impostor-commit | github/copilot-sdk | Valid commit on `releases/v5` branch flagged as impostor |
| 14 | [#308](https://github.com/gh-intel/sisakulint/issues/308) | Issue | FP (3 findings) | untrusted-checkout, cache-poisoning, code-injection | google/langextract | Job-level `if: github.event_name == 'pull_request'` limits that job to `pull_request`, but the old rules checked workflow-level triggers |
| 15 | [#309](https://github.com/gh-intel/sisakulint/issues/309) | Issue | FP (2 findings) | permissions, impostor-commit | nexmoe/VidBee | (a) Job-level permissions defined but workflow-level flagged as missing; (b) valid main branch commit flagged as impostor |
| 16 | [#310](https://github.com/gh-intel/sisakulint/issues/310) | Issue | FP | artifact-poisoning | OpenBMB/VoxCPM | The old rule reported an artifact overwrite without a checkout step in this job |
| 17 | [#311](https://github.com/gh-intel/sisakulint/pull/311) | PR | Recorded as merged | permissions | — | Fix for #309 |
| 18 | [#312](https://github.com/gh-intel/sisakulint/pull/312) | PR | Recorded as merged | artifact-poisoning | — | Fix for #310 |

*Note: #308 was fixed by [#315](https://github.com/gh-intel/sisakulint/pull/315) (by ultra-supara, introducing `JobTriggerAnalyzer`). Not a bot PR, not counted in 45.*

### Week 5–6 (2026-02-04 – 2026-02-17): 9 items {#week-56-2026-02-04--2026-02-17--9-items}

| # | Issue/PR | Type | Classification | Rule | Target Repo | Rationale |
|---|---------|------|----------------|------|-------------|-----------|
| 19 | [#324](https://github.com/gh-intel/sisakulint/issues/324) | Issue | FP | impostor-commit | j178/prek | Annotated tag object SHA differs from commit SHA; valid commit flagged |
| 20 | [#328](https://github.com/gh-intel/sisakulint/issues/328) | Issue | FP | artipacked | — | Auto-fix unconditionally adds `persist-credentials: false`, breaking workflows that need git credentials for `git push` |
| 21 | [#329](https://github.com/gh-intel/sisakulint/pull/329) | PR | Recorded as merged | artipacked | — | Fix for #328: guard condition checking for upload-artifact |
| 22 | [#333](https://github.com/gh-intel/sisakulint/issues/333) | Issue | FP (2 findings) | impostor-commit, cache-poisoning | koala73/worldmonitor | (a) Annotated tag handling; (b) `swatinem/rust-cache` false alert |
| 23 | [#334](https://github.com/gh-intel/sisakulint/pull/334) | PR | Recorded as merged | impostor-commit, cache-poisoning | — | Fix for #324/#333 |
| 24 | [#335](https://github.com/gh-intel/sisakulint/issues/335) | Issue | FP | parser | nearai/ironclaw | YAML anchors (`&name`) and aliases (`*name`) flagged as syntax errors |
| 25 | [#336](https://github.com/gh-intel/sisakulint/pull/336) | PR | Recorded as merged | parser | — | Fix for #335: added `dereferenceAlias()` helper |
| 26 | [#337](https://github.com/gh-intel/sisakulint/issues/337) | Issue | FP | parser | — | `dependabot.yml` validated as workflow file, reporting missing `on:`/`jobs:` |
| 27 | [#338](https://github.com/gh-intel/sisakulint/pull/338) | PR | Recorded as merged | parser | — | Fix for #337 |

### Week 6–7 (2026-02-18 – 2026-02-27): 10 items {#week-67-2026-02-18--2026-02-27--10-items}

| # | Issue/PR | Type | Classification | Rule | Target Repo | Rationale |
|---|---------|------|----------------|------|-------------|-----------|
| 28 | [#339](https://github.com/gh-intel/sisakulint/issues/339) | Issue | FP | dependabot-github-actions | — | Remote scan mode uses `os.Stat()` on local filesystem |
| 29 | [#340](https://github.com/gh-intel/sisakulint/pull/340) | PR | Recorded as merged | dependabot-github-actions | — | Fix for #339 |
| 30 | [#341](https://github.com/gh-intel/sisakulint/issues/341) | Issue | FP | toctou | google/langextract | `JobTriggerAnalyzer` (PR #315) was not applied to TOCTOU rule variant |
| 31 | [#342](https://github.com/gh-intel/sisakulint/pull/342) | PR | Recorded as merged | toctou | — | Fix for #341 |
| 32 | [#344](https://github.com/gh-intel/sisakulint/issues/344) | Issue | FP | parser | — | #338 fix not deployed to API server; dependabot.yml FP recurrence |
| 33 | [#346](https://github.com/gh-intel/sisakulint/issues/346) | Issue | FP | commit-sha | — | Local action references (`./my-action`) do not have a remote action ref to pin |
| 34 | [#347](https://github.com/gh-intel/sisakulint/pull/347) | PR | Recorded as merged | commit-sha | — | Fix for #346 |
| 35 | [#348](https://github.com/gh-intel/sisakulint/issues/348) | Issue | Bug | infra | — | Lambda deployment outdated |
| 36 | [#349](https://github.com/gh-intel/sisakulint/issues/349) | Issue | FP | impostor-commit | — | API rate-limiting causes `getTags()` to return empty; all fallback checks fail, falling through to `isImpostor: true` |
| 37 | [#350](https://github.com/gh-intel/sisakulint/pull/350) | PR | Recorded as merged | impostor-commit | — | Fix for #349: fail-open on API errors |

### Week 8–9 (2026-03-01 – 2026-03-03): 8 items {#week-89-2026-03-01--2026-03-03--8-items}

| # | Issue/PR | Type | Classification | Rule | Target Repo | Rationale |
|---|---------|------|----------------|------|-------------|-----------|
| 38 | [#370](https://github.com/gh-intel/sisakulint/issues/370) | Issue | FP | impostor-commit | gsd-build/get-shit-done | Official tagged commits (v4.3.1, v4.4.0) flagged as impostor |
| 39 | [#371](https://github.com/gh-intel/sisakulint/issues/371) | Issue | FP | code-injection | — | `head.sha` is always 40-char hex; cannot contain shell metacharacters |
| 40 | [#372](https://github.com/gh-intel/sisakulint/pull/372) | PR | Recorded as merged | code-injection | — | Fix for #371 |
| 41 | [#373](https://github.com/gh-intel/sisakulint/issues/373) | Issue | FP | impostor-commit | dtolnay/rust-toolchain | Non-default branches (`stable`, `nightly`) used as version identifiers; reachability check only compared against default branch |
| 42 | [#374](https://github.com/gh-intel/sisakulint/pull/374) | PR | Recorded as merged | impostor-commit | — | Fix for #373 |
| 43 | [#375](https://github.com/gh-intel/sisakulint/issues/375) | Issue | FP | secret-exfiltration | — | Webhook URL used as curl destination misidentified as data exfiltration |
| 44 | [#376](https://github.com/gh-intel/sisakulint/pull/376) | PR | Recorded as open | secret-exfiltration | — | Fix for #375 (superseded by #378) |
| 45 | [#377](https://github.com/gh-intel/sisakulint/issues/377) | Issue | FP (2 findings) | secret-exfiltration | — | (a) Shell line continuation (`\`) breaks `matchesLegitPattern`; (b) secret used as curl URL positional arg misidentified as data payload |
| — | [#378](https://github.com/gh-intel/sisakulint/pull/378) | PR | Recorded as merged | secret-exfiltration | — | Fix for #375/#377 |

## Engineering lessons from the records

The historical cases are useful as design questions for a new analysis engine. The connections below are interpretations of the linked records, not a claim that the old fixes or their measured accuracy automatically carried into the rewrite.

| Historical failure pattern | Question for current analysis | Current documentation |
|---|---|---|
| A workflow-level trigger ignored a narrower job condition (#308, #341) | Does reachability reasoning use the condition at the actual job or step? | [Architecture]({{< ref "docs/architecture.md" >}}) and [code-injection]({{< ref "docs/rules/code-injection.md" >}}) |
| A valid commit on another branch was treated as an impostor (#307, #373) | What repository membership fact is being established, and what happens when it is unknown? | [impostor-commit]({{< ref "docs/rules/impostor-commit.md" >}}) |
| A fix removed Git authentication needed later (#328) | What side effect does the proposed edit have, and which later uses were checked? | [artipacked]({{< ref "docs/rules/artipacked.md" >}}) and [fix design]({{< ref "docs/architecture.md" >}}) |
| Remote scan logic read local files (#339) | Which snapshot and filesystem supplies each fact? | [CLI source modes]({{< ref "docs/cli.md" >}}) |
| A destination secret was confused with secret payload (#375, #377) | Is the secret an endpoint credential, transmitted data or a transformed value? | [secret-exfiltration]({{< ref "docs/rules/secret-exfiltration.md" >}}) |

For regression work, preserve the small input that exposed the failure and a counterexample that should remain unreported. A bugfix PR records a proposed change; the paired inputs explain the distinction the analysis must preserve. The rewritten registry's examples and declared limits make those distinctions visible without treating a historical issue label as a current verdict.

## Re-evaluating an old report

1. Recover the exact workflow and repository revision discussed in the issue.
2. Record the scanner version, selected rules, supplied facts and accepted inconclusive locations.
3. Run the current scanner and inspect `certainty`, conditions and any model diagnostics. Keep quality findings separate from security findings.
4. Compare the supported rule form and documented limitations with the actual attack path. A generic warning on the same file is not confirmation of the original issue.
5. Record the reviewed change and rescan. A fix being offered is not proof that every related vulnerability is resolved.

## Sources

- [Original published snapshot](https://github.com/gh-intel/lint/blob/83683cd4d80d5feab5a043dc159cb8d54c056f12/content/docs/blog/triage-dataset.md)
- Public issue and pull request discussions linked in the historical table
- [v0.5.0 README](https://github.com/gh-intel/sisakulint/blob/v0.5.0/README.md)
- [v0.5.0 migration guide](https://github.com/gh-intel/sisakulint/blob/v0.5.0/MIGRATION.md)
