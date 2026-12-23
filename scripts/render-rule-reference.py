#!/usr/bin/env python3
"""Render the rule pages' registry sections and data/rules.json from a release.

Inputs are one release's `sisakulint --registry=full` JSON, its tag, and a
source checkout at that tag, which decides the fixture and rule-declaration
links and supplies the legacy IDs of MIGRATION.md's rule mapping. For each
rule the script renders the page header (between the front matter and the
lesson start marker), the reference (after the lesson end marker) and the
catalog entry. Front matter and lessons are never rewritten; a rule without a
page gets a new page with an empty lesson. --write replaces hand edits inside
the generated regions, so run --check first.

data/registry-corrections.json replaces registry prose that the release's own
behavior contradicts. Each correction records the exact registry text it
replaces; when a release changes that text, the run stops until someone
checks the correction against the new release.

  python3 scripts/render-rule-reference.py --registry registry.json \\
      --version v0.4.2 --source /path/to/sisakulint --check
"""

import argparse
import difflib
import json
from pathlib import Path
import re
import sys


SITE = Path(__file__).resolve().parents[1]
PAGES = SITE / "content/docs/rules"
CATALOG = SITE / "data/rules.json"
CORRECTIONS = SITE / "data/registry-corrections.json"
REPO = "https://github.com/gh-intel/sisakulint"
LESSON_START = "<!-- sisakulint-rule-lesson:start -->"
LESSON_END = "<!-- sisakulint-rule-lesson:end -->"
INDEX_REF = '{{< ref "docs/rules/_index.md" >}}'
EXAMPLES = "actions/rules/examples"
MIGRATION = "MIGRATION.md"
MIGRATION_TABLE = "| 0.x ID | ID of the v1 linter |"

# Registry section -> page kind, weight of its first page, page label.
KINDS = {
    "rules": ("security", 10, "Security rule"),
    "quality_rules": ("quality", 100, "Quality rule"),
}

TARGETS = {
    "workflow": "workflow files",
    "action-metadata": "action metadata files (`action.yml` / `action.yaml`)",
}

DEFAULT_RUN = {
    "always": "Runs in the default selection unless `--skip-rule` excludes it.",
    "named": (
        "Runs only when explicitly selected: `--rule {id}` runs it alone, and "
        "`--add-rule {id}` runs it together with the default selection."
    ),
    "facts": (
        "Runs when explicitly selected, when `--online` is enabled, or when "
        "`--facts` / `--fact` supplies a found or absent answer for {facts}."
    ),
    "given-facts": (
        "Runs when explicitly selected or when `--facts` / `--fact` (including "
        "configuration-file entries) supplies a found or absent answer for "
        "{facts}. `--online` alone does not select this rule."
    ),
}

# Every registry key the walk may meet. True: rendered (and its children are
# checked); False: deliberately not rendered. A key in neither stops the run,
# so a field that a new release adds is never dropped silently.
FIELDS = {
    # resolve_shared() has copied these texts into the rules' own declarations.
    "": {"schema": False, "rules": True, "quality_rules": True, "shared_limitations": False},
    "rule": {
        "id": True, "default_run": True, "default_run_fact_kinds": True,
        "problem": True, "expected": True, "severity": True, "targets": True,
        "finding_kinds": True, "fix_kinds": True, "undetected_forms": True,
        "inconclusive_kinds": True, "false_positive_forms": True,
        "facets": False, "threat": False, "citations": False,
    },
    "finding_kinds": {
        "id": True, "detected": True, "consequence": True, "remedy": True,
        "severity": True, "fact_kinds": True, "true_positives": True,
        "true_negatives": True, "severity_basis": False, "cvss": False,
        "attackers": False, "preconditions": False, "incidents": False,
        "fixes": False,
    },
    "example": {
        "name": True, "input_kind": False, "text": False, "facts": False,
        "notes": False, "others": False, "added_attackers": False,
    },
    "fix_kinds": {
        "id": True, "title": True, "fact_kinds": True, "possible_side_effects": True,
    },
    "possible_side_effects": {"id": True, "text": True},
    "form": {
        "id": True, "text": True, "finding_kinds": True, "disposition": True,
        "needs": True, "decided_by": True, "added_attackers": True,
        "fact_kinds": True, "rule": False, "examples": False,
    },
    "form_fact": {"kind": True, "removing_answer": True, "provider": False},
}
CHILDREN = {
    "rules": "rule", "quality_rules": "rule", "finding_kinds": "finding_kinds",
    "true_positives": "example", "true_negatives": "example",
    "fix_kinds": "fix_kinds", "possible_side_effects": "possible_side_effects",
    "undetected_forms": "form", "inconclusive_kinds": "form",
    "false_positive_forms": "form",
}


