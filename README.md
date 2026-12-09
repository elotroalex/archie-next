# archipelagos | a journal of Caribbean digital praxis

_archipelagos_ is a born-digital, peer-reviewed publication devoted to creative exploration, debate, and critical thinking about and through digital practices in contemporary scholarly and artistic work in and on the Caribbean. Given the wide implications of the "digital turn" for our very conceptions of knowledge, our mission is to discern the ways in which the digital may enhance and transform our comprehension of the regional and diasporic Caribbean. _archipelagos_ responds to this challenge with three distinct dimensions of critical production: scholarly essays; digital scholarship projects; and digital project reviews.

The journal is trilingual (English, Spanish, French), published by Columbia University Libraries, and committed to access in low-bandwidth environments. ISSN: 2689-842X.

Live site: [archipelagosjournal.org](http://archipelagosjournal.org)

---

## Quick guide: create a new issue

1. **Scaffold the folder structure**

   ```bash
   bash utility/intake/new-issue.sh issue09
   ```

2. **Register the issue** in `src/_data/issues.js` (see [Adding a new issue](#adding-a-new-issue) for the full entry format). The homepage's featured issue, its table of contents, and the issues list on every issue page (`src/_includes/issues-list.njk`) all update automatically — no other config change needed. The previous issue simply stops being highlighted as current and stays in the list like every other past issue.

3. **Add labels** in `src/_i18n/en.yml`, `es.yml`, and `fr.yml` under the `issues:` key:

   ```yaml
   issue09: "Issue (9) | Theme | Month YYYY"
   ```

4. **Convert Word files to Markdown** — drop `.docx` files in `src/issue09/incoming/`, then for each one:

   ```bash
   bash utility/intake/convert-docx.sh src/issue09/incoming/author-title.docx
   ```

5. **Fill in front matter** — edit each generated `.md` file and replace every `# TODO` placeholder with real values. The `section` field must be one of: `introduction`, `articles`, `projects`, `reviews`, `interactives`.

6. **Generate PDFs**

   ```bash
   bash utility/latex/makeIssues.sh issue09
   bash utility/latex/makeSinglePaper.sh src/issue09/kulstad-1a0906.md
   ```

7. **Build and verify**

   ```bash
   npm run serve
   ```

   Open `http://localhost:8080` and check the homepage TOC.

8. **Run the issue integrity check**

   ```bash
   npm run check-issue -- issue09
   ```

   Verifies HTML validity, internal/external links, same-page anchor links, front-matter and i18n completeness, curly/smart quotation marks, image existence/alt text/minimum width, PDF existence, footnote anchor pairing, and an accessibility scan — see [Issue integrity check](#issue-integrity-check) and [Accessibility](#accessibility).

9. **Commit and push to `staging`** — GitHub Actions rebuilds the GitHub Pages
   preview automatically. **Production is not deployed by CI and cannot be** —
   publishing is `bash utility/prod.sh --go`, run by hand from `main`. See
   [Deployment](#deployment).

---

## Installation

**Requirements:** Node.js 18+, npm.

```bash
git clone https://github.com/elotroalex/archie-next.git
cd archie-next
npm install
npm run serve      # local dev server at http://localhost:8080
npm run build      # production build to _site/
```

**PDF generation** additionally requires Pandoc ≥ 3.0 and a TeX Live installation with lualatex. See [utility/latex/](utility/latex/) for the pipeline scripts.

---

## Adding a new issue

### 1. Register the issue in `src/_data/issues.js`

Add an entry for the new issue. Follow the existing pattern:

```js
issue09: {
  slug: "issue09",
  slug_fr: "fr/issue09",
  slug_es: "es/issue09",
  number: 9,
  date: "April 2025",
  title: "Issue (9)",
  editors: ["Editor Name"],
  production: ["Production Team Member"],
  // Optional: register any interactives. Each pairs a companion markdown
  // page (the citable article) with the flat HTML/JS it introduces.
  // interactives: [
  //   { title: "Piece Title", author: ["Author Name"],
  //     companion: "/issue09/piece.html", url: "/issue09/piece/piece.html" },
  // ],
},
```

The last key in `issues.js` is automatically treated as the current issue — the homepage updates without any further configuration change.

### 2. Add a label in each language file

In `src/_i18n/en.yml`, `es.yml`, and `fr.yml`, add a line under the `issues:` key:

```yaml
issues:
  issue09: "Issue (9) | Theme | April 2025"
```

### 3. Scaffold the article directory

```bash
bash utility/intake/new-issue.sh issue09
```

This creates `src/issue09/`, `src/issue09/incoming/`, `src/issue09/images/`, and the Eleventy directory data file. See [Issue intake utility](#issue-intake-utility) for the full conversion workflow.

### 4. Add article files

#### Converting from Word

Place each article as a Markdown file in the `incoming` folder inside the relevant issue folder, ex. `src/issue09/incoming/`. Use `utility/intake/convert-docx.sh` to generate them from Word files (recommended). Example of the full command:

```bash
$ utility/intake/convert-docx.sh src/issue09/incoming/editors-intro.docx
```

#### Adding manually

You can also create them manually. Every article needs this front matter:

```yaml
---
layout: article # article | project | page
section: articles # introduction | articles | projects | reviews | interactives
title:
  long: "Full Article Title"
  short: "Short Title" # used in running headers of PDF
doi: "10.7916/..."
author:
  - name: Author Name
    shortname: Last # used in PDF running header
    bio: >
      Author bio in markdown.
pubDate: April 2025 # human-readable; do NOT use the key "date"
issue: 9
order: 1 # controls position within section in TOC
abstract: >
  Article abstract.
language: en
# pdf: false             # add this line to suppress the PDF link
---
Article body in Markdown.
```

For **project** entries, also include:

```yaml
layout: project
link: "https://project-url.example"
thumb: /issue09/images/project-thumb.jpg
```

### 5. Add images

For new issues, images live inside the issue folder at `src/issue09/images/` and are served from `/issue09/images/`. When using `convert-docx.sh`, images are extracted there automatically.

Reference images in article markdown using a root-relative path:

```html
<figure>
  <img src="/issue09/images/filename.jpg" alt="Short description" loading="lazy" />
  <figcaption>Figure 1. Full caption text.</figcaption>
</figure>
```

To wrap the image in a link:

```html
<figure>
  <a href="https://external-site.com" target="_blank">
    <img src="/issue09/images/filename.jpg" alt="Short description" loading="lazy" />
  </a>
  <figcaption>Figure 1. Caption with link to the source.</figcaption>
</figure>
```

**Rules:**

- Always use a root-relative path starting with `/issue09/images/` — relative paths break on language-variant pages (`/es/`, `/fr/`).
- Always include `alt` (used as the PDF caption fallback) and `loading="lazy"`.
- Do not use the old Jekyll `{% include image.html %}` syntax — it is not processed by Eleventy.

### 6. Add an interactive (optional)

A self-contained HTML/JS piece — like Marisa Parham's `.break .dance` in Issue 3 — ships as **two** files, because a JavaScript-rendered page exposes almost no text to a search engine, to this site's own search, or to a screen reader before the animation loads.

1. **The interactive.** Put the HTML and its assets in `src/issue09/piece-name/`. Nothing to add to `.eleventy.js` — the passthrough and ignore rules are derived automatically from the `url` you register in step 3.
2. **A companion page.** Create `src/issue09/piece-name.md` with `section: interactives` and the same front matter any article gets — `title`, `author`, `doi`, `abstract`, `pubDate`, `issue`, `order`, `language`, and `pdf: false` unless you're producing one. Its body carries the piece's text in linear, readable form and links into the interactive. **This is the citable page and the one that carries the DOI.** It behaves like any other article: language variants, search, sitemap, and every `check-issue` gate.
3. **Register the pairing** in the `interactives` array in `src/_data/issues.js`:
   ```js
   interactives: [
     {
       title: "Piece Title",
       author: ["Author Name"],
       companion: "/issue09/piece-name.html",
       url: "/issue09/piece-name/piece-name.html",
     },
   ],
   ```
   `url` drives the build; `companion` records the pairing. The TOC's **Featured** section is rendered from the companion's own front matter, so it localizes into `/es/` and `/fr/` like every other entry.
4. **In the interactive's `<head>`**, point `<link rel="canonical">` and `citation_fulltext_html_url` at the companion, and do **not** emit `citation_doi` — the companion asserts it. Two URLs claiming one DOI reads to Crossref and Google Scholar as duplicate records, which is the opposite of what the companion is for.

### 7. Generate PDFs

```bash
bash utility/latex/makeIssues.sh issue09
```

Pre-existing PDFs in `src/assets/` are never overwritten unless you explicitly run the script for that issue.

---

## Issue intake utility

When editors receive copy-edited Word files from authors, two scripts in `utility/intake/` handle the conversion to Markdown.

### Scaffold a new issue

```bash
bash utility/intake/new-issue.sh issue09
```

Creates:

- `src/issue09/incoming/` — drop `.docx` files here
- `src/issue09/images/` — extracted images will land here
- `src/issue09/issue09.11tydata.js` — Eleventy directory data file

### Convert a Word file to Markdown

```bash
bash utility/intake/convert-docx.sh src/issue09/incoming/author-title.docx
```

This uses Pandoc 3 (already required by the PDF pipeline) to:

- Convert the `.docx` to `src/issue09/author-title.md`
- Extract embedded images directly to `src/issue09/images/` (no `media/` subdirectory), renamed `author-title-imageN.ext` so they're traceable back to the source article
- Rewrite image paths to absolute `/issue09/images/…` (required for language-variant pages)
- Normalize bare curly/smart quotes (`‘ ’ “ ”`) left over from Word — most often found in table cells — to the same escaped straight-quote style used throughout the rest of the document (see [Inline normalization](#inline-normalization) for why this step is Perl and not `sed`)
- Inject a complete YAML front matter stub with `# TODO` placeholders for every required field
- Convert figure rubric blocks into `<figure>` HTML (see [Captioning images](#captioning-images) below)

Edit the output `.md` and fill in all `# TODO` fields before building. The `section` field must be exactly one of: `introduction`, `articles`, `projects`, `reviews` — the TOC will not display the article otherwise.

### Captioning images

Authors caption a figure by typing a `caption=`/`alt=`/`url=` rubric as its own paragraphs directly after the image (blank line between each, no manual line break inside one — see the [For Authors](https://archipelagosjournal.org/authors.html#images) guidelines for the author-facing version of this). Two shapes are recognized by `utility/intake/convert-images.py`:

1. **Embedded image** (preferred) — the author inserts the real picture in the `.docx` (Insert > Picture); Pandoc already extracts and renames it before this script runs, so only the rubric is needed, no `img=` line:

   ```
   caption="insert caption here"

   alt="insert alt text here."

   url="http://optional-url.com"
   ```

2. **Placeholder** — used when the image isn't embedded yet; an editor must separately drop a matching file into `src/issue09/images/`. Same rubric, with an `img=` filename line first:

   ```
   img="my-image.jpg"

   caption="insert caption here"

   alt="insert alt text here."

   url="http://optional-url.com"
   ```

`caption` and `alt` are required in both shapes; `url` is optional. A block that doesn't match either shape exactly (wrong order, a missing required field, an image inline within a sentence rather than alone on its own paragraph) is left untouched in the output for manual conversion. Run `bash utility/intake/test-convert-images.sh` to check the converter against its fixtures.

### Inline normalization

The text-level cleanup during intake — image paths made absolute, `{.mark}` and `{.underline}` spans stripped, curly quotes normalized — lives in [`utility/intake/normalize-inline.pl`](utility/intake/normalize-inline.pl).

It is Perl rather than `sed` deliberately. BSD `sed` (macOS) matches **bytes**, not characters, unless the caller's locale is UTF-8. In the `C` locale a character class like `[“”]` becomes the byte set `E2 80 9C 9D`, which also matches the leading bytes of every other `U+20xx` character — em dash, en dash, ellipsis, narrow no-break space. Those get half-replaced, their trailing byte orphaned, and the file is no longer valid UTF-8:

```
input:            em dash — en dash – ellipsis … curly “q”
old sed, C locale: em dash \"\"^T en dash \"\"^S ellipsis \"\"& curly \"\"\"q\"\"\"
```

That made correctness depend on the caller's environment: fine from an interactive Terminal, silently corrupting from cron, CI, or a shell with no `LANG`. `perl -CSD` decodes UTF-8 itself, so the result is the same everywhere. For the same reason the script uses `perl -i` instead of `sed -i ''`, which is BSD-only and fails on GNU sed.

```bash
bash utility/intake/test-normalize-inline.sh
```

Every case runs under both a UTF-8 locale and `C`, since that difference is exactly what the tests exist to catch.

---

## Link checking

The project uses [linkinator](https://github.com/JustinBeckwith/linkinator) to scan the built site for broken links.

```bash
npm run build
npm run check-links
```

linkinator crawls `_site/` recursively and reports any URLs that return an error status. Results are printed to stdout — broken links appear as `[404]`, gone pages as `[410]`, server errors as `[5xx]`.

**Configuration** is in [`linkinator.config.json`](linkinator.config.json) at the repo root. Key settings:

- `skip` — patterns for URLs to skip entirely (DOIs, social media, known bot-blocked domains, the live `archipelagosjournal.org` domain)
- `statusCodes` — `429` and `403` are treated as warnings rather than errors (rate-limiting and bot blocks that don't mean the link is actually dead)
- `verbosity: "error"` — only broken links are printed; passing links are suppressed

There is a second, separate list at [`utility/check-issue/flaky-domains.json`](utility/check-issue/flaky-domains.json), used only by `npm run check-issue`. It does not suppress requests the way `skip` does — it downgrades failures on known rate-limiting hosts so they're still reported but don't block publication. See [Flaky domains](#flaky-domains).

To write a report of all broken external links to a file at the repo root (local use only — macOS/Linux):

```bash
npm run report-links
```

This writes two files to the repo root (both gitignored):

- `broken-links.txt` — external URLs returning 404/410/5xx (genuinely broken)
- `missing-local.txt` — URLs returning status `0` (no HTTP response; usually local image paths, not real errors)

**What to ignore:** `[0]` status on local image paths is a linkinator limitation (it cannot HEAD-check local files) — these are not real errors. Dead links in article body content (old blogs, defunct academic sites) are expected and not fixable from here.

**CI:** The link check runs automatically on every push via GitHub Actions (`.github/workflows/build.yml`) with `continue-on-error: true`, so it surfaces the report without blocking deployment.

### Same-page anchor links

linkinator doesn't cover `href="#id"` links (in-page anchors, e.g. the editor bio links on the Credits page, or footnote references). Those are checked separately:

```bash
npm run check-anchors
```

`utility/check-anchors.js` scans every built HTML file and checks each `href="#..."` against a real `id="..."`/`name="..."` on that same page (the bare `href="#"` "return to top" idiom is intentionally skipped, since it needs no target). This is a plain per-file HTML scan, not a crawl — linkinator does have a `checkFragments` option, but it turned out to only reliably validate fragments on pages reached within the first hop or two of a crawl (e.g. a page linked directly from the site root); it silently skips validation, with no warning, for anything reached deeper in the recursion — which is nearly all of this site's actual content. `check-anchors.js` avoids that blind spot entirely since it doesn't crawl at all.

**CI:** Runs automatically on every push, same non-blocking pattern as the link check (`continue-on-error: true`).

---

## Issue integrity check

Before cutting a finished issue over to production, run a full integrity gate scoped to just that issue:

```bash
npm run check-issue -- issue09   # defaults to the current issue (last key in issues.js) if omitted
```

This builds the site, then runs nine checks (`utility/check-issue/`) and exits non-zero if any of them fail:

| Check | What it verifies |
| --- | --- |
| **HTML validity** | Runs [html-validate](https://html-validate.org/) against the issue's built pages (en/es/fr). Config (`htmlvalidate.config.json`) disables rules that just reflect this codebase's deliberate conventions (self-closing void elements, inline table-width styles, legacy Dublin Core `profile`/`scheme` attributes) so only genuine structural errors surface — unclosed/misnested tags, duplicate ids, empty headings, etc. |
| **Links** | Runs linkinator with the issue's own built pages as crawl entry points (reuses the root `linkinator.config.json` unmodified). `--recurse` stays on, so links out into older issues, `/public/`, the homepage, and cross-language switcher links are still followed and validated — this is narrower and faster than `npm run check-links`, not just a re-run of it. Unlike `report-links.sh`, unresolved (`[0]`) links are treated as hard failures here — except on the domains listed in [`utility/check-issue/flaky-domains.json`](utility/check-issue/flaky-domains.json), see [Flaky domains](#flaky-domains) below. |
| **Anchors** | Runs `check-anchors.js` (see [Same-page anchor links](#same-page-anchor-links)) scoped to just the issue's own built pages, via the same manifest every other check here uses. Catches broken `href="#id"` links — e.g. a bio link or footnote reference pointing at an id that doesn't exist on the page. |
| **Front matter & i18n** | Every article's front matter is checked field-by-field against the intake stub's known placeholder text (not just a `# TODO:` grep — this also catches placeholders where the `# TODO:` prefix was stripped but the text itself was never replaced). Also confirms the issue has a label in `en.yml`, `es.yml`, and `fr.yml`. |
| **Quotation marks** | Flags curly/smart quotation marks (`‘ ’ “ ”`) left in an article's markdown source — a common Word autocorrect artifact contributors are asked to avoid (see [Submission Guidelines](src/_i18n/en/authors/authors.md)), which can render unreliably through the PDF/LaTeX pipeline. `convert-docx.sh` now normalizes these automatically at intake time, so this is mainly a safety net for hand-edited content or articles converted before that fix. |
| **Images** | Every `<img>` under `/issueXX/images/` (or the legacy `/images/issueXX/`) in the built English page must exist on disk, have non-empty `alt` text that isn't just the filename, meet a minimum width (`check-issue.config.json`, default 800px, matching the [author image guidelines](#adding-a-new-issue)), and not duplicate another image's alt text within the same article. |
| **PDFs** | Every article without `pdf: false` must have a matching file at `src/assets/issueXX/<slug>.pdf`. |
| **Footnotes** | Every footnote reference (`#fnrefN`) in the built HTML must have a matching definition (`#fnN`), and vice versa — catches renumbering mistakes. |
| **Accessibility** | Runs [axe-core](https://github.com/dequelabs/axe-core) against each built English page via jsdom (no headless browser) — see [Accessibility](#accessibility). |

### Flaky domains

> **Editable list:** [`utility/check-issue/flaky-domains.json`](utility/check-issue/flaky-domains.json)
>
> This is the only place where the link check is told to stop failing on something, so it is worth re-reading whenever a link problem seems to have disappeared on its own. Keep it short, and prefer fixing a link over adding its host.

Some hosts routinely time out or rate-limit under a recursive crawl even though their links are perfectly good — web archives above all. On a large issue, `web.archive.org` alone can account for fifty-odd apparent failures, which buries the handful of real ones.

`utility/check-issue/flaky-domains.json` is a short list of such domains:

```json
{
  "domains": ["archive.org", "doi.org", "hdl.handle.net"],
  "tolerateStatuses": [0, 403, 408, 429, 503]
}
```

Failures on these are reported in `log.md` under **Tolerated (flaky domains)** and do **not** fail the check. Add a domain by appending to `domains` — matching is on hostname and covers subdomains, so `archive.org` also covers `web.archive.org`.

Two deliberate limits on how forgiving this is:

- It is **not** the same as the `skip` list in the root `linkinator.config.json`. Skipped links are never requested at all and vanish from the report entirely; domains listed here are still requested and still listed — they just don't gate publication. You keep the information, you lose the false alarm.
- `tolerateStatuses` covers timeouts (`0`), bot-blocking (`403`), and rate limiting (`408`/`429`/`503`). **`404` and `410` are deliberately excluded**, so a missing archive snapshot or a dead handle is still a hard failure. A dead link is a dead link regardless of which domain it's on.

Run the fixture-based unit tests for the check scripts themselves with:

```bash
bash utility/check-issue/test-check-issue.sh
```

This is a manual, standalone script — it is **not** wired into CI, so it won't block a build.

---

## Accessibility

### Conventions to follow when writing/converting content

- **Heading levels must not skip.** `article.njk`/`project.njk` already emit the page's only `<h1>` (the title). Article body markdown must start its own sections at `##` (h2), never `#` — the abstract heading and the "Authors' Bios" heading are also h2, as siblings of the body's own `##` sections.
- **Alt text must describe the image**, not name the file (`alt="schoolclass.jpg"`) or reuse another image's alt text. Every `<figure>` should have a real, descriptive `alt` distinct from any other image in the same article.

### Site-wide structure

`default.njk` provides a full landmark structure on every page: a skip-to-content link, `<aside>` (sidebar), `<header>` (masthead), `<main id="main-content">`, and `<footer>`. Footnote back-references get a localized `aria-label` ("Back to content" / "Volver al contenido" / "Retour au contenu") via an Eleventy transform (`.eleventy.js`, `footnote-backref-label`) rather than at the markdown-it level, since Eleventy doesn't thread the page's `lang` into markdown-it's render `env`.

### Automated checks

| Tool | What it checks | How to run |
| --- | --- | --- |
| **`check-a11y.js`** | Runs [axe-core](https://github.com/dequelabs/axe-core) against each built English page via [jsdom](https://github.com/jsdom/jsdom) (no headless browser dependency) — heading order, landmarks, labels, and ARIA under the `wcag2a`/`wcag2aa`/`best-practice` rule sets. `color-contrast` is disabled here since jsdom can't compute a real CSS cascade/layout. | Wired into `npm run check-issue` as one of the eight checks (manual, not in CI). |
| **`check-contrast.js`** | Verifies a small hardcoded set of known text/background color pairs in `main.css` against their WCAG AA thresholds (4.5:1 normal text, 3:1 large text), using plain hex-math — no CSS parsing/rendering. It's an allowlist, not a general linter: extend `PAIRS` in the script whenever a new text color is added to `main.css`. | `npm run check-contrast`. Wired into CI (`.github/workflows/build.yml`) as a non-blocking step, same pattern as `check-links`. |

Test both with:

```bash
bash utility/check-issue/test-check-issue.sh   # includes check-a11y.js fixture tests
bash utility/test-check-contrast.sh
```

**Known, documented exception:** `check-a11y.js` hardcodes one exception (`KNOWN_EXCEPTIONS` in the script) for the `region` rule on `#sidebar-checkbox` and its `<label>`, which drive the site's CSS-only mobile-menu toggle via sibling selectors in `main.css` (`#sidebar-checkbox:checked + .sidebar`, `~ .wrap`, `~ .sidebar-toggle`). Both elements must stay direct body-level siblings for that CSS to work, so they can't be wrapped in a landmark without breaking the toggle. Every other rule and node still fails normally — this is the only suppressed finding.

---

## Deployment

> Runbooks, server details and the record of past incidents live in
> [`archie-ops`](https://github.com/elotroalex/archie-ops) — a **private** companion
> repository. If that link 404s for you, you don't have access yet; ask. Everything
> needed to build, author and check the site is here in the public repo.

The site deploys to three tiers:

| Tier | Deploys to | How | Indexed |
|------|-----------|-----|---------|
| dev | GitHub Pages, under `/archie-next/` | automatic on every push to `staging` | no |
| preview | `preview.archipelagosjournal.org` | `bash utility/prod.sh --preview --go`, any branch | no |
| production | `archipelagosjournal.org` | `bash utility/prod.sh --go`, from `main` | yes |

GitHub Pages is the free, zero-effort tier and catches most things; the preview tier
exists for what a subpath deploy on a different host cannot show you — real root-relative
paths with no `/archie-next/` prefix rewriting, the real Apache config, and real
`.htaccess` redirects.

**Day-to-day workflow:** all work (new issues, edits, fixes) happens on `staging` or is merged into it. GitHub Pages updates automatically on every push to `staging`.

> **Production deploys are not run by CI, and cannot be.** Reclaim throttles
> Microsoft/Azure IP ranges because of abuse, and GitHub Actions runners sit inside
> them — confirmed across three runs on 2026-08-20, each hanging ~135s on a TCP
> timeout to port 22, while the same key connects fine from a laptop. This is standing
> host policy, not a fault awaiting a fix; don't re-open it with support. The
> `deploy-production` job in `build.yml` is kept because everything except the
> transport (build, checks, preflight, the `SITE_URL` interlock, the approval gate) is
> verified and reusable if the transport is ever solved — see *Server-pull* below.

**Publishing to production:**

```bash
git checkout main && git merge staging
git push && git tag prod-$(date +%Y-%m-%d) && git push --tags
```

The push and the tag are the rollback record, not the deploy. The deploy itself is
[`utility/prod.sh`](utility/prod.sh), which **dry-runs by default and writes nothing
without `--go`**:

```bash
bash utility/prod.sh                  # production: build, check, print the plan
bash utility/prod.sh --go             # production: same, then actually rsync
bash utility/prod.sh --preview        # preview tier: dry run
bash utility/prod.sh --preview --go   # preview tier: deploy
```

**Preview mode** (`--preview`) targets `PREVIEW_PATH` instead of `DEPLOY_PATH`, builds
with `PREVIEW_URL` as `SITE_URL`, and leaves `ELEVENTY_ALLOW_CRAWLERS` unset — the three
ways the tiers differ. Its preflight assertions **invert**: it refuses to ship a build
whose `robots.txt` allows crawlers or that lacks the `noindex` meta tag, exactly as the
production path refuses one that has them, so a build made for one tier cannot reach the
other. Backups go to a separate `.deploy-backups/preview/` subtree, and the script
refuses to run if `PREVIEW_PATH` and `DEPLOY_PATH` are ever set to the same path.

The git guards relax under `--preview`: any branch, and a dirty tree only warns. Looking
at unfinished work is what the tier is *for*. Production stays strict, because the
`prod-*` tag has to reproduce what is live.

It reads host/account/paths/URLs from `utility/deploy.env` (gitignored — see
*Configuration* below), refuses to run from a branch other than `main` or with a dirty
tree, cleans `_site/` before building, builds with `ELEVENTY_ALLOW_CRAWLERS=true` and
the canonical `SITE_URL`, runs the blocking checks, and aborts if the rsync plan would
delete more than `MAX_DELETIONS` (default 50) remote files or would touch
server-managed state. The full plan is written to `deploy-plan.txt` at the repo root.
Pass `--allow-mass-delete` when a large deletion count is genuinely intended — there
has been exactly one such case, the 2026-08-20 cutover.

Three things the script encodes, because each has cost real time:

- **GNU rsync, not the system one.** macOS ships Apple's `openrsync`, which accepts
  `--delete-after` alongside `--backup-dir` and then *silently ignores the deletions*
  — the dry run still lists every file it will not remove. That shipped six days of
  additive-only deploys after the cutover. `prod.sh` requires `/opt/homebrew/bin/rsync`
  (`brew install rsync`) and refuses to run against `openrsync`.
- **Eleventy does not clean `_site/`.** A file deleted from `src/` survives in the
  build and gets redeployed as current, so the script always builds from scratch.
- **Read the deletion count, not the transfer count.** `--stats` prints
  `Number of deleted files: N`; that is the number the risky flags actually control.
  The script prints it before and after, and warns if the two disagree.

One shell footgun worth knowing, since it bit the preflight itself: under
`set -o pipefail`, `grep -rl … | head -1` reports failure whenever the recursive grep
outruns the pipe buffer and takes SIGPIPE, *even on a match*. The noindex detection was
written that way and failed open nondeterministically — in the direction that would let
a noindexed build reach production. It is `grep -rq` now, with no pipeline at all.

After a deploy, return to `staging` for the next issue:

```bash
git checkout staging
```

### Server-pull (not yet built)

The path out of hand-run deploys is to invert the direction: CI builds and publishes
output, the server pulls it. Triggered by **webhook, not cron** — GitHub webhooks come
from four IPv4 ranges over HTTPS, a path that demonstrably works from this host, versus
~5,645 rotating ranges over SSH. Any receiver must verify GitHub's HMAC signature; an
endpoint that runs `git pull` on unauthenticated POST is not acceptable. Design notes
are in `archie-ops`.

### Configuration

> **Concrete values live outside this repository.** This repo is public, so it documents
> the mechanism rather than the host, account and paths. They live in
> [`archie-ops`](https://github.com/elotroalex/archie-ops), a private companion repo. Copy
> [`utility/deploy.env.example`](utility/deploy.env.example) to `utility/deploy.env`
> (gitignored) and fill it from the private ops notes. Secrets — the SSH private key,
> the GitHub secret values, the cPanel login — belong in a password manager, never in
> any repository, private ones included.


The deploy target lives entirely in repository settings, never in the workflow, so moving from the pre-cutover preview to the live docroot is a settings change with no code change.

Settings → Secrets and variables → Actions.

**Secret:**

| name | value |
|------|-------|
| `SSH_PRIVATE_KEY` | Full contents of the CI-only private key, `-----BEGIN`/`-----END` lines and trailing newline included |

**Variables** (deliberately variables, not secrets — this is operational config you want visible and auditable in the run log, and an SSH host key is public information):

| name | preview | live |
|------|---------|------|
| `DEPLOY_HOST` | the Reclaim server hostname | same |
| `DEPLOY_USER` | the cPanel account name | same |
| `DEPLOY_PORT` | `22` | same |
| `DEPLOY_PATH` | the preview docroot | the live docroot |
| `SITE_URL` | the preview URL | `https://archipelagosjournal.org` |
| `ALLOW_CRAWLERS` | *(unset)* | `true` |
| `MAX_DELETIONS` | `50` | `50` |
| `SSH_KNOWN_HOSTS` | `ssh-keyscan` output, verified out of band | same |

`DEPLOY_HOST` should be the Reclaim **server** hostname rather than `archipelagosjournal.org`: SSH to the domain only works while that A record points, unproxied, at the Reclaim box, and the record may change during cutover. A `known_hosts` entry is keyed by the hostname string you connect to, so capture `SSH_KNOWN_HOSTS` against the same hostname you put in `DEPLOY_HOST`.

There is also a `production` environment (Settings → Environments) with a required reviewer and deployment branches restricted to `main`, so every production run needs an explicit human approval.

### Dry runs

`utility/prod.sh` dry-runs by default: run it with no arguments and it builds, runs
every blocking check, produces the full rsync plan, writes that plan to
`deploy-plan.txt`, prints the files that would be deleted, and writes nothing to the
server. Only `--go` deploys.

It refuses to proceed if rsync would delete more than `MAX_DELETIONS` (default 50)
remote files, unless `--allow-mass-delete` is passed. That check exists for exactly one
legitimate case — the live cutover, which removed the old Jekyll site.

The workflow's own dry run (Actions → Build and Deploy → Run workflow → branch `main`,
**Dry run** checked) still builds and runs every check, but its rsync step cannot reach
the server; see the note under *Deployment* above.

### Preview → live cutover

1. Take a full snapshot of the existing site and download it off-server (a 500 MB tarball left in the account eats the cPanel quota, and inside `public_html` it would be web-accessible):
   ```bash
   ssh <user>@<host> 'tar czf ~/pre-cutover-$(date -u +%Y%m%d).tar.gz -C ~ public_html'
   ```
2. Flip three variables: `DEPLOY_PATH`, `SITE_URL`, and set `ALLOW_CRAWLERS=true`.
3. Run a manual **dry run** and confirm the deletion count matches the old Jekyll file count, and that `.well-known`, `cgi-bin`, and `.htaccess` are *not* in the plan.
4. Re-run with **allow_mass_delete** checked.
5. Verify: `robots.txt` says `Allow: /`, no `noindex` meta anywhere, and 5–10 legacy article URLs still resolve — DOI resolution depends on the frozen URL structure.

### What the deploy does not touch

`.htaccess`, `.htpasswd`, `.well-known/`, `cgi-bin/`, and the cPanel stats directories are on the rsync exclude list. They are **server-managed state**: `.well-known/` carries AutoSSL's domain-control challenges (deleting it silently breaks certificate renewal about 60 days later), and `.htaccess` carries the PHP handler, any redirects, Directory Privacy, and the preview's `X-Robots-Tag` header. Because they are excluded, they are never overwritten *and* never deleted.

Never add `--delete-excluded` to the rsync flags — it inverts that exclude list into a kill list.

### Rollback

1. **Per-deploy backup**, automatic. Every run leaves `~/.deploy-backups/<UTC stamp>/` containing the previous version of every file it changed or removed; `prod.sh` prints the exact path and the restore command when it finishes. Restore with `rsync -a ~/.deploy-backups/<stamp>/ ~/public_html/`. This restores changed and deleted files but does not remove files the deploy added — for a clean revert use 2.
2. **Re-deploy a known-good commit** — the canonical rollback, since the build is fully reproducible from source. Check out an earlier `prod-*` tag and run `bash utility/prod.sh --go --any-branch`, or revert on `main` and deploy that.
3. **The pre-cutover tarball**, for the one-time worst case.

Prune old backups periodically — the site is ~500 MB, so they add up against the cPanel quota:

```bash
ssh <user>@<host> 'ls -1dt ~/.deploy-backups/*/ | tail -n +4 | xargs -r rm -rf'
```

### Site URL and indexing

`src/_data/site.js` builds every absolute URL the site emits (canonical, hreflang, `og:url`, `citation_*`, sitemap `<loc>`, atom, JSON-LD) from `SITE_URL`, defaulting to the canonical `https://archipelagosjournal.org`. It throws at build time if `SITE_URL` isn't https, and — the important one — if `ELEVENTY_ALLOW_CRAWLERS=true` is combined with a non-canonical `SITE_URL`. A mistyped variable therefore can't ship preview canonicals or a preview sitemap to a build search engines are allowed to crawl.

Indexing is blocked two ways, both keyed off `ELEVENTY_ALLOW_CRAWLERS`: `robots.txt` (generated by `src/robots.11ty.js`) and a `<meta name="robots" content="noindex, nofollow">` in `head.njk`. Both are needed. robots.txt is only honored at a **host root**, so it does nothing at all for the GitHub Pages preview at `elotroalex.github.io/archie-next/` — the meta tag is what actually covers a subpath deploy. On the Reclaim preview subdomain, an `X-Robots-Tag` header in its hand-placed `.htaccess` adds a third layer, since robots.txt prevents crawling but not indexing from an external link.

---

## Caching

An edit to a page that already existed used to stay invisible to returning readers until they hard-refreshed. Two independent causes, one on each side of the wire.

**Documents.** The host sends no `Cache-Control` and no `ETag` on HTML — only `Last-Modified`. With no explicit freshness directive, browsers fall back to *heuristic* caching: they guess a freshness lifetime of roughly 10% of the document's age at the moment it was fetched. `rsync` only transfers changed files, so an article untouched for two years is served with a two-year-old `Last-Modified`, and a reader's browser therefore treats its copy as fresh for about two and a half months — during which it never contacts the server at all. Ship an edit to that article and that reader keeps seeing the old text. Brand-new pages always looked correct, because there was no cached copy to go stale; that asymmetry is the tell.

**Assets.** The host sets `Cache-Control: public, max-age=604800` on css/js/images, and `main.css` was linked at a fixed URL, so a stylesheet change was invisible for up to a week no matter what the HTML said.

Both halves are fixed:

1. `utility/htaccess-cache.conf` makes documents (`.html`, `.json`, `.xml`, `.txt`) revalidate on every visit. `no-cache` does **not** mean "don't store" — the browser keeps its copy and simply asks first, and the answer is a bodyless `304` unless the page really changed. The server already answers conditional requests correctly, so this costs one small round trip per document and no re-download.
2. The `bust` filter in `.eleventy.js` appends `?v=<first 8 hex of the file's sha1>` to `main.css`, `syntax.css`, `main.js` and `fuse.min.js`. Change the file, the hash changes, the URL changes, and every browser fetches it — no waiting out a week-long `max-age`. The same `.htaccess` block gives any request carrying a `?v=` hash a year-long `immutable` lifetime, which is now safe precisely because the URL is content-addressed.

The long-cache rule is keyed off the **query string**, not off a path or a file extension, so it can never freeze a file that isn't fingerprinted — the interactives' own JS under `/issueXX/`, `/public/js/special/multiverse.js`, article images, the PDFs in `/assets/`. Those keep the host's default week. If one of them ever needs to change under the same filename, either bump it by hand (`?v=2` at the reference) or route it through the `bust` filter.

Reading the query string turned out to be the fiddly part, and the block carries the finding in a comment so it isn't rediscovered the hard way. `SetEnvIf Query_String` cannot work anywhere: mod_setenvif's plain form knows only a short list of special names and treats everything else as a request header, so it quietly matches a `Query-String` header no client sends — no match, no error. `SetEnvIfExpr "%{QUERY_STRING} =~ ..."` is the correct syntax and simply sets nothing on this host; a probe header confirmed a sibling `SetEnvIf Request_URI` in the same file firing while the `Expr` form did not. The block therefore sets the variable with mod_rewrite's `[E=...]`, which works and which the file already depends on for the www → non-www redirect. The same probe established the other half: mod_headers **does** override mod_expires for `Cache-Control` here, but leaves mod_expires' `Expires` header behind, so the block unsets it — a stale absolute `Expires` next to a one-year `max-age` is a contradiction, and old caches don't all resolve it the same way.

The filter resolves its source file from the `/public/...` tail of whatever path it's handed rather than from the front of the string, so it is agnostic to `ELEVENTY_PATH_PREFIX` and composes with `url` on the staging deploy (`{{ '/public/css/main.css' | url | bust }}`). A path it can't read passes through unchanged instead of failing the build.

### Applying the .htaccess block

The server's `.htaccess` is hand-managed and on the rsync exclude list — it carries the PHP handler, the legacy Jekyll redirects and the preview tier's `X-Robots-Tag`, none of which exist in this repo. `prod.sh` must never deploy it. Append the block once, with a backup:

```bash
scp utility/htaccess-cache.conf <user>@<host>:~/htaccess-cache.conf
ssh <user>@<host> 'mkdir -p ~/.deploy-backups/htaccess && cd <DEPLOY_PATH> \
  && cp -p .htaccess ~/.deploy-backups/htaccess/.htaccess.bak-$(date +%F-%H%M%S) \
  && cat ~/htaccess-cache.conf >> .htaccess && rm ~/htaccess-cache.conf'
```

**The backup goes outside the docroot, not next to the original.** A `.htaccess.bak-*` left in `public_html/` is not on `prod.sh`'s rsync exclude list, so the next deploy plans to delete it — and because the name starts with `.htaccess`, it trips the "would delete server-managed state" abort and blocks the deploy entirely. (It is not web-readable either way: Apache's default `^\.ht` deny returns 403. Verified.) Keeping backups in `~/.deploy-backups/htaccess/` sidesteps both problems and puts them alongside the deploy backups `prod.sh` already writes.

Then verify from anywhere:

```bash
curl -sI https://archipelagosjournal.org/issue09.html | grep -i cache-control
curl -sI "https://archipelagosjournal.org/public/css/main.css?v=$(curl -s https://archipelagosjournal.org/ | grep -o 'main.css?v=[0-9a-f]*' | cut -d= -f2)" | grep -i cache-control
```

Expected: `no-cache, must-revalidate` on the document, `public, max-age=31536000, immutable` on the fingerprinted stylesheet. Also confirm the negative cases — `main.css` with no query, with `?v=zzz`, and with `?foo=1` must all still report the host's `max-age=604800`, or the rule is matching too broadly and is freezing un-fingerprinted files for a year.

Both `<IfModule>` guards mean a host without `mod_headers` or `mod_rewrite` degrades to today's behavior rather than a 500. To roll back, restore the dated `.htaccess.bak-*` written by the recipe above.

**Applied to production on 2026-08-27**, verified with the checks above plus the existing redirects, the www → non-www canonical, and a conditional GET still answering `304`.

---

## Traffic reports

```bash
bash utility/traffic-report.sh              # whole site, current month
bash utility/traffic-report.sh issue09      # one issue, all three languages
bash utility/traffic-report.sh issue09 --archive Aug-2026
bash utility/traffic-report.sh --all-logs   # current month plus every archive
```

Reads the production Apache access log over SSH and reports page views, most-read pages, PDF downloads, a per-language split, and external referrers. Parsing happens on the server, so only the summary crosses the wire.

It exists because the obvious alternatives don't answer the question. cPanel's **AWStats** returns an empty top-pages section for this domain and offers no way to ask about everything under `/issue09/`. **Search Console** covers Google search traffic only, which misses the citation- and syllabus-following readers who are a real share of this journal's audience — worth using alongside this, not instead of it (Performance → Pages → filter URL contains `issue09`).

Two caveats. The bot filter catches self-identifying crawlers, not stealth scrapers, so page-view counts are an **upper bound** on human traffic. And referrer spam is rampant — `www.bing.org`, `www.google.org`, `www.yandex.org` are fabricated; only exact domains like `https://www.google.com` and `https://scholar.google.com` are real.

**Log retention needs a setting checked.** cPanel can delete the previous month's archived logs at the end of each month, which would leave nothing to compare against. In cPanel → Metrics → **Raw Access**, ensure *"Archive logs in your home directory"* is on and *"Remove the previous month's archived logs"* is off.

---

## Internationalization

The site publishes in English, Spanish, and French. Each language is a full parallel version of the site, not a translation layer.

### UI strings

All interface text lives in `src/_i18n/{en,es,fr}.yml`. Add or edit keys there to change labels, headings, and navigation text. Keys are accessed in templates as:

```nunjucks
{{ i18n[lang].global.key_name }}
```

The `lang` variable is set per-directory (`en` by default; `es` in `src/es/`; `fr` in `src/fr/`).

### Article content

Articles are written in one language. Spanish and French variants of article pages share the same body content but render the site shell (navigation, labels, headings) in the appropriate language. Abstract translations can be included in front matter:

```yaml
abstract: >
  English abstract.
abstract_es: >
  Resumen en español.
abstract_fr: >
  Résumé en français.
```

### Info pages (About, Authors, Credits, Reviewers, Valences, Workflow, CFPs)

Each info page is a native Eleventy page — front matter plus a markdown body — living directly in `src/_i18n/{en,es,fr}/`, e.g. `src/_i18n/es/about.md`. There's no separate template file to edit; the content file *is* the page. A per-language directory data file (`src/_i18n/{en,es,fr}/{lang}.11tydata.js`) supplies the shared `layout: page` and `lang` defaults, so an individual page's front matter only needs its own `title` and `permalink`:

```yaml
---
title: about
permalink: es/about.html
---
Page content in markdown.
```

To add a new info page in this style: create the `.md` file in all three `src/_i18n/{en,es,fr}/` directories with matching `title`/`permalink` front matter (`permalink: about.html` for English, `permalink: es/about.html` / `fr/about.html` for the others).

A page can be taken down without deleting it by adding `published: false` to its front matter — used for calls for papers (`src/_i18n/{en,es,fr}/cfp/`) that are open one issue and closed the next; see `cfp/special.md` for a live example.

Any info page can drop `[[toc]]` on its own line to get an auto-generated table of contents (a nested list of links to that page's own `##`/`###` headings) — see [Table of contents](#table-of-contents) below.

### Table of contents

Drop `[[toc]]` on its own line anywhere in a page's markdown body to get an auto-generated, nested list of links to that page's `##`/`###` headings (deeper headings get real anchor ids too, for manual `[text](#id)` cross-references, but aren't listed in the TOC itself). Used on the Authors, Reviewers, and Valences pages.

```markdown
**Table of Contents**

[[toc]]
```

Powered by `markdown-it-anchor` + `markdown-it-toc-done-right`, wired into the shared markdown-it instance in `.eleventy.js`. Heading ids are slugified consistently (accents and punctuation stripped, e.g. "Índice" → `indice`), and repeated heading text on the same page (e.g. four separate "Review Process" subsections) is disambiguated automatically (`review-process`, `review-process-1`, `review-process-2`, ...).

### Adding a new UI string

1. Add the key under `global:` in all three yml files (`en.yml`, `es.yml`, `fr.yml`).
2. Use it in any Nunjucks template as `{{ i18n[lang].global.your_key }}`.
