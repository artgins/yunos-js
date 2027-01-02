# Changelog

`yunos-js` — Yuneta's JavaScript **yunos** (browser SPAs) built on the
GObject-JS runtime (`@yuneta/gobj-js`) and the UI library (`@yuneta/gobj-ui`).
Extracted from `yunetas/yunos/js` into its own repository and consumed back as a
git **submodule** at `yunos/js` (the same model as `gobj-js` and `gobj-ui`), so
the JS yunos — the most active-changing layer — evolve on their own line.

## Unreleased

- **gui_treedb: the first visit downloads 31 KB less.** The page had the library `luxon`, and the CSS of the map and of the charts of
  gobj-ui, and used none of them. Nothing changes on the screen.
- `FUTURE-JS.md` is now [`THIRD-PARTY-LIBRARIES.md`](THIRD-PARTY-LIBRARIES.md). It says what each library costs, measured, and what is
  decided about it.

## gui_doccenter 1.0.2 + gobj-ui ^7.48.0: "About", and the developer tools as a preference (2027-01-02)

- **The developer window is off, and the reader turns it on.** The Preferences page has the box
  "Developer tools". It adds the entry "Developer" to the account menu. When the reader clears the
  box, the window closes, its traces stop and its log is cleared. A browser that had a trace on with
  1.0.1 has it off now.
- **"About" says more.** It has the version, the server, the user, the versions of gobj-js and gobj-ui,
  and links to the documentation, the source code, the licenses of the libraries and the
  MIT License. The link to the documentation answered 404.

## gui_doccenter 1.0.1: a larger text (2027-01-02)

- **The text is larger on every page.** A document has 18 pixels (16 before), and the list, its index and
  the cards of the home page grow with it. The longest line has the same number of words.
- A date in a table stays in one line.

## gui_doccenter 1.0.0: a new application (2027-01-02)

- **`gui_doccenter`, the page to read private documents.** It is the SPA of the yuno
  [`doccenter`](https://doc.yuneta.io/doccenter) (SDK 7.48.0). It has a home with the last
  documents of each section, the tree of a source with a filter, and the document
  with its index. Each user sees only the sources that their role names. A document that changes
  in its repository changes on the screen, in the place where it was read.
- It works on a phone, in the two themes, in English and in Spanish.
- No document and no title stays in the browser after the logout, in any of its tabs, and no token
  goes through JavaScript. The developer window forgets what its traces kept
  (`clear_developer_log()` of gobj-ui 7.45.3). See [The page for the browser](https://doc.yuneta.io/doccenter#doccenter-page).

## gui_agent 1.9.7, gui_treedb 1.7.1: gobj-ui ^7.45.1 (2026-12-31)

- **A logout with a window open leaves no error in the log.** The shell stops the
  view and everything that the view left open before it destroys them. No change of
  code in the two apps.

## gui_agent 1.9.6, gui_treedb 1.7.0: gobj-ui ^7.45.0, gobj-js ^7.45.0 (2026-12-31)

- **The new version of the libraries.** The schema editor of gui_agent writes the
  mark of a history (`history: true`), the topic whose old files `keep_periods` can
  delete. Escape closes every window that is on top. The title of a dialog is whole
  on a phone. A table keeps the focus of the keyboard when it gets new data. The
  developer window has the traces of the app.
- **gui_agent: `exit` in a Terminal tab closes the tab with no error.** The view
  of the tab was destroyed inside its own action, and gobj-js said so with an
  ERROR in the log. Now the service of the configuration takes the node out of
  the workspace, with the event `EV_REMOVE_SELECTED_NODE`, and the view is not
  running when it goes. Test: `c_agent_tty.close_tab.wiring.test.js`.
- **gui_treedb: nothing arrives at a Connections page that is gone.** If you left
  the page while Chrome asked for the permission of the clipboard, or while a
  file was read, the answer was sent to the view that was destroyed. And the
  three dialogs of the page (connect several, remove several, paste) stayed open
  after the page. Now they close with it. Test:
  `c_treedb_connections.wiring.test.js`.
- **The answer of the browser to a view that is gone is dropped, in every view.**
  The clipboard, a confirmation dialog and a table that draws its rows answer
  later. If you left the page before that, the answer marked a button or started
  a timer of a view that was destroyed, with an ERROR in the log. The Nodes,
  Statistics, Users, Console and Terminal views of gui_agent, and the picker and
  the timeranger2 view of gui_treedb, look at it first now.
- **The texts that no code uses are out of the locales**: 47 keys of gui_agent
  and 32 of gui_treedb, in the two languages. Each one was searched in the app,
  in gobj-ui, in gobj-js and in the C sources. Nothing changes on the screen.
- **`validate-locales` sees every text of the two apps.** Before, 69 keys of
  gui_agent and 35 of gui_treedb went to the screen through a function of the app,
  and nobody saw a deleted one. Now each `package.json` names these functions
  (`key_functions`), and the modules publish the other keys. The list `UNSEEN`
  of `i18n_keys_seen.test.js` holds only names that data brings (13 and 10), and
  the list of `i18n_key_reads.test.js` is empty.

## gui_agent 1.9.5, gui_treedb 1.6.9: gobj-ui ^7.44.0 (2026-12-29)

No change of code in the apps. On a phone, the title of a window is whole: the
name takes as many lines as it needs, and the kind of the window goes below it.

## gui_agent 1.9.4: the console shows files and configurations (2026-12-29)

The console stayed on "running…" after nine commands of the agent. Each of them
answers with an event of its own (`EV_VIEW_CONFIG`, `EV_READ_FILE`...), and the
link of the app did not take these events. Now the console shows the content
that the command asks for, only to read:

```text
view-config id=logcenter.artgins
view-yuno-config id=2
read-json filename=/yuneta/agent/yuneta_agent.json
read-file filename=/yuneta/agent/service/yuneta_agent
running-keys id=2
running-bin id=2
```

- A json is a tree, as in any other answer, and the display mode `raw` gives its
  text. `read-binary-file` gives the base64 of the file.
- `edit-config` and `edit-yuno-config` show the configuration. A line says that
  you edit it with `ycommand`.
- An empty file is said. A text is shown as it came. Before, the console removed
  the spaces at its start and at its end.
- `view-yuno-config` and `edit-yuno-config` need an agent newer than 7.44.3. An
  older one always answers *"Yuno without configuration"*.

## gui_agent 1.9.3: the console shows the answer of `stats-yuno` (2026-12-29)

The console stayed on "running…" after `stats-yuno`, also through the shortkey
`s`. The agent answers that command with an event of its own
(`EV_MT_STATS_ANSWER`), and the console did not listen to it. Now it shows the
statistics of the yuno, and it also shows the error when the command fails:

```text
stats-yuno id=2
stats-yuno id=2 service=__yuno__
```

## gui_agent 1.9.2, gui_treedb 1.6.8: gobj-ui ^7.42.3 (2026-12-27)

No change of code in the apps. When the reader changes view very fast, the table
of a treedb topic that closes before it is drawn does not appear after it.

## gui_agent 1.9.1, gui_treedb 1.6.7: gobj-ui ^7.42.2 (2026-12-27)

No change of code in the apps. In the table of a treedb topic, the name of an
unknown icon ends with an ellipsis when it does not fit in its cell.

## gui_agent 1.9.0, gui_treedb 1.6.6: gobj-ui ^7.42.1 (2026-12-26)

No change of code in the apps, and no change that the user sees. gobj-ui has two
new options for the "←" of a page on a phone. The apps do not use them yet.

## gui_agent 1.8.9, gui_treedb 1.6.5: gobj-ui ^7.42.0 (2026-12-26)

No change of code in the apps. In a table with rows of several heights, the lines
between the rows of another page, or of a filter, are not broken any more.
The apps also have i18next 27.2.17 and vite 8.4.6.

## gui_agent 1.8.8, gui_treedb 1.6.4: gobj-ui ^7.36.0, gobj-js ^7.36.0 (2026-12-24)

- The schema editor of gui_agent knows the column flag `e2e`: a value that the
  client encrypts, and that the server cannot read. Its two texts are in English
  and in Spanish.
- The table and the graph of a treedb show a mask in an `e2e` column. The form
  does not show the column, so a save leaves its value as it is.

## gui_agent 1.8.7, gui_treedb 1.6.3: gobj-ui ^7.35.5 (2026-12-23)

No change of code in the apps, and no change that the user sees. gobj-ui has a
new kind of table and new checks for the tests. The apps do not use them yet.

## gui_agent 1.8.6, gui_treedb 1.6.2: gobj-ui ^7.35.3 (2026-12-23)

No change of code in the apps. A maximized window no longer moves by its title
bar or by its handle. A drag saved the size of the screen as its own size.

## gui_agent 1.8.5, gui_treedb 1.6.1: gobj-ui ^7.35.1 (2026-12-23)

No change of code in the apps. In the dark theme, the soft colors of the tags,
the buttons and the notifications are dark. They were as pale as in the light
theme.

## gui_agent 1.8.4, gui_treedb 1.6.0: gobj-ui ^7.34.9, gobj-js ^7.34.2 (2026-12-22)

The versions 1.8.2 and 1.8.3 of
gui_agent, and 1.5.14 to 1.5.16 of gui_treedb, have their tags now.

gui_agent:

- **Files: a download ends at the size that the node said.** Up to 1.8.3 a node
  that never said the end filled the memory of the tab.
- **Files: a chunk that is not base64 ends the read with a message.** Up to
  1.8.3 the view stayed in the read.
- **Files: a tab whose first listing did not end lists its directory when the
  link opens again.** Up to 1.8.3 it stayed "not connected".
- Files: the keyboard opens an entry. The name is a button with a title and a
  label.
- Files: a download of 256 MiB uses less than half the memory of the page, and
  each chunk takes 11 ms, not 29 ms.

gui_treedb:

- **A Live card is written four times a second at most.** The first record
  after a quiet time shows at once, and in a continuous feed a row can show up
  to 250 ms later. 400 records, one per turn, took 6.5 s of the main thread,
  and take 0.27 s now.
- A Live card that is cleared does not write the rows that came before.

Both: a chart with a wrong date does not stop the page, and the tables order a
text pkey 20 times faster (gobj-ui 7.34.9). i18next, acorn, jsdom, playwright
and vite have their latest versions, and maplibre-gl in gui_treedb.

## gui_agent 1.8.3, gui_treedb 1.5.16: gobj-ui ^7.34.7 (2026-12-19)

- gobj-ui 7.34.7: on a touch screen a tap on a chart shows the values of the point, and they
  stay. Neither app draws a chart, so only the version of the library changes. No change of code.
  Out through gobj-ui's deploy round, read back on each host.

## gui_agent 1.8.2, gui_treedb 1.5.15: gobj-ui ^7.34.6, the zoom of a chart (2026-12-19)

- gobj-ui 7.34.6: a zoom of a chart of `C_YUI_UPLOT` stays when new data comes, and on a touch
  screen two fingers zoom and pan, and a double tap shows all the data again. Neither app draws a
  chart (gui_agent has none since 1.8.0), so only the version of the library changes. No change of
  code. Out through gobj-ui's deploy round, read back on each host.

## gui_treedb 1.5.14: maplibre-gl ^6.23.0 (2026-12-19)

- maplibre-gl 6.23.0 lets the browser free a map that the app removed, and frees the GPU
  memory of a style or a layer when it is removed. A popup keeps the name of its close
  button when its content changes. No change of code in the app. The lockfile also moves
  three dependencies of maplibre (`maplibre-gl-style-spec`, `mlt`, `vt-pbf`). Built,
  tested and deployed by hand, and read back on the host.

## gui_agent 1.8.1: the examples of a role's scope name no scenario (2026-12-18)

- The control center 7.34.38 has no scenario permissions, so no key to scope
  them on. The sheet of a role in the Users view gives `command=list-yunos`
  as the example of a scope (the key `command` of the global
  `__execute_command__`, which every service declares), not
  `scenario_id=load-test`.
- `scripts/qa.mjs`: `--check roles` checks that a role says what it grants
  and that its sheet says what its service declares, with no scenario in
  them. `--check roleswrite` creates its temporary role with
  `__execute_command__` scoped on a command that does not exist.

## gui_agent 1.8.0: the Scenarios workspace goes to the deploy center (2026-12-18)

- The Scenarios workspace is removed from gui_agent: the list of the scenarios, the tree of
  yunos and the live view. The scenarios live in the deploy center now. The rail of the `.com`
  plane has four workspaces: Commands, Terminal, Schemas and Users. The `.ovh` plane keeps
  Commands, Terminal and Files.
- Removed with it: `C_SCENARIOS`, `C_AGENT_MONITOR`, `C_MONITOR_LINK` (the direct link to an
  agent and its `/auth/token`), `C_AGENT_YUNO_TREE`, `monitor_helpers.js`, the `monitor_*`
  attributes of `C_AGENT_CONFIG` and its events `EV_MONITOR_SCENARIO_CHANGED` and
  `EV_CC_PERMISSIONS_CHANGED`, the events `EV_YUNO_STATS` and `EV_SCENARIO_RUN_ENDED` of
  `C_AGENT_LINK`, the charts (`C_YUI_UPLOT`), 177 keys of the locales, their CSS, their tests
  and nine checks of `scripts/qa.mjs`. The browser forgets the stored `monitor_*` attributes
  when it loads them.
- Changed behavior: a user whose permissions in the control center do not include
  `command-agent` gets no shell. The session ends on the next turn, and the login screen says
  *Your user may not command the agents*. Up to 1.7.12 that user got a shell with Scenarios
  only. Every workspace that is left talks to the agents with that command.
- The control center keeps its own scenario commands (`scenarios`, `save-scenario`,
  `run-scenario` and the others). gui_agent no longer sends them.
- Numbering: 1.7.10, 1.7.11 and 1.7.12 broke the rule of one digit for each segment (gobj-ui's
  deploy round raised the third number), so this release is 1.8.0. The four releases 1.7.9 to
  1.7.12, and gui_treedb 1.5.10 to 1.5.13, are tagged now on their commits. gui_treedb's next
  release is 1.6.0.

## gui_agent 1.7.12, gui_treedb 1.5.13: gobj-ui ^7.34.5, no box under a drag (2026-12-18)

- In the charts of gui_agent's Monitor, the box of the point under the cursor hides while a
  button of the mouse is pressed, so a drag to zoom sees its selection. gobj-ui 7.34.5 does it;
  no change of code in the apps. The Monitor keeps its own head and does not take the new frame
  of gobj-ui: its scenarios workspace takes no new feature. Out through gobj-ui's deploy round,
  read back on each host.

## gui_agent 1.7.11, gui_treedb 1.5.12: gobj-ui ^7.34.4, the whole header shows the description (2026-12-18)

- In the treedb editors, the whole header of a column carries the title of its description. Up
  to gobj-ui 7.34.3 only the name of the column did, and a pointer beside the name found no
  title. No change of code in the apps. Out through gobj-ui's deploy round, read back on each host.

## gui_agent 1.7.10, gui_treedb 1.5.11: gobj-ui ^7.34.3, the description of a schema column (2026-12-18)

- The treedb editors of both apps show the `description` of a column of the schema: as the
  title of the header of the column in the table, and in a line under the field in the form of a
  record. A column with no description shows nothing new. `C_YUI_TREEDB_TOPIC_WITH_FORM` of
  gobj-ui 7.34.3 draws them, with no change of code in the apps.
- Both went out through gobj-ui's deploy round: built, tested and deployed, and the bundle that
  each host serves was read back.

## gui_agent 1.7.9, gui_treedb 1.5.10: gobj-ui ^7.34.2, the values under the cursor beside the pointer (2026-12-18)

- The charts of gui_agent's Monitor show the values of the point under the cursor in a box beside
  the pointer, over the chart: the time, then a row for each series that the legend shows, with
  its color, its label and its value. The row of the series nearest to the pointer is in bold.
  The legend does not change. `C_YUI_UPLOT` of gobj-ui 7.34.1 draws the box, with no change of
  code in the app.
- gui_treedb takes the same range. It draws no chart, so nothing changes on its pages.
- Both went out through gobj-ui's deploy round: built, tested and deployed, and the bundle that
  each host serves was read back.

## gui_agent 1.7.8: the list of scenarios, one line a row, and a popup with the content (2026-12-15)

- Every row of the list of scenarios is one line high. A long description was wrapped and made its
  row many lines high. Now it is cut, and read whole in the popup of the row.
- A click on the name of a scenario opens it in the live view, as before. The name is a control:
  Enter or Space opens it too. The scenario watched is underlined.
- A click on the rest of the row opens a popup with what the scenario holds: description, group,
  node, yunos, links, actions, the stop by itself (`max_run`), runs, created and updated. Its
  button opens the scenario.
- Tests: gui_agent 718/718 (new: the popup of a row, and its button).

## gui_agent 1.7.7: the live view can hide the disabled yunos (2026-12-15)

- A scenario of a bench keeps the yunos of every run, and the ones of the run that is not going
  are disabled on their node. The live view has a new button, "Hide the disabled yunos": with it
  on, a yuno that its agent reports as disabled has no card, in the graph and in the cards, and
  the graph is laid out with the links of the yunos shown. A yuno that is enabled again is drawn
  again at the next reading of the states. A yuno whose state is not known yet is drawn.
- The choice is a setting of this browser (`monitor_hide_disabled`), for every scenario.
- The keys of the toolbar buttons are published (`C_AGENT_MONITOR_TOOL_I18N_KEYS`) and their
  place is marked: 7 more keys leave the list of the unseen ones.
- Tests: gui_agent 717/717 (new: the disabled yunos hidden and drawn again).

## gui_agent 1.7.6: a scenario the control center does not keep is not shown as its own (2026-12-15)

- The browser keeps the last scenario that the live view opened, and where it came from. A
  scenario of a control center that no longer has it (deleted there, or a control center moved
  to another machine) stayed on the view as "In the control center", with the list of the
  control center empty and the watch answering "scenario not found" on every renewal.
- Now, when the control center answers that it does not keep the scenario shown as one of its
  own, the view keeps it as what it is, a copy in this browser ("In this browser"). It says so
  in the status line, and the url stops naming it. Saving it puts it back in the control center.
- The errors of the status line are published (`C_AGENT_MONITOR_ERROR_I18N_KEYS`) and their
  place is marked, so `validate-locales` sees them: 5 keys leave the list of the unseen ones.
- Tests: gui_agent 716/716 (new: a scenario the control center does not keep).

## gui_agent 1.7.5, gui_treedb 1.5.9 + gobj-ui ^7.34.0 (2026-12-13)

- With gobj-ui 7.34.0, a treedb table sorts its id in natural order (`d2` before `d10`), and
  a column with the new flag `version` sorts part by part (`7.32.4-1` before `7.32.11-1`).
  gobj-js 7.34.1 comes with it, in the lockfiles.
- gui_agent: the schema editor offers the flag `version`. Its text is in English and Spanish.
- Tests: gui_agent 715/715, gui_treedb 335/335. Deployed to `artgins.yunetacontrol.com`,
  `artgins.yunetacontrol.ovh` and `artgins.ytreedb.com`.

## gui_treedb 1.5.8: maplibre-gl 6.22.0 (2026-12-10)

- gui_treedb takes maplibre-gl `^6.22.0`, the peer of gobj-ui, with gobj-js `^7.33.0`,
  vite `^8.4.2` and jsdom `^31.1.0`. Only the dependencies change. gui_treedb draws no
  map, so its bundle carries no maplibre worker. Tests 335/335. Deployed to
  `artgins.ytreedb.com`.

## gui_agent 1.7.4, gui_treedb 1.5.7 + gobj-ui ^7.33.3 (2026-12-09)

- Each table with a paginator keeps its rows per page, in the browser, with gobj-ui
  7.33.3 (`yui_table_paging({persist_id})` and `yui_table_wire(table, t, {persist_id})`).
  The table opens at the size that the reader picked last time. Opening a table writes
  nothing, so a later change of a default still reaches every browser.
- gui_agent: Nodes (`nodes`), the tree of Stats (`stats_nodes`), Scenarios
  (`scenarios`), Files (`agent_files`), Users (`users`), Roles (`roles`) and the table of
  an answer in the Console (`console`, one size for every answer).
- gui_treedb: the picker (`treedb_picker`), Connections (`connections`), and the two
  tables of a timeranger2 topic, which page from the backend: the Keys picker
  (`tranger_keys`) and the Rows cards (`tranger_rows`, one size for every card). The
  treedb editor of gobj-ui kept its size already, for each topic.

## gui_agent 1.7.3 (2026-12-08)

- gui_agent: in the tables whose cells wrap (Users, Scenarios, and the picker of nodes of
  Schemas, Users and Scenarios), each cell is as tall as its row. Up to 1.7.2 only the
  cells that wrap took their own height (`height: auto`), and the other cells kept the
  height that Tabulator measured, so the lines between the cells of a row did not meet.
  Now the row lays its cells out in one flex line, and every cell stretches to the
  tallest one (`app.css`). The cells keep the width that Tabulator gives them.
- gui_agent: the picker of nodes breaks a long yuno name anywhere
  (`controlcenter^artgins.com`), as the Users table breaks an e-mail address. Before, a
  phone cut the name at the edge of its column.
- `scripts/qa.mjs --check tablecols` checks that each cell is as tall as its row, and
  looks at the picker of nodes too. On 1.7.2 it failed on the Users table and on the
  picker. It passes on 1.7.3 at 390x844 and 1440x900.

## gui_agent 1.7.2 (2026-12-08)

- gui_agent: the tables of Scenarios, Users and Roles show every column on a phone, and
  scroll sideways where the columns do not fit. Before, Tabulator's `responsiveLayout:
  "hide"` dropped the columns that did not fit: on a phone of 390 px the Users table
  showed only the user and the status, and the Scenarios table only the scenario and
  its yunos. Files did the same until 1.7.0. No table of gui_agent hides a column now.
    - `scripts/qa.mjs --check tablecols` (new) looks at the Scenarios, Roles and Users
      tables and fails when a column is hidden. Run it at `--viewport 390x844` too. It
      failed on 1.7.1 at 390x844 and passes on 1.7.2 at 390x844 and 1440x900.
    - The default node of `--check roles`, `QA_ROLES_NODE`, is `deploycenter`: the
      control centers live there since 2026-11-22.

## gui_agent 1.7.1 (2026-12-08)

- gui_agent, Files: a listing refused `busy` is asked again after 1 s, 5 times at most,
  as a chunk is. `yuneta_agent22` 7.34.5 refuses `list-directory` while its link to the
  control center holds 8 MiB or more of answers not sent, and a click on Up during a
  download can send the listing while the link still holds the last chunk. Without the
  retry, the view says "cannot list the directory" there. `scripts/qa.mjs --check files` now
  clicks Up right after a download starts, and takes out of the console's problems the
  one WARNING that the dropped download gives. On the local link the listing came
  after the chunk had left, so the run did not reach the retry.

## gui_agent 1.7.0 (2026-12-08)

- gui_agent: a new workspace, **Files**, on the agent22 plane (`.ovh`). It lists the
  directories of a node and reads its files, with two commands of `yuneta_agent22`
  7.34.4: `list-directory` and `read-file-chunk` (permission `read-files`). It reads
  any directory and any file that the user of the agents can read, and it writes
  nothing.
    - The picker lists a node only when its `agent22` is 7.34.4 or later (`min_version`
      of the workspace in `c_app.js`). Each node opens a tab, `C_AGENT_FILES`, pinned to
      it.
    - The directory is the route of the tab: `/files/node/<node>/etc/nginx` shows
      `/etc/nginx`, with each segment encoded. Up, Go and a click on a directory move
      the route, and `EV_ROUTE_CHANGED` lists the directory, so F5 and Back keep it.
    - The table follows the rule of the admin tables: a filter on every column, the
      paginator always, every entry in the browser. Directories come first. Every
      column is shown, and on a phone the table scrolls sideways (no
      `responsiveLayout`).
    - A click on a file shows its first MiB when it is UTF-8 with no NUL. A download
      asks for chunks of 8 MiB, one at a time, and saves the joined bytes: 512 MiB at
      most. A chunk refused `busy` is asked again after 1 s, 5 times at most. A size or
      an mtime that changes between two chunks stops the download.
    - The states are `ST_IDLE`, `ST_LISTING` and `ST_READING`, and every request carries
      the tag `console_purpose: "files"` on the shared link.

  The pure helpers are in `files_helpers.js` (test: `files_helpers.test.js`).
  `scripts/qa.mjs --check files` (with `QA_FILES_NODE`) lists the root and a
  directory, checks that every column is shown with the size and the date of a row,
  shows a file, downloads one whole, and goes Up and reloads.

## gui_agent 1.6.3 (2026-12-08)

- gui_agent: on the agent22 plane (`.ovh`), the rail shows only Commands and Terminal.
  `yuneta_agent22` answers its own commands and opens a console, and it does nothing more.
  Schemas and Users address a service of the agent with `command-agent`, and agent22 does
  not have that command, so the two workspaces showed only the error `command not
  available: 'command-agent'`. Scenarios watches and runs yunos, and agent22 runs no yunos.
  `deploy_info().plane`, the same value that selects the control center, selects the shell
  (`session_shell_config()` and `agent22_shell_config()` in `agent_helpers.js`). The
  viewer's shell (Scenarios only) and the new one share one function,
  `shell_config_keeping()`, which keeps a list of workspaces. A workspace added later is
  not offered on the agent22 plane until somebody adds it to that list. Before it builds
  the tabs of a workspace, `C_APP` now asks whether the shell has that workspace. Before,
  it asked whether the user was a viewer. A user without `command-agent` keeps the
  viewer's shell on both planes. Test: `agent_helpers.test.js`
  ("agent22_shell_config", "session_shell_config").

## gui_agent 1.6.2, gui_treedb 1.5.6 + gobj-ui ^7.33.2 (2026-12-05)

- gui_agent, performance: each period, the charts of the Monitor get the rows of the
  period, not the whole history. `C_AGENT_MONITOR` sent every row of the window to each
  chart with `EV_LOAD_DATA`, and `C_YUI_UPLOT` turned all of them into columns again. It now
  sends `EV_APPEND_DATA {rows, drop}` (gobj-ui 7.33.2): the rows of the period, and the
  number of rows that the window left behind. The view keeps the number of rows that the
  charts hold (`charts_rows`). When that number is not the rows before the period, the
  view loads the whole history, as before. This occurs in the cards mode, with new charts,
  after the history is cleared, and when a chart refuses the event. The audit of 7.33.0
  measured a period of 40 yunos with 900 rows of history in Chromium (headless, one core,
  8 alternated rounds): 38.9 ms (34.8-41.4) became 28.3 ms (24.7-31.4). With 10 yunos the
  difference is inside the noise (8.8 ms and 8.1 ms). Test: `c_scenarios.wiring.test.js`
  ("the charts of the graph mode").
- gui_treedb: the CSV export of a card uses `yui_csv_downloader` of gobj-ui 7.33.2
  (`src/yui_csv.js`), and `src/csv_safe.js`, its twin, is removed. The code is the same,
  and gobj-ui tests it with a real Tabulator. `csv_export.test.js` keeps the test of this
  yuno: no view downloads with Tabulator's own `csv`, and the cards import the downloader
  of gobj-ui.

## gui_agent 1.6.1, gui_treedb 1.5.5 (2026-12-05)

From the audit of 7.33.0: what a node answers is text, a CSV export writes no formula, and
readings, live cards and bundles cost less. One release for what the audit wrote as
gui_agent 1.6.1/1.6.2 and gui_treedb 1.5.4/1.5.5/1.5.6 (main had its own gui_treedb 1.5.4
already).

### Security

- gui_agent, security: what a node answers is text wherever the console paints it. Up to
  gui_agent 1.6.0 the `header` (or the `id`) of each column of the `schema` of a command
  answer went into the header of the answer's table as HTML: Tabulator writes a string
  `title` with `innerHTML`, and the console gave it no `titleFormatter`. The cells were
  escaped; the header was not. A node, or any yuno behind its agent, could answer a listing
  with `"header": "<form action=https://... style=position:fixed;inset:0>"` and put a form, a
  link or an image in the page of the operator, in the origin that holds the session with the
  control center. The Content-Security-Policy of the page (`script-src 'self'`) stops an
  inline handler (`onerror`) and a `javascript:` link, so it was markup, not script, as long
  as the browser enforces the policy. Now every column of an answer carries gobj-ui's
  `text_title_formatter`, which hands the title over as a Text node. The filter box of each
  column keeps its name (`yui_tabulator_name_filters()` reads the `title`, which stays a
  string).
- gui_agent: a text answer (the `<pre>` of a string payload, of the raw view and of a
  comment-only answer such as `help`), the names and parameters of the commands of the `?`
  popover and the commands of the history are handed to `createElement2()` as Text nodes
  (`text_node()`), not as bare strings. They were text already under
  `set_strings_are_text(true)`, the mode of the app, but an answer that starts with `<`
  logged the WARNING meant for a markup string not migrated yet.
- gui_agent: up to gui_agent 1.6.0 a `schema` with an item that is not a column (a `null`, a
  number, a text) threw in the action of the answer (`Cannot read properties of null`), and
  the panel showed nothing. Such an item, and a column whose `id` is not a text, is now
  left out with one WARNING for the answer. A `header` that is not a text or a number is not
  used: the column is titled by its `id`.
- gui_treedb, security: the same hole in the cards of a tranger topic. The columns of a card
  are the keys of its records, and the `uflag` cell prints the name of a snap: up to
  gui_treedb 1.5.4 a record with a key that holds markup put it in the header of the card
  (Rows and Live), and a snap named with markup put it in every `uflag` cell. Now
  `tune_columns()` gives every column `text_title_formatter`, and the `uflag` and `sflag`
  formatters return Text nodes. Their header filters still match the printed text.
- Tests: a real Tabulator under jsdom for both (`c_agent_console.answer_is_text.test.js`,
  `tranger_view_record_is_text.test.js`): an answer and a record with `<img onerror>`,
  `<form>` and `<a href="javascript:">` in every place they are painted leave no element in
  the page.
- gui_treedb, security: the CSV a card of `C_TRANGER_VIEW` exports (**Export**) reaches a
  spreadsheet as data. Up to gui_treedb 1.5.4 it was written by Tabulator's own `"csv"`
  downloader, which quotes every cell and writes every value as it is, and a spreadsheet reads
  a cell that starts with `=`, `+`, `-` or `@` as a formula, also inside the quotes. A record
  is written by whoever feeds the topic (a device, a peer of a gate), so a field
  `=HYPERLINK("https://...?"&A2,"open")`, or a DDE `=cmd|...`, ran in the spreadsheet of the
  operator who opened the export. The KEYS of a record are the titles of the columns, and
  they went out the same way. Now the card downloads with `yui_csv_downloader`
  (`src/csv_safe.js`): a text that starts with one of the four, or with a tab, a carriage
  return or a line feed (behind any blanks), gets a single quote in front, the rule of OWASP
  ("CSV Injection"), with one exception: a text that is a plain number (`"-5"`, `"+3.2"`,
  `"-1e3"`) is left as it is, and a value that is a number is never touched, so a negative
  value is still a number in the spreadsheet. What a user sees: `'-pending` and
  `'+34 600 123 456`, with the quote, in the spreadsheet and in any program that reads the CSV
  back; nothing takes the quote off. For data with none of these the file is byte for byte
  the one of 1.5.4. Tests: `csv_safe.test.js` (a real Tabulator in jsdom).
- gui_treedb: `csv_safe.js` is the twin of gobj-ui's `src/yui_csv.js`, which arrives with
  gobj-ui 7.33.2. Until this yuno takes that version, the CSV of the topic tables of a
  treedb (`C_YUI_TREEDB_TOPIC_WITH_FORM`, the library's view) is still written by Tabulator's
  own downloader. When the range reaches `^7.33.2`, `c_tranger_view.js` imports the library's
  module and `csv_safe.js` goes.

### Performance

Performance, measured in Chromium (headless, one core, alternated runs, mean and range).
No library moves: both yunos stay on gobj-ui `^7.33.0` and gobj-js `^7.32.0`. gui_agent takes
i18next ^27.2.11 and @rollup/plugin-terser ^1.1.0, as gui_treedb 1.5.4 did. `npm audit` finds
nothing.

- gui_agent, performance: a reading of a yuno paints what it changes. `C_AGENT_MONITOR`
  ended each reading (two or three per yuno and period) in `render_status()`, which writes
  the whole status line and the tools and the switch of EVERY card, and it wrote the table
  of counters of the yuno's card again with each of them, also in the graph mode, where no
  card is on screen. Now a reading paints its card, the time of the last reading and, with
  a cpu reading, the memory of the nodes (`paint_reading_status()`); the table of counters
  is written in the cards mode, when the counters are other ones or the language is; the
  formatter of the clock is kept by language and time zone. What a reading does not change
  is painted where it changes (the session, the scenario, the permissions, a control, the
  view mode, the language), as before. With 40 yunos, one period of readings (80) went
  from 41.3 ms (34.9-52.1) to 7.0 ms (5.6-7.9) in the graph mode and from 53.9 ms
  (45.4-69.4) to 22.8 ms (16.6-31.6) in the cards mode; with 10 yunos, from 7.8 ms to 2.5 ms
  and from 12.5 ms to 7.7 ms: the cost grew with the square of the yunos and now grows with
  the yunos. Tests: `c_scenarios.wiring.test.js` ("a reading paints what it changes, and
  nothing else").
- gui_treedb, performance: a Live card of `C_TRANGER_VIEW` writes the records of one turn
  together. Each `EV_TRANGER_RECORD_ADDED` was an `addData()` of its own on the card's
  Tabulator (a redraw), a `getRows()` and a delete per row over the cap (a redraw each).
  The record is now kept in the card and the view posts `EV_FLUSH_LIVE {key, mode}` to
  itself (a new internal event, declared in every state as the event that feeds it): every
  record that comes before it is delivered goes in one `addData()`, newest on top as
  before, and the rows over `live_max` are deleted with the redraw blocked. A card paused
  in the same turn holds the rows instead, in order; a card closed in it takes the flush
  quietly. 400 records into a card of 200: at 5 a turn, 17.7 s (17.3-18.4) of main thread
  became 4.2 s (3.9-4.5); at 20 a turn, 16.7 s became 1.4 s; at 100 a turn, 15.9 s became
  0.56 s. At one record a turn it is what it was (26.3 s (21.1-33.0) and 28.3 s
  (23.0-34.4), inside the noise): a record alone in its turn is still one redraw, and
  Tabulator's redraw of a `fitDataFill` table is the cost (some 65 ms a record in headless
  Chromium). Tests: `tranger_view_live_batch.wiring.test.js` (a real Tabulator in jsdom).
- gui_agent, gui_treedb, build: the bundle is three chunks by who changes them --
  `vendor` (the third-party libraries), `yuneta` (gobj-js and gobj-ui) and `index` (the
  app) -- where it was one file (`chunk_of()` in each `vite.config.js`). The page loads the
  three before the login, the same bytes as before (gui_agent 1,353 kB of JavaScript on
  the wire, gzip; gui_treedb 1,178 kB): a first visit gains nothing. A release does: a
  chunk that did not change keeps its name and the browser its copy, so after a release
  of the app alone a browser that had the page downloads 131 kB instead of 1,352 kB
  (gui_agent; `index` is 132 kB gzip, `yuneta` 283 kB, `vendor` 956 kB) and 70 kB instead
  of 1,177 kB (gui_treedb; 70, 255 and 868 kB), and after a raise of gobj-ui `index` and
  `yuneta`. The stylesheet is still one file with its rules in the order of before (byte
  for byte the one of the build before, checked); the colour picker of the json editor is
  still loaded when one is opened. `index-*.js` is still the first script of `index.html`
  and its name still changes with any change of the page, so what reads it to tell a
  deployed build (gobj-ui's `npm run deploy-round`) reads the same thing. What loads
  before the login is NOT reduced by this: that needs the views to be imported when they
  are opened (G6 is 404 kB gzip, the json editor 301 kB, xterm 88 kB of gui_agent's
  1,353 kB), a change of how the gclasses of a route are registered, not made here.

## gui_treedb 1.5.4: maplibre-gl ^6.21.0 (2026-12-04)

- gui_treedb takes maplibre-gl ^6.21.0, i18next ^27.2.11 and @rollup/plugin-terser ^1.1.0.
  maplibre-gl 6.21.0 has no breaking change. `npm audit` finds nothing. Deployed.

## gui_treedb 1.5.3, gui_agent 1.6.0 + gobj-ui ^7.33.0 (2026-12-03)

- Both take gobj-ui 7.33.0 and gobj-js ^7.32.0, and their build tools are raised (vite
  ^8.4.1, playwright ^1.65.2; gui_agent also i18next ^27.2.10 and vitest ^5.1.2). `npm
  audit` finds nothing.
- gui_agent: up to gui_agent 1.5.9 an answer whose `command_stack` a node wrote in another
  shape (missing, a text, a number, or a `command` that is not a text) logged an ERROR
  (`kw must be list or dict`, `path MUST BE a json str`) in every panel on the link, for
  every answer: the control center relays the `__md_iev__` of the agent as it is. Each panel
  now reads the command of an answer by its shape (`answered_command()`). The adapter of
  Schemas (`C_AGENT_TREEDB_LINK`) also gave such an answer to its view with the text or the
  number of the node where the view's own frame belongs: it now replaces a stack that is not
  a list before it puts the frame of the view on top.
- gui_agent README: the two links take events only from their own transport, and the views
  of Schemas take the same rule from the gobj-ui release after 7.32.17. Direct scenarios need
  `expose_access_token`, which is off on the BFFs 1806 (since its config v5) and 1807. The
  accepted hostname of a node comes from `accept-node` or from an enrollment.
- gui_agent tests: a control step is answered once, now proven by a phase with a step on each
  node: the second answer of one node no longer ends the control.
- gui_agent: the link to the control center and the direct link of the Monitor to an agent
  take an event only from their own transport. Up to gui_agent 1.5.9 a node of one link could
  address the other link by its service name, and that link passed the event on as its own:
  an agent of the direct link could make the control center link take its answers, and a node
  of the control center could put its answers in the live view as the direct agent's. With no
  direct link open, each such message was an "Event NOT DEFINED in state" ERROR in the
  browser. Now it is dropped with one WARNING per minute that gives the count.
- gui_agent, live view: up to gui_agent 1.5.9 a node could show its data in the gobj tree
  window of a yuno of another node, and could answer a control step (start, stop, restart,
  the switch of a yuno) of a yuno of another node, so the control went on or failed on its
  word. Now a tree takes an answer only from the node of its own yuno, and a step or a reset
  (whose answer is a stats answer) only from its own node and yuno, once.
- gui_agent README: the host of an `agent_url` is the hostname or the address that the node
  had when it was accepted, never a loopback host or an `xn--` label. A node accepted by an
  earlier control center has neither until an operator runs `accept-hostname`.
- gui_treedb: `C_TRANGER_VIEW` takes what the backend says from its own connection only.
  `EV_MT_COMMAND_ANSWER` and `EV_TRANGER_RECORD_ADDED` are taken only when their `src` is the
  `C_IEVENT_CLI` of the connection of the view; any other is dropped with a WARNING once a
  minute, with the count. Up to gui_treedb 1.5.2, with two connections, one backend reached
  the tranger view of the other by its name: its topics, keys and pages painted there, and a
  key that it chose could be deleted on the other backend. The gobj-ui treedb views get the
  same rule when the gobj-ui range is raised.
- gui_agent: an answer of one node no longer shows in the panel of another node. Each
  panel took an answer as its own by keys that come back from the agent, so a node that the
  client asked something could write the key of another node there. With a control center
  of SDK 7.33.0 or later, the panel takes an answer only when `cc_answered_by.id` is the
  uuid that the control center sent the panel's last request to. The control center says
  that uuid in the `data` of its first answer to `command-agent`, `stats-agent`,
  `info-machine` or `watch-scenario`. It drops any other answer, with one warning per
  minute. This covers the console, the terminal, the live view, Schemas, Users, the tree
  picker and the treedb adapter. What the link knows starts empty at each session and goes
  with a logout. A dropped stream frame (a console, a reading) of another node is said with
  that WARNING, not with an ERROR "kw must be list or dict". Up to gui_agent 1.5.9 nothing
  checked which node answered. README: "Which node answered".
- gui_agent: an answer that a node gave is no longer taken as an answer of the control
  center. An answer with no `cc_answered_by` is the control center's own (SDK 7.33.0+). This
  applies to the Scenarios list, the live view (the answers to `scenarios`,
  `save-scenario`, `delete-scenario`, `run-scenario` and `scenario-runs`, and the dispatch
  acks), the node list and the node record, the tree picker, and the nodes alive and
  `my-permissions` of `C_APP`. Up to gui_agent 1.5.9, a node that the client asked something
  could answer with their keys: then its scenario was watched, and a scenario with an
  `agent_url` connected there with the access token of the user, or its data became the
  permissions of the user or the node list. With a control center before 7.33.0 every
  answer is taken, as before.
- gui_agent, Users: the status filter of the users and of the roles searches each word from
  its start. Up to gui_agent 1.5.9 "habilitado" also found the disabled ones (since 1.4.11).
- gui_agent: the host, uuid, role and version of the nodes table are buttons. Tab reaches
  them, Enter and Space press them, and a reader hears the value and what the button
  does. Up to gui_agent 1.5.9 they were spans with a title only: no name for a reader and
  no keyboard. Host and uuid date from 0.22.x, and role and version open the record since
  1.5.5. Opening a node with Enter or Space keeps the focus on the button: the selection
  change updates the rows in place instead of drawing every row again.
  `c_nodes.wiring.test.js` holds them.
- gui_agent: the QA drivers add `Playwright` to the user agent of their browser. Up to
  gui_agent 1.5.9 each QA run with Firefox counted as a visitor in the webstats report of
  the node.
- gui_treedb, Connections: the status column has a filter, which searches the words that
  the cell shows, each from its start. So "connected" does not find "Disconnected", and
  "conectado" does not find "Desconectado". When a link goes up or down, only its row is
  drawn again. When a filter is set, it runs again once for all the link events of one
  turn, so a backend that closes all its links at once costs one pass. Up to gui_treedb
  1.5.2 the column had no filter (since 1.3.11), and each link event drew every row of the
  page again.
- gui_treedb, Connections: "K to browse" changes language with the page, and the page
  shows it when it opens. Up to gui_treedb 1.5.2 it stayed in the language it was drawn
  in until the next reload, and the page opened with the line empty.
- gui_treedb, Preferences: the box of the live buffer goes through the FSM of the page
  (`EV_SET_LIVE_MAX`), so the machine trace shows it. Nothing changes on screen.
- The tags `gui_treedb-1.2.8` (on `9ad9174`) and `gui_treedb-1.4.7` (on `9dcce27`) were
  missing, and are now made.

## gui_treedb 1.5.2, gui_agent 1.5.9 + gobj-ui ^7.32.17 (2026-12-02)

- gobj-ui 7.32.17 adds `opts.max_width` to `yui_shell_show_modal`, for a dialog wider than
  `wide`. Neither app uses it. No code change here.
- Tests green (311, 580). gui_agent's next release is 1.6.0: a segment of its version is
  one digit.

## gui_treedb 1.5.1, gui_agent 1.5.8 + gobj-ui ^7.32.16 (2026-12-02)

- The answers of a confirm dialog have a space between them (12 px). No code change here.
- Tests green (311, 580).

## gui_treedb 1.5.0, gui_agent 1.5.7 + gobj-ui ^7.32.15 (2026-12-02)

- The delete question of the treedb editor is the red one: `[cancel] [delete]`, with the
  focus on cancel, so Enter deletes nothing. It asked with yes / no / cancel, and its blue
  "yes" had the focus. No code change here.
- gui_treedb takes 1.5.0, not 1.4.10: a segment of its version is one digit.
- Lockfile: terser 5.51.4 (GHSA-6jpm-p5cq-9q44) and serialize-javascript 7.1.4, both of
  the build only.
- Tests green (311, 580).

## gui_treedb 1.4.9, gui_agent 1.5.6 + gobj-ui ^7.32.14 (2026-12-02)

- The confirm dialogs put the action on the right: `[no] [yes]`, `[cancel] [delete]`,
  `[no] [cancel] [yes]`. The red question opens with the focus on cancel, so Enter no
  longer confirms it. No code change here.
- Tests green (311, 580).

## gui_agent 1.5.5 (2026-12-02)

- The table of the nodes (Commands, Terminal): the host and the uuid of a row look like
  links (`has-text-link`), because a click on them opens the node, each by its own key. A
  click on the role or the version shows the record of the node in a dialog: its card as
  the control center has it (`list-agents expand=1`: os, pids, start date, user, yuneta
  version), as json, without its transport (`__md_iev__`). The table keeps reading the text
  lines of `list-agents`. The card is asked for when the cell is clicked, tagged
  `console_purpose` "node_record" with the workspace and the row, and matched to the row by
  uuid, role, version and hostname.
- The clicks of that table go through the FSM (`EV_OPEN_NODE`, `EV_TOGGLE_NODE`,
  `EV_TOGGLE_ALL_NODES`, `EV_SHOW_NODE_RECORD`). They used to call the config service
  from the callbacks of the table.
- `C_APP` and `C_NODES` ignore a tagged answer as the list of nodes. A `list-agents expand=1`
  answers cards, not the lines they read. Without this filter, C_APP draws every tab red.
- Test: `c_nodes.wiring.test.js`, with 7 cases. 6 of them fail on 1.5.4. Tests green (580).

## gui_treedb 1.4.8, gui_agent 1.5.4 + gobj-ui ^7.32.13 (2026-11-30)

- The title of a confirm dialog keeps the case of its translation. gobj-ui drew it with
  `text-transform: capitalize`, a capital letter on every word, and 7.32.13 takes that
  rule out. No code change here.
- Tests green (311, 573).

## gui_treedb 1.4.7 + maplibre-gl ^6.20.0 (2026-11-27)

- Dependencies only: maplibre-gl ^6.20.0, vite ^8.4.0, vitest ^5.1.2, i18next ^27.2.10 (`ncu`).
  `npm audit fix` moves serialize-javascript (under @rollup/plugin-terser, build time only) to
  7.1.4. gui_treedb mounts no map; maplibre is raised with every app that declares it.
- Tests green (311). Deployed to artgins.ytreedb.com.

## gui_treedb 1.4.6, gui_agent 1.5.3 + gobj-ui ^7.32.12 (2026-11-26)

- Preferences marks a theme chosen on the toolbar. With the page open, the Theme row kept
  marking the old theme until the page was drawn again: the page followed the language
  only, and the shell has no event for the theme. Both pages now watch `data-theme`
  (`yui_watch_theme`) and draw themselves again on `EV_THEME`, as gobj-ui 7.32.12's own
  page does.
- Tests green (311, 573).

## gui_treedb 1.4.5, gui_agent 1.5.2 + gobj-ui ^7.32.11 (2026-11-26)

- Preferences: the page every app has (gobj-ui 7.32.11). The first box, "Appearance", is
  Theme, Language and Navigation, drawn with gobj-ui's parts (`yui_pref_*`) and applied
  through what each app registers (`yui_preferences_setup`).
  - gui_agent: the same three rows as before, now gobj-ui's, then its own (command
    answers, the two font sizes, the shortkeys). The navigation is the shell's: the Schemas
    tree follows it by itself, and C_AGENT_CONFIG no longer keeps `nav_mode` nor publishes
    `EV_NAV_MODE_CHANGED`. A choice made before this release goes back to stacked strips
    once. The local `segment()` helper and `PREF_SEGMENT_I18N_KEYS` are gone, and so are the
    keys `english` and `spanish`: a language is named in its own words now.
  - gui_treedb: the page had only the live buffer. It now starts with the three rows, and
    the live buffer is a box below them.
- Tests green (311, 575).

## gui_treedb 1.4.4, gui_agent 1.5.1 + gobj-ui ^7.32.10 (2026-11-26)

- `@yuneta/gobj-ui` 7.32.10: the json viewer folds its tree one level at a time. Two buttons
  stand beside "expand loaded" and "collapse all": `+` opens the next level, and `-` folds the
  deepest level open. From a closed document, one press of `+` shows the fields of each
  entry, with their own containers closed. It is the json popup of a treedb cell, the raw
  json of a treedb, and the json views of gui_agent.
- Tests green (311, 575), deployed.

## gui_treedb 1.4.3, gui_agent 1.5.0 + gobj-ui ^7.32.9 (2026-11-26)

- `@yuneta/gobj-ui` 7.32.9: the icons of a window's title bar (the title's, minimize,
  maximize, close) and of a dialog's header (back, close) are 20px, the size of the toolbar
  icons. A json cell of the treedb table opens in such a window, with the json viewer's
  20px toolbar right under its title bar. Up to 1.4.2 the title icon was 16px and the
  window's controls were drawn at 7.5 to 9.4px. No header changes its height.
- gui_agent is 1.5.0 and not 1.4.16: one digit per segment. It was raised before the
  deploy round, which raises the third number blindly.
- Tests green (311, 575), deployed.

## gui_treedb 1.4.2 (2026-11-26)

- The TreeDBs picker keeps the page and the scroll when it reloads. It reloads when a
  connection opens or closes, and when a treedb is ticked: the tick changes the config,
  and the change of the config reloads the table. Up to 1.4.1 every reload went back to the
  top of the first page, so ticking a treedb in the middle of the list lost it. The position
  is taken before the reload and given back after the search and the open connections are
  applied again, because both change the height of what scrolls.
- Read on the deployed page at 1280x700, with 41 connections of 3 treedbs each, all
  expanded: a tick on page 1 at 600px and a tick on page 2 at 300px left the same page, the
  same scroll and the same first row in view. The one console line is Firefox's note on
  scroll-linked positioning, which scrolling alone prints. Tests green (311), deployed.

## gui_treedb 1.4.1 (2026-11-26)

- Connections: the dot in front of a label follows its connection going up and down. It read
  a copy of the link state taken when the rows were loaded, so it kept the old colour until
  the next load (a visit to another menu), while the Status column next to it changed. Every
  formatter now reads the live state, and the rows carry no copy of it.
- Connections: a reload keeps the scroll and the page (`replaceData()`). Up to 1.4.0 every
  reload went back to the top: ticking the box of a row, or the scan that runs when a
  connection opens for the first time. A connection added or cloned is brought into view,
  unless a header filter hides it.
- Read on the deployed page at 1280x600, with 18 rows scrolled to 250px and a real agent:
  the dot went green on connect and grey on disconnect, and the scroll stayed at 250px
  through the connect, the scan, the disconnect and a mark. An added row was in view. No
  console error or warning. Tests green (311), deployed.

## gui_treedb 1.4.0 + gobj-ui ^7.32.8 (2026-11-26)

- The Connections table takes the height that is left under its toolbar, as the TreeDBs
  picker does: the view is a flex column of the height of the stage, and the table has
  `maxHeight: 100%`. Up to 1.3.15 it was capped at 70vh, a share of the window. On a tall
  screen it scrolled its rows with free space under it, and on a short one it pushed its
  paginator out of sight. Read on the deployed page with 17 rows: at 1920x870 the table
  ends 16px above the bottom of the stage and scrolls only the rows that do not fit; at
  1920x1080 all 17 rows show with no scroll; at 1280x600 and 390x844 the paginator stays
  on screen. No console error.
- `@yuneta/gobj-ui` 7.32.8: `C_YUI_NAV` takes its glyph size from a module with no i18n
  key. No visible change.
- The version is 1.4.0 and not 1.3.16: one digit per segment (this file's CLAUDE.md).
  The deploy round of gobj-ui raises the third number blindly, and gave 1.3.10 to 1.3.15.
- Tests green (311), deployed.

## gui_treedb 1.3.15, gui_agent 1.4.15 + gobj-ui ^7.32.7 (2026-11-26)

- `@yuneta/gobj-ui` 7.32.7: the icons of the tabs, of the side menu and of the back arrow
  are 20px, the size of the icons of the toolbars. They were 16px, the size of their text,
  and right under a toolbar they looked smaller (the topic tabs of the treedb editor under
  its table toolbar). No row changes its height.
- Tests green, deployed.

## gui_treedb 1.3.14, gui_agent 1.4.14 + gobj-ui ^7.32.6 (2026-11-25)

- `@yuneta/gobj-ui` 7.32.6: on a phone the paginator of every table takes one line, with the
  icons of the period navigator for First, Prev, Next and Last. Every icon is 1em tall: `</>`,
  the CSV file and the link were drawn smaller than the others.
- The toolbars of the tables draw every icon at the size of the toolbars of gobj-ui
  (`yui_toolbar_icon()`, 20px), in buttons of one height. Up to 1.3.13 the toolbar of
  Connections mixed small buttons with 12px icons and normal ones with 16px icons, and the
  toolbars of gui_agent drew 16px icons. Changed in Connections, the TreeDBs picker, the
  timeranger view (its toolbar and the toolbar of each card), Nodes, the node trees (Schemas,
  Users), Scenarios and the users of a yuno.
- Refresh of Nodes and of the node trees has its icon, and its label hides on a phone like
  the other buttons of the row. "Manage connections" of the picker has the icon of
  Connections.
- "Expand all" / "Collapse all" of the trees (the picker, Schemas, Users) draws the double
  chevron of "all of it" (`yi-angles-down`, `yi-angles-up`), the icon rule of gobj-ui. It
  was the chevron of one row's handle.
- Tests green (311, 575), deployed, read on the page at 360, 390 and 1280 px: the paginator
  on one line, every button of a toolbar 40px with a 20px icon, no console error.

## gui_treedb 1.3.13, gui_agent 1.4.13 + gobj-ui ^7.32.5 (2026-11-25)

- The row count of the tables takes the plural of its number: "1 Fila", "13 Filas". New key
  `rows_one` in both locales of both yunos (es "Fila", en "Row"). Up to 1.3.12 / 1.4.12 one
  row read "1 Filas". Tests green (311, 575), deployed, "1 Fila" read on the page.

## gui_treedb 1.3.12 + gobj-ui ^7.32.4 (2026-11-25)

- The head of Connections counts only the connections marked to browse, and the head of the
  TreeDBs picker only the treedbs and the open ones. The footer of each table counts the
  connections now, "12 / 27" with a filter on.
- `@yuneta/gobj-ui` 7.32.4: every column of data of a treedb topic table has a filter (a
  document, a hook and a file as their JSON text, a time as the date it shows), and the row
  count says "12 / 27 rows" with a filter on. Tests green (311), deployed and checked on the
  page, no console error.

## gui_agent 1.4.12 + gobj-ui ^7.32.4 (2026-11-25)

- No status line under the tables of Nodes and of the node trees (Schemas, Users): the footer
  of the table counts the rows ("27 rows", "11 / 27 rows" with a filter on), and the line said
  the same ("27 Nodes"). The status line of a users store says only what the store is doing
  (loading, writing), and only while it does it.
- `@yuneta/gobj-ui` 7.32.4, the same as gui_treedb's. Tests green (575), deployed on both
  control centers and checked on the page, no console error.

## gui_treedb 1.3.11 + gobj-ui ^7.32.3 (2026-11-25)

- The tables follow the table rule of gobj-ui (its README, "Conventions": *A table: a filter
  on every column, the paginator always, the toolbar in one row*). Connections and the
  TreeDBs picker have a header filter on each column of data, the paginator at the bottom
  at all times, and their toolbar in one row that scrolls sideways on a phone. They wrapped
  into three rows there. The filter of the picker is a tree filter (`yui_tree_filter`): a
  connection stays when one of its treedbs matches. The picker also puts Tabulator's own
  text (the paginator, the filter boxes) in the new language when the language changes.
- The tranger browser keeps its pages from the backend: it is the exception of the rule (a
  topic can hold millions of records). Its toolbar and the head of each card are one row
  that scrolls sideways. The head of a card wrapped its actions to a second line on a phone.
- `@yuneta/gobj-ui` 7.32.3: the treedb topic table shows its paginator at all times, and its
  toolbar is one row. Tests green (311), deployed and checked on the page at 390 and
  1280 px (one toolbar row, the paginator drawn, a named filter on each column of data, no
  console error).

## gui_agent 1.4.11 + gobj-ui ^7.32.3 (2026-11-25)

- The tables follow the table rule of gobj-ui (its README, "Conventions"): Nodes, the trees of
  nodes and yunos (Schemas, Users), the users and the roles of a store, Scenarios and the
  table of a console answer. Each column of data has a header filter, the footer shows the
  paginator at all times, and each toolbar is one row that scrolls sideways on a phone. The
  toolbars of Schemas, Users and Scenarios wrapped into two rows there.
- A column that shows something else than its value filters by what it shows
  (`yui_text_filter`): the status of a user ("enabled"), its roles, the creation time, the
  grants of a role. The trees filter with `yui_tree_filter`: a node stays when one of its
  yunos matches, and only those yunos are shown.
- Two wiring tests had no `ResizeObserver` (the toolbar watches its width) and a mock of
  `yui_tabulator_i18n.js` without `yui_tabulator_name_filters`. Both are given.
- `@yuneta/gobj-ui` 7.32.3. Tests green (575), deployed on both control centers and checked
  on the page at 390 and 1280 px, no console error.

## gui_treedb 1.3.10 + gobj-ui ^7.32.0 (2026-11-24)

- The Topics workspace shows every topic of a treedb, the system topics (`__*__`) too
  (`system: true`). It hid them, except `__icons__`. gui_treedb is the tool of whoever knows
  the treedb. The Graphs workspace is not changed.
- `@yuneta/gobj-ui` 7.32.0. The topic cards, the tabs and the site map are in alphabetical
  order, and the system topics come first. They followed the order of the `descs` answer,
  which changes from one load to the next. Tests green (311), deployed.

## gui_agent 1.4.10 + gobj-ui ^7.32.0 (2026-11-24)

- `@yuneta/gobj-ui` 7.32.0. The treedb topic cards, the tabs and the site map are in
  alphabetical order, and the system topics come first. gui_agent already showed every
  topic. No change of code here. Tests green, deployed.

## gui_treedb 1.3.9 + gobj-ui ^7.31.8 (2026-11-22)

- `@yuneta/gobj-ui` 7.31.8. `fmt_date_time()` keeps one formatter for each language and zone. One key
  typed in the filter of a table of 10 000 rows took 350 ms, and now takes 16 ms. A click on
  an edge of the JSON graph draws only that edge and its two cards. Also i18next `^27.2.3`,
  and vitest and `@vitest/coverage-v8` `^5.1.1`. No change of code here. Tests green (311).
- 1.3.8 was not deployed. 1.3.9 is the first version on the site with its fix, and it went
  out after every backend that it talks to runs SDK 7.32.0.

## gui_agent 1.4.9 + gobj-ui ^7.31.8 (2026-11-22)

- `@yuneta/gobj-ui` 7.31.8. `fmt_date_time()` keeps one formatter for each language and zone. One key
  typed in the filter of a table of 10 000 rows took 350 ms, and now takes 16 ms. A click on
  an edge of the JSON graph draws only that edge and its two cards. Also i18next `^27.2.3`, and vitest and `@vitest/coverage-v8` `^5.1.1`. No change of
  code here. Tests green (575), deployed to
  the two control centers.

## gui_treedb 1.3.8 (2026-11-21)

- **gui_treedb: a failed `list-keys` of a topic the user has left shows no
  error.** The answers to the key count and to the saved-view check of a topic
  can arrive after the user moved to another topic. A successful answer of the old
  topic was dropped, but a FAILED one showed its error first, over the topic
  shown now. Up to 1.3.7 the error came before the check of the topic. Now an
  answer of a topic the view has left is dropped first, failed or not. A
  failed saved-view check of the topic shown still shows its error, and now
  also drops the views it was asked for (they were kept, waiting for an
  answer that had already come). New tests in `tranger_view_restore.test.js`.
- **Deploy it only after every backend that gui_treedb talks to runs SDK
  7.32.0**, as 1.3.7: the saved-view check asks `list-keys` with `key`.

## gui_treedb 1.3.7 (2026-11-21)

- **gui_treedb: the saved views of a topic are checked with exact keys, not a
  regex.** To reopen the saved views, gui_treedb asks the backend which of
  their keys the topic still has. It asked with an `rkey` regex, the
  alternation `^(k1|...|kn)$` of the saved keys. During the review of SDK
  7.32.0 the backend had a limit of 1 KB on a compiled regex, and some ten
  saved uuids passed it: each visit to the topic showed *"Bad rkey regex"*,
  and no view reopened. Now it asks `list-keys` with `key`, the list of the
  saved keys (a key wanted by two views is asked once), and the answer is read
  as a list or as a page. GUIs ask with exact keys. `rkey` is for the
  utilities (`tr2list --rkey`).
- **`key` needs SDK 7.32.0 in the backend. Do not deploy this version until
  every backend that gui_treedb talks to runs SDK 7.32.0.** gui_treedb does
  not talk to the old agents (6.4.0).
- New tests: `tranger_helpers.test.js` (the request) and
  `tranger_view_restore.test.js` (its answer).

## gui_agent 1.4.8, gui_treedb 1.3.6 + gobj-ui ^7.31.7 (2026-11-20)

- `@yuneta/gobj-ui` 7.31.7: new icon `yi-qrcode`. No change of code here.

## gui_agent 1.4.7 (2026-11-19)

- **gui_agent: every column of a table answer of the console can be searched.**
  Each column has a filter box in its header: a boolean a three-state tick,
  anything else a text the cell must contain, case ignored, matched against
  what the cell SHOWS (a date as written, an object as its json), so
  `list-nodes` is filtered by hostname, state or "nov 2026" in place. The
  boxes are named for a reader (`Filter by <column>`, gobj-ui's
  `yui_tabulator_name_filters()`) and carry the ✕ of
  `yui_table_filter_clear()`, again after a language change. New test in
  `c_agent_console.wiring.test.js`.

## gui_agent 1.4.6 (2026-11-17)

- **gui_agent: the console paints a time column as a date.** A table answer
  painted a moment in seconds as the number (`Last Seen 1794952462` in the
  control center's `list-nodes`). A column of type `time` (a command's own
  schema) or flagged `time` (the cols of a treedb topic, type integer) is now
  a date in the language of the app (gobj-ui's `fmt_date_time()`), written
  again when the language changes; 0 is no date. New test in
  `c_agent_console.wiring.test.js`.

## gui_agent 1.4.5, gui_treedb 1.3.5 + gobj-js ^7.31.0 (2026-11-17)

- **gui_agent, gui_treedb: a session whose IdP is down ends once its access
  token is dead.** With a BFF of several IdPs (`issuers`, SDK `C_AUTH_BFF`),
  a session belongs to the IdP that opened it, and no other IdP can refresh it.
  The login keeps the session while the access token lives. Then it ends it
  at the third refresh that the BFF answers `auth_service_unavailable` or
  `auth_timeout` (the BFF's own code, not a proxy page or no answer), with
  that code, so the login form opens a session at an IdP that answers. New
  tests: `c_agent_login.idp_down.test.js`, `c_login.idp_down.test.js`.
- Dependencies: `@yuneta/gobj-js` `^7.31.0`, i18next `^27.1.4`, playwright `^1.65.1`;
  gui_treedb also maplibre-gl `^6.19.0`.

## gui_agent 1.4.4, gui_treedb 1.3.4 + gobj-ui ^7.31.6 (2026-11-17)

- `@yuneta/gobj-ui` 7.31.6: the treedb views show each topic by its own name,
  untranslated (tab, card, info title, linked-topic dialog, parent-filter chip).
  No change of code here.

## gui_agent 1.4.3, gui_treedb 1.3.3 + gobj-ui ^7.31.5 (2026-11-16)

- `@yuneta/gobj-ui` 7.31.5: the JSON graph lights an edge on a click, has a minimap from
  10 cards and zooms out to 2%. No change of code here.

## gui_agent 1.4.2, gui_treedb 1.3.2 + gobj-ui ^7.31.4 (2026-11-16)

- `@yuneta/gobj-ui` 7.31.4: the treedb graph draws its edges at their width before
  7.31.3 and keeps only the wider click area. No change of code here.

## gui_agent 1.4.1, gui_treedb 1.3.1 + gobj-ui ^7.31.3 (2026-11-16)

- `@yuneta/gobj-ui` 7.31.3: in the treedb graph and the schema graph the edges are drawn
  wider (2px; 4px lit) and take a click some 7px either side of the line. No change of
  code here.

## gui_agent 1.4.0, gui_treedb 1.3.0 + gobj-ui ^7.31.2 (2026-11-16)

- `@yuneta/gobj-ui` 7.31.2: in the treedb graph and the schema graph a click on an edge
  lights it and its two ends (the schema graph also washes the hook and fkey rows it
  joins); the schema graph always has a minimap, and the treedb graph shows one from 10
  nodes. No change of code here. gui_agent goes to 1.4.0 and gui_treedb to 1.3.0, one
  digit per segment: the round had raised them to 1.3.11 and 1.2.10 (and 1.3.10, the
  previous gui_agent, already broke the rule).

## gui_agent 1.3.10, gui_treedb 1.2.9 (2026-11-13)

- Both on `@yuneta/gobj-ui` 7.31.0 and `@yuneta/gobj-js` 7.30.0, `i18next` 27.1.1 (its
  changed defaults are not relied on: gui_agent sets `fallbackLng: "en"`, gui_treedb had
  no `dev` catalog), `vanilla-jsoneditor` 3.13.1, `tom-select` 2.7.0, and the tooling
  (vite 8.3.8, vitest 5.1, playwright 1.65, jsdom 31). `fast-uri` 3.1.9 in the lockfile.
  No change of code. 571 and 299 tests; QA of gui_agent on both planes, clean console.

## gui_treedb 1.2.8 (2026-11-11)

- `maplibre-gl` `^6.18.0`. No change of code; the bundle carries no map.

## gui_agent 1.3.9 (2026-11-09)

- **The monitor says when the control center gave up a scenario's `max_run`
  stop.** After ten tries in a row that did nothing, the control center
  (SDK 7.30.19) stops trying, and `scenarios` answers `stop_given_up: true`
  and no `stop_at`. The scenario goes on running, and only a user's stop (or
  a save, which tries the stop again) ends it. The monitor read only
  `stop_at`, so such a scenario showed as running with no stop time, as if
  it had no `max_run`. Its status line now carries a red tag, *"max_run stop
  given up"* (key `monitor stop given up`, in both locales), while the
  scenario runs or is paused. In gui_agent 1.3.8 and before it was shown
  nowhere.
- **Tests:** `c_scenarios.wiring` answers `scenarios` with `stop_given_up`
  and asks for the tag; then with a `stop_at` (a save tried it again), and
  the tag goes; then a stopped scenario whose `scenarios` answer still says
  given up, and the tag does not show.

## gui_treedb 1.2.7 (2026-11-08)

- **BREAKING: the late answer of a slow backend is a WARNING.** A page of a
  Rows card (`get-page`) or of the Keys picker (`list-keys`) that comes back
  after its request was settled (it timed out, its card closed, the session
  reopened) has nobody waiting for it. It was an ERROR in 7.30.14 (gui_treedb
  1.2.6 and before): *"get-page answer for an unknown request '<id>' (already
  settled?)"*, and the same for `list-keys`. The peer was slow; no contract of
  the view is broken. What watches the log for an ERROR no longer sees it.
- **Tests:** `tranger_view_late_answer` calls the command answer of
  `C_TRANGER_VIEW` with an answer nobody waits for, and asks for one WARNING
  and no ERROR.

## gui_treedb 1.2.6 (2026-11-08)

- **Tests:** `tranger_view_i18n_keys` fails, with its line, on a call of
  `show_error()` or `gobj_command()` without the argument that carries the key
  or the command. It skipped such a call without a word, as gui_agent's
  `wrapper_keys` no longer does since 1.3.8. No change of code.

## gui_agent 1.3.8, gui_treedb 1.2.5 (2026-11-08)

- **BREAKING, both: three more failures the peer caused are a WARNING.** A
  command the node's agent did not answer in time (gui_agent's
  `C_AGENT_TREEDB_LINK`: `'update-node' of 'users' not answered by node
  'node_1' in 60 s`), a discovery of a gui_treedb connection that failed (no
  answer in time, the connection closed, a `services` or `treedb-info` that
  failed), and a `services` that answered something that is not a list were
  an ERROR in 7.30.14 (gui_agent 1.3.7, gui_treedb 1.2.4). The peer did it,
  and no contract of the app is broken. What watches the log for an ERROR no longer sees them.
- **BREAKING, both: a denial of the BFF with a code no locale knows is a
  WARNING.** The form shows a generic text for such a code (a newer BFF), so
  the log is the only place that says what was refused, and it said it at
  INFO: `BFF login denied: code_of_a_newer_bff (what the newer BFF says)`, and
  the same for a refresh that ends the session. A code the app translates
  stays an INFO (the BFF logged the cause itself).
- **gui_treedb: `ST_LOGIN` of `C_TREEDB_LOGIN` still takes no `EV_DO_LOGIN`,
  now on record.** The form is up in `ST_LOGIN` only while the token of an
  accepted login is fetched, and it is busy then: nobody can hand a login in.
  One that comes is a sender in the wrong situation and is refused out loud.
  A test holds both facts; no code changed.
- **Tests, both:** the tests that tie a published `<NAME>_I18N_KEYS` list to
  the calls of the helper that hands its keys (gui_agent's `wrapper_keys`,
  gui_treedb's `tranger_view_i18n_keys`) read a key as `validate-locales`
  does: a const followed to its literals (a key reached through a table), and
  a read marked `/* i18n: <NAME>_I18N_KEYS */` as every key of that list. A
  use of the helper other than a call by its name (an alias, a table of
  functions, `.call()`, a callback) fails them with its line: its calls were
  not seen. A logout the server did not end is checked by the text the form
  shows for each of its ten answers, and the two texts of such a logout must
  differ from the English one in Spanish (a locale that held the English text
  passed every test and `validate-locales`).

## gui_treedb 1.2.4 (2026-11-08)

- `maplibre-gl` `^6.17.0`. No change of code; the bundle carries no map.

## gui_agent 1.3.7, gui_treedb 1.2.3 (2026-10-31)

- Both on `@yuneta/gobj-js` and `@yuneta/gobj-ui` 7.30.0, `i18next` 26.5.12, and
  `fast-uri` 3.1.9 in the lockfile. No change of code.

## gui_agent 1.3.6, gui_treedb 1.2.2 (2026-10-31)

- **BREAKING, both: the same rule reaches the rest of the views.** A node's agent
  that does not answer `save-schema`, `diff-schema`, the discovery, `saved-schema` or
  `apply-schema`, a read of the users not answered, and a `get-page`, `list-keys` or
  `__snaps__` that failed were an ERROR, and are a WARNING: the peer did it.

## gui_agent 1.3.5, gui_treedb 1.2.1 (2026-10-31)

- **BREAKING, both: every failure the peer caused is a WARNING, one rule in
  both apps.** A login the BFF did not answer with a code (no answer, no answer
  in time, a 5xx, a page of a proxy, a json that is not the BFF's), a 429 of a
  proxy at the login, a refresh `auth_bad_response` and the session it ends at
  the fifth, the second refused identity of a gui_treedb connection and of
  gui_agent's Monitor link were an ERROR. The peer did it and no contract of
  the app is broken, the rule the logout already followed. What watches the
  log for an ERROR no longer sees them. Our own broken contract stays an
  ERROR. The login failures and the two refused identities are in 7.29.3
  (gui_agent 1.1.8, gui_treedb 1.0.6); the refresh ones are newer than it.
- **Both: a code no locale knows is said in the language of the app.** The
  form showed the English `error` of the BFF inside a translated sentence.
  Now it shows the new key `auth_unknown_error` (en and es), and the text stays
  in the log, where the login module writes it with its code. gui_treedb's
  note keeps the comment of the server in brackets. In 7.29.3.
- **Both: `cookies_cleared` follows the answers of the BFF, a 400 included.**
  It was true only for a 5xx with the `error_code` of the BFF, and the READMEs
  said that after a 400 a reload would restore the session: it does not, the
  refresh reads the same cookie and gets the same 400. Now any answer of the
  BFF with its `error_code` says the cookies are cleared, except the Origin it
  refuses (403 `origin_not_allowed`), whose answer changes nothing, and a 429
  with a code of its own, which is not the BFF's. It goes by the shape of the
  answer: a BFF of SDK 7.29.3 answers some of these errors with no `Set-Cookie`,
  and against it the form says less than is left. In gui_agent 1.3.4, gui_treedb
  1.2.0.

## gui_agent 1.3.4, gui_treedb 1.2.0 (2026-10-31)

- **Both: a logout that failed at the BFF no longer says a reload may open
  the session.** C_AUTH_BFF clears both cookies in every answer to a logout
  it serves, its 5xx too, so after one of them a reload restores nothing;
  what can remain is the session at the identity server. The login form
  said *"reloading the page may open it again"* for every failure. Now
  `EV_LOGOUT_DONE` carries `cookies_cleared`, true for a 5xx with the
  `error_code` of the BFF, and the form then says *"You are logged out of
  this browser, but the session may still be open at the identity server
  (<cause>)"* (new key `logout not ended at the identity server`, en and
  es). A refusal (403, 400), a page of a gateway, any other answer or no
  answer keep the text they had: the cookies are still there. The SPA cannot
  read a `Set-Cookie`, so it goes by the shape of the answer; against a BFF
  of SDK 7.29.3 or earlier, whose 5xx keep the cookies, the new text is
  wrong: these versions go with the SDK release after 7.29.3.

## gui_agent 1.3.3, gui_treedb 1.1.9 (2026-10-31)

- **Both: a 429 with a json of its own is a 429.** `{"error_code":
  "rate_limit_exceeded"}` with `Retry-After: 30`, the shape of many rate
  limiters, read as a denial of the BFF and ended the session at the first
  429. Now any 429 is `auth_rate_limited`, whatever its body: retried after
  its `Retry-After` and counted with the other 429s. The code it brought stays
  in the log when it brought no text, and a login denied that way is an ERROR,
  not a denial of the BFF. In 7.29.3 (gui_agent 1.1.8, gui_treedb 1.0.6), where
  any 429 with a json ended the session; 1.3.2 left this case out.
- **BREAKING, both: a `Retry-After` is a delay whatever its number of
  digits.** Ten digits on a 429 ended the session while eleven were ignored
  and retried at 5 s, and twelve digits that said 30 seconds were ignored too.
  Now the value decides, not the count: `000000000030` is 30 seconds, and any
  delay past 5 minutes ends the session on a 429 and waits 5 minutes on any
  other failure. A delay no number holds is the longest one that does, so a kw
  stays plain json. In gui_agent 1.3.2, gui_treedb 1.1.8.
- **Both: the two-digit year of an rfc850-date follows RFC 9110 in both
  ways.** It is the latest year with those digits that is not more than 50
  years ahead, to the second, the rule the BFF reads it with: on 2026-10-31
  `06-Nov-76` is 1976 (2076 is six days too far), and in 2060 `05` is 2105,
  not 2005. In gui_agent 1.3.2, gui_treedb 1.1.8.
- **BREAKING, gui_agent: an identity the control center refuses again is
  said in one language.** The form said *"Error de inicio de sesión:
  Authentication required"*: the comment of the control center, or a text
  translated once, inside a translated sentence, in the language of that
  moment. Now the form shows the key `authentication required`, which a
  language switch translates, and the comment goes to the log as a WARNING. In
  7.29.3 (gui_agent 1.1.8).
- **gui_agent: a failed logout is a WARNING, as in gui_treedb.** It was an
  ERROR. The peer did it and no contract of the app is broken, the rule of a
  protocol decoder, whatever the failure: refused, a 5xx, a body that is not
  json, no answer. In 7.29.3 (gui_agent 1.1.8).
- **Both: a logout that settles with the form up gives the form back.** A
  logout that waited for a login left the form busy for ever in gui_agent;
  in gui_treedb its `EV_LOGOUT_DONE` landed in `ST_LOGGED_OUT`, which did not
  declare it (*"Event NOT DEFINED"*). The app handles it there with the action
  of `ST_SESSION`, which also says when the server did not end the session.
  `EV_LOGOUT_DONE` carries `login_follows`: with a login that waited for the
  logout going out next, the form stays busy, and that login answers it. In
  gui_agent 1.3.1, gui_treedb 1.1.7.
- **BREAKING, gui_agent: the form the failed open of the link brings back
  takes a login.** `C_APP` brings the form back with *"cannot connect -
  reconnecting"* when the first open of the link fails after the login was
  accepted, and a submit there was *"Event NOT DEFINED in state: ST_LOGIN,
  EV_DO_LOGIN"*, with the form busy for ever. Now it replaces the session: the
  logout goes first, so none is left open on the server, the login when it
  settles, with the form busy across the two. In 7.29.3 (gui_agent 1.1.8).
- **gui_agent: the link opening at last takes that form away.** Nobody did:
  the shell was built under it, and the form stayed on top until a reload. It
  stays only while a login handed in there is replacing the session, and a
  second failed open does not repaint it then. In 7.29.3 (gui_agent 1.1.8).
- **gui_agent: a session denied before the link ever opened stops the
  link.** Only one with the shell up did, so the link went on retrying with no
  session. In 7.29.3 (gui_agent 1.1.8).
- **gui_agent: a link of the Monitor refused twice stops hearing at once.**
  It went to `ST_IDLE` still subscribed, and the drop comes a turn later: a
  cookie refresh in between, or the close of the socket of a transport that
  never reached a session (an `EV_ON_OPEN_ERROR`, seen through the real
  `C_IEVENT_CLI`), was *"Event NOT DEFINED"*. In 7.29.3 (gui_agent 1.1.8).
- **gui_treedb: the refresh timer of a login starts when its token has come.**
  Until then the session is not published and the app is not in it, so with a
  short token (`expires_in` of 20 s or less) and a slow `/auth/token`, a
  refresh out in between answered to nobody (*"Event NOT DEFINED"*). In 7.29.3
  (gui_treedb 1.0.6).
- **Both: what the form says of an empty field changes language.** It was a
  text, not a composer, so the toggle of the card left it in the old language.
  In 7.29.3 (gui_agent 1.1.8, gui_treedb 1.0.6).
- **gui_treedb: the note of a connection adds no English of ours.** A refusal
  with no comment said *"(identity rejected)"* after a translated sentence that
  says it, and a close with no reason said *"(code 1006)"*: the first is gone,
  and the word `code` is a key in en and es. In 7.29.3 (gui_treedb 1.0.6).
- **Tests.** Each case above has one, red before its fix, and each mutant
  tried by hand on this code goes red: gui_agent 479 -> 547 tests, gui_treedb
  209 -> 272. The login form runs for real in jsdom (`login.test.js`; gui_agent gains `jsdom`
  as a dev dependency), the form with the real login service in
  `login_form.wiring.test.js`, and an identity refused through the real
  `C_IEVENT_CLI` over a socket double in `real_transport.wiring.test.js`.

## gui_agent 1.3.2, gui_treedb 1.1.8 (2026-10-31)

- **Both: one refresh in flight at a time.** A refresh asked for
  (`EV_DO_REFRESH`, which the app sends on an identity NAK), the refresh
  timer, or in gui_treedb a wake-up with the refresh overdue, sent a second
  `/auth/refresh` while the first was in flight. Both carried the same
  refresh token, and an IdP that revokes a refresh token used twice ended
  the session at the second with `session_expired`. Now a refresh asked for
  while one of the session is in flight sends nothing, logs an INFO, and
  that refresh answers it; the timer is disarmed while a refresh is out. In
  7.29.3 (gui_agent 1.1.8, gui_treedb 1.0.6).
- **Both: a 429 is a 429, whatever its body.** A 429 of a proxy, with no BFF
  json, was `auth_bad_response`: an ERROR, counted as an answer that is not
  the BFF's json, and waited out with its `Retry-After`, up to 5 minutes per
  retry. Now any 429 without an `error_code` is `auth_rate_limited`, like
  the BFF's own: a WARNING, retried after its `Retry-After`, and counted
  with the other 429s (the fifth, or one whose `Retry-After` passes 5
  minutes, ends the session). A login answered with a 429 is denied with
  `auth_rate_limited`. In gui_agent 1.3.0+, gui_treedb 1.1.6+.
- **Both: `Retry-After` is read as RFC 9110 says, by the rule of the SDK's
  BFF.** It was read with `Date.parse`, which takes `-5`, `3.5`, ISO dates
  and impossible dates, and reads an asctime date in the browser's zone.
  Now it is delay-seconds of 1 to 10 digits, or an HTTP-date in its three
  forms (IMF-fixdate, rfc850-date with a two-digit year within 50 years,
  asctime-date), case-sensitive and in GMT; the date must exist, its time
  run from 00:00:00 to 23:59:60, and its day name be that of the date.
  Anything else is ignored, and the WARNING says *"(unreadable, ignored)"*.
  In gui_agent 1.3.0+, gui_treedb 1.1.6+.
- **Both: a logout asked for while the login is in flight waits for the
  login.** `EV_DO_LOGOUT` was not declared in `ST_WAIT_TOKEN` (*"Event NOT
  DEFINED"*), and a logout sent at once could be answered before the login,
  whose `Set-Cookie` would then leave a session nobody ends. Now it is held
  and goes out when the login (or the restore on load) settles, whatever
  its answer; its `EV_LOGOUT_DONE` is the answer, and a login asked for
  after it drops it. In gui_agent 1.3.1, gui_treedb 1.1.7 (7.29.3 declared
  it).
- **Both: a logout the server did not end says so.** A logout the BFF
  refused (a 403 because `allowed_origin` does not name this origin, as
  behind a dev proxy), failed (5xx) or never answered closed the session
  here and showed the login form as if all was done, while the cookies
  stayed and a reload restored the session. The local session still ends;
  `EV_LOGOUT_DONE` carries `ended_on_server`, `error_code` and `error`, and
  the login form says *"You are logged out of this page, but the server did
  not end the session: reloading the page may open it again (<cause>)"*.
  New key `logout not ended on the server` in en and es. In 7.29.3
  (gui_agent 1.1.8, gui_treedb 1.0.6).
- **Both: the messages of the login form change language.** *"Login
  failed: <cause>"* and the logout message are composed again on the login
  screen's language toggle; gui_treedb's login form takes composed messages
  now, as gui_agent's did. A composed message stayed in the language it was
  painted in. In 7.29.3 (gui_agent 1.1.8, gui_treedb 1.0.6).
- **gui_agent: the Monitor link drops only the transport refused twice.**
  The drop after a second identity refusal is posted, and a new link asked
  for before it landed made it land in `ST_FETCHING` or `ST_LINKED`
  (*"Event NOT DEFINED"*). Now `EV_DROP_LINK` names its transport, is
  declared in every state, and closes only that transport if it is still
  the link's. In 7.29.3 (gui_agent 1.1.8).
- **gui_agent: the trace of the Monitor's token request shows its number.**
  It travelled as `token_req`, a name the trace masks because it holds
  "token"; it is `fetch_seq` now, and only `access_token` is masked. In
  gui_agent 1.3.1.
- **gui_treedb: a connection refused again during a logout is not
  rejected.** The second-NAK reject ran before the "no session to refresh"
  guard, so during a logout it rejected the connection with an ERROR that
  blamed the backend; the guard comes first now. A missing `treedb_login`
  service is an ERROR, and no longer leaves the refresh dedupe set for good
  with no log. In gui_treedb 1.1.7.
- **Tests: the catalog reader of `c_auth_bff.h` fails on any line it cannot
  read.** It skipped, with no error, lines indented 5 or 8 blanks, lines
  with no blank after the `*`, and CRLF lines. Now every line of the block
  must be a blank line, a rule, a heading, a code line, or a continuation
  that starts in the column of the meaning above it; anything else throws
  and names the line. Tests only.

## gui_agent 1.3.1, gui_treedb 1.1.7 (2026-10-30)

- **Both: a logout in flight is a state of its own, and only its own answer
  ends the session.** While the BFF answered `/auth/logout`, the login
  service stayed in `ST_LOGIN`: a refresh asked for then still went out and
  re-armed its retries, and if the BFF denied it and the user logged in
  again, the late `EV_LOGOUT_DONE` carried no session. It closed the new
  session, or raised *"Event NOT DEFINED in state: ..., ST_WAIT_TOKEN,
  EV_LOGOUT_DONE"* while the new login was in flight, and its `Set-Cookie`
  could clear the new session's cookies. Now `EV_DO_LOGOUT` moves to
  `ST_LOGGING_OUT`, where no refresh leaves (one asked for is refused out
  loud) and a wake-up refreshes nothing. A login asked for meanwhile waits
  until the logout settles, so the cookies the logout clears are cleared
  before the new ones are written. A second logout sends nothing.
  `EV_LOGOUT_DONE` carries the session of its logout and is dropped when
  that session is gone. An identity NAK during the logout asks for no
  refresh (an INFO). In 7.29.3 (gui_agent 1.1.8, gui_treedb 1.0.6) and in
  gui_agent 1.3.0, gui_treedb 1.1.6.
- **Both: a 429 to the refresh honours `Retry-After` and is no longer
  retried for ever.** A 429 was retried every 60 s once the backoff topped
  out, with a WARNING each time and nothing shown, whatever its
  `Retry-After` said. Now a retried refresh waits for the answer's
  `Retry-After` (seconds or an HTTP-date) when it is longer than the
  backoff, up to 5 minutes. A 429 whose `Retry-After` is longer, or the
  fifth 429 since the last refresh that landed (about 75 s without the
  header), ends the session with `auth_rate_limited` on the login form. An
  unreadable `Retry-After` is named in the WARNING and ignored. A browser
  reads the header from a BFF on another origin only when the BFF sends
  `Access-Control-Expose-Headers: Retry-After` (the SDK's `auth_bff` does,
  after 7.29.3). In gui_agent 1.3.0 and gui_treedb 1.1.6; in 7.29.3 a 429
  ended the session at once.
- **gui_agent: the monitor link takes only the answer of the last token it
  asked for.** `/auth/token` carried no request identity: a token of a link
  dropped before it came (the session ended, another agent was picked)
  opened the next link, and a renewal answered late replaced a newer one.
  The token was also written in the fetch callback, outside the FSM. Now
  each request carries a number moved by every request, connect and
  disconnect, a stale answer is dropped with an INFO, and the token travels
  in `EV_TOKEN_FETCHED` as `access_token`, which the trace masks, and the
  action stores it. In 7.29.3.
- **Both: the count of answers that are not the BFF's json says what it
  counts.** The fifth such answer *since the last refresh that landed* ends
  the session; answers of another kind in between (a 5xx, no answer) do not
  start the count over. The comments and READMEs said "in a row". A test
  pins it. Docs and tests.
- **Both: the test of the `error_code` catalog reads every code line of
  `c_auth_bff.h`.** Its regular expression missed a code with a digit
  (`oauth2_failed`) and a tab after the status. It reads the catalog block
  line by line and fails on a code line it cannot read; a test adds a code
  with a digit to the real header and sees the copy no longer match. The
  wiring tests of both apps take the log back from the developer-window sink
  the app arms, so their *"NOT DEFINED"* checks see the lines logged after
  the app is built. Tests only.
- **gui_treedb: a comment line of 125 characters is wrapped.**

## gui_agent 1.3.0, gui_treedb 1.1.6 + gobj-ui ^7.29.8 (2026-10-30)

- **Both: the test of the `error_code` catalog reads each code once**, as a
  code can be listed once per status it is answered with
  (`token_too_large` is a 500 and a 400). Tests only.
- **Both: an answer to the refresh that is not the BFF's json ends the
  session at the fifth since the last refresh that landed, with
  `auth_bad_response` on the login form.** The login page of a proxy (a 401 in HTML) or a 200 `{}` never
  changes, and it was retried for ever: one request every 60 s once the
  backoff topped out, an ERROR each, the session hanging and nothing shown
  to the user. Now the fifth such answer since the last refresh that landed
  (after about 75 s of backoff) ends the session as a denial does, with the
  translated `auth_bad_response`. A refresh that lands starts the count
  over. A 200 page in HTML was already retried for ever in 7.29.3 (gui_agent
  1.1.8, gui_treedb 1.0.6); a 4xx page and a 200 json that is not the BFF's,
  in gui_agent 1.2.9 and gui_treedb 1.1.5.
- **Both: a refresh the BFF answers with an `error_code` is retried or ends
  the session by what the code means, not only by its status.** A
  `429 auth_rate_limited` passes with time and ended the session; it is now
  retried with the backoff, as an outage is. `500 token_too_large`,
  `502 auth_unexpected_error`, `500 auth_config_error` and
  `500 internal_error` come back on every retry and were retried for ever;
  they now end the session with their message. Any other code keeps the rule
  of its status (a 4xx ends the session, a 5xx is retried). In 7.29.3.
- **Both: the answer of a request made for an earlier session is dropped.**
  A refresh in flight while the user logged out and in again was denied
  after the new login went out: it moved the login service to `ST_LOGOUT`,
  the app showed the denial, and the answer of the new login raised
  *"Event NOT DEFINED in state: ..., ST_LOGOUT, EV_LOGIN_ACCEPTED"*. Every
  request now carries the session it was made for (a counter moved by each
  login, logout and denial), every answer of the BFF is declared in every
  state, and its action drops it when the session moved on (an INFO) and
  changes the state itself otherwise. In gui_treedb this also keeps the
  `/auth/token` of the old session from replacing the token of the new
  one. In 7.29.3.
- **Both: the published `EV_REFRESH_FAILED` carries the `error_code`**, and
  the app's warning names it. Only the English `error` reached the app. In
  7.29.3.
- **Both: comments say what the code does.** `post_bff()` no longer returns
  a `transient` field nobody read (its comment said a 4xx was a denial);
  the comments of `EV_DO_REFRESH`, `ac_refresh_failed()` and the app's
  refresh handler name every outcome, not only "5xx / network". The READMEs
  say the new rules. 13 of the 14 new tests of each yuno fail on the code
  before this change (the 14th checks that a refresh that lands starts the
  count over); gui_agent 399 tests, gui_treedb 132.

## gui_agent 1.2.9, gui_treedb 1.1.5 + gobj-ui ^7.29.7, gobj-js ^7.29.4 (2026-10-30)

- **Both: a refresh answered with something that is not the BFF's json is
  `auth_bad_response`, an ERROR, and the session is kept and retried.** A
  200 json with neither `success` nor `error_code`, or a 4xx with no
  `error_code` (a page in HTML, a json of a proxy), ended the session as
  `refresh_denied` (as `http_<status>` in gui_agent 1.1.8), logged as INFO;
  a 200 page in HTML was retried as a WARNING. The same answers at the login
  are `auth_bad_response` and an ERROR. Every error the BFF answers carries
  its `error_code`, so such an answer comes from a gateway or a proxy and
  says nothing about the user: it is now an `EV_REFRESH_FAILED`, retried
  with the backoff of a failure of the transport (5 s to 60 s), with the
  shell, the links and the open views kept. Only a denial the BFF gives with
  its `error_code` (a 4xx) ends the session. The refresh names its failure
  as the login does (`bff_error_code()`): a failure of the transport is a
  WARNING, an answer that is not the BFF's an ERROR. `refresh_denied` is no
  longer produced and leaves `AUTH_ERROR_I18N_KEYS` and the locales. In
  7.29.3 (gui_agent 1.1.8, gui_treedb 1.0.6) and in gui_agent 1.2.8,
  gui_treedb 1.1.4.
- **Both: the test of the `error_code` catalog is skipped with its reason
  when `c_auth_bff.h` is not there**, so a checkout of yunos-js alone
  reports it as skipped and `--reporter=verbose` says why; it only warned on
  stderr. The READMEs say how to run it inside yunetas. Tests and docs only;
  in gui_agent 1.2.8 and gui_treedb 1.1.4.
- **gui_agent: `scripts/qa.mjs` and `scripts/overflow.mjs` read only
  `QA_USER` and `QA_PASS`, the environment wins over `~/.yuneta/.qa-creds`,
  and the user and the password come from one place.** `QA_PASS` is taken
  only with `QA_USER` in the environment too; otherwise the password is the
  one the keyring holds for the user, looked up by that user. A password in
  the environment with no user there is refused, naming both keys. QA
  scripts only, not shipped; in gui_agent 1.2.8.
- **The older entries describe their examples without ids**: gui_agent
  0.14.0, 0.22.62, 0.29.100 to 0.29.108 and 0.29.113 to 1.1.4 say what was
  checked (a database yuno, a gate, a load scenario, the ramdisk of 1.0.9)
  with no specific name or figure. Docs only.

## gui_agent 1.2.8, gui_treedb 1.1.4 + gobj-ui ^7.29.6 (2026-10-30)

- **Both: a login answered with something that is not the BFF's json is
  `auth_bad_response`, translated, and an ERROR in the log.** An empty 200,
  a 200 in HTML, a body cut halfway, a json without `success` or
  `error_code`, or a 4xx page of a proxy came out as `http_<status>`, shown
  as *"HTTP 200"* in English, and gui_agent did not log it. A 5xx with no
  `error_code` stays `auth_service_unavailable`. The log level now says who
  answered, the same in both yunos: a denial the BFF gives with its
  `error_code` is INFO (the BFF logged the cause), and every other failure
  (no answer, no answer in time, a gateway, an answer that is not the
  BFF's) is an ERROR. gui_treedb gave INFO to a deadline that expired in
  the body and ERROR to one that expired in the headers. New key
  `auth_bad_response` in en and es. In 7.29.3 (gui_agent 1.1.8, gui_treedb
  1.0.6) and in gui_agent 1.2.7, gui_treedb 1.1.3.
- **Both: the test of the error_code catalog reads `c_auth_bff.h`.** In a
  checkout inside the SDK it reads the catalog from
  `kernel/c/root-linux/src/c_auth_bff.h`, fails when its copy differs, and
  checks the codes of the header against `AUTH_ERROR_I18N_KEYS`; checked out
  alone it uses the copy and says so. The copy was the only list read, so a
  code added to the header passed unseen. Tests only; in gui_agent 1.2.7 and
  gui_treedb 1.1.3.
- **gui_agent: the README and `conf/deploy.js` say how the BFF's cookie
  reaches the control center.** A cookie is not scoped by port, so it
  travels to both ports of the host; the BFF writes `Domain` only when its
  `cookie_domain` matches the request's `Host`. They said the BFF set
  `Domain=<host>`. Docs and comments only; in 7.29.3.
- **gui_agent: `scripts/qa.mjs` and `scripts/overflow.mjs` take the user and
  the password as `QA_USER` and `QA_PASS`**, from the environment or (the
  user) `~/.yuneta/.qa-creds`. `overflow.mjs` also reads the password from
  the environment, as `qa.mjs` does, and fails naming the user when there
  is none. QA scripts only, not shipped; in 7.29.3.
- **gui_agent: the monitor test of the links read from the configs uses a
  generic relay, store and sender** with their own ports. Tests only.
- **The entries of gui_agent 1.2.4 and 1.2.5 describe their examples
  without ids**, and every entry says what its version changed. Docs only.

## gui_agent 1.2.7, gui_treedb 1.1.3 + gobj-ui ^7.29.5, gobj-js ^7.29.3 (2026-10-30)

- **gui_agent: the deadline of a call to the auth BFF covers the body of the
  answer, not only its headers.** It was cleared when the headers came, so
  the `resp.json()` of the restore on load, of `/auth/login` and of
  `/auth/logout` had none: a BFF or a proxy that sent the headers and half a
  body and went silent left the load, the login or the logout waiting for
  ever. The helper now reads the body inside the 15 s and answers one shape
  (`ok`, `status`, `data`, `transient`, `timed_out`), as gui_treedb's: a
  body that does not come is `auth_timeout` at the login, a retry of the
  refresh, `EV_RESTORE_FAILED` on load and `EV_LOGOUT_DONE` at the logout. A
  login answered by a gateway with a 5xx and no json is
  `auth_service_unavailable`, translated, no longer `http_502`. In gui_agent
  1.2.6 (at the yunetas 7.29.3 pin these calls had no deadline at all).
- **gui_agent: the Monitor's `/auth/token` has that deadline too.** It was a
  `fetch` with no `AbortController`, so with a silent BFF the monitor link
  stayed in `ST_FETCHING` and the view never said why; now it fails as
  "monitor token unreachable" after 15 s. In 7.29.3 and gui_agent 1.2.6.
- **Both: every `error_code` of the BFF's catalog is said in the language of
  the app.** `missing_refresh_token` (a refresh with no cookie left: a laptop
  that slept past `refresh_expires_in`, or a logout in another tab) showed
  *"Missing refresh_token cookie"* in English, and so did the other codes of
  `c_auth_bff.h` that were not in `AUTH_ERROR_I18N_KEYS`
  (`method_not_allowed`, `missing_body`, `missing_params`,
  `redirect_uri_not_allowed`, `origin_not_allowed`, `missing_access_token`,
  `unknown_endpoint`, `internal_error`); they are in the list and in en and
  es, and a test holds the list to the catalog. In gui_agent a refresh
  denied with no `error_code` is `refresh_denied`, as in gui_treedb (it said
  *"Refresh denied"* in English). In gui_agent 1.2.6 and gui_treedb 1.1.2,
  which brought the translation of a denial.
- **gui_treedb: a login whose body does not come in time is `auth_timeout`**,
  translated, not `http_200`, and a `/auth/token` whose body does not come
  is logged as no answer, not as a BFF without `expose_access_token`. In
  7.29.3 and gui_treedb 1.1.2.
- **The examples use generic ids**: `db_history^7301`/`7302`,
  `gate_a`/`gate_b` with the role label `gate`, `events_a`/`events_b`,
  `db_events`, ports 7601-7603/7501, nodes `node-a`/`node-b`, the ramdisk
  `/mnt/ramdisk`.

## gui_agent 1.2.6, gui_treedb 1.1.2 (2026-10-30)

- **gui_agent: every call to the auth BFF has a deadline.** `/auth/login`,
  `/auth/refresh` (the restore on load and the live refresh) and
  `/auth/logout` had none, so each waited for ever on a silent BFF, and a
  refresh that never resolved let the session drift to expiry. They go
  through one helper with 15 s, as gui_treedb's. A failed restore on load is
  an event of the login FSM, no longer a state change inside the fetch
  callback.
- **gui_treedb: `/auth/token` has a deadline, and a login the BFF does not
  answer in time says `auth_timeout`.** A silent `/auth/token` held the login
  in `ST_WAIT_TOKEN` for as long as the BFF stayed silent. A refresh denied
  with no `error_code` is `refresh_denied`.
- **Both: a denial of the login or of the session says its `error_code` in
  the language of the app** (`t(error_code)` for the codes of
  `AUTH_ERROR_I18N_KEYS`), not the BFF's English `error` text, which the
  BFF's contract keeps as a developer fallback. gui_agent gets the 12 codes
  in en and es, gui_treedb `token_too_large`.
- **gui_agent: the scenario examples use a neutral load generator**
  (`set-clients`, `set-streams`, `set-interval`, `pause-load`,
  `resume-load`, `gen2`..`gen5`, a switch of 100 clients).
- Both on gobj-ui `^7.29.4`.

## gui_agent 1.2.5, gui_treedb 1.1.1 (2026-10-30)

- **Both yunos on gobj-ui `^7.29.3` and gobj-js `^7.29.2`**, with
  `package.json` and `package-lock.json` raised together: the lockfiles had
  kept gobj-ui 7.28.1, so a local build bundled the older library. Tests:
  gui_agent 360, gui_treedb 99.
- **`README-KEYCLOAK.md` is a design note**: how the two SPAs log in through
  their auth BFF, the `/auth/token` exception for backends on other hosts,
  and the Keycloak client settings with the reason for each. It said that
  the SPAs used the PKCE redirect flow, which they no longer do, and that
  Direct access grants must be off, which breaks `/auth/login`.
- **Comments and docs are in English and point at public documents.** The
  comments of `c_agent_treedb_view.js`, `c_nodes.js` and `c_stats_nodes.js`
  are in English; the notes of `gui_treedb`'s `main.js`, `conf/deploy.js`
  and `locales.js` and the `gui_agent` console point at public documents;
  the CSP comment of `gui_treedb/index.html` names only files that exist;
  the yuno ids of this CHANGELOG and the scenario examples of the gui_agent
  README are generic. No code change.

## gui_agent 1.2.4 (2026-10-30)

- **`scripts/qa.mjs`: a check whose setting is not set fails before it opens
  anything, naming the setting.** Seven checks of the held scenario failed
  with *"no card"* or *"no control"* when `QA_HELD_SCENARIO` was not set. The
  gates of `--check queues` and `--check focus` (`QA_QUEUE_GATES`), the
  number of generators and the node codes of `--check switches`
  (`QA_SWITCH_COUNT`, `QA_NODE_CODES`) are settings now too, with no default:
  they depend on the installation the check runs against.
- **`scripts/qa.mjs`: that failure comes before the browser is launched.** It
  came after the sign in, so a run that could not do what it was asked still
  opened the plane and signed in. Now nothing is opened, and an unknown check
  is refused the same way. The two topics of `--check schemaback` are a
  setting with no default (`QA_SCHEMA_TOPICS`, two items); `QA_PERM_OFF` and
  `QA_PERM_ON` are read from `~/.yuneta/.qa-creds` as the other settings are
  (they were read from the environment only), and `--check permlive` needs
  them; a list with no item that is not empty (`,`) is not set.
- **The examples and tests of gui_agent use generic names**: the stress
  topology of the README and the monitor's tests use a generic load
  generator, gates, nodes and ports; the placeholder of a role's scope reads
  `scenario_id=load-test`.
- **Each entry of this CHANGELOG says what its version changed.**

## gui_agent 1.2.3 (2026-10-30)

- **The examples use generic names.** The placeholder of a role's scope
  reads a generic scenario id, the comments and tests of both yunos use
  generic names, and the README of each yuno lists all four shapes the
  controls test cannot see (it named only one of them).
- **`scripts/qa.mjs` keeps the ids of the installation out of the repo**: the
  node, yuno, treedb, scenario and role each check opens, and the playwright
  checkout, come from the environment or `~/.yuneta/.qa-creds`. A check whose
  id is not set fails, naming it.

## gui_agent 1.2.2, gui_treedb 1.1.0 (2026-10-29)

- **`src/controls_named.test.js` reads an upper-case tag, a tag written in
  pieces, and a const shadowed in a block**. Three shapes
  got past it, and its header did not say so:
    - a createElement2 spec with an upper-case tag (`["BUTTON", attrs]`) was
      dropped, although `createElement2()` makes a button of it and
      `document.createElement("BUTTON")` was already read. The tag of a
      spec is now read in lower case, as the DOM reads it;
    - a tag written as a `+` of texts (`"but" + "ton"`), in place or in a
      const, was not read. It is now read as one text, in the spec, in html
      and in `document.createElement()`;
    - a name was looked up by function, not by block, so a const shadowed in
      a block was read as the first one of the function: the element was
      checked as another tag, or not checked. A name is now the one of the
      nearest block that declares it, and a `v.title = ...` counts only for
      the `v` it writes.

  Each shape has a case in the test's self-check, red on 1.2.1 / 1.0.9. The
  scan reads the same 618 (gui_agent) and 274 (gui_treedb) elements as before,
  and finds nothing new. What it still cannot read is in the header and in
  both READMEs: a tag that is a parameter, a `let` or a `var`, a destructured
  const, a property, an import, a branch or a call. The READMEs had lost "an
  import" and "a call" from that list, and the 1.2.1 / 1.0.9 entry below lost
  "an import". The upper-case tag and the tag in pieces are gaps since the
  test came in, gui_agent 1.1.8 / gui_treedb 1.0.6 (in yunetas 7.29.3); the
  shadowed const came with the const reading of 1.2.0 / 1.0.8 (not in a
  yunetas release). None hides a control of either app.

## gui_agent 1.2.1, gui_treedb 1.0.9 (2026-10-29)

- **`src/controls_named.test.js` reads a tag held in a const**: it read an
  element only when its tag was written as a string, so `[TAG, {type:
  "button"}]`, `"<" + TAG + ">"` in html and `document.createElement(TAG)`
  passed with no name, and its header did not say so. A tag that is a const of
  the file given a text is now read like the attrs are, with a case in the
  test's self-check (red on 1.2.0 / 1.0.8); a tag it still cannot read -- a
  parameter, a `let`, a property, a branch, a call -- skips the whole element,
  and the header and the README now list it. No control of either app was
  built that way, so the scan finds nothing new. The gap is in gui_agent 1.2.0
  / gui_treedb 1.0.8 (unreleased in yunetas); the test has no tag read but a
  literal since yunetas 7.29.3.

## gui_agent 1.2.0, gui_treedb 1.0.8 (2026-10-29)

- **`src/controls_named.test.js` sees the names it claimed to see**: a name
  written as a template with no `${}` (`` title: `Refresh` ``), a `+` of
  texts, a branch of `?:` / `||`, or a const given one, passed as data; a
  `document.createElement()` was only asked to HAVE a `title` and an
  `aria-label`, never what they were (`$b.title = "Save"` passed); and attrs
  in a const of the module, of an outer function, in a spread or returned by a
  helper of the module were not read at all. Each shape is now read and held
  to the rule, with a case in the test's self-check (red on 1.1.9 / 1.0.7),
  and the header lists exactly what it reads and what it cannot see. The test
  has been there since gui_agent 1.1.8 / gui_treedb 1.0.6, in yunetas 7.29.3.
- **The checkboxes made with `createElement()` carry their i18n keys**: the
  node and *open all shown* boxes of gui_agent's Stats, and the browse,
  *browse everything on screen* and picker boxes of gui_treedb, were named
  with `t()` and no `data-i18n-title` / `data-i18n-aria-label`. Every one
  of their tables builds them again on `EV_LANGUAGE_CHANGED`, so none was
  seen in the old language; with the key, `refresh_language()` reaches them
  as it reaches every other control (in yunetas 7.29.3 and older).
- **A key read through a value nobody follows is listed, and a new one
  fails**: `src/i18n_keys_seen.test.js` starts from the keys the
  locales HAVE, so a key handed to `t()` by a variable and in NO locale was
  seen by no check and rendered as the raw key. A new
  `src/i18n_key_reads.test.js` in each app asks the prebuild's reader for
  every place a key is read (`t()`, an `i18n` / `data-i18n*` value) whose
  value it cannot follow and that is not marked (73 in gui_agent, 21 in
  gui_treedb), and holds them in a list that may only shrink: a new such read
  fails until it is marked with the published list of its keys (which the
  locales are then asked for) or as data. What stays invisible: a new value
  reaching a read of that list, or a value at run time outside the list its
  marker names.

## gui_agent 1.1.9, gui_treedb 1.0.7 (2026-10-29)

- **Three checkboxes of gui_agent have their `title`**: the row and
  *select all* boxes of Nodes and the row box of Stats had only an
  `aria-label`. Their `<input` is written in two string pieces, and the
  check of 1.1.8 read each piece alone (in yunetas 7.29.3).
- **The Display mode and Navigation buttons of gui_agent's preferences have
  a name again**: 1.1.8 named every segment button from an option's `name`,
  and those two segments had none, so each button was named "" and carried
  the key `undefined` (in yunetas 7.29.3).
- **gui_treedb's header filters keep their name**: the Keys picker's filter
  had none at all, and a card's lost theirs each time its columns were built
  again -- page 2 of a Rows card (autoColumns), a Live card seeded by its
  first record, the picker on a language change. Every table of the tranger
  view now names its filters after each build of its columns
  (`columnsLoaded`), through `keep_header_filters_named()`; checked by a new
  jsdom test with the real Tabulator (in 7.29.3).
- **Nine keys of gui_agent were invisible to `validate-locales`**:
  `english`/`spanish`, the history's two sort buttons, `give own scope`,
  `own scope of the permission`, `role id`, `realm` and `role scope` reached
  `t()` through a parameter of a helper, unmarked, so deleting them from a
  locale still built. The helpers' modules publish them
  (`PREF_SEGMENT_I18N_KEYS`, `HISTORY_SORT_I18N_KEYS`,
  `USERS_ROLE_FIELD_I18N_KEYS`) and the reads are marked. A new
  `src/i18n_keys_seen.test.js` in each app asks the prebuild's reader which
  keys it sees, and fails on a new one it does not; the keys nobody has made
  visible yet (180 in gui_agent, 79 in gui_treedb) are listed there, and the
  list may only shrink (in 7.29.3).
- **A checkbox wrapped in its label is named with the label's text**
  (WCAG label-in-name): in Spanish *Ámbito propio* was named "Dar a este
  permiso su propio ámbito...", and a role's *Rol deshabilitado* box was
  named *Deshabilitado* in both languages. The name now starts with, or is,
  the text beside the box (in 7.29.3).
- **`src/controls_named.test.js` reads more, and says what it reads**: a
  string `+` chain is read as one html string, attrs by `Object.assign()` or
  in a variable of the same function, `document.createElement()` of a
  control, a literal name (untranslated), and a `t(k1)` whose
  `data-i18n-*` names another key. Its header and the READMEs say it is a
  check of the source, not of the DOM, and list what it cannot see (what a
  widget or gobj-ui draws, an `<a>` used as a button).

## gui_agent 1.1.8, gui_treedb 1.0.6 (2026-10-29)

- **The *Own scope* box of a role's permission and the text beside it have
  two names** (gui_agent): both were *Own scope*. The box is `give own scope`
  ("Give this permission its own scope, not the role's"), the text `own scope
  of the permission` ("Own scope of this permission (JSON; empty:
  unscoped)") (since 1.1.7, in yunetas 7.29.2).
- **Every control of both apps carries a `title` AND an `aria-label`, and a
  name given with `t()` carries its key** (nine had an `aria-label`
  and no `title`; the sweep found more). gui_agent: the searches of Nodes
  and Stats, the console's command line, the shortkey inputs, now with
  their `title`; the Refresh buttons, the theme and language buttons of the
  preferences (each language named in the reader's own language), the two
  font-size readouts, *Add* of the shortkeys, the history's sort buttons,
  and the login form (user, password, *Sign in*, and the password toggle's
  `title`), which had none. gui_treedb: the From/To of the Rows options
  with their `title`, the `t`/`tm` axis and *Newest first* with their
  `aria-label`; the picker's search (no name at all), *Manage connections*
  and its service boxes; the connect and remove boxes of the connections
  (each connection, *Select all*, *Apply*, *Remove*, *Cancel*), the paste
  box and its *Import*, the hidden file input, the live-rows preference,
  the column chooser, the topic tabs and the same login form. The key-row
  Rows/Live/Delete, *Pause*/*Clear*, *Live topic*/*Rows topic* and the live
  dot had a `t()` name with no key, so a language change did not reach
  them; the buttons painted with their state now write the key with the
  text. A new `src/controls_named.test.js` in each app reads every control
  of the source and fails on one without its two names or its keys (all
  in yunetas 7.29.2).

## gui_agent 1.1.7 (2026-10-29)

- **A console paints only the answers to its own commands.** The link
  re-publishes every answer it gets, and the console took any answer without
  its markers as the answer to its command: C_APP's `my-permissions` (each
  session open and each `EV_PERMISSIONS_CHANGED`) and the live view's
  `watch-scenario` were painted in every open console. An answer now has to
  echo the console's `console_seq` (or be its help fetch); the special case
  for an unmarked `list-agents` is gone, covered by the rule (since 0.29.114 /
  1.0.0, in yunetas 7.29.1).
- **The switch of a scenario's yuno is disabled for a user who may not run
  the scenario**, its title saying so (`monitor control refused denied`): it
  was enabled, and a click sent a `run-scenario action=on|off` the control
  center refused. `control_refusal()` asks the permission first, so a click
  sent anyway is refused here too, with a warning. The switch stays, because
  it also shows whether the yuno is on (since 1.1.3, in 7.29.1).
- **The roles sheet keeps a permission's own EMPTY scope** (`parameters:
  {}`): each "more permissions" row has an *Own scope* checkbox. Not ticked,
  no `parameters` and the role's scope applies; ticked, the text is the
  scope, and empty is `{}`, unscoped -- how a role scoped on `scenario_id`
  grants `command-agent`. The sheet showed both as "" and read `{}` as the
  role's scope: the save was refused (*scope key not declared*) or wrote the
  narrower scope (since 0.29.116, in 7.29.1).
- **Against a control center older than `watch-scenario`, every node is
  watched through `command-agent` at once**: the refusal comes once per node,
  and only the first was asked again; the others showed *no answer* until the
  next renewal (in 7.29.1).
- **The brand of a viewer's shell goes to `/scenarios/list`**, not to
  `/commands/nodes`, which that shell does not have; `viewer_shell_config()`
  re-aims every toolbar route out of the viewer's workspaces (since
  0.29.114, in 7.29.1).
- The placeholders of the roles sheet carry `data-i18n-placeholder`, so they
  change language with the app (in 7.29.1).

## gui_treedb 1.0.5 (2026-10-27)

- **A period chosen in the Rows dialog blanks the -100 of a new card**, while
  `from rowid` still holds it (`drop_default_rowid()`, on
  `EV_PERIOD_CHANGED` and `EV_TIME_RANGE_TYPED`). A value the user changed
  is kept. It is decided once, at the first period: a -100 put back by hand
  after that stays, and "All" decides nothing. An open card being edited
  keeps its own value, which nobody can tell from one the user chose.

## gui_treedb 1.0.4 (2026-10-27)

- **The Rows dialog blanks its "rows and flags" fields with one click**
  (`Blank fields`, in the header of that card, `EV_BLANK_ROWS_FIELDS`). A new
  card fills `from rowid` with -100, and a search by period (a day, a week)
  then reads only the part of it inside those last 100 rows. The button
  empties from/to rowid and the two user-flag masks; the key regex and
  "newest first" stay as they are.

## gui_agent 1.1.6 (2026-10-25)

- **The rate of a link is written where it LEAVES its card**, beside the
  yuno that emits it, not halfway along the edge: with many edges running
  into a few gates the label in the middle belonged to nobody in
  particular. `layout_graph()` answers the start of each edge (`sx`, `sy`,
  `back` for one that leaves by the bottom).

## gui_treedb 1.0.3 + gobj-ui ^7.28.1 (2026-10-25)

- gobj-ui `^7.28.1` (a chart's Y axis as wide as its labels; gui_treedb
  draws no chart). Deployed on artgins.ytreedb.com, console clean.

## gui_agent 1.1.5 + gobj-ui ^7.28.1 (2026-10-25)

- gobj-ui `^7.28.1`: **the Y axis of the live charts is as wide as its
  labels**. uPlot's fixed 50px cut every value past five digits
  (`150,000` read `,0,000` in *Mensajes en cola* at 35,000 msg/s).

## gui_agent 1.1.4 (2026-10-25)

- **`view.node_labels` everywhere a node is named**, not only on the cards:
  the status line (the nodes the control center reaches), the
  memory tag of each node, the cards mode and the commands a confirmation
  lists; the full name in the title.
- **The series of a chart name the yuno by label, id and node**
  (`series_label()`): yunos that share a label -- the generators of a load
  scenario all carry one -- were lines of the same name.

## gui_agent 1.1.3 (2026-10-25)

- **A switch on the card of a yuno that carries one** (`switch: {on: [steps],
  off: [steps]}`, run by the control center as `run-scenario action=on|off
  scenario_yuno=<key>`, SDK 7.28.6). It shows ON while the yuno moves
  messages, and a click runs the other one at once, with no confirmation:
  one generator turned on or off by hand while the others go on. `on` only
  while the scenario runs; a switch run changes neither the state of the
  scenario nor its `max_run`, and `run_state_of_runs()` skips it.
- **`view.node_labels`**: the short name of a node on the cards, the full
  name in its title.

## gui_agent 1.1.2, gui_treedb 1.0.2 + gobj-js ^7.28.0, gobj-ui ^7.28.0 (2026-10-25)

- **`licenses.txt` beside the bundle** of both yunos, written at build time by gobj-ui
  7.28.0's `yunetaLicensesPlugin`: the license of every package with code in
  the bundle, with the Font Awesome attribution (CC BY 4.0) that minifying
  dropped. Served at `/licenses.txt`. gobj-js `^7.28.0` (`jwtDecode()` /
  `jwt2json()` removed, unused here) and gobj-ui `^7.28.0`.
  Deployed on artgins.ytreedb.com and artgins.yunetacontrol.com/.ovh,
  `licenses.txt` read back (68 packages), the load clean in the console.
- **`LICENSE` and `CONTRIBUTING.md`** (the repository had none): the MIT
  License (ArtGins 2024-2026), and `"license": "MIT"` in the `package.json`
  of both yunos. No yuno changes. `CONTRIBUTING.md` says how to contribute
  and asks for the CLA of the Yuneta projects.

## gui_treedb 1.0.1 (2026-10-25)

- `maplibre-gl` `^6.16.0` (no breaking change; gui_treedb takes only its
  CSS). Deployed on artgins.ytreedb.com, the entry bundle read back.

## gui_agent 1.1.1 (2026-10-25)

- **Every control of a scenario is off while a run of it is in flight in
  the control center.** `scenarios` answers that run as `run_in_flight`
  (SDK 7.28.4+), read with `stop_at`: a start of another console, or the
  stop of a `max_run`, now disables Start, Stop, Pause, Resume, Restart and
  Report, and the title says why (*"a run of this scenario is in flight in
  the control center"*, new key `monitor control refused in_flight`). The
  end of that run (`EV_SCENARIO_RUN_ENDED`) reads it again. Until now such
  a run was seen only when it ended, and a control sent meanwhile was
  refused by the control center. A control center older than 7.28.4 does
  not answer it, and nothing changes.

## gui_agent 1.1.0 (2026-10-25)

- **The time axis of every chart is the window chosen**, ending at the last
  row of the history (now while the charts follow, the end of the last run
  while they are held), with one point or many (`chart_x_window()`, the x
  scale's `range`). In a fresh session the axis read "abr 2027 ... abr
  2029" with a lone point at its left edge: given a single time, uPlot
  makes the span `86400 / ms`, one day in milliseconds, which in a chart of
  SECONDS is 86,400,000 s, about 2.7 years. It was so since the charts
  existed (1.0.6 set only the y range); it showed only until a second row
  came. Seen fixed at 1920 px: 14:13 ... 14:28 with the 15 min window, the
  point at the right edge.
- 1.1.0 and not 1.0.10: one digit per segment.

## gui_agent 1.0.9 (2026-10-25)

- **Memory and disk in the live view.** The simulators of a load scenario
  filled the ramdisk they wrote to with their queues and died in a loop for
  a day, and nothing on screen said so. Every yuno of SDK 7.28.4 sends, with
  its cpu (the `__yuno__` stats, the `cpu` kind of `watch-yuno-stats`), its
  resident memory, the memory still available on its node, and the free
  space of the FULLEST filesystem it writes to (`/yuneta` and the store of
  each of its `C_TRANGER`s). Now:
    - each card has a **Mem** row (RSS, MB) and a **Disk** row (% free of
      that filesystem; its path and size in the row's title), the Disk row
      in the warning colour under 20 % free and the danger colour under 10 %;
    - the memory still available on each NODE is in the status line, ONE tag
      per node (every yuno of a node reports the same figure: on every card
      it would be noise), warning under 20 %, danger under 10 %, with the
      node's total;
    - two more charts, **Memory, MB (RSS)** and **Disk, % free (fullest
      filesystem)** (0-100), per yuno, their series folded like the others.
  A yuno older than 7.28.4 sends none of it: "–", no colour, no point in the
  charts -- never a 0 that reads as an empty disk (`resources_of()`,
  `free_level()`). The cards are 48 px higher (196 with every row).
- **Five charts in a grid**, not a column: columns of at least 22rem, so the
  chart column beside the graph holds two side by side at 1920 px (messages
  | queue, cpu | memory, disk) and a phone stacks them. Replaces the
  three-in-a-row container query of 1.0.7.
- QA: `--check livelayout` at 1920 and 390 px against the deployed 7.28.3
  yunos ("–" everywhere, no colour); the new fields and their colours are
  checked by a wiring test that pushes them as `EV_YUNO_STATS`.

## gui_agent 1.0.8 (2026-10-25)

- **The action buttons of the live view fit the scenario's state.** Every
  button was enabled whatever the scenario was doing, so Start could be
  clicked on a running scenario and only the control center's answer said
  no. Now, with the state the control center reports (its runs, read on
  entering a session and again on every `EV_SCENARIO_RUN_ENDED`, and the
  control just answered here): **Start** only when stopped, **Pause** only
  when running, **Resume** only when paused, **Stop** when running or paused,
  **Restart** and **Report** in any state (`control_refused_by()`). All of
  them are off out of session, while a control of this view runs, and while
  the runs are being read. A disabled button's title says why (`monitor
  control refused offline|busy|reading|running|paused|stopped`, en and es);
  its aria-label still says what it does. A control that no longer fits when
  its dialog is confirmed is not sent, and an `EV_TEST_CONTROL` the state
  refuses is logged. A state not known (a run that failed half way, a
  scenario run from here before any control) refuses nothing.
- Not known, so not shown: a run IN FLIGHT of another console (or the stop
  of a max_run) -- the control center reports a run only when it ends, and
  it runs one at a time across every scenario -- so a control sent meanwhile
  is still refused by it ("a run is in flight, one at a time"). A user who
  may not run a scenario still sees no buttons at all (`run-scenarios`, as
  before).
- QA: `--check controlstate` reads the buttons of a scenario and checks
  them against its state, clicking none. Seen running: Start and
  Resume off, "No disponible: el escenario está en marcha".

## gui_agent 1.0.7 (2026-10-25)

- **The charts of the live view go BESIDE the graph.** The graph of a
  scenario takes its natural width (its columns of cards) and the charts
  are stacked in the column left at its right, so on a wide screen they are
  seen without scrolling past the whole graph, and the empty right half is
  used. Where the graph's width plus 24rem does not fit -- a phone, a
  tablet, a scenario of many columns -- they wrap under it as before. The
  flex line decides it, not a measure taken at run time, so it is the same
  in every language; three charts in a row only when their column is 66rem
  wide (a container query). The held note ("Scenario stopped: ...") heads
  that column.
- **The series of each chart are folded.** uPlot's legend (which yuno each
  line is, its value under the cursor, a click hides or shows a line) took
  more height than the plot with a dozen yunos. It is behind a **Series**
  toggle with the count (`EV_TOGGLE_SERIES`, `aria-expanded`), and when open
  it scrolls inside 12rem. New keys `monitor series` and `monitor series
  help` (en, es).
- QA: `scripts/qa.mjs --dist dist` checks a build that is not deployed
  against the live plane (the plane's files answered from the local
  `dist/`), `--viewport WxH` sets the window, and `--check livelayout` says
  where the charts are and opens and folds a chart's series. Run at 1920,
  1440 and 390 px on a load scenario.

## gui_agent 1.0.6 (2026-10-24)

- **A click on a card of the graph highlights it, the cards linked to it
  and their links** (`EV_FOCUS_YUNO`): the card gets a thick outline, its
  neighbours a thin one, its links are drawn over the others in the link
  colour with their rate in bold, and the other links fade. A click on it
  again, on the empty canvas, or Escape clears it; Enter on a card (they
  take the keyboard focus) does what a click does. The focus survives a
  repaint and a new layout, and is dropped with the scenario. QA:
  `--check focus`.

## gui_agent 1.0.5 (2026-10-24)

- **The queue of a gate is READ.** 1.0.4 watched the gates'
  `__output_side__` and sized their cards for a queue, but showed no value:
  that service answers per output gate (`{"output-qiogate-0":
  {"msgs_in_queue": 0, ...}}`), and the view only read a `msgs_in_queue` at
  the top. `queue_in_stats()` takes the top one, or the sum of the
  children's. Seen on the live view of a load scenario.

## gui_agent 1.0.4 (2026-10-24)

- **A gate's queue is watched where it is: `queue_service`.** A yuno of a
  scenario can name the service that holds its output queue -- a gate's
  queue towards its store is `__output_side__`, not its main service, which
  reports none. The view reads it with the yuno (`watch-yuno-stats
  ids=<id>,<id>:<queue_service>`, and `stats-yuno ... service=<queue_service>`
  when polling), shows it on the card from the start (the card is sized
  for it), paints a queue that is not empty in the warning colour, and
  draws every queue in a chart of its own, **Messages in queue**, between
  the message and the CPU charts. These are the queues to watch: a gate
  whose store does not keep up fills it. Needs controlcenter 7.27.21 (which
  accepts the key and adds the service to `watch-scenario`).

## gui_agent 1.0.3 (2026-10-24)

- **A card is as high as its rows.** Each row a card does not show takes 24
  px off its 148: no input for a yuno that only emits, no queue for a
  service that reports none -- most gates and stores, whose cards had an
  empty band at the bottom. Whether a service reports a queue is known at
  its first reading: the cards start without the row, and a card that
  learns it has one makes the graph lay out again, once, on the next turn
  (`EV_RELAYOUT`, posted, never in the middle of a paint). In a load
  scenario the gates and the store are 124 px high, the simulators 124
  (output and queue).

## gui_agent 1.0.2 (2026-10-24)

- **The card of a yuno that only emits is smaller.** A yuno that sends along
  a link and receives none -- a simulator, a generator -- had an *In* row
  that always read "-": its card has no input row now, and is 124 px high
  instead of 148 (`only_emitters()`; `layout_graph()` takes a height per
  card, `heights`, stacks a column with them and meets each card at its own
  middle). A column of simulators takes 24 px less per card. In a
  scenario with no links nobody is an emitter: the flow is not known.

## gui_agent 1.0.1 (2026-10-24)

- **A scenario's `max_run`** (SDK 7.27.17+): the seconds a start may run
  before the control center stops it. The editor validates it (an integer,
  0 to a week; *"max_run is the seconds a start may run..."*) and keeps it on
  save -- 1.0.0 dropped it, and a save from the console would have set it
  back to 0. While the scenario runs the status line says when it stops,
  *"stops at 18:45"* (`stop_at` of `scenarios`, read with the runs).
- **A run that ends anywhere is seen at once**: the control center publishes
  `EV_SCENARIO_RUN_ENDED`, the link subscribes to it and the live view reads
  the state and the stop again -- a scenario stopped by its max_run, or by
  another console, shows stopped (and its charts hold) without a reload.

## gui_agent 1.0.0, gui_treedb 1.0.0 (2026-10-24)

**One digit per segment** from here on, as the `yunetas` CLI: each segment is
0-9 and rolls over (x.y.9 -> x.(y+1).0). 0.29.116 and 0.17.172 had grown
unreadable. gui_treedb 1.0.0 is the code of 0.17.172 renumbered.

- **gui_agent: the controls follow the permissions without a reload.** The
  control center publishes `EV_PERMISSIONS_CHANGED` when a role changes or
  is given or taken (SDK 7.27.16); the link subscribes to it on the service
  `controlcenter` and re-publishes it, C_APP asks `my-permissions` again,
  and C_AGENT_CONFIG tells the views (`EV_CC_PERMISSIONS_CHANGED`): the
  live view builds its controls again and the list of scenarios is read
  again. A user who goes from watching to commanding the agents (or back)
  gets the other shell, built again. Up to 0.29.116 a role given to a user
  with the console open showed only after an F5.

## gui_agent 0.29.116 (2026-10-24)

- **Users has a Roles view**: `<tab>/roles` (a route; the *Users* / *Roles*
  buttons move it). Every role of the store with what it grants or denies
  and for what -- its scope, `only scenario_id=<id>` -- who
  holds it, its service, enabled or not, protected. Its **sheet** edits it:
  description, service, realm, the permission and *Deny*, the role's scope as
  text (`scenario_id=a,b`), more permissions each with its own scope, and
  *Role disabled*; *Create role*, *Save role*, *Delete role* (red, and off
  for a role with users or child roles, or a seed). The sheet lists what the
  service declares (`authzs`: each permission and the keys it may be scoped
  on) and refuses a scope on a key the permission does not declare, which
  C_AUTHZ would ignore. Written with `create-node` / `update-node` /
  `delete-node` of `roles` on `treedb_authzs`, every column the sheet edits
  and nothing else. Pure helpers in `users_helpers.js` (`role_grants`,
  `format_scope`, `parse_scope`, `role_problem`, `role_record`; keys in
  `ROLE_PROBLEM_I18N_KEYS`), tested; wiring tests of the view, the sheet,
  the save, the create and the delete.
- QA: `--check roles` (the view, a role's grants and sheet, a reload keeps
  the view) and `--check roleswrite` (creates, edits and deletes a `qa-tmp-*`
  role: the store is left as found). Both pass on artgins.yunetacontrol.com
  against the control center 1996, with `--check controlhelp` and
  `--check chartsheld`; the console has nothing of concern.

## gui_agent 0.29.115 (2026-10-24)

- **The controls of a scenario say what they do.** Their tooltip (title and
  aria-label) was their name again ("Start"); now it is a short sentence of
  what the button runs: *"Start the scenario: runs its start steps"*,
  *"Restart: stop, counters to zero, start again"* -- keys
  `monitor <control> help`, published in `C_AGENT_MONITOR_HELP_I18N_KEYS`
  and checked by `monitor_i18n_keys.test.js`. The name stays on the button.

## gui_agent 0.29.114 (2026-10-24)

A user who may see ONE scenario, and a link to it. Works with the control
center of SDK 7.27.14 (the commands below); with an older one everything is
offered and asked as before, with one warning each in the console.

- **The scenario is in the route**: `#/scenarios/live/<id>`. The list opens
  a scenario there, a link sent to somebody opens it (after the login, which
  keeps the hash), and the bare route is given the id of the one shown
  (replace), so the address bar can always be copied. A scenario of this
  browser or of the ticked yunos has no id: bare route. One that cannot be
  opened says *"The scenario could not be opened"* and why (not there, or
  not this user's).
- **The live view watches a saved scenario by name**:
  `watch-scenario scenario_id= node= [keys=] period=`, and the control center
  builds the agent's watch from the scenario it keeps -- a user with
  `read-scenarios` on it sees it live without `command-agent` (which sends
  anything to any node). A paused yuno leaves the watch by its key. A
  control center without the command answers so, and the view asks the
  agents through `command-agent` from then on.
- **What the user may do decides what is offered** (`my-permissions` of the
  control center, asked when the session opens, before the shell is built):
  a user without `command-agent` gets a shell of Scenarios only -- the list
  and the live view, no Commands, Terminal, Schemas, Users, nor the tree of
  yunos, all of which talk to the agents; the actions of a scenario need
  `run-scenarios` on it, edit and delete `write-scenarios`, and "read once"
  and a card's gobj tree `command-agent`.
- QA, on artgins.yunetacontrol.com against the control center of 7.27.13:
  the route opens a scenario in a fresh browser, `--check
  chartsheld` passes, and the console shows only the two expected
  fallback warnings (`my-permissions`, `watch-scenario` not available).

## gui_agent 0.29.113 (2026-10-24)

- **A run that failed with no step done changes nothing.** 0.29.112 read any
  failed run as "state not known" and let the charts follow: the newest run
  of a scenario was a `start` refused at its first step (its yunos were
  down), so the stopped scenario kept scrolling. Now such a run
  is skipped and the one before it decides; a run, or a control from here,
  that failed half way still leaves the state not known.
- QA: `node scripts/qa.mjs --check chartsheld` opens a stopped scenario
  (`QA_HELD_SCENARIO`), waits for the held
  note and checks the messages chart is not redrawn over 6 s; read only.
  Passed on artgins.yunetacontrol.com.

## gui_agent 0.29.112 (2026-10-24)

- **The charts of a stopped scenario hold.** The live view of a scenario
  that can start or stop knows what its actions left it doing: running
  (start, resume, restart), paused or stopped -- from the control center's
  runs (`scenario-runs`, the newest that is not a report; no run = never
  started = stopped), asked on entering a session and when the tab shows
  again, and from a control that ends here. While it is stopped or paused
  the messages and cpu charts take no rows (the cards stay live) and say
  why, so the last run stays on screen instead of scrolling away under
  zeros and the cpu noise of idle yunos; the first row after a hold opens a
  gap. A scenario with no start/stop, or whose state is not known (a failed
  control, runs not readable), takes rows as before. A run from another
  console is seen when the tab shows again (no polling).

## gui_agent 0.29.111 (2026-10-24)

- **A version is split at '-' as well as '.'** when it is compared or sorted
  (`version_tuple()` of `agent_helpers.js`), as `version_cmp()` of the SDK
  does. A yuno's version now carries the SDK it was built with after a '-'
  (`1.9.1-7.27.11`, SDK 7.27.11+): split at '.' alone, `1-7` read as 1, so
  a `1.9.1-8.0.0` sorted below `1.9.1-7.27.11`.

## gui_agent 0.29.110, gui_treedb 0.17.172 (2026-10-22)

Dependencies caught up within their majors: i18next `^26.5.6`,
tabulator-tables `^6.7.1`, `@rollup/plugin-terser` `^1.0.2`. Nothing either
yuno uses changes: i18next 26.5.5/26.5.6 deep-copies the store of
`cloneInstance({forkResourceStore: true})` and keeps literal a
`{{placeholder}}` inside an unescaped `{{- var}}` value (neither is used);
Tabulator 6.7.1 fixes Enter moving two rows with `selectableRange` (not
used); the terser plugin is a build patch. 274 + 74 tests pass, `npm audit`
clean. Deployed (artgins.yunetacontrol.com and .ovh, artgins.ytreedb.com):
gui_agent QA OK on both planes, 0 console messages of concern; gui_treedb
serves the new bundle, and its console shows only the 401 of
`/auth/refresh` before login.

## gui_agent 0.29.109, gui_treedb 0.17.171 + gobj-ui ^7.27.34 (2026-10-22)

- Deployed by the round (274 and 74 tests). gobj-ui 7.27.34: a gclass viewer
  no longer stays locked when a newer trace set of the gclass it waits for
  overtakes the read it waited for.
- **The QA fails on a console message of concern.** It printed their count
  and exited 0, so a page that logged an ERROR passed. A
  last step, "console has nothing of concern", now fails the run; and
  `--check gobjtree` fails when the console says anything after the click,
  because a canvas looked up by a broken selector is still drawn by G6 and
  the only sign was the ERROR "no canvas mount". On the deployed plane:
  `--check gobjtree --check schemaback`, every step OK, 0 of concern.

## gui_agent 0.29.108, gui_treedb 0.17.170 + gobj-ui ^7.27.33 (2026-10-22)

- Deployed by the round (274 and 74 tests). QA on the deployed plane:
  `--check gobjtree` opens the tree of a yuno whose key holds a `^`, and
  its canvas is drawn; 0 console messages of concern.

- **gobj-ui 7.27.33: the tree window finds its canvas again.** Since 0.29.106
  every tree window logged "no canvas mount" and its canvas never followed
  the window (the `~` of its name read as a CSS combinator), and a `^` in
  the node or key (`%5E`) made it fail to open, leaving a window behind that
  refused every later open of that card.
- **Two cards whose keys differ only in case get two gobj tree windows.**
  gobj-js registers a service by its name lowercased, so the keys `Gate` and
  `gate` of one node shared a window name and the second tree was refused
  ("service ALREADY registered"). An uppercase letter is now written `!` +
  the letter in lowercase (`Gate` -> `!gate`), a `!` of the name itself is
  percent-encoded. The name changes again for a node or key with an
  uppercase letter, so such a window opens once at its default size and
  arrangement.
- **A read asked before a trace set no longer unlocks what the set locked.**
  The tree and trace info read after a set carry the set's `set_id`
  (gobj-ui 7.27.33); every other answer says `set_id: null`.
- New test `c_agent_yuno_tree.window.wiring.test.js`: the tree window through
  the real gobj-ui, with names holding `~`, `%5E`, `.` and `!`. New QA check
  `--check gobjtree` on the deployed plane: nothing opened a tree there, so
  the regression went out twice.

## gui_agent 0.29.107, gui_treedb 0.17.169 + gobj-ui ^7.27.32 (2026-10-22)

- Deployed by the round (267 and 74 tests). gobj-ui 7.27.32 replaces G6's
  `drag-canvas`/`zoom-canvas` without the two "has been registered before"
  warnings, so the gui_agent QA on the deployed plane passes with 0 messages
  of concern (it failed on them every run). gui_treedb on load, logged out:
  only the 401 of the session check. No code change in either app.

## gui_agent 0.29.106 + gobj-ui ^7.27.31 (2026-10-22)

- Deployed by the round (artgins.yunetacontrol.com and .ovh; 267 tests). QA on
  the deployed plane: every step OK. Console: only the two G6 warnings of gobj-ui's deliberate `drag-canvas`/`zoom-canvas` overrides (there since gobj-ui 7.23.9).

- **The gobj tree window of a card has a name no other card can share.** It
  was named `<node>-<key>`, and a node and a key may both hold a `-`, so node
  `a` with key `b-c` and node `a-b` with key `c` got one name, and the second
  tree was refused ("service ALREADY registered"); `clean_name()` also made
  the keys `x^y` and `x_y` of one node read alike. Each part is now
  percent-encoded and the two are joined by `~`. The saved size of a tree
  window and its arrangement are kept under the new name, so the first
  opening after the upgrade starts from the defaults.
- gobj-ui 7.27.31: a gclass viewer reopened while a trace set of its gclass
  is in flight opens locked until the answer.

## gui_treedb 0.17.168 + gobj-ui ^7.27.31 (2026-10-22)

- Deployed by the round (artgins.ytreedb.com; 74 tests). No code change in
  this app. On load, logged out: the two G6 warnings above and the 401 of the
  session check.

## package-lock.json committed (2026-10-22)

- gui_agent and gui_treedb commit their `package-lock.json`; the repo used to
  ignore it. Without it every `npm install` took the newest version inside
  each range, the indirect dependencies included: one commit could give two
  bundles, and a bad release of any package went out with the next deploy
  without showing in any diff. The lockfiles are the ones of the last install
  (the deployed bundles) and match `node_modules` package by package; `npm ci`
  from them builds gui_agent's `dist/` byte for byte. No app version moves:
  the bundles do not change.

## gui_agent 0.29.105 + gobj-ui ^7.27.30 (2026-10-22)

- Deployed by the round (artgins.yunetacontrol.com and .ovh; 266 tests). QA on
  both planes (`/scenarios/live`, `/users/nodes`): console clean.

- **The "new version" bar follows the login's language button.** On the
  login screen there is no shell, so the bar of `C_YUI_UPDATE_WATCH` (it
  hangs off the body) kept the language it was drawn in. The button now calls
  `yui_update_watch_language_changed()` (gobj-ui 7.27.30).

- **A gobj tree never sends to the yuno of another node.** The live view kept
  a tree open across a change of scenario when only its `key` matched, and
  sent the tree's lines to the node of whatever yuno the NEW scenario held
  under that key. The key defaults to the yuno id, so two control-center
  scenarios with the same id on two nodes collided: the status line showed the
  yuno's label and id, and a `set-gclass-trace` reached the other node's yuno,
  where the trace is saved and survives a restart. Now a tree is closed when
  its key names another yuno (node, id, service) or the scenario moves to
  another agent or control center, and each request goes to the node of the
  tree's OWN yuno; a request from a gobj that is not that key's tree is
  refused with an error, and an answer asked by an older tree of that key is
  dropped.
- **Two cards of one yuno open two trees.** The window was the service
  `gobj-tree-win-<node>-<id>`, so a second card of the same yuno id (another
  `service`) failed with *"service ALREADY registered"*, and its button then
  did nothing, silently, even after the first was closed. The window is now
  named by the card's key, and a tree asked to show a window it does not
  have logs an error and opens one.
- **A paused yuno says so in the graph mode too.** A yuno paused in the
  cards mode showed its frozen figures in the graph as if they were live.
  Its graph node now carries the same *readings paused* tag (existing key
  `monitor readings paused`).
- **Times on a clock of 24 hours, in the app's language** (gobj-ui 7.26.52's
  rule): the "updated at" of the live view, the runs of a scenario, the
  *updated* column of the scenarios list and the *created* time of a user
  were written in the browser's format (12 hours in English). They go
  through `fmt_date_time()` / `date_time_format()` of
  `yui_date_text.js` now.
- README: the gobj-tree section says what each trace scope sets since
  0.29.101 and what survives a restart since SDK 7.27.3 (a named service's
  gobj trace does).
- Tests pin each point (`c_scenarios.wiring.test.js`,
  `c_agent_users.wiring.test.js`): 266 pass.

## gui_treedb 0.17.167 + gobj-ui ^7.27.30 (2026-10-22)

- Deployed by the round (artgins.ytreedb.com; 74 tests). Console clean on load.

- **The "new version" bar follows the login's language button.** On the
  login screen there is no shell, so the bar of `C_YUI_UPDATE_WATCH` (it
  hangs off the body) kept the language it was drawn in. The button now calls
  `yui_update_watch_language_changed()` (gobj-ui 7.27.30).

- **A Rows card reopens when old rows of its key were purged.** SDK 7.27.5's
  `C_TRANGER` closes an iterator whose key lost rows to the retention, and
  answers *"... old rows of its key '%s' were purged since it opened: open
  it again"*. The card did not know that wording: the whole-topic card
  (several keys, `from_rowid=-100`) showed an error instead of reopening,
  and the next request sent the dead id again (*"Iterator not found"*).
  `iterator_is_gone()` now knows the four wordings; `rows_page.test.js`
  pins the new one.

## gui_agent 0.29.104, gui_treedb 0.17.166 + gobj-ui ^7.27.29 (2026-10-21)

- **"A new version is available"** (gobj-ui 7.27.29, `C_YUI_UPDATE_WATCH`).
  A tab opened before a deploy ran the old bundle until it was reloaded by
  hand. Both yunos create the service in `main.js`, outside the shell (so it
  covers the login too), and send it `EV_CHECK_BUILD` on every `EV_ON_OPEN`.
  When the build the server hands out is another one, a bar says so, with the
  new version, a reload button and a ✕. New i18n keys `new version available`
  and `reload`.
- The deploy scripts (local, untracked) upload with `rsync --delete-after
  --delay-updates`: a page loaded during the upload never gets an
  `index.html` whose chunks are not there yet.
- Deployed (artgins.yunetacontrol.com and .ovh, artgins.ytreedb.com); QA
  with login OK, console clean.

## gui_agent 0.29.103, gui_treedb 0.17.165 (2026-10-21)

Dependencies caught up within their majors: i18next `^26.5.4`,
tabulator-tables `^6.7.0`, vite `^8.3.5`. Nothing either yuno uses changes:
Tabulator 6.7.0 only touches the keyboard navigation of `selectableRange`
(not used), i18next 26.5.4 keeps a `{{placeholder}}` that arrives inside an
interpolated value literal, vite 8.3.5 is a build and dev-server patch.
261 + 74 tests pass, `npm audit` clean. Deployed (artgins.yunetacontrol.com
and .ovh, artgins.ytreedb.com), console clean.

## gui_agent 0.29.102, gui_treedb 0.17.164 + gobj-ui ^7.27.28 (2026-10-19)

- **The trace notes say what the yuno keeps** (gobj-ui 7.27.28, SDK 7.27.3):
  a card says that a service's traces survive a restart, or that any other
  gobj's end with the yuno; the gclass viewer that the gclass' survive. The
  header of `C_AGENT_YUNO_TREE` says the same. Three new i18n keys in both
  locales of both yunos.
- Deployed by the round (tests: gui_treedb 74, gui_agent 261). Checked live on
  a database yuno: the C_TRANGER card (a service) and a C_TIMER card each
  carry their note; the C_TRANGER card reads `●` now that the backend (7.27.3)
  answers `play_methods`. Console clean but for G6's two usual warnings.

## gui_agent 0.29.101, gui_treedb 0.17.163 + gobj-ui ^7.27.27 (2026-10-19)

- **Each trace scope where it belongs** (gobj-ui 7.27.27). The gobj tree's
  card sets this gobj's traces only; every gobj of the gclass is set from
  the gclass viewer; the whole yuno from the tree's new *traces of the
  yuno*. gui_agent sends `set-global-trace` for that third scope
  (`EV_SET_TRACE_LEVEL` with `scope: "global"`) and then reads the root's
  gclass again, whose answer carries the yuno's levels.
- **The gclass viewer**: laid out by its own width, the short zones
  first, attributes and commands across the whole width and capped at 20
  rows, the methods in the head, the lit state naming its instance.
- New i18n keys of gobj-ui 7.27.27 in both locales of both yunos.
- Deployed by the round (tests: gui_treedb 74, gui_agent 261). Checked live:
  the three scopes on a database yuno (read only), and set and put back in
  each scope on a gate (`start_stop` for a C_TIMER and for its
  gclass, `authzs` for the yuno).
  Console clean but for G6's two usual warnings.

## gui_agent 0.29.100, gui_treedb 0.17.162 + gobj-ui ^7.27.26 (2026-10-19)

- **The gobj tree has a minimap** (gobj-ui 7.27.26), from 20 cards on: the
  tree of a yuno opens at actual size, and a database yuno has dozens of
  gobjs.
  gui_treedb's graph keeps its own minimap, now drawn by the same module.
- **gui_agent asks `view-gobj-tree` for `play_methods`**, which the C SDK
  answers from the release after 7.27.1: whether the gobj's gclass has an
  `mt_play` or an `mt_pause`. Most have neither, and their running gobjs
  then read `● running` in green instead of `‖ running (paused)` in amber.
  A yuno built before that SDK ignores the name, and its gobjs keep reading
  paused until it is rebuilt.
- Deployed by the round (tests: gui_treedb 74, gui_agent 261). Checked live
  on artgins.yunetacontrol.com: the tree of a database yuno opens with its
  minimap; console clean but for G6's two usual warnings, on both planes and
  on artgins.ytreedb.com.

## gui_agent 0.29.99, gui_treedb 0.17.161 (2026-10-19)

The ranges of `package.json` caught up with what was installed (`ncu -u`):
`npm update` had moved the lockfiles and left the ranges behind (vitest
`^5.0.0` with 5.0.5 installed). The code is the same as the deployed bundle;
only the `package.json` it carries for the About dialog differs, which makes
it a new bundle and a new number. Deployed, QA OK.

## gui_treedb 0.17.160 + gobj-ui ^7.27.25 (2026-10-19)

gobj-ui deploy round: the G6 graphs centre their root and reach a camera
coordinate of 0 (`@antv/g-lite` 2.7.2, a single copy). The dependencies of
both yunos were refreshed within their majors first (i18next 26.5.2,
maplibre-gl 6.15.0, vitest 5.0.5, playwright 1.64.1; `npm audit` clean).
Deployed to artgins.ytreedb.com, QA OK.

## gui_agent 0.29.98 + gobj-ui ^7.27.25 (2026-10-19)

- **The gobj tree of a yuno opened on a blank canvas.** It took three
  defects, all in gobj-ui 7.27.24-7.27.25:
  - a camera saved while the tree was still empty was restored on every
    opening;
  - the opening never centred the root;
  - under both, `@antv/g-lite` 2.7.0 dropped a camera coordinate of exactly
    0, which is where a tree's root lives.
  The lockfile now holds a single g-lite 2.7.2. Checked on the deployed
  page: the root opens exactly in the middle, with a clean profile and with
  a bad camera saved, which is replaced on that opening.

## gui_agent 0.29.97 (2026-10-19)

- **Live view, cards mode: the hidden charts are no longer redrawn every
  period.** The history is collected in both modes, so switching to the graph
  shows the whole window. But each period also loaded it into the two
  charts (`EV_LOAD_DATA` to `rate_chart` and `cpu_chart`), which are hidden in
  the cards mode. Seen in the Developer window's automata trace. They are
  loaded only in the graph mode now. Switching to it still loads the history
  (checked on the deployed page: both charts drawn, 582x220, from the first
  reading).

## gui_agent 0.29.96 (2026-10-19)

- **Neutral tags and notices readable in dark.** `tag is-light` and
  `notification is-light` with no colour are Bulma's colour LIGHT, near white
  in both themes, so in dark they showed pale text on a pale box: 1.95 for
  the tags (*Yunos ticked*, the yuno's state *Playing*, the monitor
  disconnected, the kind of a treedb change) and 1.69 for the notices, where
  4.5 is the floor. Without `is-light` they follow the theme: 7.41 in dark,
  and in light the tags are identical (8.59) and the notices keep a grey box.
  Coloured `is-warning is-light` and the like were fine and stay. Measured on
  the deployed page in both themes.

## gui_treedb 0.17.159 + gobj-ui ^7.27.23 (2026-10-19)

gobj-ui deploy round: 7.27.22 (the Developer window's **Line** view of the
traffic) and 7.27.23 (the gobj tree's remote mode, which gui_treedb does not
use). Deployed to artgins.ytreedb.com, QA OK (login, shell, no console error).

## gui_agent 0.29.95 + gobj-ui ^7.27.23 (2026-10-19)

- **Live view: each card opens the gobj tree of its yuno.** It is a third
  button in the head of the card, and it opens a window with the yuno's
  gobjs: what each one is and is doing, and what it traces. A box per level
  turns the trace on or off for that gobj (`set-gobj-trace`) or for its whole
  gclass (`set-gclass-trace`). A level held by the gclass or globally is shown
  locked, with where it comes from. The GClass button describes the
  backend's gclass (`view-gclass`). The status line counts the gobjs that
  trace something of their own and the gclasses that trace.
  `C_AGENT_YUNO_TREE` (new) hosts the tree and sends its commands through
  the live view's transport.
- gobj-ui 7.27.23 (the tree's `remote` mode, `open_gobj_tree_view`): its six
  new keys are added to gui_agent and, ahead of its next release, to
  gui_treedb.

## gui_agent 0.29.94 + gobj-ui ^7.27.22 (2026-10-19)

- **Live view, cards mode: each card can be paused, or read once.** Two
  buttons in the head of the card. Pause takes the yuno out of its node's
  `watch-yuno-stats` (the watch is asked again without it; with no live yuno
  left on the node, `stop=1`, once) and out of the polling. The card keeps its
  last figures with a *Readings paused* tag. Read once sends
  `list-yunos id=<id>` and the two `stats-yuno` of that yuno only. A
  `list-yunos` answer asked for one yuno now paints that card only. Before,
  it painted every card of the node, and the yunos that were not in it would
  have been marked `missing`.
- **gobj-ui 7.27.22**: the Developer window's traffic has a **Line** view
  again: one row per message, without the payload. gui_agent and gui_treedb
  add its two keys (`one line`, `traffic one line per message`).

## Source maps no longer published (2026-10-18, no version bump)

Both SPAs build with `sourcemap: "hidden"`: the maps stay in `dist/` (to
decode a stack sent by the remote log), the bundle carries no
`sourceMappingURL`, and the deploy scripts hide `*.map` from rsync, whose
`--delete` also took the maps already on the vhosts. Same code as deployed.

## gui_agent 0.29.93, gui_treedb 0.17.158 + gobj-ui ^7.27.21 (2026-10-18)

gobj-ui 7.27.21: `EV_VIEW_SHOWN`, the shell tells a `keep_alive` view when it
shows it again (opt-in; a view that does not declare it sees no change).

## gui_agent 0.29.92, gui_treedb 0.17.157 + gobj-ui ^7.27.20 (2026-10-18)

A topic table no longer comes back EMPTY to its tab (a route change took it
out of the document and the browser dropped its scroll); `C_YUI_NODE` leaves
a child that is on screen where it is.

## gui_agent 0.29.91, gui_treedb 0.17.156 + gobj-ui ^7.27.19 (2026-10-18)

Topic tables (gobj-ui 7.27.19): coming back to a tab no longer moves the
table a dozen rows up; a click on an fkey to several parents opens the
record; edition mode keeps the row height and leaving it clears the
selection.

## gui_agent 0.29.90, gui_treedb 0.17.155 + gobj-ui ^7.27.18 (2026-10-18)

Final icon audit of every app, icons only:

- gui_agent: confirming "apply schema" is the check, as every other apply
  (it wore the refresh arrows).
- gui_treedb: "show help" in the connections is the question mark; the
  circle-info is About.
- gobj-ui 7.27.18: schema = compass, choosing columns = columns.

## gui_agent 0.29.89, gui_treedb 0.17.154 + gobj-ui ^7.27.17 (2026-10-18)

- gobj-ui 7.27.16-7.27.17: the `yi-message` icon; the G6 graph's unlink is the
  broken link and expand / collapse a node the chevrons. Icons only.

## gui_agent 0.29.88, gui_treedb 0.17.153 + gobj-ui ^7.27.15 (2026-10-18)

- gobj-ui 7.27.15, the library's icon review: success is the circle check,
  the site map window the site map, raw JSON the code, exporting the table
  the CSV file. Icons only.

## gui_agent 0.29.87, gui_treedb 0.17.152 + gobj-ui ^7.27.14 (2026-10-18)

- gui_agent: the "JSON tree" display mode of the configuration is the folder
  tree, as the tree view of gobj-ui's JSON viewer is since 7.27.14 (the code
  stays the raw JSON). Icon only.

## gui_agent 0.29.86 (2026-10-18)

- The console's "copied" confirmation is the check (what GitHub, VS Code or
  Google show after a copy); the checked box says selected. Icon only.

## gui_agent 0.29.85, gui_treedb 0.17.151 (2026-10-17)

Icon review of gui_treedb, icons only:

- Both: log out is `yi-right-from-bracket`, the name every app uses for the
  same glyph (`yi-sign-out-alt` is its FontAwesome 5 name).
- gui_treedb: "apply" in the options of the tranger view is the check, as in
  gui_agent (the checked box says selected); exporting the connections, a
  JSON file, is the code file, as the app B map exports JSON; a
  timeranger tab is the history clock (the floppy says save).

## gui_agent 0.29.84, gui_treedb 0.17.150 + gobj-ui ^7.27.13 (2026-10-17)

- gobj-ui 7.27.13: adds the `yi-user-shield` icon; nothing visible changes
  here.

## gui_agent 0.29.83, gui_treedb 0.17.149 + gobj-ui ^7.27.12 (2026-10-17)

- gobj-ui 7.27.12: adds the `yi-folder-tree` icon; nothing visible changes
  here.

## gui_agent 0.29.82, gui_treedb 0.17.148 + gobj-ui ^7.27.11 (2026-10-17)

- gobj-ui 7.27.11: the default tab icon of the treedb graph is the graph, not
  the question mark.

## gui_agent 0.29.81, gui_treedb 0.17.147 (2026-10-17)

- **About** wears the **ⓘ**, the "About" of Google, Apple and Microsoft; the
  **?** stays for help (the link to the documentation). They were the other
  way round. Changed the same way in every app.

## gui_agent 0.29.80, gui_treedb 0.17.146 + gobj-ui ^7.27.10 (2026-10-17)

Icon review, with the vocabulary the other apps settled on and what the market
draws for each thing:

- Both: preferences are the sliders, the developer window the bug, the site
  map the site map. A node or a backend is the server (`yi-cloudversify` is a
  brand's logo), a treedb the database.
- gui_agent: the TTY is the console screen (it wore a padlock), so the `>_` of
  the commands workspace is the only one. Schemas are the database; a yuno of
  a scenario the cube (a container, a pod); live the pulse; the scenario list
  the list. The console's clear is the broom and its history the clock;
  "apply schema" is the check (it wore refresh) and its differences the
  compare (it wore search). Enable / disable a user is the person checked or
  crossed out; the runs of a scenario are history. In Preferences, raw text is
  the text, the stacked strips a stack and the breadcrumb a route: the menu
  bars were three of them.
- gui_treedb: the topic bar had two eyes and a table for three different
  things: keys are the key, rows the table, the raw json the code. A card's
  options (its match conditions) are the filter, its CSV export the CSV file,
  its columns the columns.

## gui_agent 0.29.79, gui_treedb 0.17.145 + gobj-js ^7.27.0, gobj-ui ^7.27.0 (2026-10-15)

gobj-js and gobj-ui 7.27.0, whose number follows SDK 7.27.0 (no change of
their code). Two rounds (gobj-js, then gobj-ui), so the version moved by two.
No change of the app's own code.

## gui_agent 0.29.77, gui_treedb 0.17.143 + gobj-ui ^7.26.59 (2026-10-15)

the gobj-ui 7.26.59 round: the topic table
cancels an open cell editor only when the update changes the edited
field, so the echo of the reader's own write no longer closes the next
cell's editor. No change of the app's own code.

## gui_agent 0.29.76, gui_treedb 0.17.142 + gobj-ui ^7.26.58 (2026-10-15)

the gobj-ui 7.26.58 round: the topic table
cancels an open cell editor before it updates that row from the backend
(the echo of the reader's own write threw and left the row half painted),
and the cell editor is re-opened after a column change only when it still
can. No change of the app's own code.

## gui_agent 0.29.75, gui_treedb 0.17.141 + gobj-ui ^7.26.57 (2026-10-15)

the gobj-ui 7.26.57 round: the topic table
closes an open cell editor before it reloads or is destroyed (it threw page
errors), and a cell editor also survives `addColumn`,
`updateColumnDefinition` and `moveColumn`. No change of the app's own code.

## gui_agent 0.29.74, gui_treedb 0.17.140 + gobj-ui ^7.26.56, gobj-js ^7.26.29 (2026-10-15)

the gobj-ui 7.26.56 and gobj-js 7.26.29 rounds, with the dependencies up to
date: i18next ^26.4.5 (26.4.4 fixes a ReDoS on an interpolated value holding
an unclosed `$t(`; no locale uses the `$t(` nesting), maplibre-gl ^6.14.0
(fixes; the worker is self-contained since 6.13) and vite ^8.3.4 (build
fixes). Also: a time field can clear a value it cannot show, a cell editor
survives `setColumns`, and `gobj_play()` fails when its start does. The two
rounds ran back to back: the version between them was deployed and has no
commit.

## gui_agent 0.29.72, gui_treedb 0.17.138 + gobj-ui ^7.26.54 (2026-10-14)

the gobj-ui 7.26.54 round: a table cell editor no longer closes (nor
throws a page error in Chromium) when the table redraws on entering the view.
No change of the app's own code.

## gui_agent 0.29.71, gui_treedb 0.17.137 + gobj-ui ^7.26.53 (2026-10-14)

the gobj-ui 7.26.53 round: a time a view shows as text (the cells of
the topic and form tables, the JSON viewer, the axes and legend of the
charts) is in the app's language with a 24-hour clock ("Oct 14, 2026,
15:05:09") and changes with the language button. (The 7.26.52 round did not
reach the app: its build failed on the period picker's keys the validator
asked for; 7.26.53 fixes it.) No change of
the yunos' own code. Built, tested, deployed; console check clean.

## gui_agent 0.29.69, gui_treedb 0.17.135 + gobj-ui ^7.26.51, gobj-js ^7.26.28 (2026-10-14)

the gobj-ui 7.26.51 and gobj-js 7.26.28 rounds:
saving a form time field untouched no longer goes back one hour in the
repeated autumn hour; the retirement of dead Back entries stays in its
document and follows the reader's traversals; `node_uuid()` is stable for the
page; a walk gives each gobj once; `gobj_start()` checks `SDF_REQUIRED`
attributes (BREAKING; no app declares one); the validator imports the locales
in a process of its own. The two rounds ran back to back: the version between
them was deployed and has no commit.

- **fix(`C_TRANGER_VIEW`): a range bound filled by the period picker and not touched is asked as it was filled.** The two `datetime-local` boxes were read back as a wall time: a bound in the second pass of the hour that repeats in autumn asked one hour earlier, and the end of a bucket of a millisecond topic (`.999`) came back at `.000`, leaving out its last second. A box that still shows what it was filled with gives back that bound (`fill_bound` / `read_bound`). Test `tranger_helpers`.

Built, tested, deployed; console check clean.

## gui_agent 0.29.67, gui_treedb 0.17.133 + gobj-ui ^7.26.50 (2026-10-14)

the gobj-ui 7.26.50 round: a menu item's badge is the v1 pill again, with no
ring of the page's colour (in the dark theme it read as a black circle that
ate the tone; red and yellow were hard to tell apart). No change of the yunos'
own code. Built, tested, deployed; console check clean.

## gui_agent 0.29.66, gui_treedb 0.17.132 + gobj-ui ^7.26.49, gobj-js ^7.26.27 (2026-10-14)

the gobj-ui 7.26.49 and gobj-js 7.26.27 rounds: a logout with an overlay up no
longer leaves dead Back entries; a focus trap whose panel left is warned; a
time cell confirmed unchanged no longer goes back one hour in the repeated
autumn hour; a template time field shows its time again; gobj-js no longer
throws with the site's data blocked (the app did not start), floors the
reconnection retry at 1000 ms, and its walks step over a gobj already
destroyed. The two rounds ran back to back: the version between them was
deployed and has no commit. No change of the yunos' own code. Built, tested,
deployed; console check clean.

## gui_agent 0.29.64, gui_treedb 0.17.130 + gobj-ui ^7.26.47, gobj-js ^7.26.26 (2026-10-14)

the gobj-ui 7.26.47 and gobj-js 7.26.26 rounds: an incomplete date no longer
erases a stored time; Enter in a box of a form no longer adds a row or reloads
the page; a cancelled cell edit is not a change; the header checkbox is named
`select all rows` (new key, added in en/es where the app mounts a form); a
stopping shell no longer moves the browser history; a panel that only moves
keeps its focus trap; gobj-js refuses values whose text says another thing
(NaN, `toJSON`, an `undefined` in an array) and a getter that throws, resets
the backoff after a long session and removes a corrupt localStorage entry. The
two rounds ran back to back: the version between them was deployed and has no
commit. No change of the yunos' own code but the new key. Built, tested,
deployed; console check clean.

## gui_agent 0.29.62, gui_treedb 0.17.128 + gobj-ui ^7.26.46, gobj-js ^7.26.25 (2026-10-14)

the gobj-ui 7.26.46 and gobj-js 7.26.25 rounds: a stopped shell closes its
overlays (their focus traps left later windows without focus after a logout);
the checkbox column respects `selectable`; a time column is editable without
luxon; `C_IEVENT_CLI` refuses the transport's own events from the server and
closes with 4002 on a server fault without resetting the backoff; URLs and
queries encoded inside a value are masked. The two rounds ran back to back:
the version between them was deployed and has no commit. No change of the
yunos' own code. Built, tested (gui_agent 251, gui_treedb 72), deployed;
console check clean.

## gui_agent 0.29.60, gui_treedb 0.17.126 + gobj-ui ^7.26.45, gobj-js ^7.26.24 (2026-10-14)

the gobj-ui 7.26.45 and gobj-js 7.26.24 rounds:
`selectable` is Tabulator's `selectableRowsCheck`; an open cell editor no
longer breaks a reload; a window yields Escape to a newer overlay; a session
cut uncleanly is a WARNING again and `EV_ON_CLOSE` carries `code`, `reason`
and `was_clean`; names written as a form writes them and a URL's password
are masked. The two rounds ran back to back: the version between them was
deployed and has no commit. No change of the yunos' own code. Built,
tested (gui_agent 251, gui_treedb 72), deployed; console check clean.

## gui_agent 0.29.58, gui_treedb 0.17.124 + gobj-js ^7.26.23 (2026-10-14)

gobj-js 7.26.23: `C_IEVENT_CLI` no longer warns when a session ends (every
close was a warning, the clean one of a logout included; it is `EV_ON_CLOSE`
now, as in C), and the reason of a failed open is masked. No change of the
yunos' own code. Versions raised, built, tested (gui_agent 251, gui_treedb 72)
and deployed by gobj-ui's deploy round; console check clean on every host.

## gui_agent 0.29.57, gui_treedb 0.17.123 + gobj-ui ^7.26.44 (2026-10-14)

gobj-ui 7.26.44: a click on a row of a form's table WROTE its `selectable`
attr with no value instead of reading it (since v1); with gobj-js 7.26.22
that was an ERROR and an exception. No change of the yunos' own code. Versions
raised, built, tested (gui_agent 251, gui_treedb 72) and deployed by gobj-ui's
deploy round.

## gui_agent 0.29.56, gui_treedb 0.17.122 + gobj-js ^7.26.22 (2026-10-14)

gobj-js 7.26.22, the gobj-js 7.26.22 round (parity with the C kernel
of 7.26.10): a token in a URL query is masked; an attribute's value is read
as its type by the command parser's grammar (a value that is not is not
written, and said); and a gobj destroyed under code still running on it is
reported with an ERROR. The three yunos sites that
broke that rule were fixed in 0.29.54 / 0.17.120. Versions raised, built,
tested (gui_agent 251, gui_treedb 72) and deployed by gobj-ui's deploy round.

## gui_agent 0.29.55, gui_treedb 0.17.121 + gobj-ui ^7.26.43 (2026-10-14)

gobj-ui 7.26.43, the gobj-ui 7.26.43 round: Undo reverts a form's tables and
the record stays as loaded; nested tables live as long as their row; a table
loads in one call; `C_YUI_WINDOW` is a named dialog with Escape and focus; the
shell's dialogs are named and reachable from the keyboard; the floating dock
no longer covers a full-screen window. No change of the yunos' own code.
Versions raised, built, tested (gui_agent 251, gui_treedb 72) and deployed by
gobj-ui's deploy round.

## gui_agent 0.29.54, gui_treedb 0.17.120 (2026-10-14)

The rule of the C kernel of 7.26.10, which gobj-js 7.26.22 reports too: a gobj
is never destroyed under code that still runs on it. Three places of the yunos
broke it; each now takes the transport or the timer down on the next turn,
from an event posted to itself.

- gui_agent: **an identity refused twice ended the session inside the
  transport's own `EV_ON_ID_NAK`**: stopping the link destroyed that
  transport under its publication. The session ends on the next turn
  (`EV_SESSION_REFUSED`). Test `session_refused.wiring.test.js`.
- gui_treedb: **a connection refused again after a token refresh was rejected
  inside its transport's `EV_ON_ID_NAK`**, which destroyed that transport
  under its publication; it is rejected and disabled on the next turn
  (`EV_CONN_REJECTED`).
- gui_treedb: **a scan that timed out ended inside its watchdog's
  `EV_TIMEOUT`** and destroyed that `C_TIMER` under its publication; it ends on
  the next turn (`EV_SCAN_TIMED_OUT`, only the scan of that timer). Test
  `transport_teardown.wiring.test.js`; the vitest config inlines gobj-ui (as
  gui_agent's) so a wiring test can import `c_app.js`.

Tests: gui_agent 251, gui_treedb 72, with the published libraries and with
the local gobj-js 7.26.22 / gobj-ui 7.26.43.

## gui_agent 0.29.53, gui_treedb 0.17.119 + gobj-js ^7.26.21 (2026-10-13)

gobj-js 7.26.21, the masking of the C kernel: after
`Bearer` or `Basic` only a word that can be a credential is masked; a JWE, a
JWT a cap cut and a `name: value` whose name is a secret's are masked; and each
rule judges the text as it came, so no rule hides a value from the next. No
change of the yunos' own code. Versions raised, built, tested (gui_agent 250,
gui_treedb 70) and deployed by gobj-ui's deploy round.

## gui_agent 0.29.52, gui_treedb 0.17.118 + gobj-ui ^7.26.42 (2026-10-13)

gobj-ui 7.26.42, the library and validator round: every
change of a badge is said, as text; the canvas of a graph -- the monitor's,
the gobj tree, the treedb and schema graphs, the JSON viewer -- is named and
shows its focus, with four new keys in both locales (`json graph`, `gobj tree
graph`, `treedb graph`, `fsm graph`); the items of the nav and of the toolbar
are named by a key; validate-locales reads every write of an unmarked `let`
and fails a translated text wherever a key is read. The built-key tests
(`monitor_i18n_keys.test.js`, `tranger_view_i18n_keys.test.js`) read the
sources with the published validator's reader, so a state or a command named
by a const, an import or a function's return is followed too, and one the
reader cannot follow fails with its file and line (proved by mutation: a
const-named state or command without its key fails; refactoring a key into a
const no longer raises a false alarm). Versions raised, built, tested
(gui_agent 250, gui_treedb 70) and deployed by gobj-ui's deploy round.

## gui_agent 0.29.51, gui_treedb 0.17.117 + gobj-ui ^7.26.41 (2026-10-13)

gobj-ui 7.26.41: what the reader does to a table of a form -- edits a cell,
adds or deletes a row -- is `edited` whatever the record the form opened with
(a form that opened changed did not hear its tables, so closing it lost a
table edit without a question), and a change of language no longer adds a copy
of every column title. No change of the apps' own code; versions raised by
gobj-ui's deploy round, which TESTS each app before deploying it now (gui_agent
250, gui_treedb 69), built and deployed by it.

## gui_agent 0.29.50, gui_treedb 0.17.116 + gobj-ui ^7.26.40 (2026-10-13)

gobj-ui 7.26.40: the values of the Y axis of a chart can be read on the dark
scheme (uPlot always draws a Y axis with its own black, and C_YUI_UPLOT inked
only the X it was given) -- gui_agent's monitor charts among them. No change
of the apps' own code; versions raised by gobj-ui's deploy round, built and
deployed by it.

## gui_agent 0.29.49, gui_treedb 0.17.115 + gobj-ui ^7.26.39 (2026-10-13)

gobj-ui 7.26.39: closing a form asks only for what the reader changed. A
record that lacks a field with a default opened changed (the default fills
it), and its close asked "all changes will be lost" with nothing of the
reader's to lose; clearing and pasting are changes of the reader now. No
change of the apps' own code; versions raised by gobj-ui's deploy round,
built and deployed by it.

## gui_agent 0.29.48, gui_treedb 0.17.114 + gobj-ui ^7.26.38 (2026-10-13)

gobj-ui 7.26.38: a guard that asks before a modal closes asks once. The
treedb record form in its sheet (a phone) asked again on every browser Back
while its unsaved-changes question was open; now the next Back takes the
question. No change of the apps' own code; versions raised by gobj-ui's
deploy round, built and deployed by it.

## gui_agent 0.29.47, gui_treedb 0.17.113 + gobj-ui ^7.26.37 (2026-10-13)

gobj-ui 7.26.37: the editor of a boolean cell is a box to tick, not the
whole cell (a checkbox given width and height 100% was drawn as a square the
size of the cell). No change of the apps' own code; versions raised by
gobj-ui's deploy round, built and deployed by it.

## gui_agent 0.29.46, gui_treedb 0.17.112 + gobj-ui ^7.26.36 (2026-10-13)

gobj-ui 7.26.36: the title of a dock chip whose window has a data half
changes language (app C's QA found it). No change of the apps' own
code; versions raised by gobj-ui's deploy round, built and deployed by it.

## gui_agent 0.29.45, gui_treedb 0.17.111 + gobj-ui ^7.26.35, gobj-js ^7.26.20 (2026-10-13)

The libraries of gobj-ui 7.26.35 and gobj-js 7.26.20.

- **gui_agent: every key the monitor BUILDS is published and pinned by a
  test.** `monitor_i18n_keys.test.js` requires `C_AGENT_MONITOR_I18N_KEYS`
  and `C_AGENT_MONITOR_CONFIRM_I18N_KEYS` to hold exactly `monitor ${c}` and
  `monitor confirm ${c}` for every control a scenario can offer: a key
  dropped from a list, or a control added without its keys, fails the test
  (it passed the build before). Two more families built from data were read
  by no check and are published and marked now: `monitor yuno ${run}` (six
  run states, `C_AGENT_MONITOR_STATE_I18N_KEYS`) and `scenario source
  ${source}` (`C_AGENT_MONITOR_SOURCE_I18N_KEYS`, `MONITOR_SOURCES` exported).
  `build_test_controls`, `render_control` and `show_runs_dialog` mark their
  hand-offs.
- **gui_treedb: a command that failed with no comment said so in raw
  English.** `` `${command} failed` `` reached the error banner as a key that
  existed in no locale (seven commands: topics, list-keys, delete-key,
  open-iterator, close-iterator, open-rt, close-rt). They are published
  (`C_TRANGER_VIEW_ERROR_I18N_KEYS`, with every literal `show_error()` is
  handed), defined in English and Spanish, and `tranger_view_i18n_keys.test.js`
  fails when a command the view sends has none. The drill fallback "print-tranger
  failed" reaches the JSON viewer as a key (`i18n`), drawn translated.
- **gui_treedb: its three windows (keys, json, record) take the shell's
  window layer** (gobj-ui 7.26.35), under the dialogs, dropdowns and drawer,
  in one z-order with every window; they named the popup layer.
- **Both:** the 36 keys the libraries' new controls ask for (the json
  editor's menus, the badge said with its item, Tom Select's remove), and
  gobj-js 7.26.20 (secrets masked by value, the trace `set` read as C reads
  it). Versions raised by gobj-ui's deploy round, which raises an app's third
  number with its range now.

## gui_agent 0.29.44: gobj-ui ^7.26.32 (2026-10-13)

The monitor BUILDS keys from a control's name, `monitor ${control}` (the label
of its confirmation) and `monitor confirm ${control}` (its question), and
marked them as data, so no key of either was ever asked of the locales. It
publishes both sets now (`C_AGENT_MONITOR_I18N_KEYS`,
`C_AGENT_MONITOR_CONFIRM_I18N_KEYS`: the six controls a scenario can offer)
and its five calls name those lists, which the `validate-locales` of gobj-ui
7.26.32 asks for -- a control added to `SCENARIO_ACTIONS` needs its two keys
added there. gui_treedb only raises its range (no change of its code).

## gui_agent 0.29.43, gui_treedb 0.17.110: gobj-ui ^7.26.29 (2026-10-12)

The `validate-locales` of gobj-ui 7.26.29 holds the app's own code to the
per-call rule the library keeps, with the file and the line:

- Both apps handed the install prompt `t("install this app")`, a translated
  text where the function takes the KEY: it was translated again and marked
  `data-i18n` with the translation, so it never changed language. They hand
  the key.
- gui_agent: the monitor's confirmation builds its options as literals (it
  `Object.assign`ed one variable into both dialogs); the keys it builds from a
  control's name, the owners' joined save errors and a node's apply comment
  are marked as data.
- gui_treedb: `C_TRANGER_VIEW` publishes the titles it hands its modals
  (`C_TRANGER_VIEW_I18N_KEYS`: `rows topic`, `rows`, `all keys`, `columns`),
  so the validator asks for them.

## gui_agent 0.29.42, gui_treedb 0.17.109: gobj-ui ^7.26.28 (2026-10-12)

The `validate-locales` of gobj-ui 7.26.28 reads a key where it is handed to a
FUNCTION of the library (`yui_shell_show_error`, `icon_button`, the popover
rows...), and the shell's fallback names are keys now. Keys both apps lacked,
which reached the page raw:

- gui_agent: `expand loaded`, `click to load`, `please select some row`,
  `user menu`, `menu`, `print-tranger failed`, `schema-file failed`, `enum`,
  `app`, `cannot load treedb`.
- gui_treedb: `user menu`, `menu`, `backend connection`, `app`,
  `cannot load treedb`, `print-tranger failed`, `schema-file failed`, and the
  date navigator's `minute`, `5min`, `15min`, `fortnight`, `last hour`,
  `last 6h`, `last 24h`, `last 7 days`, `last 30 days`.
- `CLAUDE.md`: the Developer window's keys are published by gobj-ui as data
  and read by `validate-locales`; nothing to copy by hand.

## gui_agent 0.29.41, gui_treedb 0.17.108: gobj-ui ^7.26.27 (2026-10-12)

The property popovers of the treedb's node graph (`C_G6_NODES_TREE`) name
their controls and change language (gobj-ui 7.26.27); the published
`validate-locales` reads the keys the library's modules publish as data. Both
pass with no change of their catalogs.

## gui_agent 0.29.40, gui_treedb 0.17.107: gobj-ui ^7.26.26 (2026-10-12)

- Key `node id required` (both): the treedb node graph's create popover said
  `t('node id') + ' required'`, with "required" in English for ever.
- gui_treedb: `topics` reads *"Topics"* in Spanish, as `topic` does (it read
  *"Temas"*).
- The published `validate-locales` of gobj-ui 7.26.26 compares plurals by
  language; both pass it (gui_agent 505 keys used, gui_treedb 378).

## gui_agent 0.29.39, gui_treedb 0.17.106: gobj-ui ^7.26.25 (2026-10-12)

- Both run the `validate-locales` gobj-ui publishes
  (`node node_modules/@yuneta/gobj-ui/scripts/validate-locales.mjs`) and keep
  no copy: the copies of the apps had drifted into three families with
  different rules. Same result here (gui_agent 502 keys used, gui_treedb 375).
- gui_agent: new key `in the hook map of` -- an import conflict of the schema
  editor that comes from a hook map names the hook column it is written in.

## gui_agent 0.29.38, gui_treedb 0.17.105: gobj-js ^7.26.19, gobj-ui ^7.26.24 (2026-10-11)

An import conflict of the schema editor names the bad name; the reentrancy
guard of gobj-js no longer swallows console lines.

## gui_agent 0.29.37, gui_treedb 0.17.104: gobj-js ^7.26.18, gobj-ui ^7.26.23 (2026-10-11)

`validate-locales` (both yunos) scans the gobj-ui it BUILDS with -- the
installed package, the yunetas checkout only when there is none -- and fails
when it finds neither or misses a module (a lone clone scanned the app alone
and passed); it also reads the codes of gobj-ui's schema checks (`add("error",
"…")`, `code: "…"`), so gui_agent's 2 new keys (`treedb name breaks the name
rule`, `column has no name`) are checked.

## gui_agent 0.29.36, gui_treedb 0.17.103: gobj-js ^7.26.17, gobj-ui ^7.26.22 (2026-10-11)

Two name rules in the schema editor (a topic is a directory, a column only a
key), its import stops before any write on a name the treedb refuses, and
gui_agent's locales carry the four keys that say it; no log path of gobj-js
throws.

## gui_agent 0.29.35, gui_treedb 0.17.102: gobj-js ^7.26.16, gobj-ui ^7.26.21 (2026-10-11)

The schema editor refuses a topic or column name that breaks the treedb name
rule (`.`, `..`, `/`, `` ` ``), with its new key in gui_agent's locales; a log
line with `%s`/`%d`/`%f` can no longer throw.

## gui_agent 0.29.34, gui_treedb 0.17.101: gobj-js ^7.26.15 (2026-10-11)

gobj-js 7.26.15: a log line can no longer throw, whatever it prints.

## gui_agent 0.29.33, gui_treedb 0.17.100: gobj-js ^7.26.14, gobj-ui ^7.26.20 (2026-10-11)

`KW_CREATE` over another type is logged, a `null` is replaced as in C; the G6
long press on a monotonic clock.

## gui_agent 0.29.32, gui_treedb 0.17.99: gobj-js ^7.26.13 (2026-10-11)

gobj-js 7.26.13: `kw_set_dict_value()` refuses a path with an empty segment,
as the C writer does now.

## gui_agent 0.29.31, gui_treedb 0.17.98: gobj-js ^7.26.12, gobj-ui ^7.26.19 (2026-10-11)

The markup check of the `prebuild` sees markup behind a blank prefix of a
`replace()`; the jdb refuses a record that is not an object.

## gui_agent 0.29.30, gui_treedb 0.17.97: gobj-js ^7.26.11, gobj-ui ^7.26.18 (2026-10-11)

Through gobj-ui 7.26.18: the markup check of the `prebuild` sees a regex
`replace()` on data again. Through gobj-js 7.26.11: a failed `jdb_update()`
leaves the jdb as it was.

## gui_agent 0.29.29, gui_treedb 0.17.96: gobj-js ^7.26.10, gobj-ui ^7.26.17 (2026-10-11)

Through gobj-ui 7.26.17: the markup check of the `prebuild` no longer reads a
`replace()` whose pattern cannot match at the start as built markup. Through
gobj-js 7.26.10: the jdb and an empty kw path log what they do not do.

## gui_agent 0.29.28, gui_treedb 0.17.95: gobj-js ^7.26.9, gobj-ui ^7.26.16 (2026-10-11)

Through gobj-ui 7.26.16: Forward onto an entry stamped for an earlier dialog
no longer closes a panel the reader has not left, and after a reload a Back
over a reopened panel closes it instead of being lost. Through gobj-js 7.26.9:
`jdb_init()` creates its topics.

## gui_agent 0.29.27, gui_treedb 0.17.94: gobj-js ^7.26.8, gobj-ui ^7.26.15 (2026-10-11)

Through gobj-ui 7.26.15: a link (or a menu click) back to the hash a panel was
opened on no longer closes the panel nor leaves the URL and the view on screen
disagreeing; a navigation made while the shell retires an overlay's history
entry has a bounded wait and says when it is replaced or dropped, and a menu
click waits for it too. Through gobj-js 7.26.8: `kw_set_subdict_value()` and
`jdb_update()`/`jdb_delete()` refuse a path they cannot write.

## gui_agent 0.29.26, gui_treedb 0.17.93: gobj-ui ^7.26.14 (2026-10-11)

Through gobj-ui 7.26.14: Back over a panel opened before a replace navigation
keeps the position, and closing a panel and navigating in the same turn no
longer undoes the navigation (both found and checked in Chromium and Firefox);
the window manager refuses the legacy form of its events (BREAKING for a
sender of them; none here).

## gui_agent 0.29.25, gui_treedb 0.17.92: gobj-js ^7.26.7, gobj-ui ^7.26.13 (2026-10-11)

Through gobj-ui 7.26.13: a panel that stays across navigation closes with Back
again after the view under it wrote its position with a replace, and that
position survives the close; no orphan history marker after a dropped back().
Through gobj-js 7.26.7: a path that is not a string is an error, not a
TypeError.

## gui_agent 0.29.24, gui_treedb 0.17.91: gobj-js ^7.26.6, gobj-ui ^7.26.12 (2026-10-11)

Through gobj-ui 7.26.12: a `back()` the browser dropped no longer closes the
overlay that waited for its marker, the gclass view header and the treedb
graph legend show data as text, and the markup check sees more shapes. Through
gobj-js 7.26.6: `kw_delete()` answers as C.

## gui_agent 0.29.23, gui_treedb 0.17.90: gobj-js ^7.26.5, gobj-ui ^7.26.11 (2026-10-11)

`check-markup` runs the script gobj-ui publishes
(`node_modules/@yuneta/gobj-ui/scripts/check-markup-strings.mjs`); the copies
under `scripts/` are gone. Through gobj-ui 7.26.11: more runtime data as text
(icon cells, schema editor selects, Tabulator list editors and filters, gclass
method chips), and a Back the browser dropped no longer swallows the next one.
Through gobj-js 7.26.4/7.26.5: path writers read a list as the reader does,
and a treedb template record keeps an own `__proto__` as a key.

## gui_agent 0.29.22, gui_treedb 0.17.89: gobj-js ^7.26.3, gobj-ui ^7.26.10 (2026-10-11)

Strings are text. Both yunos start with `set_strings_are_text(true)`: a plain
string given to `createElement2()` is always text, even when it starts with
`<`, and markup is asked for with `html_markup()`. The build runs
`scripts/check-markup-strings.mjs` over `src` (a literal markup, or markup built
with values, in a description stops it; `acorn` is a new devDependency for it).
Through gobj-ui 7.26.10 the window manager's events carry the window's name,
not the gobj.

## gui_agent 0.29.21, gui_treedb 0.17.88: gobj-js ^7.26.2, gobj-ui ^7.26.9 (2026-10-11)

Through gobj-ui 7.26.9: more runtime data shown as text (treedb topic cards
and info panel, schema editor, delete confirmation, column titles from a
schema `header`, traffic keys of the dev window), a node colour from
`__graphs__` is checked before it is painted, and Back after a window's
question answered by a button no longer leaves the app or gets swallowed.
Through gobj-js 7.26.2: a url the browser refuses publishes `EV_ON_OPEN_ERROR`
and retries, and the copies of a kw keep an own `__proto__` as a key.

## gui_agent 0.29.20, gui_treedb 0.17.87: gobj-js ^7.26.1, gobj-ui ^7.26.8 (2026-10-10)

Through gobj-ui 7.26.8: the labels the apps feed into the nav at run time
(`list-agents` hosts in gui_agent, the selected treedb in gui_treedb) are
text, never markup; a form with a table destroyed right after saving no longer
throws; Back closes the "unsaved changes" question again. Through gobj-js
7.26.1: a link restarted against a url that fails no longer delivers the old
close twice.

## gui_agent 0.29.19, gui_treedb 0.17.86: gobj-js ^7.26.0, gobj-ui ^7.26.7 (2026-10-10)

The libraries of gobj-js 7.26.0 and gobj-ui 7.26.7: `log_*()` substitute their
arguments again, a subscription filter on a false value matches, a link
stopped and started in the same turn keeps working, a json field that does not
parse is refused instead of saved as `{}`, and data shown in window titles and
remote gclass views is text, never markup. New locale keys `restore` (both
yunos) and `navigation` (gui_treedb).

## gui_agent 0.29.18, gui_treedb 0.17.85: gobj-ui ^7.26.6 (2026-10-10)

gobj-ui 7.26.6: icons a user adds, as data. A treedb of SDK 7.26.7+ has the
system topic `__icons__`; the treedb topics view shows it as a tab, and an
`icon` column names its nodes as `yi-u-<id>`. The form's `icon` column is a
picker that draws every icon beside its name; the `svg` of `__icons__` is a
text area with a live preview.

- New locale keys (en, es): `__icons__`, `left out`, `empty svg`, `svg too
  big`, `not an svg document`, `svg without size`, `svg without shapes`.

## gui_agent 0.29.17, gui_treedb 0.17.84: gobj-ui ^7.26.5 (2026-10-10)

gobj-ui 7.26.5: the schema editor's `←` (Schemas workspace,
`…/treedb_system_schema/edit/…`) lands where browser Back lands -- the
previous position -- instead of going up a level whatever came before.

- gui_agent `scripts/qa.mjs --check schemaback`: selects a yuno in the Schemas
  picker, moves between two topics of the editor, presses `←` and expects the
  first topic; then reloads on that position and expects it kept; and leaves
  the picker as it found it. It failed against 7.26.4 (the arrow went to the
  treedb) and passes against 7.26.5.

Tests 244 (gui_agent) and 67 (gui_treedb); deployed through the deploy round
and checked live (gui_agent: a clean console).

## gui_agent 0.29.16, gui_treedb 0.17.83: gobj-ui ^7.26.4 (2026-10-10)

Library floor only. gobj-ui 7.26.4: the treedb arrows go where browser Back
goes -- the route before this one (`yui_shell_previous_route()`) -- the topics
view's `←` and now also the graph's `← back`, which went to its fixed
`back_route`. Tests 244 (gui_agent) and 67 (gui_treedb); deployed through the
deploy round and checked live (gui_agent: a clean console).

## gui_agent 0.29.15, gui_treedb 0.17.82: gobj-ui ^7.26.3 (2026-10-10)

Library floor only. gobj-ui 7.26.3: in the treedb views, the `←` of an open
topic goes back to where the reader was -- the previous topic, the landing, or
the view they came from -- the same place browser Back goes, instead of always
the topic cards; its label is now `back`. (7.26.2 added the shell helper it
uses, `yui_shell_last_route_outside()`.) Tests 244 (gui_agent) and 67
(gui_treedb); deployed through the deploy round and checked live (gui_agent: a
clean console).

## gui_agent 0.29.14, gui_treedb 0.17.81: gobj-ui ^7.26.1 (2026-10-08)

Library floor only. gobj-ui 7.26.1 fixes the Developer window of both SPAs:
in the Collapsed view "Copy" copies each entry as it is on screen (a closed
branch as its one-line summary) instead of every payload laid out, and the
TRACES row scrolls on its own instead of pushing the whole window sideways.
Tests 244 (gui_agent) and 67 (gui_treedb); deployed through the deploy round
and checked live (gui_agent: a clean console).

## gui_treedb 0.17.80: maplibre-gl ^6.13.0 (2026-10-07)

Dependency floor only; no map is mounted (maplibre-gl is here for the
`resolve.dedupe` of gobj-ui's peers). gui_agent declares no maplibre and is
unchanged. Tests 67, validate-locales OK; deployed and checked live (login,
shell mounted).

## gui_agent 0.29.13, gui_treedb 0.17.79: vite ^8.3.3 (2026-10-06)

Build tool floor only. vite 8.3.3 fixes the dev server (`fs.serve` is now
checked for `?vite-wasm-instance` too, `safeModulePaths` holds ids instead of
URLs) and drops the query from the filename passed to `transformIndexHtml`.
Tests 244 (gui_agent) and 67 (gui_treedb), validate-locales OK; deployed and
checked live (login, shell, a clean console).

## gui_agent 0.29.12, gui_treedb 0.17.78: vite ^8.3.2, maplibre-gl ^6.12.0 (2026-10-04)

Build tool and dependency floors only. Neither SPA mounts a map (maplibre-gl
is in gui_treedb for the `resolve.dedupe` of gobj-ui's peers). Tests 244
(gui_agent) and 67 (gui_treedb), validate-locales OK; deployed and checked
live (login, shell, a clean console).

## gui_agent 0.29.11, gui_treedb 0.17.77 + gobj-ui ^7.26.0 (2026-10-03)

Goes with SDK 7.26.0, and works with older ones.

- **A burst of links costs two re-reads, and a failed one no modal.** The
  topic tables (gobj-ui 7.26.0 `C_YUI_TREEDB_TOPICS`) re-read a linked
  parent only when its row is loaded, one read at a time per parent; a
  re-read that fails -- a parent deleted with `force`, its children told
  `UNLINKED` one by one -- is a warning in the console, not the error modal
  of every open viewer.

## gui_agent 0.29.10, gui_treedb 0.17.76 + gobj-ui ^7.25.26 (2026-10-03)

- **The topic tables follow a link made by somebody else.** SDK 7.26.0
  turns `with_link_events` on by default: a link arrives as
  `EV_TREEDB_NODE_LINKED` / `UNLINKED`, not as the parent's update, and the
  table (gobj-ui `C_YUI_TREEDB_TOPICS`) left the parent's hook column as it
  was until the topic was read again. gobj-ui 7.25.26 re-reads the parent on
  the link event. Works with older backends too (they never publish them).

## gui_agent 0.29.9 + gobj-ui ^7.25.25 (2026-10-03)

- **The schema editor warns before deleting a column with data behind it**
  (gobj-ui 7.25.25): before the confirm it reads the topic's records, up
  to the first holding a value in that column, and says the records keep
  those values while no reader shows them any more -- or that it could not
  read them, or that it stopped at the cap. Four new locale keys (en, es).

## gui_agent 0.29.8, gui_treedb 0.17.75 + gobj-ui ^7.25.24 (2026-10-02)

- **gui_agent: the bottom bar of a phone no longer clips its fifth item.** At
  360px the five labelled items (Commands, Terminal, Schemas, Users,
  Scenarios) scrolled: 29px over in Spanish, 5px in English, because Bulma's
  `.level` put a 0.75rem gap between items that already carry their padding.
  gobj-ui 7.25.24 drops that gap from its icon bar; measured with the real
  Bulma in Chromium and Firefox, both locales fit (19px to spare in Spanish,
  the longest). gui_treedb takes the same library for its own icon bar.

## gui_agent 0.29.7, gui_treedb 0.17.74 + gobj-js ^7.25.9, tabulator-tables ^6.6.1 (2026-10-01)

Goes with SDK 7.25.21 (agent + control center), and works with older ones.
Deploy it before, or together with, a control center of SDK 7.25.21.

- **A watch through the control center says it takes the pushes too.** The
  control center of SDK 7.25.21 no longer says it for every client (a
  `ycommand` watch through it got readings it could not handle): it passes
  `__relays__: ["EV_YUNO_STATS"]` on to the agent only when the client wrote
  it. The live view now writes it on the watch it sends through the control
  center, as it already did on a direct one. With that control center an
  older gui_agent is refused the watch and polls the node.
- **The editor names the same refused step parameter as the control center.**
  It looked for a framework key (`__x`) over the whole line before looking
  for a reserved one, so `cmd id=1 __x=2` was refused for `__x` here and for
  `id` by the control center. Now each word is checked for both, in order,
  as `check_step_command()` does.
- The comments that dated the agent's `__relays__` check to SDK 7.25.16 name
  7.25.21, the release that carries it.
- The text on the Monitor's rates says which services compute their own
  `<dir>Msgsec` on a timer (app B's gates, the control center of SDK
  7.25.21) and which on the reading (a `C_IOGATE`/`C_CHANNEL` below a
  service). No code change.
- Both SPAs take `tabulator-tables` `^6.6.1` (its only change: `rangeEdited`
  also emits the changed cells; no SPA listens to it). gui_agent 244/244,
  gui_treedb 67/67, and gobj-ui's suite 1047/1047 against 6.6.1.
- Both SPAs take `@yuneta/gobj-js` `^7.25.9` (SDK 7.25.21): the subscription
  fixes (a repeated or renamed subscription, the subscription given to
  `gobj_unsubscribe_list()`) and traces that mask credentials.

## gui_agent 0.29.6 (2026-09-30)

Goes with SDK 7.25.21 (agent + control center), and works with older ones.

- **A direct watch says it takes the pushes.** The agent now refuses a
  `watch-yuno-stats` whose requester does not carry
  `__relays__: ["EV_YUNO_STATS"]` (a `ycommand` that asked for a watch got
  pushes its client did not know). The live view of a scenario with an
  `agent_url` writes the marker on its watch; without it that agent refused
  the watch and the node was polled. Behind a control center nothing changes:
  the control center removes a client's own marker and writes its own.
- **The editor refuses a step parameter that starts with `__`**
  (`scenario framework step parameter`): the agent sets the parameters of the
  line over the kw, so `__md_iev__=x` replaced the routing of the step's
  answer and `__username__=` the user the control center stamps. The control
  center refuses the same, at the save and at the run.

## gui_agent 0.29.5 (2026-09-30)

- **"For TreeDB" gives each agent its own domain.** The connections export
  built an agent's url from the node's name (`wss://artgins:1993`): it read
  the certificate out of the agent's `view-config`, where the real one is a
  global override (`"agent_secure_port.crypto"`) the walk does not see, and
  fell back to the node. The scan asks the agent's secure gate `view-cert`
  instead (`command-agent service=agent_secure_port command=view-cert`): the
  CN of the certificate it has LOADED and the port of its url --
  `wss://agent.artgins.com:1993`, `wss://agent.example.com:1993`,
  `wss://agent.north.app.example:1993`... A CN that is not a hostname
  (the package's self-signed `yuneta_agent.yuneta.io`) or an agent that does
  not answer falls back to `view-config` and the node's name, as before.

## gui_agent 0.29.4 (2026-09-30)

- **Two editors of one scenario.** The live view keeps the revision the
  scenario was read at (`__md_treedb__.g_rowid`, which the control center
  answers since SDK 7.25.16, from the list and from each save) and sends it
  with a save of the same scenario: when somebody saved it after it was
  opened, the control center refuses and the editor says so (`scenario
  changed since read`) instead of the last writer silently winning. A save
  under another name, confirmed first, is an overwrite and sends none. With a
  control center older than 7.25.16 there is no revision, and nothing
  changes.

## gui_agent 0.29.3 (2026-09-30)

Fixes of the Scenarios workspace, found running a stress scenario end to
end from it. Goes with SDK 7.25.15 (control center + agent), and works with
older ones.

- **The agents' watches are stopped when the view leaves them.** Disconnect,
  the view being stopped and another scenario being shown now send
  `watch-yuno-stats stop=1` to every node that pushes (or may: its watch not
  answered yet). Behind the control center a watch pushed on until its ttl
  (60 s), on nodes that may be under a stress test.
- **Readings of the scenario shown before are dropped.** Every request
  carries the generation of the scenario shown (`monitor_gen`); an answer, or
  a reading pushed by the old watch, of another generation -- or of a key on
  another node -- used to land on the card of the same key and mix two yunos'
  counters into a false rate.
- **One control at a time.** The buttons are off while a control runs; every
  request carries its number (`monitor_seq`) and phase, and an answer of
  another one is dropped (a second confirm could take the first run's answer).
  A **restart goes in phases** -- stop, the resets, start -- each sent when
  every answer of the one before is in (a reset landing after the start zeroed
  the new run's first figures); a reset that fails does not stop it, anything
  else does. A control run from here not answered within 30 s per phase, or
  cut by a link drop, says *no answer in time* / *interrupted* instead of
  staying "running". Restart is offered only when the scenario has a stop:
  through the control center it failed without one.
- **A watch the control center could not dispatch** (the node's agent not
  connected there) is asked again at the next renewal, with the reason in the
  status line, cleared by the next good reading; it no longer turned that node
  to polling for the rest of the session. Only a refusal of the watch itself
  (an older agent, a control center that does not relay) does.
- **A yuno that stops keeps no figures**: its pushed `state` clears its cpu,
  rates and queue, as the polled path did.
- **The editor refuses a step parameter that selects the yuno**
  (`scenario reserved step parameter`): named like a parameter of
  `command-yuno` or a column of the agent's `yunos` topic, it made the step go
  to another yuno or to none. A scenario id may not start with a dot, and has
  200 characters at most -- the control center's rules.
- The list opens a row clicked while it re-reads, and re-reads once more when
  a save or a delete landed during a read. Its search box is an event.
- The direct link (`C_MONITOR_LINK`) tears its transport down on the next
  cycle instead of inside the transport's own `EV_ON_ID_NAK` publish, and lets
  go of the login's refreshes when stopped. The view stops listening to it when
  it fails, and disconnects it when stopped.
- The units of the refresh and window selectors (`s`, `min`) change language;
  a control's result keeps its key instead of the text of the language it was
  written in.

## gui_agent 0.29.2, gui_treedb 0.17.73 + tabulator-tables ^6.6.0 (2026-09-29)

- **Tabulator 6.6.0.** A minor release, additive for these apps: a fill
  handle for range selection (opt-in, `selectableRangeFill`; neither app
  selects ranges), `initialValue` when entering edit mode (the `input` and
  `textarea` editors read `editorParams.initialValue`, and `editorParams`
  defaults to `{}`, so an editor with no params is unchanged), and a Bootstrap
  5 theme border (not used). One copy per app, gobj-ui's included.

## gui_agent 0.29.1 (2026-09-29)

- **The scenarios list reads itself again whenever its tab is shown**, so the
  runs it counts are the ones made since -- from the live view, or by another
  operator. It only did on a save or a delete, so a run left the count stale
  until Refresh. Being shown is the operator asking, not a poll: nothing is
  asked while the tab is hidden.

## gui_agent 0.29.0 (2026-09-29)

- **Scenarios workspace, in place of Monitor and Statistics.** A scenario --
  yunos watched together, the links of their messages, the commands of their
  actions -- is now the control center's (`treedb_controlcenter`, SDK
  7.25.14), not the browser's. Three fixed tabs: **Scenarios**
  (`C_SCENARIOS`, the ones the control center keeps; a click opens one),
  **Yunos** (the nodes->yunos tree: ticking yunos watches them as cards --
  what Statistics was) and **Live** (`C_AGENT_MONITOR`: the graph and the
  charts, or the cards of every counter, `view.mode`). The scenario watched
  lives in `C_AGENT_CONFIG` with its source (`saved`, `selection`, `local`)
  and every tab changes it there (`EV_MONITOR_SCENARIO_CHANGED`).
- **Actions instead of a test block**: `start`, `pause`, `resume`, `stop`,
  `report`, each a list of steps to ANY yuno of the scenario (a step with no
  service goes to the yuno's, as the control center does). A saved scenario is
  RUN by the control center (`run-scenario`: one step after the other, the run
  written) and its runs are listed (**Runs**); any other one runs from here.
  What an action answered, step by step, opens in a dialog -- which is what a
  Report is for.
- *New*, *Save* (to the control center, asked first when it would write
  another name; to the browser when the control center keeps none) and
  *Delete* (a saved one, with its runs). The old form in browsers -- `name`
  and a `test` block -- is read and converted.
- **Statistics removed**, and its two preferences (layout, auto-refresh) with
  it; `C_AGENT_STATS` is gone. The rail has five workspaces again.
- **Users**: the workspace's home route `/users/node` (mounted with no yuno)
  asks nothing -- an empty `agent_id` reaches the FIRST agent of the control
  center.
- New i18n keys (en, es) for the Scenarios workspace.

## gui_agent 0.28.0 (2026-09-29)

- **Users workspace.** The users each yuno lets in, and their roles, managed
  from the console: every yuno that authenticates keeps its own store (each
  node's agent, each control center -- 1996 and 1997 are two), so the picker
  is the nodes->yunos tree, and a tab (`C_AGENT_USERS`) manages one store.
  The picker asks each yuno whether it keeps users (a `C_AUTHZ` with its
  `treedb_authzs`) and whether it is the master of them; a read-only replica
  is marked, and its tab turns the writes off. A tab lists the users (roles,
  enabled, protected, sessions, created); a row opens its sheet (roles as
  checkboxes, Save roles, Disable/Enable, Delete), and *New user* creates one.
  Every write is a `C_AUTHZ` command over the agent (`create-user`,
  `enable-user`, `disable-user`, `delete-user` with `force` when the user
  holds roles), confirmed first when it drops sessions or deletes. A role is
  a `link-nodes` / `unlink-nodes` on `treedb_authzs`, never
  `update-user role=`, whose autolink replaces every role the user holds by
  that one. Verified live on the two control centers (read) and, with a test
  user created and deleted, on a local managed yuno (every action) and on the
  local agent, where the role link is refused -- the operator has no role in
  that agent's store, and `link-nodes` checks `update` on its own.
- `C_STATS_NODES` takes `with_authz_check`: the same `services` probe that
  finds treedbs for Schemas finds users stores for Users (`probe_kind()`).
- New i18n keys (en, es): `users`, `new user`, `create user`, `delete user`,
  `enable user`, `disable user`, `save roles`, `roles`, `sessions`, `created`,
  and the rest of the Users workspace.

## gui_agent 0.27.0 (2026-09-29)

- **Monitor: pushed through the control center too, per node.** The watch is
  asked of every node of the scenario (through `command-agent` when the
  scenario says `node`), and `C_AGENT_LINK` re-publishes the `EV_YUNO_STATS`
  the control center relays; each event is matched to its node by the
  `monitor_node` the watch was tagged with. A node that refuses the watch --
  an agent older than the command, or a control center that does not relay
  the event -- is polled, the others keep being pushed. The watch is renewed
  every third of the `ttl` the agent answers. Verified with app B's two
  nodes through the new control center: node A pushed at ≈500 msg/s, node
  B (older agent) was polled.

## gui_agent 0.26.0 (2026-09-29)

- **Monitor: the readings pushed by the agent.** On a direct link the view
  asks for the agent's new `watch-yuno-stats` (SDK, Unreleased) and takes the
  `EV_YUNO_STATS` it sends -- state, cpu and service stats of each yuno every
  period -- instead of polling. A hidden tab stops the watch, a visible one
  asks again, a change of interval or of scenario replaces it. An agent that
  does not know the command answers with an error and the view falls back to
  polling, with one warning. Through the control center it still polls.
  Verified against app B's node A running the new agent (≈500 msg/s,
  start and stop of the stress test) and against an older agent (fallback).
- `C_MONITOR_LINK` declares `EV_YUNO_STATS` public; a reading pushed or
  polled goes through one path (`apply_reading`). A history row takes a
  reading as fresh within a period and a half, so a pushed reading keeps its
  own phase against the view's timer.

## gui_agent 0.25.0 (2026-09-29)

- **Monitor through the control center.** A scenario can say `node` instead
  of `agent_url`: every command goes as `command-agent agent_id=<node>` on the
  console's own control-center link, so one scenario spans several nodes (a
  `node` per yuno), no token leaves the BFF, and the node's agent needs no
  certificate a browser trusts. A yuno's `key` names it in `links` and `test`
  when two nodes carry the same id. The view subscribes to the shared link
  only while it connects or monitors, lets through only its tagged answers and
  skips the dispatch acks. Verified with five yunos on app B's two nodes,
  and a start/stop of the stress test through the control center at 500
  msg/s.
- **Links proposed from the configs.** *Propose links* in the scenario editor
  reads every yuno's `view-config` and proposes A → B when A connects to a
  port B listens on (`__input*_url__`/`__top*_url__` vs
  `__output*_url__`/`target_url`; local addresses on the same node). It
  rewrites only the text being edited. On the stress yunos it proposed exactly
  the three real links.
- **The graph stacks independent chains as bands** instead of interleaving
  their columns.
- Every parameter of a reading now travels in the command line, for both
  transports (`stats-yuno id=… service=…`).
- New i18n keys (en, es): `monitor via control center`, the four `monitor
  propos*` / `monitor links proposed*` keys, `scenario bad node`, `scenario
  agent url or node`, `scenario needs a place`; `monitor scenario help`
  rewritten.

## gui_agent 0.24.0 (2026-09-29)

- **Monitor: test controls.** A scenario with a `test` block gets Start,
  Pause, Resume, Stop — each a list of commands of the generator, sent in
  order as `command-yuno` — and Restart (stop, every yuno asked to zero its
  counters with `stats-yuno stats=__reset__`, the history cleared, start).
  The view knows nothing of any generator: the commands are data of the
  scenario, validated like the rest (a name and `key=value` parameters
  without spaces). Each control is confirmed in a dialog listing what it will
  send, stop and restart in red; the generator's last answer is shown beside
  the buttons. Only while monitoring: a dialog answered after a drop sends
  nothing and says so. Without `test` (production) there is no control.
  Verified against app B's node A at 500 msg/s: each control moved
  the three yunos as expected.
- New i18n keys (en, es): `monitor test`, the five control names, their
  confirmations (arrive as variables), `monitor commands that will run`,
  `monitor control not sent`, `scenario bad test`, `scenario bad test command`.

## gui_agent 0.23.0 (2026-09-29)

- **New workspace: Monitor** (`/monitor/live`, `C_AGENT_MONITOR`). The yunos
  of one test, live: a left-to-right graph of the yunos in the order the
  messages flow — each card with cpu %, messages per second in and out, queue,
  and what the agent says of the yuno — with the rates on the edges, and two
  `C_YUI_UPLOT` charts (messages per second, cpu) over a 5-60 minute window.
  What it watches is a scenario written as JSON in the view (agent url, yunos,
  links), validated with a message that names the culprit, and kept in
  `C_AGENT_CONFIG` with the reading interval and the window.
- **A direct link to one agent** (`C_MONITOR_LINK`, service `monitor_link`):
  the first transport of this console that does not go through the control
  center. It fetches the access_token from the BFF (`POST /auth/token`), so
  this plane's BFF needs `expose_access_token: true` — `auth_bff` 1806 on
  `artgins.yunetacontrol.com` has it since its config v3. The token follows
  the login's refreshes; one identity NAK asks for a fresh token, a second one
  gives up and says the agent refused the user.
- **The readings are polled** (1-30 s, default 2 s, visible tab only): the
  Statistics polling exception, extended to this view on 2026-09-29 until the
  agent can push them. Each is a `list-yunos` plus two `stats-yuno` per yuno
  (`service=__yuno__` for the cpu, the yuno's own service for the counters).
  Found on the way: `service` has to travel in the command LINE, because
  `C_IEVENT_CLI` takes `kw.service` as the service the command is addressed
  to.
- New i18n keys (en, es): the `monitor *` family, and the `scenario *` keys of
  the validator, which arrive as variables.

## gui_agent 0.22.99, gui_treedb 0.17.72 + gobj-ui ^7.25.23 (2026-09-25)

- **Both: vite `^8.3.1`, gobj-ui `^7.25.23`, maplibre-gl 6.11.2.** Build tool
  and dependency floors only, no code change. Neither SPA mounts a map, so the
  new maplibre (gobj-ui's peer floor, and a `resolve.dedupe` entry of both)
  changes no screen. gui_treedb declares `maplibre-gl` `^6.11.2`.

## gui_agent 0.22.98, gui_treedb 0.17.71 + gobj-ui ^7.25.22 (2026-09-25)

- **Both: gobj-ui ^7.25.22, a raw-json drill in flight when the session drops
  is answered.** The topics and graph views keep the drilled paths they sent
  and, on the disconnect edge, answer each one `the connection dropped`: the
  stub stops showing "loading" and a click after the reconnect asks again.
  Before, a drill sent just before a drop was never answered and its stub was
  dead for the life of the viewer. gui_treedb was hit (its `C_TREEDB_VIEW`
  keeps the same view on a plain reconnect); gui_agent was not, its
  `C_AGENT_TREEDB_LINK` already answers every routed request on the close,
  and the view now drops that second answer with a warning instead of
  showing it twice.
- **gui_treedb: new i18n key `the connection dropped`** (en, es). gui_agent
  already had it.
- Each entry of this CHANGELOG says what changed. The 0.22.96 entry about
  the console's JSON viewer is corrected: the console was the viewer's
  subscriber by the CHILD model and did not declare `EV_EXPAND_PATH`, so
  each click logged *"Event NOT DEFINED in state"*; it was not silent.

## gui_agent 0.22.97, gui_treedb 0.17.70 + gobj-js ^7.25.8 (2026-09-25)

- **Both: gobj-js ^7.25.8, the publish twin rule (security).** Up to gobj-js
  7.25.7 `gobj_publish_event()` handed every subscriber the same kw and applied
  each subscription's `__local__`/`__global__` to it, so one subscription
  changed what every later subscriber and the publisher saw, and the
  `__filter__` of a later subscription was evaluated on the altered kw. Now a
  subscription with `__local__`/`__global__` gets its own shallow twin, and
  `C_IEVENT_CLI` injects an event on a copy instead of writing its ievent stack
  into the published kw. Neither yuno sets `__global__` or `__local__` in a
  subscription, so nothing here changes behaviour: this release takes the
  fixed runtime. No code change in either yuno.

## gui_agent 0.22.96, gui_treedb 0.17.69 + gobj-js ^7.25.7, gobj-ui ^7.25.21 (2026-09-25)

- **gui_agent: a comparison has a deadline and a round number.** One owner
  that never answered `diff-schema` kept Differences off ("comparing") for the
  life of the tab, and a click sent nothing: only a drop brought it back. The
  comparison now has a 30 s `C_TIMER` (`diff_deadline`) like the Save's: when
  it fires, the silent owners are named in an error line and at the top of the
  report (key `differences unanswered`), and the report shows what came. Its
  requests carry `diff_round`, so an answer of an earlier comparison is not
  counted in the next one, and an answer after the round ended is logged as a
  warning instead of dropped in silence. The deadline is cleared by a drop, an
  Apply and `mt_stop`. (Inherited: the comparison never had one.)
- **gui_agent: Save says why it is off out of session.** 0.22.95 turned Save,
  Differences and Apply off out of session and said all three show `not
  connected to an agent`; Save went off still reading `save schema`, its name
  set once at build. Its `title`, `aria-label` and both `data-i18n-*` now follow
  the state as the other two do (`no schema owner in this yuno` when the yuno
  has none). (New in 0.22.95.)
- **gui_agent: a `__collapsed__` stub in a console answer is answered.** The
  console hosted its JSON viewer with no `subscriber`, so by the viewer's
  CHILD model the console itself (its parent) was the subscriber, and it did
  not declare `EV_EXPAND_PATH`: a click on a stub (`print-tranger expanded=1`
  collapses every list and dict above 100 items) logged *"Event NOT DEFINED
  in state"*, and the stub stayed on "loading" and ignored every further
  click. The console now answers it with
  the key `this part cannot be loaded here` (`by_design`): the answer came
  whole; type the command again with `path=` to read the part. (Inherited.)
- **Both: gobj-js ^7.25.7** (`KW_CREATE` over a null or scalar middle segment
  answers the default instead of throwing) **and gobj-ui ^7.25.21** (a drill of
  the topics/graph raw-json viewer asked out of session, or refused by the
  transport, is answered instead of leaving its stub on "loading" -- the
  treedb tab of gui_agent and gui_treedb's treedb view host both).

## gui_agent 0.22.95, gui_treedb 0.17.68 + gobj-js ^7.25.6, gobj-ui ^7.25.20 (2026-09-25)

- **gui_agent: "unsaved changes" stays after a Save that never landed.** The
  `saved-schema` re-read of a Save cut by a drop took an ERROR answer -- the
  owner yuno down or restarting on the reconnect -- or one that is not a list
  as "no draft", and with every owner answering that way it put "unsaved
  changes" out and took the warning colour off Save over a draft that was
  never saved. A refusal proves nothing, as a round cut short by its deadline
  proves nothing: the mark stays, and a warning names the owner and its
  words. (New in 0.22.94.)
- **gui_agent: Save, Differences and Apply are off out of session.** A drop in
  `ST_READY` starts no re-discovery -- the tab stays in `ST_READY` with its
  tree up -- and the three buttons, gated on the state alone, stayed live:
  Save and Differences only logged "not in session", and Apply opened its
  dialog, whose Confirm took the tree down, failed to send and left the tab in
  `ST_IDLE`. They are off now until the session is back (tooltip `not
  connected to an agent`); an Apply confirmed from a dialog left open across
  the drop is refused before the tree goes, and Save / Differences out of
  session say it in a toast. The 0.22.94 entry below said the buttons were off
  during the re-discovery "after a Save, an Apply, a drop": a drop starts
  none, and the README now says what happens instead. (Inherited, in
  functions 0.22.94 changed.)
- **gui_treedb: the "no session" of a subtree the tranger view cannot load is
  a key** (gobj-ui 7.25.20's `EV_SUBTREE_ERROR {i18n}`), so the stub changes
  language with the app.
- **Both: gobj-js ^7.25.6** (`kw_find_path()` answers as C: a bad kw or a null
  middle segment gives the reader's default) **and gobj-ui ^7.25.20** (the
  subtree stub's key and warning, the `__graphs__` refusal of an earlier load
  ignored, the create echo that marked unsaved graph edits as saved, the schema
  editor's write out of session).

## gui_agent 0.22.94, gui_treedb 0.17.67 + gobj-js ^7.25.5, gobj-ui ^7.25.19 (2026-09-24)

- **gui_agent: Save, Differences and Apply are off outside `ST_READY`.**
  Their events are ST_READY's, and the toolbar was shown whenever a tree
  existed: during every re-discovery (after a Save, an Apply, a drop) the tree
  of before stays on screen, and each click answered *"Event NOT DEFINED in
  state"* -- Apply even lit from the old saved schemas. The three buttons are
  disabled there now; Apply's tooltip says `loading`, `applying` or
  `not connected to an agent`. (Inherited; much more visible since 0.22.91,
  whose save deadline ends in a re-discovery.)
- **gui_agent: a discovery has a deadline.** `services`, and then the
  `treedb-info` of each treedb, are under one 30 s `C_TIMER`
  (`discover_deadline`). A node's agent that stays silent used to keep the tab
  in ST_DISCOVERING for good; now the tab goes to ST_EMPTY with the notice
  `discovery unanswered` (new key), and an answer after the deadline is
  logged and builds nothing.
- **gui_agent: a re-discovery that finds nothing takes the old tree down.**
  An error answer (the node's words become the notice) or no treedb went to
  ST_EMPTY with the old views and toolbar still up and the notice hidden.
  (Inherited.)
- **gui_agent: a late answer of a `save-schema` or `saved-schema` round is
  said.** After its deadline (or a drop) it returned before the only check
  that logs, so a node's `-1 "cannot write ..."` was lost with no trace; it is
  a warning now with the owner, the round, the result and the comment, as
  late apply answers are. (New in 0.22.91.)
- **gui_agent: "unsaved changes" goes out when a Save cut by a drop did
  land** -- when the `saved-schema` re-read on the reconnect is answered by
  every owner and shows no draft. (New in 0.22.91.) And a write in a DATA
  treedb no longer lights it: only `treedb_system_schema` holds drafts
  (`EV_RECORD_WRITTEN` carries `treedb_name`, which the tab ignored).
- **gui_agent: the local echo of a delete carries the node the treedb
  answered** (C's delete-node answers the node deleted), not the record the
  view sent; a comment said a delete answers nothing.
- **gui_agent README:** the draft model (an edit is a draft, Save publishes,
  Apply installs; what lights what) replaces "a write marks the button until
  the next apply", and the graph paragraph says the same.
- **gobj-ui 7.25.19** (both yunos): the treedb table publishes a delete to its
  host and says `created` for its +New (gui_agent's Schemas tab hears a delete
  made in the table now); the schema editor shows a treedb or topic NAME as it
  is in its notices (a topic `nodes` was *"Nodos"* in Spanish); an echo of a
  `__graphs__` record pays a refused write owed on its topic; `C_YUI_NODE` and
  the topic form declare the events of the children they host.
- **gobj-js 7.25.5** (both yunos): `kw_get_str()` logs a value that is not a
  string with or without `KW_REQUIRED`, as C; every read of it in both yunos
  reads a string (audited).
- **Locales (both):** `raw json viewer unavailable` (a toast key of the treedb
  views, passed as a variable, so validate-locales never saw it missing) and
  `this part cannot be loaded here` (gobj-ui 7.25.19); gui_agent also
  `discovery unanswered`. validate-locales: OK in both.
- **Tests:** gui_agent +15 (`c_agent_treedb.wiring.test.js` +14,
  `c_agent_treedb_link.wiring.test.js` +1), red on 12 against 0.22.93.

## gui_agent 0.22.93, gui_treedb 0.17.66 + gobj-js ^7.25.4 (2026-09-24)

- **gobj-js 7.25.4.** `kw_get_int()` and `kw_get_real()` answer like the C
  readers: `KW_EXTRACT` takes out only a number (it deleted any value before
  looking at its type, so a value of another type was lost), a value that is
  not a number is logged with or without `KW_REQUIRED`, `KW_WILD_NUMBER` reads
  a boolean, a string or `null`, and `kw_get_int()` truncates with
  `Math.trunc()` instead of `parseInt()` (which read `1e-7` as 1).
  `kw_get_str()` with `KW_EXTRACT` takes out only a string.
- Audited with it: neither yuno calls `kw_get_int()`/`kw_get_real()`, and no
  code of them passes `KW_EXTRACT` or `KW_WILD_NUMBER` to a typed reader. The
  library code they mount (gobj-ui) reads only numbers it wrote itself. No
  code change in the yunos.
- validate-locales: OK in both yunos; no new key.

## gui_agent 0.22.92, gui_treedb 0.17.65 + gobj-ui ^7.25.18 (2026-09-24)

- **gobj-ui 7.25.18.** The treedb topics and graph views (both yunos) publish
  `EV_RECORD_WRITTEN` with the fields they name: `treedb_name` and `record`
  were read from the answer's command frame, which carries back only
  `__md_command__`, so they arrived empty through `C_AGENT_TREEDB_LINK` and
  `C_IEVENT_CLI` alike. No code of these yunos read them (gui_agent forwards
  its own treedb name, gui_treedb ignores the event), so nothing changes for
  the operator; the event now says what it claims.
- Audited with it: every read of a command frame in gui_agent and gui_treedb
  (`C_TRANGER_VIEW`'s `req_id`/`purpose`/`topic_name`/`key`/`path`,
  `C_TREEDB_LINKS`'s `service`, the command name everywhere else) reads only
  what its request put in `__md_command__`. No code change in the yunos.
- validate-locales: OK in both yunos; no new key.

## gui_agent 0.22.91, gui_treedb 0.17.64 + gobj-ui ^7.25.17, gobj-js ^7.25.3 (2026-09-24)

- **gui_agent: a Save and a `saved-schema` round have a deadline.** Each owner
  answers once, when it is done, so a silent one kept the round open until the
  session dropped or the page was reloaded -- and since 0.22.90 Apply waits for
  a Save, so Apply stayed off with it. Each round now has its own 30 s
  `C_TIMER` child (`save_deadline`, `saved_deadline`), like the apply steps.
  When it fires, what is owed is settled as failed and the silent owners are
  named: a Save ends (Save and Apply come back, the drafts stay marked, the
  node is read again; toast key `save unanswered`), a `saved-schema` round
  ends with what came (Apply stays off for the silent owners; toast key
  `saved schemas unanswered`).
- **gui_agent: a Save cut by the drop is followed by a new `saved-schema`
  read.** It may have landed, and what is saved is what Apply offers and which
  topics are drafts; the round was asked again on the next open only when a
  `saved-schema` round was the one cut.
- **gobj-ui 7.25.17.** In the treedb graph (both yunos), a refused
  `__graphs__` write reaches the engine through the real transports (it was
  read from a `record` the answer does not carry: an ERROR was logged and Save
  was not lit again). In the schema editor (gui_agent), the busy body of a
  write is `inert` (the keyboard sent row actions `ST_SAVING` does not
  declare), a write marks the topic of its record rather than the one on
  screen (an import from the topics screen marked nothing), and the reason a
  load failed changes language.
- **gobj-js 7.25.3**: `kw_get_bool()` logs a value that is not a boolean, as
  C. The only `kw_get_bool()` of these yunos reads `options.create`, a
  boolean.
- New locale keys, en and es, gui_agent: `save unanswered`,
  `saved schemas unanswered`. validate-locales: OK in both yunos.
- **gui_agent README**: the deadlines of the Save and the `saved-schema`
  round, with the table of what each timeout does.

## gui_agent 0.22.90, gui_treedb 0.17.63 + gobj-ui ^7.25.16, gobj-js ^7.25.2 (2026-09-24)

- **gui_agent: Apply waits for a Save in flight.** The Apply button stayed lit
  while a `save-schema` was unanswered. Confirmed before the save answered,
  the apply took every answer for its own sequence and dropped the save's, so
  `save_left` never came back to 0 and Save stayed off for good. Now the button
  is off while a save is in flight (tooltip key `apply waits for the save`),
  and an Apply that arrives anyway is refused and logged.
- **gui_agent: the Apply dialog follows what it shows.** It lists the saved
  schemas Apply would install. A Save or a new `saved-schema` round now closes
  it and says `the saved schemas changed: open apply again`; left open, it
  listed the changes from before the Save. Its Apply outside `ST_READY` is
  refused and said (`the tab is busy: open apply again when it is ready`); it
  answered *"Event NOT DEFINED"* in `ST_DISCOVERING`.
- **gui_agent: no answer is dropped with no word.** A late answer of an apply
  step (after its deadline, or after the apply ended), and an answer of the
  tab's other requests that lands during the apply, are logged as warnings.
- **gui_agent: the `save-schema` and `saved-schema` rounds are counted for the
  page**, not per tab. A tab opened again on the same yuno started at round 1
  and could take the answer of the closed tab's round 1 as its own.
- **gobj-ui 7.25.16.** In the schema editor (gui_agent), a Refresh sent while
  writes are in flight waits for them, and the Save of a form when a reload is
  owed opens the form again on the schemas read, with the operator's changes.
  In the treedb graph (both yunos), a refused `__graphs__` write keeps Save lit
  until a Save writes it. The shell dialogs' default labels are i18n keys.
- **gobj-js 7.25.2**: `kw_get_list()`, `kw_get_dict()` and `kw_get_bool()`
  answer like the C readers. No code of these yunos relied on the old answers
  (`kw_get_bool` of `options.create` reads a boolean).
- New locale keys, en and es. gui_agent: `apply waits for the save`,
  `the saved schemas changed: open apply again`,
  `the tab is busy: open apply again when it is ready`, and the two of the
  schema editor
  (`the schemas shown may be out of date: they are read again, and the form opens again on them with your changes`,
  `the schemas were read again and what the form was editing is not there any more`).
  gui_treedb: `ok` (the default label of `yui_shell_confirm_ok()`).
  validate-locales: OK in both yunos.
- **gui_agent README**: the tab builds the tree and each treedb's viewer
  (`C_AGENT_TREEDB_VIEW`) mounts its view; the states list names the four
  Apply states; the request contract has examples (the `{result: -1,
  comment}` of a drop or a deadline, the deadline of a `__files__` write).
- **CLAUDE.md**: the release rules say what is done: two version lines, and a
  tag per yuno version (`gui_agent-0.22.90`, `gui_treedb-0.17.63`).
- Tests: `src/c_agent_treedb_apply.wiring.test.js`, red on 13 of 13 against
  0.22.89.

## gui_agent 0.22.89, gui_treedb 0.17.62 + gobj-ui ^7.25.15, gobj-js ^7.25.1 (2026-09-24)

- gobj-ui 7.25.15. In the Schemas tab (gui_agent), a move of the url while a
  dialog of the schema editor is open closes that dialog and says so, and a
  confirmation answered after such a move does nothing. In the treedb graph
  (both yunos), a Save of the arrangement that the backend refuses is written
  again at the next Save.
- gobj-js 7.25.1: `kw_get_str()` returns its default as given, not as a
  string. No code of these yunos depended on the old behaviour.
- New gui_agent locale key, en and es: `the view moved: open the dialog
  again`. validate-locales: OK in both yunos.
- Comments and test titles say what they check.

## gui_treedb 0.17.61 + gobj-ui ^7.25.14 (2026-09-23)

gui_treedb moves to gobj-ui ^7.25.14. After a drop, `C_YUI_TREEDB_TOPICS` reads
every open topic table again once the transport is in session, so a node that
another writer created, changed or deleted during the drop shows. No new locale
key; validate-locales: OK.

## gui_agent 0.22.88 + gobj-ui ^7.25.14 (2026-09-23)

gobj-ui 7.25.14: after a drop, the treedb topic tables read every open table
again once the adapter is in session (7.25.13 read only the topic a cut write
left). No new locale key; validate-locales: OK.

## gui_treedb 0.17.60 + gobj-ui ^7.25.13 (2026-09-23)

gui_treedb moves to gobj-ui ^7.25.13. In `C_YUI_TREEDB_TOPICS`, a write cut
by the drop no longer reads its topic out of session: the view reads it once
when the transport is in session again. No new locale key; validate-locales:
OK.

## gui_agent 0.22.87 + gobj-ui ^7.25.13 (2026-09-23)

- **An `apply` timeout decides with the answers that came.** When one owner
  applied a treedb and another owner did not answer `apply-schema` in 30 s,
  the sequence stopped with no restart. The applied schema stayed on disk for
  the next unrelated restart to read. Now the rule is the same as when every
  owner answers: one treedb applied means restart, so kill → run → play goes
  on. The toast names each silent owner and says that its state is unknown
  (`apply unanswered, restarting`). The Apply mark stays after the restart. If
  none of the answers applied a treedb, there is no restart, and the toast
  says so and names the silent owners (`apply unanswered, nothing
  restarted`). A late answer does not move the sequence. Two new locale keys
  (en, es); validate-locales: OK.
- gobj-ui 7.25.13: a topic-table write cut by the drop does not ask its topic
  out of session (*"cannot route 'nodes' -- not in session"*); the reconnect
  reads it.

## gui_treedb 0.17.59 + gobj-ui ^7.25.12 (2026-09-23)

gui_treedb moves to gobj-ui ^7.25.12. The fixes of 7.25.12 are all in
`C_YUI_SCHEMA_EDITOR`, which this app does not mount; the bump keeps it on the
current library. No new locale key; validate-locales: OK.

## gui_agent 0.22.86 + gobj-ui ^7.25.12 (2026-09-23)

gobj-ui 7.25.12, fixes in the schema editor (Schemas
workspace): any load that lands pays the reload a refused load owed
(after a Refresh that landed, the next edit was refused and read the store
again); a load that fails keeps the import plan and its Import button; a move
sent by the url or the browser's Back runs the owed reload; the export's C /
JSON switch goes through the FSM (`EV_EXPORT_VIEW`). No new locale key.

README: the request contract of the treedb adapter is written down (unique
request ids per page, a session close answers every request in flight, the 60 s
deadline restarts at the dispatch ack, extra time for `__files__`, late answers
logged and late successful writes echoed), and the Apply sequence no longer says
"no timer": each step (apply, kill, run, play) has a 30 s `C_TIMER` deadline.

## gui_treedb 0.17.58 + gobj-ui ^7.25.11 (2026-09-23)

gui_treedb moves from gobj-ui ^7.25.5 to ^7.25.11. It mounts no schema editor;
what reaches it is the shell chrome of 7.25.6-7.25.11: one toast per message on
screen (a repeat is a caller of its own), and a translatable `title` as well as
an `aria-label` on every ✕ (toast, modal, confirmation), on the back arrow of an
adaptive dialog and on every confirmation answer -- named by the label keys this
app already passes (`yes`, `no`, `install`, `not now`, `accept`). No new locale
key; validate-locales: OK. Deployed to artgins.ytreedb.com, console clean
through login and a forced reconnect.

## gui_agent 0.22.85 + gobj-ui ^7.25.11 (2026-09-23)

gobj-ui 7.25.11: the schema editor's confirmations (a column or topic
delete, an import that deletes) answer with the keys `delete` / `cancel`. The
console check of 0.22.84 on the deployed console, in Spanish, showed them
reading "Delete" / "Cancel" -- text, title and aria-label. No new locale key.

## gui_agent 0.22.84 + gobj-ui ^7.25.10 (2026-09-23)

Fixes. gui_agent takes
gobj-ui ^7.25.10. In the Schemas workspace, a load this app's
C_AGENT_TREEDB_LINK refuses on its deadline keeps the model and now READS it
again on the operator's next action: an edit (a form, a Save, a delete, a
drag, a confirmation, Check, Export, Import) is refused with *"the schemas
shown may be out of date: they are read again, try again when they are in"*,
and a move goes and reads there -- before, the reload waited for a reconnect
that never came, and a form opened on the kept model could write over a newer
record. Also: the back arrow of every dialog and the answers of every
confirmation carry a title and an aria-label, the export's C/JSON switch is two
named buttons, a Refresh during a load keeps the records shown, a gone import
plan is said instead of logged as an ERROR, and a confirmation's Yes after a
reload that found no treedb is refused instead of "NOT DEFINED". New locale
keys (en/es): `schema as c source`, `schema as json`,
`the import plan is gone: preview it again`, the two new schema-reload
messages; `cannot read the schemas again: the previous ones stay` is gone.

## gui_agent 0.22.83 + gobj-ui ^7.25.9 (2026-09-23)

Fixes. gui_agent takes
gobj-ui ^7.25.9, whose schema editor no longer lets a dialog built on a model
a reload replaced write anything: 7.25.8 answered a Save during a load with
*"try again when they are in"*, and trying again wrote the old record over the
newer one. The load that lands now closes such a dialog and says so. Also in
7.25.9: a load refused in session (this app's C_AGENT_TREEDB_LINK deadline on a
slow `nodes`) keeps the model instead of blanking the editor, a late column
write marks its topic with the list_dict fkey the store answers, a write
answered with no record owes no second reload and says what it did not send,
the toolbar hides what needs a treedb when the model no longer has it, and
every close control and dialog button carries a `title`.

- **gui_agent: i18n keys** (en + es): *"the schemas are loading: wait for
  them"* replaces *"the schemas are loading: try again when they are in"*;
  new *"the schemas were read again: open the dialog again"*, *"cannot read
  the schemas again: the previous ones stay"* and *"the treedb did not
  describe a write back: the writes after it were not sent"*.

gui_treedb, app A, app E and the app B GUIs mount no schema
editor; the only change that reaches them is the `title` on the close
controls of `shell_modals.js`. Each was built against 7.25.9 (not deployed).

## gui_agent 0.22.82 + gobj-ui ^7.25.8 (2026-09-23)

Fixes. gui_agent takes
gobj-ui ^7.25.8, whose schema editor draws its loading screen: a reload
(Refresh, the reconnect's, a write that turned out done) left the old screen
clickable, and a click on it -- or the Save of a form left open -- logged
*"Event NOT DEFINED in state ST_LOADING"* on the console. Also in 7.25.8: a
load out of session asks nothing (three *"not in session"* ERRORs before), a
position sent during a write applies after a drop, a late write lights the
Save, and a repeated toast keeps its own handle and time.

- **gui_agent: new i18n key** *"the schemas are loading: try again when they
  are in"* (en + es): what the editor answers when a dialog's Save or a
  confirmation arrives during a load. The dialog stays open.

gui_treedb, app A and the app B GUIs mount no schema editor; the
toast change reaches them on their next gobj-ui bump and keeps the `{close()}`
contract.

## gui_agent 0.22.81 + gobj-ui ^7.25.7 (2026-09-23)

Fixes.
gui_agent takes gobj-ui ^7.25.7, whose schema editor no longer empties its
model when the operator moves during a reload (the HIGH regression of
7.25.6, deployed in 0.22.80), and which shows one toast per message on
screen. gui_treedb mounts nothing that changed and stays where it is.

- **gui_agent: `C_AGENT_TREEDB_LINK` numbers its requests once for the page.** `seq` was a counter per adapter starting at 1, and every
  adapter on the link hears every answer: with two treedb views mounted an
  answer went to the wrong view, was dropped as "another tab's", or was read
  as a LATE answer of a request the other adapter had given up -- which, for
  a delete, echoed an `EV_TREEDB_NODE_DELETED` that never happened. The
  counter is module-level now.
- **gui_agent: a request remembered for its late answer keeps what the echo
  needs** -- not the view, not the base64 of its `__files__` (up to ~171 MB
  held for 30 min).
- **gui_agent: a Save that withdrew the saved schema says so.** A node with
  the C fix answers `withdrawn: true`; the tab said only "nothing to save",
  and only when the treedb was marked. New i18n key *"the draft is the
  schema in use, its saved schema was withdrawn"* (en + es), said marked or
  not.

## gui_agent 0.22.80 (2026-09-23)

- **gui_agent: a treedb view hears a session edge AFTER its transport.**
  `C_AGENT_TREEDB_VIEW` forwarded `EV_ON_OPEN` / `EV_ON_CLOSE` to the views
  it hosts from inside the link's publication, before the routing adapter
  -- their transport, subscribed later to the same link -- had heard it. So
  a view was told "connected" while its transport still said
  `ST_DISCONNECTED`: with gobj-ui 7.25.6 the schema editor reloads on the
  reconnect, and the console check of 0.22.79 on artgins.yunetacontrol.com
  caught the reload refused three times ("cannot route 'nodes' -- not in
  session"). It happened before 7.25.6 too, whenever the editor's first
  load had failed. The edge is now forwarded on the next cycle
  (`EV_TRANSPORT_EDGE`, a posted event), with the link's state at delivery:
  "connected" arrives with the adapter in session, "disconnected" after the
  adapter settled what the drop cut.

## gui_agent 0.22.79 + gobj-ui ^7.25.6 (2026-09-23)

Fixes. gui_agent takes gobj-ui
^7.25.6, whose schema editor ends a load or a write the transport drop cut
and reloads on the reconnect (the other half of the fix below). gui_treedb mounts
nothing that changed and stays at 0.17.57.

- **gui_agent: the session closing ANSWERS every routed treedb request in
  flight.** `C_AGENT_TREEDB_LINK` wiped its pending requests on
  `EV_ON_CLOSE` without answering them, so a form stayed busy and the schema
  editor stuck in its load or its write until the page was reloaded. Each one
  is now settled at once as failed with "the connection dropped" (new i18n
  key). The adapter's state is already `ST_DISCONNECTED` when the views get
  it, which is how gobj-ui 7.25.6's schema editor reads it as the drop.
- **gui_agent: the deadline of a routed request is measured fairly, and a
  late answer is not lost.** The 60 s started at the queueing and was
  the same for everything: a big `__files__` upload (up to 128 MB, ~171 MB of
  base64 over two hops) or a slow `nodes` was reported failed and then
  succeeded, and the late answer was dropped in silence -- a repeated +New
  was then refused "already exists". Now the deadline is re-armed at the
  controlcenter's dispatch ack; a write carrying `__files__` gets 60 s plus
  its base64 at a floor of 128 KiB/s (scaled, not disabled: an agent that
  never answers an upload must still end with the form answered); and an
  answer after the deadline is logged as a warning, and when it is a write
  that succeeded its node event is echoed, so the table shows what the
  treedb holds. A late read or refusal is only logged.
- **gui_agent: a failed dispatch ack re-arms the deadline timer.** It
  deleted its request and left the timer pointed at a deadline nobody had.
- **gui_agent: a saved-schema round counts only its own answers.** A
  round asked before a Save and answering after the re-discovery that
  followed it was counted in the new round: its drafts were handed out as
  the new ones, and the new round's answers found nothing owed. Each
  `saved-schema` and `save-schema` request carries its round
  (`saved_round` / `save_round` in `__md_iev__`); another round's answer is
  logged as a warning and ignored.
- **gui_agent: the Schemas tab settles its own requests when the session
  closes.** A Save in flight kept its button off for ever ("a save is still
  in flight"), a saved-schema round never ended (no editor was told its
  drafts again), and a comparison kept the differences button off. Now the
  Save and the comparison end with "the connection dropped", and the
  saved-schema round is asked again when the session is back.
- **gui_agent: the apply deadline is a `C_TIMER` child, armed once per step.** It was a `window.setTimeout`, outside the machine, and re-armed by
  each owner's `apply-schema`, so its 30 s counted from the last owner. Now a
  time enters the FSM as `EV_TIMEOUT`, every step (apply, kill, run, play)
  gets its 30 s from when it is sent, and a timeout of `apply` names the
  owners that did not answer.
- **gui_agent: a Save answered only "nothing to save" while drafts are
  marked is said, and handled with both C sides.** It is the shape of
  a draft reverted after a save (fixed in C as well):
  `saved-schema` diffs the draft against the SAVED schema and names the
  topics, `save-schema` diffs it against the one IN USE and finds nothing --
  the chip stayed with no explanation, and Apply would install what was
  reverted. The tab now says it ("nothing to save, the draft is the schema
  in use", new i18n key, the treedbs named) and re-discovers. On a node
  with the C fix (yunetas `1365a7224`) the saved schema is withdrawn -- the
  row says `withdrawn` and carries a `schema_version`, which is why a row is
  read as "nothing to save" by `withdrawn` OR by a missing `schema_version`
  -- and the next `saved-schema` says so. On a 7.25.4 node it stays: the tab remembers that saved schema
  (its version and its `diff`) for the session, shows no draft for it and
  keeps Apply OFF with the reason ("a reverted draft is still saved") until
  a real save of that treedb or a `saved-schema` that shows another one.
  A reload of the page forgets it.

## gui_treedb 0.17.57, gui_agent 0.22.78 + gobj-ui ^7.25.5 (2026-09-23)

Fixes.

- **gui_agent: after a Save the schema editor no longer says "unsaved
  schema changes" again (the JS half).** The tab merged every saved-schema
  answer into one set of drafts that was never reset, and the editor rebuilt
  after the Save asked for them (`EV_DRAFTS_WANTED`) before the new round had
  answered, so it was handed the drafts from BEFORE the Save. The set is now
  per round: forgotten at every discovery, gathered anew, handed to every
  editor only when the round is complete, and an editor asking in between is
  told nothing until the round ends. With gobj-ui 7.25.5 the editor
  REPLACES its host marks with it. (On a 7.25.3 node `draft_changed` still
  means "differs from the file in use", so a topic saved and not applied
  shows as a draft until the Apply; a newer node diffs against the saved
  schema.)
- **gui_agent: Apply counts TREEDBS, not owners (the JS half).** One owner
  that applied A and refused B answered -1, and the tab skipped the restart:
  A was applied in silence by the next unrelated restart. An owner with
  nothing to apply ("0 treedb(s)") next to a refusal restarted the yuno for
  nothing. Each owner's rows are read (`owner_apply_outcome()`,
  `data.applied` on a newer node, the row's result on a 7.25.3 one); the
  yuno restarts iff at least one treedb was applied, and the refusals are
  named.
- **gui_agent: the "schema applied partially" toast is re-translatable.**
  It was one composed string; the sentence keeps its key and the refusals
  follow as data. The apply-timeout toast likewise, and the "not connected"
  one passes its key.
- **gui_agent: every routed treedb request is answered.** The two-hop
  adapter (`C_AGENT_TREEDB_LINK`) had no deadline, so a node agent that
  never answered after the dispatch ack left a form busy for ever. Each
  request now carries a 60 s deadline on a `C_TIMER` child and is settled as
  failed with "the node did not answer" (new i18n key). And a request it
  cannot route (incomplete target, top-level `id`, no session) is refused
  in `mt_command_parser`'s RETURN -- it returned null, which every caller
  reads as "sent".
- **gui_treedb: the Rows-options inputs carry their names.** From/to rowid
  and the two user-flag masks had no title, and their placeholders no
  `data-i18n-placeholder` (they stayed in the language they were built in);
  the open/apply button and the newest-first checkbox had no title.
- **Both: "some records were gone before the delete"** no longer promises a
  refresh that does not happen. Both take gobj-ui ^7.25.5, whose topic view
  also answers a Save in flight when the backend drops without any host
  forwarding.
- **Tests: wiring, not only helpers.** gui_agent drives `C_AGENT_TREEDB` and
  `C_AGENT_TREEDB_LINK` through their FSMs on a document double
  (`test/dom_double.js`, a copy of gobj-ui's): the drafts after a Save, the
  four apply outcomes, the deadline. They fail on 0.22.77. `vite.config.js`
  inlines `@yuneta/gobj-ui` for vitest (its source imports CSS).

## gui_treedb 0.17.56 (2026-09-23)

- **Discovery runs once per old connection, not on every session.** 0.17.55
  re-scanned a connection whenever any stored service had no `master`, but
  only a `C_NODE` is asked `treedb-info`: a `C_TRANGER` never gets one, so
  every page load and every reconnect re-ran the whole discovery. Only
  `C_NODE` services count now. (A node too old to answer `treedb-info` is
  still re-scanned per session until its agent is upgraded.)
- **A scan that finishes no longer logs `GObj NOT RUNNING`.** `finish_scan()`
  stopped its watchdog after `clear_timeout()`, which already stops a
  `C_TIMER` since gobj-js 7.x; the second stop logged an ERROR at the end of
  every scan.

## gui_treedb 0.17.55, gui_agent 0.22.77 + gobj-ui ^7.25.4 (2026-09-22)

- **Smaller fixes.** gui_treedb: a connection stored
  before `master` was kept (0.17.53) is re-scanned on its first session, so
  a replica opens without its write buttons instead of waiting for a
  Settings refresh; editing the options of a whole-topic Rows card no longer
  persists it (it is never remembered); the "keys (regex)" placeholder
  follows the language. gui_agent: a late answer of an apply step is no
  longer read as a discovery answer (it emptied the tab); a Save asked while
  one is in flight is logged, not swallowed; the change ids of the apply
  dialog keep a literal backtick (doubled in the flat grammar) instead of
  turning it into a dot; the Apply tooltip blames the binary only when EVERY
  treedb is imposed. Both SPAs take gobj-ui ^7.25.4 and its new i18n key.

## gui_agent 0.22.76 + gobj-ui ^7.25.3 (2026-09-22)

- **gui_agent: the Schemas tab tells the editor which topics are drafts.** The editor kept the mark of a write in its
  session memory only, so a reload of the page showed no draft while
  `__system__` still differed from the file in use. The tab reads
  `draft_changed` off every `saved-schema` answer (gobj-ui's
  `drafts_of_saved_answer()`) and sends `EV_DRAFTS` to every schema editor
  under its tree; a treedb view whose editor is created later asks for it
  (`EV_DRAFTS_WANTED`). Needs a yuno at 7.25.3+ to answer it; an older one
  says nothing and the editor behaves as before.

## gui_agent 0.22.75 + gobj-ui ^7.25.2 (2026-09-22)

- **gui_agent: an apply that one owner refuses after another applied goes on
  to the restart.** `apply-schema` is sent to
  every owner before the restart, each one replacing its own file in use; a
  refusal ended the sequence, and the owner that had already applied was left
  with the new schema on disk and the old one running -- `saved-schema` then
  said saved == in use, Apply went dark, and the next unrelated restart applied
  it in silence. Every owner answers first (`apply_outcome.js`): nobody
  applied -> no restart, the refusals are the error; some applied -> the
  yuno restarts with them, and a *"schema applied partially"* error names
  who refused. New key in en + es.
- **Both SPAs take `@yuneta/gobj-ui` ^7.25.2**: a form's write is answered
  every way it ends (transport closed, no session), and a form busy twice
  comes back whole.

Contents:

- **gui_agent** — Agent Console: a control-plane CLI/GUI to operate yuneta
  agents through the controlcenter (multi-agent console, nodes list, stats).
- **gui_treedb** — TreeDB GUI: table + graph views over timeranger2/treedb, on
  the gobj-ui V2 declarative shell, browsing MULTIPLE user-configured backends
  (auth_bff login + access_token forwarded in each C_IEVENT_CLI identity_card).
- Keycloak login-form / BFF notes and `FUTURE-JS.md`.

Each yuno consumes `@yuneta/gobj-js` / `@yuneta/gobj-ui` from the **npm
registry**, the same way app A does. A standalone clone of this repo builds
on its own, outside the yunetas superproject.

## gui_treedb 0.17.54 — 2026-09-21

### Changed

- **The whole-topic Rows card is bounded and not reopened by itself**. It is no longer remembered, so
  a visit to a topic does not reopen it (a card saved by an older release is
  skipped; a shared link still opens it). Its options offer **keys (regex)**,
  filled with `.*`, to read some keys and not all. And a new Rows card starts
  at **from rowid = -100**: the last 100 records of each key, not all of them.
  With the SDK's lazy multi-key iterator, the card no longer holds one
  iterator per key on the node.

## gui_agent 0.22.74 — 2026-09-21

### Changed

- **Schemas tab: an edit is a draft; Save publishes it, Apply puts it in use**
  (the owner's design; needs gobj-ui 7.23.196 and an SDK with
  `save-schema`).
  - **Save** (`save-schema` on every C_TREEDB of the yuno) publishes the
    drafts the editor wrote: the versions of what changed, written beside the
    schema file in use, never over it. It re-mounts the view, which is what
    forgets the drafts. Toolbar: *unsaved changes* while there are drafts.
  - **Apply** is on only when a saved schema can be applied (`saved-schema`
    says `can_apply`). Its dialog names the yuno that is relaunched and lists
    the changes (the `flat_diff` of the saved schema against the one in use,
    per treedb, capped); confirmed, it sends `apply-schema`, then
    `kill-yuno` → `run-yuno play=0` → `play-yuno` (new state `ST_APPLYING`).
  - A treedb whose schema the binary imposes (`impose_c_schema`, every
    in-tree yuno) shows a banner: save and export work, apply does not.
  - The export as C literal stays where it was, in the editor, always there.

## gui_treedb 0.17.53 — 2026-09-21

### Fixed

Fixes of the treedb views.

- **"a replica opens without its write buttons" (0.17.36) did
    nothing.** `treedb-info` went out with `{service}` alone, and C_IEVENT_CLI
    hands back only `__md_command__`, so the answer named no service; and had
    it matched, storing the scanned services dropped `master`. The service
    rides in `__md_command__` now (`treedb_info.js`), and
    `treedb_config_merge_scanned()` keeps `master`.
- **"newest first" served the oldest page.** It sent `backward` only
    at `open-iterator`; every `get-page` carries it now (`rows_page.js`).
    Against a backend with the C half of this fix (yunetas after 7.24.1) the
    first page is the newest one for every card; against an older one it is
    for a FILTERED card, and an unfiltered card still gets the oldest page,
    now in reverse order.
- **A Rows card whose iterator the backend no longer holds stayed on
    the error.** It opens a new iterator once, until a page lands.

## gui_treedb 0.17.52 — 2026-09-21

### Fixed

- **Deleting a key re-opens the whole-topic Rows card.** Its iterator pages
    every key, the deleted one included, and it stayed open: against yunetas
    7.24.1 its next page was short and kept the old total (and a FILTERED one
    stopped a master C_TRANGER with `exit(0)`); against the fix in yunetas
    the backend closes it and answers *"its key
    was deleted"*. The `delete-key` answer now re-opens that card, so it shows
    the topic as it is.

## gui_treedb 0.17.51 / gui_agent 0.22.73 — 2026-09-19

### Changed

- **The Developer window indents JSON four characters per level** (gobj-ui
    7.23.185).

## gui_treedb 0.17.50 / gui_agent 0.22.72 — 2026-09-19

### Changed

- **The Developer window is readable** (gobj-ui 7.23.184): sizes in rem,
    controls at 1rem with a finger's padding, and log text at 0.9375rem. It
    was all 9-13px before.

## gui_treedb 0.17.49 / gui_agent 0.22.71 — 2026-09-19

### Added

- **Each treedb topic table has its own Raw JSON** (gobj-ui 7.23.183): a
    button between Columns and Export shows the table's records as JSON, each
    with its `__md_treedb__` metadata. When a filter hides rows, only the
    records that are shown are kept.

## gui_treedb 0.17.48 / gui_agent 0.22.70 — 2026-09-19

### Changed

- **The common toolbar buttons keep one order everywhere.** Buttons that
    belong to one view go first, then the common block **Refresh, Columns,
    Export**, then Close at the right.
    - gui_treedb, tranger cards: Rows is Options, Share · Refresh, Columns,
      Export · Close. Live is Pause, Clear, Share · Columns, Export · Close.
    - Both SPAs move to gobj-ui 7.23.182, whose treedb topic toolbar now
      reads Search, Schema · Refresh, Columns, Export.

## gui_treedb 0.17.47 — 2026-09-19

### Changed

- **A tranger card always shows every column** (gui_treedb): the
    Record / Metadata / All selector of 0.17.45 is gone. The record's fields
    and the `tr2list -l1` metadata (`i_rowid`, the decoded `uflag` and
    `sflag`) are always in the table, and "Columns" hides what you do not
    need. On a phone the three extra metadata columns start hidden, so that
    the four columns that fit still include a field of the record. Saved
    views and links that carry a level still open; the level is ignored.

## gui_treedb 0.17.46 — 2026-09-19

### Added

- **The uflag and sflag of a record are decoded** (gui_treedb). In a treedb's
    tranger, a record's `uflag` is the id of the snap that tagged it. The view
    reads `__snaps__` (`open-list return_data=1`) and shows the name:
    `0x1 snap 18-sep`. `sflag` shows its bit names, from `sf_names` in
    `timeranger2.c`: `0x1001 string_key loading_from_disk`. The cells keep
    the raw number, so the header filter `>0` finds every tagged record. A
    plain word (`18-sep`, `immutable`) matches the decoded text. The snaps are
    read again when a card is refreshed, so a new `shoot-snap` gets its name.
    A tranger with no `__snaps__` shows `uflag` in hex only.

## gui_treedb 0.17.45 — 2026-09-19

### Added

- **A tranger card shows the record's metadata, like `tr2list -l1`**
    (gui_treedb): a selector in the card header chooses what the rows show:
    **Record** (the record's fields with key/t/tm/rowid, as before),
    **Metadata** (key, rowid g and i, uflag, sflag, t, tm, with the flags in
    hex like `tr2list`) or **All**. Each row already has every column, so a
    switch sends no new request, and the Columns chooser still works on the
    result. The level is saved with the view and goes in the Share link (only
    when it is not the default, so older links stay the same). This works on
    Rows and Live cards, per key or for the whole topic. The data was already
    in `__md_tranger__`, so no backend change was needed.

## gui_treedb 0.17.44 — 2026-09-19

### Fixed

- **A json field no longer takes the whole width of a tranger card**
    (gui_treedb): the cards fit their columns to the data, and a dict or list
    field is one line of serialized json, so a `service_descriptor` column was
    as wide as the screen. A column now starts at 320px at most. The cell is
    cut with an ellipsis, you can still drag the column wider, and a row click
    shows the whole record.

## gui_treedb 0.17.43 — 2026-09-19

### Added

- **Rows of every key of a topic** (gui_treedb): a "Rows topic" button beside
    "Live topic" opens the Rows options and then one Rows card over the whole
    topic. The backend lays the keys end to end in key order, the way `tr2list`
    prints a topic (`open-iterator rkey=.*`, SDK newer than 7.22.0). Each row has a
    `key` column. That order is not a time order, because a rowid counts
    inside one key, so in this card the column headers sort the loaded page.
    The button is coloured while the card is open, and a click closes it. With
    an older backend, the card shows the backend's "What key?" error.
- **"All" in the Keys picker's page size** (gui_treedb): shows every key that
    matches, as one page (`list-keys` with `limit=0`). The Rows cards do not
    get it: there "All" would mean every record of a key in one answer.

## gui_treedb 0.17.42 / gui_agent 0.22.69 — 2026-09-19

### Fixed

- **A tranger record opens in a window you can move, resize and maximize**
    (gui_treedb): on desktop the record's JSON viewer is hosted in a
    `C_YUI_WINDOW` (remembered size and position), the same way the raw
    tranger viewer is; on mobile it stays the shell's adaptive sheet. It was a
    fixed dialog that covered the table it described.
- **The record's tree expands again** (gobj-ui **7.23.181**): the viewer was
    created with `json_data`, which left `C_YUI_JSON` in `ST_EMPTY`, so every
    click on a `>` answered *"Event NOT DEFINED in state"*. The library now
    starts such a viewer in `ST_READY`, and gui_treedb hands it the record with
    `EV_SET_JSON` as well.

## gui_treedb 0.17.41 / gui_agent 0.22.68 — 2026-09-18

### Fixed

- **The Developer window's log is readable** (gobj-ui **7.23.180**): it was
    painted with opacity -- a different amount of the same grey per role --
    which measured 4.39:1 for a folded object's preview and 3.78:1 for the
    message's source, both under the 4.5 floor. Eight measured colours now,
    one per role and one per scheme, and a key, a string and a number read
    apart from each other the way they do in a browser console.

## gui_treedb 0.17.40 / gui_agent 0.22.67 — 2026-09-18

### Fixed

- **The Developer window says where a message went through again** (gobj-ui
    **7.23.179**): the gobj and the url are dim text in the entry's header now,
    where the removed tooltip used to be the only place they appeared. It
    matters most here, where an app browses several backends at once.

## gui_treedb 0.17.39 / gui_agent 0.22.66 — 2026-09-18

### Fixed

- **No tooltips over the Developer window's log** (gobj-ui **7.23.178**): four
    `title` attributes popped a box over what was being read, three of them
    repeating what the screen already said. The toolbar keeps its titles,
    where a title is the control's name.

## gui_treedb 0.17.38 / gui_agent 0.22.65 — 2026-09-18

### Fixed

- **Reading a payload in the Developer window** (gobj-ui **7.23.177**): a
    nested payload no longer jumps 16px sideways when the cursor passes over
    its entry, and a folded object says its first FIELDS instead of how many
    it has -- `{header: "id", fillspace: 18, type: "string", …}` where it used
    to say `{5}`, which for a schema of twelve columns was twelve identical
    `{5}`.

## gui_treedb 0.17.37 / gui_agent 0.22.64 — 2026-09-18

### Fixed

- **The Developer window's TRAFFIC and TRACES are two feeds again**, each with
    its own controls (gobj-ui **7.23.176**, range raised in both yunos). One
    selector steered both, and it steered the wrong one: the four view modes
    rewrote the traffic -- `Name only` left a message as its event name and
    nothing else -- while the trace lines ignored the selector altogether.
    Ticking Traffic alone to read what goes to the backend gave a list of event
    names beside a browser console showing the four payloads.

    `VIEW` is the traffic's now and says only how much room its payload takes
    (`Collapsed` / `Expanded`); the payload is always there. What shapes a
    trace moved to the TRACES row, beside `Simple mach`: a new `Payload` chip
    for the `json` lines a trace dumps, which used to vanish as a side effect
    of the traffic view being set to names.

    The console mirror of the traffic follows the same filter and the same
    view now -- it used to print lines the window had just hidden.

    New i18n keys in both yunos: `collapsed`, `payload`, `traffic payload
    folded`, `traffic payload laid out`, `show the payload of the traces`.

## gui_agent 0.22.63 — 2026-09-17

### Fixed

#### "For TreeDB" copies the node's agent too (gui_agent 0.22.63)

The Schemas picker shows each node's agent as a row, and its treedbs
(`treedb_yuneta_agent`, `treedb_system_schema`, `treedb_authzs`) are probed
like any yuno's -- but the export dropped it, because it looked for the yunos'
`__top_url__`, which the agent's config does not carry. Now the agent row gets
its own reading of `view-config` (`agent_endpoint_of_config`):

- the **port** is the one of its `wss://` gate (`agent_secure_port`, `1993`).
  `yuneta_agent22` has no such gate and still contributes nothing.
- the **host** is the gate's certificate when it names one, else the node's
  name: the agent's `yuneta_agent.crt` is not a host.
- `remote_yuno_role` is the node's agent role (`yuneta_agent`), and
  `remote_yuno_service` is its `C_AGENT` service (`agent`), not the role.

The url stays a proposal, like every other row. The agent serves its own
self-signed certificate (`CN=yuneta_agent.yuneta.io`), so a browser reaches it
only once that certificate is trusted, or behind a proxy that serves a public
one.

## gui_agent 0.22.62 / gui_treedb 0.17.36 — 2026-09-16

Both deployed (gui_treedb 0.17.34 on 2026-09-15, 0.17.35 and 0.17.36 on
2026-09-16); the entries below sat under "Unreleased" after the fact.

### Fixed

#### A replica opens without its write buttons (gui_treedb 0.17.36)

Only the MASTER of a treedb's tranger can write: on a replica the yuno answers
*"READ-ONLY"* to every write (SDK 7.13.0). gui_treedb never asked, so it mounted
the editor with its full toolbar and let the backend refuse the writes one at a
time — the reader found out by trying. Both library views have carried a
`readonly` attr for this since gobj-ui 5.16.0, and both descriptions say *"(ask
`treedb-info`)"* in so many words.

**The question belongs to the DISCOVERY, not to the mount.** The library reads
`readonly` once, when it draws a topic's toolbar, so an answer that arrives
after the view is built is an answer that arrives too late. A connection's scan
already asks the yuno for its services; it now asks `treedb-info` per `C_NODE`
service found and stores the answer beside the service, so
`C_TREEDB_VIEW` reads it with no round trip at all when it builds either view.

The flag is THREE-VALUED and that is the point: true, false, and **unknown** —
a node older than the command cannot answer, and a connection stored before any
of this carries nothing. Unknown is treated as writable, because locking an
editing session that works today, on a guess, is worse than a button the
backend refuses. Same choice the agent console made for the same question.

It also fixes a correlation bug that was waiting for exactly this: `C_TREEDB_LINKS`
took EVERY command answer on a connection as its scan's, because `services` was
the only command it ever sent. A second command would have had its answer eaten
by the first one's reader. Answers are routed by the command they answer now,
read off the command stack.

#### Every deferral is a posted event, and the scan watchdog is a C_TIMER child (gui_treedb 0.17.35)

The leftovers of the 2026-07-13 audit that were still using raw `setTimeout`,
from yunetas' `TODO.md`.

**Five deferrals became `gobj_post_event()`.** Three in `c_app.js` (`:611`,
`:1402`, `:1417`), all of them "navigate once we are out of the shell's
publish stack", sitting next to a `gobj_post_event(EV_NORMALIZE_ROUTE)` that
already did exactly that and that they now use. One in `c_treedb_links.js`,
the store-and-report half of a scan that answered, now `EV_REPORT_SCAN`. One
in `c_treedb_view.js`, the transport rebind that destroys the hosted view and
swaps the DOM, now `EV_REBIND_VIEW`; its `clearTimeout` coalescing is a
`rebind_pending` flag, so several opens in a row still collapse into one
rebind and what the rebind does is decided when it RUNS. A deferral is not a
time, and the posted event brings what a bare `setTimeout` never did: it is
dropped if the gobj is being destroyed meanwhile, and it appears in the
`machine` trace under the name of what is being deferred.

**The 15 s scan watchdog is a `C_TIMER` pure child.** That one IS a real time,
so a timer was right; what was wrong was whose. Its callback published events
and deleted state from outside the machine, so a scan that timed out left no
trace and could fire into a gclass that had already stopped. One timer per
SCAN and not per gclass -- scans run per connection and several can be in
flight -- and `ac_timeout` finds which scan by the timer's identity, so no
connection id has to be a legal gobj name.

**The four row actions of the connections table are reachable from the
keyboard.** They are `<span class="icon">` with a `title` and an `aria-label`
and no way in: no tab stop, and Enter over a span does nothing. They carry
`role="button"` and `tabindex="0"` now, with a delegated `keydown` on the
table (delegated, because the virtual renderer rebuilds every row it scrolls
past) that turns Enter and Space into the same event the click sends. Which
action a control IS lives in one function, `action_of()`, read by both paths.

#### A drill of the Tranger view's JSON viewer opens its branch (gui_treedb 0.17.34)

`request_print_tranger()` sent `path` at the top of the kw, and C_IEVENT_CLI
hands back only the `__md_command__` frame, so the answer of a drill came back
without its path. The subtree replaced the whole document, and a failed drill
painted its error over the whole view. It now sends `__md_command__: {path}`.
gobj-ui 7.23.168 does the same for the treedb views of both yunos.

### Changed

#### Connections says which backends; the pickers say which treedbs (gui_treedb 0.17.33)

- **Connections has one row per connection, no service rows.** The services a
  connection discovers are handed WHOLE to the pickers of Topics / Graphs, and
  the picker is where the treedb to open is chosen. The row shows how many were
  discovered; the search still matches their names; the fold button is gone.
- **Its checkbox MARKS a connection** (`browse`, a new field of the
  connection). The pickers list only the connections that are **connected or
  marked** -- a deploy centre pasted whole no longer buries the handful that
  are up -- and say so when that leaves them empty. A connection saved before
  `browse` existed counts as marked when any service carries the old
  per-service `selected` flag. An import keeps a `browse` the document
  carries; the agent console's export carries none, so it arrives unmarked.
- **The transport asks for EVERY discovered service** in its identity card
  (`required_services`), not only the ticked ones: which treedb opens is
  decided later, per tab, and `C_AUTHZ` grants roles per service named and
  refuses nothing for a name it has no role for. A discovery that changes the
  list reopens the transport, so a first connect reopens once, when its
  services arrive.

#### "For TreeDB" names a production yuno after its production node (gui_agent 0.22.62)

A local copy of a yuno carries the production names in its config (that is how
it reaches its production peers), so its endpoint is the production url too.
The export keeps one connection per url, and it kept the FIRST row: the
development machine sorts first by host, so the production url went out
under the name of the development machine. Now the row whose node the url
names wins -- the node sharing the most words with the url's host -- and a
tie still keeps the first.

#### gui_treedb's About does not list the connections (gui_treedb 0.17.32)

The Diagnostics table of the About keeps the deployment identity and the
session (application, version, tenant, host, Auth BFF, the user logged in) and
no longer lists every connection with its url and state: the backends have
their own page.

#### The JSON viewer compares two documents, and keeps them (gui_agent 0.22.61, gui_treedb 0.17.31)

gobj-ui ^7.23.144. The account menu's JSON viewer gets a second pane on demand
("second json") and "compare", which shows the differences of the two
documents -- one row per id, added / removed / changed -- in place of the two
viewers. What was pasted, and the layout, is kept in the browser: the viewer
opens as it was left. New keys in both yunos: `first json`, `second json`,
`compare`, `added`, `removed`, `path`, `no differences`, `compare needs two
json`, `cannot compare`, `json not kept` (and `changed` in gui_treedb;
gui_agent already had it).

#### A connection carries its `id` (gui_agent 0.22.60, gui_treedb 0.17.30)

"For TreeDB" (the `yuneta.treedb.connections` document) wrote its records
without a key, while "Copy JSON" of the same tree carries one -- so a document
of 7 connections from 6 nodes could not be checked for a duplicate, and the two
controlcenters of artgins (`:1996` and `:1997`, one per plane) were both
labelled `artgins · controlcenter`. Now:

- gui_agent: every connection record carries `id` = `<node>^<yuno_id>`, the
  yuno's own key in the tree with `^` for the row's `\x1f` (gui_treedb
  reserves that one for its selection keys), and a label of `role^name`:
  `artgins · controlcenter^1996`.
- gui_treedb: an import KEEPS the record's `id` (it made up a UUID for every
  row, so the same document imported twice could not be recognised by key),
  and a row whose `id` is already configured is that connection whatever its
  url says now. A row with no `id` -- an older export, a hand-written list --
  still falls back to url + service, which is also checked for every row.

#### The key of a row is `id` (gui_agent 0.22.59)

The node views follow the key:value rule -- the key of a record is `id`, the
rest is value. The rows of the Statistics / Schemas tree carry their key in
`id` (it was `_key`), the name column is that field with a formatter that
paints the name, and the tree sorts by it (`alphanum`): the nodes by host, the
yunos of each node by their id. The sorter of 0.22.58, which compared what the
cell showed, is gone. The Commands / Terminal picker indexes its rows by `id`
too; it keeps sorting by host, which is what that table shows.

#### A JSON viewer, the nodes by name, and a complete About (`@yuneta/gobj-ui` `^7.23.143`)

- Both yunos: a **JSON viewer** entry in the account menu
  (`EV_OPEN_JSON_VIEWER`, gobj-ui's `setup_json_pad`) -- paste JSON from
  outside and read it with the library's viewer. The treedb topic tables open
  sorted by `id` (gobj-ui).
- gui_agent 0.22.58: **the node lists are alphabetical.** The Commands /
  Terminal picker opens sorted by host (it was highest version first); the
  Statistics / Schemas tree by name, its yunos too, with a sorter that compares
  what the cell SHOWS -- a node row carries `host` and a yuno row `label`, so a
  sort on the `name` field alone sorted nothing.
- gui_treedb 0.17.29: **the About is as complete as gui_agent's.** A
  Diagnostics table under the product card: application, version, tenant,
  host, Auth BFF, the user logged in, and every configured connection with its
  url and whether it is in session now.

#### The treedb graph and topics round (`@yuneta/gobj-ui` `^7.23.140`)

Both yunos move from `^7.23.132` to `^7.23.140`, and pick up with no code of
their own: the `shape` view in outline 1 and a circle; the browser's menu never
over the graph; an edge menu; reset-to-default in the node, port and edge
menus; an edge Save that no longer freezes the default style; the legend and
the topic palette in alphabetical order; never a blank viewport; the toolbar
in three parts; and in the topics view, a `graph` button that returns to the
graph as it was left, while the cards drop their graph icon and show the
topic's version, columns, parents and children.

New locale keys, in both yunos: `reset port`, `reset topic ports`,
`reset all ports`, `reset node`, `reset topic nodes`, `reset all nodes`,
`reset edge`, `reset same type edges`, `reset all edges`. (`reset sizes` and
`reset topic sizes` are no longer used by the library.)

## gui_agent 0.22.57 / gui_treedb 0.17.28 — 2026-09-08

### Fixed

#### No record could be SAVED from a treedb form (`@yuneta/gobj-ui` `^7.23.72`)

The other half of the same report, and the worse one: with the Role
control enabled, saving threw `ReferenceError: priv is not defined` on the
FIRST line of the action. `ac_form_save_record()` had read
`priv.reading_files` without declaring `priv` since gobj-ui `7.23.64`, so
for three releases a treedb form dialog could not write anything at all —
the dialog just stayed open. Fixed in the library, with a test for the
whole class of it.

## gui_agent 0.22.56 / gui_treedb 0.17.27 — 2026-09-08

### Fixed

#### A user could not be given a role (`@yuneta/gobj-ui` `^7.23.71`)

Reported against the deployed treedb GUI: the **Role** of a user opened as
a dead grey box with its four roles inside it. `users.roles` in
`treedb_authzs` is declared `['fkey']` and nothing else — as almost every
fkey in the tree is — and since gobj-ui `7.23.55` the form disabled every
control of a column without `writable`. An fkey is the one column
`writable` does not govern: a link is not written, it is **linked**, and
the topic view has always sent fkeys back for exactly that reason. Fixed
in the library; both GUIs take it.

`gui_agent` jumps `^7.23.65` → `^7.23.71` and so also takes the folded
treedb graph, its legend-as-layer-control and the three treedb layouts:
ten consumer i18n keys added to its two locales (`show more`,
`treedb-tree`, `treedb-outline`, `radial`, `main topic`, `show topic`,
`hide topic`, `highlight topic`, `loose records`, `hidden topics`).

## gui_agent 0.22.55 / gui_treedb 0.17.26 — 2026-09-06

### Changed

#### The node picker says how many nodes it has, lets its columns be resized, and lets the operator choose WHICH key addresses a node

Three things asked for on the Nodes table, and one they share a cause with.

- **A status line under the table**, saying how many records there are
  (`<shown> / <total>` while the search is filtering). The count used to be a
  bare number wedged between the search box and the buttons of the toolbar: a
  `31` next to a search box does not say what it counts, and with a filter on,
  which of the two numbers is being read is exactly the question. The figure and
  the word are separate nodes, because only the word is translated —
  `refresh_language()` reaches what CARRIES its key. Both pickers get it: the
  flat table (Commands / Terminal) and the tree (Statistics / Schemas).

- **Resizable columns** in both pickers. A uuid column and a host column want
  very different room, and which of the two is being read changes with the
  fleet in front of the operator.

- **Host and UUID open the node, each addressing it by its own key.** Clicking
  the HOST cell opens the node as `agent_id=<hostname>`; clicking the UUID cell
  opens it as `agent_id=<uuid>`. This is not a convenience: on a control center
  with old nodes on it **neither key is unique**. A fleet cloned from one image
  shares a single uuid across six machines, and four raspberries all answer to
  the hostname `board-slave` — so whichever of the two tells THIS node from its
  twins is a thing only the person reading the table knows. The tab is labelled
  with the key that opened it, for the same reason: labelling it with the other
  one would not name the node either. The checkbox keeps the default (hostname,
  else uuid) and, when a tab is already open, closes THE ONE THAT EXISTS rather
  than opening a second one beside it.

- And the cause the three of them met: the flat table was **indexed by
  `uuid`**, which those six cloned machines share. A Tabulator index is a row's
  identity; handing it a repeated value tells the table that different nodes are
  the same row. The index is now `node_row_key()` — uuid + role + host, the
  three together — which is the ROW's identity and never an `agent_id`.

`C_APP`'s live-node set now registers **both** keys of every node
(`parse_live_hosts`), or a uuid-addressed tab would have shown its connection
dot as offline for ever.

Verified against the deployed plane with a probe that makes the gestures: the
status line matches the rows (30 in Terminal, where the old nodes are not
version-filtered), the duplicated uuid appears as six rows and `board-slave` as
four, a Host click and a UUID click open two tabs onto the same node, both
close, and the console stays clean.

## gui_agent 0.22.54 / gui_treedb 0.17.26 — 2026-09-05

### Changed

#### `gobj-ui` 7.23.65: a toolbar item can be a link

Ranges only; no code of either app changes.

- `action.type: "link"` (`{url, target?}`) is the one toolbar action that
  LEAVES the application, so on a toolbar item and on the brand it renders as
  a real `<a href>` rather than a `<button>`: middle-click, open-in-new-tab
  and the url in the status bar are what make a link recognisable as one. It
  is also the one action that does not become an FSM event — there is no
  state of the application to transition, the page is being left. Inside a
  dropdown it stays a button (`role="menuitemradio"`: a link is not a choice
  among options) and the dispatcher navigates.
- Neither app uses it yet. It was added for the demo on `demo.yuneta.io` /
  `niyamaka.com`, which the landing links INTO and which led nowhere back.

## gui_agent 0.22.53 / gui_treedb 0.17.25 — 2026-09-05

### Fixed

#### `gobj-ui` 7.23.64: the form is busy while it reads the picked files

Ranges only; no code of either app changes.

- Saving a record with a `file` column reads the file first, and the dialog
  stayed open AND live: a second Save during the read sent a second write,
  and a Cancel threw the save away without a word. The toolbar is disabled
  and the save button spins until the read lands; a second Save is refused
  and says so; a read whose form was closed meanwhile is dropped with a
  warning instead of landing on a destroyed gobj.

## gui_agent 0.22.52 / gui_treedb 0.17.24 — 2026-09-05

### Fixed

#### `gobj-ui` 7.23.63: saving a record unlinked its read-only `file` column

Ranges only; no code of either app changes.

- The topic view sends back only the writable cols, the fkeys and the pkey,
  and the write goes out with `autolink`, which rebuilds the links from what
  the record carries. A `file` column IS an fkey but answers `type: "file"`
  since gobj-js 7.16.5, so a `file` column without `writable` -- the one only
  a load fills -- fell out of the record, and every save of any other field
  of its record cut its link, in silence. The exemption asks `is_file` now.

## gui_agent 0.22.51 / gui_treedb 0.17.23 — 2026-09-04

### Changed

#### `gobj-ui` 7.23.55: a row click opens the record, and the form shows all of it

Ranges only; no code of either app changes.

- **7.23.54** — outside edition mode a click on a row opens the record to be
  READ. It was the biggest target on screen and the only thing that answered
  nothing: selection is driven by the checkbox column and editing by the
  pencil. And the form shows EVERY field, the non-writable ones read-only --
  a record used to be shown as the handful of its fields somebody may type.
  What is shown is not what is sent: only writable cols, fkeys and the pkey
  travel back, because `treedb_update_node()` does not check `writable`.
- **7.23.55** — `readonly` is an attribute of a text control and of nothing
  else, so a non-writable col rendered an EDITABLE select. What cannot be
  read-only is disabled now.
- **7.23.56** — and two controls still LOOKED editable: a colour (`readonly`
  does not apply to `<input type="color">` either) and a json editor wearing
  its menu bar.
- **7.23.57-59** — `save` moves to the RIGHT end of the form toolbar: the
  form opens as a modal dialog and a dialog's primary action goes
  bottom-right. Clipboard left, record actions right, save last. ⚠️ The first
  attempt moved nothing -- the `toolbar` attr carried the five names written
  out again, so `plan_toolbar()` never saw the `undefined` that would have
  used `DEFAULT_TOOLBAR`; the attr's default IS the list now. A colour field
  also shows its value beside the swatch, and `clear`/`copy`/`paste` get a
  logical class.

## gui_agent 0.22.48 / gui_treedb 0.17.20 — 2026-09-04

### Changed

#### Both SPAs move to `gobj-ui` 7.23.53 and `gobj-js` 7.16.3

Ranges only; no code of either app changes. What it brings:

- **A col flagged `icon` draws the icon.** `icon` is a treedb field type of
  its own now -- the NAME of an icon of the app's set (`yi-bolt`), which is
  not a file -- so a schema that used `image` for it, and got an
  `<img src="yi-bolt">` and a broken-image glyph, can say what it means. A
  name the set does not carry falls back to the TEXT of it, because
  `yui_icons.css` paints a `currentColor` box for ANY `yi-` name and drawing
  an undefined one renders a solid black square.

  ⚠️ The flag has to reach the BACKEND schema too, and the list that
  enforces it is not the one in `tr_treedb.h` (a comment) but the `enum` of
  the `cols` topic in `treedb_system_schema.c`. A schema using a flag the
  SDK does not know is rejected at `treedb_open_db` and the yuno exits at
  `mt_play`. SDK-side since the 7.16.2+ Unreleased line.

## gui_agent 0.22.47 / gui_treedb 0.17.19 — 2026-09-04

### Changed

#### `gui_treedb` stops paging the FETCH: a partial topic breaks linking

A record's link picker is built from the rows the PARENT topic's table holds
-- `build_fkey_options()` asks it with `get_topic_data`, which answers
`tabulator.getData()` -- and with `with_remote_paging` that is ONE page. So the
picker offered 200 of the 5891 possible parents, the right one usually not
among them, and a record whose parent was not on the loaded page opened with an
fkey the form could not match, which saving then dropped.

A treedb is a **memory database**: the backend holds the topic in RAM either
way, so paging the fetch bought little and cost the links. `with_remote_paging`
stays in the library, working and tested and now saying in its own description
what it breaks; it comes back the day linking asks the BACKEND for a parent
instead of the sibling table.

**Local pagination stays on.** `getData()` answers the whole dataset whatever
page is on screen, so paginating what is SEEN is safe and only paginating what
is FETCHED was not. The view keeps 200 rows a page (`page_size`, new in
`gobj-ui` 7.23.52), so nothing changes for the reader.

#### Both SPAs move to `gobj-ui` 7.23.52

Ranges only for `gui_agent`: `^7.23.49` → `^7.23.52`. What the three patches
bring:

- **7.23.52** — the paging retreat above, and `page_size` for the display page
  of both paths.
- **7.23.51** — the page size a reader picks is remembered, per topic; and
  "Rows per page" is legible in dark (`tabulator_bulma.css` paints its
  near-black on `.tabulator-paginator` itself, so the dark footer's colour
  never reached the label inside it).
- **7.23.50** — picking "All" no longer takes the size selector away with it:
  the selector lives inside the paginator, which was hidden whole whenever the
  table fitted in one page.

## gui_agent 0.22.46 / gui_treedb 0.17.18 — 2026-09-04

### Changed

#### Both SPAs move to `gobj-ui` 7.23.49 and `gobj-js` 7.16.2

Ranges only: `@yuneta/gobj-ui` `^7.23.45` → `^7.23.49` and `@yuneta/gobj-js`
`^7.16.1` → `^7.16.2`. No code of either app changes.

What the library round brings to them, and it is mostly `gui_treedb`'s table:

- **7.23.49 — a search that could not see inside an fkey.** A treedb row is
  not flat: an fkey arrives as a list of objects, and the search box put every
  value through `String()`, which of that gives `"[object Object]"`. So
  looking up an equipment by the workshop it sits in — the thing an operator
  actually has in mind — never found anything, and the box gave no hint it had
  looked somewhere else. With it, a size selector that offers **all** rows
  (`nodes` takes `limit: 0`), because filters work on the page that is loaded,
  and a ✕ on each column filter.
- **7.23.48 — a failure only a user can see is a failure nobody measures.**
- **7.23.47 — a link is not always `topic^id^hook`**, and reading only that
  shape saw nothing in the other ones.
- **7.23.46 — the bytes a node owns but cannot hold**, and a missing one said
  out loud instead of rendering as a gap.
- **`gobj-js` 7.16.2 — `empty_json()`**, the question to ask over a json,
  named the same on both runtimes. Here `if(!x)` happens to work and in C it
  is dead code, which is exactly what a port across the two gets wrong.

## gui_agent 0.22.45 — 2026-09-04

### Fixed

#### The console destroyed its JSON viewer while it was running

Every command whose answer is an object or an array mounts a `C_YUI_JSON` and
starts it, and `destroy_json_view()` went straight to `gobj_destroy()`. The
framework rescues that — it stops the gobj itself — but it logs
`Destroying a RUNNING gobj` first, and that error is right: the comment beside
the rescue says so out loud, *"destroying a live gobj remains the CALLER's
bug, and the fix there is `gobj_stop_tree()` before `gobj_destroy()`"*.

It fired on every command after the first of a console session, which is the
shape of noise that makes a real error stop being read.

The six other `gobj_destroy()` in this app all guard with `gobj_is_running()`
and stop first; this one was the only one that did not, so it now reads like
its siblings.

## gui_agent 0.22.44 — 2026-08-29

### Added

- **`npm run overflow` — the probe that would have caught the counters bug.**
  It hunts one defect in any of these SPAs: a box whose content is wider than
  the box, on a phone viewport. Per offender it says how much it overflows,
  whether the box can SCROLL (an affordance) or only CLIPS (a defect), and how
  many children end up outside its right edge — which is what turns an overflow
  into *"the data is not there"*. Tabulator's own horizontal scroll shows up as
  `scrollable`, by design.

  **It runs Chromium by default**, and that is the point: Firefox breaks a long
  slash-separated path at its slashes, so the broken card measured clean there
  twice, at two widths. `PROBE_BROWSER=firefox` to compare the two.

  It takes any URL, so it serves gui_treedb as well —
  `node scripts/overflow.mjs https://artgins.ytreedb.com`.

## gui_agent 0.22.43 — 2026-08-29

### Fixed

- **On a phone the Statistics counters showed their names and no values.**
  Reported with a screenshot: `txMsgs`, `rxMsgs`, `txMsgsec`… all blank, and the
  only two rows with anything visible were `devices_database` and
  `commands_database`, showing the START of a path, cut off at the card's right
  edge.

  **A stat value can be a PATH, and a path is one unbreakable word.** It set the
  table's minimum width, the table grew past the 20rem card, `.STATS_TABLE`'s
  `overflow:auto` clipped what stuck out — and a value cell is `has-text-right`,
  so every short NUMBER sat at the far right of that column, in the clipped
  part. The long path filled its cell from the left and showed its first
  characters. Hence: names and paths, no numbers.

  `table-layout: fixed` makes the columns obey the container instead of the
  content, and `overflow-wrap: anywhere` lets a path wrap rather than push.
  Wrapping over three lines is the honest way to show a value that does not fit.

  ⚠️ **It only happens in Chrome, and that is why it took so long to see.**
  Firefox breaks a long path at its slashes, so the same card measured clean
  there at 412px and at 320px — values present, no overflow — while Chromium, on
  the very same card, gave `scrollWidth 499` against `clientWidth 291` with
  **8 of 8 value cells clipped**. A layout bug reproduced in one engine only is
  not a layout bug you can rule out from the other. The probe now takes
  `PROBE_BROWSER=chromium`.

## gui_agent 0.22.42 — 2026-08-29

### Added

- **A card in Statistics can be taken away from the card.** The panel's card set
  IS the workspace's selection, and the only way to drop one was to go back to
  Nodes and untick it — so a card you no longer wanted stayed, refreshing, in
  the way.

  The ✕ deselects that yuno for the workspace
  (`agent_config_remove_selected_node`), which is exactly what closing its tab
  does. **The action does not touch the DOM**: the write comes back as
  `EV_SELECTED_NODES_CHANGED` and that is what redraws, so the panel and the
  selection cannot disagree.

  Nothing is destroyed and nothing is asked: the way back is to pick it again in
  Nodes, so a confirmation would cost more than the mistake. Icon-only with the
  title carrying the meaning, like the reset beside it — two labelled buttons do
  not fit a 20rem card — and the tooltip says what it really does, *remove from
  selection*, not *delete*.

## gui_agent 0.22.41 / gui_treedb 0.17.17 — 2026-08-29

### Fixed

- **The login fields had no ✕ to empty them.** A mistyped username had to be
  erased key by key, on the one form every session starts with.

  It is a **norm of the library**, not an invention: `attach_clear()`
  (`gobj-ui`, `yui_inputs.js`) says every editable text input gets a clear
  button, shown only while the field has content AND is focused — so a form
  arriving with a remembered username does not show a ✕ on every filled field
  at once. Both logins simply never called it. app B's login already did,
  and is where the wiring was copied from.

  Two details that are the whole of the work. The username input had **no
  wrapper** to position an absolute button against, so it got one
  (`.yfield-control`). And on the password the ✕ goes to the **LEFT of the
  eye**: two different controls over the same field cannot sit on top of each
  other — measured, the ✕ ends at 1067 and the eye starts at 1071.

  Where the button SITS is the card's business: this login does not speak
  Bulma's `.control`, it has its own language (44px fields, `--yl-*`), so the
  positioning rules live in each `login.css`.

  Checked on both, against a local preview before deploying: hidden when empty,
  hidden while focused-and-empty, 24×24 when focused with content, and the
  field ends empty after the click.

## gui_agent 0.22.40 / gui_treedb 0.17.16 — 2026-08-29

### Fixed

- **`@yuneta/gobj-ui ^7.23.45`: the wheel over a graph popover, and a node
  detail that can be read and closed.** Both yunos show the same graph, so both
  had the same three: a popover that overflowed could only be scrolled by
  dragging its scrollbar — G6's zoom behavior cancels every wheel on the
  container whatever the target is, and then declines to zoom — a detail box at
  caption size, and a ✕ measuring 13×16, which is a mouse target on a good day
  and a finger target on none. Nothing to change here; the fix is in the
  library.

## gui_agent 0.22.39 / gui_treedb 0.17.15 — 2026-08-29

### Fixed

- **`@yuneta/gobj-js ^7.16.1`: a frame for a view that is gone no longer lands
  on everybody.** `C_IEVENT_CLI` looked the destination service up and, finding
  none, fell through to the SERVICE subscription model — publish the message to
  every local subscriber of the transport. That is the right home for a message
  naming NO destination and the wrong one for a message that names a service.

  Both these yunos have the shape that hits it: views mounted under a service
  name (`C_YUI_SERVICE_VIEW`) that subscribe to a backend event and are
  destroyed on navigation, while the frames already on the wire keep arriving
  addressed to a name nobody answers to. Those frames were handed to every
  subscriber, including the application gobj, whose FSM does not declare them —
  *"Event NOT DEFINED in state"*, once per frame. It was measured on a
  app B node at **38 errors in a 26 ms burst** with 38 devices emitting;
  here it is the same mechanism against whatever the console is subscribed to.

  Nothing to change in either yuno: the fix is in the runtime, and the range
  moves from `^7.13.8` to `^7.16.1`.

## 0.22.38 — 2026-08-27

### Fixed

- **gobj-ui `^7.23.44`**: `fr_t` and `fr_tm` got no date beside them in a Raw
  JSON while `to_t` did — timeranger2 spells the metadata pair `fr_*` and only
  the query's `from_*` was listed.

## 0.22.37 — 2026-08-27

### Fixed

- **Leaving the tables' schema graph ejected the operator into the editor.**
  The tables' landing reports itself as an EMPTY route, and an empty route on
  the system treedb means "land on the editor" -- the normalization that makes
  entering this treedb open the editor in the first place. So pressing the
  tables' own `schema` button twice (in, then out of its graph) did not come
  back to the tables: it changed FACE, with nothing on screen saying why.

  The normalization stays for a clean arrival. What it may no longer do is
  move anybody between faces: inside the tables, an empty route is the tables'
  landing.

- **Two buttons labelled `schema` on the same screen, doing different things.**
  The new mode bar's is now **`editor`**, which is what it opens; the tables
  keep their own `schema`, which is their schema GRAPH. Same label, same
  screen, different jobs is a trap.

  (And its icon changed to `yi-pen`: `yi-pen-to-square` is not in the set, and
  an undefined `yi-*` renders as a solid black square.)

## 0.22.36 — 2026-08-27

### Added

- **A way INTO the storage tables of the system schema.** The system treedb
  reads two ways — the schema editor, and the same thing as what it actually
  is: rows of `treedbs`, `topics` and `cols`. Both had an address from the
  start (`edit` and `raw`), and the site map listed them, but **nothing on
  screen led to the tables**: you had to type the route or fish it out of the
  map.

  A two-button bar at the top of the treedb view, built only where there are
  two faces to choose between — a data treedb has no editor, and a bar with
  one option is noise. It is a MODE, so the active one looks PRESSED rather
  than taking a colour from the palette: each of those names a KIND of action.

  Each button sends an event and does not navigate on its own; the action
  writes the route, so a reload comes back to the face you were looking at and
  the link can be shared.

## 0.22.35 — 2026-08-27

### Fixed

- **gobj-ui `^7.23.43`**: the schema editor's "raise the version" banner could
  not be dismissed, and every press raised the schema version for nothing —
  thirty-three presses for one column delete on a real node.

## 0.22.34 — 2026-08-27

### Fixed

- **gobj-ui `^7.23.42`**: a topic's table had two scrolls and its row count
  fell between them. The toolbar and the footer could never be seen at the
  same time.

## 0.22.33 — 2026-08-27

### Fixed

- **The treedb view re-entered its own mount, and the second one collided
  with the first.** Opening the system-schema treedb — or pressing `Apply`
  twice, which re-renders — produced:

  ```
  service ALREADY registered:
      C_YUI_TREEDB_TOPICS^treedb_view_<node>_<yuno>_treedb_system_schema
  cannot create 'C_YUI_TREEDB_TOPICS' as ...
  Destroying a RUNNING gobj: C_YUI_NODE^treedb_system_schema`...`__content__
  Error: can't access property "get", F is undefined
  ```

  `mount_view()` ends by calling `apply_seg()`, and one branch of `apply_seg()`
  normalizes a bare route to the editor's — by calling `yui_shell_navigate()`,
  which re-routes **synchronously**. So the node re-mounted its content from
  inside the mount that was still running, and the second mount asked for a
  service name the first still held. The stack said so line by line:
  `apply_seg` (from mount) → the normalize branch → `navigate_seg` → the shell
  → mount again.

  The navigation is **posted** now, not called: `gobj_post_event` delivers it
  on the next cycle, with the mount finished and the node free to re-route
  normally. A deferral is not a time, so it is an event to ourselves and never
  a timer. The pane is still shown synchronously — the screen must not wait
  for the url.

- **gobj-ui `^7.23.41`**: `is-light` on its own erases a chip's label, which
  cost the schema editor its topic count, its schema version and every column
  flag with no colour of its own.

## 0.22.32 — 2026-08-26

### Both yunos

- **`@yuneta/gobj-ui` `^7.23.35`, `@yuneta/gobj-js` `^7.13.8`.** The simpler
    machine-trace shape now actually arrives. 0.22.31 moved the default and it
    reached nobody who had used the developer window before (a stored
    preference beats a default, so the preference moved to a new key), and
    four of the six trace sites had no simpler shape at all — the state
    change, the injection, the publish and the subscriber forward still wrote
    the legacy `mach(…)` line. The trace is the C kernel's now, line for line,
    and the publish path stopped printing a bare `{}` under every
    publication.

## 0.22.31 — 2026-08-26

### Both yunos

- **`@yuneta/gobj-ui` `^7.23.34`, `@yuneta/gobj-js` `^7.13.7`.** The machine
    trace is written in the SIMPLER shape by default now — one line per
    transition, event first, the C kernel's default — instead of the legacy
    three (the call, the state change and the return). Both stay; the
    developer window's `Simple mach` chip swaps them.

    Two defects in that window with it: the trace lost its nesting
    INDENTATION on the way to the DOM, so it read as a flat column where the
    console read as a tree; and the empty state claimed there was no activity
    while the filter was hiding it, instead of saying that nothing matched the
    filters.

## 0.22.30 — 2026-08-26

### Both yunos

- **`@yuneta/gobj-ui` `^7.23.33`, `@yuneta/gobj-js` `^7.13.6`.** The developer
    window's `Periodic` chip now silences the timers in the browser CONSOLE
    too, not only in its own panel: with the Output selector on "Both" the
    same flood was arriving one pane over. gobj-js writes the console line
    before it calls the log sink, so it had to hand out a say
    (`set_console_log_filter`) for the window to be able to use it.

## 0.22.29 — 2026-08-26

### Both yunos

- **`@yuneta/gobj-ui` `^7.23.32`.** The developer window's `Periodic` chip now
    reaches the MACHINE trace, which is the only thing it was ever needed for:
    with Automata on it hid nothing, because every mirrored log line was signed
    by its level rather than by its event. It is also ON by default -- the
    first thing anybody saw after enabling Automata was a wall of `EV_TIMEOUT`
    with their own transitions somewhere inside it. An error or a warning is
    never hidden by it, whatever event it names.

## 0.22.28 — 2026-08-26

### Both yunos

- **`@yuneta/gobj-ui` `^7.23.31`.** Fixes the gclass window (and the treedb
    graph's raw-JSON window) never resizing its graph: the canvas kept the size
    it was born with while the window grew around it. It needed the reader to
    have last used the GRAPH view -- the viewer remembers the view mode, so it
    built the graph while its DOM was still detached, found no mount, and
    attached no `ResizeObserver`.

## 0.22.27 — 2026-08-26

### Both yunos

- **`@yuneta/gobj-ui` `^7.23.30`.** The gobj tree (the Frontend view window)
    now says on the card what a gobj IS and what it is DOING: a coloured status
    pill (stopped / running / playing), badges for the role and for `disabled`
    / `bottom` / `commands`, the FSM state on its own line, and a dashed dimmed
    border for a disabled gobj. A brighter five-hue palette with it. The
    popover grew a **`gclass` button** that opens the whole gclass -- attrs,
    commands, methods, FSM -- in a C_YUI_JSON window; it is drawn only because
    both yunos register C_YUI_JSON.

    New consumer i18n keys in both locale dirs: `service`, `child`,
    `pure child`, `volatil child`, `disabled`, `bottom`, `bottom gobj`,
    `playing`, `running (paused)`, `stopped`, `running`, `traces`,
    `view gclass`, `expand children`, `collapse children`,
    `gclass viewer unavailable`, `gclass not registered in this yuno`.

## 0.22.22 — 2026-08-25

### Both yunos

- **`@yuneta/gobj-ui` `^7.23.24`.** A line now carries an arrowhead and arrives
    at a port above the card's title, and the cards of the JSON graph and the
    gobj tree can be MOVED -- with a finger too, which needed the mounts to
    refuse the browser's gestures. The position is not kept across a refresh.

## 0.22.26 — 2026-08-26

### Both yunos

- **`@yuneta/gobj-ui` `^7.23.29`.** Folding a branch no longer re-packs the
    graph: the card under the finger stays put and so does everything still on
    screen. The gobj tree remembers its layout, zoom, camera, folds and anchor
    between visits. The anchor marks its node in all three viewers now, and the
    gobj-tree popover's close button is finally reachable with a thumb.

## 0.22.25 — 2026-08-26

### Both yunos

- **`@yuneta/gobj-ui` `^7.23.28`.** Fixes a crash on load of the treedb graph
    (`calculate_hooks_fkeys_counter is not defined`), a regression that had
    been shipping since 7.23.21.

## 0.22.24 — 2026-08-26

### Both yunos

- **`@yuneta/gobj-ui` `^7.23.27`.** The camera anchor holds its node on the
    WHEEL as well as on the zoom buttons, the crosshair and the mark on the
    anchored card are actually painted, and the wheel stopped easing.

## 0.22.23 — 2026-08-26

### Both yunos

- **`@yuneta/gobj-ui` `^7.23.26`.** The camera anchor could not be picked with
    a real mouse (a click that drifts 2px became a drag) and marked nothing
    once picked. Both fixed; JSON graph cards are `JSON_CARD` with a
    `data-json-path` now.

## 0.22.22 — 2026-08-26

### Both yunos

- **`@yuneta/gobj-ui` `^7.23.25`.** The camera anchor had no visible state and
    never centred anything; it does both now.

## 0.22.21 — 2026-08-25

### Both yunos

- **`@yuneta/gobj-ui` `^7.23.22`.** Each port of a JSON card sits on the line
    of its own row now, so a line leaves from beside the key it belongs to.

## 0.22.20 — 2026-08-25

### Both yunos

- **`@yuneta/gobj-ui` `^7.23.21`.** Every container key of a JSON card now
    opens a G6 port and its line leaves from there, instead of fourteen lines
    coming out of one anchor point.

## 0.22.19 — 2026-08-25

### Both yunos

- **`@yuneta/gobj-ui` `^7.23.20`.** The JSON graph stops drawing a pure
    collection as a node of its own: `cols` is one key of the topic dict like
    `pkey` is, so it is a ROW in the card and its columns hang from the card.

## 0.22.18 — 2026-08-25

### Both yunos

- **`@yuneta/gobj-ui` `^7.23.19`.** Brings the camera ANCHOR to the three node
    viewers: pick one element from the toolbar's crosshairs and every zoom
    leaves it in the middle. The viewers also open at ACTUAL SIZE rather than
    fitted -- one topic's schema fits at 37%, where every card is grey texture
    -- and a JSON card stops listing the containers it already draws as cards.

    Three new i18n keys in both locale files: `anchor view`, `click the element
    to centre on`, `centred: click to release`.

    Also from 7.23.17-7.23.18: the JSON viewer remembers which of its three
    views you read in, a container row says WHICH record it is, and every value
    type now clears 4.5:1 on all five surfaces the viewer paints -- an orange
    boolean on the graph's match chip used to measure 1.80:1.

## 0.22.17 — 2026-08-25

### gui_treedb

- **A key of a tranger topic can be deleted from the Keys picker.** Each key
    row gains a third action next to Rows and Live, on the backend's new
    `delete-key` (`C_TRANGER`, yunetas). The picker could always SHOW a key
    born of a port scan or a typo, and nothing could remove it — so it stayed
    in the topic, and in every view derived from the topic's keys, for ever.

    It asks first, with the topic, the key and the record count in the
    question: the delete is irrecoverable on an append-only store, and the
    count is the only thing that says what the button costs. Both halves of
    that question carry their own i18n key, so a language switch while the
    dialog is up still re-translates it.

    The key's open cards are closed BEFORE the command goes out — a Rows card
    holds a server iterator on the key and a Live card a realtime feed, and
    both would be left pointing at something that no longer exists. The answer
    is what refreshes the picker's page and the toolbar's key count; nothing
    here polls.

    Note the backend's `delete-key` is **master-only**: against a tranger
    opened with `master: 0` (a read-only replica) it refuses with "Only master
    can delete", which the view surfaces as the error it is.

## 0.22.16 — 2026-08-25

### gui_agent, gui_treedb

- **`@yuneta/gobj-ui` `^7.23.15` -> `^7.23.16`: the graph's toolbar gets its
    scroll arrows back on a phone.** In the treedb graph the toolbar shares its
    row with the pinned `GRAPH_BACK_TOPICS` link, and that was enough to lose
    them: a flex item's `min-width: auto` is its CONTENT minimum, and the
    toolbar's sections are `flex-shrink: 0`, so the toolbar refused to shrink,
    kept the whole row width, and its right arrow ended up outside the ancestor
    that clips the view. Standalone — one toolbar alone in its row, as on the
    library's test page — nothing shrinks and nothing showed.

## 0.22.15 — 2026-08-25

### gui_agent, gui_treedb

- **`@yuneta/gobj-ui` `^7.23.14` -> `^7.23.15`: the graph's long press says so
    when it crosses the line.** Deciding the press at the release costs one
    thing — while the finger is down, nothing says that letting go would now
    give the menu rather than the node's own action. A 15ms haptic tick at the
    500ms mark says it. A NOTICE, not the decision: a finger that buzzes and
    then carries the node away still gets its drag.

## 0.22.14 — 2026-08-25

### gui_agent, gui_treedb

- **`@yuneta/gobj-ui` `^7.23.13` -> `^7.23.14`: on a phone, a finger moves a
    node.** Two defects in the graph, both in the way of the plainest thing
    there is to do in edition mode. The browser was taking the gesture: G6 puts
    `touch-action: none` on its canvas and nothing on its HTML nodes, so a drag
    that started on a CARD was a page scroll — two `pointermove`s, then
    `pointercancel`, and the node stopped about 20px in while the page slid.
    And the long press fired on a TIMER while `drag-element` was already
    carrying the node, so one press meant both things at once. The press is
    arbitrated at the RELEASE now: moved -> drag, still and quick -> the
    element's own action, still and held -> the context menu. No host change,
    no new keys.

## 0.22.13 — 2026-08-24

### gui_agent, gui_treedb

- **`@yuneta/gobj-ui` `^7.23.12` -> `^7.23.13`: the graph's two selects speak
    the app's language.** The layout one and the operation-mode one rendered
    their raw names in every language, because neither went through `t()` at
    all — the Spanish console said *"Modo de operación: reading"*. Nine new
    keys in both locales: `reading`, `operation`, `writing`, `edition`,
    `manual`, `dagre`, `antv-dagre`, `d3-force`, `force-atlas2`.

## 0.22.12 — 2026-08-24

### gui_agent, gui_treedb

- **`@yuneta/gobj-ui` `^7.23.11` -> `^7.23.12`: the graph's selection-mode
    toggle looks PRESSED.** It was painted with the palette's violet, which
    that palette assigns to undo/redo — so two neighbouring buttons in the same
    strip wore the same colour for two different reasons, and the state change
    rode in the hairline of an outline glyph. It is an inverted neutral chip
    now, hue-free.

## 0.22.11 — 2026-08-24

### gui_agent, gui_treedb

- **`@yuneta/gobj-ui` `^7.23.10` -> `^7.23.11`: the treedb graph's
    multi-selection reaches a finger.** Both of its gestures hang off Shift —
    shift+click adds a card, shift+drag draws the rubber band — and a phone has
    no Shift. The graph's edit toolbar carries a **selection mode** toggle now:
    while it is on, a tap picks a card and a drag on the background draws the
    band, with panning standing aside (G6 binds panning and the band to the
    same plain drag, so one of the two has to). New host key `selection mode`,
    defined in both consoles' locales.

## 0.22.10 — 2026-08-24

### gui_agent, gui_treedb

- **`@yuneta/gobj-ui` `^7.23.9` -> `^7.23.10`: a group move no longer moves
    the whole graph.** Dragging a selection in a treedb graph also panned the
    canvas, so everything moved and the selection appeared to run away — while
    the saved result was right, because a pan writes nothing. Undo never lit on
    a graph entered through the mode selector (the history plugin was tied to a
    moment of the load rather than to the mode), and a click on the background
    lit Save on a graph nobody had touched.

## 0.22.9 — 2026-08-24

### gui_agent, gui_treedb

- **`@yuneta/gobj-ui` `^7.23.8` -> `^7.23.9`: the three G6 graphs are operable
    on a touch screen.** Pinch to zoom, a long press that opens the context
    menu, the camera restored to `operation` mode, touch-sized targets behind
    `(pointer: coarse)`, and the two floating toolbars folded behind one button
    on a narrow container.

## 0.22.8 — 2026-08-24

### gui_agent, gui_treedb

- **`@yuneta/gobj-ui` `^7.23.7` -> `^7.23.8`: the global fold leads all three
    toolbars, and both graph find boxes clear.** Switching a JSON viewer from
    tree to graph used to move the same two buttons across the row; and neither
    graph's find box had a ✕, so a term could only be removed by selecting it
    and deleting — worst on a phone, where there is no keyboard shortcut to
    fall back on.

## 0.22.7 — 2026-08-24

### gui_agent, gui_treedb

- **`@yuneta/gobj-ui` `^7.23.6` -> `^7.23.7`: the two folds are two things, in
    two places.** The GLOBAL expand/collapse leads the toolbar, ahead of the
    find box; the PER-NODE one sits on the right of each card's own header,
    where the gobj tree has always put its `+N` / `−`.

## 0.22.6 — 2026-08-24

### gui_agent, gui_treedb

- **`@yuneta/gobj-ui` `^7.23.5` -> `^7.23.6`: the fold pair sits on the right in
    both graphs.** They had the same drawings since `7.23.4` but in different
    places — one past the layout picker, the other in the middle of the camera
    cluster. The middle is the camera; a fold changes the document, not the view
    of it.

## 0.22.5 — 2026-08-24

### gui_agent, gui_treedb

- **`@yuneta/gobj-ui` `^7.23.4` -> `^7.23.5`: `C_YUI_TREEDB_GRAPH` auto-registers
    its engine.** It creates a `C_G6_NODES_TREE` child by name, and without that
    gclass the failure lands as *"GClass not registered"* from inside a
    component the host never named. Both apps register it explicitly today and
    keep working — the register is idempotent.

## 0.22.4 — 2026-08-24

### gui_agent, gui_treedb

- **`@yuneta/gobj-ui` `^7.23.3` -> `^7.23.4`: every graph's camera is built in
    one place.** `7.23.3` unified the JSON graph and stopped there; the gobj
    tree still drew actual size as a bare magnifier, fit as `arrows-to-eye` and
    fold as an eye. Both consoles show the two graphs, so the mismatch was
    visible side by side. Neither owns a camera now — they ask
    `yui_graph_camera.js` for one, and the gobj tree gains the zoom readout.

## 0.22.3 — 2026-08-24

### gui_agent, gui_treedb

- **`@yuneta/gobj-ui` `^7.23.2` -> `^7.23.3`: one action, one drawing.** The
    JSON graph's camera used a different picture from the treedb graph's for
    the same two buttons — a bare magnifier for actual size, `arrows-to-eye`
    for fit. Both consoles show the two graphs, so the mismatch was visible
    side by side. They speak the same vocabulary now, zoom readout included.

## 0.22.2 — 2026-08-24

### gui_agent, gui_treedb

- **`@yuneta/gobj-ui` `^7.23.1` -> `^7.23.2`: the treedb JSON popups are WINDOWS
    on a laptop, and the JSON graph picks a layout.** A schema or a cell's JSON
    is read *while* looking at the table it came from, which a modal cannot
    allow — they are movable, resizable, maximisable windows now, and stay
    modal sheets on a phone. The graph gains `vertical tree`, `dagre top-down`
    and `dagre left-right`.

    It also stops two errors both consoles logged when a JSON popup was closed:
    `Destroying a RUNNING gobj` for the graph child and `gobj NULL or
    DESTROYED` for the window destroyed twice.

    New locale entries: `vertical tree`, `dagre top-down`, `dagre left-right`.

## 0.22.1 — 2026-08-24

### gui_agent, gui_treedb

- **`@yuneta/gobj-ui` `^7.23.0` -> `^7.23.1`: the per-node fold handle in the
    JSON graph was invisible on a phone.** It was a bare `▾`, and at the zoom
    that fits a document on screen a glyph is a couple of pixels of ink. It is
    now the same filled chip the gobj tree draws (`+N` folded, `−` open).

## 0.22.0 — 2026-08-23

### gui_agent, gui_treedb

- **`@yuneta/gobj-ui` `^7.22.0` -> `^7.23.0`: every non-leaf card in the JSON
    graph folds on its own.** The toolbar pair is all-or-nothing, and a graph
    you can only open whole or close whole is not navigable. Each card with a
    branch now carries its own handle; a leaf gets none.

    It also repairs a defect `7.21.0` shipped into both consoles: clicking a
    card in the graph view answered *"Event NOT DEFINED in state"*, because the
    viewer had started republishing the graph child's `EV_JSON_ITEM_CLICKED` and
    neither `c_agent_console` nor `c_tranger_view` declares it — nor should
    they, having never asked for node clicks. The event stops at the viewer now.

## 0.21.0 — 2026-08-23

### gui_agent, gui_treedb

- **`@yuneta/gobj-ui` `^7.21.1` -> `^7.22.0`: the JSON graph gets a find box and
    expand/collapse.** The graph view had five ways to move the camera and none
    to find anything or to make the picture smaller, which on a real command
    answer means reading every card. Find highlights the matching rows, outlines
    their cards and says how many matched, without moving the camera;
    expand/collapse folds every card but the root and marks each cut with a
    count.

    It also repairs the viewer's toolbar on a phone: `7.21.0` let the search box
    shrink until it was a magnifier and nothing else, and in doing so removed
    the overflow that `yui_toolbar` needs to offer its scroll arrows. Both are
    back.

## 0.20.1 — 2026-08-23

### gui_agent, gui_treedb

- **`@yuneta/gobj-ui` `^7.21.0` -> `^7.21.1`: the view switch reads
    `text · tree · graph`.** The row goes from the flattest reading of the
    document to the most structured. Both consoles still OPEN on the tree —
    the order of the row is not the order of arrival.

## 0.20.0 — 2026-08-23

### gui_agent, gui_treedb

- **`@yuneta/gobj-ui` `^7.20.1` -> `^7.21.0`: the JSON viewer shows the same
    document as a GRAPH.** Third view after the tree and the raw text, hosting
    the `C_YUI_JSON_GRAPH` child both apps already knew how to draw — what is
    new is that you no longer leave the viewer to get it. The switch is now one
    button per view with the current one marked.

    Where it lands: every raw-JSON panel in the agent console, and the treedb
    console's Raw JSON feed — including its `__collapsed__` sentinels, which
    the graph draws as the stubs they are rather than pretending the document
    ends there.

    New locale entry in both apps: `graph view`.

## 0.19.1 — 2026-08-23

### gui_agent, gui_treedb

- **`@yuneta/gobj-ui` `^7.20.0` -> `^7.20.1`: `tree view` was a key no
    validator could demand.** The view switch set its label with `t(key)` where
    `key` was a ternary, so `"tree view"` never appeared inside a `t(…)` call
    and `validate-locales` — which scans for `t("literal")` — was blind to it.
    Both apps happened to carry the key already, so nothing here rendered
    wrong; what was broken is the guarantee that it would stay that way.

## 0.19.0 — 2026-08-23

### gui_agent, gui_treedb

- **`@yuneta/gobj-ui` `^7.19.4` -> `^7.20.0`: the JSON viewer shows the same
    document as raw text.** `C_YUI_JSON` had one way to read a document — the
    lazy tree — and a tree is the wrong shape for some of what people do with
    JSON here: read a command answer as it is written, take a slab of it into a
    ticket, find a string with the browser's own Ctrl+F. A toolbar switch now
    turns it into a `JSON.stringify(…, 4)` dump of the working document.

    It reaches both consoles wherever the viewer already is: the agent
    console's raw-JSON panels, and the treedb console's Raw JSON feed — where
    the text is honest about laziness, printing the `__collapsed__` sentinels
    the backend sent rather than pretending the document ends there.

    Search and expand/collapse hide with the tree; copy stays. New locale
    entries in both apps: `text view`, `tree view`,
    `text truncated; collapse some branches`.

## 0.18.3 — 2026-08-23

### gui_agent, gui_treedb

- **`@yuneta/gobj-ui` `^7.19.3` -> `^7.19.4`: an action route came back to the
    MOUNT, not to where you were.** With `redirect: "back"` or `"none"` the
    shell restored `stages.main.active_route` — the route the view is DECLARED
    at — so under a node tree everything below it, which is subpath the node
    owns, was thrown away. Reported on the app B console, where switching
    the theme from a deep graph landed on the workspace root; here the same
    held for `/preferences`, `/sitemap` and the dev-tools routes. The agent
    console's own theme button never showed it because it is a plain event and
    touches no route.

## 0.18.2 — 2026-08-23

### gui_agent, gui_treedb

- **`@yuneta/gobj-ui` `^7.19.1` -> `^7.19.3`: a shift+click on a card no longer
    smears a text selection across the graph.** Shift+click is the browser's
    own extend-the-text-selection gesture, so the moment it came to mean
    something in the graph, marking three nodes also painted their labels blue.
    The canvas is a canvas. The popovers keep their selectable text — they
    carry record data an operator copies out.

## 0.18.1 — 2026-08-23

### gui_agent, gui_treedb

- **`@yuneta/gobj-ui` `^7.19.0` -> `^7.19.1`: `1:1` was a dead button, and the
    minimap floated into the middle of the graph in full screen.** The first
    fired no event at all — the click landed on the text glyph, and G6's
    toolbar only reacts to the item itself. The second was placed in pixels
    computed once, so growing the container left it halfway up the left edge,
    on top of the graph it is there to explain; it is anchored in CSS now and
    follows the theme, instead of being a white box over a near-black canvas.

    Both reported from the deployed treedb GUI.

## 0.18.0 — 2026-08-23

### gui_agent, gui_treedb

- **`@yuneta/gobj-ui` `^7.18.3` -> `^7.19.0`: the two consoles stop deciding
    their tab routes twice.** Both have a workspace whose tabs the operator
    opens, and both answered the same two questions in their own `c_app.js` —
    which is why one of them could have the first one wrong while the other
    had it right, and nothing said so. The deciding moves to
    `yui_tab_routes.js` (`yui_tab_split_subpath`, `yui_tab_position_plan`,
    `yui_tab_decode_id`), tests and all.

    `gui_treedb` loses `route_helpers.js` — `tab_position_plan` is the library
    function now, with its tests carried over — and its four subpath parses,
    plus its local `decode_tail`, go through the shared split. `gui_agent`
    loses `split_node_subpath` and the copy of the position logic it had
    inline.

    **The wiring stays where it was.** gui_treedb restores on its transport's
    `EV_ON_OPEN`, gui_agent normalizes the route as it arrives, and both are
    right about when their own tabs become real. Nothing about behaviour
    changes here: it is the same decisions, read from one place.

    Re-verified on both deployed consoles after the move: navigate deep,
    reload, url identical — `.../treedb_authzs/__graphs__`,
    `.../treedb_authzs/graph/roles`, `.../users/info`.

## 0.17.6 — 2026-08-23

### gui_agent

- **fix: F5 on a deep Schemas route landed on somebody else's default.**
    Standing on
    `#/schemas/node/<node>%1F<yuno>/treedb_authzs/__graphs__` and reloading
    answered with `.../treedb_system_schema/edit` — a different treedb, in a
    different view.

    A node tab's route is registered when the node is OPENED, so on a cold
    load it does not exist yet: the shell resolves as far as the workspace
    home (`/schemas/node`) and hands the whole rest over as the subpath —
    `<id>/treedb_authzs/__graphs__`, not `<id>`. The restore read all of it as
    the node id, matched no node, gave up and went to the first tab, which
    then stamped its own default treedb and that treedb its own default view.
    Every segment past the id was thrown away, which is why a BARE node tab
    survived a reload and nothing deeper did.

    The id is the FIRST segment now and the rest travels with it
    (`split_node_subpath`, pure and tested). Only that segment is decoded: the
    id carries a `0x1F` and reaches the url percent-encoded, but decoding the
    whole tail first would turn an encoded slash inside an id into a
    separator.

    Verified on the deployed console, both routes from the report: navigate,
    reload, and the url comes back identical.

## 0.17.5 — 2026-08-23

### gui_agent, gui_treedb

- **`@yuneta/gobj-ui` `^7.17.0` -> `^7.18.3`: zoom to the selection, and the
    keys work after clicking a node.** The graph toolbar gains a
    fit-to-selection button next to `fit` — edition only, disabled while
    nothing is selected. And the keyboard reaches the graph after a card is
    clicked, which it did not: a card is a DOM element, so pressing one sent
    the focus to `<body>` and Escape, ctrl+A and Delete went nowhere. New i18n
    key: `zoom to selection`.

## 0.17.4 — 2026-08-23

### gui_agent, gui_treedb

- **`@yuneta/gobj-ui` `^7.16.0` -> `^7.17.0`: the graph selection gets its
    keys.** **Esc** clears it, **ctrl/cmd+A** takes every node, and **Delete**
    deletes it behind the same confirmation the per-node icon shows — the
    record's key for one, the count for more, and the children about to be
    UNLINKED and the parents about to be detached, summed over the set. The
    keys only reach a graph that has focus, so ctrl+A typed in the find box
    still selects the text. No new i18n keys.

## 0.17.3 — 2026-08-23

### gui_agent, gui_treedb

- **`@yuneta/gobj-ui` `^7.15.0` -> `^7.16.0`: the treedb graph can be
    rearranged more than one node at a time.** In edition mode, shift+click
    adds a node to the selection or takes it out, shift+drag on the canvas is a
    rubber band, and dragging any selected node moves the whole set as one
    undo. The ring is painted into the card's own html, because an html node
    draws no state style — the same trap that kept the amber highlight
    invisible until `7.3.0`. No new i18n keys: a selection has no words.

## 0.17.2 — 2026-08-23

### gui_agent, gui_treedb

- **`@yuneta/gobj-ui` `^7.14.3` -> `^7.15.0`: the graph's toolbar stops
    promising what it does not do.** The house that both consoles show over
    the treedb graph was the button people reached for to get the graph back,
    and it never gave it to them: the action is `zoomTo(1)`, which sets the
    scale and leaves the camera where it was. It is **`1:1`** now, the zoom
    level is shown next to it, the groups are separated by gaps, and both
    floating toolbars follow the theme instead of being two light islands over
    a dark canvas.

- **two i18n keys, `actual size` and `zoom level`**, in `es` and `en`. Both
    are tooltips of the toolbar above; without them the key shows on hover.

## 0.17.1 — 2026-08-23

### gui_agent

- **fix: the url For TreeDB proposes now reads the certificate the gate
    actually serves.** The scan looked for the FQDN in one place only — the
    `__ssl_certificate__` config VARIABLE — and fell through to the realm id
    when it was absent. For a backend whose realm is named
    `demo.app.example` and whose certificate says
    `app.example`, the proposal was a host that resolves nowhere,
    and the connection pasted into gui_treedb could not open.

    The evidence was in the same config all along, written the other way:
    a plain `ssl_certificate` inside the `crypto` of the gate, which is how
    the yunos that carry no such variable say it. It is now read there too
    (`cert_host_of_config`), after the variable and before the realm id. A
    yuno holds several gates and they may serve different certificates, so
    the one whose url wears the TOP port wins; with no url to match, any
    certificate beats the realm id. A wildcard certificate names no host and
    is skipped.

    The url stays a PROPOSAL — the row is editable and the connection still
    arrives disconnected — but it is now a proposal built on the name a
    client must actually use.

## 0.17.0 — 2026-08-23

### gui_treedb

- **feat: connect several connections, or disconnect them.** After pasting a
    scanned deploy centre there were two hundred rows and one plug icon each:
    removing many had its dialog, browsing many had the header box, and
    connecting many had nothing. The browse checkbox could not be borrowed for
    it — it already means "browse this treedb", and one checkbox cannot mean
    two things.

    Its own dialog then (`CONNECTIONS_CONNECT_MANY`), and not a *Connect all*
    button: what is wanted after a paste is usually *these* backends, not all
    of them. It opens showing the connect INTENT of every connection — ticked
    is connected — with a three-state select-all, so ticking everything is one
    click and disconnecting a handful is the same box. That is why it is one
    button and not two.

    The count says what Apply will CHANGE, not what is ticked (`2 to connect ·
    1 to disconnect`), and Apply stays dead while it would change nothing: a
    box opened on a half-connected set must not announce work it is not going
    to do. It applies in ONE write (`EV_SET_CONNS_ENABLED`, per-connection
    values) and therefore one reconciliation of the transports — publishing
    per connection would have the app root reconcile the whole set once per
    connection.

## 0.16.1 — 2026-08-23

### gui_treedb

- **fix: the header box of the browse column did nothing at all.** Two
    defects stacked on the same click, both found by driving the deployed
    app rather than by reading the source:

    It was born **disabled**. Tabulator draws the header before the rows
    exist, so the formatter asked "is there anything on screen to browse?",
    was told no, and painted a dead box — and the first load goes through
    `tableBuilt`, which was the one data path that did not repaint the
    header afterwards. A disabled checkbox does not even emit a click, so
    the whole feature was unreachable after an F5.

    And the click **cancelled itself**. The handler called
    `preventDefault()` so the box would never show a state the config did
    not have; cancelling a checkbox click makes the browser revert the tick
    when the dispatch ends, and the repaint the event triggers runs in a
    microtask BEFORE that. The state was written, the table repainted, the
    count updated — and then the revert landed last and put the box back.
    The lesson is in the code: a header box is repainted by what the config
    ends up holding, and the browser's own tick is left alone.

## 0.16.0 — 2026-08-23

What a paste of two hundred backends asks for: a header that takes the
column, and a document that does not decide for you.

### gui_treedb

- **feat: the browse column has a header box.** Connections had a checkbox
    per service and a tri-state one per connection, and none in the column
    header — the third level the gui_agent picker gained in 0.14.4. It has
    it now, with the same three states, covering **what the filter leaves on
    screen** (`CONNECTIONS_ALL_CHECK`): "all" over rows nobody can see is not
    what the eye agreed to. The state is counted over SERVICES, so a header
    reading "all" cannot be hiding half a connection unticked.

    One gesture is ONE write: the toggle sends a single `EV_SET_CONNS_BROWSE`
    to `C_TREEDB_CONFIG` instead of one `EV_SET_CONN_SERVICES` per
    connection, which for a pasted deploy centre was two hundred trips to
    localStorage and two hundred rebuilt pickers.

### gui_agent

- **change: the copy For TreeDB arrives with nothing ticked.** It marked
    every browsable service `selected: true`, on the grounds that the
    operator asked for the yuno and not for a subset of it. That reads
    differently at scale: pasting a scanned deploy centre into Connections
    opened every treedb of every node at once, and untick-what-I-do-not-want
    is the wrong way round when there are hundreds. The document now says
    what each yuno EXPOSES; which of it to open is decided where it is
    pasted — in one click, on the header box above.

## 0.15.1 — 2026-08-23

Two details of the 0.15.0 convergence: what was lost in adopting the picker's
shape, and what the header did differently on a phone.

### gui_treedb

- **fix: removing several connections is back, and the checkbox keeps its
    meaning.** In 0.15.0 the checkbox came to mean BROWSE in both tables —
    which was the point — and with it went the only way to remove several
    connections at once: what was left was one at a time. The *Remove several*
    button (`CONNECTIONS_DELETE_MANY`) opens a dialog with **its own** list of
    checkboxes, a three-state *select all*, and the remove button dead until
    something is ticked. The table's own checkboxes are not touched: going on
    ticking "browse" never risks a deletion.

- **fix: the fold sits beside the search box on a phone too.** The Connections
    header laid out `[title][fold]` and let the search box drop to the next
    line, so the same control appeared next to the search box in Schemas and
    next to the title in Connections. Fold and search are now **one unit that
    wraps together** (`CONNECTIONS_FINDER` / `PICKER_FINDER` /
    `STATNODES_FINDER`): in all three tables the fold is immediately left of
    the search box, at 390px as at 1440px. Measured, not assumed.

### gui_agent

- **fix: the same fold + search unit** in the Schemas node picker
    (`STATNODES_FINDER`), for the reason above: the three places the user sees
    the same table put the control in the same spot.

## 0.15.0 — 2026-08-23

### gui_treedb

- **feat: Connections and gui_agent's Schemas picker read the same.** The two
    tables show the same thing — a backend and the treedbs it exposes — and
    one is pasted **literally** into the other (the *For TreeDB* button), yet
    they were presented differently in small, expensive ways: one was a tree
    and the other a flat table with a **nested sub-table**; the checkbox meant
    "open" in one and "select for deletion" in the other; the status was a dot
    and a word against three columns of icons.

    Connections adopts the picker's shape:

    - **services are child rows**, not a table inside the row;
    - the **checkbox means BROWSE** in both, with the three states on the
      connection row (none / some / all);
    - the **status** is a dot and a word in one cell;
    - **search box and count** as in the picker (`N connections · M services ·
      K to browse`), and the general fold hugging the left edge;
    - what only exists here — edit the url, connect, clone, remove — stays
      here, as icons **at the end of the row**, in a single cell.

    With the sub-table goes what was holding it up: the `basic` renderer (it
    was there because a row was taller than its cells and the editor scrolled
    off screen), destroying the sub-tables before every reload, and recomputing
    heights. The **virtual** renderer is back, which is what hundreds of
    backends need.

    ⚠️ **Removing many by selection goes** (0.13.5): that checkbox now means
    browse. Removal stays row by row with its bin. If it is wanted back, its
    natural place is an action over the ticked connections, not the checkbox.

## 0.14.5 — 2026-08-23

### gui_agent and gui_treedb

- **fix: the general fold hugs the left edge.** It sat inside the action group
    (right) or just behind the search box, and on a phone it ended up floating
    at the end of a line: where it cannot be seen. It is now the **first
    element** of the toolbar, before the title and the search box, in all three
    tables — the Statistics/Schemas picker, the TreeDBs one and the Connections
    table. It folds what you are looking at, so it lives where the eye starts,
    and a row that wraps leaves it where it was.

    Measured at 390px: the button lands at the same x as the toolbar in all
    three.

## 0.14.4 — 2026-08-23

### gui_agent

- **feat: the picker header opens or closes EVERYTHING shown.** The third level
    was missing: there was a checkbox per yuno and one per node, and none in
    the column header. It has one now, with the same three states, and it
    covers **what the filter leaves on screen** — the same decision the shared
    facility of gobj-ui takes, and for the same reason: an "all" over rows
    nobody can see is not what the eye agreed to.

    It is written on the live element, not by rebuilding the columns: a
    `titleFormatter` runs again only on `setColumns()`, which re-renders every
    row — a whole table redrawn to move one checkbox between its three states.

### gui_treedb

- **feat: a general fold in the Connections table.** Every row opens its
    services sub-table with its chevron and there was no way to open them all.
    The same button as in the pickers, with the same icon rule, and **one
    single write** (`EV_SET_CONNS_EXPANDED`): the folded set is persisted, and
    saving it row by row would write the configuration once per connection.

## 0.14.3 — 2026-08-22

### gui_agent and gui_treedb

- **fix: on a phone the toolbar left the fold out of reach.** The buttons rode
    loose in an `is-flex` row **with no wrap** (gui_agent) or wrapping one at a
    time (gui_treedb): on a phone each button stole a little from the search
    box until it read "Search h", and the last one fell off the edge. The
    buttons now travel **together** in their own group — on one line they stay
    to the right of the search box; on a phone the whole group drops to the
    next line — and the search box grows to 22rem but never below 12.

    Measured on a phone viewport (390px), which is the only way to see it:
    jsdom does not load Bulma and a width rule is not checked by reading the
    source.

## 0.14.2 — 2026-08-22

### gui_agent

- **feat: the NODE checkbox opens or closes all its yunos, and the toolbar
    folds the whole tree.** The Statistics and Schemas picker had a checkbox
    per yuno and none on the node: opening the twelve yunos of one machine was
    twelve clicks. The node now carries its **three-state** checkbox — none,
    some (half mark), all —, a half mark opens the rest, and it only closes
    when they were all open. It is **one single write**
    (`agent_config_set_selected_nodes()` takes the whole list), not one per
    yuno.

    And the toolbar has a **general fold**: a button whose icon says what the
    click will do — chevron down while anything is still folded, chevron right
    once everything is open. It keeps up when you fold by hand too. Mind what
    it costs in Schemas: expanding a node is what arms the treedb probe of its
    yunos, so "expand everything" asks them all — which is exactly what the
    operator was about to do click by click.

### gui_treedb

- **feat: a general fold in the picker toolbar.** The same button, with the
    same icon rule, over the connections table.

## 0.14.1 — 2026-08-22

### gui_treedb

- **feat: the connection's checkbox opens or closes ALL its treedbs, app
    `0.14.1`.** Three states, which is what there is to say: none, some (half
    mark) and all. Half ticked opens the rest — that is what a click on "not
    all of it yet" invites — and it only closes when they were all open. It
    travels in **one single event** (`EV_SET_SERVICES_SELECTED`): sending a
    dozen `EV_TOGGLE_SELECTED` would save the configuration a dozen times and
    rebuild the tabs a dozen times, with the same list reaching the shell over
    and over.

- **fix: ticking no longer folds the tree.** `setData()` resets the tree and
    this table reloads on every tick, so ticking a treedb folded the very
    connection you were looking inside. What is open is now remembered and put
    back — what the operator folded by hand stays folded. Only the FIRST load
    decides on its own, and "first" means the first one **with rows**: this
    view is mounted before the connections arrive, and an empty reload counted
    as the first and left the real one folded.

## 0.14.0 — 2026-08-22

Both yunos are back on **the same version**, which is this repo's rule since
`0.3.0` and had been lost along the way (`gui_agent` was on `0.9.x` and
`gui_treedb` on `0.13.x`; the entries below keep the number each one carried
when it was written). `0.14.0` sits above both.


### gui_agent

- **chore: the framework methods answer the contract, app `0.9.12`**
    (`@yuneta/gobj-ui` `^7.14.2` -> `^7.14.3`). `C_AGENT_CONSOLE.mt_start`
    answered a bare `return;` on the empty-state panel, where the contract says
    a number. Nobody was reading it — which is the point of fixing it before
    somebody does, as the runtime's own `=== 0` guards just showed.

- **chore: `@yuneta/gobj-js` `^7.13.3` -> `^7.13.5`, app `0.9.11`** — the audit
    of that same trap across the runtime: `mt_publication_pre_filter`, `mt_play`
    and `mt_subscription_added` also read a boolean as if it were the C int.

- **fix: one delete no longer arrives five times, app `0.9.9`**
    (`@yuneta/gobj-js` `^7.13.2` -> `^7.13.3`). A treedb view subscribes to
    `EV_TREEDB_NODE_DELETED` once per topic, each with a
    `{treedb_name, topic_name}` filter — and that filter never filtered
    anything: `gobj_publish_event()` compared a BOOLEAN with `=== 0`, so a
    subscription that did not match was published to anyway. Deleting one row
    reached the table five times (once per topic of the treedb) and the four
    strays logged *"record not found"*. Measured on the wire first — one frame
    out, one answer in — which is what said the copies were being made in the
    browser.

- **fix: after deleting the selected rows, the table still described the
    selection, app `0.9.8`** (`@yuneta/gobj-ui` `^7.14.1` -> `^7.14.2`).
    Tabulator deselects a row it deletes, but SILENTLY — so no
    `EV_UNSELECT_ROWS` arrived and the bar kept counting rows that were gone,
    with Delete and Copy still enabled. Verified on the local node: tick one
    user, delete it, and the bar and both buttons go with it.

- **feat: a column drag can be undone, app `0.9.7`** (`@yuneta/gobj-ui`
    `^7.13.6` -> `^7.14.1`). Dragging a column by its handle is a WRITE —
    `order` is a field, so the drop lands in the store the moment you let go —
    and the only way back was dragging every row to where you thought it had
    been. The editor's toolbar now grows an *Undo the order* button that puts
    the columns back where they were before the dragging STARTED: the order is
    remembered once per topic, before the first drag and not before each one.
    It shows only while there is somewhere to go back to, and a refresh drops
    it. The key `"undo the order"` is defined here.

- **fix: the Schemas workspace's controls are the size of controls, app
    `0.9.6`** (`@yuneta/gobj-ui` `^7.13.3` -> `^7.13.6`). Every button and icon
    of the schema editor was `is-small`: its toolbar (Diagrama, Comprobar,
    Exportar, Importar, Nueva columna, Recargar), the back arrow, the per-row
    edit/duplicate/delete icons — `is-small` twice, the button and the icon
    inside it, so a 12px target — the version-bump button, the drag handle and
    every dialog button. They sat directly under this app's own Diferencias /
    Aplicar, which are default-sized, and read as a lesser control set. Nothing
    in `C_AGENT_TREEDB` itself needed changing: its buttons were already
    default.

    The dialogs you TYPE into followed (`7.13.5`): the labels, inputs, selects,
    textareas and flag checkboxes of the column and topic forms were the one
    size the rest of the editor had just stopped using. And a treedb card is
    wide enough for a treedb name now (`7.13.6`): the grid started at `9rem`,
    where `treedb_yuneta_agent` broke into three lines inside its own card.

    What stays small is what is data in bulk — the report tables, the crumbs
    and the export/import textareas holding a C literal or a JSON dump.

- **feat: the topic tables of the Schemas workspace say how many rows are
    ticked, app `0.9.4`** (`with_selection_bar`, `@yuneta/gobj-ui`
    `^7.12.0` -> `^7.13.3`). With 200 rows to a page, the checkboxes that
    answer that question are not all on screen, and the toolbar only went
    enabled or disabled. The bar shows in edition mode, carries no action of
    its own (Delete and Copy are right above it) and takes its two words from
    this app's i18n, which is why the flag is opt-in.

    The same gobj-ui range brings the header filter box back to a quiet
    hairline: it had been wearing the cell editor's border — one hard box per
    column across the top of every table, link-blue in dark theme.

- **chore: `@yuneta/gobj-ui` `^7.11.1` -> `^7.12.0`, app `0.9.3`.** The Schemas
    workspace's topic tables take the shared selection with it — and with it the
    fix that stops their header checkbox reaching past the header filters.
    Verified on the deployed console against app A's agent treedb: filter
    `yunos` by role to 2 of 17, tick the header, and the toolbar acts on 2.

- **feat: the answer table can be narrowed to the rows you mean, app `0.9.2`.**
    `yui_copy_table_json()` has always copied the SELECTION when there is one
    and the whole screen otherwise — and this table had no way to make one, so
    half of that sentence was unreachable and Copy could only ever take
    everything. `list-yunos` on a busy node answers forty rows. The answer table
    now carries the shared checkbox column (gobj-ui `yui_table_select.js`,
    `^7.0.0` -> `^7.11.1`) and a bar that says how many are ticked.

    The bar carries **no action**, deliberately: the tables of this app are
    projections of what the control center answered — nodes, yunos, an agent's
    reply — not data this app owns, so there is nothing here to delete in bulk.
    The doing is the Copy button that was already there. For the same reason
    the two pickers get nothing: the Statistics/Schemas picker's checkbox is
    taken (it opens and closes that yuno's tab), and two checkboxes per row
    meaning two different things is worse than none.

- **fix: "For TreeDB" probes what it needs, app `0.9.1`.** The button copies the
    yunos shown as gui_treedb connections, and only a yuno KNOWN to hold a
    treedb can be one — but that knowledge arrives from a `services` probe armed
    by EXPANDING a node, and nowhere else. So over a full tree of treedb
    backends, with nothing expanded, the button answered *"no yuno with a treedb
    is shown"*; and with one node open it copied that node and said nothing
    about the rest, which is the worse half — a partial document that looks
    complete. The scan now runs in two phases: probe every shown yuno whose
    treedb state is still unknown, then ask the ones that hold a treedb where
    they listen. The round trips are bounded by what is in the table and are
    spent on one deliberate click, and the button carries `is-loading` while
    they travel.

- **fix: a collapsed node says which of its yunos are open, app `0.8.2`.** In
    Statistics and Schemas what is open is a YUNO, and the checkbox that says
    so is on a child row — invisible while the node is collapsed, which is how
    a node is read most of the time. The node row now carries the labels of its
    open yunos, the same text its tabs are named after (`+N` past the second).
    It is read from the SELECTION, not from the loaded children: it is asked
    exactly when the children are not on screen, and a node whose list-yunos
    has not answered yet has none at all.

- **fix: the status is not cut in half on a phone.** `fitColumns` leaves that
    column about half of what "Running Read only" needs, and Tabulator ends a
    cell that does not fit with an ellipsis. Name and status now WRAP instead
    (`variableHeight` grows the row), so a narrow screen shows two lines rather
    than half a sentence.

- **fix: a yuno tab names its NODE too** (`yuneta_agent · node1`). Every node
    runs a `yuneta_agent`, so two tabs of two nodes read the same and there was
    no way to know which one you were typing into. The yuno stays first: it is
    what was picked and what the eye scans for, and a tab strip truncates at the
    end. Both halves are DATA — a yuno role and a hostname — never i18n keys.

- **fix: the strip of treedbs remembers what each one had open**
    (`remember_position`, gobj-ui 6.2.1). Open a topic inside a treedb, move to
    a sibling, come back — and it was at its cards, with browser Back the only
    way to the table that was there. That strip is a row of tabs and a treedb
    has a position inside it, so its item points at that position. Reported from
    `treedb_authzs/users`.

- **chore: `@yuneta/gobj-ui` `^6.0.0` -> `^6.2.1`**, which is where the schema
    editor lives.

- **feat: the Schemas workspace edits a schema AS A SCHEMA.** Every schema a
    yuno holds lives in its `treedb_system_schema`, stored as data in three flat
    topics linked by fkeys — `treedbs` -> `topics` -> `cols`. That is the right
    storage and it was the whole screen: adding one column to one topic meant
    finding it in a table holding every column of every topic of every treedb
    the yuno has, composing the parent fkey by hand, and remembering to raise a
    `topic_version` that nothing asks about.

    The new landing of that treedb is gobj-ui's **`C_YUI_SCHEMA_EDITOR`**:
    treedb -> topics -> columns in declared order, with the storage composed
    underneath. The columns **reorder by dragging** (`order` is a field, so a
    drop writes the rows whose place actually changed); the **flags** are
    checkboxes that say what they do; **check** reports what the treedb would
    refuse before the restart that finds out; **export** gives the schema as its
    C literal, because an edit made here works and lives nowhere the next build
    knows about; **import** shows a plan before it runs; and the **diagram**
    finally draws the schema being edited rather than the meta schema —
    treedbs/topics/cols, the same three cards on every yuno.

    **The versions travel with every write** and the operator is never asked to
    remember either: `topic_version`, without which the persisted
    `topic_cols.json` masks the whole edit and the restart succeeds having
    changed nothing, and `schema_version`, which is what publishes the schema as
    a whole. The Apply confirmation — the one that restarts the yuno — now says
    how many errors the check found, because that restart is what makes a broken
    schema expensive.

    The raw meta tables keep their address (`raw`, and each topic by name); a
    bare route on that treedb lands on the editor.

- **fix: the routing adapter echoes CREATED for a create.** `update-node` with
    `options.create` is an upsert and is how every view here creates a node —
    the fkey in the record only becomes a link through the `autolink` that
    travels with it. Echoed as "updated", a subscriber answered that its table
    is missing a row, which is true and is not the news.

- **fix: the FIRST route of a mount is no longer swallowed.** `null` ("nothing
    applied yet") and `""` ("the bare route") were read as one, so the route
    that decides which landing a treedb gets never arrived.

### gui_treedb

- **fix/feat: Select is a TABLE, and its checkbox is no longer forbidden, app
    `0.13.15`.** Two things crossing on the same screen:

    The checkbox arrived `disabled` when the backend was not connected, and the
    reason was written only in the branch that was NOT painted when there were
    services: the operator saw the treedb they wanted to open, could not tick
    it, and nothing said why. A selection is a PREFERENCE ("open this treedb
    here"), not an action on a live socket — so the checkbox no longer waits
    for the transport, and **the tab is created all the same**, in red while
    there is no session, with the view saying "backend not connected" right
    where the question is asked. That second half needed `C_APP`, which emitted
    the tab only if the connection had ever reached a session: between the two
    halves, ticking did nothing visible.

    And the presentation moves from card-per-connection to a **table**
    (Tabulator as a tree: the connection on top, its treedbs underneath), with
    a search box over both levels, a count (`N connections · M treedbs · K
    open`) and the virtual renderer. A deploy centre reaches hundreds of nodes:
    one card per connection with a line per service is a page of infinite
    scroll that cannot be searched either. It opens expanded with five
    connections or fewer; from there on it starts folded and the search box is
    the way.

- **chore: the framework methods answer the contract, app `0.13.14`**
    (`@yuneta/gobj-ui` `^7.14.2` -> `^7.14.3`). Two bare `return;` in
    `C_TRANGER_VIEW.mt_start` and `C_TREEDB_VIEW.mt_create`.

- **chore: `@yuneta/gobj-js` `^7.13.3` -> `^7.13.5`, app `0.13.13`** (the audit
    of the same trap across the runtime).

- **fix: one delete no longer arrives once per topic, app `0.13.11`**
    (`@yuneta/gobj-js` `^7.13.2` -> `^7.13.3`, the `__filter__` fix).

- **fix: after deleting the selected rows, the table still described the
    selection, app `0.13.10`** (`@yuneta/gobj-ui` `^7.13.6` -> `^7.14.2`).

- **chore: `@yuneta/gobj-ui` `^7.13.3` -> `^7.13.6`, app `0.13.9`** (the schema
    editor's controls stop being `is-small` and its cards fit a treedb name;
    this app does not mount that editor, so it only travels with the range).

- **feat: the topic tables say how many rows are ticked, app `0.13.7`**
    (`with_selection_bar`, `@yuneta/gobj-ui` `^7.12.0` -> `^7.13.3`). This app
    pulls each topic a PAGE at a time, 200 rows to a page — which is exactly
    why the count is worth the two i18n keys it asks for: the checkboxes that
    answer it are not all on screen. The bar shows in edition mode and carries
    no action of its own; the table's toolbar already has Delete and Copy.

    The same range brings the quiet header filter box (it had been wearing the
    cell editor's border, one hard box per column, link-blue in dark).

- **chore: `@yuneta/gobj-ui` `^7.11.1` -> `^7.12.0`, app `0.13.6`.** The topic
    tables take the shared selection with it, and with it the fix that stops
    their header checkbox reaching past the header filters — the button beside
    that checkbox deletes.

- **feat: the connections table selects rows, and removes the lot, app
    `0.13.5`.** After a scan there are twenty connections in that table, and
    removing the ones that do not belong there meant twenty trips through the
    ✕ and its confirmation. Every row now carries a checkbox (the header ticks
    what the filters leave ON SCREEN), a bar appears while something is ticked
    — "3 selected", *Remove selected*, and a way out — and the removal asks
    ONCE, naming the count and listing what is going. Selection is driven only
    by the checkbox, never by clicking the row: that row holds four editors, an
    expander and a nested table.

    The facility is **gobj-ui's**, not this app's (`yui_table_select.js`,
    `@yuneta/gobj-ui` `^7.10.3` -> `^7.11.1`): every table that can remove a row
    is eventually asked to remove twenty, and this is the second table to want
    it after the treedb topic table — which is where both of its decisions were
    learned.

- **fix: an import ADDS WHAT IS NEW, app `0.13.4`.** Every imported connection
    was given a fresh id, and a fresh id is a new row by construction — so
    pasting the document again duplicated the whole set. And it IS pasted
    again: the agent console rebuilds it whole on every scan, so the paste that
    brings the one yuno a node has gained brings the twenty it already had with
    it. The set already configured is now matched first, by what identifies a
    connection — its url and the service reached through it, not its id and not
    its label, which is edited here and must not turn a re-paste into a second
    row of the same thing. A connection already present is left ALONE: it may
    have been edited since (a host fixed by hand, services unticked), and the
    document arriving is not more authoritative than that. The view says what
    happened ("3 added · 20 already here"), because an import that adds nothing
    is a correct outcome and used to look like a button that did nothing. The
    decision is a pure function with its own tests (`conn_helpers.js`).

- **fix: coming back from Select lands where the tab was left, app `0.7.5`.**
    A tab replays its position when it is ENTERED AGAIN, and "again" is
    decided by whether the previous route was another tab. The picker returned
    from that decision early, so the tab it left behind stayed on record as
    the one we were in: going to Select and back read exactly like the view's
    own "← Topics" (walking UP out of a topic), which does not replay — and
    RECORDS the root, so the position was not only skipped, it was erased.

    The tab we were in is now consumed at the one point every route passes
    through and written again only by the tab branch, so a route that forgets
    to clear it cannot exist.

- **feat: a Topics tab says which node it browses, app `0.7.4`.** A tab is
    labelled with the treedb name, and a treedb name is not unique across
    backends: two tabs reading `treedb_yuneta_agent` are two different machines.
    The connection url now prints in the view's toolbar (gobj-ui `source_url`),
    not in the tab label — a tab wide enough for
    `wss://artgins.yunetacontrol.com:1996` is a tab bar with room for one tab.

- **change: Connections is the third rail entry, not the first.** The rail opens
    on the work — Topics, Graphs — and the backends are where you go when one
    has to be added or fixed, which is not what a session is spent doing. The
    landing route is unchanged (`/topics/select`), and `/connections` is the
    same route, linkable and in the site map as before.

- **chore: `@yuneta/gobj-ui` `^6.2.1` -> `^6.3.0`**, which is where `source_url`
    lives.

- **fix: a tab keeps what it had open, app `0.7.3`.** Which tab was active was
    already remembered; the topic open inside it was not, so clicking back onto
    a tab landed on its cards and browser Back was the only way to the table
    that was there.

    A tab's nav item is a FIXED route — `yui_shell_set_submenu()` registers it
    in the shell's item index, and that route is where the tab's view is
    MOUNTED and what a deep link resolves to — so the position cannot travel in
    the item the way it does in a `C_YUI_NODE` tree. It is replayed when the tab
    is ENTERED AGAIN, which is the whole subtlety: arriving at the root of the
    tab you were already in is the way OUT of a topic (the view's own
    "← Topics" button), and replaying there would make that button do nothing.
    The decision is a tested function, `tab_position_plan()`.

- **chore: `@yuneta/gobj-ui` `^6.0.0` -> `^6.2.1`, app `0.7.2`.** A
    dependency-only bump, so the two consumers of the v2 line stay on one
    version. Nothing in 6.2.x changes what this app does either: the nav item
    that points at a remembered position is opt-in (`remember_position`) and
    this app does not set it — worth knowing that the option exists, because
    its own workspaces have the same shape. Nothing in 6.1.x changes what this app draws: the schema landing
    it mounts is handed a `node_route` (`card_action_routes` in `c_app.js`), so
    a node click is a hash navigation here exactly as before — and since 6.1.2
    publishing that click instead is opt-in (`with_node_click`), which this app
    does not set.

### gui_agent and gui_treedb

- **chore: `@yuneta/gobj-js` `^7.12.0` -> `^7.13.2`, `@yuneta/gobj-ui`
    `^5.17.0` -> `^6.0.0`**, which is where a `qualified` pkey becomes a key
    the store hands out instead of one the operator is asked to type.

    The SDK re-keyed the `topics` and `cols` topics of
    `treedb_system_schema`: they carried a rowid, they now carry the qualified
    name — the id of the parent, a dot, and the record's own name
    (`treedb_appdb.yunos.yuno_role`). For the Schemas workspace that
    changes three things: a card is labelled by the leaf and not by the whole
    path, the create form stops asking for the id, and **editing a column is an
    update**. It used to be a create — a rowid pkey has no update — so every
    save appended a second column under the same name.

    gobj-ui 6.0.0 is a dependency-only major: no API moved, it raises its own
    peer floor to gobj-js `^7.13.2`, which is why both ranges travel together.
    Against a node whose SDK still keys those topics by rowid nothing changes;
    the flag is absent and every path takes its previous branch.

- **chore: `@yuneta/gobj-ui` `^5.16.0` -> `^5.17.0`**, which is where both
    treedb views learned to be readable on a schema.

    `C_YUI_TREEDB_SCHEMA` (the `/schema` landing of a treedb) now draws what a
    schema `.c` literal draws in ASCII — one card per topic with its fields, one
    edge per hook leaving the row that declares it — instead of one labelled dot
    per topic. On `treedb_system_schema` that is the difference between three
    boxes and a fan of 163 numbered nodes.

    `C_G6_NODES_TREE` (the record graph) now labels a card by the topic's
    SECONDARY key when the primary one is a rowid or a uuid, keeping the pkey as
    the tooltip. That is what the Schemas workspace was showing as `181`, `225`,
    `193`: `treedb_system_schema` keys `topics` and `cols` by rowid and holds
    the name in `value`. It needs a node built from SDK > 7.13.0, whose
    `tranger2_topic_desc()` carries `pkey2s`; against an older node the label
    falls back to the id as before.

### gui_agent

- **feat(schemas): a `Differences` button says what the stored schema holds
    that the schema in C does not.** The workspace edits a schema that lives in
    `__system__` as data, the projector never deletes, and a re-projection
    publishes under a version of its own — so `schema_version` 24 over
    `c_schema_version` 23 is the shape of an operator edit AND the shape of a
    plain re-projection, and nothing here told them apart.

    The button asks each `C_TREEDB` service the yuno exposes (discovery already
    listed them; it kept only the `C_NODE` ones) for `diff-schema` (SDK >
    7.13.0), and reports one row per difference: `kind`, treedb, topic, column,
    attribute, stored value, value from C. A service that refuses or does not
    know the command says so in the same dialog, next to the ones that
    answered.

    Read-only, so it opens a report and confirms nothing. It is an FSM action
    (`EV_DIFF_SCHEMA` in `ST_READY`) whose answer arrives as
    `EV_MT_COMMAND_ANSWER` under its own `console_purpose`, like the discovery
    and the per-treedb `treedb-info` beside it. An `Apply` started while a
    comparison is in flight drops it: during the restart sequence every answer
    is routed to the apply steps.

- **feat: the node's own AGENT is offered in the Schemas picker.** It never
    appears in `list-yunos` — it is the daemon that answers that command, not
    one of the yunos it manages — and yet it runs the same kind of services,
    its treedbs included (`treedb_yuneta_agent`, `treedb_system_schema`,
    `treedb_authzs`), which were unreachable from this console.

    The picker prepends a row for it under the sentinel yuno id `__agent__`,
    and everything downstream is unchanged except ONE line: the inner command
    is the agent's own `command-agent service=<treedb>` instead of
    `command-yuno id=<yuno> service=<treedb>`. That line is
    `cmd2agent_service()` in `agent_helpers.js` (3 unit tests), used by the
    four places that address a service behind an agent — the picker's treedb
    and master probes, the tab's discovery, and the routing adapter.

    On the `.ovh` plane the same row reaches **`yuneta_agent22`**: `deploy.js`
    maps the serving host to its control center, so the two planes need no
    separate code.

    **Apply is disabled on that tab.** Applying is restarting the owning yuno
    and the agent is not one of them — `kill-yuno` does nothing to it, it is
    restarted on the node with `--stop` / `--start`. The button says so, and
    the event is refused as well: hiding a button is not refusing an action.

- **fix: a tab forgot where you were inside it.** Open a topic in a Schemas
    tab, look at another tab, come back — and you landed on the treedb cards
    with the topic gone. A tab's nav item carries a FIXED route (its base), so
    clicking it always navigated to the root and the position was thrown away.

    The route cannot simply be made deeper: `yui_shell_set_submenu()` registers
    `item.route` in the shell's item index, so it is where that tab's view is
    MOUNTED and what a deep link resolves to — moving it would move the mount
    and prune the base. `C_APP` remembers the last position of each tab
    instead, and replays it when the tab is entered again.

    "Entered again" is the whole subtlety: arriving at the root of the tab you
    were already in is the way OUT of a topic — the view's own *Topics* button
    — and replaying the position there would make that button do nothing. So
    the restore only fires when the previous route belonged to a DIFFERENT tab,
    and walking up inside a tab is itself recorded as the new position. The
    memory is dropped when a tab is closed.

- **feat: the record GRAPH is a position of the Schemas url.** Under a treedb
    the subpath is now `<topic>[/info]`, `schema` or **`graph[/<topic>]`**, and
    the third icon of every topic card goes to the last one:
    `C_AGENT_TREEDB_VIEW` hosts gobj-ui's `C_YUI_TREEDB_GRAPH` beside the topic
    editor, on the SAME routing adapter, and swaps the two bodies by url. The
    graph's *Topics* button comes back to the cards. Not a sibling tab as in
    `gui_treedb`: here a tab is a YUNO.

    It is mounted **lazily**, on the first navigation to `graph` — G6 is the
    heaviest thing this workspace can draw, most visits never ask for it, and it
    measures its canvas when first shown, so a graph created hidden would size
    itself to a zero rect. It opens with the **`dagre`** layout rather than the
    library's `manual`, which places nodes where the records say they are: a
    schema treedb carries no geometry, so it opened as one diagonal pile of 265
    `cols`. Only the first value — `layout` is `SDF_PERSIST` and loaded after
    the mount kw, so the operator's choice wins from the second visit on.

    A replica hands the graph the same `readonly` the editor gets, and it loses
    its `edition` mode. A write made in the graph marks *Apply* like one made in
    the table; a save of the graph LAYOUT does not, because it lands in the
    treedb's `__graphs__` topic and is the view's own bookkeeping.

- **fix: the adapter did not declare the treedb LINK events.** The graph
    subscribes to `EV_TREEDB_NODE_LINKED` / `EV_TREEDB_NODE_UNLINKED` on its
    transport the moment it loads a topic, and `gobj_subscribe_event` refuses an
    event that is not in the publisher's output list — so leaving them out of
    `C_AGENT_TREEDB_LINK` did not cost an edge that fails to redraw, it cost the
    SUBSCRIPTION, refused with an error before any write happened. They are
    declared and echoed now, rebuilt from the two refs of the REQUEST
    (`<topic>^<id>[^<hook>]`), which is the only place a link is described: the
    answer of `link-nodes` does not carry them.

- **fix: every Schemas tab was eating the other tabs' `treedb-info` answers.**
    Introduced by the read-only wiring the same day and caught in the browser
    console: *"C_AGENT_TREEDB^view_schemas_node: no route for this tab: no tree
    can be rooted"*, repeating once per answer.

    Two mistakes, and the second is why the first could not be caught by the
    existing guard: the new `treedb-info` branch went in **above** the filter
    that checks the answer belongs to THIS tab, and the probe never tagged
    `console_node` / `console_yuno`, so the filter had nothing to match on
    anyway. Every open tab — and the empty-state view of the workspace, which
    has no node and therefore no route — counted every other tab's answers as
    its own and went on to build a tree from them.

    The filter now runs FIRST and covers both purposes, the probe tags its node
    and yuno like the discovery request does, a probe without them refuses to
    ask instead of asking for `id=""`, and the accounting ignores an answer
    when nothing is owed, so a late or duplicated one cannot walk into a build.

- **A replica opens READ-ONLY in the editor.** Knowing a treedb cannot be
    written was half the job; the other half is not offering to write it. The
    Schemas tab asks each discovered treedb `treedb-info` before it builds its
    tree — the library reads `readonly` once, when it draws a topic's toolbar —
    and mounts the editor with gobj-ui `^5.15.0`'s new `readonly`: no edition
    mode, no *new* / *delete* / *paste*, no in-row edit icons, and the record
    form opens with its cells locked and only *copy* on the toolbar. The form
    still opens: reading a record is the point of a replica.

    Unknown mounts WRITABLE. A node older than the command answers "command not
    available", and locking its editor would take away an editing session that
    works today — its writes are the pre-7.13.0 behaviour, which is a reason to
    upgrade the node, not to guess in the browser.

    Verified on the deployed plane against one node holding both cases:
    a gate's replica of `treedb_authzs` mounted with **0** new / delete /
    edit buttons and **0** in-row trash icons, a database yuno's own
    `treedb_system_schema` with all of them, no console errors.

- **The Schemas picker says whether a yuno can be EDITED: master, read only or
    mixed.** Only the master of a treedb's tranger can write — the yuno refuses
    otherwise (SDK 7.13.0) — so a replica is a read-only visit, and that is the
    first thing an operator opening a schema editor needs to know.

    It cost a kernel command to get: `master` is an `SDF_RD` attr of the
    tranger, absent from `services`, from `treedbs` and from the stats, so the
    only place it surfaced was the whole `print-tranger` dump. `C_NODE`
    answers `treedb-info` now, and the picker asks it once per treedb right
    after the `services` probe that discovered them.

    The label is per YUNO but the flag is per TREEDB, and they can disagree: a
    yuno is routinely the master of its `treedb_system_schema` and a replica of
    a data treedb it shares with another yuno. So the row counts masters
    against the total — all of them *Master*, none *Read only*, some
    *Master (some)*.

    Two silences are deliberate. Nothing is shown until **every** treedb of the
    yuno has answered, and nothing at all when one of them **could not** answer
    — a node older than the command replies "command not available", and
    counting that as "not master" would label every pre-7.13.0 node read-only,
    which is a claim this app cannot make. Verified live against a node whose
    yunos were in all three states at once: a database yuno *Master*, a gate
    *Read only* (the database yuno holds the shared store), and the two
    yunos still on an older binary showing nothing.

- **The Schemas picker lists only yunos that HAVE a treedb.** They used to be
    listed with the checkbox off and *"this yuno exposes no treedb"* in the
    status column — a row whose only purpose was to be refused. In this
    workspace such a yuno leads nowhere, so it is not in the list.

    Two rules survive the change. A **known** "none" is what gets dropped: a
    probe in flight or one that failed (no permission, dropped link) keeps its
    row, because "could not ask" is not "has none". And a yuno that is already
    **selected** stays visible whatever the probe says — it has an open tab, and
    a tab whose row vanished from the picker could not be unchecked. The status
    text stays for that case. A node whose every yuno was filtered out shows one
    grey line, *"no yuno with a treedb"*, instead of an expander that opens into
    nothing.

    It took two bugs to actually work, both worth knowing:

    - `set_yuno_treedbs()` answered a probe with `refresh_active()`, which only
      re-runs the FORMATTERS of the rows already on screen. Dropping a row is a
      data change, so the row stayed, greyed, saying it had no treedb. It now
      rebuilds (the posted `EV_RENDER_TREE`, which collapses the flurry of
      per-yuno answers into one `setData`).
    - and that rebuild **closed the node the operator had open**: Tabulator's
      `setData` resets the tree and `dataTreeStartExpanded` is false. Since this
      workspace now rebuilds precisely while someone is looking at an expanded
      node, `ac_render_tree` remembers which nodes are open and re-expands them
      after the data lands.

### gui_treedb

- **Connections moved from the account menu to the rail.** The backends are
    where a session starts and both work entries depend on them, so they are
    the first rail item now — **Connections / Topics / Graphs** — instead of an
    entry under the toolbar avatar, which keeps `/preferences` and the
    developer / informative entries.

    The rail item declares a `route` and **no** `target`: `/connections` is
    already in `shell.routes`, and `build_item_index()` fills a menu entry that
    has a route but no target from there, so only one place says which gclass
    the backends page is. It has no submenu either, so the tab strip collapses
    while it is on stage.

    And the workspace picker — tab 0 of Topics/Graphs — is **Select**
    (`yi-square-check`) instead of *Connections*, **path included**:
    `/<ws>/connections` → **`/<ws>/select`**. Two different pages had carried
    that one name: the backends manager and the tab where you tick which
    treedbs of a backend to open. It went unnoticed while one of them hid under
    the avatar; with both on screen at once it had to give — and a name has to
    say what the thing is, in the URL as much as on the tab.

    Two consequences worth knowing. A bookmark of `/<ws>/connections` no longer
    resolves — this is a browser-local dev tool, so there is no redirect from
    the old path. And the persisted active-tab sentinel `"__connections__"`
    became `"__picker__"`; a value stored under the old name simply falls
    through to the first open treedb tab, once.

- **fix: `EV_RECORD_WRITTEN` was an FSM error on every write.** Both hosted
    views publish it to their parent (CHILD subscription model) and
    `C_TREEDB_VIEW` did not declare it, so each write logged *"Event NOT DEFINED
    in state"*. This app is a data browser and has nothing to finish after a
    write — the views redraw from the treedb's own `EV_TREEDB_NODE_*` — so the
    action is empty and says why.

## 0.7.0 — 2026-08-17

### gui_agent

- **The first unit tests of this SPA, and nine functions that were copied
    around.** `vitest` sat in devDependencies with no `test` script and no test
    file. What is testable without a yuno, a shell and a backend is the
    data-in/data-out half, so it now lives in `src/agent_helpers.js` with
    `src/agent_helpers.test.js` over it — the same split gui_treedb made with
    `tranger_helpers.js`. **43 tests**, `npm test`.

    The extraction paid for itself twice: **five** of those functions were
    duplicated verbatim between the two node pickers (`version_tuple` /
    `version_gte` / `version_cmp` / `node_id` / `parse_agent_line`), `esc` sat
    in three files and `clear_node` in four. Identical copies today, which is
    what a pair of files looks like right before one of them gets fixed alone.

    What the tests pin is the edge cases, because that is where these
    functions earn their keep — they exist to survive input the app does not
    control: `7.10.0 > 7.9.0` (the reason the version column is not a string
    sort, asserted next to what a string sort would have said), a
    `list-agents` line missing half its fields answering `""` and never
    `undefined` (which Tabulator renders as the word), `error ""` passing an
    empty argument through the quote-aware splitter, a legacy plain-string
    command history collapsing into `{cmd, count, last}` without losing its
    order, and `$1` not eating the `1` of `$10`.

    That last one is worth the paragraph: the suite passed on the first run,
    which is never a good sign, so I mutated the three functions the tests
    claim to protect. Two mutations were caught. The `$1`/`$10` one was NOT —
    the test used `a1…a11` as values, and replacing `$1` first turns `$10`
    into `a10`, which is accidentally the right answer. The test now uses
    values that do not look like their own index, and fails against the
    broken order.

    Deliberately NOT extracted: anything that reads a gobj attr or touches
    the DOM. `expand_shortkey` stays in the console because it reads the
    shortkey dict off the config service; what moved is its pure half,
    `apply_shortkey(shortkeys, cmd)`.

- **The login screen stops moving, and a dead view is gone.** `login.css` was
    the last place in the app with animation: two ambient orbs drifting on a 22 s
    loop, a conic-gradient spark rotating on a 24 s one, and the card fading up
    380 ms on every load — plus transitions on the quick buttons, the inputs, the
    password toggle and the CTA. All removed, including the CTA's 1px hover lift
    (a lift only makes sense animated; jumping it instantly is a glitch, not an
    affordance — the shadow change carries the hover). The
    `prefers-reduced-motion` block went with them: it had nothing left to reduce.
    The header now says the screen is static, so nobody re-adds it. Nothing in JS
    hooked any of it, and the card's fade used `both` fill rather than a separate
    `opacity: 0`, so removing the declaration leaves it fully visible.

- **`src/c_gui_agent_view.js` deleted** — 248 lines of "placeholder view" from
    the Phase-0 scaffold, still registered in `main.js` and referenced by no
    route and no other gclass since the four workspaces landed. It was the one
    file left with zero logical DOM names, and decorating code that never
    renders would only have hidden it.

- **The DOM says what it is: logical names on every block, and two views stop
    answering to the same prefix.** A bare `<pre class="is-size-7 mb-2">` is
    unidentifiable in the Inspector, which is why the convention exists — and
    most of this app was ignoring it: the Preferences page carried **2** logical
    names in 745 lines, the counter cards 2, the terminal 2, both node pickers 2
    each. They now carry 52, 20, 12, 14 and 17.

    The collision was the part that actually cost something. The nodes→yunos
    **picker** (`C_STATS_NODES`) wrote `STATS_TOOLBAR` / `STATS_REFRESH` /
    `STATS_COPY` while the **cards** view (`C_AGENT_STATS`) wrote `STATS_CARD` /
    `STATS_TABLE` / `STATS_RESET` — so `.STATS_REFRESH` matched a control in a
    view that does not own it, and since the picker stays mounted (hidden) next
    to the open tab, aiming at the Statistics Refresh hit the invisible one.
    That is exactly what a per-view prefix prevents: the picker is `STATNODES_*`
    now, and each view's prefix is listed in the README.

    Tabulator draws its cells from HTML strings, so the names had to go in the
    formatters too (`NODES_HOST`, `NODES_SEL`, `STATNODES_YUNO`, `STATS_VALUE`,
    …) — the only way to identify a cell in devtools.

- **`is-small` is gone from every button except the mobile key bar.** A small
    control is hard to hit and makes the action read as chrome; the user's rule
    is default size or bigger. Promoted: the Statistics *Refresh* and per-card
    *Reset*, the console's *Copy* and font steppers (whose comment claimed
    `is-small` was needed "to match the adjacent copy button" — it was matching
    itself), the three history-row buttons and the Recent/Frequent sort, the
    Terminal's *Reconnect* and font buttons, and the whole shortkeys manager
    (both inputs, *Add*, and the per-row delete). Each icon dropped its
    `icon is-small` in the same edit so the glyph keeps its proportion.

    `TTY_KEY` keeps it, with the reason written next to it: nine keys have to
    fit across a 360px phone, the dense-grid exception.

- **The FSM sweep reaches the rest of the app: every action crosses the
    automaton now.** An earlier pass did the node tables and parts of the
    console, and its changelog line claimed more than it delivered — the four
    places that were left are the ones an operator uses most:

    - **Executing a command** (Enter and the Execute button) went straight from
      the DOM handler to `send_command()`, so the central action of the
      Commands workspace appeared NOWHERE in the `machine` trace. It is
      `EV_EXEC_COMMAND` now, and so are Clear, Copy, the A− / A+ font nudge,
      the two popover triggers, the outside-click that closes them, Tab
      completion, Up/Down history recall, typing (`EV_INPUT_CHANGED`), the
      Recent/Frequent sort and the three per-row history buttons.
    - **The whole Preferences page** ran outside the FSM: an empty
      `event_types`, one `ST_IDLE` with no actions, and every control's work in
      a closure. Theme, language, navigation shape, answer display, Statistics
      layout and refresh, the two font-size defaults and the shortkeys manager
      are ten events with ten actions.
    - **The Terminal's key bar, Reconnect and font buttons** — `EV_KEY` carries
      the key's literal sequence, so the sticky-Ctrl / soft-keyboard / Paste
      pseudo-keys are decided in the action, not in a `pointerdown` closure.
    - **The Statistics Refresh and per-card Reset buttons**, plus the
      show/hide of the tab (`EV_VISIBILITY`), which used to arm and disarm the
      poll from inside a `MutationObserver` callback.

    Two rules held throughout: a `kw` is plain JSON — a card's Reset sends
    `{node, yuno_id}`, a bar key sends `{seq}`, a popover sends `{kind}`, never
    the element — and where the browser demands a synchronous answer (Tab, to
    decide `preventDefault`) the action reports back through `priv`, because a
    DOM event must never travel in a kw.

    One carve-out, deliberate and commented: xterm's `onData` stays a plain
    call. It is a BYTE STREAM, not an action — one event per character would
    bury the trace of the tab under the typing, the same reason Tabulator's
    `ajaxRequestFunc` is not an event either.

- **The Statistics auto-refresh is a `C_TIMER`, not a `setInterval`.** The
    polling is a sanctioned exception to the no-polling rule; the invisible
    tick was not. It is a PERIODIC timer now, so each tick arrives as
    `EV_TIMEOUT_PERIODIC` — and the framework silences exactly that event
    through its own `timer_periodic` trace level (already set in `main.js`), so
    the FSM gains the tick without the trace drowning in it.

- **Five `setTimeout(…, 0)` deferrals became posted events**
    (`gobj_post_event`, which is what a deferral IS): route normalization after
    an F5 or a Statistics layout change (`EV_NORMALIZE_ROUTE`, `c_app`), the
    one-`setData` debounce of the nodes→yunos tree (`EV_RENDER_TREE`), the
    Terminal's deferred xterm boot (`EV_TTY_BOOT`) and its self-close on
    `exit` (`EV_CLOSE_TAB`). The Paste key's ✗ flash now returns on
    `EV_TIMEOUT` from a `C_TIMER` like every other flash in the app. The only
    surviving `window.setTimeout` is the Schemas Apply watchdog — a real time,
    which is what a timer is for.

- **The Preferences page follows a language switch made from the toolbar.**
    Which option is ACTIVE in the theme and language segments is markup, not a
    translatable string, so `refresh_language()` could not move it: the page
    subscribes to the shell's `EV_LANGUAGE_CHANGED` and re-renders.

- **Documentation caught up with the app** (`README.md`, `main.js`,
    `scripts/qa.mjs`): the libraries come from the **npm registry**, not from
    `file:` deps on the `kernel/js/*` checkouts; the app is served at
    `artgins.yunetacontrol.com` / `.ovh` with its endpoints DERIVED from the
    hostname (`src/conf/deploy.js`), not typed by the user into a form and not
    at an `agents.yunetacontrol.com` that was never deployed — so the "config
    lives in the browser" section now says what actually lives there (the
    operator's own preferences) and points at Diagnostics for the read-only
    endpoint pair; `src/conf/defaults.js` was cited and does not exist; the
    delivered phase table became a table of what is still OPEN, led by
    operating yunos from the GUI (`kill-yuno` / `run-yuno` / binaries / configs
    / snaps are reachable only by typing them into Commands today); and the QA
    driver's usage examples name routes that exist (`/commands/nodes`, not
    `/nodes`).

- **Preferences left the primary rail for the account menu.** The rail is the
    WORK of the console and every option on it now opens a workspace: Commands,
    Statistics, Terminal, Schemas. The settings page moved to `/preferences`,
    reached from the toolbar avatar — where a user looks for their own
    settings, and where the app B SPAs already put it. It stays a ROUTE
    and not a dialog, so it is linkable, survives an F5 and appears in the site
    map. `/settings` is gone: the page is the same one, at the new address.

- **The treedbs of a Schemas tab are a tree of nodes, and the operator chooses
    how depth is drawn.** What discovery answers is a level of navigation —
    yuno → treedb → topic — so it is declared as one: the tab roots a
    `C_YUI_NODE` at its own route with one child per discovered treedb, each a
    `link` node whose viewer (the new `C_AGENT_TREEDB_VIEW`) owns everything
    below it in the url. The `<select>` that used to switch treedb is gone; the
    tree draws the way in, the shape of the workspace reaches the site map by
    itself, and the url is unchanged (`<treedb>[/<topic>[/info]]`).

    On top of it, **Preferences → Navigation**: *stacked strips* (the default,
    a strip of treedbs above the open one), *back to parent* (a single
    `← treedbs`) or *breadcrumb* (the trail as one line). It is one choice for
    the app, persisted in the browser, and it applies to the OPEN tabs on the
    spot — a mode filters what each node draws, so nothing is re-mounted and
    the open treedb stays open.

    Two consequences worth knowing: landing on a tab with no treedb in the url
    now shows the treedbs as CARDS (the tree's index) instead of jumping into
    the last one — which is what makes "back to parent" and the breadcrumb able
    to reach that level at all; and a fresh tab still opens
    `treedb_system_schema` directly, because that is what the workspace is for.

- **Applying a schema, from the tab that edited it.** An edited schema reaches
    its yuno when the yuno re-reads it, which means a restart — so the Schemas
    tab now does it: `kill-yuno` → `run-yuno play=0` → `play-yuno`, behind a
    confirmation that names the yuno and says every client of it is
    disconnected. A write marks the button until the next apply.

    The sequence is chained on the ANSWERS, with no timer and no polling: each
    of those commands answers only when it is done (the agent waits for the
    killed yuno's channel to close, and for the launched one to connect back).
    `play=0` is deliberate — with the implicit play, `run-yuno` answers twice,
    and a step that answers twice advances the sequence twice. It ends by
    re-discovering, which re-mounts the view against the schema the yuno has
    just read. One state per step (`ST_KILLING`, `ST_STARTING`, `ST_PLAYING`)
    so the trace says which answer is being waited for.

    Two things came out of building it, and both were silent:

    - **The agent dropped those answers for any client behind a
      controlcenter** — the yuno was killed and nothing came back. Fixed in the
      SDK (`ac_final_count`, see its CHANGELOG); the tab additionally gives up
      after 30 s and says so, because after a `kill` a silent wait means a
      yuno that is DOWN and nobody told.
    - **`set_timeout` imported from gobj-js is not the browser's.** It drives a
      C_TIMER gobj; called browser-style it logs *"not GObj TYPE"* and arms
      nothing — and importing it SHADOWS the global, so the deferred mount of
      the previous change had never actually deferred either. The deferral is
      now a posted event (`gobj_post_event`, which is what a deferral is), and
      the deadline — a real time — a plain `setTimeout`.

- **The URL of a Schemas tab carries the position.** Under the tab's route the
    subpath is now `<treedb>[/<topic>[/info]]` (or `<treedb>/schema`), so a
    reload, a browser Back or a link sent to a colleague lands on the same
    treedb and the same topic instead of on the default grid.

    The first segment is the tab's — changing it is a remount, and it goes
    through the same event the selector sends — and the rest is the hosted
    view's: it is mounted with `base_route` = `<tab route>/<treedb>`, so the
    card icons and the landing toggle are hash anchors the LIBRARY builds and
    navigates, with no bridging code here. The tab only mirrors the topic
    selection it receives (`EV_TOPIC_SELECTED`) and applies what arrives in
    `EV_ROUTE_CHANGED`, with the usual `seg` dedup breaking the
    child → navigate → route_changed → child loop.

    Two conventions, learned the hard way in the same hour: `base_route` is a
    ROUTE (what the shell matches, what the site map lists) while the
    card/landing templates are HREFS and must carry the `#` — without it the
    anchor is a path, and clicking it LEAVES the SPA. And the mount stamps its
    treedb with `push: false`: nobody navigated there, so it must not become a
    Back entry.

- **The Schemas picker marks the yunos with no treedb.** Expanding a node in
    the tree probes each of its yunos with the same `services` call the tab
    makes, and a yuno whose answer carries no `C_NODE` service is shown as such
    — status column and checkbox off — so a dead end is visible BEFORE a tab is
    opened for it. On this node that is 6 of the 11 running yunos.

    On EXPAND and only in this workspace, because it is one round trip per
    yuno and a node holds a dozen: the tree the operator does not open costs
    nothing. A probe that failed or has not answered leaves the row alone —
    "could not ask" is not "has none", and marking on a permission error would
    send the operator looking for a treedb that is there.

    The flag reaches the picker as a kw key, and only when true: an attr the
    gclass does not declare fails the WHOLE load ("GClass Attribute NOT FOUND"
    + "json2data() FAILED"), so the flat C_NODES picker of Commands/Terminal
    must not be handed it, not even as `false`.

- **Schemas discovers the yuno's treedbs instead of assuming one.** A yuno
    exposes its treedbs as services, so one round trip answers which ones there
    are — `command-yuno id=<yuno> service=__yuno__ command=services`, whose
    `C_NODE` rows are the treedbs this console can talk to. They fill a selector
    in the tab toolbar with `treedb_system_schema` first and selected: it is
    what the workspace is for. Picking another tears the mount down — view AND
    adapter, because the adapter holds the requests in flight for THAT view and
    an answer of the old one landing in the new table is the bug this avoids —
    and builds a fresh pair.

    The other treedbs are offered, not hidden: an operator already on the node
    should not need a second SPA and a second session to look at the data.
    `gui_treedb` stays the browser for someone whose job IS the data.

    Discovery also answers the question the tab could not ask: a yuno with NO
    treedb — a gate, a yuno carrying only a timeranger — now says so, instead of
    mounting a view that answers with an error toast per topic. The tab models
    it as states rather than flags: `ST_IDLE` (no yuno, or no session),
    `ST_DISCOVERING`, `ST_EMPTY`, `ST_READY`.

    One CSS scar on the way: the toolbar carried Bulma's `is-flex`, which is
    `!important` and beat the `is-hidden` toggling it — an empty selector stayed
    on screen for a yuno with no treedb. Inline `display:flex` + `is-hidden`
    behaves, because an `!important` rule does beat a non-important inline
    style.

- **A fifth workspace: Schemas — the treedb editor over the agent's control
    plane.** gobj-ui's `C_YUI_TREEDB_TOPICS` is mounted **unchanged** against
    one yuno's `treedb_system_schema` (the treedb that holds that yuno's schemas
    as data: `treedbs` → `topics` → `cols`), so a schema can be edited from the
    browser instead of from the C literal. It lands here and not in `gui_treedb`
    for a structural reason: applying a schema change means restarting the
    owning yuno, and the lifecycle commands are the agent's.

    The piece that made it possible without touching the library is
    `C_AGENT_TREEDB_LINK`, a **routing adapter**. The views issue
    `gobj_command(remote, …)` and expect `EV_MT_COMMAND_ANSWER` — one hop with a
    direct `C_IEVENT_CLI`, but two from this console. `gobj_command()` dispatches
    to `gclass.gmt.mt_command_parser` before anything else, so the adapter takes
    the command verbatim, re-wraps it as `command-agent` +
    `cmd2agent="command-yuno id=… service=… command=…"`, and hands the answer
    back in the shape the view already reads — its own command back on top of the
    `command_stack`, which is what the view keys everything on. Handed to
    `yui_mount_service_view()` as the `transport`, the library works as if it
    were talking to a treedb directly, through ONE session and ONE login.

    Three traps it is born knowing, each of them a way this silently does not
    work: `command-yuno` uses its **whole kw as the yuno filter** (so a
    top-level `id` names the yuno — refused loudly here — while `treedb_name` /
    `topic_name` / `record` / `options` travel safely, being no columns of the
    agent's `yunos` topic); the controlcenter's `command-agent` **deletes**
    id/command/service from the kw, so they travel inline in the `cmd2agent`
    line; and routing **loses the live subscriptions**, so the adapter echoes
    the `EV_TREEDB_NODE_*` of its own writes locally — otherwise a saved record
    leaves a stale table, which reads as a failed write.

    The adapter is a real transport façade, states included: `ST_DISCONNECTED` /
    `ST_SESSION` driven by the link, because the library asks its transport for
    `gobj_current_state() === "ST_SESSION"` to decide whether its remote-only
    actions are usable. And it subscribes by the **SERVICE** model, not the
    CHILD one: a transport's audience is whoever asks for it — the hosted view —
    and with the CHILD model the parent tab received the echoed
    `EV_TREEDB_NODE_*` it has no reason to declare, answering *"Event NOT DEFINED
    in state"* on every save.

    Permissions stay the yuno's: the commands run there with the logged-in
    identity, so a user without the `read` authz of that `C_NODE` gets `-403`
    and empty tables, as it should.

- **`topics` is no longer translated in Spanish.** It is a Yuneta term AND the
    name of a real topic of `treedb_system_schema`, whose card is rendered
    through `t()` — so the editor showed a topic called "Temas". (`gui_treedb`
    still carries the old translation and has the same effect on any treedb with
    a `topics` topic.)

- **A QA driver of its own (`scripts/qa.mjs`, `npm run qa`).** A `curl` of the
    deployed files answers "the bytes are served". It cannot answer the question
    that matters — does this build boot, sign in, and mount its shell against a
    live control center. Now one command does, and writes a full-page
    screenshot, every console message and every failed request to
    `/tmp/agent-qa-out/<host>-<stamp>/`.

    It is not app A's driver moved over: that one drives app A's own login
    and BFF. This one speaks the Agent Console's login form (`src/login.js`) and
    waits on `.C_YUI_SHELL`, so a change to either breaks the driver LOUDLY —
    which is the point, because a silent pass against a screen that no longer
    exists is worse than a failure.

    Credentials never touch the repo: the user comes from `~/.yuneta/.qa-creds`
    or the environment, the password from the OS keyring (or an environment
    variable, for CI). Playwright is borrowed from app A's `node_modules` rather than added
    as a dependency, so the SPA ships nothing extra. It defaults to **firefox**,
    the engine this machine has downloaded — and firefox reports
    `navigator.language` as the literal string `"undefined"` under Playwright,
    which every `Intl` call has to be guarded against.

    The first run proved what a `curl` had left open: both planes serve the same
    bundle, and each derives its own control center from its hostname.
    `artgins.yunetacontrol.com` reports `artgins · agents`;
    `artgins.yunetacontrol.ovh` reports `artgins · agent22` and opens
    `wss://…:1997`. Five steps green on each, zero console errors.

- **A structured answer is a tree, not a wall of text.** Object and array
    payloads in the console now render in the lazy JSON viewer (`C_YUI_JSON`,
    already in gobj-ui and already used by gui_treedb) instead of a `<pre>` of
    `JSON.stringify`. That brings the search box, per-node collapse/expand and
    the viewer's own copy to every answer that is not a table — which is what
    made reading a `view-config` or a `stats` answer a matter of exporting the
    text to an external JSON editor to be able to search it.

    Table answers are untouched: an array with a schema still goes to
    Tabulator.

    The display mode gained a third value instead of losing one, because there
    has to be a way to see the original:

    | mode | shows |
    |---|---|
    | `table` (default) | a table when the answer carries a schema, the JSON tree otherwise |
    | `form` | always the JSON tree, schema or not |
    | `raw` | the answer exactly as it arrived |

    So `form` — which used to mean the literal text — is the tree now, and
    `raw` is what `form` used to be. Reading JSON is the common case and
    reading the bytes is the exception, so they swapped places. A leading `*`
    still forces `form` for a single command, which is how you look at a table
    answer as the JSON it really is; strings and comment-only answers (`help`)
    are text in every mode.

    The console's A− / A+ and its copy button follow the viewer: the font size
    is set on the viewer root and cascades, and copy hands over the WHOLE
    answer, not just the part left expanded (the viewer's own copy button does
    the expanded part). Mounting the viewer also made its two i18n keys
    required in this app — `validate-locales` caught them missing, which is the
    check working exactly as intended.

### Both yunos

- **Nobody starts or stops a `C_TIMER` any more.** `@yuneta/gobj-js` 7.9.10/7.9.11
  makes `set_timeout()`/`clear_timeout()` the whole contract, as it always was
  in C: the helper arms and starts, the clear disarms and stops, and a spent
  one-shot stops itself. The `gobj_start()` in `mt_start` and the `gobj_stop()`
  in `mt_stop` that every timer-holding view carried are gone — the second one
  would now log *"GObj NOT RUNNING"*, because `clear_timeout()` got there
  first. Touched `c_agent_login`, `c_agent_console`, `c_nodes`,
  `c_stats_nodes` (gui_agent) and `c_login` (gui_treedb). Range at `^7.9.11`,
  which is where the runtime stopped doing it to its own two timers.

- **The timers stay out of a `machine` trace.** Both `main.js` now carry the
  block every C `main()` has, which the JS side had never had:

  ```js
  gobj_set_gclass_no_trace("C_TIMER", "machine", true);
  gobj_set_global_no_trace("timer_periodic", true);
  ```

  `machine` traces every event by design — timers included, exactly as
  `gobj.c` does it — so turning it on to follow a click drowned in the yuno's
  one-second periodic tick. Needs `@yuneta/gobj-js ^7.9.9`, which adds the
  missing `gobj_set_gclass_no_trace()`.

### gui_agent

- **Every action in the node tables and the console crosses the FSM.** The
  *Refresh* buttons called `request_agents()` straight from their `onclick`,
  and the console's copy flash ran on a bare `setTimeout`. Both are now
  `EV_REFRESH` and `EV_TIMEOUT` with actions, so a click and its consequences
  show up in the `machine` trace — which is the whole reason the trace exists.
  The console gained the `C_TIMER` child it needed for that; the flash keeps
  its own look (green + `yi-square-check`), only the timing moved.


- **The console's copy button works for TABLE answers.** It was created
  disabled and only re-enabled by the branch that renders a `<pre>`, so every
  command that answers with a table — `top`, `list-yunos`, most of them — left
  the button dead. Table answers now copy their rows as JSON, and the whole
  view drops its private clipboard code (a fifth copy of it) for the shared
  helpers.

- **Each history row runs its command in one gesture.** Picking a line from
  Recent/Frequent only dropped it in the input; running it meant aiming at
  Execute afterwards. A ▶ button on the row does both, as `EV_RUN_HISTORY`
  through the FSM. The rows also carry logical class names now
  (`HISTORY_RUN` / `HISTORY_ADD` / `HISTORY_DEL`).

- **Nodes and Statistics say "Copied"** for a moment after copying — a check
  glyph and the word, restored by `EV_TIMEOUT` from each view's own `C_TIMER`,
  not a loose `setTimeout`. A clipboard that works silently reads exactly like
  one that failed.

- **Nodes and Statistics hand their table over as JSON** (`@yuneta/gobj-ui`
  `^5.9.0`). A *Copy JSON* button in each toolbar puts on the clipboard what
  the user is looking at: the checked rows if any are checked, otherwise every
  row the current search leaves on screen. Until now the only way to pass that
  list to anyone was a screenshot, which is how this came up.

  The work is `yui_copy_table_json()` from the library, so the next table gets
  it in three lines. The click is an event (`EV_COPY_JSON`) handled in the FSM,
  not a function call from the DOM handler.

  The label hides on a phone (`is-hidden-mobile`), decided against Spanish —
  the longest locale — because "Copiar JSON" and "Recargar" do not both fit
  beside the search box at 360px. `title` and `aria-label` carry the meaning in
  the icon-only case.

### Both yunos

- **`@yuneta/gobj-js` and `@yuneta/gobj-ui` come from the npm registry.** They
  were `file:` dependencies on the `kernel/js/*` submodule checkouts, which
  tied a build of these SPAs to the yunetas superproject and to whatever was
  in those working trees. They are now ranges (`^7.9.6` / `^5.8.2`) resolved
  from the registry, so a build is reproducible from this repo alone and both
  yunos consume exactly what app A consumes.

  The `file:` deps were symlinks, which forced `resolve.preserveSymlinks` in
  `vite.config.js` — and that made Vite load duplicate module instances, which
  is why the config carried the `dedupe` list and the `src/` aliases. Both the
  flag and the aliases are gone; `dedupe` stays and now also lists
  `@yuneta/gobj-js`, because the app and gobj-ui both pull it and a split
  instance means two `__yuno__` trees.

  **Consequence:** a local edit under `yunetas/kernel/js/**` no longer reaches
  these SPAs. To pick up library work: commit + bump + `npm publish` in the
  library repo, bump the submodule pointer in yunetas, then raise the range in
  `package.json` here.

- **Installable as a WebAPK.** Both yunos now ship a complete web app manifest
  (`display: standalone`, `start_url`, `scope`, 192/512 PNG icons and a
  **maskable** 512 variant) plus a raster `apple-touch-icon`, so Android
  offers to install them and the launcher does not letterbox the icon inside a
  white circle. Icons are rendered from each yuno's existing SVG mark. No
  service worker is involved: Chrome no longer requires one to consider a page
  installable, and these consoles are useless offline anyway.

  `gui_treedb` already had a `site.webmanifest`, but it was never installable:
  it declared no `display` (so it defaulted to `browser`) and its only icon was
  an SVG, which Chrome does not accept for the install icon. That file is now
  named `manifest.webmanifest`, the name every SPA in the family uses, so the
  nginx `location` that declares its MIME type is identical everywhere.

  The manifests carry **no `orientation`**. Declaring `orientation: "any"`
  tells the system the app accepts any orientation, which overrides the
  device's own rotation lock — the app rotates even when the user has locked
  it. Leaving the member out lets the platform decide, which is what a console
  wants.

### gui_treedb

- **The rail is Topics and Graphs, and the settings page became two.** What
    `/settings` held was two different things under one name: the BACKENDS —
    the editable table of connections, their discovered services and the
    connect/disconnect intent, which is what the whole app browses and what
    each workspace picker sends you to — and one operator choice, the live
    buffer. They are now two pages, each with its own name, and neither takes
    a rail slot: **`/connections`** (`C_TREEDB_CONNECTIONS`, the old page
    renamed for what it is) and **`/preferences`**
    (`C_TREEDB_PREFERENCES`, new). Both hang off the toolbar avatar menu, both
    stay ROUTES — linkable, F5-proof, in the site map — and the picker's
    "manage connections" button now lands on `/connections`.

- **The schema of a topic is one click away** (gobj-ui `^5.12.0`). The topic
  table's toolbar gets a *Schema* button: it opens that topic's `desc` — pkey,
  cols, types, flags, fkey targets — in the adaptive dialog, on the lazy JSON
  viewer. The table shows the data; this shows the contract the data answers
  to, which is what you want in front of you when a value is refused or a link
  does not appear. It arrives from the library, so the only change here is the
  dependency floor.

- **Talk to the shell through `yui_shell_of()`, never through
  `gobj_parent()`.** `ac_child_selected` (mirror the selected topic into the
  URL) and `ac_remove_conn` (the confirm dialog) took the parent to be the
  shell. That holds only while a view hangs off a route the shell itself
  declares: under a `C_YUI_NODE` tree the parent is the NODE, which has no
  `use_hash` and no `item_index` and does not declare `EV_ROUTE_REQUESTED`, so
  the first topic-tab click logs three errors and dies in `navigate_to()` with
  `item_index is undefined`. gui_treedb mounts on declared routes today, so
  this was latent here — it is what actually broke app B, whose treedb
  views did move under a node tree. `yui_shell_of()` walks up to the
  `C_YUI_SHELL` and holds for both hosts. The EV_ROUTE_CHANGED subscription in
  `mt_start`/`mt_stop` keeps using the parent on purpose (a subscription goes
  to whoever PUBLISHES) and its variable is now named `host` to keep the two
  apart.
- **The services sub-table of a connection folds and unfolds** (Settings). A
  chevron on the left of each connection row opens or closes its nested
  services table; rows with nothing discovered yet show no chevron, since
  there is no sub-table to fold. The click is an event
  (`EV_TOGGLE_CONN_EXPANDED`) like every other action of that table, and the
  action repaints ONLY the toggled row (`row.reformat()`), never a
  `redraw()` — a redraw detaches every row element and takes the live
  sub-Tabulators with it. Folding also calls `normalizeHeight()`: the row is
  still pinned to the inline height it got while the sub-table hung under
  its cells, so without it the row keeps a hole.
- **The Settings header is a flex row again on mobile, and the help text
  folds behind an (i).** The header used Bulma's `.level`, which below 769px
  turns itself AND both halves into `flex-direction: column`: the three
  action buttons stacked one per line and ate the vertical space the table
  needed (`.level.is-mobile` does not fix it — it restores `display: flex`
  and leaves the halves in column). It is a plain flex row now, wrapping
  only if it must. The how-to-use paragraph, five lines tall on a phone,
  starts folded behind an (i) beside the title (`EV_TOGGLE_HELP`, transient:
  this view is `lazy_destroy`, so every visit opens on the table).
- **"Import" no longer wears the same icon as "Add connection".** Both were
  `yi-plus`, which on mobile — where the labels drop — made them the same
  picture. Import takes gobj-ui's new `yi-upload`, the pair of Export's
  `yi-download`.
- **A fresh connection starts folded, and the fold state is persisted** in
  its own `expanded_conns` attr of `C_TREEDB_CONFIG` (`{conn_id: true}`,
  absent = folded), pruned with the connection like its Tranger views. It is
  deliberately NOT a field of `connections`: every change of that list makes
  the app root reconcile transports and the pickers refresh, and a fold is
  view state that must wake none of it — so this attr publishes nothing.
  Collapsed by default is also the cheaper start: each sub-table is a
  Tabulator with its own ResizeObserver and an async re-measure of the
  parent.

## 0.6.0 — 2026-07-25

- **feat(gui_agent): the console response font size is configurable**, mirroring
  the Terminal's TTY_HOST control. The `CONSOLE_STATUS_ROW` gains A− / [N px] /
  A+ buttons that nudge THIS console's live `CONSOLE_RESPONSE_TEXT` size — a
  TEMPORARY, per-console change, never persisted, so reopening returns to the
  default. The shared DEFAULT is set in Settings → a new "Console font size"
  stepper (persisted in `localStorage["console_font_size"]`, clamped to [8, 28],
  default 12); each console seeds its live size from that default on (re)open.

- **fix(gui_agent): the console command history is a SINGLE shared list across
  all nodes.** The store was already global (`agent_config.cmd_history`), but
  each per-node console kept a snapshot taken at open and `add_history` persisted
  that snapshot — so a command run in one node clobbered history added from
  another (last-writer-wins), and already-open consoles never saw each other's
  commands. History is now re-synced from the shared store at every point of use
  (add, remove, recall start, history-popover open): adds merge onto the latest
  global list instead of overwriting it, and Up/Down + the popover in any node
  reflect commands run in every other node.

- **chore(gui_treedb): bump `maplibre-gl` dev range to `^6.0.0`** to match
  gobj-ui's peerDependency (v6, ESM-only). gui_treedb does not instantiate a map
  (`C_YUI_MAP` is unused here — it only imports the map CSS and dedupes the lib),
  so this is dedupe hygiene against a second maplibre copy, with no runtime
  change.

- **fix(gui_agent): a transient BFF outage during token refresh no longer logs
  the user out.** `C_AGENT_LOGIN.do_bff_refresh` treated ANY refresh failure —
  including the BFF being briefly unreachable (fetch rejected / HTTP ≥500, e.g.
  while the node reboots) — as `EV_LOGIN_DENIED`, which tore the shell down to
  the login form (the "login flashes then vanishes" seen during a node bounce).
  It now classifies transient failures and emits `EV_REFRESH_FAILED` instead:
  the session, the shell, the control-center link and the open views are kept,
  and the refresh retries with exponential backoff (5s→60s). Only a real denial
  (4xx / `success:false`) still logs out. This ports the design `gui_treedb`
  already had (`c_login.js`: `EV_REFRESH_FAILED` + `retry_ms` backoff, plus the
  stale-drop of an in-flight refresh that resolves after logout). `C_APP` grows
  a matching `ac_refresh_failed` (keep everything, log a warning) so the
  now-published `EV_REFRESH_FAILED` is handled in `ST_IDLE`.

## 0.5.0 — 2026-07-17 — shipped with SDK 7.8.0

Rides gobj-ui **4.0.0** and gobj-js **7.8.0**. Both SPAs are migrated to the
five gobj-ui BREAKINGs (navigate pushes by default, `__yui_main__` theme
retirement, window/modal `title` as an i18n key + `title_prefix`, the legacy
`EV_RESIZE` path, minimize needing a window manager) — the routing/site-map,
window-title and theme work in this section IS that migration. Verified green:
vitest + both builds + the Playwright QA drivers.

- **fix(gui_treedb): the Keys picker and Raw JSON windows are STOPPED before
  destroy in the programmatic close paths** (`close_picker` /
  `close_json_viewer`: topic switch, view teardown) — destroying a running
  gobj logs two errors ("Destroying a RUNNING gobj" + "gobj NULL or
  DESTROYED") and skips `mt_stop`; the ✕ path already stopped it, so the stop
  is guarded with `gobj_is_running`.
- **fix(gui_agent): the site map's `toolbar` group label was missing from
  both locales** (gui_treedb had it) — it rendered as the raw lowercase key
  and never changed language.
- **chore(validate-locales): both apps' validators also scan
  `data-i18n-placeholder`** (new gobj-js refresh_language support), so keys
  used only in a placeholder are no longer invisible to the check.
- **docs(changelog): backfill** — gui_treedb's site-map `matches` counter key
  (both locales), `C_TREEDB_APP` declaring its action-event handlers for the
  site map (the gui_agent half was listed, the gui_treedb half was not), and
  the site-map account-menu icon switch to `yi-bars` + the `toolbar` locale
  key that rode it.
- **fix(gui_treedb): the Keys and Raw JSON windows were untitled, and their
  titles could not change language.** Both passed a `title` to `C_YUI_WINDOW`,
  but `title` only ever reached the dock chip, so the title bar painted
  nothing: the Keys picker was anonymous and Raw JSON looked titled only
  because `C_YUI_JSON` re-titled itself INSIDE the window body — which on
  mobile, where the host dialog draws its own header, showed the title twice.
  The viewers no longer pass `title` (the host titles them), and the composed
  titles (`` `${topic} · ${t("keys")}` ``) are split into gobj-ui's new
  `title_prefix` (the data half) + `title` (the key), so a language switch
  re-translates the kind while the window is open. Needs gobj-ui with
  `title_prefix`.
- **refactor(gui_treedb): `title_fn`/`retitle_modal` retired.** The transient
  dialogs (Rows options, Record, Columns) composed their titles and worked
  around the consequence — `title_fn` re-composed on `EV_LANGUAGE_CHANGED`,
  `retitle_modal` brute-forced it back with `$title.textContent`. That wiped
  the prefix/kind spans the modal now builds, i.e. it fought the new mechanism.
  All three use `title_prefix` + a key now (Columns never even composed: it was
  `() => t("columns")`, a pure key). Gone with it: `priv.picker_box` and
  `entry.$content`, write-only once nothing re-titled. `show_view_modal` stays
  for its other job — sweeping open dialogs when the session dies.
- **fix(gui_treedb): the Keys and Raw JSON windows are STARTED.** Created with
  `gobj_create_service` and never started, they showed in every trace line as
  `!!C_YUI_WINDOW^<name>` — the framework saying the gobj is not running.
  Follows gobj-ui retiring the legacy `__yui_main__`/`EV_RESIZE` path, which
  was the reason windows were left unstarted.
- **feat(gui_agent, gui_treedb): "Frontend view" in the account menu.** Both
  consoles gained an entry below "developer" that toggles the live gobj tree of
  the SPA itself (`C_YUI_GOBJ_TREE_JS`) in a floating window, peer of the
  developer window — gobj-ui's new `setup_frontend_view()`, same toggle shape as
  `setup_dev()` (`EV_OPEN_FRONTEND_VIEW` → `ac_open_frontend_view`, keeping the
  account menu's `type:"event"` idiom). Neither app registered the tree gclass
  before, so `main.js` now calls `register_c_yui_gobj_tree_js()`. Both locales
  define `frontend view` plus the tree's own keys (`layout`, `gclass`,
  `full name`, `name`, `status`, `state`, `parent`, `children`, `(collapsed)`) —
  the library translates through the app's i18next, so mounting a gobj-ui
  component makes its keys part of the app's locale contract.

- **i18n(gui_treedb, gui_agent): site-map keys.** gobj-ui's site map gained
  the "you are here" current-route marker and the "other routes" group; both
  locales define the new keys (`you are here`, `other routes`) so they render
  translated instead of falling back to the raw English key.

- **feat(gui_agent): Site map in the account menu, before About.** Same entry
  gui_treedb already had (`EV_OPEN_SITEMAP` → `yui_shell_show_route_map`), so
  every v2 app documents its own navigation surface. gui_agent now also
  declares its toolbar/account action handlers, so the map stamps `C_APP` on
  them instead of leaving the handler column blank.

- **fix(gui_treedb): the connections picker tags every service's gclass.** It
  only tagged `C_TRANGER`, leaving `C_NODE` rows bare — an untagged row read as
  "no class" rather than "a treedb". Every row now carries its gclass tag in the
  same colours as the Settings table (`C_TRANGER` warning, the rest info).

- **chore(gui_treedb, gui_agent): adopt gobj-ui's push-by-default navigation.**
  gobj-ui flipped `yui_shell_navigate()` to push by default, so every
  code-decided navigation here is now explicit: gui_treedb's four `c_app.js`
  fix-ups (deselected tab, F5 re-land, deep-link auto-open, workspace → first
  tab) and gui_agent's three redirects (deselected node, Statistics layout
  change, deep-link normalization) pass `{replace:true}`. No user-visible change
  in either SPA — without it each of those would have left a spurious Back entry.

- **feat(gui_treedb): the site map shows each treedb's topics/info/schema.** The
  treedb views now declare their view-owned sub-routes (per-topic table + info,
  the schema landing; per-topic graph focus) to gobj-ui's sub-route registry, so
  the Account → Site map tree is complete down to the leaves.

- **feat(gui_treedb): routing fixes + a site-map viewer (ROUTING.md).** Browser
  Back now traverses topic/mode selections and "← topics" (user-move navigations
  push a history entry via `yui_shell_navigate(…, {push:true})`). The
  **Connections** tab is remembered as a resting position, so switching
  workspaces and back returns to it instead of a treedb tab. The Topics **Schema**
  landing is now a real route (`/topics/db/<sel>/schema`) — deep-linkable,
  F5-safe, Back-friendly. New **Account → Site map** entry opens a printable,
  clickable tree of the app's route map.

- **feat(gui_treedb): schema-graph landing (prototype).** The Topics workspace's
  landing gains a toolbar toggle between the topic **cards** and a **schema
  graph** — the treedb drawn as topics (nodes) + `hook`/`fkey` relationships
  (edges), from the schema alone. Clicking a node opens that topic's table
  (same hash route as the card). Registers gobj-ui's new `C_YUI_TREEDB_SCHEMA`.

- **fix(gui_treedb): browser Back from a topic table / info panel returns to
  the cards grid.** `C_TREEDB_VIEW.ac_route_changed` ignored an empty subpath,
  so Back to the bare `/topics/db/<sel>` left the view on the previous topic
  (the "← Topics" button worked because it drives the view directly). It now
  resets the view to its home — the topics grid, or a cleared graph focus.
  Also adds a **"← topics" button to the graph view** (via the graph's new
  `back_route`), so a graph reached from a topic card's graph icon has an
  in-UI way back to the grid.

- **feat(gui_treedb): the graph icon focuses the topic; info panel shows
  metadata.** A topic card's graph icon now deep-links to
  `#/graphs/db/<sel>/<topic>`; `C_TREEDB_VIEW` routes that segment to the graph
  as a focus topic (`EV_SET_FOCUS_TOPIC`) — the graph centres on and highlights
  that topic's nodes. The graph's operation mode is no longer in the URL (it
  persists via its own attr). The routed info panel now leads with topic
  metadata (version, system, pkey, tkey). If the treedb isn't open in the
  Graphs workspace yet, the graph icon **auto-opens** it there (reconstructing
  its selection from the workspace it's already open in) and then lands on the
  focused graph — no manual pick needed. (Generic: any deep link to a treedb
  not open in its workspace now auto-opens it.)

- **feat(gui_treedb): topic cards get info / table / graph hash actions.** Each
  topic card now carries three real hash links: **table** (`…/<topic>`), **info**
  (`…/<topic>/info` — a routed, deep-linkable schema panel: pkey + columns with
  type and key relationship) and **graph** (`#/graphs/db/<sel>` — the treedb's
  graph workspace). `C_TREEDB_VIEW` builds the route templates and parses the
  `/info` sub-segment. (Per-topic graph *focus* — `#/graphs/db/<sel>/<topic>` —
  is the next step.)

- **feat(gui_treedb): topics open as a cards landing (list → detail).** The
  Topics workspace now opens on a grid of topic cards; clicking a card opens
  that topic's table (with the tabs bar for quick switching and a back-to-grid
  button). Enabled by passing gobj-ui's new `C_YUI_TREEDB_TOPICS`
  `with_cards_landing` when the hosted view is the topics view; the host
  (`C_TREEDB_VIEW`) drops the `<topic>` URL segment on back so a reload
  re-lands on the grid, while a deep-linked topic URL still opens straight into
  its table.

- **feat(gui_agent): clear (✕) on the shortkey add-form inputs.** The "key" and
  "command template" text inputs of the account view's shortkey editor now carry
  the standard `attach_clear` ✕ (the same norm as the nodes/stats search boxes),
  handy on mobile. Pairs with the gobj-ui rollout that makes the clear the norm
  on every editable text field.

- **fix(gui_treedb): keep the selected period granularity when switching the
  Rows time axis.** In the Rows-options dialog the `t`/`tm` axis toggle
  (`TRANGER_OPT_AXIS`) re-derived the picker mode from the *target* axis's own
  match conditions, so switching clocks on a fresh card snapped the
  `YUI_PERIOD_MODES` selection back to "All". The chosen granularity is now
  preserved and re-resolved against the new clock — pick "month" on `t`, switch
  to `tm`, and it stays "month" (the anchor is stored in milliseconds,
  independent of the axis unit); the two inputs follow the picker's re-resolved
  bounds rather than carrying the other clock's numbers. Same fix incidentally
  stops a language switch from resetting the selected period. Reopening a
  filtered card still restores the mode it was filtered by.

- **chore(gui_treedb): drop the unused "tree json" locale keys.** The treedb
  "Tree JSON" button was removed from gobj-ui before release; the en/es keys
  that fed it are gone.

- **fix(gui_treedb): disable the tranger view's "Raw JSON" button off-session.**
  `EV_OPEN_JSON` is declared only in `ST_TOPIC_SELECTED`, but the button was
  left out of `set_toolbar_enabled`, so it stayed clickable in
  `ST_DISCONNECTED` / `ST_LOADING_TOPICS` — a click there raised a loud
  *"Event NOT DEFINED in state"*. It now follows the same session/topic gating
  as the Keys and Live buttons.

- **feat(gui_treedb): forward transport edges to the hosted treedb view.**
  `C_TREEDB_VIEW` now also watches `treedb_links` `EV_ON_CLOSE` (not only
  `EV_ON_OPEN`) and forwards both edges to its hosted view as
  `EV_TRANSPORT_STATE {connected}` — but only if the view declares it
  (`gobj_has_event` guard), so the self-managing `C_TRANGER_VIEW` is skipped.
  This is what lets the library views (topics/graph) disable their JSON
  viewers the moment the backend session drops and re-enable on reconnect.

- **fix(gui_treedb): stop the C_YUI_JSON viewer before destroying it.**
  `C_TRANGER_VIEW` destroyed the still-running Raw-JSON viewer gobj on close,
  so `gobj_destroy()` raised the `destroying` flag before it could stop it —
  logging *"Destroying a RUNNING gobj"* + *"gobj NULL or DESTROYED"* every
  time. Now stops first (dismiss and teardown paths). Companion to the same
  fix in gobj-ui's treedb views.

- **feat(gui_treedb): "Raw JSON" viewer in the tranger view.** `C_TRANGER_VIEW`
  gains a toolbar button that opens the connected C_TRANGER service's whole
  tranger in the new `C_YUI_JSON` lazy tree viewer (moveable window on desktop,
  adaptive modal sheet on mobile): the first `print-tranger` is collapsed, then
  the viewer drills in on demand (`EV_EXPAND_PATH` -> `print-tranger path=...`).
  main.js registers C_YUI_JSON; en/es locales gain the new keys. (The treedb
  Raw JSON buttons live in gobj-ui's C_YUI_TREEDB_GRAPH / _TOPICS.)

- **fix(gui_treedb): the custom range was unreadable on a phone.** Its two
  columns carried `is-mobile`, the class that keeps columns side by side below
  769px — half of a 360px screen leaves a `datetime-local` 176px wide, and the
  native control silently CLIPS: the field read `07/15/2026, 06…`, with the
  time (the whole point of a custom range) cut off, in both `from` and `to`.
  They now stack on a phone (352px each, `06:03:42 PM` fully visible) and stay
  side by side from tablet up. The rowid/mask inputs keep their two-up grid —
  a number does fit in half a phone.

- **fix(gui_treedb): the Rows options headers take one line, not two.** Each
  of the three cards stacked its title over its subtitle (`is-block` on a
  `.card-header-title`, which is a flex row to begin with) — three wasted lines
  above a dialog that scrolls on a phone. They now sit side by side, wrapping
  only if the screen is too narrow for both.

- **feat(gui_treedb): the Rows time picker gains "Month".** The granularity
  strip was hour/day/week/year — for a key holding a month and a half of
  data, the natural unit between week and year was the one missing. The
  rolling windows ("Last 24h" / "Last 7 days") that shipped alongside it in
  the same unreleased range were dropped again before release: in THIS use
  case they are redundant (day and week already answer the question) and a
  rolling window is not a bucket — it leaves the upper bound open, so a card
  re-filtered from one restores as "custom". C_YUI_PERIOD still offers them
  to any app that declares them. Rides the gobj-ui period polish
  (overflow-menu dismiss, app-language calendar, week-number gutter, bucket
  hover-preview, strip edge fades, and the phone-scroll fix that the longer
  strip exposed).

- **fix(gui_treedb, gui_agent): follow-ups on the tranger/i18n series.**
  Each one verified in code:
  - **gui_agent: the toolbar language toggle reaches the tables again.**
    91bf3e2 moved Nodes/Stats/Console off their raw `i18next.on` listeners
    and onto the shell's `EV_LANGUAGE_CHANGED`, but only the account view
    called `yui_shell_language_changed()` — the toolbar item did a bare
    `refresh_language()`, so the Tabulator chrome (headers, paginator,
    placeholders) stayed in the old language. The toolbar action now fans
    out through the shell too, and `c_agent_stats` — the one view still on
    a raw `i18next.on` listener — was migrated to the shell event + FSM
    action, closing out what 91bf3e2 started.
  - **gui_treedb: the "old backend" fallback of the Live cards was dead
    code.** The subscription filters by `{rt_id}`, and `kw_match_simple`
    answers no-match when the filter's key is absent from the kw — so a
    publish without `rt_id` never reached the action and the topic+key
    fallback branch was unreachable. It is REMOVED (with the misleading
    comment): no released backend can send one anyway — `open-rt` and the
    `rt_id` field shipped together, and a backend without them refuses
    `open-rt` itself, which the card surfaces as the command error.
  - **gui_treedb: a dead session sweeps the transient dialogs.** The Rows
    options (and the record/columns dialogs) survived `EV_ON_CLOSE` as
    zombies: every control kept sending events into `ST_DISCONNECTED`,
    where they are (rightly) not declared. They now close with the session
    — and their composed titles (`key · rows`), which no `data-i18n` can
    re-translate, re-compose on `EV_LANGUAGE_CHANGED` (the mobile Keys
    sheet's too), as does the long-lived error banner.
  - **gui_treedb: the Keys picker count no longer inflates.** A physical
    append is DELIVERED once per feed alive on its key (a per-key card +
    a whole-topic card = two deliveries), and `bump_key_count` counted
    every delivery: dedupe by the record's `rowid` watermark, per key.
  - **gui_treedb: a reopen during `ST_LOADING_TOPICS` re-asks `topics`.**
    It fell through to the re-arm path: toolbar enabled with no topic
    selected, and a `topics` answer lost to the flap wedged the view.
  - **both logins: `ST_WAIT_TOKEN` drops the leftovers of a session logged
    out an instant ago** (a refresh / `/auth/token` fetch in flight when
    the user logs out and re-submits within its latency), exactly as
    `ST_LOGOUT` does — they used to raise *"Event NOT DEFINED in state"*.
  - **gui_treedb: a stale discovery cannot land after logout** — the
    deferred `EV_STORE_SCANNED_SERVICES` of `finish_scan` now checks its
    connection is still open (a logout's close-all fits in the deferral's
    one-macrotask window), so `EV_CONNECTIONS_CHANGED` cannot reach
    `ST_LOGGED_OUT`.
  - **gui_treedb: applying match conditions on a dead link no longer
    desyncs memory from persistence** — the card's `match_cond` is only
    replaced once the new iterator actually armed.
  - Copy feedback: two copies inside the 1.5 s window left the first
    button stuck on "Copied" forever; the pending feedback is restored
    before the new one paints, and `EV_COPY_DONE`/`EV_COPY_RESET` are
    declared in every state (they are async: a session can drop inside
    the window). The gui_agent pre-shell "reconnecting" notice is now a
    composer the login language toggle re-runs. The Settings
    "Add connection" button carries its icon + mobile-hidden label like
    its row siblings. `npm test` runs `vitest run` (no watch mode).

- **feat(gui_treedb, gui_agent): every popup instance carries a logical
  name.** (Backfilled entry: shipped earlier in this range as b46bc59 +
  eefd348 without a changelog line.) The shell modals/windows accept a
  `logical_class`, and both SPAs name every popup they open
  (`TRANGER_ROWS_OPTIONS`, `TRANGER_KEYS_SHEET`, `SETTINGS_*`, …), so the
  Inspector says WHICH dialog a node belongs to.

- **feat(gui_treedb): the Rows options pick a PERIOD, not two timestamps.** The
  time range of a Rows card was two `datetime-local` inputs per axis plus a row
  of preset buttons — the user had to type two instants that agreed with each
  other, and "the week before last" meant doing calendar arithmetic by hand.
  The dialog is now TWO cards — **Time** and **Rows and flags**. There is ONE
  date gadget, not one per axis: a record carries two timestamps but nobody asks
  "stored last week AND reported in march", so the axis is CHOSEN (`t` · stored /
  `tm` · happened) and the single navigator is re-aimed at it — its unit (a topic
  may keep `t` in seconds and `tm` in milliseconds), the extent the key covers on
  that clock, and the conditions of the card being edited. Only the chosen axis
  reaches the iterator; a leftover range on the abandoned clock would quietly cut
  the answer down.

  Pick a granularity (All · Hour · Day · Week · Year), then walk it with a big
  `|< < LABEL > >|` row (which STAYS, greyed out, in the modes with nothing to
  walk — vanishing, it re-flowed the card under the cursor on every click).
  Reopening a card's options brings back exactly what it was opened with: the
  axis, the granularity and the range. The label says where you are in words ("Yesterday",
  "This week", "Week 27", "July", "2025") and opens a calendar; under it, the
  two timestamps it resolves to. `|<` / `>|` jump to the oldest / newest records
  the key holds — its real extent bounds the navigator, so an arrow that could
  only paint empty buckets is greyed out, and a period that falls outside the
  key says so ("the key has no records in this period") BEFORE you open an empty
  card.

  Nothing was lost, and there is no "Custom" mode: the **from/to inputs are
  always on screen, and they ARE the answer**. A granularity FILLS them ("Week"
  → `2026-07-13 00:00:00 → 2026-07-19 23:59:59`), "All" empties them (the full
  key), and the user is free to nudge them from there ("that week, but from
  wednesday") — what leaves the dialog is what they say, so a hand-typed range
  is honoured instead of being overwritten by the bucket it came from. One place
  shows the range and it is the editable one.

  A range that already exists — a card being re-filtered, a shared link, a
  restored view — comes back as the period it WAS: a range whose ends land
  exactly on a bucket's boundaries is recognized as that bucket
  (`infer_period`), and anything else opens in Custom, where the user left it.
  The pickers are pure children of the view, created with the dialog and
  destroyed with it, and every move crosses the FSM (`EV_PERIOD_CHANGED`).

  `tranger_helpers.js` no longer carries its own date arithmetic: `to_epoch`,
  `epoch_to_local_input` and `fmt_ts` now delegate to gobj-ui's `yui_time.js`,
  where the other projects can reach them. Behaviour is unchanged — the 29
  existing tests pass against the library implementation.

- **fix(gui_treedb): a Live card subscribed to the KEY, not to its own feed, so
  two cards doubled each other's rows.** With a per-key Live card and a
  whole-topic Live card open on the same key, every record appeared TWICE in
  both. The backend publishes a record once per open FEED, each publish carrying
  the `rt_id` of the feed that produced it — but the card subscribed with a
  `{topic_name, key}` filter, which matches EVERY publish of that key, so each
  publish landed in BOTH subscriptions and each card painted it twice (a record
  of a key with only one card open arrived once — which is what gave the bug
  away). A card now filters on its OWN feed (`{rt_id}`), exactly as c_tranger
  prescribes: one publish, one frame, one row. Re-arming a card after a
  reconnect mints a NEW rt_id, so it now re-subscribes on it — with the old
  filter that did not matter, with this one the card would have gone silent.
  (The backend was ALSO duplicating: see timeranger2 in the SDK's CHANGELOG —
  both fixes are needed.)

- **fix(gui_treedb): a dropped session was not a state, so the Tranger view kept
  offering what it could no longer do.** With the link down, the Keys button
  still looked alive; pressing it built the picker's Tabulator against a dead
  session, whose `ajaxRequestFunc` rejected at once — *"no session, cannot list
  keys"* in the log and a *"Data Load Error"* painted over the picker.
  `C_TRANGER_VIEW` subscribed to `EV_ON_OPEN` **only**: it learnt that the link
  came up, never that it went down, and sat in ST_TOPIC_SELECTED with a dead
  transport. It now watches BOTH edges (`EV_ON_CLOSE` too, published by
  `C_TREEDB_LINKS`): on close it rejects what is in flight, tears the cards down
  (they stay PERSISTED, as a topic switch does), closes the picker, disables the
  toolbar, says *"Disconnected — connect it in Settings"* and returns to
  ST_DISCONNECTED — where the user actions are not declared at all, by design.
  `pending_seg` carries the topic the user was on, so the reconnect
  (`EV_ON_OPEN`) comes back to it and the saved cards reopen themselves instead
  of falling back to the first topic. Verified by KILLING the backend yuno
  (`kill-yuno`) with a card open and restarting it (`run-yuno` + `play-yuno`):
  the view goes disconnected with the buttons dead, the Keys click does nothing,
  and on restart the topic, the toolbar and the card come back on their own.

- **fix(gui_treedb): a treedb tab was created with an attr its gclass does not
  have.** Opening a `C_NODE` service raised *"GClass Attribute NOT FOUND:
  C_YUI_TREEDB_TOPICS, attr conn_id"* + *"json2data() FAILED"*: `C_TREEDB_VIEW`
  passed `conn_id` in the create kw of EVERY hosted view, and an unknown attr
  fails the whole kw load. `conn_id` belongs to `C_TRANGER_VIEW` (it scopes the
  key-views it persists per connection); gobj-ui's `C_YUI_TREEDB_TOPICS` neither
  declares nor needs it — it reaches its backend through `gobj_remote_yuno`, like
  every other consumer of the library. It is now passed only to the view that has
  it, rather than adding an unused attr to the shared library.

- **fix(gui_treedb): the topic was selected before the state said so, and the
  restored cards never opened.** Entering a Tranger tab (or refreshing on one)
  raised *"Event NOT DEFINED in state: C_TRANGER_VIEW, ST_LOADING_TOPICS,
  EV_OPEN_CARD"* and the saved cards stayed shut. `ac_select_topic()` did the
  work of selecting the topic BEFORE `gobj_change_state("ST_TOPIC_SELECTED")`,
  and that work — `do_select_topic()` → `ask_saved_views()` — can answer
  SYNCHRONOUSLY, so `restore_views()` sent EV_OPEN_CARD from inside the same
  call, while the view was still in ST_LOADING_TOPICS, which does not declare it
  (only ST_TOPIC_SELECTED does — by design: no topic, no cards). The state change
  now comes first: the topic IS selected the moment the view commits to it, and
  the work of selecting it follows. The loud FSM error was right — the fix is the
  ordering, not a new action in ST_LOADING_TOPICS.

- **fix(gui_treedb): clicking a cell to edit it scrolled the cell out of view.**
  The caret stayed in a field nobody could see; scrolling back up showed it,
  still in edit. A row of the connections table is TALLER than its cells — it
  carries the connection's services sub-table — and Tabulator's VIRTUAL renderer
  assumes the opposite: opening a cell editor, `Edit.focusScrollAdjust()` scrolls
  the row's BOTTOM into view, which with a sub-table under the cells scrolls the
  cell being edited off the TOP of the table (measured: the tableholder jumped
  100px, taking the input from y=183 to y=83, above the table's own top edge —
  and it only bites when the table is shorter than the row, i.e. a short viewport
  or devtools open, which is why it was not seen at once). The table now renders
  with `renderVertical: "basic"`, which renders every row in flow and never does
  that; the connections of one browser are a handful of rows, so there was
  nothing to virtualize anyway.

- **fix(gui_treedb): the services sub-table was built, then clipped away.** It
  only appeared if you happened to resize the window. A Tabulator builds
  ASYNCHRONOUSLY, so when the rowFormatter returns, the row is still one line
  tall — and that is the height the connections table measured itself with: with
  a `maxHeight` set it pins its tableholder to an inline `height`, and it counts
  only CELL heights (`Row.calcHeight()` never sees a rowFormatter's own DOM). The
  sub-table landed below that height and was clipped; a window resize was the
  only thing that re-ran the measurement. The parent is now re-measured when the
  sub-table is really built (`tableBuilt`), coalesced to one measure per frame —
  a *measure*, not a `redraw()`: a redraw detaches every row to re-render it, and
  a Tabulator detached mid-flight comes back blank, so it would destroy the very
  sub-tables it was meant to reveal. The sub-table also takes its NATURAL width
  now (`fitDataTable`), not the connections table's — stretched to full width it
  read as a second header row of its parent. It lives in a BLOCK holder with the
  Tabulator in a child div (Tabulator's own nested-table shape): `fitDataTable`
  styles the table element `display: inline-block`, so built straight into the
  row it laid out INLINE with the cells, off past their right edge. Destroying a
  sub-table no longer throws either (*"ResizeObserver.unobserve: Argument 1 is
  not an object"*): the parent empties the row element first, so Tabulator's
  `unobserve(element.parentNode)` hit a null parent and aborted the rest of
  `destroy()`, leaking observers and listeners on every redraw.

- **fix(gui_treedb): the services of a connection are a table of their OWN.** As
  Tabulator dataTree children they were rows of the CONNECTIONS table and
  therefore wore ITS columns: a service's name landed under "Label", its gclass
  and its checkbox under two blank, unlabelled columns, and nothing on screen
  said what any of it was. Each connection row now nests a table of its services
  with its own header — **service / class / browse** — and only its own fields.
  (The dark-mode cell editor, unreadable while focused, is fixed in gobj-ui.)

- **fix(gui_agent): the same i18n audit, and a raw key that was on screen all
  along.** The node tabs of every workspace rendered as the RAW KEY (`nodes`, not
  `Nodos`): `yui_shell_set_submenu` builds fresh nav DOM, after the app's
  one-time `refresh_language`, and nobody translated it — the bug only hid
  because switching language re-translates the document. Beyond that, the same
  three shapes as gui_treedb: 20 tooltips built with `t()` and no
  `data-i18n-title` (measured: "Limpiar" stayed on an English UI), three
  Tabulator tables whose chrome (paginator, placeholder) never went through i18n
  at all and whose formatters are drawn once, and a `add` key DUPLICATED in both
  locale files. The language switch now goes through the library contract
  (`yui_shell_language_changed` → `EV_LANGUAGE_CHANGED`), which also replaces the
  raw `i18next.on("languageChanged")` listeners two views had wired outside their
  FSM. `validate-locales` is the hardened one (no duplicates; every key used —
  including the gobj-ui modules it mounts — must be defined).

- **fix(gui_treedb): the language switch is the shell's now, and 46 strings were
  never translated at all.** The whole gobj-ui treedb + graph editor asked for
  keys this app defines nowhere — `edit`, `new`, `delete`, `paste`, `unlink`,
  `zoom in`, … — and i18next answers an unknown key with the key ITSELF, so they
  rendered as raw lower-case English, in both languages. 46 keys added (+13 for
  Tabulator's paginator, which never went through i18n at all: "Page Size",
  "First", "Prev"…). Two keys were DUPLICATED in the locale files (`last`,
  `loading`) — an object literal keeps the last one and says nothing, so a stale
  entry silently overrode the new one. The app now switches its i18next and calls
  `yui_shell_language_changed(shell)`: the SHELL fans the fact out to every view
  it mounts, this app's and the library's alike (see gobj-ui's changelog).
  `validate-locales` grew two rules — no duplicate keys, and every key used in
  the source (this app's AND the gobj-ui views it mounts, both quote styles)
  must be defined.
- **fix(gui_treedb): a language switch reaches EVERY view, and a missing key can
  no longer hide.** Same audit applied to the rest of the SPA: the **picker** is
  built entirely with `t()` and nobody told it the language had changed (it
  re-renders on EV_LANGUAGE_CHANGED now); **Settings** had its export/import
  tooltips set with `t()` (they carry `data-i18n-title` now) and its whole
  Tabulator — column headers, placeholder, and every string its formatters paint
  (connect/disconnect, refresh services, connected, browse this service, clone,
  remove) — rendered ONCE, so the table is re-rendered in the action. And its
  `label` column header used a key **no locale defined**: i18next answers an
  unknown key with the key itself, so it read "label" in both languages and
  looked translated. `validate-locales` now fails on any key used in the source
  and defined in no locale — the check that would have caught it.
- **fix(gui_treedb): a language switch reaches the open cards.** `refresh_language()`
  re-translates every node that CARRIES its key, and a card was full of strings
  that did not: its title was one string composed with `t()` at create time
  (`"DVES_40C768 · Filas"` stayed Spanish in an English session for the rest of
  its life), its tooltips were `title` attributes set with `t()`, and its footer
  counter, placeholders and the Keys picker's headers were rendered ONCE by
  Tabulator. The switch is an **event** now (`EV_LANGUAGE_CHANGED`, published by
  the app root after switching): the translatable halves of a title carry their
  own key, every tooltip carries `data-i18n-title`, and the view re-renders in
  its action what no attribute can reach — the toolbar meta, the state-dependent
  buttons (pause, Live topic) and the tables.
- **fix(gui_treedb): a card's header no longer runs off the card on a phone.** A
  Rows card carries six buttons in its head (options, columns, export, share,
  refresh, close), each `is-flex-shrink-0` on a row that could not wrap: at 390px
  the card is 332px wide and the head was 400px — the ✕ ended 60px OUTSIDE the
  box. The actions are one block now (so they wrap as a group, not one button at
  a time), right-aligned by `margin-left:auto`, and on a phone they take a second
  line of the head with tighter gutters so all six fit on it — the buttons keep
  their height, so the touch target does not shrink. Desktop is unchanged: one
  line, as before.
- **fix(gui_treedb): the topic tabs no longer shrink under an open card.** With
  cards in the dashboard the tab strip rose ~10px and the top border of the
  active tab disappeared: the tabs are a flex item, a flex item shrinks by
  default, and the browser took 20 of their 42px (Bulma's `.tabs` is
  `overflow:hidden`, so what it took it clipped). The view's chrome — tabs,
  toolbar, error banner — is `flex: 0 0 auto` now: the only thing that gives is
  the dashboard, which has its own scroll.
- **feat(gui_treedb): the "Live topic" button says what it does, and undoes it.**
  Its label was hidden on a phone (`is-hidden-mobile`), leaving a bare dot that
  tells a mobile user nothing — and it is exactly the button a mobile user wants.
  The label is shown at every width now. It also TOGGLES, like the per-key Live
  buttons of the Keys picker: a click opens the whole-topic card, another closes
  it, and the dot is **green while it is open and colourless while it is not**,
  so the toolbar says whether you are following the topic right now (the title
  follows: "Follow every key of the topic" / "Stop following the topic").
- **refactor(gui_treedb): the machine sees the whole SPA now.** Three places kept
  outside the FSM what the FSM exists to make visible.
    - **Settings**: Add / Clone / Export / Import were events, but the four
      clicks INSIDE the table — the service checkbox, the refresh, the
      connect/disconnect, the ✕ — called their work straight from Tabulator's
      `cellClick`, and the removal mutated the config inside the confirm's
      `.then`. They are `EV_TOGGLE_SERVICE` / `EV_REFRESH_SERVICES` /
      `EV_TOGGLE_CONN_ENABLED` / `EV_REMOVE_CONN` (+ `EV_CONFIRM_REMOVE_CONN`)
      now, carrying identities, never the row.
    - **C_TREEDB_APP** kept the session in `priv.shell` — `if(priv.shell)` was
      what told "the password is wrong" from "your session died while you were
      working". Two states now: `ST_LOGGED_OUT` / `ST_SESSION`, so the shell
      chrome, the routing and the connection events cannot even be delivered
      with no session.
    - **C_TREEDB_LINKS** mutated by exported function (set_token, sync, reopen,
      reject, scan, close_all), so the part of this SPA that actually fails —
      the opens, the NAKs, the token refreshes — happened outside the machine.
      They are events; the reads stay plain functions, the split
      `C_TREEDB_CONFIG` already makes.
- **refactor(gui_treedb): one way to arm an iterator, one Rows-options dialog.**
  The `open-iterator` kw was built in three places (first mount, re-arm, edit of
  the match conditions) and the options dialog existed twice (open a card / edit
  an open one). 94 lines out, no behaviour changed. The backend-shape parsing of
  `list-keys` / `get-page` (the paged envelope vs the plain array of an older
  backend) and the key-span map moved to `tranger_helpers.js`, where the tests
  can reach them: the suite is 29 now.
- **fix(gui_treedb): a card restored from a link had no time span.** Since the
  Keys picker started paging in the backend, the browser only holds ONE PAGE of
  the topic's keys — and that page was what `key_span()` read the key's extent
  from. So every card that opens WITHOUT the picker (one restored from the saved
  set, one arriving in a shared link) opened its Rows options with no `min`/`max`
  on the time pickers, the caption on "span unknown" and the **"full span" preset
  dead**; so did any key living on another page of the picker. The span of every
  key a `list-keys` answer names is now remembered per topic — from ALL THREE of
  them: a page of the picker, the key count, and the saved-view check (which is
  precisely the answer that names the keys a restored card is about to open on).
  Verified in a browser against a live backend: the same restored card that
  opened blank now offers the key's real extent and fills it from the preset.
  A page of a topic the user has since LEFT is also discarded now — its rows used
  to land in the keys and the spans of the topic showing.
- **fix(gui_treedb): the bugs that survive a reconnect.** Seven failures found
  auditing the SPA against the backend it talks to; they share a shape —
  something that only bites when the link, the answer or the data is not what
  the happy path assumed.
    - A **Live card closed during a flap kept its subscription**: the
      unsubscribe was guarded by `live_transport()`, which requires
      `ST_SESSION`, but a subscription is LOCAL state of the iev and
      `C_IEVENT_CLI` **resends it on reopen**. Records kept arriving for a card
      that no longer existed, and `bump_key_count` inflated the picker's key
      counts for a view nobody had open. Unsubscribe on an ALIVE transport, in
      session or not.
    - A **malformed `services` answer WIPED the connection's stored services**:
      `result >= 0` with a non-array `data` was read as an empty yuno and
      persisted `[]` — the one thing `finish_scan`'s success branch exists to
      prevent. It is a failure now, logged and reported.
    - The **NAK give-up undid itself**: closing the transport left `enabled`
      true, so the next `EV_CONNECTIONS_CHANGED` (any unrelated edit) re-synced
      it back up and re-armed the refresh→reopen→NAK loop. And it closed in
      silence: no log, no error, the picker on "Connecting…" forever for a
      connection nobody was retrying. It now logs, records a **sticky
      rejection** the picker shows for what it is (fix the roles on that
      backend, then reconnect), and clears the connect intent.
    - **`get-page` had no deadline**: an answer that never landed (link UP,
      iterator reaped) left its entry in `priv.pending` for the life of the tab
      and its table spinning forever. A watchdog turns it into `EV_PAGE_TIMEOUT`
      (the timer only makes the event; the rejection happens in the action); a
      card close settles its own in-flight requests; an answer for an unknown
      `req_id` is logged, not dropped.
    - An **iterator armed against a link that died mid-mount** kept its id, so
      the re-arm asked the backend to close an iterator it had never opened and
      painted the error answer as a banner.
    - **`key_span()`** was the only key lookup comparing unstringified: with
      numeric keys the find missed and the Rows options silently lost their
      min/max bounds and the "full span" preset.
    - **`flatten_record()` DELETED a record's own field named `t` / `tm` /
      `rowid`** (collision with the metadata columns) — the table and the row
      dialog disagreed about the same record. The column is suffixed instead.
      And a **millisecond topic keeps its milliseconds** in the t/tm columns.

- **feat(gui_treedb): follow a whole topic, and read a key from its end.** Two
  things `c_tranger` has offered all along and the browser never asked for.
  `open-rt` takes an **empty key** as "every key of the topic" → a **Live topic**
  button beside Keys (its card names the key each record came from; the
  subscription filter drops the key, since the events carry the record's real
  one). `open-iterator` takes **`backward`** → a **"newest first"** checkbox in
  the Rows options, which travels with the rest of the match conditions
  (persisted with the card, re-applied on every re-arm). In a log that is what
  you almost always want, and it was previously unreachable without paging by
  hand to the end of 400k rows.

- **feat(gui_treedb): the Keys picker searches, sorts and pages IN THE BACKEND.**
  It was handed every key of the topic and did all three in the browser: a topic
  with a hundred thousand keys meant transferring the whole index, holding it in
  memory and sorting it on the main thread — to show 15 rows. The picker is a
  remote-paginated table now (`list-keys` with `rkey` / `order` / `desc` /
  `from` / `limit` — see the SDK changelog), like the records table, through the
  same Promise bridge. What the user types in the key search is a plain
  SUBSTRING, escaped into the regex the backend matches (`rkey` is unanchored, so
  an escaped term IS a substring search).

  Two things stopped being derivable from a list the browser no longer holds, and
  each became its own bounded question: the toolbar's key COUNT (`limit=1` — the
  count must not cost a transfer of every key) and whether a saved key-view still
  points at a key that EXISTS (one query whose `rkey` is the alternation of the
  saved keys). **Requires the SDK's paged `list-keys`**; against an older backend
  the picker shows the whole list as a single page and warns, loudly, that its
  search and paging are not there — it does not silently pretend the filter did
  something.

- **feat(gui_treedb): the connection set can leave the browser, and a card can
  choose its columns.** Connections live in this browser's localStorage, so
  moving them to another browser (or to another operator's machine) meant
  retyping every row: Settings gains **Export** (a JSON file — nothing secret
  travels, the access_token is never stored there) and **Import** (it ADDS the
  file's connections, never replaces the set; each arrives with a **fresh id**,
  because the id is what the open tabs and Tranger views are keyed by, and
  **disabled**, because importing a file must not open sockets). A row can also
  be **cloned** — same backend, new id, disabled: the starting point for "the
  same yuno, its other treedb service".

  And a card gains a **column chooser**. On a phone only the first four columns
  are shown — a record with a dozen fields is 1000+px wide and the table just
  scrolls sideways — but that was a one-way door: nothing could bring a hidden
  column back, and the choice of which four to keep was the SPA's, not the
  reader's.

- **fix(gui_treedb): reconnects back off instead of hammering.** Inherited from
  gobj-js (see its changelog): a dead backend was retried every 5s for the life
  of the tab by every link pointed at it, in lockstep. Now 5s → 60s with jitter,
  reset on a real session. Requires gobj-js ≥ unreleased.

- **feat(gui_treedb): a card is a link you can send.** Only the topic used to
  travel in the URL. A card's match conditions — the two time windows, the rowid
  range, the user_flag masks, backward — lived ONLY in the browser's local
  config, so the one thing worth showing a colleague ("look at key X between A
  and B") was the one thing you could not send them. A card's **Share** button
  now puts a link on the clipboard that rebuilds it: the URL segment becomes
  `<topic>~<base64url of {key, mode, match_cond}>` (one path segment; `~` is
  legal in a path and cannot appear in a topic name). It navigates first, so
  what you send is what you are looking at. A bare `<topic>` — every link shared
  before this — still works, and a corrupt or unknown payload degrades to its
  topic: a link is never worth failing a navigation for. Arriving by link opens
  the card like any other (deduped against an already-open one, and persisted:
  arriving by link is a deliberate open).

- **feat(gui_treedb): pause a Live card, export what a card holds, copy a
  record.** **Pause** stops the table without closing the feed: records that
  arrive while paused are **held** (capped like the table) and flushed on
  resume — pausing to read a row must not cost you the rows that land while you
  read it; the counter shows `n / max (+held)`. **Export** downloads what the
  table HOLDS as CSV (the loaded page of a Rows card, the buffer of a Live one
  — deliberately not the key: that is a server-side dump this SPA cannot
  stream). **Copy** puts the record dialog's JSON on the clipboard.

- **fix(gui_treedb): a blink of the network is not a logout.** `/auth/refresh`
  called `resp.json()` unguarded, so a 502 answering an HTML gateway page threw
  in the parse and landed in the same catch as a real rejection:
  `EV_LOGIN_DENIED` → shell destroyed, links closed, **every open card lost**,
  back to the login form — because the network blinked. Failures are classified
  now: the BFF *answering* "no" is a denial; a rejected fetch, a timeout, a 5xx
  or a non-JSON body is transport noise → `EV_REFRESH_FAILED`, which retries
  with backoff (5s…60s) and keeps the session, the shell and the cards.
  Every BFF call has a **15s deadline** (a stalled `/auth/refresh` used to kill
  the refresh loop outright: the promise never resolved, so the timer was never
  re-armed). And a **sleeping laptop woke up logged out** — background tabs get
  their timers throttled, so the refresh fired after the token was already dead;
  `visibilitychange` / `online` now enter the FSM as `EV_WAKEUP` and the action
  refreshes on the spot if the deadline has passed.

- **fix(gui_treedb): each backend is told only ITS OWN required services.**
  `required_services` was the yuno-wide attr, which for a multi-backend SPA can
  only be the union of every connection's selection — so each backend was
  handed the service names of all the others. Each transport now carries its own
  list (new `C_IEVENT_CLI` per-link attr; requires gobj-js ≥ unreleased).

- **fix(gui_treedb): stop swallowing errors, and start testing what is
  testable.** 22 bare `catch(e) {}` each claimed "the table is gone" — and
  caught every other exception with it, so a real Tabulator/data bug inside a
  redraw was invisible. They log now. Same shape elsewhere:
  `gobj_save_persistent_attrs`' result was ignored at all eight call sites (a
  rejected localStorage write now says so), a config mutation on an unknown
  `conn_id` returned mute, and the picker and Settings said nothing when the
  services they depend on were missing. Two subscription **leaks** closed:
  `C_TREEDB_PICKER` and `C_TREEDB_SETTINGS` subscribed in `mt_create` and never
  undid it, while both are destroyed and re-created by the shell (Settings is
  `lazy_destroy`: a fresh set per visit) — subscriptions move to `mt_start`,
  paired with unsubscribes in `mt_stop`. The picker's "Manage connections" wrote
  `window.location.hash` straight from its click handler (a route change from
  outside the shell that owns it, invisible to the machine); it crosses the FSM
  now. And `npm test` was wired to vitest with **not one test file**: the view's
  pure helpers move to `tranger_helpers.js`, where **15 tests** pin the two time
  axes, the two time units, the metadata-column collision and the filter
  grammar.

- **feat(gui_treedb): the Rows options offer BOTH time axes of a tranger
  record, bounded to what the key really holds.** A record carries two
  timestamps — `t` (PERSISTENCE: when it was stored) and `tm` (MESSAGE ORIGIN:
  when the event it carries happened) — and they diverge whenever data is
  backfilled or a device uploads a buffer late. The modal offered a single
  range, silently `t`. It now has a block per axis (they are independent
  conditions and the iterator ANDs them), each with from/to pickers at SECONDS
  precision, quick presets (last hour / 24h / 7 days / today / full span /
  clear), and the key's real extent shown as a caption and set as the pickers'
  `min`/`max` — the backend reports it per key in `list-keys`
  (`fr_t`/`to_t`, `fr_tm`/`to_tm`). The records table gained a `tm` column
  beside `t`, so the axis being filtered is visible. Times are converted in the
  topic's own unit: the view asks `topics expanded=1` and reads each topic's
  `system_flag` (`sf_t_ms` / `sf_tm_ms` = milliseconds); a backend too old to
  answer that shape still works, and its topics read as seconds, exactly as
  before. Requires SDK ≥ (unreleased) for the span and for the conditions to be
  applied per record — against an older backend they are honored only at file
  granularity.

- **fix(gui_treedb): the `t`/`tm` columns were on a different clock than the
  time pickers.** The columns rendered UTC (`toISOString`) while the pickers,
  the presets and the key's span caption are LOCAL (`datetime-local`): asking
  for "tm from 18:55" returned a card whose first row was labelled 16:55 — the
  same instant on two clocks. Found in live QA against a staging backend.
  `fmt_ts()` now renders the local wall-clock through the same helper that feeds
  the pickers, so caption, picked range and column values all read alike.

- **refactor(gui_treedb): the config service and the login service cross their
  own FSMs.** `C_TREEDB_CONFIG` had a literally EMPTY automaton
  (`[["ST_IDLE", []]]`) and twelve exported mutators that four other gclasses
  called directly, each ending in a `gobj_publish_event` fired from inside a
  FOREIGN gobj's DOM callback: nothing about the config's life reached the
  `machine` trace, and the notification came out of a stack that had no
  business owning it. Every mutation is an event now (`EV_SET_CONNECTIONS`,
  `EV_SET_CONN_SERVICES`, `EV_STORE_SCANNED_SERVICES`, `EV_SET_CONN_ENABLED`,
  `EV_TOGGLE_SELECTED`, `EV_REMOVE_SELECTED`, `EV_SET_ACTIVE_TAB`,
  `EV_SET_LIVE_MAX`, `EV_ADD_TRANGER_VIEW`, `EV_REMOVE_TRANGER_VIEW`) and the
  work — write, persist, publish — happens in its own action. READS stay plain
  functions: reading an attr changes no state and there is nothing to audit.

  `C_TREEDB_LOGIN` kept two paths outside its automaton.
  `try_restore_session` changed state and published by hand from a promise,
  with `EV_RESTORE_FAILED` declared in `event_types` but handled in **no
  state** — a transition that existed only in hand-written code; and
  `fetch_and_publish` published the output event from its promise. Both send
  events now (`EV_RESTORE_FAILED`, `EV_TOKEN_FETCHED`). That also covers a race
  that would have raised "event not defined": logging out while `/auth/token`
  is in flight lands the token in `ST_LOGOUT`, where it is dropped as stale —
  the same shape as the already-handled late `EV_LOGIN_REFRESHED`.

- **fix(gui_treedb): deleting a connection leaked its saved Tranger views.**
  The pruning of a connection's persisted key-views lived in
  `treedb_config_remove_connection`, which **nothing ever called**; the live
  delete path (`set_connections`, from the Settings table) pruned the open tabs
  but not the views, so every deleted connection left its Tranger views in
  localStorage forever. The pruning now runs where the deletion actually
  happens.

- **refactor(gui_treedb): every action in the Tranger browser crosses the
  FSM.** `C_TRANGER_VIEW` lived entirely in `ST_IDLE`: button clicks called
  functions directly, and so did everything the view did on its own (arm an
  iterator, refresh, close, re-arm on reconnect). Nothing reached the `machine`
  trace, so its bugs had to be chased through WebSocket traffic and
  screenshots. It now has the states its life actually has —
  `ST_DISCONNECTED` → `ST_LOADING_TOPICS` → `ST_TOPIC_SELECTED` — and every
  click, window/modal `on_close` and dialog confirm is an event
  (`EV_SELECT_TOPIC`, `EV_OPEN_KEYS`, `EV_PICKER_CLOSED`, `EV_OPEN_OPTIONS`,
  `EV_OPEN_CARD`, `EV_CLOSE_CARD`, `EV_REFRESH_CARD`, `EV_CLEAR_CARD`,
  `EV_APPLY_MATCH_COND`, `EV_SHOW_RECORD`); a DOM handler now does nothing but
  translate the browser's notification into one. "No topic yet" is a STATE, so
  the Keys button with no topic fails loudly naming its sender instead of
  silently no-opping on an `if(!priv.cur_topic) return`.

  Two things fell out of the redesign. **A view mounted with no session stayed
  empty forever**: `mt_start` asked for the topics, failed, logged "no session"
  and nothing ever retried — that is `ST_DISCONNECTED` now, and the `EV_ON_OPEN`
  that arrives when the link comes up asks for them. And the card events carry
  **`{key, mode}`, never the card object**: a `kw` must be plain JSON because
  the machine trace dumps it, and a card holds its Tabulator and its DOM nodes
  — circular structures that throw on serialization, which would have broken
  the very trace this redesign exists to feed. Cards stay inside the gclass
  (they are not child gobjs); Tabulator's `ajaxRequestFunc` stays a plain call
  (it must RETURN a Promise — a data source, not an action).

- **fix(gui_treedb): every connection event reached the app TWICE, and that
  re-armed the NAK loop.** `C_TREEDB_APP` created `treedb_links` with a
  `subscriber` attr — which makes its SERVICE `mt_create` subscribe the app to
  ALL its events (a `null` subscription) — and then subscribed EXPLICITLY to
  three of them on top. A null subscription does not dedupe against a named
  one, so both fired. The damage was in `ac_on_id_nak`: the second NAK of a
  connection entered twice, the first delivery consumed the `nak_recovered`
  mark and gave up on the connection, and the second, no longer finding it,
  took the first-NAK branch and asked for a token refresh that reopened the
  connection just abandoned — the exact refresh -> reopen -> NAK loop the guard
  exists to break. Every `EV_ON_OPEN` also rebuilt the workspaces twice. The
  app now opts in per event, and the two no-op actions that only existed to
  swallow the events the null subscription dragged in are gone with it.

- **fix(gui_treedb): a command on a dead link left Tabulator loading forever.**
  `gobj_command()` returns `null` BOTH on success and after logging *"Not in
  session"*, so every `if(ret) { log_error(ret); }` guard in `C_TRANGER_VIEW`
  was unreachable: with the websocket down the command evaporated, and
  `get-page` kept a pending entry whose answer never landed — the card spun on
  its loading state and `priv.pending` grew one entry per request. All commands
  now go through a `live_transport()` check (transport alive, not destroyed, in
  `ST_SESSION`); `get-page` rejects its Promise immediately when there is no
  session, and in-flight requests are settled when the session reopens or the
  view stops. `C_TRANGER_VIEW` also no longer re-arms its cards against a
  DESTROYED transport: on a token-refresh reopen the iev is recreated and the
  host (`C_TREEDB_VIEW`) rebuilds the view — the old code fired `list-keys` plus
  one re-arm per card at the dead pointer, logging *"gobj NULL or DESTROYED"*
  for each.

- **fix(gui_treedb): deselecting a treedb kicked you off the tab you were on.**
  `ac_selected_treedbs_changed` keyed the current tab on the whole route tail,
  so with a topic deep-linked (`/topics/db/<sel>/<topic>`) the id was
  `<sel>/<topic>`, never matched a selection, and the app navigated away. It
  keys on the first segment now, as `restore_tab_from_url` already did.

- **chore(gui_treedb): drop dead code (-890 lines).** `ui_lib_devices.js` and
  `ui_lib_time.js` (imported by nothing), the persisted `display_mode` attr and
  its accessors (never read), `treedb_config_upsert_connection` /
  `connection_id` / `sel_parse` (exported, never called), the `services_roles`
  capture + getter in `C_TREEDB_LINKS` (never consumed), `__app_gobj__`,
  `refresh_expires_in`, unused imports, and the DOM `id` duplicated across the
  two Keys-picker instances (now the `PICKER_MANAGE` logical class).

- **fix(gui_treedb): Tranger cards survive a reconnect, and Refresh really
  refreshes.** The server-side state of a card (its iterator, its realtime feed)
  belongs to the SESSION that opened it, and the backend now reaps both when
  that session dies (yunetas `c_tranger`, same release): a dropped websocket
  left every open card holding a dead `iterator_id` / `rt_id` — a Rows card
  paged against nothing ("No records", pager collapsed) and a Live card went
  quiet. `C_IEVENT_CLI` resends event SUBSCRIPTIONS on reopen, but nothing
  re-opens what a COMMAND created, so the view now watches the link — on the
  **local** `treedb_links` service, as its host does — and re-arms every card.
  **Never subscribe to `EV_ON_OPEN` on the `C_IEVENT_CLI` itself:** every
  explicit subscription there is forwarded to the REMOTE service as
  `__subscribing__`, and `c_ievent_srv` logs an error and rejects it (only the
  destination service's `EVF_PUBLIC_EVENT` events are accepted) — that mistake
  is what showed up as "SUBSCRIBING event ignored" in the backend's Global
  Errors.
  **Refresh** on a Rows card re-opens the iterator too: an iterator is a
  SNAPSHOT (its row index is built when it is opened), so re-asking for the page
  returned the same rows and the same total, and **Last** never reached the new
  records. The pager also gets the exact `total_rows` as Tabulator's `last_row`
  — without it Tabulator estimates the total as `last_page * page_size`, and the
  counter lied ("Showing 390001-100 of 100 rows").

- **fix(gui_treedb): the Keys picker's record counts go stale.** They came from
  the `list-keys` snapshot taken when the topic was selected, and nothing ever
  refreshed them. Now the picker re-asks `list-keys` **every time it opens**
  (and an answer landing while it is up repaints it — before, the answer only
  updated the internal list), and a live append **bumps its key's count** in
  place (`index: "key"` on the picker table, so `updateData()` finds the row).
  No polling: on-demand refresh + the producer's event. Keys without an open
  Live card produce no events, so they refresh when the picker is reopened.

- **feat(gui_treedb): the Live buffer cap is a setting (default 500 -> 1000).**
  New persisted `live_max` attr on `C_TREEDB_CONFIG`, editable in **Settings ->
  Live buffer**. It bounds the BROWSER's memory (the backend keeps no live
  data), so `C_TREEDB_CONFIG` clamps it (50 … 100000) and the field echoes back
  what was actually stored. A card freezes the cap it was created with —
  changing the setting applies to cards opened from then on, it never re-trims
  a buffer that is already filling — and its header counter reads
  `N / <its cap>`. New i18n keys: `live buffer`, `live buffer help`,
  `rows per live card`.

- **fix(gui_treedb): live records are routed by `rt_id`, not by topic+key.** The
  backend runs its publish callback once per OPEN realtime feed, so a record
  arrives once per feed alive on that key — including feeds leaked by sessions
  that died without `close-rt`. Matching on topic+key accepted all of them: the
  same `rowid` was pushed into a Live card 20+ times, which read as "the feed is
  loading history". Now a record is routed to the card whose `rt_id` produced it
  (new field in the payload — yunetas `c_tranger`, same release, which also
  stops the leak). Backends older than the field send none: fall back to
  topic+key (and to their duplicates).

- **feat(gui_treedb): Tranger cards on a phone — row counter, fewer columns,
  reachable hint.** A **Live** card now shows a `N / <cap>` counter
  (`TRANGER_CARD_COUNT`) next to its dot: it has no pager, so without it the
  rolling buffer was a black box (12 rows, or the cap?). On mobile a card shows
  only its first 3 columns (`MOBILE_COLS`) — a dozen fields at 90px each is
  1000+px and the card just scrolled sideways; the FULL record is one row-click
  away as JSON. The desktop-only *"filters loaded rows"* hint becomes an info
  icon on mobile (same message in `title`/`aria-label`), so column filters are
  no longer offered there without stating their scope.

- **style(gui_treedb): Tranger dashboard spacing and card corners.** Dashboard
  padding `pt-3 pl-2 pr-5` (the first card is no longer flush against the
  toolbar; the wider gutter is on the right, where the scrollbar and the thumb
  are). Card corners softened via Bulma's own `--bulma-box-radius` knob
  (0.9rem), with the header band and the Tabulator rounded along with the box —
  both have their own background and square corners, and were flattening the
  curve.

- **feat(gui_treedb): a Rows card can edit its match conditions.** New
  **Options** button (`TRANGER_CARD_OPTIONS`) in the card header reopens the
  `TRANGER_ROWS_OPTIONS` dialog **preloaded with that card's current
  conditions** (the confirm button reads *Apply* instead of *Open Rows*). The
  conditions live in the SERVER-side iterator (they pre-filter its row index),
  so applying them closes the old iterator, opens a new one and re-fetches from
  page 1 — the card, its Tabulator and its columns stay, only the data behind
  them changes. The saved view is upserted, so a reload restores the card with
  the NEW conditions. New i18n keys: `options`, `apply`.

- **fix(gui_treedb): the Keys picker fits a phone.** Its columns asked for
  150+110+160px, and `fitColumns` cannot shrink a column below its
  `minWidth`/`width` — so inside the ~300px mobile sheet Tabulator added a
  horizontal scrollbar (two-axis scrolling in a modal). On mobile the columns go
  compact (100 / 70 / 96) and the per-key **Rows** / **Live** buttons go
  icon-only (`is-hidden-mobile` labels, `title` + `aria-label` kept), per the
  repo's mobile button convention. Desktop is unchanged.

- **fix(gui_treedb): the Live card's Clear button gets its own icon**
  (`yi-broom`). Clear and Close both used `yi-xmark`, and on mobile the text
  label is hidden — so the two buttons were indistinguishable, one emptying the
  rolling buffer and the other closing the card.

- **fix(gui_treedb): the Tranger view's scoped CSS was dead.** Its root element
  carried the gclass name as an inert HTML **attribute** (`gclass="…"`, read by
  nobody) instead of a **class**, so every `.C_TRANGER_VIEW …` rule of the
  injected stylesheet never matched. Visible symptom: on mobile the Tabulator
  footer stayed a single nowrap row and clipped the page-size select and the
  First/Prev/Next/Last buttons off the right edge (the mobile rule stacks the
  counter over the full pager). Also restores the card chrome (scrollable
  dashboard column, card border/title ellipsis).

- **fix(gui_treedb): Tranger footers, counter and card breathing room.** The
  mobile footer rule reached the Rows cards but never the **Keys picker**: it
  was scoped to `TRANGER_KEYS_TABLE`, the div handed to Tabulator — which
  Tabulator turns INTO the `.tabulator` element (it adds the class), so
  `.TRANGER_KEYS_TABLE .tabulator` asked for a descendant of itself and matched
  nothing. Scoped to the wrapper (`TRANGER_KEYS_PICKER`) instead. The picker now
  also shows the **"Showing x-y of N rows"** counter, and that counter goes
  through the app's i18n in every paginated tranger table (new `showing rows`
  key, en/es) — Tabulator's built-in `paginationCounter: "rows"` is hardcoded
  English. Card content gets `p-2` of padding (the `.box` stays `p-0` so the
  header band runs edge to edge) and the table grows from a fixed 320px to
  `min(60vh, 560px)` — it follows the viewport but never lets one card eat a
  short screen. (The Live table devotes that height almost entirely to rows; a
  Rows table spends part of it on the header filters and the pager footer.
  Tabulator's `height` is the height of the WHOLE table, not of the rows area.)

- **fix(gui_treedb): Tranger cards read as separate objects.** In a view that is
  a *stack of tables* (grid lines and scrollbars everywhere) consecutive cards
  looked like one continuous table. Now: `mb-6` gutter (3rem, the top of Bulma's
  spacing scale), a much darker shadow **around** the card — via Bulma's own
  `--bulma-box-shadow` knob on the `.box`, all-round (offset 0 + positive
  spread) instead of a downward "elevation" one, with a hairline ring so it
  stays legible in dark mode — and a titled header band. The dashboard column
  gets `px-3`: it scrolls (`overflow-y:auto`, which forces `overflow-x` to
  `auto`), so a full-width card had no room for its lateral shadow and got it
  clipped at the edge.

- **feat(gui_treedb): Rows request options + per-column operator filters +
  responsive Keys picker in the Tranger browser.** The Keys picker is presented
  responsively — a **moveable, non-modal `C_YUI_WINDOW`** (drag / resize, no
  window manager: it is a helper of the view, not a dockable app window; mounted
  in the shell's popup layer so modals opened from it still stack on top) on
  desktop, and the shell's **adaptive modal sheet** on mobile (a window
  is awkward on a phone) — and persists while views are opened/closed. Each key
  row's
  **Rows** / **Live** button is colored (active) **only** while that view is
  open for the key, and clicking an active button **closes** that view (toggle).
  A key's **Rows** opens an options form with server-side match conditions
  forwarded to `open-iterator`: time range (`from_t`/`to_t`), rowid range
  (`from_rowid`/`to_rowid`) and user_flag masks (`user_flag_mask_set` /
  `user_flag_mask_notset`) — all optional, blank = the full key. The backend
  pre-filters the index, so the card's pagination reflects the filtered set.
  **Live** cards open directly (the realtime feed filters only by key). The
  free-text search box is replaced by **per-column header filters** that accept
  a leading comparison operator (`>200`, `<=5`, `=ok`, `!=err`) or a plain
  substring; they filter the **loaded page** client-side (labeled as such on the
  card). The open/closed set of key-views is **persisted per connection** (new
  `tranger_views` attr on `C_TREEDB_CONFIG`, localStorage): views are restored
  when the user returns to a topic (a deliberate close forgets a view; a topic
  switch / teardown keeps it), and the whole set is dropped when that connection
  is removed. Requires a backend with the `open-iterator` match-condition params
  (yunetas c_tranger, same release). New i18n keys for the options-form labels.
  (Backend counterpart: `feat(c_tranger): open-iterator accepts metadata match
  conditions`.)

- **feat(gui_agent): control-center link status in the shell + "reconnecting"
  feedback.** `c_app` now handles `EV_ON_OPEN_ERROR` (backend down / TLS / port,
  or a failed reconnect) — orthogonal to the session, so **no logout**; the link
  keeps retrying. A global connection dot (`type:"connection"` toolbar item)
  reflects the control-center link (green up / red down) — a different layer
  from per-node reachability, which keeps its per-tab glyph. Driven from
  `ac_on_open` (up) / `ac_on_close` / `ac_on_open_error` (down). In the pre-shell
  window (the first open after login has not landed, which left a blank page),
  the login screen returns with a non-destructive *"Cannot connect …
  Reconnecting…"* notice; `EV_ON_OPEN` then builds the shell. New i18n keys
  `reconnecting`, `backend connection` (en/es).

- **fix(gui_agent, gui_treedb): close the EV_LOGIN_REFRESHED gap in ST_LOGOUT.**
  A token refresh is only ever initiated from ST_LOGIN (NAK recovery), but its
  async result can resolve after a concurrent logout has moved the login FSM to
  ST_LOGOUT — a stale `EV_LOGIN_REFRESHED` success then raised *"Event NOT
  DEFINED in state"*. Both logins now handle it in ST_LOGOUT by discarding it
  (`ac_clear_session`, we are logged out on purpose). gui_agent also drops the
  dead `EV_DO_REFRESH` entry from ST_LOGOUT (its only sender, the NAK path,
  operates in ST_LOGIN); gui_treedb never had it. Mirrors the same fix in
  app A. gui_agent is the most exposed (single-link: it logs out on the 2nd
  NAK while the 1st refresh may still be in flight).

- **fix(gui_treedb): clear the refresh timer on session end.**
  `ac_login_denied` / `ac_logout_done` now `clear_timeout(gobj_timer)` so the
  refresh timer armed at login does not survive into ST_LOGOUT and fire a
  stray `EV_TIMEOUT` there (*"Event NOT DEFINED in state"*). gui_agent already
  did this; gui_treedb was the odd one out. Mirrors the app A fix.

- **feat(gui_treedb): Live records card in C_TRANGER_VIEW (realtime).** The
  keys picker's **Live** action (previously disabled) now opens a streaming
  card: it arms a backend realtime feed (`open-rt {rt_id, topic_name, key}`)
  and subscribes to `EV_TRANGER_RECORD_ADDED` filtered by `{topic_name, key}`
  over the ievent gate. New appends **prepend** (newest on top) into a rolling
  Tabulator capped at 500 rows; columns are seeded from the first record (the
  feed loads no history — pair a Rows card for history). The head search
  filters the buffer, Clear empties it, and closing the card unsubscribes and
  `close-rt`s the feed. `EV_TRANGER_RECORD_ADDED` is declared `EVF_PUBLIC_EVENT`
  in the gclass and routed to matching cards by `ac_tranger_record_added`. A
  green dot marks live cards; one card per (key, mode). Needs a backend with
  the c_tranger `open-rt`/`close-rt` commands and `EV_TRANGER_RECORD_ADDED`
  made public (SDK Phase C). Adds the `clear` / `waiting for records` locale
  keys (en + es).

- **fix(gui_treedb): the Developer window docks on minimize.** gui_treedb
  registered `C_YUI_WINDOW` but never `C_YUI_WINDOW_MANAGER` nor created the
  `__window_manager__` service, so `yui_dev.js` opened the monitor with
  `manager: null` and minimizing shaded it in place (an empty floating
  rectangle) instead of rolling it to a dock. Mirror gui_agent: register the
  manager and create the `__window_manager__` service (`dock_mode:
  "responsive"`, floating bottom-left on desktop, an inline taskbar in the
  shell's `bottom-sub` zone on mobile). Also import `gobj_create_service`
  (was missing — a latent `ReferenceError` esbuild does not flag).

- **feat(gui_treedb): C_TRANGER_VIEW becomes a card-dashboard control panel
  with Tabulator-native cursor pagination.** Replaces the earlier flat table
  (one-shot `open-list return_data=1 from_rowid=-N` + "Load more ×4" that
  re-read a growing snapshot) with a dashboard over the c_tranger command
  surface (needs a backend with `list-keys` / `open-iterator` / `get-page` /
  `close-iterator`):
    - selecting a topic issues `list-keys` (kept for the picker); the toolbar
      **Keys** button opens a modal sheet with a Tabulator of the topic's
      keys — sortable (default by record count desc), header-filtered — each
      row offering **Rows** (and a disabled **Live**, backend Phase C);
    - picking Rows adds a **card** to a vertical dashboard. Each card is a
      records Tabulator driven by Tabulator's **native remote pagination**:
      `open-iterator` builds the per-key row index and Tabulator's
      `ajaxRequestFunc` pulls each page via `get-page`, bridged to the async
      `gobj_command` answer by a per-request Promise. First/Prev/Next/Last,
      the page-size selector and the row counter are Tabulator's own;
    - columns are auto-generated from the records (metadata `t`/`rowid`
      first; the full record kept hidden for the row-click JSON dialog).
      Each card has a head **search** that filters the loaded page and
      **persists across page changes** (re-applied on Tabulator's
      `dataLoaded`), plus Refresh and Close (icon+label on desktop,
      icon-only on mobile);
    - the iterator is closed (`close-iterator`) on card/topic change and on
      stop. `iterator_id` carries a per-view random token so it never
      collides with an iterator a previous session leaked on the backend
      (which returned the wrong key's data — "already open" reuse).
  Correlation rides `__md_command__` (a command's params are NOT echoed —
  only `__md_command__` round-trips as `command_stack[].kw`), so `get-page`
  answers resolve the right Promise and `list-keys` the right topic. The keys
  picker redraws on `tableBuilt` (measure against the modal box, not the
  full-width layer). Adds the `keys` / `rows` / `live` / `actions` / `views`
  / `close` / `open a key view` / `realtime coming soon` (+ earlier `no keys`
  etc.) locale keys (en + es).
  Known limitations (backend follow-ups): (1) a SPA iterator is not tied to
  the ievent session, so an unclean disconnect (tab closed, network drop)
  leaks it until the C_TRANGER yuno's own destroy — the view closes
  diligently on every transition and the per-view token neutralises the
  collision; (2) the head search is client-side over the loaded page —
  whole-key content search would need a server scan (the C_TRANGER yuno is
  single-threaded), deferred; metadata filters (time range) are the cheap
  path when needed. Live realtime awaits `EVF_PUBLIC_EVENT` on
  `EV_TRANGER_RECORD_ADDED` (backend Phase C).

- **feat(gui_treedb): per-yuno service discovery, explicit connection
  lifecycle + C_TRANGER records browser.** Each Settings connection is the
  `C_IEVENT_CLI` entry to ONE yuno — its public wss url + remote role +
  service (the wss API offers no cross-yuno listing, so there is no agent
  scan and no `TreeDBs` column). Lifecycle is explicit: transports open only
  from the row's connect/disconnect button (persisted `enabled` intent) —
  editing a row's coordinates DISABLES it until reconnected, so typing in
  the table never auto-connects — and deleting a row asks for confirmation
  (shell yes/no dialog). On the first connect of a never-scanned connection
  `C_TREEDB_LINKS` discovers the yuno's `C_NODE` / `C_TRANGER` services
  automatically (one `services` command to `__yuno__`) and persists the
  WHOLE found list in the connection (`services`, each with a `selected`
  flag); the row's refresh button re-runs the discovery preserving the
  selection, and failures are reported above the table, never swallowed.
  The services render as Tabulator dataTree sub-rows whose checkbox edits
  `selected`; only selected services are offered in the workspace pickers
  (Topics: `C_NODE` + `C_TRANGER`; Graphs: `C_NODE` only) and open as tabs:
    - `C_NODE` → the treedb editors, as before;
    - `C_TRANGER` → the new read-only `C_TRANGER_VIEW` (Topics workspace
      only): topic tabs + records table (one-shot `open-list return_data=1
      from_rowid=-N`, needs a backend ≥ the yunetas release restoring the
      c_tranger read commands), generic columns derived from the records,
      full record JSON in the shell dialog, Refresh / Load-more (no polling).
  The union of every connection's SELECTED services is advertised in the
  identity_card's `required_services` (a selection change reopens the
  connection to re-send the card); `C_IEVENT_SRV`/`C_AUTHZ` on the backend
  still govern each command — rejections surface in the Settings error
  panel / view banner, nothing fails silently. The manual `treedbs` field is
  gone (discovery replaces it) and `C_TREEDB_PROXY` — the cross-yuno
  `command-yuno` wrapper of the earlier agent-scan design — was removed with
  it (every discovered service lives in the connected yuno and is addressed
  directly). gobj-ui gains the `yi-plug` / `yi-plug-slash` mask icons for
  the connect button. Connections persisted by the earlier design come back
  disabled (no `enabled` flag) with their services re-discovered on the
  next connect. Deleting a connection removes it in `C_TREEDB_CONFIG` and
  reloads the Settings table via `setData` — NOT Tabulator's `row.delete()`,
  which crashes in `styleRow` ("classList undefined") when the deleted row
  is a dataTree PARENT (a connection with service sub-rows) and then
  re-fires on every resize/redraw observer tick.

- **feat(gui_treedb): row search in C_TRANGER_VIEW.** The toolbar gains a
  search box that live-filters the records ALREADY loaded in the table
  (client-side Tabulator `setFilter` over a per-row haystack — formatted
  time + rowid + the full record JSON, so hidden fields match too). It is a
  case-insensitive substring match, remembered per topic, that never hits
  the backend (grow the window with "Load more" first if a match is outside
  the loaded page); the ✕ clears it, and the record-count line shows the
  matching/total split while a filter is active.

- **style(gui_treedb): default-size C_TRANGER_VIEW topic tabs + toolbar
  buttons** — dropped Bulma `is-small` from the `TRANGER_TOPICS` tabs and
  the Refresh / Load-more buttons (too small to read/tap).

- **chore: untracked the `gui_agent` / `gui_treedb` `deploy-com.sh`
  scripts** — local operator tooling carrying deploy node names; the files
  stay on disk, git-ignored from now on.

- **chore(gui_treedb): dropped the dead `ytable.css` import** — a v1-era
  leftover; nothing in gui_treedb (or the gobj-ui gclasses it hosts) uses its
  classes, and gobj-ui 3.0.0 removed the file with the rest of the legacy
  GClass GUI stack (both SPAs verified building green against 3.0.0).

## 0.4.0 — 2026-07-11

Rides gobj-ui **2.6.0**: the treedb gclasses and `C_YUI_WINDOW` moved to the
shell confirm/notification helpers, so both SPAs stop bundling the legacy
`c_yui_main.js` stack (see gobj-ui's CHANGELOG).

- **fix(gui_agent, gui_treedb): `yuno_version` derives from `package.json`.**
  The 0.3.0 release bumped `package.json` but not the hand-written
  `yuno_version` const in each `main.js`, so the yuno identity still said
  0.2.0 (the About dialogs were unaffected — they already read
  `pkg.version`). Both `main.js` now import `pkg.version` — one source, the
  mismatch class is gone. `npm version x.y.z --no-git-tag-version` is the
  whole bump now (gui_treedb README updated).

- **feat(gui_treedb): the treedb confirm dialogs are translated.** gobj-ui
  2.6.0 migrated the treedb gclasses to the shell confirm helpers, which keep
  the historical i18n keys — added `yes` / `no` / `accept` / `are you sure` /
  `please select some row` to both locales (validate-locales green, 67 keys),
  so the delete-row and select-something dialogs render in Spanish too. The
  dirty-guard sentence ("All changes will be lost…") stays untranslated: its
  canonical key is a capitalized sentence, which the locale convention
  (ASCII lower-case keys) rejects — same behavior as before.

- **fix(gui_treedb): the connection picker tab is translated on initial
  render.** `refresh_language(document.body)` after `yui_shell_set_submenu`
  (the submenu is rebuilt after the startup translate pass), so the picker
  tab shows the localized label immediately instead of the raw key until
  the first language toggle.

- **chore(deps): `vanilla-jsoneditor` → `^3.12.0`** in gui_treedb (lockstep
  with gobj-ui 2.3.1, whose `C_YUI_FORM` moved to the `createJSONEditor`
  factory, absent from 0.23.x). **gui_agent dropped the dependency
  entirely** — the developer window no longer uses the JSON editor and no
  gobj-ui component gui_agent imports pulls it (build green without it).

- **fix(gui_treedb): the ES/EN toggle now translates the app chrome.** The
  language switch mechanism worked (it flips i18next + `refresh_language`),
  but `en.js`/`es.js` only carried login/auth keys — so the nav rail
  (`topics`/`graphs`/`settings`/`connections`), the connection picker and
  Settings showed the raw English keys in both languages. Added the
  app-chrome keys (nav, picker, settings, common toolbar labels) to both
  locales (`validate-locales` green, 62 keys). Treedb SCHEMA column headers
  stay in their schema language on purpose — gui_treedb browses arbitrary
  treedbs and must not bake any one backend's vocabulary; the `col_label`
  cascade falls back to the schema header. One `t()` key was lowercased to
  satisfy the ASCII/lower-case key convention (`c_treedb_settings.js`).

- **style(gui_agent): dropped the top-sub tab-strip margin override** — the
  `.yui-zone-top-sub .yui-nav-tabs.tabs` fix moved into the shared shell CSS
  (gobj-ui), so the redundant app-level copy is gone.


## 0.3.0 — 2026-07-08

- **gui_agent: account menu order now matches gui_treedb** — Developer
  (dev-window toggle) first, then About, then Sign out. Was About before
  Developer.

- **gui_agent + gui_treedb: mobile primary menu matches the desktop rail.**
  Via gobj-ui 2.2.6: the bottom icon-bar's active/selected item now uses a
  solid `--bulma-link` background with white text (was low-contrast blue text
  on a faint blue tint).

## 2026-07-08 — shipped with SDK 7.7.2

- **fix(gui_agent): Terminal screen survives the refresh too.** On re-attach
  the live PTY repaints nothing (the prompt was printed to the previous page),
  so the tab landed "Connected" on a blank xterm. The view now serializes its
  screen (`@xterm/addon-serialize`, last 200 scrollback lines) to
  `sessionStorage` on `pagehide` and writes it back (one-shot, after a
  `term.reset()` so a bfcache resume doesn't double-paint) on the re-attach's
  `EV_TTY_OPEN` — F5 restores prompt and recent output exactly as they were.

- **fix(gui_agent): stable Terminal console name — a page refresh no longer
  leaks a PTY per reload until the agent's `max_consoles`.** The console name
  was random per open (`tty_<node>_<rand>`), and a refresh never sends
  `close-console`; behind the controlcenter cascade the agent cannot see the
  browser disconnect either (the console's route is the controlcenter↔agent
  channel, which stays up), so every F5 forked a new bash on the node. The
  name is now STABLE per tab+node (`console_name_for`: per-tab id persisted in
  `sessionStorage`), so a refresh re-opens the SAME console and an upgraded
  agent (> 7.7.1) re-attaches to the live PTY — the shell session survives F5.
  `open_console` no longer closes-before-opening (same name = re-attach; it
  still closes a previous console under a *different* name). Against an older
  agent, whose answer is `-1 "Console already open"` and whose tty stream
  still routes to the dead requester channel, the tab falls back to per-open
  random names (the old behavior) after closing the stale console.

- **feat(gui_agent): mobile key bar for the Terminal.** A phone's soft keyboard
  has no Esc / Tab / Ctrl / arrow / Home-End keys, so on mobile the xterm PTY
  console couldn't complete (Tab), walk history (↑ ↓), edit the line (← →) or
  interrupt (^C) — desktop was fine (physical keys reach `onData`).
  `c_agent_tty.js` now shows a two-row accessory bar (mobile-only via
  `is-hidden-tablet`) at the TOP of the card, under the toolbar: symbols row
  **^C | / - _ Home End Paste** over keys row **Kbd Esc Tab Ctrl ← ↑ ↓ → ↵**,
  each key injecting the exact escape/control bytes through the same
  `send_keys` path (Enter ↵ is double-width with an enlarged glyph — scaled
  via transform so the row height stays uniform; arrows render at 1.15rem).
  **Ctrl** is a sticky modifier (arm → next key from bar or soft keyboard
  becomes its control byte). **Kbd** toggles the browser soft keyboard, which
  is OPT-IN: the xterm textarea gets `inputmode="none"`, so tapping the
  terminal focuses without summoning the keyboard and the whole screen stays
  for output; a tablet rotated across the Bulma breakpoint (bar hidden)
  restores normal input mode so the keyboard is never unreachable. **Paste**
  reads the clipboard (user gesture + permission; ✗ flash on denial) into the
  PTY via `term.paste()`. Buttons emit on `pointerdown` + `preventDefault` so
  the xterm keeps focus. The viewport meta declares
  `interactive-widget=resizes-content` so the on-screen keyboard shrinks the
  layout viewport and the terminal reflows above it.
- **fix(gui_agent): the Terminal refits on every host resize — CLIENT-ONLY.**
  The xterm was fit once at open and frozen: resizing the browser window or
  the devtools pane clipped the bottom rows (the prompt) out of view — xterm's
  scroll moves its buffer, not the DOM, so the input line was unreachable. A
  `ResizeObserver` on the host refits (debounced to one fit per frame, skipped
  while hidden) on every change: devtools/window resize, soft keyboard
  open/close, rotation. After the refit the viewport re-pins to the prompt if
  it was following the bottom. The node PTY geometry stays FROZEN at
  `open-console` — same contract as a native terminal running ycommand; an
  earlier `resize-console`/`EV_RESIZE_TTY`/SIGWINCH path (SDK + client) was
  built and then removed the same cycle ("remove resizing c_pty") in favour of
  this browser-only fix.
- **feat(gui_agent): touch scrolling for the Terminal (mobile).** xterm has no
  touch scrolling of its own — touches land on `.xterm-screen` (the canvas)
  whose scrollable `.xterm-viewport` is a SIBLING, not an ancestor, so a
  finger drag scrolled nothing and chained up to the page (Android Chrome
  turned it into pull-to-refresh). `tty_touch_scroll.js` owns the drag:
  `preventDefault` + `term.scrollLines()` with natural direction, accumulating
  sub-row deltas; `overscroll-behavior:contain` on the host stops chaining
  from the scrollbar path too. The native Android long-press menu
  (Translate/Cut/…, a `contextmenu` aimed at xterm's hidden textarea) is
  suppressed while a touch is in flight — an earlier long-press
  word-selection + Copy/Paste bubble (`tty_touch_select.js`) fought that
  native UI and was removed the same cycle; mobile paste is the key bar's
  Paste key, and desktop selection/right-click stay native.
- **fix(gui_agent): Commands console input row on top.** `CONSOLE_INPUT_ROW`
  (+ its typing hint) moved from the card bottom to the top, above the status
  row and the response; the help/history popovers dropped `is-up` and open
  downward.
- **feat(gui_agent): smart Commands history.** History entries are DEDUPED
  `{cmd, count, last}` (MRU first): a re-run bumps the counter and moves the
  entry to the front, so ↑/↓ recall never repeats; the legacy plain-string
  persisted format is normalized on load (duplicates collapse into counts).
  The history popover gains a **Recent/Frequent** sort header (persisted in
  the browser, `console_hist_sort`) and each row shows the command, its ×N
  use counter, a **+** button that preloads
  `add-shortkey key= command="<cmd>"` with the caret on `key=` (the existing
  local command creates the shortkey — no new dialog) and a **✕** button that
  deletes the entry from the persisted history in place.
- **feat(gui_treedb): "About" dialog in the account menu.** A new About entry
  (account dropdown, between Developer and Sign out) opens the standardized
  adaptive dialog (desktop X top-right / mobile back sheet) with a product
  card: the TreeDB mark, `TreeDB Console` + `version · deployment tenant`, a
  one-line description and a Documentation link to `doc.yuneta.io`.
  Self-contained in `C_TREEDB_APP` (`EV_OPEN_ABOUT` → `yui_shell_show_modal`,
  idempotent toggle) — no view gclass, mirroring gui_agent's About. The account
  menu's `developer` / `logout` labels are now translated too (they fell
  through to lower-case English before).
- **fix(gui_treedb): the transport rebind now really mounts the fresh view
  (editing `treedbs` left a blank/crashed tab).** The treedb views remove
  their own `$container` from the DOM in `mt_destroy`, so
  `rebind_hosted_view`'s `replaceChild` — which captured only the old node —
  found `parentNode === null` after destroying the old view and silently
  never inserted the new container; the fresh view then built its Tabulators
  against elements outside the document ("Tabulator Creation Error - no
  element found" + uncaught `externalEvents is null`). The rebind now
  remembers the parent and position BEFORE destroying and inserts the new
  container even when the old one already detached itself. (Root cause pair
  in the frameworks: gobj-js 7.7.2 stops the `send_iev` TypeError burst on
  the same reopen; gobj-ui 2.2.5 attaches topic Tabulators by element.)
- **fix(gui_agent): dedupe i18next in vite config.** gui_agent's
  `vite.config.js` had the `preserveSymlinks` aliases but no
  `resolve.dedupe`, so the vendored gobj-ui's own `node_modules/i18next`
  bundled as a SECOND instance — module-level `t()` in gobj-ui views ran on
  an uninitialized i18next and rendered blank (the recorded footgun).
  Replicated gui_treedb's dedupe list.
- **fix(gui_agent): a typed `list-agents` now renders in the Commands
  console.** The answer filter dropped EVERY `list-agents` answer (meant to
  hide the Nodes picker's fetch), so an operator typing `list-agents` never
  saw the result and the "running…" placeholder stuck. Only unmarked
  answers (no `console_seq`/`console_node` echoed in `__md_iev__`) are
  swallowed now; a typed one carries this panel's markers and renders.
- **fix(gui_agent): a transient `write-tty` failure no longer orphans the
  remote bash.** Any `result<0` answer tagged `tty` cleared `console_name`
  and marked the session Failed — so after a per-keystroke `write-tty`
  error, Reconnect's best-effort `close-console` (which needs the name) was
  skipped and the node-side PTY leaked. A failed `write-tty` now only
  prints a transient error line in the terminal; only a failed
  `open-console` stays fatal. A genuinely dead console is still cleaned via
  the agent's `EV_TTY_CLOSE`.
- **fix(gui_treedb): `C_TREEDB_VIEW` subscribes in `mt_start`, symmetric
  with `mt_stop`.** The `EV_ROUTE_CHANGED` (shell) and `EV_ON_OPEN`
  (`treedb_links`) subscriptions lived in `mt_create` while the
  unsubscribes were in `mt_stop`, so a stop+start cycle would lose both —
  hardening the just-landed transport-rebind wiring. The shell broadcasts
  `EV_ROUTE_CHANGED` only after `gobj_start`, so behavior is unchanged.
- **fix(gui_treedb): a mounted treedb tab no longer strands a destroyed
  transport after a connection reopen.** `C_TREEDB_LINKS` RECREATES a
  connection's `C_IEVENT_CLI` on a token-refresh reopen (NAK → silent refresh
  → `treedb_links_reopen`) and on a coords edit in Settings — but a mounted
  `C_TREEDB_VIEW` resolved the transport once in `mt_create` and baked it into
  the hosted view's `gobj_remote_yuno` (plus its `EV_TREEDB_NODE_*`
  subscriptions), so after a SUCCESSFUL recovery the tab looked connected but
  its `descs`/`nodes` went to a destroyed gobj forever (until close+reopen or
  F5). The wrapper now also subscribes to `treedb_links`' `EV_ON_OPEN`: when
  ITS connection reaches session on a DIFFERENT transport gobj than the hosted
  view holds, it rebuilds the hosted service in place against the new iev
  (deferred out of the publish; container swapped in the mounted DOM keeping
  the shell's show/hide state; URL-selected topic/mode re-applied). A plain WS
  reconnect (same gobj) is ignored, as before. This also heals a tab created
  before its transport existed ("Backend not connected" placeholder).
- **chore(gui_treedb): purge unused `public/` boilerplate (~1.2 MB → 8 KB).**
  Nothing in the app referenced the HTML5-boilerplate leftovers (`404.html`,
  `browserconfig.xml`, `robots.txt`, `humans.txt`, `publi_page/`), the old
  yuneta-Y brand set (`yuneta-y-*`, `logo*`, `tile*`, `icon.png`,
  `artgins-logo.png`, `yuneta-label.*`), the webix-era `images/` icons,
  `fonts/` (3 TTFs) or `icons/icons.js` — all removed. `public/` now matches
  gui_agent's baseline: `treedb-mark.svg` + `site.webmanifest` + a
  `favicon.ico` regenerated from `treedb-mark.svg` (real multi-size ICO
  16/32/48 — the old file was a yuneta-Y PNG renamed `.ico`). Also dropped
  `src/logos_svg.js` (inline old-brand SVGs, imported by nothing; bundle
  hash unchanged).
- **fix(gui_treedb): Settings table vanished after revisiting the page.**
  Settings is a `lazy_destroy` route, but `C_TREEDB_SETTINGS.mt_destroy`
  never removed its `$container` from the stage, so each visit leaked a
  hidden copy holding the fixed `#treedb_settings_table` div; the next
  visit's Tabulator, attached by `#id` selector, built its table inside
  the stale hidden container and the visible page showed no table.
  `mt_destroy` now removes the container (matching gui_agent's views) and
  Tabulator attaches to the element found inside OUR `$container`, immune
  to duplicate ids. (gobj-ui 2.2.2 also removes the container shell-side
  on `lazy_destroy` — cause-level fix.)
- **New TreeDB logo + branded loading splash (gui_treedb, gui_agent).** The
  gui_treedb login/favicon dropped the generic yuneta-Y mark for a purpose-made
  `treedb-mark.svg` — a node-link graph (four nodes, teal tile) that reads as a
  TreeDB. Both apps' pre-shell "loading" screen (was a plain — and for gui_treedb,
  garish red-on-lilac — text banner) is now a full-screen branded splash: the app
  mark, its name, and a spinner on the brand gradient (teal for TreeDB, blue for
  Agent Console), so the first paint already matches the login and the hand-off is
  seamless. Reduced-motion friendly; `main.js` still removes it on ready.
- **Redesigned login screen for gui_agent and gui_treedb (like app A).**
  Both pre-shell logins were a plain centered Bulma box on a flat gradient. They
  now use the same polished split-card design as app A's login: a brand-tinted
  welcome panel (mark + wordmark + a one-line pitch + three feature bullets) beside
  the sign-in form, animated ambient background orbs, a gradient CTA, a password
  reveal, theme + language quick toggles, and a version footer — collapsing to
  form-only below 900px, theme-aware (light/dark), and reduced-motion friendly.
  Each keeps its own palette and copy: gui_agent = Agent Console (indigo/blue),
  gui_treedb = TreeDB GUI (teal). New `login.js` + `login.css` per app (imported
  in `main.js`); new i18n keys added to both locales (EN + ES). The BFF login
  contract is unchanged (`on_submit({username, password})`; the controller still
  exposes `set_busy` / `set_error` / `unmount`).


- **chore: initial snapshot.** Extracted from `yunetas/yunos/js` at yunetas
  **7.6.8**. History was not carried over (it remains in the yunetas repo); the
  layout, `package.json` files and `file:` dependencies are unchanged, so the
  yunetas superproject keeps building the JS yunos exactly as before with this
  directory now a submodule.

### gui_agent (7.6.8 cycle)

- **Four-workspace refactor.** The primary rail is now **Commands ·
  Statistics · Terminal · Settings**, and the three per-node workspaces share
  one pattern: a fixed node-picker tab (`C_NODES`) plus one closable, dynamic
  tab per selected node (red when the node drops). Node selection is kept
  **per workspace** in `C_AGENT_CONFIG` (a legacy flat `selected_nodes` list is
  migrated under `commands`). The `C_APP` tabs controller is generalized over a
  `WORKSPACES` table (routes `/​<ws>/nodes` and `/​<ws>/node/<id>`, F5 restore
  per workspace).
  - **Commands** and **Statistics** list only agents **≥ 7.7.0** (the
    controlcenter command/stats capability marker); `C_NODES` filters the
    `list-agents` result by version. `C_AGENT_STATS` is now pinned to one node
    (its internal node selector removed) and disambiguates answers by
    `console_purpose="stats"` + `console_node`, so several stats tabs and the
    Console coexist on the one link.
  - **Terminal** (new, `C_AGENT_TTY`): an interactive **xterm.js** console to a
    node over the shared `agent_link` — `open-console`/`close-console` AND
    keystrokes all via `command-agent` (`cmd2agent="write-tty"`), which matches
    the node by UUID *or* hostname; `EV_TTY_DATA` (re-published by
    `C_AGENT_LINK`) for output. The control center's direct `write-tty` matches
    only the UUID and drops the socket on a miss, so it is avoided. Each tab owns a globally-unique console name and
    filters `EV_TTY_*` by it. Served by both `yuno_agent` and `yuno_agent22`, so
    every agent version is listed (no version gate). PTY geometry is fixed at
    open (no runtime resize on the agent side); **Reconnect** opens a fresh
    console at the current size. A failed `open-console` (e.g. the user lacks
    the privileged `open-console` authz) is shown in the terminal instead of
    hanging on "Connecting…", and a shell `exit` closes the tab (deselects the
    node). (Terminal access is role-gated: it needs an admin role; a plain
    "User" role gets "No permission".)
  - **Settings** promoted to a primary item (Preferences + About); the avatar
    menu trimmed to Settings / Developer / Sign out.
- Multi-agent Console: one top-sub tab per selected node; F5 restores the exact
  open node from the route subpath.
- Command helper: per-node `help` cache → Tab completion (name + parameters),
  live signature/description hint, and a "?" popover of available commands.
- Up/Down recall shell-style **command history**, global to all nodes
  (persisted in the browser); a history popover lists recent commands. No
  polling.
- **Command shortkeys** (ycli parity): the first token of a console command is
  looked up in a persistent `{key: template}` dict; a match expands to the
  template with `$1 $2 …` replaced by the following positional args (quote-
  aware). Seeded with ycli's default set (`s`, `ss`, `r`, `tt`, `error`);
  global to all nodes. History recalls what was typed (the shortkey).
  Managed from **Preferences** (a list with per-row remove + an add form) and,
  for power users, the local `shortkeys` / `add-shortkey` / `remove-shortkey`
  commands typed in the console (handled client-side, never sent to the agent).
  Kept off the console input row so the command input stays full-width on
  mobile.
- Answers sent via the shared `agent_link` service (inter-yuno contract) so the
  agent's real asynchronous answer routes back; table answers on Tabulator, a
  `display_mode` toggle (table vs raw JSON), error-only comment line. A copy
  button on the status line copies the raw-text response (`CONSOLE_RESPONSE_TEXT`)
  to the clipboard — disabled for table/empty answers, flashes a check on success.
- Mobile & theme: clear (✕) as its own button, icon-only Execute, full-width
  popovers, a terminal (`>_`) icon for the Console nav + Execute, dark-mode
  panes. Silent session recovery after a sleep/reconnect NAK.
- **Remember the active tab per workspace.** The node tab you are on is now
  persisted per workspace (`C_AGENT_CONFIG.active_tabs`), so switching away and
  back — or a fresh load / login — restores that tab instead of dropping you on
  the nodes picker. Each workspace's rail item now lands on its node home
  (`submenu.default = /<ws>/node`) and `workspace_first_route` prefers the
  saved tab (falling back to the first open node, then the picker). The picker
  stays one click away as tab 0.
- **Statistics refactor — tree picker + per-yuno cards.** The Statistics
  workspace no longer picks a node and drills into a yuno via a dropdown.
  Instead its picker is a **tree** (`C_STATS_NODES`): each node (agent ≥ 7.7.0,
  `list-agents`) expands to its running **yunos** as sub-rows (`list-yunos` per
  node), and a checkbox on a yuno row selects it. Each selected yuno opens its
  own tab (`C_AGENT_STATS`, refactored) rendering that yuno's `SDF_RSTATS`
  counters as **one card** (role^name header + node + a stat/value table).
  Selection is a yuno keyed by a composite id `node<US>yuno_id`, so the tab +
  reload machinery is reused. Integer counters get fixed "." grouping (no
  `Intl`/`navigator.language`). No polling — the tree loads on open / Refresh,
  a card on selection / Refresh.
  - **Cards layout setting.** A **Settings → Preferences** toggle ("Statistics
    cards", `stats_layout` persisted) chooses between **one tab holding all
    cards** (default) and **a tab per yuno**. In single mode `C_AGENT_STATS`
    (all-mode) renders a card per selected yuno and tracks the tree's selection
    live; `C_APP` swaps the Statistics tabs on the setting change.
  - **Auto-refresh (a sanctioned polling exception).** The stats cards now
    auto-refresh on a timer — default **2 s**, set in **Settings** ("Auto-refresh
    stats": Off / 1 / 2 / 5 / 10 / 30 s, `stats_refresh`). This is a deliberate,
    opt-in exception to Yuneta's no-polling rule (RSTATS has no push path). Kept
    tight: `C_AGENT_STATS` polls only the current card targets, only while the
    tab is **visible** (a MutationObserver disarms it when hidden and refreshes
    on show), and only while the link is up. A counter whose value **changed**
    since the previous refresh is accented (amber/bold, `.stats-changed`) for
    that one cycle and reverts when it settles — no animation.
- **Nodes table sorted by version by default.** The node picker now opens
  sorted by agent version descending (highest on top), with a numeric dotted
  sorter so `7.10.0` ranks above `7.9.0` (not a plain string sort).
- **Dark-theme tree toggle.** Tabulator hardcodes the tree expand/collapse
  control (the `+`/`-` box) to a `#333` border and `#333` strokes on a
  near-black wash — invisible on a dark background. A `[data-theme=dark]`
  override in `app.css` repaints the border, hover wash and `+`/`-` strokes to
  full contrast so the Stats/Nodes tree toggle reads clearly.
- **Per-node connection status on the tabs.** The single global toolbar
  connection dot made no sense once the console went multi-node, so it is
  removed (`app_config` no longer declares a `connection` item). Instead each
  node tab carries a small status **circle** (the same look as the old global
  dot, one per tab) — green when the node is in the live `list-agents` set, red
  when it dropped — across all three per-node workspaces. The console panel
  keeps its own per-panel status line.
- **Terminal — font size + mobile-legible toolbar.** The default xterm font
  size (19 px, clamped 8–28) is a browser-persisted preference set in
  **Settings → Preferences** ("Terminal font size", a −/+ stepper); every
  Terminal tab seeds from it when it (re)opens. The toolbar A− / A+ buttons
  (`yi-magnifying-glass-minus`/`-plus`) nudge ONLY that tab's live size — a
  temporary, per-terminal change that is not persisted, so reopening the tab
  returns to the default. Reconnect now carries an icon (`yi-arrows-rotate`)
  with its label hidden on mobile so the toolbar stays legible when narrow —
  the new house rule: row buttons carry an icon and go icon-only on mobile.
  Selecting a Terminal tab now moves keyboard focus straight to the xterm (a
  `MutationObserver` on the view's `is-hidden` flip), so you can type without
  clicking first.
- **Fixes.**
  - **Commands — focus the input on tab select.** Selecting a Commands tab now
    moves keyboard focus straight to `CONSOLE_INPUT` (a `MutationObserver` on
    the view's `is-hidden` flip), so you can type without clicking first — same
    mechanism as the Terminal xterm focus.
  - **Commands — visible "running…" feedback.** Sending a command now paints
    a `running…` placeholder in the response pane until the answer arrives,
    instead of blanking it with no indication (the old `…` was written to the
    error-only comment line and immediately hidden). Cleared when the answer
    renders, and on a link drop / NAK so it can't hang after a disconnect; a
    valid last answer is left in place across an idle disconnect.
  - **Commands — no rapid-command race.** Each console command now carries a
    per-panel monotonic `console_seq` in `__md_iev__`; on answer, a reply whose
    seq is not the latest is dropped, so typing a slow command then a fast one
    no longer lets the slow one's late answer overwrite the fast one's result.
    A local command (`shortkeys`, …) bumps the seq too, so an in-flight remote
    answer can't clobber its output.
  - **Tab liveness on link drop.** `C_APP` now subscribes to the shared
    link's `EV_ON_CLOSE`: when the control-center socket drops (a plain close,
    not an identity NAK), the live-node set is blanked and the workspace tabs
    repaint red (disconnected) instead of showing a stale "connected" state
    until the link returns. `ac_on_open` re-seeds the set on reconnect, so
    tabs recover automatically (matches what `C_NODES` already showed).
  - **Terminal — no more orphaned PTYs.** Reconnect now closes the previous
    console before opening a fresh one, so a node no longer accumulates a live
    `bash` per reconnect. The best-effort `close-console` is tagged
    `console_purpose="tty_close"` so its (possibly failing) ack never disturbs
    the newly-opened tab.
  - **Terminal — no cross-tab false failures.** `write-tty` now carries
    `console_node`, so a failed keystroke on one node's tab no longer clears
    every open Terminal tab and flashes "Failed".
  - **Commands — a background `help`-cache fetch no longer leaks into the
    panel.** A failed dispatch ack for the completion-cache `help` (which the
    user never typed) is swallowed instead of rendered as an error.
  - **Statistics — no stale counters.** Stats answers are disambiguated by
    `console_yuno`, so a quick yuno-selector switch can't let a late answer for
    the previous yuno overwrite the current table.
  - **Login — no silent error paths.** The `/auth/refresh` and `/auth/logout`
    network-failure catches now `log_error` (matching `/auth/login`).
  - **i18n — `fallbackLng: "en"`.** A key missing in `es` now renders the
    English string instead of the raw key.

_(Full per-yuno detail lives in `gui_agent/README.md`.)_

### gui_treedb

- **Rebuilt on the gobj-ui V2 declarative shell (C_YUI_SHELL/NAV), multi-backend
  (0.2.0).** Migrated off the legacy GClass GUI stack (C_YUI_MAIN/ROUTING) onto
  the V2 shell, and generalized from a single hardwired backend to browsing
  treedbs on MULTIPLE user-configured backends on other hosts. The SPA
  authenticates once at the co-located auth_bff (BFF cookie) and forwards the
  access_token in each C_IEVENT_CLI identity_card to the (possibly remote)
  treedb backends — see the opt-in `POST /auth/token` endpoint in yunetas
  `c_auth_bff.c` and `YUNO_AUTH.md §2.2`. New gclasses: C_TREEDB_APP (root),
  C_TREEDB_CONFIG (connections + selection in localStorage), C_TREEDB_LINKS
  (one C_IEVENT_CLI per connection, jwt forwarded), C_TREEDB_LOGIN, C_TREEDB_PICKER
  (treedb selection), C_TREEDB_SETTINGS (editable Tabulator connection editor),
  C_TREEDB_VIEW (hosts C_YUI_TREEDB_TOPICS/GRAPH as a named service so command
  answers route back). CSP broadened to `wss:`/`https:` for runtime-configured
  backends. Verified end-to-end against db_history on app A's node.
  KEY: the identity_card must advertise the treedbs in `required_services` or the
  backend authz gate silently drops the `descs`. See `gui_treedb/README`.
- **F5 / reconnect restores the open treedb tab.** The per-workspace treedb tabs
  are only built once their backend is CONNECTED, so on a reload (or a slow
  reconnect) the hash `/​<ws>/db/<sel>` first resolves to its ancestor and the
  shell shows the connection picker. `C_TREEDB_APP` now re-navigates to the tab
  named in the URL as soon as `EV_ON_OPEN` rebuilds it (`restore_tab_from_url`),
  so a refresh lands back on the treedb the operator was on instead of the
  connection manager.
- **Fixed blank treedb column headers + duplicated singletons (Vite dedupe).**
  Every table column rendered with an empty title (Tabulator's `&nbsp;`
  placeholder) and "0 undefined" in the footer. Root cause: with
  `preserveSymlinks:true`, `gobj-ui` (a symlinked `file:` dep) ships its own
  `node_modules` copy of every shared lib, so without a bundler dedupe Vite
  bundled TWO copies — gui_treedb initialized copy A of i18next (`locales.js`)
  while the vendored treedb view (`import {t} from "i18next"`) bound copy B,
  never initialized, so `col_label`'s `t(...)` returned "" for every header.
  Confirmed fixed live (headers render). The same duplication affected every
  other shared third-party lib (bundle shrank ~120 KB once deduped), so
  `resolve.dedupe` now lists them all — `i18next`, `@antv/g6`, `maplibre-gl`,
  `tabulator-tables`, `tom-select`, `uplot`, `vanilla-jsoneditor` — mirroring
  `app A's gui/vite.config.js` as preventive hygiene against latent
  split-singleton bugs in the graph / map / editor views. (`@yuneta/gobj-js` /
  `@yuneta/gobj-ui` are already single instances here via the `src/` aliases;
  the app's own menus/toolbar were unaffected because the shell receives `t`
  injected via `yui_shell_set_translator`. NOTE: the console line "[G6]
  extension drag-canvas has been registered before" is an INTENTIONAL override
  in gobj-ui's `g6_drag_canvas_touch.js`, not a duplication symptom.) Diagnosed
  by driving the live app with Playwright: the backend `descs` answer was
  correct (proper `cols`/headers), the blank titles were purely client-side.
- **Fixed reconnect regressions vs the gui_agent/app A references (audit).**
  A cross-app comparison surfaced transport/reconnect wiring the V2 rebuild
  dropped:
  - **`gobj NULL or DESTROYED` on WS close.** `C_TREEDB_VIEW.mt_destroy` called
    `gobj_destroy` on its hosted view, a SERVICE child the framework already
    cascade-destroys — a double-destroy logging one error per pruned tab.
    Mirrored app A's treedb view `mt_destroy` (just drop the references).
  - **Unbounded refresh→reopen→NAK loop.** `ac_login_refreshed` cleared the
    recovery latch immediately and `ac_on_open` never re-armed it, so a backend
    that kept rejecting the forwarded token drove an endless `/auth/refresh` +
    reconnect loop. Added a per-connection `nak_recovered` latch: one silent
    refresh + reopen; a repeat NAK closes THAT connection's transport (breaking
    the loop) without logging the user out — the BFF session and other backends
    are unaffected (gui_agent logs out here because it is single-link;
    gui_treedb is multi-backend). Verified live with Playwright (tab open/close
    → no `gobj NULL or DESTROYED`).
- **Tabs survive a WS flap; picker only offers real treedbs (audit follow-ups).**
  - **Keep the treedb tab mounted across a transient disconnect** instead of
    removing it. `rebuild_workspace_tabs` dropped the tab whenever its backend
    was not `connected`, so the shell pruned + destroyed the mounted
    `C_TREEDB_VIEW` on every clean WS close, rebuilding it on reconnect (churn:
    lost scroll/selection, re-`descs`/`nodes`). Now a connection that reached
    session at least once (`ever_connected`) keeps its tab, coloured
    `yui-nav-disconnected` (red) while dropped — the C_IEVENT_CLI transport
    survives a clean close and reconnects underneath, so the view stays valid.
    Mirrors gui_agent (keep node tabs, recolour). Verified live with Playwright
    (force-close the socket → tab stays, goes red, view not destroyed,
    recovers). The tab is removed only when the transport is truly gone.
  - **Picker offers only real treedbs.** `connection_treedbs` fell back to
    enumerating every `services_roles` key when a connection had no curated
    `treedbs`, which offered NON-treedb services (e.g. the raw `tranger_authz`
    C_TRANGER that backs `treedb_authzs`); browsing one sent a treedb `descs` to
    a ranger → "command not available". Now the curated `treedbs` list (Settings)
    is the contract, like app A's static route table; when empty the card
    shows the "add them in Settings" hint. (The browsable authz treedb is
    `treedb_authzs`, not `tranger_authz`.)
- **Surface a backend that can't be reached (audit C2).** A connection with a
  bad URL / cert / closed port / down backend showed "Connecting…" forever:
  `C_TREEDB_LINKS` swallowed `EV_ON_OPEN_ERROR` while `C_IEVENT_CLI` retried
  silently in the background. Now the transport records the failure per
  connection and re-publishes `EV_ON_OPEN_ERROR` (tagged with `conn_id`); the
  picker card shows "Cannot connect (…) — retrying…" in red instead. The
  transport keeps retrying, so a fixed/again-reachable backend recovers on its
  own (the error clears on `EV_ON_OPEN`). One unreachable backend never tears
  down the shell or affects other backends (multi-backend, unlike app A's
  single-link `ac_on_open_error` which logs out). `C_TREEDB_APP` declares the
  event as a no-op (it is a null-subscriber to every links event). Verified live
  with Playwright (a wrong-port connection shows the error; a good one connects
  alongside; no FSM "event not defined" crash).
- **Deep-link the selected topic / operation mode (audit B4).** `C_TREEDB_VIEW`
  had the child selection ↔ URL bridge stubbed out as a no-op, so a reload always
  reset to the first topic (topics) / `reading` (graph). Ported app A's
  treedb view bridge, adapted to the multi-connection route scheme: the hosted
  view's `EV_TOPIC_SELECTED` / `EV_OPERATION_MODE_CHANGED` navigates the shell to
  `<tab-route>/<seg>`, and the shell's `EV_ROUTE_CHANGED` applies the subpath back
  to the view (`EV_SHOW` / `EV_SET_OPERATION_MODE`). Each mounted view filters on
  its own `base_route` (several are mounted at once), and a `seg` dedup breaks the
  child→navigate→route-changed→child loop. `restore_tab_from_url` now navigates to
  the full deep route so the topic/mode is restored along with the tab. The
  connection is already encoded in the tab route (via the sel id), so no extra
  routing was needed. Verified live with Playwright (select `users` →
  `…/treedb_app/users`; F5 → the `users` topic is restored, not the first).
- **Avatar initials after a reload.** The logged-in user's initials vanished
  after F5: `/auth/login` returns the username but `/auth/refresh` (session
  restore) does not, so the username was empty on restore and `compute_initials`
  produced nothing. `fetch_and_publish` now falls back to the identity claims
  (`name` / `preferred_username` / `email`) in the access_token (JWT) it already
  fetches, so the initials render on restore too. (gui_agent gets the name from
  the control-center's `EV_ON_OPEN`; gui_treedb has no single equivalent, so the
  JWT is its authoritative identity.) Verified live with Playwright (initials
  show on fresh login AND after F5).
- **Switching workspaces remembers the active tab.** Going topics ↔ graphs
  (clicking a primary nav item) always dropped onto that workspace's
  "connections" picker, losing the treedb tab you were on. The submenu default
  is now the workspace home route (`/<ws>/db`) instead of the picker, and
  `C_TREEDB_APP.ac_route_changed` redirects a primary-nav entry to
  `workspace_first_route` — the last-active tab if it still has a tab, else the
  first open tab, else the picker (mirrors gui_agent). The F5 fallback (base
  `/<ws>/db` WITH a subpath) is left for `restore_tab_from_url`, so a reload is
  unaffected. The picker stays reachable as its own "connections" tab. Verified
  live with Playwright (topics→graphs→topics returns to the treedb tab; F5 topic
  restore still works).
- **Inline error on a failed treedb load (via gobj-ui 2.1.14).** Opening a
  target that isn't a treedb (or one the user has no authz for) no longer pops a
  blocking app modal that wedged the SPA behind an empty tab — the treedb views
  (`C_YUI_TREEDB_TOPICS/GRAPH`, in gobj-ui) now show a non-blocking inline banner
  on a `descs` failure. Completes the migration-audit follow-up B3 (B1 already
  stops the picker from offering non-treedbs; this is the graceful fallback when
  one is opened anyway, e.g. a stale selection or a revoked role). Verified live
  with Playwright (opening `tranger_authz` shows the inline banner, no modal).
- (superseded) TreeDB table + graph GUI on the legacy GClass GUI stack;
  OAuth2-PKCE + BFF login (`README-KEYCLOAK*.md`).