def unknown_fields(value, shape="", path="registry"):
    """List the keys of the registry that FIELDS does not know."""
    found = []
    for item in value if isinstance(value, list) else [value]:
        if not isinstance(item, dict):
            continue
        known = FIELDS[shape]
        for key, child in item.items():
            where = f"{path}.{key}"
            if key not in known:
                found.append(where)
            elif known[key]:
                sub = "form_fact" if shape == "form" and key == "fact_kinds" else CHILDREN.get(key)
                if sub:
                    found += unknown_fields(child, sub, where + "[]")
    return sorted(set(found))


def code(values):
    return ", ".join(f"`{v}`" for v in values)


def escape(text):
    """Registry prose as Markdown text: HTML-escaped, backticks taken literally."""
    text = text.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")
    return text.replace("`", "\\`")


def sentence(text):
    text = escape(text)
    return text[:1].upper() + text[1:] + ("" if text.endswith((".", "!", "?")) else ".")


def capitalized(text):
    return text[:1].upper() + text[1:]


class Release:
    def __init__(self, version, source):
        self.version = version
        self.source = Path(source)

    def blob(self, path):
        return f"{REPO}/blob/{self.version}/{path}"

    def tree(self, path):
        return f"{REPO}/tree/{self.version}/{path}"

    def exists(self, path):
        return (self.source / path).exists()

    def go_file(self, rule_id):
        path = f"actions/rules/{rule_id.replace('-', '')}.go"
        if not self.exists(path):
            raise SystemExit(f"{rule_id}: no rule declaration at {path} in {self.source}")
        return path

    def fixture(self, outcome, rule_id, kind_id, examples):
        """The released fixture to link for one finding kind, or None.

        The fixture named after the kind (<kind>.yml or <kind>.action.yml)
        comes first. Without it, the shortest declared variant stands in: a
        <kind>.<case>.yml, or a combined <kind>+<other>.yml.
        """
        short = kind_id[len(rule_id) + 1:]
        ranked = []
        for example in examples:
            stem = re.sub(r"(\.action)?\.ya?ml$", "", example["name"])
            if short in stem.split(".")[0].split("+"):
                ranked.append((stem != short, len(example["text"]), example["name"]))
        for _, _, name in sorted(ranked):
            path = f"{EXAMPLES}/{outcome}/{rule_id}/{name}"
            if self.exists(path):
                return path
        return None

    def legacy_ids(self, current_ids):
        """Older IDs per current rule from MIGRATION.md's mapping, and its anchor."""
        lines = (self.source / MIGRATION).read_text().splitlines()
        if MIGRATION_TABLE not in lines:
            raise SystemExit(f"{self.source / MIGRATION}: no rule mapping table")
        at = lines.index(MIGRATION_TABLE)
        heading = next(line[3:] for line in reversed(lines[:at]) if line.startswith("## "))
        anchor = re.sub(r"[^a-z0-9 -]", "", heading.lower()).replace(" ", "-")
        legacy = {}
        for row in lines[at + 2:]:
            if not row.startswith("|"):
                break
            old, new = row.strip("|").split("|")
            for rule_id in re.findall(r"`([^`]+)`", new):
                if rule_id in current_ids:
                    for old_id in re.findall(r"`([^`]+)`", old):
                        if old_id != rule_id:
                            legacy.setdefault(rule_id, set()).add(old_id)
        return {k: sorted(v) for k, v in legacy.items()}, f"{MIGRATION}#{anchor}"


