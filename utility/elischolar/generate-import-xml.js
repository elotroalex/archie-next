#!/usr/bin/env node
/**
 * Generate bepress / Digital Commons batch-import XML for EliScholar, one file
 * per issue, from this repo's own article front matter.
 *
 * Usage:
 *   npm run elischolar                 # the current issue
 *   npm run elischolar -- issue03      # a named issue (or several)
 *   npm run elischolar -- --all        # every issue
 *   npm run elischolar:validate        # check the output against the schema
 *
 * Output: utility/elischolar/out/issueNN.xml
 *
 * Why the shapes here are the shapes they are -- each of these was checked
 * against the issue 9 records Yale already ingested by hand
 * (elischolar.library.yale.edu/archipelagosjournal/vol9/iss1/):
 *
 *   - DOIs are minted by EliScholar on ingest (issue 9 got 10.17132/2689-842X.10NN,
 *     sequential by position). The import schema has no doi element at all, so
 *     our existing Columbia 10.7916/ DOIs cannot be carried as *the* DOI. They
 *     are preserved as <identifier_type>doi</identifier_type> + <identifier>
 *     instead, so the original is not simply lost on the way in.
 *   - <fpage> is the item's position within the issue. That is what bepress
 *     itself puts in bepress_citation_firstpage on the issue 9 records, and it
 *     drives ordering. Position follows toc.njk's section order:
 *     introduction, articles, interactives, projects, reviews -- then `order`
 *     ascending inside each section.
 *   - <publication-date> comes from the issue-level `date` in src/_data/issues.js,
 *     not from each article's `pubDate`. Per-article pubDate is unreliable: it
 *     carries stale copy-pasted values across issues (issue04 has a "May 2016",
 *     issue06 a "March 2020"). The issue date is the one that is actually true
 *     for every item in the issue.
 *   - No <fulltext-url> is emitted for items with `pdf: false`. That matches
 *     what was already done by hand for issue 9's editors' introduction, which
 *     imported as a metadata-only record.
 *   - <author> carries xsi:type="individual". The XSD declares the element as
 *     the base AuthorName type (email + institution only, no name), and derives
 *     `individual` (adding lname/fname/mname/suffix) from it -- so xsi:type is
 *     how a name-bearing author is expressed and still validates. Set
 *     AUTHOR_XSI_TYPE = false below if EliScholar's importer would rather not
 *     see the attribute.
 */

const fs = require("fs");
const path = require("path");
const matter = require("gray-matter");
const markdownIt = require("markdown-it");
const markdownItFootnote = require("markdown-it-footnote");
const markdownItAttrs = require("markdown-it-attrs");
const markdownItSup = require("markdown-it-sup");

const issues = require("../../src/_data/issues.js");

const REPO = path.resolve(__dirname, "../..");
const OUT_DIR = path.join(__dirname, "out");
const SITE = "https://archipelagosjournal.org";

// --- Toggles -------------------------------------------------------------
const AUTHOR_XSI_TYPE = true; // emit xsi:type="individual" on <author>
const INCLUDE_TRANSLATED_ABSTRACTS = true; // append es/fr/en abstract translations
const INCLUDE_PROVENANCE = true; // canonical published URL as source_type/source

// Name of the journal's DOI field on EliScholar. DOI is a custom field in
// Digital Commons, so this must match what Yale has configured; "doi" is the
// conventional name. If the import rejects it, this is the only line to change.
const DOI_FIELD_NAME = "doi";

// Same markdown-it configuration the site itself renders with (.eleventy.js),
// so an abstract in the XML reads exactly as it reads on the published page --
// smart quotes, em dashes, and the backslash-escaped quotes that Pandoc intake
// leaves behind (\" and \') all resolve identically.
const md = markdownIt({ html: true, linkify: true, typographer: true })
  .use(markdownItFootnote)
  .use(markdownItAttrs)
  .use(markdownItSup);

