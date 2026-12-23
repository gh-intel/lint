---
title: "Architecture and threat model"
weight: 30
---

# How sisakulint understands a workflow

sisakulint reads GitHub Actions configuration as a program: events supply values, conditions decide which jobs can run, expressions put values into scripts, and actions or reusable workflows cross repository boundaries. A useful result explains the source of a dangerous value, the operation that receives it, and the assumptions needed for the harm to occur.

The rewritten engine separates those questions into a lossless YAML representation, a typed workflow model, shared analyses, rule declarations, and a fact resolver. This page explains what each layer contributes and how to interpret the boundaries of the result. The [rule tutorials]({{< relref "rules/_index.md" >}}) apply these ideas to individual vulnerabilities.

## From source bytes to a finding

{{< mermaid >}}
flowchart TD
    A["Workflow and action YAML"] --> B["Lossless CST and workflow model"]
    B --> C["Shared analyses and IR views"]
    C --> D["Rules and declared threats"]
    E["Arguments, files and API facts"] --> D
    D --> F["Findings, evidence and conditions"]
    D --> G["Proposed source edits"]
    G --> B
{{< /mermaid >}}

### 1. Preserve the source while understanding its structure

The concrete syntax tree, or **CST**, retains every input byte, including comments and formatting. The workflow model then gives meaning to keys such as `on`, `jobs`, `needs`, `uses`, `permissions`, and `run`. Each model element retains its connection to the source, so a finding can point to the relevant expression and a fix can edit the corresponding bytes.

The model distinguishes an absent field, a present value, a dynamic expression standing for a collection, and an invalid value. These states matter: a missing permission declaration is different from a permission value that cannot be determined. YAML aliases also retain information about the shared source they refer to; changing an anchored value can affect several places.

The parser has a GitHub-specific mode, and the workflow and action-metadata models use the respective GitHub and runner schemas recorded in the release. This is a static model of the supported syntax, with diagnostics for invalid inputs; it does not execute a runner to discover what arbitrary code does.