# Registry field -> the kind of its shared limitations.
SHARED_KIND = {
    "undetected_forms": "undetected-form",
    "inconclusive_kinds": "inconclusive-kind",
    "false_positive_forms": "false-positive-form",
}


def resolve_shared(registry):
    """Give each declaration that refers to a shared limitation its text."""
    texts = {(s["kind"], s["ref"]): s["text"] for s in registry["shared_limitations"]}
    for section in KINDS:
        for rule in registry[section]:
            for field, kind in SHARED_KIND.items():
                for form in rule.get(field, []):
                    if "shared" in form:
                        form["text"] = texts[kind, form.pop("shared")]


def apply_corrections(registry, corrections):
    """Replace each corrected registry text; a list element is named by its id."""
    rules = {r["id"]: r for section in KINDS for r in registry[section]}
    for correction in corrections:
        where = f"{correction['rule']} {'/'.join(correction['field'])}"
        target = rules.get(correction["rule"])
        *parents, key = correction["field"]
        for name in parents:
            if isinstance(target, dict):
                target = target.get(name)
            elif isinstance(target, list):
                target = next((item for item in target if item["id"] == name), None)
        if not isinstance(target, dict) or target.get(key) != correction["registry"]:
            raise SystemExit(f"{where}: the registry text is not the corrected one; "
                             "check the correction against this release")
        target[key] = correction["text"]


def load_rules(registry):
    rules = []
    for section, (kind, base, label) in KINDS.items():
        for index, rule in enumerate(sorted(registry[section], key=lambda r: r["id"])):
            rules.append({"kind": kind, "weight": base + index, "label": label, "rule": rule})
    return rules


def render_header(entry, release):
    rule = entry["rule"]
    go = release.blob(release.go_file(rule["id"]))
    return (
        f"\n# `{rule['id']}`\n\n**{entry['label']}**\n\n{sentence(rule['problem'])}\n\n"
        f"This page follows the [Rule declaration]({go}) and its released registry. "
        f"[All current rules and reference version]({INDEX_REF}).\n\n"
    )


def render_scope(rule, kind):
    out = [
        "## Scope and selection", "",
        "| Property | Behavior |", "|---|---|",
        f"| Rule ID | `{rule['id']}` |",
        "| Inputs | " + ", ".join(TARGETS[t] for t in rule["targets"]) + " |",
        f"| Default selection | `{rule['default_run']}` |",
    ]
    if kind == "security":
        out.append(f"| Maximum severity | `{rule['severity']}`; individual finding kinds are listed below |")
    facts = code(rule.get("default_run_fact_kinds", []))
    out += ["", DEFAULT_RUN[rule["default_run"]].format(id=rule["id"], facts=facts), ""]
    if kind == "security":
        out.append(
            "Severity belongs to the finding kind. Certainty is separate: a finding can be "
            "`confirmed` or depend on an unanswered fact (`conditional`); a place that the "
            "rule cannot decide is reported as `inconclusive`. See "
            f"[reading results]({INDEX_REF}#reading-results)."
        )
    else:
        out.append(
            "This is a reliability or maintainability rule. Its findings appear in "
            "`quality_findings`. They have no security severity or CVSS, and set no "
            f"exit-code bit unless `--fail-on-quality {rule['id']}` names the rule, which "
            "adds 32 to the exit code when it reports a finding."
        )
    out += ["", f"**Expected state:** {sentence(rule['expected'])}", ""]
    return out


def render_findings(rule, release):
    out = [
        "## Findings and remedies", "",
        "The detection text below is the release registry’s template. Braced names stand "
        "for report arguments; it is not an example of scan output.", "",
    ]
    for kind in rule["finding_kinds"]:
        out += [f"### `{kind['id']}`", ""]
        if "severity" in kind:
            out += [f"**Severity:** `{kind['severity']}`.", ""]
        out += ["```text", kind["detected"], "```", ""]
        out += [f"**Consequence:** {sentence(kind['consequence'])}", ""]
        out += [f"**Remedy:** {sentence(kind['remedy'])}", ""]
        if kind["fact_kinds"]:
            out += [f"**Facts used by this finding kind:** {code(kind['fact_kinds'])}.", ""]
        links = []
        for label, outcome, examples in (
            ("Finding fixture", "true-positive", kind["true_positives"]),
            ("Counterexample fixture", "true-negative", kind["true_negatives"]),
        ):
            path = release.fixture(outcome, rule["id"], kind["id"], examples)
            if path:
                links.append(f"[{label}]({release.blob(path)})")
        if links:
            out += [" · ".join(links) + ".", ""]
    return out


