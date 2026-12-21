#!/usr/bin/env python3
"""Check that every link into gh-intel/sisakulint source resolves at the documented release.

A blob or tree link must name the documented release (the tag in data/rules.json, or the
engine commit in data/rule-example-results.json), its path must exist at that revision,
and a #fragment must name a Markdown heading or a line of the file. A releases/tag link
must name an existing tag. The license link in UNPINNED is exempt. Requires a clone of the public repository with its tags.
"""

import argparse
from collections import Counter
import json
from pathlib import Path
import re
import subprocess
import sys


REPO = Path(__file__).resolve().parents[1]
LINK = re.compile(
    r"https://github\.com/gh-intel/sisakulint/(blob|tree|releases/tag)/"
    r"([^/)\s\"'<>#]+)/?([^)\s\"'<>#]*)(#[^)\s\"'<>]*)?"
)
SOURCES = ("content/**/*.md", "layouts/**/*.html", "README.md", "data/rules.json")
# The terms of use cite the license as it currently stands, not as of a release.
UNPINNED = {("main", "LICENSE")}


def git(source, *args):
    return subprocess.run(["git", "-C", str(source), *args],
                          capture_output=True, text=True)


def heading_ids(markdown):
    """GitHub's anchors for the headings of a Markdown file."""
    ids, seen, fence = set(), Counter(), False
    for line in markdown.splitlines():
        if line.lstrip().startswith("```"):
            fence = not fence
        if fence or not re.match(r"#{1,6} ", line):
            continue
        text = re.sub(r"\[([^\]]*)\]\([^)]*\)", r"\1", line.lstrip("#").strip())
        slug = re.sub(r"[^\w\- ]", "", text.lower()).replace(" ", "-")
        ids.add(slug if not seen[slug] else f"{slug}-{seen[slug]}")
        seen[slug] += 1
    return ids


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--source", required=True, type=Path,
                        help="a clone of gh-intel/sisakulint that has the release tags")
    args = parser.parse_args()
    version = json.loads((REPO / "data/rules.json").read_text())["version"]
    commit = json.loads((REPO / "data/rule-example-results.json").read_text())["engine_commit"]
    tagged = git(args.source, "rev-parse", f"{version}^{{commit}}").stdout.strip()
    if tagged != commit:
        parser.error(f"{version} is {tagged or 'missing'} in the source clone, "
                     f"but the example manifest records {commit}")

    failures, checked, cache = [], 0, {}
    for pattern in SOURCES:
        for page in sorted(REPO.glob(pattern)):
            for match in LINK.finditer(page.read_text()):
                kind, ref, path, fragment = match.groups()
                where = f"{page.relative_to(REPO)}: {match.group(0)}"
                checked += 1
                if kind == "releases/tag":
                    if git(args.source, "rev-parse", "-q", "--verify",
                           f"refs/tags/{ref}").returncode:
                        failures.append(f"{where}: no such tag")
                    continue
                if (ref, path) in UNPINNED:
                    continue
                if ref not in (version, commit):
                    failures.append(f"{where}: pinned to {ref}, not {version}")
                    continue
                key = (ref, path.rstrip("/"))
                if key not in cache:
                    shown = git(args.source, "show", f"{ref}:{key[1]}")
                    cache[key] = shown.stdout if shown.returncode == 0 else None
                text = cache[key]
                if text is None:
                    failures.append(f"{where}: no such path at {ref}")
                elif fragment and kind == "blob":
                    name = fragment[1:]
                    lines = re.fullmatch(r"L(\d+)(?:-L(\d+))?", name)
                    if lines:
                        if int(lines.group(lines.lastindex)) > len(text.splitlines()):
                            failures.append(f"{where}: the file has fewer lines")
                    elif path.endswith(".md"):
                        if name not in heading_ids(text):
                            failures.append(f"{where}: no such heading")
                    else:
                        failures.append(f"{where}: fragment on a non-Markdown file")

    print(f"Source links: {checked} checked against {version} ({commit[:12]})")
    for failure in failures:
        print(f"ERROR: {failure}", file=sys.stderr)
    return 1 if failures else 0


if __name__ == "__main__":
    sys.exit(main())
