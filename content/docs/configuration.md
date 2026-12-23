---
title: "Configuration and facts"
weight: 30
---

# Configuration and facts

sisakulint reads a configuration file **only when you pass `--config FILE`**. It does not automatically discover `.github/sisakulint.yaml` or any other fixed path. This lets the caller choose the analysis policy when reading another repository.

## Create and use a configuration

From a repository that has a `.github` directory:

```sh
sisakulint --init --exclude testdata --fail-on high > .github/sisakulint-config.yaml
sisakulint --root . --config .github/sisakulint-config.yaml
```

`--init` writes a commented YAML template to stdout. The redirection creates the file; the command itself does not create a configuration file at a default path.

For example:

```yaml
exclude:
  - testdata
  - vendor
fail-on: high
fact:
  - 'repo.action-list=["actions/checkout@*","actions/setup-go@*"]'
```

This excludes action metadata under the listed directories, sets the security threshold, and supplies an action list. Supplying `repo.action-list` activates the `action-list` rule. It does not select that rule alone. `.github/workflows` cannot be excluded.

Source: [configuration behavior](https://github.com/gh-intel/sisakulint/blob/00fb26fdc2bb46cf0578e6d1fe40852906cd16e5/README.md#configuration-file), [configuration key definitions](https://github.com/gh-intel/sisakulint/blob/00fb26fdc2bb46cf0578e6d1fe40852906cd16e5/actions/cli/configuration.go).

## Supported keys

| Key | YAML value | Purpose |
|---|---|---|
| `exclude` | List of paths | Exclude paths from repository discovery. |
| `fail-on` | Severity string | Lowest severity contributing bits 1, 2, and 8. |
| `fail-on-quality` | List of quality rule IDs | Add 32 to the exit status when one of these rules reports a finding (v0.5.0). |
| `rule` | List of exact rule IDs | Run only these rules. |
| `skip-rule` | List of exact rule IDs | Skip these rules. |
| `add-rule` | List of exact rule IDs | Run these rules in addition to the selected ones (v0.5.0). |
| `accept` | File path | Read reviewed inconclusive findings to accept. |
| `facts` | File path | Read a facts JSON file. |
| `repo` | `owner/name` string | Identify the repository for repository-scoped facts. |
| `fact` | List of fact-assignment strings | Supply individual fact answers. |
| `add-attacker` | List of attacker credentials | Also analyze each named additional attacker separately. |

Output and per-run options such as `format`, `root`, `online`, and `fix` are not configuration keys. An unknown key, duplicate key, invalid YAML, wrong value type, or unreadable configuration fails with status 66. The removed `no-assumptions` key is also invalid. An ID in `fail-on-quality` that is not a quality rule fails with status 64.

Command-line flags normally replace the corresponding configuration value. `--exclude`, `--fail-on-quality`, `--add-rule`, `--fact`, and `--add-attacker` add to the configured values; an explicit command-line answer wins when the same fact appears in both places. Specifying either `--rule` or `--skip-rule` replaces both selection keys from the file.

Relative paths in `facts` and `accept` are resolved relative to the configuration file's directory. The configuration's `exclude` is ignored when reading only positional files without `--read-all`, or when reading stdin. Values are not shell-expanded: `repo: "$GITHUB_REPOSITORY"` does not read that environment variable. Pass `--repo "$GITHUB_REPOSITORY"` on the command line in CI.

Source: [key types, precedence, and relative paths](https://github.com/gh-intel/sisakulint/blob/00fb26fdc2bb46cf0578e6d1fe40852906cd16e5/actions/cli/configuration.go).

## Facts and conditional findings

A fact is information that the workflow source alone does not establish, such as whether the repository is public or whether a particular checkout is subsequently executed. Since v0.4.1, an unanswered fact stays **unknown**. A finding that depends on its answer is `conditional`; the report records the condition and why the fact has no answer. `--online` is an additional source of answers, not a guarantee that every finding becomes confirmed.

For facts that they can answer, the resolver uses this order:

1. Explicit `--fact` answers, including the `fact` configuration key.
2. Relevant repository files, such as Dependabot or Renovate configuration.
3. The file passed with `--facts`.
4. GitHub API answers when `--online` is enabled.

When a source has no answer, later sources can still answer. A repository-file answer takes priority over a saved facts file, which may describe an earlier revision.

```sh
# Supply a fact that you have verified about the repository being analyzed.
sisakulint --root . --fact 'repo.public=true'

# Ask GitHub and save the facts the run asked for.
# Set GITHUB_TOKEN in the environment and replace OWNER/REPOSITORY.
sisakulint --root . --online --repo OWNER/REPOSITORY --write-facts sisakulint-facts.json

# Reuse those answers without requesting new API answers.
sisakulint --root . --repo OWNER/REPOSITORY --facts sisakulint-facts.json
```

Repository-scoped facts must match the repository of the inputs, which `--repo`, the `repo` key, `--fact 'input.repository="OWNER/REPOSITORY"'`, or `--remote` names. Since v0.4.3, a facts file that answers `input.repository`, as `--write-facts` writes it, applies its answers with no repository to that repository, and is refused with status 66 when `--repo` names another one. In a facts file that does not answer `input.repository`, an answer with no repository does not match a run that names a repository. Check saved answers against the repository and revision you intend to analyze; replaying a facts file does not establish that its answers are still current.

Sources: [resolver order and unknown handling](https://github.com/gh-intel/sisakulint/blob/00fb26fdc2bb46cf0578e6d1fe40852906cd16e5/actions/cli/facts.go), [facts schema](https://github.com/gh-intel/sisakulint/blob/00fb26fdc2bb46cf0578e6d1fe40852906cd16e5/actions/facts/schema/facts-v0.json).

### What the API can answer

Use `--online --repo OWNER/REPOSITORY` for repository-setting facts. The CLI reads only `GITHUB_TOKEN`; it does not automatically use `GH_TOKEN`, `SISAKULINT_GITHUB_TOKEN`, `gh auth token`, or a Git credential helper.

Some answers need user knowledge. Examples include `checkout.executed`, `download.executed`, `request.destination-trusted`, `repo.action-list`, and `repo.runner-label-trusted`. `repo.pull-request-target-allowed` is never queried from the API. Reading `repo.default-token-write` requires a token that can read Actions settings; a workflow's `GITHUB_TOKEN` does not have that ability.

An online run can also inspect external composite actions to depth 4 and external reusable workflows to depth 3. This has rule-specific coverage. Offline runs without the necessary definitions leave those internals unread; the report's `unread_uses` makes that visible. An attempted lookup that cannot be answered can instead produce an inconclusive result. See [CLI and reports]({{< relref "cli.md" >}}).

Sources: [facts and external definitions](https://github.com/gh-intel/sisakulint/blob/00fb26fdc2bb46cf0578e6d1fe40852906cd16e5/README.md#inside-actions-and-reusable-workflows-of-other-repositories), [v0.4.1 removal of assumptions](https://github.com/gh-intel/sisakulint/releases/tag/v0.4.1).

## Accepting an inconclusive finding

`--accept FILE` reads a JSON acceptance file using `sisakulint/acceptances/v0`. An entry matches the rule, inconclusive kind, input, key path, and recorded source span. A matching result remains in the report with the acceptance reason, but it no longer contributes exit bit 8. This mechanism does not accept confirmed or conditional findings and does not prove the location safe.

Follow the [acceptance-file procedure and example](https://github.com/gh-intel/sisakulint/blob/00fb26fdc2bb46cf0578e6d1fe40852906cd16e5/README.md#accepting-an-inconclusive) and the [release's acceptance schema](https://github.com/gh-intel/sisakulint/blob/00fb26fdc2bb46cf0578e6d1fe40852906cd16e5/actions/lint/schema/acceptances-v0.json). A change outside the matched span can affect the analysis without invalidating the acceptance. Review the relevant caller and surrounding code as well.

The configuration and acceptance file form part of a CI gate's policy. Choose which revision supplies them when the repository under analysis can change those files. The [upstream guide](https://github.com/gh-intel/sisakulint/blob/00fb26fdc2bb46cf0578e6d1fe40852906cd16e5/README.md#configuration-file) discusses using the base-branch policy or protecting these files.

For older configuration files, use the [migration guide]({{< relref "migration.md" >}}).