def render_fixes(rule, release):
    fixes = rule.get("fix_kinds", [])
    out = ["## Automatic fixes", ""]
    if not fixes:
        return out + [
            "This rule declares **no automatic fix**. Follow the remedy for the finding and "
            "review the workflow’s behavior after changing it.", "",
        ]
    out += [
        "Fix availability is decided for each finding. A declared fix can still be "
        "unavailable when the required facts or a supported edit are missing; the report "
        "then explains `no_fix`.", "",
        "| Fix kind | Change |", "|---|---|",
    ]
    for fix in fixes:
        title = sentence(fix["title"]).replace("|", "\\|")
        out.append(f"| `{rule['id']}.{fix['id']}` | {title} |")
    out += [
        "", f"`--fix={rule['id']}.{fixes[0]['id']}` writes only the fix kind it names; separate several "
        "names with commas. `--fix=all` writes every fix kind of the selected rules. `--fix` "
        "without a value writes nothing and exits with 64. Review the side effects, and use "
        "`--dry-run` to inspect a diff before writing files.", "",
    ]
    for fix in fixes:
        if fix["fact_kinds"]:
            out += [f"**`{fix['id']}` required facts:** {code(fix['fact_kinds'])}.", ""]
        if fix["possible_side_effects"]:
            out += [f"**`{fix['id']}` possible side effects:**", ""]
            out += [f"- `{e['id']}`: {escape(e['text'])}" for e in fix["possible_side_effects"]]
            out.append("")
    out += [
        "These declarations are the release’s fix contract. They do not certify every "
        "possible workflow behavior or the contents of a called dependency. See the "
        f"[fix engine]({release.blob('actions/lint/apply.go')}).", "",
    ]
    return out


def render_form(form, kind_ids):
    line = f"- **`{form['id']}`** — {sentence(form['text'])}"
    if "finding_kinds" in form:
        if sorted(form["finding_kinds"]) == sorted(kind_ids):
            line += " Applies to all finding kinds of this rule."
        else:
            line += f" Applies to: {code(form['finding_kinds'])}."
    if "fact_kinds" in form:
        facts = []
        for fact in form["fact_kinds"]:
            answer = fact.get("removing_answer")
            if answer is None:
                facts.append(f"`{fact['kind']}`")
            else:
                facts.append(f"`{fact['kind']}` (the answer `{json.dumps(answer)}` removes the finding)")
        line += f" Facts that can resolve this form: {', '.join(facts)}."
    if "disposition" in form:
        status = [f"Registry status: `{form['disposition']}`"]
        if form.get("needs"):
            status.append(f"requires {code(form['needs'])}")
        if "decided_by" in form:
            status.append(f"decided by `{form['decided_by']}`")
        if form.get("added_attackers"):
            status.append(f"reported when adding {code(form['added_attackers'])}")
        line += " " + "; ".join(status) + "."
    return line


COVERAGE = [
    ("undetected_forms", "Undetected forms", "undetected forms", (
        "The registry explains why each form does not produce the finding kinds listed. "
        "`no-added-gain` concerns this rule’s threat; it is not a general safe-workflow "
        "verdict. Forms marked `todo` or `limitation` can still have the reported "
        "consequence."
    )),
    ("inconclusive_kinds", "Inconclusive results", "inconclusive results", (
        "These places are surfaced as inconclusive. Review the place; when the declared "
        "uncertainty concerns an external fact, supplying it may resolve the result. "
        "`--accept` records a reviewed inconclusive result."
    )),
    ("false_positive_forms", "Known false-positive forms", "known false-positive forms", (
        "A fact listed for a form can remove that finding when the answer rules out its "
        "consequence."
    )),
]