// toc.njk's display order, which is also the order issue 9 was ingested in.
const SECTION_ORDER = ["introduction", "articles", "interactives", "projects", "reviews"];

// The document types configured for this journal on EliScholar. These are
// set per-journal at Yale's end, not by the schema (which types
// <document-type> as a free string), so the import rejects anything else with
// "Invalid document_type". If Yale changes the list, update it here.
const VALID_DOCUMENT_TYPES = new Set([
  "introduction",
  "article",
  "essay",
  "digital_project",
  "digital_project_review",
  "project_review",
  "retrospective",
]);

// section -> EliScholar document type. Interactives are companion articles in
// every other respect (see CLAUDE.md), so they import as essays. Reviews are
// reviews of digital projects: Digital Commons support (Benjamin Gaunt,
// Dec 2026) confirmed digital_project and digital_project_review for these two
// sections.
const DOCUMENT_TYPE = {
  introduction: "introduction",
  articles: "essay",
  interactives: "essay",
  projects: "digital_project",
  reviews: "digital_project_review",
};

// Fail before writing anything if the mapping ever drifts from the list.
for (const [section, type] of Object.entries(DOCUMENT_TYPE)) {
  if (!VALID_DOCUMENT_TYPES.has(type)) {
    throw new Error(
      `DOCUMENT_TYPE maps section "${section}" to "${type}", which EliScholar does not accept. ` +
        `Valid values: ${[...VALID_DOCUMENT_TYPES].join(", ")}`
    );
  }
}

const MONTHS = {
  january: "01", february: "02", march: "03", april: "04", may: "05", june: "06",
  july: "07", august: "08", september: "09", october: "10", november: "11", december: "12",
};

const ABSTRACT_LABELS = { en: "Abstract", es: "Resumen", fr: "Résumé" };

// Tags HtmlMarkupType permits inside <abstract>.
const ALLOWED_TAGS = new Set(["a", "img", "p", "br", "b", "i", "sub", "sup", "u", "em", "strong"]);

const warnings = [];
const noDoi = [];

// --- helpers -------------------------------------------------------------

const xmlEscape = (s) =>
  String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

const attrEscape = (s) => xmlEscape(s).replace(/"/g, "&quot;");

// Decode the handful of named entities markdown-it can emit into real
// characters. XML only predefines five, so anything else would be an
// undeclared-entity parse error.
function decodeEntities(s) {
  return String(s)
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&nbsp;/g, " ")
    .replace(/&hellip;/g, "…")
    .replace(/&mdash;/g, "—")
    .replace(/&ndash;/g, "–")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&");
}

// A plain-text string: render the markdown, drop the tags, unescape, re-escape
// for XML. Used for <title>, which the schema types as a plain xsd:string.
function plainText(value) {
  if (value === undefined || value === null) return "";
  const rendered = md.renderInline(String(value).trim());
  return xmlEscape(decodeEntities(rendered.replace(/<[^>]+>/g, "")).replace(/\s+/g, " ").trim());
}

// An HTML fragment restricted to HtmlMarkupType's tag list. Anything outside
// the list is unwrapped rather than dropped, so no wording is ever lost.
function sanitizeMarkup(html) {
  return String(html).replace(/<\/?([a-zA-Z][a-zA-Z0-9]*)\b([^>]*)>/g, (tag, name, attrs) => {
    const lower = name.toLowerCase();
    if (!ALLOWED_TAGS.has(lower)) return "";
    if (tag.startsWith("</")) return `</${lower}>`;
    const keep = [];
    if (lower === "a") {
      const href = /\bhref\s*=\s*["']([^"']*)["']/i.exec(attrs);
      // href is use="required" on <a>; an anchor without one cannot validate,
      // so unwrap it rather than emit something the schema rejects.
      if (!href) return "";
      keep.push(`href="${attrEscape(decodeEntities(href[1]))}"`);
    }
    if (lower === "img") {
      const src = /\bsrc\s*=\s*["']([^"']*)["']/i.exec(attrs);
      const alt = /\balt\s*=\s*["']([^"']*)["']/i.exec(attrs);
      if (!src) return "";
      keep.push(`src="${attrEscape(decodeEntities(src[1]))}"`);
      if (alt) keep.push(`alt="${attrEscape(decodeEntities(alt[1]))}"`);
    }
    const selfClose = lower === "br" || lower === "img" ? " /" : "";
    return `<${lower}${keep.length ? " " + keep.join(" ") : ""}${selfClose}>`;
  });
}

