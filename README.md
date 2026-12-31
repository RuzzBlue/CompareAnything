# Compara

**Compare with clarity.** A calm, beautiful workspace for putting products and services side by side — and exporting a polished PDF comparison table that is ready to share.

Everything runs in the browser. There is no backend, no account and no upload: your board and photos stay on your device.

---

## Quick start

```bash
npm install
npm run dev        # http://localhost:5173
```

Other scripts:

| Script              | What it does                                        |
| ------------------- | --------------------------------------------------- |
| `npm run build`     | Type-checks and builds the production bundle to `dist/` |
| `npm run preview`   | Serves the production build locally                 |
| `npm run typecheck` | Runs the TypeScript compiler without emitting       |

Requires Node 20+ (developed on Node 24).

---

## What you can do

### Build the comparison board
- **Edit anything inline.** Title, subtitle, company, option names, taglines, prices, billing periods, links, descriptions, characteristics and values are all plain fields — click and type.
- **Add options** with the *Add option* button. Each gets a photo (click to upload or drop an image onto the card), a name, a tagline, a price with currency and billing label, a website link and a description.
- **Add any characteristic** from the bar under the table, choosing one of four types:
  - **Text** — free-form notes per option
  - **Number** — with an optional unit and a *higher is better* / *lower is better* direction
  - **Rating** — 1 to 5 stars
  - **Yes / No** — a segmented toggle
- **“Best” badges** are calculated automatically for numeric and rating rows. They only appear when at least two values are filled in and they are not all equal, so the highlights stay honest.
- **Reorder or remove** options and characteristics from their `…` menus. Removing asks for confirmation first.
- **Decision notes** at the bottom capture the context a table cannot hold. They are included at the end of the PDF.

### Export a designed PDF
Click **Export PDF** to open the export dialog:

- **Page size:** A4, A3 or Letter, all landscape. The default is A3 for boards with more than four options, Letter for `en-US` browsers, A4 otherwise.
- **Include:** toggle photos, descriptions and decision notes on or off.
- The PDF is generated entirely in the browser with `jsPDF` + `jspdf-autotable`. It includes a report cover with your company and date, photo option headers, the full comparison table, clickable website links, vector stars, Yes/No pills, BEST badges, a decision notes card and page footers. Long boards and long notes paginate automatically.
- Fonts (Fraunces + DM Sans) are embedded in the PDF so it looks the same everywhere.

### Saved comparisons library
- **Every comparison is saved automatically** as you type — there is no Save button. Each board lands in a private library stored in your own browser.
- Open the library from the **Library** button in the top bar (the badge shows how many comparisons you have saved). The panel slides in from the right; press `Esc`, click the backdrop or use the close button to dismiss it.
- **Each card** shows a cover photo (the first uploaded option picture, or a small monogram tile built from the option names), the title, company, number of options and characteristics, when it was last edited, and a *Notes* tag when decision notes are present. The board you are editing right now is marked **Open now** and sorted to the top.
- **Continue editing:** click any card to open it on the board, with everything intact — photos, values, characteristics and notes. Your previous board is saved first, so nothing is lost when switching.
- **Search** appears once you have more than two saved comparisons and filters by title or company.
- **New** (in the top bar or inside the library) starts a fresh blank board straight away — no confirmation dialog — while the board you were on stays safely in the library, even if it has no title yet.
- **Delete** with the trash icon on a card. A confirmation dialog names the comparison and reminds you if it is the one you are editing. Deleting the open board moves you to the most recent remaining comparison, or to a fresh board if the library is now empty. Deleting removes the comparison and its photos from this browser for good; exported PDFs are not affected.
- From an empty board you can also load the sample board again — a fictional *CRM Platform Shortlist* prepared for *Aster & Co.* — to see how a finished comparison looks.

### How your data is stored
- Everything lives in **IndexedDB** in this browser: database `compara-workspace`, object store `comparisons`.
  - `library:index` holds the library list (active board id plus a lightweight summary of each comparison, no photos).
  - `library:doc:<id>` holds each full comparison, including uploaded photos.
- If IndexedDB is blocked (for example in some private-browsing modes), the same library is kept in **localStorage** under `compara.library.v1`.
- Boards saved by earlier single-board versions (`current-comparison` in IndexedDB, or `compara.current-comparison.v1` in localStorage) are migrated into the library automatically the first time you open the app.
- Reloading the page restores the exact board you were on (even a blank one), its photos, characteristics and notes — along with the rest of your library. Nothing is ever uploaded.

---

## Design notes

- **Brand:** Compara — warm editorial. Cream paper background, ink text and a burnt-orange accent (`#C9532F`).
- **Type:** [Fraunces](https://fonts.google.com/specimen/Fraunces) for display headings and [DM Sans](https://fonts.google.com/specimen/DM+Sans) for UI text, both bundled locally through `@fontsource-variable` packages (no external font requests).
- **Icons:** `lucide-react`.
- **Responsive:** on narrow screens the board scrolls horizontally with the label column pinned, so you can swipe between options while keeping the characteristic names in view.

---

## Project structure

```
src/
  App.tsx                  Application state, persistence, dialogs, export flow
  main.tsx                 Font imports and app mount
  styles.css               Design tokens and all component styles
  constants.ts             Accent palette and option limits
  types.ts                 Comparison model types
  components/
    TopBar.tsx             Brand, save state, Library, New, Export PDF
    LibraryDrawer.tsx      Saved comparisons panel: list, search, open, delete, new
    Intro.tsx              Hero: title, subtitle, company, date, at-a-glance stats
    CompareBoard.tsx       The comparison table grid
    OptionHeader.tsx       Option card: photo, name, tagline, price, link, menu
    CriteriaRow.tsx        Characteristic label and typed value cells
    AddCriterionBar.tsx    Add-characteristic form
    ExportDialog.tsx       Export options modal
    ConfirmDialog.tsx      Confirmation modal for destructive actions
    EmptyState.tsx         Blank board state (add first option, load sample, open library)
    FloatingMenu.tsx       Popover menu used by option/criterion actions
    AutoTextarea.tsx       Auto-growing textarea that re-measures on resize
    StarRating.tsx         Star picker / readout
    Toast.tsx              Transient notifications
    BrandMark.tsx          Logo mark
  data/demo.ts             Sample "CRM Platform Shortlist" board and SVG covers
  lib/
    exportPdf.ts           PDF report generator (fonts, layout, pages)
    format.ts              Value parsing, formatting, best-value logic, pricing summary
    images.ts              Image cover-crop, compression and JPEG rasterization
    storage.ts             Local comparison library (IndexedDB + localStorage fallback, legacy migration)
    doc.ts                 Blank-board detection and display-title helpers
    id.ts                  ID helper
  assets/fonts/            Static TTFs embedded in PDFs (+ OFL licences)
public/
  favicon.svg              App icon
```

---

## Tech stack

React 19 · TypeScript · Vite 8 · custom CSS · `lucide-react` · `idb-keyval` · `jsPDF` + `jspdf-autotable` · `@fontsource-variable/fraunces` + `@fontsource-variable/dm-sans`.

## Licences

Fraunces and DM Sans are licensed under the SIL Open Font License; the licence texts are included in `src/assets/fonts/`.
