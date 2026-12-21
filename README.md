# sisakulint documentation

Source for <https://gh-intel.github.io/lint/>. This is the continuously maintained documentation for the rewritten sisakulint engine introduced in v0.4.0. The current reference baseline is recorded in `data/rules.json`; its initial snapshot is v0.4.2 at upstream commit `3e8edc7b3716ce532a42f67b4d05ed3aafcab5e8`.

## Build and preview

Use **Hugo extended 0.168.0**, matching `.github/workflows/deploy.yaml`, and a Go toolchain compatible with the `go 1.23.0` directive in `go.mod`. The hugo-book module is pinned in `go.mod` / `go.sum` and is downloaded on the first build.

```sh
hugo server --disableFastRender
hugo --minify
```

The production output is `public/`. The site has no live Open Graph fetches: the current pages use ordinary source links, so building does not require the Python OGP proxy. The old `popup_link2` utility remains in the repository but is unused by published content.

## Documentation sources

- [Released source](https://github.com/gh-intel/sisakulint/tree/v0.4.5), especially `README.md`, `MIGRATION.md`, and `actions/rules/`.
- The official binary's `--registry=full` output is the authority for rule IDs, finding kinds, defaults, safety classes, side effects, and declared coverage limits.
- [v0.4.0](https://github.com/gh-intel/sisakulint/releases/tag/v0.4.0), [v0.4.1](https://github.com/gh-intel/sisakulint/releases/tag/v0.4.1), [v0.4.2](https://github.com/gh-intel/sisakulint/releases/tag/v0.4.2), [v0.4.3](https://github.com/gh-intel/sisakulint/releases/tag/v0.4.3), [v0.4.4](https://github.com/gh-intel/sisakulint/releases/tag/v0.4.4), and [v0.4.5](https://github.com/gh-intel/sisakulint/releases/tag/v0.4.5) release notes document version-specific changes. Do not carry counts or CLI behavior from an earlier release into a current page without checking it.

## Content map

- `layouts/index.html` renders the landing page; editing `content/_index.md` alone does not update it.
- `content/docs/` contains getting started, CI integration, CLI, configuration, architecture, case-study, coverage, and migration guides.
- `content/docs/rules/` contains the current rule pages and preserved legacy URLs. A legacy ID is a migration topic, not another current rule.
- `data/rule-example-results.json` and `scripts/check-rule-examples.py` record and replay the 100 inline tutorial examples with their exact public fixture facts.
- `data/rules.json` records the versioned catalog. The landing page derives its counts and links from this file.
- `data/rule_categories.json` groups all current rules for the landing page, rule index, and sidebar. It is a reading aid, not a set of CLI selection aliases. Each rule belongs to exactly one navigation category.
- `layouts/partials/docs/menu-filetree.html` organizes the sidebar without changing existing page URLs. It keeps the current rule's category open and puts the adoption guides before the reference catalog.
- `data/home_example.json` is the measured output for `static/examples/code-injection.yml`, saved as `.github/workflows/example.yml` in an example repository. Run its command from that repository using the documented release.
- `data/home_comparison.json` records the same rule and fact for the original and corrected homepage examples. `static/examples/code-injection-fixed.yml` is a manually explained repair, not a transcript of an automatic fix.
- `content/docs/advisory/`, `ghsl/`, and `goat/` distinguish the original disclosure/scenario from results for a specific documented input.

## Documentation interface

The landing page retains its Tokyo/neon identity. DEF CON 34 Demo Labs is featured directly below the hero, with links to the author's presentation, demo, and recap. Historical presentation claims remain separate from the current released catalog.

The documentation uses its own layouts in `layouts/_default/` and `layouts/partials/docs/`, styled by `static/css/docs.css`. The pinned Hugo Book module still supplies shortcodes and rendering helpers. The site adds no frontend package build step.

- Search opens with **Ctrl/Cmd + K** and loads `search.json` only when needed. Its index covers the full text of visible documentation, includes heading links, and maps old rule names to current rules. The index is loaded on demand; do not truncate rule limitations or finding/fix descriptions.
- The rule explorer filters the 50 current rules by text and Security / Quality. The case explorer filters by project, mechanism, advisory ID, and collection, showing 12 matches at a time. Filter text, selected tab and visible case count are restored together on history navigation.
- Rule lessons precede the complete, expandable reference. Direct links into the reference open the required disclosures. Printing expands article disclosures and restores their prior state afterward. Code-copy controls preserve the rendered example text.
- Mobile navigation uses the same 820px breakpoint in CSS and JavaScript. Keep keyboard focus, Escape, accessible names, and the current-page indicator working when changing the shell. At widths up to 1190px, a collapsible on-page outline replaces the desktop outline; keep its IDs distinct and the target links equivalent.

When changing the interface, build first, then check a guide, a rule, both explorers, and the landing page at desktop and mobile widths. Verify search with a current rule name, an old ID, and a phrase near the end of a long reference; author names and links must be nonempty. Check combination filters and empty results, history restoration with and without BFCache, code copying, reference deep links, print expansion/restoration, and mobile navigation with the active link visible. Preserve existing content anchors, example text, and measured result manifests.

## Reproduce the case examples

Use the official binary matching `engine_version` and `engine_commit` in `data/case-example-results.json`. The checker verifies its version/commit, each marked workflow's SHA-256, and the recorded finding kinds, certainty, conditions, locations, input states, and exit status:

```sh
python3 scripts/check-case-examples.py --binary /path/to/sisakulint
```

The seven illustrative fragments are explicitly excluded from execution. The 51 complete GHSA/GHSL examples are scanned in isolated temporary repositories with no facts or network access. No workflow commands are executed.

To also reproduce the GOAT result, prepare a checkout of the public [StepSecurity/github-actions-goat](https://github.com/step-security/github-actions-goat) repository at commit `4da23c8602b4589bacdf7de77240113e02cdb884`, then run:

```sh
python3 scripts/check-case-examples.py --binary /path/to/sisakulint \
  --goat-root /path/to/github-actions-goat
```

The checker verifies the GOAT commit and the recorded input hashes before comparing the report. Results are stored in `data/case-example-results.json`; a changed example or report requires reviewing the published case explanation as well as the recorded values.

## Reproduce the rule tutorials

The 50 current rule pages each contain a marked lesson with a problem and comparison YAML. These 100 inputs are a separate corpus from the case studies. Some comparisons deliberately change a fixture to make the explanation useful; the displayed YAML, rather than the unmodified upstream fixture, is the input to this checker.

Prepare a checkout of the public `gh-intel/sisakulint` repository at the commit recorded in `data/rule-example-results.json` (currently the v0.4.5 tag), then run:

```sh
python3 scripts/check-rule-examples.py \
  --binary /path/to/sisakulint \
  --source /path/to/sisakulint-source
```

The checker verifies the binary and source commit, the displayed YAML hashes, and the referenced fact-file hashes. It uses the selected rule and recorded fact overrides, then compares finding kinds, certainty, conditions, severity, counts, input diagnostics, errors, and exit status. It runs offline in temporary directories and never executes workflow commands. No private source repository is needed.

When changing a tutorial, review the mechanism as well as the output. An upstream fixture can exercise a syntactic pattern without reproducing every runtime prerequisite; a zero comparison result can reflect a missing prerequisite rather than a complete repair. Explain the distinction on the page and regenerate only the affected measurements after checking them.

## Updating a release

1. Check the tagged source and release notes, then verify the official binary version and archive checksum.
2. Regenerate the rule reference from the release's registry. The script rewrites each rule page's generated header and reference sections and `data/rules.json`; it adds a page, with an empty lesson, for a new rule. It never changes front matter or a lesson.

   ```sh
   sisakulint --registry=full > registry.json
   python3 scripts/render-rule-reference.py --registry registry.json \
     --version vX.Y.Z --source /path/to/sisakulint-source --check
   python3 scripts/render-rule-reference.py --registry registry.json \
     --version vX.Y.Z --source /path/to/sisakulint-source --write
   ```

   `--check` prints the differences first. `data/registry-corrections.json` replaces registry text that the release's own behavior contradicts, and records the exact text it replaces. When a release changes that text, the script stops; check the correction against the new release, then update or remove it.
3. Re-record the measured examples with the new binary, then check them again. Each `RECORDED CHANGE` line names an example whose result changed; review the explanation around it by hand. The rule checker also fails when a rule has no recorded lesson.

   ```sh
   python3 scripts/check-rule-examples.py --binary /path/to/sisakulint \
     --source /path/to/sisakulint-source --record
   python3 scripts/check-case-examples.py --binary /path/to/sisakulint \
     --goat-root /path/to/github-actions-goat --record
   ```

4. Update the guides, lessons, case studies, landing example, and schema guidance. Keep general headings and installation instructions release-neutral; label version-specific changes where they matter. Update the documentation overview's verification baseline as part of the same change. Preserve old documentation URLs with migration pages or aliases. A general hardening finding does not establish detection of an advisory's vulnerability; an example result does not establish repository-wide or universal coverage.
5. Check that every source link names the documented release and resolves at it. The script needs a clone of the public repository with its tags.

   ```sh
   python3 scripts/check-source-links.py --source /path/to/sisakulint-clone
   ```

6. Build with the pinned Hugo version and inspect internal links, desktop/mobile layouts, and long rule tables before opening a PR.

## Writing explanations

Put the reader's question before the machine contract. Current rule pages should explain the mechanism, show a representative input and repair, and distinguish the measured result from the broader threat before presenting detailed metadata. Keep the full finding/fix/limitation reference available; an explanatory summary must not erase exceptions.

Case studies should explain the original causal chain and how a remediation breaks it. Keep measured workflow blocks and their manifest synchronized. Historical talks and slides are useful project context, but their old CLI, counts, and coverage claims are not authority for the current implementation.

Pull requests build the site. Deployment runs only from `main`.