// Render one abstract into <p>-wrapped, schema-legal markup.
function abstractParagraphs(value) {
  const text = String(value).replace(/\r/g, "").trim();
  if (!text) return [];
  return text
    .split(/\n[ \t]*\n/)
    .map((para) => para.trim())
    .filter(Boolean)
    .map((para) => sanitizeMarkup(md.renderInline(para.replace(/\s*\n\s*/g, " "))).trim())
    .filter(Boolean);
}

// `shortname` in this repo's front matter is the author's surname, and it is
// the only reliable way to tell "van Galen" or "Pérez Martínez" from a middle
// name. Locate it in the name token-by-token and accent-insensitively (issue03
// has "Linda M. Rodriguez" with shortname "Rodríguez"), then treat everything
// from there to the end of the name as the surname.
//
// Running to the end matters for compound Spanish surnames, where the
// shortname abbreviates only the first element: "Luis Rivera Jiménez" with
// shortname "Rivera" is Rivera Jiménez, not Jiménez, which is how EliScholar
// itself records him. Taking the shortname alone, or falling back to the last
// token, would both get that wrong.
//
// Where the shortname is missing, or does not appear in the name at all, fall
// back to last-token-is-surname and say so -- that combination means the front
// matter is wrong, not merely unusual.
function splitName(author, where) {
  const name = String(author.name || "").trim().replace(/\s+/g, " ");
  const short = author.shortname ? String(author.shortname).trim().replace(/\s+/g, " ") : "";
  const fold = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const tokens = name.split(" ");
  const shortTokens = short ? short.split(" ") : [];

  let at = -1;
  for (let i = 0; shortTokens.length && i + shortTokens.length <= tokens.length; i++) {
    if (
      tokens.slice(i, i + shortTokens.length).map(fold).join(" ") ===
      shortTokens.map(fold).join(" ")
    ) {
      at = i;
      break;
    }
  }

  let lname, rest;
  if (at >= 1) {
    lname = tokens.slice(at).join(" ");
    rest = tokens.slice(0, at);
  } else if (at === 0 && shortTokens.length === tokens.length) {
    lname = name; // the whole name is the surname
    rest = [];
  } else {
    if (short) {
      warnings.push(
        `${where}: shortname "${short}" does not appear in name "${name}" -- ` +
          `fell back to last token as surname. Looks like a copy-paste in the front matter.`
      );
    }
    lname = tokens[tokens.length - 1];
    rest = tokens.slice(0, -1);
  }

  return { lname, fname: rest[0] || "", mname: rest.slice(1).join(" ") };
}

function issueDateToIso(dateStr, issueKey) {
  const m = /^([A-Za-z]+)\s+(\d{4})$/.exec(String(dateStr).trim());
  if (!m || !MONTHS[m[1].toLowerCase()]) {
    throw new Error(`${issueKey}: cannot parse issue date "${dateStr}"`);
  }
  return `${m[2]}-${MONTHS[m[1].toLowerCase()]}-01`;
}

// --- build ---------------------------------------------------------------