def render_coverage(rule):
    kind_ids = [k["id"] for k in rule["finding_kinds"]]
    out = [
        "## Coverage and uncertainty", "",
        "These declarations are part of the rule, not exceptions to ignore. An undetected "
        "form produces no finding of the stated kind. An inconclusive result identifies a "
        "place the analysis could not decide. A false-positive form describes a known case "
        "where the reported consequence does not occur.", "",
    ]
    for field, heading, noun, intro in COVERAGE:
        if field not in rule:
            continue
        forms = rule[field]
        out += [f"### {heading}", "", intro, ""]
        if not forms:
            out += [
                "The documented registry declares no entries in this category. This is not "
                "a claim of complete detection.", "",
            ]
            continue
        out += [f'{{{{< details "{len(forms)} declared {noun}" >}}}}', ""]
        out += [render_form(form, kind_ids) for form in forms]
        out += ["", "{{< /details >}}", ""]
    return out


def render_inspect(rule):
    rule_id = rule["id"]
    out = [
        "## Inspect this rule", "", "With `sisakulint` on `PATH`:", "", "```bash",
        f"sisakulint --explain {rule_id}",
        f"sisakulint --root . --rule {rule_id} --format json",
        f"sisakulint --examples={rule_id} --html {rule_id}-examples.html",
        "```", "",
        "The first command prints the complete rule contract. The second runs only this rule "
        "on the current repository. The third renders the release’s embedded examples using "
        "each example’s own fact answers. When a repository fact is needed, supply "
        "`--repo owner/name` together with appropriate `--facts`, `--fact`, or `--online` "
        "options.", "",
    ]
    if rule.get("fix_kinds"):
        out += [
            "Preview the available fixes:", "", "```bash",
            f"sisakulint --root . --rule {rule_id} --fix=all --dry-run", "```", "",
            "The fix check covers the selected rules. Run the full rule selection as well "
            "before relying on the change.", "",
        ]
    return out


def render_migration(legacy, kinds, mapping):
    if not legacy:
        return []
    gone = [old for old in legacy if old not in kinds]
    kept = [old for old in legacy if old in kinds]
    text = (
        f"Earlier releases used {code(legacy)} for checks now covered wholly or partly by "
        "this rule."
    )
    if gone:
        text += (
            " Those legacy IDs are not selectable in the documented registry."
            if len(gone) == len(legacy) else
            f" {code(gone)} {'is' if len(gone) == 1 else 'are'} not selectable in the documented registry."
        )
    for old in kept:
        text += f" The ID `{old}` remains selectable as a **{kinds[old]} rule**."
    return [
        "## Migration from older rule IDs", "",
        f"{text} See the [published migration mapping]({mapping}).", "",
    ]


def render_sources(rule_id, release):
    return [
        "## Sources", "",
        f"- [Rule declaration and implementation, {release.version}]"
        f"({release.blob(release.go_file(rule_id))}).",
        f"- [Released finding fixtures]({release.tree(f'{EXAMPLES}/true-positive/{rule_id}')}).",
        f"- [Released counterexample fixtures]({release.tree(f'{EXAMPLES}/true-negative/{rule_id}')}).",
        f"- [Registry contract]({release.blob('actions/lint/schema/registry-v0.json')}) and "
        f"[rule selection]({release.blob('actions/lint/defaultrun.go')}).",
        f"- [CLI and report behavior]({release.blob('README.md')}).",
    ]


def render_reference(entry, release, legacy, kinds, mapping):
    rule = entry["rule"]
    lines = ["", ""]
    lines += render_scope(rule, entry["kind"])
    lines += render_findings(rule, release)
    lines += render_fixes(rule, release)
    lines += render_coverage(rule)
    lines += render_inspect(rule)
    lines += render_migration(legacy.get(rule["id"], []), kinds, release.blob(mapping))
    lines += render_sources(rule["id"], release)
    return "\n".join(lines) + "\n"


