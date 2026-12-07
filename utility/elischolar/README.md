# EliScholar batch import — issues 1–8

Generates bepress / Digital Commons batch-upload XML, one file per issue, from
this repo's own article front matter.

```bash
npm run elischolar                 # the current issue (last key in issues.js)
npm run elischolar -- issue03      # a named issue, or several
npm run elischolar -- --all        # every issue
npm run elischolar:validate        # check the output against the schema
```

Output lands in `utility/elischolar/out/issueNN.xml`, which is gitignored — the
XML is fully reproducible from `src/`, so it is regenerated rather than
committed, the same way `log.md` is. `schema/` *is* tracked, since validation
should work for anyone who clones.

Issue 9 was ingested by hand before this existed and is already live at
`elischolar.library.yale.edu/archipelagosjournal/vol9/iss1/`. It is still
generated (it is the current issue, so it is what you get with no argument) and
is useful as a check: what the generator produces for issue 9 should match what
is already up there.

**For each new issue,** run `npm run elischolar` after the issue is complete and
`npm run check-issue` passes. Nothing here needs editing when an issue is added
— the issue list, the current issue, and the section ordering all come from
`src/_data/issues.js` and the articles' own front matter.

## Validating

`schema/` holds a local copy of the schema Yale supplied plus bepress's
`disciplines.xsd`, which the schema includes by URL. Two edits were needed to
make the pair usable offline, both to bepress's files rather than ours:

- the `xsd:include` is repointed at the local `disciplines.xsd`;
- `disciplines.xsd` as published declares the XSD namespace as
  `https://www.w3.org/2001/XMLSchema`, which is not the XML Schema namespace
  (it must be `http://`). Left as-is, no validator can load it.

```bash
xmllint --noout --schema utility/elischolar/schema/document-import.xsd utility/elischolar/out/*.xml
```

All eight files validate.

## What each field is drawn from, and why

Everything below was checked against the issue 9 records Yale already created,
so the back issues import consistently with the issue that is already up.

| XML | Source | Notes |
|---|---|---|
| `title` | `title.long` | Rendered with the site's own markdown-it instance, then flattened — the schema types this as a plain string, so no markup survives. |
| `publication-date` | issue `date` in `src/_data/issues.js` | **Not** each article's `pubDate`. See below. |
| `authors` | `author[].name` + `shortname` | `shortname` is the surname — see "Author names" below. |
| `abstract` | `abstract` (+ translations) | Same renderer as the published page, restricted to the tags `HtmlMarkupType` allows. |
| `fpage` | position within the issue | bepress uses this as citation first page and to order the TOC. |
| `fulltext-url` | `/assets/issueNN/slug.pdf` | Omitted where `pdf: false`. |
| `document-type` | `section` | introduction → `introduction`; articles and interactives → `essay`; projects → `digital_project`; reviews → `digital_project_review` (confirmed with Digital Commons support, Dec 2026). Must be one of the types configured for the journal on EliScholar (`introduction`, `article`, `essay`, `digital_project`, `digital_project_review`, `project_review`, `retrospective`); the script refuses to run otherwise. Every file's header comment records the date it was generated and the mapping used — a file without that line predates the fix and must be regenerated, not uploaded. |
| `fields` → `doi` | `doi` | The original Columbia DOI — see "DOIs" below. |
| `source` | canonical article URL | The published page of record. |

### DOIs

EliScholar honours a DOI supplied on import and does **not** mint a competing
one, so the 66 pieces that already carry a Columbia DOI (`10.7916/…`) keep it,
and the DOI printed in the published version stays the authoritative one.

DOI is not a standard element in this schema — bepress treats it as a *custom*
field, which travels in `<fields>`:

```xml
<fields>
  <field name="doi" type="string">
    <value>10.7916/D85B02J1</value>
  </field>
</fields>
```

Two things follow from that:

- **`name="doi"` must match the field name configured on the journal at Yale's
  end.** `doi` is the conventional name and Elsevier's own documentation uses it
  as the example custom field, but it is configurable. If the import rejects it,
  change `DOI_FIELD_NAME` at the top of the generator — it is the only place the
  name appears.