function collectIssue(issueKey) {
  const dir = path.join(REPO, "src", issueKey);
  const docs = fs
    .readdirSync(dir)
    .filter((f) => f.endsWith(".md"))
    .map((file) => {
      const slug = file.replace(/\.md$/, "");
      const data = matter(fs.readFileSync(path.join(dir, file), "utf8")).data;
      return { slug, file, data };
    });

  for (const d of docs) {
    if (!SECTION_ORDER.includes(d.data.section)) {
      throw new Error(`${issueKey}/${d.file}: unknown section "${d.data.section}"`);
    }
    if (!DOCUMENT_TYPE[d.data.section]) {
      throw new Error(`${issueKey}/${d.file}: section "${d.data.section}" has no EliScholar document type`);
    }
  }

  docs.sort((a, b) => {
    const s = SECTION_ORDER.indexOf(a.data.section) - SECTION_ORDER.indexOf(b.data.section);
    if (s !== 0) return s;
    const ao = Number(a.data.order);
    const bo = Number(b.data.order);
    if (ao !== bo) return ao - bo;
    return a.slug.localeCompare(b.slug);
  });

  return docs;
}

function documentXml(doc, issueKey, issueMeta, position) {
  const d = doc.data;
  const where = `${issueKey}/${doc.file}`;
  const L = [];
  const title = (d.title && d.title.long) || d.title;

  L.push("  <document>");
  L.push(`    <title>${plainText(title)}</title>`);
  L.push(`    <publication-date>${issueDateToIso(issueMeta.date, issueKey)}</publication-date>`);

  // authors
  const authors = Array.isArray(d.author) ? d.author : d.author ? [d.author] : [];
  if (!authors.length) warnings.push(`${where}: no author in front matter.`);
  L.push("    <authors>");
  authors.forEach((a) => {
    const { lname, fname, mname } = splitName(a, where);
    const t = AUTHOR_XSI_TYPE ? ' xsi:type="individual"' : "";
    L.push(`      <author${t}>`);
    L.push(`        <lname>${xmlEscape(lname)}</lname>`);
    if (fname) L.push(`        <fname>${xmlEscape(fname)}</fname>`);
    if (mname) L.push(`        <mname>${xmlEscape(mname)}</mname>`);
    L.push("      </author>");
  });
  L.push("    </authors>");

  // abstract, primary language first, then any translations
  const primaryLang = d.language || "en";
  const blocks = [];
  if (d.abstract) blocks.push(...abstractParagraphs(d.abstract));
  if (INCLUDE_TRANSLATED_ABSTRACTS) {
    for (const lang of ["en", "es", "fr"]) {
      if (lang === primaryLang) continue;
      const t = d[`abstract_${lang}`];
      if (!t) continue;
      const paras = abstractParagraphs(t);
      if (!paras.length) continue;
      paras[0] = `<strong>${xmlEscape(ABSTRACT_LABELS[lang])}:</strong> ${paras[0]}`;
      blocks.push(...paras);
    }
  }
  if (blocks.length) {
    L.push("    <abstract>");
    blocks.forEach((p) => L.push(`      <p>${p}</p>`));
    L.push("    </abstract>");
  }

  // Position within the issue -- bepress uses this as citation firstpage and
  // to order the table of contents.
  L.push(`    <fpage>${position}</fpage>`);

  // Full text: EliScholar harvests the PDF from this URL. Items published
  // without a PDF import as metadata-only records, as issue 9's editors'
  // introduction already did.
  if (d.pdf !== false) {
    L.push(`    <fulltext-url>${xmlEscape(`${SITE}/assets/${issueKey}/${doc.slug}.pdf`)}</fulltext-url>`);
    const pdfPath = path.join(REPO, "src", "assets", issueKey, `${doc.slug}.pdf`);
    if (!fs.existsSync(pdfPath)) {
      warnings.push(`${where}: fulltext-url points at ${doc.slug}.pdf, which is not in src/assets/${issueKey}/.`);
    }
  }

  L.push(`    <document-type>${xmlEscape(DOCUMENT_TYPE[d.section])}</document-type>`);

  if (INCLUDE_PROVENANCE) {
    L.push("    <source_type>uri</source_type>");
    L.push(`    <source>${xmlEscape(`${SITE}/${issueKey}/${doc.slug}.html`)}</source>`);
  }

  // The article's existing DOI. EliScholar honours a DOI supplied on import and
  // skips minting a new one, so this is what keeps the published 10.7916/
  // Columbia DOIs authoritative instead of acquiring a second, competing one.
  //
  // DOI is not a standard element in this schema -- in Digital Commons it is a
  // *custom* field, carried through <fields>. DOI_FIELD_NAME must therefore
  // match the field name configured on the journal at Yale's end.
  //
  // Emitted bare (10.7916/xxxx), not as a doi.org URL: that is the form bepress
  // itself stores, per bepress_citation_doi on the issue 9 records.
  const doi = String(d.doi || "").trim().replace(/^https?:\/\/(dx\.)?doi\.org\//, "");
  if (doi) {
    L.push("    <fields>");
    L.push(`      <field name="${attrEscape(DOI_FIELD_NAME)}" type="string">`);
    L.push(`        <value>${xmlEscape(doi)}</value>`);
    L.push("      </field>");
    L.push("    </fields>");
  } else {
    noDoi.push(where);
  }

  L.push("  </document>");
  return L.join("\n");
}

// Stamped into every file's header comment so a stale copy is easy to spot.
const GENERATED_AT = new Date().toISOString().slice(0, 10);

function buildIssue(issueKey) {
  const issueMeta = issues[issueKey];
  if (!issueMeta) throw new Error(`no such issue in src/_data/issues.js: ${issueKey}`);
  const docs = collectIssue(issueKey);

  const xsi = AUTHOR_XSI_TYPE ? ' xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"' : "";
  const out = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    `<documents${xsi} version="1.0">`,
    `  <!-- archipelagos: a journal of Caribbean digital praxis (ISSN 2689-842X)`,
    `       ${issueMeta.title} - ${issueMeta.date} - publisher at time of publication: ${issueMeta.publisher}`,
    `       ${docs.length} documents, generated ${GENERATED_AT} from src/${issueKey}/ by utility/elischolar/generate-import-xml.js`,
    `       document types: ${Object.entries(DOCUMENT_TYPE).map(([k, v]) => `${k}=${v}`).join(", ")}`,
    `       Files generated before 2026-12-07 carry an outdated type mapping: regenerate rather than reuse them. -->`,
  ];
  docs.forEach((doc, i) => out.push(documentXml(doc, issueKey, issueMeta, i + 1)));
  out.push("</documents>", "");
  return { xml: out.join("\n"), count: docs.length };
}

