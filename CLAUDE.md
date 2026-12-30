# Repository guidance

This repository publishes the sisakulint documentation at https://gh-intel.github.io/lint/. It is a Hugo static site using the pinned hugo-book module.

## Build and preview

Use Hugo extended **0.168.0**, matching the workflow, and a Go toolchain compatible with `go.mod`:

```sh
hugo server --disableFastRender
hugo --minify
```

Output goes to `public/`. Pages use ordinary links; the site makes no live Open Graph fetches.

## Content structure

- `layouts/index.html` is the custom landing page. `content/_index.md` is the home content/metadata, not the landing layout.
- `content/docs/_index.md` links the adoption guides, architecture, case studies, coverage, and migration reference.
- `content/docs/rules/` contains current rule documentation and hidden legacy migration pages that preserve existing URLs.
- `data/rules.json` is the versioned catalog used by the landing page for counts and links. `scripts/render-rule-reference.py` generates it, and each rule page's header and reference sections, from `sisakulint --registry=full`; edit only front matter and the marked lesson by hand. `data/registry-corrections.json` replaces registry text that the release's behavior contradicts and stops the script when that text changes.
- `data/rule_categories.json` groups current rules for the landing page, rule guide, and sidebar. These categories are reading aids, not CLI aliases.
- `layouts/_default/` and `layouts/partials/docs/` provide the documentation shell, page metadata, sidebar, rule explorer, and case explorer. Keep exactly one nonempty page H1 and one desktop `TableOfContents`; the responsive copy uses `MobileTableOfContents` and identical targets. Preserve source heading IDs when promoting a title into the header. Use the shared `docs/title.html` fallback for pages without explicit titles.
- `layouts/partials/docs/menu-filetree.html` organizes the sidebar while preserving the existing content URLs. Rule tutorials retain the complete registry reference inside a native disclosure.
- `layouts/index.search.json` builds a local search index for visible documentation. Use the same page metadata as the rendered UI; retain old rule IDs as aliases of current rules.
- `content/docs/advisory/`, `ghsl/`, and `goat/` contain case studies; `blog/` contains dated analysis.
- `static/css/landing.css` styles the home page; `static/css/sisaku-theme.css` supplies shared variables; `static/css/docs.css` styles the separate documentation surface. Preserve the landing page's Tokyo/neon/mascot identity.
- `static/js/docs.js` adds local search, directory filtering, code copying, mobile navigation, and reference deep links. The drawer breakpoint must match `docs.css` (820px). No search or analytics service is required.
- `content/docs/videos.md` lists the release videos with the `videos` shortcode (`layouts/shortcodes/videos.html`). `scripts/fetch-videos.sh` puts them into `static/videos/` and `data/videos/` before the build, from the `video-*` releases of gh-intel/sisakulint-video; neither directory is committed. Without them the page says that no video has been published.
- `layouts/shortcodes/details.html` renders disclosure contents as Markdown. `assets/mermaid.json` supplies the readable dark diagram theme. Neither override requires changing the pinned theme module.

## Accuracy requirements

Keep the site a continuously maintained reference for the rewritten engine. Document the verification baseline declared by the site, currently **v0.5.0**, using public tagged source and the official binary. Keep generic headings release-neutral and identify version-specific results explicitly. A preserved page URL is not a guarantee that every pre-rewrite fragment URL is still present; add migration links for important historical anchors and state the comparison baseline for anchor checks. Prefer the released `--registry=full` contract over an older summary when they differ. Do not publish private repository details or unshipped behavior.

Each current rule page should describe its scope, default selection, finding kinds, severity where applicable, fix kinds with their side effects, declared limits, and versioned source/fixture links. Quality rules have no security severity. Legacy rule IDs need migration explanations.

Lead rule pages with the mechanism, concrete YAML, and a reasoned repair or counterexample before the detailed reference. Explain a case study's original attack and remediation as well as its measured scan. Preserve useful technical depth; do not replace tutorials with registry summaries or restore unsupported historical claims to make a page longer.

Run CLI examples against the documented binary. Keep full version information and exact inputs/facts for measured results. Do not present a generic finding as proof of detecting the advisory's original vulnerability. Do not infer universal coverage or fix safety from a limited example run.

## Public text check

`tools/public-text/` judges text for AI-sounding wording; `.github/actions/public-text` runs it on pull requests of the repositories that hold public text. `rules.ts` lists the wordings, `check.ts` judges files, and `gate.ts` holds the pull request: it becomes a draft, a comment lists each sentence with the reason and a proposal, and the check fails until a person presses "Ready for review". Agents open a pull request that changes public text as a draft and mark it ready after the check passes; they fix listed sentences and never press the button while one remains. A pull request that was merged before the check ended gets an issue with the same list.

```sh
bun test tools/public-text
bun tools/public-text/check.ts content/docs/getting-started.md
```

Callers pin the action by commit SHA because it runs with a token that can write to pull requests. Add a wording to `rules.ts` together with a test that has a real sentence and one with a near miss that must pass.

## Deployment

The GitHub Actions workflow builds PRs and pushes to `main`, and rebuilds `main` once a day to take in new release videos. A separate job deploys only `main` to GitHub Pages. The build fetches the release videos (`scripts/fetch-videos.sh`, three attempts; a failed fetch fails the build and leaves the deployed site as it was), then runs `hugo --minify`.

Both jobs run on `gh-intel-4vcpu-ubuntu-2404-arm-public`, the arm64 runner class of gh-intel for public repositories. It has no Go, so the build installs Go to load the theme.

## Theme updates

The theme is pinned in `go.mod` and `go.sum`. A theme upgrade is a separate compatibility change; when needed, use `hugo mod get -u github.com/alex-shpak/hugo-book` and `hugo mod tidy`, then inspect the rendered documentation.