- The value is emitted bare (`10.7916/D85B02J1`), not as a `doi.org` URL. That
  is the form bepress itself stores, per `bepress_citation_doi` on the issue 9
  records.

14 documents have no DOI in front matter and will be minted one by EliScholar —
editors' introductions, five issue 6 reviews, and four project exchanges. The
generator lists them by name on every run. That is a gain rather than a loss,
but it does mean those fourteen become citable at a Yale DOI rather than an
archipelagos one.

### Author names

`shortname` is located inside `name` token-by-token and accent-insensitively,
and everything from there to the end of the name becomes the surname.

Running to the *end* is what makes compound Spanish surnames come out right.
`Luis Rivera Jiménez` has `shortname: Rivera`, but his surname is Rivera
Jiménez — which is how EliScholar itself records him
(`bepress_citation_author` on vol9/iss1/2). Taking the shortname alone, or
falling back to the last token, both produce "Jiménez" instead. Same for
`Tess Kulstad González` and `Pauline Kulstad González`.

If the shortname cannot be found in the name at all, the generator falls back
to last-token-is-surname **and warns**, because that combination means the
front matter is wrong rather than merely unusual. That is how
`shortname: Desir` on Grant Glass was caught.

`institution` and `email` are not emitted — see "Deliberately left out".

### Publication dates

`publication-date` comes from the issue, not the article. Per-article `pubDate`
is not trustworthy: `issue04` contains a `May 2016`, `issue06` a `March 2020`,
and `issue01` a `July 2017` — stale values copy-pasted between issues. The
issue-level date is the one that is true of every item in the issue. Dates are
emitted as the first of the month, since `xsd:date` needs a full date and the
journal only ever published a month.

### Ordering

Documents follow `src/_includes/toc.njk`: introduction, articles, interactives,
projects, reviews — then `order` ascending within each section. This is the
order issue 9 was ingested in, and the order the site itself presents.

Interactives import as `article`. Their companion page is an ordinary article in
every other respect and is the citable object carrying the DOI; the JS
experience itself is not something bepress can hold.

### Items without a PDF

12 of the 80 have `pdf: false` — editors' introductions, the two Parham
interactives, and a few project exchanges. These import as metadata-only
records with no `fulltext-url`, which is what issue 9's editors' introduction
already does on EliScholar ("currently not available here").

### `xsi:type` on authors

The schema declares `<author>` as `AuthorName`, which holds only `email` and
`institution` — it cannot carry a name. Names live on the derived `individual`
type, reached through `xsi:type`. Without the attribute the files do not
validate:

```
Element 'lname': This element is not expected. Expected is one of ( email, institution ).
```

If EliScholar's importer would rather not see it, set `AUTHOR_XSI_TYPE = false`
at the top of the generator and regenerate.

## Deliberately left out

- **`institution`** — author affiliations exist only as prose inside `bio`, and
  pulling a reliable institution out of 130 bios of the form "X is Associate
  Professor of … at Y" is guesswork. Issue 9's records do carry affiliations, so
  if Yale wants them for the back issues they need to be entered.
- **`email`** — not held in front matter. The schema notes email is mandatory
  for *some* publications; issue 9 imported without visible addresses, so this
  is presumably fine, but it is the field most likely to stop an import.
- **`disciplines`** — a bepress controlled vocabulary. Assigning them is an
  editorial call, not a mechanical one.
- **`keywords`** — the journal has never collected them.
- **`label`** — EliScholar assigns its own article numbers (issue 9 got
  1000–1011).

## Toggles

At the top of the generator:

- `AUTHOR_XSI_TYPE` — see above.
- `INCLUDE_TRANSLATED_ABSTRACTS` — appends Spanish/French/English abstract
  translations to the abstract as labelled paragraphs (`**Resumen:** …`). The
  schema allows only one abstract, and custom fields would need configuring on
  Yale's side first, so this keeps the translations without needing anything
  set up. 25 Spanish and 27 French abstracts are affected.
- `INCLUDE_PROVENANCE` — records each article's canonical published URL in
  `source_type`/`source`. Drop it if the record page reads better without it;
  the DOI already resolves to the same page.
- `DOI_FIELD_NAME` — see "DOIs" above.
