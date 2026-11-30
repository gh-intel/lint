#!/usr/bin/env python3
"""Reproduce the 48 rule tutorials' 96 inline YAML examples, offline.

Requires the official recorded sisakulint binary and an existing public source
checkout at the same commit. Only the linter runs; workflow commands never run.
"""

import argparse
from collections import Counter
import hashlib
import json
import os
from pathlib import Path
import re
import subprocess
import sys
import tempfile


REPO = Path(__file__).resolve().parents[1]
MANIFEST = REPO / "data/rule-example-results.json"
LESSON = re.compile(
    r"<!-- sisakulint-rule-lesson:start -->(.*?)"
    r"<!-- sisakulint-rule-lesson:end -->", re.DOTALL,
)
YAML = re.compile(r"```yaml\n(.*?)\n```", re.DOTALL)


def sha256(content):
    return hashlib.sha256(content).hexdigest()


def extract_examples(page):
    sections = LESSON.findall(page.read_text())
    if len(sections) != 1:
        raise ValueError("expected exactly one marked lesson")
    blocks = YAML.findall(sections[0])
    if len(blocks) != 2:
        raise ValueError("expected exactly two YAML examples inside the lesson")
    return [block + "\n" for block in blocks]


def report_summary(report, exit_code):
    def findings(items):
        records = []
        for item in items:
            record = {"kind": item["args"]["kind_id"],
                      "certainty": item["certainty"]}
            for key in ("severity", "condition"):
                if key in item:
                    record[key] = item[key]
            records.append(json.dumps(record, sort_keys=True))
        return [dict(json.loads(record), count=count)
                for record, count in sorted(Counter(records).items())]

    return {
        "exit_code": exit_code,
        "inputs": sorted([
            {"name": item["name"], "state": item["state"],
             "diagnostics": item["diagnostics"]}
            for item in report["inputs"]
        ], key=lambda item: item["name"]),
        "findings": findings(report["findings"]),
        "quality_findings": findings(report["quality_findings"]),
        "errors": report["errors"],
    }


def scan(binary, source, rule, example, workflow):
    facts = source / example["facts"]
    if sha256(facts.read_bytes()) != example["facts_sha256"]:
        raise ValueError("source fact file changed from the recorded input")
    env = dict(os.environ)
    for name in ("GITHUB_TOKEN", "GH_TOKEN"):
        env.pop(name, None)
    with tempfile.TemporaryDirectory(prefix="sisakulint-rule-") as temporary:
        root = Path(temporary)
        path = root / example["input_name"]
        path.write_text(workflow)
        command = [str(binary), "--root", str(root), "--rule", rule,
                   "--facts", str(facts), "--format", "json"]
        for fact in example.get("fact_overrides", []):
            command += ["--fact", fact]
        command.append(example["input_name"])
        result = subprocess.run(command, capture_output=True, text=True,
                                env=env, timeout=30)
    if result.stderr:
        raise ValueError(f"unexpected stderr: {result.stderr.strip()}")
    try:
        report = json.loads(result.stdout)
    except json.JSONDecodeError as error:
        raise ValueError(f"no JSON report (exit {result.returncode})") from error
    return report_summary(report, result.returncode)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--binary", required=True, type=Path,
                        help="path to the official sisakulint v0.4.2 binary")
    parser.add_argument("--source", required=True, type=Path,
                        help="public gh-intel/sisakulint checkout at the recorded commit")
    args = parser.parse_args()
    binary, source = args.binary.resolve(), args.source.resolve()
    manifest = json.loads(MANIFEST.read_text())
    version = subprocess.run([str(binary), "--version"], check=True,
                             text=True, capture_output=True, timeout=10).stdout
    if (version.splitlines()[0] != f"sisakulint {manifest['engine_version']}"
            or f"commit {manifest['engine_commit']}" not in version.splitlines()):
        parser.error("binary version or commit differs from the recorded release")
    commit = subprocess.run(["git", "rev-parse", "HEAD"], cwd=source, check=True,
                            text=True, capture_output=True, timeout=10).stdout.strip()
    if commit != manifest["engine_commit"]:
        parser.error("source checkout commit differs from the recorded release")

    failures, checked = [], 0
    for case in manifest["rules"]:
        try:
            examples = extract_examples(REPO / case["page"])
            if len(case["examples"]) != 2:
                raise ValueError("manifest must contain two example results")
        except (ValueError, OSError) as error:
            failures.append(f"{case['rule']}: {error}")
            continue
        for workflow, example in zip(examples, case["examples"]):
            name = f"{case['rule']}/{example['role']}"
            if sha256(workflow.encode()) != example["workflow_sha256"]:
                failures.append(f"{name}: YAML changed; recheck the displayed results")
                continue
            try:
                actual = scan(binary, source, case["rule"], example, workflow)
                if actual != example["expected"]:
                    failures.append(f"{name}: report differs from the recorded result")
                else:
                    checked += 1
            except (ValueError, OSError, subprocess.SubprocessError) as error:
                failures.append(f"{name}: {error}")
    print(f"Rule examples: {checked} reproduced across {len(manifest['rules'])} rules")
    for failure in failures:
        print(f"ERROR: {failure}", file=sys.stderr)
    return 1 if failures else 0


if __name__ == "__main__":
    sys.exit(main())