Sources: [CST](https://github.com/gh-intel/sisakulint/blob/v0.5.0/yaml/cst/v1/doc.go), [workflow model and schema provenance](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/workflow/doc.go).

### 2. Share semantic analysis between rules

Different rules need many of the same answers. Which events can reach a job? Does a value come from an issue author? Is a checkout followed by execution of the checked-out files? Where does a shell command write? Instead of each rule reconstructing these answers independently, shared analyses produce summaries of relevant places in the workflow.

| Shared information | Why it changes the security question |
|---|---|
| Events, activity types, job dependencies and known conditions | A value may be attacker-controlled on one event but unavailable on another; a job that is always skipped cannot perform the operation. |
| Expression references and caller inputs | A composite action's input can carry a caller's issue title into a script even when the action file contains no direct `github.event` reference. |
| Shell syntax, quoting and command arguments | Substitution into shell source, an ordinary argument, and a value later interpreted by `eval` have different consequences. |
| Checkout, artifact and cache operations | A trust boundary can be crossed by files that another run or actor produced, rather than by an expression alone. |
| Secret flows and request destinations | A secret in an environment variable is different from the same secret sent to a destination whose trust is unknown. |

The intermediate representation, or **IR**, exposes these summaries through generated views. A rule declares the fields and source operations it reads, and its view exposes that declared set. Summaries are constructed on demand and shared within the IR; shell parsing is also shared. The purpose is consistent reasoning and a clear contract between analysis and rules. This structure alone does not establish a performance advantage over another tool.

The declared views also make interactions between fixes visible. Pinning an action ref, for example, changes a field that other dependency rules can read. Comparing the relevant summaries before and after an edit identifies affected fields, including those read by skipped rules. The engine can therefore tell a reviewer which skipped checks did not assess a semantic change, rather than treating a successful text replacement as complete verification.

Sources: [IR views and summary construction](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/ir/doc.go), [summary comparison](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/ir/diff.go), [unchecked fix effects](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/lint/unchecked.go), [shared taint analysis](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/taint/doc.go), [shell analysis](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/shell/doc.go), [job reachability](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/job/reach.go).

### 3. Apply a rule's declared security model

A rule connects a supported pattern to a threat: who can influence the input, what must already be true, and what the attacker gains. The rule registry supplies the finding kinds, severity, remedies, fix kinds, examples, and declared limitations. Severity comes from the finding-kind declaration rather than an arbitrary value emitted at a particular call site.

Security and quality rules have different contracts. A security finding describes an attacker consequence under its threat model. A quality finding can describe a malformed expression, an unnecessary condition, or maintenance debt without assigning a security severity. Quality findings remain visible in `quality_findings` and contribute an exit-status bit (32) only when `--fail-on-quality` names their rule.

Sources: [engine contract](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/lint/doc.go), [registry schema](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/lint/schema/registry-v0.json), [quality rules](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/lint/quality.go).

## Follow one value: an issue title in shell source

This workflow uses an issue title as part of the script that Bash will parse:

```yaml
name: Issue title
on:
  issues:
    types: [opened]
permissions:
  contents: read
jobs:
  greet:
    runs-on: ubuntu-latest
    steps:
      - run: echo "${{ github.event.issue.title }}"
```

The security question is not whether `echo` is a dangerous command. GitHub expands `${{ }}` before the shell parses the script. An attacker-controlled title therefore becomes shell source, including characters that the shell treats as syntax. Shell quotation marks surrounding the expression in the authored script do not prevent that earlier expansion from introducing shell syntax.

For this example, the analysis connects the `issues` event to the controlled title, locates the expression in the `run` script, and reports the supported `code-injection.controlled` pattern when the supplied repository facts establish the relevant condition. The [getting-started guide]({{< relref "getting-started.md" >}}) and [code-injection tutorial]({{< relref "rules/code-injection.md" >}}) explain how to run and interpret that check.

A repair passes the title as data through an environment variable:

```yaml
      - env:
          ISSUE_TITLE: ${{ github.event.issue.title }}
        run: printf '%s\n' "$ISSUE_TITLE"
```

Here the shell parses a fixed script and expands the quoted variable as an argument. The variable's contents are not recursively parsed as shell commands. Passing the variable to `eval`, placing it in code supplied to `bash -c`, or using another interpreter would change that analysis; merely moving a value into `env` is not a universal repair. This is one reason the released `code-injection` automatic fix requires review.

Sources: [code-injection implementation and declarations](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/codeinjection.go), [shell value-versus-source handling](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/shell/doc.go).

## Facts: distinguish a missing answer from a negative answer

Workflow YAML cannot establish every relevant fact. A repository's default token permission, the commit behind a tag, and whether a destination is trusted are examples of information outside that file. Rules ask a resolver for typed queries rather than making their own authenticated GitHub requests.

The resolver distinguishes **found**, **absent**, and **unknown**. A found Boolean may itself be `false`; that is a real answer. Absent means the queried object is known not to exist. Unknown means the run could not obtain an answer and records why. Since v0.4.1, an unanswered fact is not silently replaced with a worst-case value.

The CLI consults explicit `--fact` answers, relevant repository files, a supplied facts file, and enabled API lookup in that order. A source that has no answer allows a later source to answer. The [facts guide]({{< relref "configuration.md#facts-and-conditional-findings" >}}) explains provenance, repository scoping, and offline replay.

Sources: [fact states](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/facts/doc.go), [CLI resolver](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/cli/facts.go).

There is a separate boundary when the implementation cannot construct a query for a location at all. In v0.4.2, checkout/artifact operations inside a remote called workflow, or inputs that cannot be named by a fact, could omit the execution query and proceed as though execution were possible, and an unnameable input could omit the `pull_request_target` policy query. Since v0.4.3, the condition holds a leaf `{"kind": "<fact kind>", "unasked": true}` for each such fact instead. No source can answer that leaf, so the finding is conditional rather than confirmed. Inspect the finding's actual condition and the rule's scope; absence of a fact entry is not evidence that the answer was verified.

Sources: [checkout query boundary](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/untrustedcheckout.go), [artifact query boundary](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/artifactpoisoning.go), [event-policy query boundary](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/lint/eventpolicy.go).

### A reproducible three-way example

Save this as `.github/workflows/permissions.yml` in a separate example directory:

```yaml
name: Build
on: push
jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@d632683dd7b4114ad314bca15554477dd762a938
```

Neither the workflow nor its job declares token permissions. Run the same source with three different answers:

```sh
sisakulint --root . --rule permissions --format json
sisakulint --root . --rule permissions --format json --fact repo.default-token-write=false
sisakulint --root . --rule permissions --format json --fact repo.default-token-write=true
```

| Answer about the repository default | Recorded v0.5.0 result | Exit status |
|---|---|---|
| No answer | `permissions.unwritten`, high, conditional on the default allowing writes | `2` |
| `false` | No finding from the selected rule | `0` |
| `true` | `permissions.unwritten`, high, confirmed | `1` |

These runs select only `permissions` to isolate the fact's effect. They do not assess every rule. A confirmed result establishes the declared permission exposure under the rule's prerequisites; it does not establish that the pinned checkout action is malicious. Likewise, `false` removes this finding without certifying the entire workflow. Write the scopes the job actually needs rather than supplying a convenient answer to silence a result.

Source: [permission rule and its prerequisites](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/rules/permissions.go). The table was reproduced with the official v0.5.0 binary at commit `00fb26fdc2bb46cf0578e6d1fe40852906cd16e5`.

## Certainty and severity answer different questions

| Outcome | What is established | Next step |
|---|---|---|
| Confirmed | The supported finding's condition holds under the recorded answers and declared threat model. | Review the consequence and repair the applicable pattern. |
| Conditional | A declared condition depends on an unanswered fact. | Verify and supply the fact, or repair the workflow so it no longer depends on that condition. |
| Inconclusive | The rule reached a place whose behavior it cannot decide within its supported analysis. | Inspect the producer or code that the finding identifies; an unrelated fact answer cannot resolve the analysis limitation. |
| No reported finding | No selected rule emitted a result for that location. | Check skipped rules, unread definitions, and declared undetected forms before drawing a coverage conclusion. |

A critical conditional finding does not become low severity because its condition is unknown. An inconclusive result also differs from a conditional result: for example, an output from a remote action used in shell source may have an inconclusive producer category rather than a Boolean fact that can be answered. Read the kind and the reason before deciding what evidence is missing.

Sources: [certainty definitions](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/lint/terms.go), [condition evaluation](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/lint/cond.go), [report schema](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/lint/schema/report-v0.json).

## What the attacker is assumed to control

The default threat model counts the additional capability that a flaw gives an attacker beyond the attacker's starting credentials. Its credential premise can include an account with repository read access and a token whose only write permission is Actions. It excludes credentials with stronger repository-changing permissions, and credentials that can approve a deployment as a required environment reviewer.

This distinction explains why a rule can treat the same expression differently across events. On a path where an attacker already controls the relevant workflow and obtains the same capability without the reported flaw, that particular flaw may add no gain. The declaration `no-added-gain` is scoped to that rule's threat. The workflow may still expose a secret or write-capable token, and another rule may report that exposure.

Use `--add-attacker` when the review deliberately includes a supported additional credential. The engine analyzes each added attacker separately; it does not silently combine all added credentials into one actor. This option cannot be combined with automatic fixing. The full credential definitions and prerequisites are part of [`--explain terms`](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/lint/terms.go), not a promise that every possible attacker or organization policy has been modeled.

## Call paths and boundaries

For local composite actions and reusable workflows, caller context can supply the events and inputs relevant to the callee. Since v0.4.2, the report also records `call_paths`: routes from a workflow's `uses` calls to a reported location. These routes help a reviewer find the caller that exposes the action; they are distinct from the finding's data-flow evidence. A call path does not mean every step output or job output has been traced through arbitrary producer code.

Online or supplied definitions can expose remote composite actions to depth 4 and remote reusable workflows to depth 3. Rule coverage within those definitions varies. `unread_uses` identifies external definitions that were not requested; it is report metadata, not a finding or an exit-status bit. A requested definition that cannot be read can instead produce a rule-specific inconclusive finding.

Other boundaries are explicit in the implementation. Reachability reasons over supported event, condition, dependency, and matrix information. It does not execute every possible path. A `uses` step's own `if` is not enough to suppress analysis because an action's pre step can run independently of that condition. Many `steps.*.outputs` and `needs.*.outputs` references are categorized as inconclusive by producer type. JavaScript action bodies, Docker programs, arbitrary external scripts, runtime network activity, and organization controls require the corresponding analysis or operational evidence.

Sources: [caller and taint analysis](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/taint/doc.go), [reachability](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/job/reach.go), [external-definition scope](https://github.com/gh-intel/sisakulint/blob/v0.5.0/README.md#inside-actions-and-reusable-workflows-of-other-repositories), [call-path release notes](https://github.com/gh-intel/sisakulint/releases/tag/v0.4.2).

## How an automatic fix is checked {#fixes}

A fix starts with edits tied to source handles. The editor preserves bytes outside the edits, reads the changed YAML again, and rejects new syntax errors, failed value promises, or unexplained logical-tree changes. Identical edits are deduplicated; other overlaps are rejected.

The analysis engine then reruns the selected rules with the previously recorded fact answers. It rejects a targeted finding that remains, a new confirmed or conditional finding, a changed certainty or condition for a retained finding, and internal errors. For skipped rules, changed IR fields can be listed as unchecked; the skipped rules are not secretly run.

{{< mermaid >}}
flowchart TD
    A["Proposed edits"] --> B["Apply and reparse"]
    B --> C["Rerun selected rules"]
    C --> D{"Verification passes?"}
    D -->|Yes| E["Preview or write changed files"]
    D -->|No| F["Reject the proposed edit set"]
{{< /mermaid >}}

This is a bounded verification contract. Inconclusive findings are excluded from the confirmed/conditional fingerprint comparison, skipped rules do not participate, and the engine does not execute the resulting workflow to prove behavior preservation. The released catalog has 15 fix kinds across 12 rules, and v0.5.0 no longer sorts them into safe and review classes: a run writes the kinds that `--fix` names, or every kind with `--fix=all`. Each kind still declares its possible side effects. Action SHA pinning declares `ref-resolution-assumed`, for example, and the checkout head-SHA fix declares `approved-head-assumed`.

Fix descriptions distinguish the intended change from possible side effects. Disabling persisted checkout credentials can break a later authenticated push; moving an artifact out of the workspace can break a later step's path; replacing a merge checkout with a head checkout changes the code being tested. The registry lists a fix kind's possible side effects, while an individual reported fix records the applicable side-effect identifiers. Review those alongside the diff, especially when the intended workflow behavior matters as much as removing the finding.

Preview with `sisakulint --root . --fix=all --dry-run`, inspect the declared side effects, and rerun analysis after applying changes. The report and status of a fix run describe its pre-edit findings; the `fix` field records the applied changes. The [CI guide]({{< relref "ci-integration.md" >}}) shows how to preserve the reports during a failing check.

Sources: [CST edit validation](https://github.com/gh-intel/sisakulint/blob/v0.5.0/yaml/cst/v1/edit/doc.go), [combined fix verification](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/lint/apply.go), [unchecked rules](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/lint/unchecked.go), [CLI fix reporting](https://github.com/gh-intel/sisakulint/blob/v0.5.0/actions/cli/fix.go).