def render_catalog(entries, version):
    catalog = {"version": version, "source": f"{REPO}/tree/{version}", "security": [], "quality": []}
    for entry in entries:
        rule = entry["rule"]
        catalog[entry["kind"]].append({
            "id": rule["id"],
            "summary": capitalized(rule["problem"]),
            "path": f"docs/rules/{rule['id']}/",
            "severity": rule.get("severity"),
            "defaultRun": rule["default_run"],
            "fixes": [{"id": f["id"]} for f in rule.get("fix_kinds", [])],
        })
    return json.dumps(catalog, indent=2, ensure_ascii=False) + "\n"


def split_page(text, path):
    """Front matter, header, lesson (markers included) and reference of a page."""
    if not text.startswith("---\n"):
        raise SystemExit(f"{path}: no front matter")
    front_end = text.index("\n---\n", 4) + 5
    start = text.find(LESSON_START)
    end = text.find(LESSON_END)
    if start < front_end or end < start or text.count(LESSON_START) != 1 or text.count(LESSON_END) != 1:
        raise SystemExit(f"{path}: expected one lesson between the markers after the front matter")
    end += len(LESSON_END)
    return text[:front_end], text[front_end:start], text[start:end], text[end:]


def new_page(entry):
    rule_id = entry["rule"]["id"]
    front = f'---\ntitle: "{rule_id}"\nweight: {entry["weight"]}\n---\n'
    lesson = f"{LESSON_START}\n\n<!-- The lesson for {rule_id} is still to be written. -->\n\n{LESSON_END}"
    return front, lesson


def main():
    parser = argparse.ArgumentParser(description=__doc__.split("\n\n")[0])
    parser.add_argument("--registry", required=True, help="output of sisakulint --registry=full")
    parser.add_argument("--version", required=True, help="release tag, such as v0.4.2")
    parser.add_argument("--source", required=True, help="sisakulint checkout at that tag")
    mode = parser.add_mutually_exclusive_group(required=True)
    mode.add_argument("--check", action="store_true", help="print differences; exit 1 if any")
    mode.add_argument("--write", action="store_true", help="rewrite the generated regions")
    args = parser.parse_args()

    registry = json.loads(Path(args.registry).read_text())
    resolve_shared(registry)
    unknown = unknown_fields(registry)
    if unknown:
        raise SystemExit("registry fields the template does not know:\n  " + "\n  ".join(unknown))
    apply_corrections(registry, json.loads(CORRECTIONS.read_text()))
    release = Release(args.version, args.source)
    entries = load_rules(registry)
    kinds = {e["rule"]["id"]: e["kind"] for e in entries}
    legacy, mapping = release.legacy_ids(kinds)

    outputs = []
    for entry in entries:
        rule_id = entry["rule"]["id"]
        path = PAGES / f"{rule_id}.md"
        if path.exists():
            current = path.read_text()
            front, _, lesson, _ = split_page(current, path)
        else:
            current = ""
            front, lesson = new_page(entry)
        header = render_header(entry, release)
        reference = render_reference(entry, release, legacy, kinds, mapping)
        outputs.append((path, current, front + header + lesson + reference))
    outputs.append((CATALOG, CATALOG.read_text() if CATALOG.exists() else "",
                    render_catalog(entries, args.version)))

    changed = [(path, old, new) for path, old, new in outputs if old != new]
    for path, old, new in changed:
        name = str(path.relative_to(SITE))
        if args.write:
            temporary = path.with_name(path.name + ".tmp")
            temporary.write_text(new)
            temporary.replace(path)
            print(f"{'created' if not old else 'updated'} {name}", file=sys.stderr)
        else:
            sys.stdout.writelines(difflib.unified_diff(
                old.splitlines(True), new.splitlines(True), f"a/{name}", f"b/{name}"))
    verb = "written" if args.write else "differing"
    print(f"{args.version}: {len(changed)} of {len(outputs)} files {verb} "
          f"({len(outputs) - 1} rule pages and data/rules.json)", file=sys.stderr)
    return 1 if changed and args.check else 0


if __name__ == "__main__":
    sys.exit(main())