// --- main ----------------------------------------------------------------

const args = process.argv.slice(2);
const named = args.filter((a) => !a.startsWith("--"));
const allKeys = Object.keys(issues);

// No argument means the current issue -- the last key in issues.js, the same
// rule src/_data/site.js uses -- so cutting a new issue needs no edit here.
// `--all` regenerates every issue, which is how the 1-8 back-issue batch was
// produced.
const keys = args.includes("--all") ? allKeys : named.length ? named : [allKeys[allKeys.length - 1]];

for (const key of keys) {
  if (!issues[key]) {
    console.error(`no such issue in src/_data/issues.js: ${key}`);
    console.error(`known issues: ${allKeys.join(", ")}`);
    process.exit(1);
  }
}

fs.mkdirSync(OUT_DIR, { recursive: true });
let total = 0;
for (const key of keys) {
  const { xml, count } = buildIssue(key);
  const file = path.join(OUT_DIR, `${key}.xml`);
  fs.writeFileSync(file, xml, "utf8");
  total += count;
  console.log(`${path.relative(REPO, file)}  --  ${count} documents`);
}
console.log(`\n${total} documents across ${keys.length} issues.`);

if (noDoi.length) {
  console.log(
    `\n${noDoi.length} document(s) carry no DOI in front matter, so EliScholar will mint one for each:`
  );
  noDoi.forEach((w) => console.log(`  - ${w}`));
}

if (warnings.length) {
  console.log(`\n${warnings.length} warning(s):`);
  warnings.forEach((w) => console.log(`  - ${w}`));
}
