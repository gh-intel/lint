#!/usr/bin/env python3
"""Reproduce the documentation examples with the pinned sisakulint release.

Only static, offline analysis is performed. Workflow commands are never run.
The optional GOAT checkout must already exist at the recorded commit.

--record runs a new release's binary instead, rewrites the recorded version,
hashes and results, and lists each result that changed. A changed result means
the published explanation of that case must be reviewed by hand.
"""

import argparse
import hashlib
import json
import os
from pathlib import Path
import re
import subprocess
import sys
import tempfile


REPO = Path(__file__).resolve().parents[1]
MANIFEST = REPO / "data/case-example-results.json"
EXAMPLE = re.compile(
    r"<!-- sisakulint-case-example:start -->\s*\n```yaml\n(.*?)\n```\s*\n"
    r"<!-- sisakulint-case-example:end -->",
    re.DOTALL,
)


def finding_summary(finding):
    location = finding["location"]
    item = {
        "rule": finding["rule"],
        "kind": finding["args"]["kind_id"],
        "certainty": finding["certainty"],
        "input": location["file"]["input"],
        "line": location["line"],
        "column": location["column"],
    }
    for key in ("severity", "condition"):
        if key in finding:
            item[key] = finding[key]
    return item


def report_summary(report, exit_code):
    def ordered(items):
        return sorted(items, key=lambda x: json.dumps(x, sort_keys=True))

    return {
        "exit_code": exit_code,
        "complete": report["complete"],
        "inputs": ordered([
            {"name": item["name"], "state": item["state"],
             "diagnostics": item["diagnostics"]}
            for item in report["inputs"]
        ]),
        "findings": ordered([finding_summary(f) for f in report["findings"]]),
        "quality_findings": ordered([
            finding_summary(f) for f in report["quality_findings"]
        ]),
        "skipped_rules": sorted(report["skipped_rules"]),
        "unread_uses": ordered([
            {"input": x["location"]["file"]["input"], "uses": x["uses"],
             "reason": x["reason"]}
            for x in report["unread_uses"]
        ]),
        "errors": report["errors"],
    }


def scan(binary, root):
    env = dict(os.environ)
    env.pop("GITHUB_TOKEN", None)
    result = subprocess.run(
        [str(binary), "--root", str(root), "--format", "json"],
        text=True, capture_output=True, env=env, timeout=60,
    )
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
                        help="path to the official sisakulint binary of the recorded release")
    parser.add_argument("--goat-root", type=Path,
                        help="also check an existing GOAT checkout at the recorded commit")
    parser.add_argument("--record", action="store_true",
                        help="record the results of this binary instead of checking")
    args = parser.parse_args()
    binary = args.binary.resolve()
    manifest = json.loads(MANIFEST.read_text())
    version = subprocess.run([str(binary), "--version"], check=True,
                             text=True, capture_output=True, timeout=10).stdout
    if args.record:
        manifest["engine_version"] = version.splitlines()[0].split()[1]
        manifest["engine_commit"] = version.splitlines()[1].split()[1]
    if (version.splitlines()[0] != f"sisakulint {manifest['engine_version']}"
            or f"commit {manifest['engine_commit']}" not in version.splitlines()):
        parser.error("the binary version or commit differs from the recorded release")

    failures = []
    checked = 0
    fragments = 0
    for case in manifest["cases"]:
        page = REPO / case["page"]
        if case["status"] == "fragment":
            fragments += 1
            if EXAMPLE.search(page.read_text()):
                failures.append(f"{case['id']}: fragment unexpectedly marked as runnable")
            continue
        matches = EXAMPLE.findall(page.read_text())
        if len(matches) != 1:
            failures.append(f"{case['id']}: expected exactly one marked YAML example")
            continue
        workflow = matches[0] + "\n"
        digest = hashlib.sha256(workflow.encode()).hexdigest()
        if args.record:
            case["workflow_sha256"] = digest
        if digest != case["workflow_sha256"]:
            failures.append(f"{case['id']}: example changed; recheck the published results")
            continue
        try:
            with tempfile.TemporaryDirectory(prefix="sisakulint-case-") as temporary:
                root = Path(temporary)
                path = root / ".github/workflows/example.yml"
                path.parent.mkdir(parents=True)
                path.write_text(workflow)
                actual = scan(binary, root)
            if args.record and actual != case.get("expected"):
                print(f"RECORDED CHANGE: {case['id']}; review its explanation")
                case["expected"] = actual
            if actual != case["expected"]:
                failures.append(f"{case['id']}: report differs from published results")
            else:
                checked += 1
        except (ValueError, subprocess.SubprocessError) as error:
            failures.append(f"{case['id']}: {error}")

    if args.goat_root:
        root = args.goat_root.resolve()
        goat = manifest["goat"]
        commit = subprocess.run(["git", "rev-parse", "HEAD"], cwd=root,
                                check=True, text=True, capture_output=True).stdout.strip()
        if commit != goat["commit"]:
            failures.append("GOAT: checkout commit differs from the documented commit")
        else:
            for name, digest in goat["input_sha256"].items():
                path = root / name
                if not path.is_file() or hashlib.sha256(path.read_bytes()).hexdigest() != digest:
                    failures.append(f"GOAT: input changed: {name}")
            actual = scan(binary, root)
            if args.record and actual != goat["expected"]:
                print("RECORDED CHANGE: GOAT; review its explanation")
                goat["expected"] = actual
            if actual != goat["expected"]:
                failures.append("GOAT: report differs from published results")
            else:
                print(f"GOAT: {len(actual['inputs'])} inputs reproduced at {commit}")

    if args.record and not failures:
        MANIFEST.write_text(json.dumps(manifest, indent=2, ensure_ascii=False) + "\n")
    print(f"Case examples: {checked} reproduced; {fragments} fragments not run")
    for failure in failures:
        print(f"ERROR: {failure}", file=sys.stderr)
    return 1 if failures else 0


if __name__ == "__main__":
    sys.exit(main())
