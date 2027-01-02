# The JavaScript libraries of the GUIs

This page says which third-party libraries the GUIs of Yuneta use, what each one costs to a browser, and what is decided about
them. Read it before you add a library, or change one for another.

Measured on 2027-01-02, with `gui_agent` 1.9.7, `gui_treedb` 1.7.1, `gui_doccenter` 1.0.2 and gobj-ui 7.48.0. The first version of this page
(July 2026) had estimated sizes, and some of them were wrong by a factor of two. Its text is in the history of git.

## The libraries in use

The size is the one of the library alone, minified and compressed with `gzip -9`. All of them are in their last version.

| Library | Version | Size | What it does | Who uses it |
|---|---|---|---|---|
| `@antv/g6` | 5.1.1 | 387 KB | Graphs: the nodes of a treedb, a schema, a json, a machine of states | gobj-ui, `gui_agent`, `gui_treedb` |
| `vanilla-jsoneditor` | 3.13.1 | 295 KB | Edits and shows a json | The forms of gobj-ui |
| `maplibre-gl` | 6.23.1 | 264 KB, and 141 KB of its worker | Maps | `C_YUI_MAP` of gobj-ui. No GUI of this repository has a map |
| `tabulator-tables` | 6.7.1 | 101 KB | Tables | gobj-ui, `gui_agent`, `gui_treedb` |
| `bulma` | 1.0.4 | 63 KB of CSS | The look of every GUI | All |
| `uplot` | 1.6.32 | 21 KB | Charts of time | `C_YUI_UPLOT` of gobj-ui. No GUI of this repository has a chart |
| `luxon` | 3.7.2 | 21 KB | Dates with time zones | Some applications. See [what is left to remove](#what-is-left-to-remove) |
| `tom-select` | 2.7.0 | 18 KB | A select with a search | The forms of gobj-ui |
| `i18next` | 27.2.17 | 16 KB | The languages | All |

`gui_agent` has also `@xterm/xterm`, for its consoles, and `gui_doccenter` has `markdown-it`, which reads the documents.

## What a browser downloads

The first visit to each page, with all its JavaScript and its CSS:

| Page | With `gzip -9` | What the server sends |
|---|---|---|
| `gui_agent` | 1374 KB | 1658 KB |
| `gui_treedb` | 1267 KB | 1527 KB |
| `gui_doccenter` | 258 KB | Not measured |

The server sends more because it compresses each answer at that moment, with the fastest level. A second visit downloads nothing: the
name of each file has the hash of its content, and the browser keeps it for one year. After a new version of a page, the browser
downloads only the files that changed. The libraries are in a file of their own (`vendor-*.js`), so a change in the page does not
touch them.

## What is decided

- **Everything loads at the start.** To load the graphs and the json editor only when a view needs them was studied and declined. It
  needs an asynchronous registry of the GClasses of each route. See *Performance: studied, and left as it is* in
  [`DECISIONS.md`](https://github.com/artgins/yunetas/blob/main/DECISIONS.md) of yunetas.
- **A GUI does not pay for what it does not import.** Import each view of gobj-ui by its file, and never by the index of the package. The
  index brings all of them, with the map and the charts:

  ```js
  import {register_c_yui_form} from "@yuneta/gobj-ui/src/c_yui_form.js";   // only the form
  ```

  `gui_doccenter` does it. Its page has no graph, no table and no json editor, and it is five times smaller.
- **The graphs stay in G6.** The first version of this page recommended Cytoscape.js for a phone. It is smaller (134 KB, version
  3.35.1), and its documentation says that it works with a finger. But gobj-ui is now built on G6: `C_G6_NODES_TREE` alone has 13,500 lines. The touch that G6
  did not have is written, in `g6_touch_gestures.js` and `g6_drag_canvas_touch.js`. A change saves 250 KB in the first visit, and
  costs to write five views again.
- **The charts stay in uPlot.** What it did not have is in gobj-ui: the zoom with the fingers (`yui_uplot_zoom.js`), the box with the values
  (`yui_uplot_tooltip.js`) and the legend (`yui_uplot_frame.js`).
- **The tables stay in Tabulator.** It draws only the rows of the page, or the ones on the screen. For a topic with many records, the backend gives each page, so the
  table never has all of them.

Three libraries of the first version are not here any more: `bootstrap-table` and `jquery`, which Tabulator replaces, and `@antv/s2`, which
the first version rejected because it does not work well on a phone. No GUI uses them. Do not bring them back.

## What is left to remove

None of these is a fault. They are bytes that nobody uses.

- **`luxon` in `gui_treedb`** (21 KB). `src/locales/locales.js` gives it the language, and no other code of the page reads it. gobj-ui does
  not need it: its editor of dates is its own since 7.26.47.
- **The CSS of the map and of the charts in `gui_treedb`** (`src/main.js`, 11 KB). The page has neither.
- **`html2canvas`** (44 KB), in every page with a graph. `@antv/g`, the drawing part of G6, brings it to save a graph as an image, and no code of
  ours asks for that. To remove it, `vite.config.js` must give an empty module in its place. Test each graph after that.

## Before you add a library

1. Look in gobj-ui first. It has the forms, tables, charts, maps, graphs and dialogs, with the languages and the keyboard done.
2. Measure it alone, and then in the page (below). A library of less than 20 KB is small here. One of more than 100 KB needs a reason.
3. Make sure that it works with a finger, in a light and a dark theme, and that it has a license that is compatible with MIT.
4. If gobj-ui uses it too, add it to `resolve.dedupe` of `vite.config.js`. Two copies of one library have two states, and a view
   can then be blank.

## How to measure

Build the page, and compress each file:

```bash
cd /yuneta/development/yunetas/yunos/js/gui_treedb
npm run build
for f in dist/assets/*.js dist/assets/*.css; do
    echo "$(gzip -9c "$f" | wc -c) $f"
done
```

To see what the server sends, ask it as a browser does. Put the address of your page and the name of one of its files:

```bash
curl -s -H 'Accept-Encoding: gzip' -o /dev/null -w '%{size_download}\n' https://gui.example.com/assets/vendor-CdpI0vg9.js
```
