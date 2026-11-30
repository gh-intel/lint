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

- [Released source](https://github.com/gh-intel/sisakulint/tree/v0.4.2), especially `README.md`, `MIGRATION.md`, and `actions/rules/`.
- The official binary's `--registry=full` output is the authority for rule IDs, finding kinds, defaults, safety classes, side effects, and declared coverage limits.
- [v0.4.0](https://github.com/gh-intel/sisakulint/releases/tag/v0.4.0), [v0.4.1](https://github.com/gh-intel/sisakulint/releases/tag/v0.4.1), and [v0.4.2](https://github.com/gh-intel/sisakulint/releases/tag/v0.4.2) release notes document version-specific changes. Do not carry counts or CLI behavior from an earlier release into a current page without checking it.

## Content map

- `layouts/index.html` renders the landing page; editing `content/_index.md` alone does not update it.
- `content/docs/` contains getting started, CLI, configuration, and migration guides.
- `content/docs/rules/` contains the current rule pages and preserved legacy URLs. A legacy ID is a migration topic, not another current rule.
- `data/rules.json` records the versioned catalog. The landing page derives its counts and links from this file.
- `data/home_example.json` is the measured output for `static/examples/code-injection.yml`, saved as `.github/workflows/example.yml` in an example repository. Run its command from that repository using the documented release.
- `content/docs/advisory/`, `ghsl/`, and `goat/` distinguish the original disclosure/scenario from results for a specific documented input.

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

## Updating a release

1. Check the tagged source and release notes, then verify the official binary version and archive checksum.
2. Compare `sisakulint --registry=full` with the current catalog. Check security and quality rules separately, including default selection, finding certainty, fix safety, and limitations.
3. Update the guides, rule pages, catalog (including its reference version), landing example, and schema guidance together. Keep general headings and installation instructions release-neutral; label version-specific changes where they matter, and retain pinned source links and measured results. Update the documentation overview's verification baseline as part of the same change. Preserve old documentation URLs with migration pages or aliases.
4. Re-run documented cases with their exact inputs and facts. A general hardening finding does not establish detection of an advisory's vulnerability; an example result does not establish repository-wide or universal coverage.
5. Build with the pinned Hugo version and inspect internal links, desktop/mobile layouts, and long rule tables before opening a PR.

Pull requests build the site. Deployment runs only from `main`.
