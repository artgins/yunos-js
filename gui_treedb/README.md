# gui_treedb — TreeDB GUI

A browser SPA to **browse and edit TreeDBs** (topic tables + node graphs over
timeranger2/treedb) on **multiple, user-configured Yuneta backends**, built on
the **gobj-ui V2 declarative shell** (`C_YUI_SHELL`/`C_YUI_NAV`).

## Architecture

- **Shell:** the declarative shell drives the nav; `src/app_config.json` declares
  the rail — **Topics / Graphs / Connections**: the work first, and the backends
  last, where you go when one has to be added or fixed. `/preferences` (what this
  browser chose) stays a first-level route off the toolbar avatar. Views are
  mounted by gclass name.

  The Connections rail item declares a `route` and **no** `target`: `/connections`
  is in `shell.routes`, and the shell's `build_item_index()` fills a menu entry
  that has a route but no target from there — so one place, not two, says which
  gclass the backends page is.
- **Connections:** the user configures backends at runtime in **Connections** (an
  editable Tabulator table: `url`, `remote_yuno_role`, `remote_yuno_service`),
  persisted in browser localStorage (`C_TREEDB_CONFIG`). Each connection is
  the `C_IEVENT_CLI` entry to **one yuno** (its public wss endpoint — the wss
  API offers no cross-yuno listing). Lifecycle is explicit: transports open
  only from the row's **connect/disconnect button** (persisted `enabled`
  intent) — editing a row's coordinates disables it until reconnected, so
  typing never auto-connects — and deleting a row asks for confirmation.
  A pasted deploy centre is two hundred rows, so the bulk jobs have their own
  dialogs, never the row checkbox (which means *browse* and cannot mean two
  things): **Connect** opens showing the connect intent of every connection —
  ticked is connected — with a three-state select-all, so connecting a
  selection and disconnecting a handful are the same box, and its count says
  what Apply will CHANGE rather than what is ticked; **Remove** is its
  destructive twin, opening with nothing ticked. Each applies in ONE write, so
  the app root reconciles the transports once and not once per connection.
  A row can be **cloned** (same backend, new id, disabled), and the whole set
  **exported / imported** as a JSON file — or **pasted** from the clipboard,
  which is how the agent console hands over the backends it already knows
  ("For TreeDB" in its Schemas picker): a file on disk between two tabs of one
  browser is a detour. The clipboard cannot always be read without asking
  (Firefox refuses outright), so a refusal opens a box to paste into rather
  than failing. Both roads end in the same import — nothing secret travels (the
  access_token is never stored here). An import ADDS: every connection arrives
  with a fresh id (the id is what the open tabs and Tranger views are keyed by)
  and disconnected (importing a file must not open sockets).
  The picker — tab 0 of Topics/Graphs, at **`/<ws>/select`** and labelled
  **Select** — chooses which services to open per workspace. It is NOT the
  Connections rail item: that one manages the backends, this one ticks which of
  a backend's treedbs to open. It lists only the connections that are
  **connected or marked** in Connections, each with EVERY service it
  discovered. Both the label and the path used to say
  *connections*, which was only survivable while one of the two hid under the
  avatar. A connection whose backend is down is retried with a **backoff**
  (5s → 60s, jittered), not every 5s for ever.
- **Service discovery:** on the first connect of a never-scanned connection,
  `C_TREEDB_LINKS` discovers the yuno's **`C_NODE` / `C_TRANGER`** services
  automatically (one `services` command to `__yuno__`) and persists the WHOLE
  found list in the connection (`services`); the row's refresh button re-runs
  it. Connections has **one row per connection and no service rows**: the
  services are handed WHOLE to the pickers (Topics: `C_NODE` + `C_TRANGER`;
  Graphs: `C_NODE` only), and the picker is where the operator decides which
  treedb to open. The row shows how many were discovered, and the search
  matches their names. The row checkbox **marks** the connection (`browse`):
  a marked connection is listed in the pickers even while it is not
  connected. The **column header** box marks or unmarks what the filter
  leaves ON SCREEN. A connection saved before `browse` existed counts as
  marked when any of its services carries the old per-service `selected`
  flag. Discovery failures are reported above the table.
- **Transport:** `C_TREEDB_LINKS` owns one `C_IEVENT_CLI` per connection (and
  runs the discovery — it is a named service, so command answers route back
  to it). Every discovered service lives in the connected yuno and is
  addressed directly (`kw.service`).
- **Tranger browser:** `C_TRANGER` services (Topics workspace only)
  open `C_TRANGER_VIEW`: topic tabs and a per-topic Keys picker
  (responsive — a moveable, non-modal window on desktop, an adaptive modal sheet
  on mobile; each key's Rows/Live button is colored only while that view is open
  and toggles it; the open/closed set is persisted per connection and cleared
  when the connection is removed). The view READS, with one exception: each key
  row's third button DELETES the key and every record it holds (`delete-key`,
  irrecoverable and master-only in the backend). It asks first — with the topic,
  the key and the record count in the question — and closes that key's open
  cards before the delete, because a Rows card holds a server iterator on the
  key and a Live card a realtime feed. The picker **searches, sorts and pages in the
  BACKEND** (`list-keys` with `rkey` / `order` / `desc` / `from` / `limit`): a
  topic with a hundred thousand keys is never transferred whole to show 15 rows.
  The search term is a plain substring, escaped into the regex the backend
  matches. Against a backend older than the paged `list-keys`, the picker falls
  back to the whole list as one page and warns that its search and paging are not
  there. A key opens a **Rows** card — a records
  table with native remote pagination
  (`open-iterator` + `get-page`), optionally pre-filtered at open time by
  server-side **match conditions** (time / rowid range, user_flag masks, and
  **newest first** — `open-iterator`'s `backward`, which indexes the key from
  its end) chosen in an options form. A new card proposes `from rowid` -100
  (the last 100 records); choosing a period blanks it while it still holds
  that default, and **Blank fields** empties the rowid range and the masks
  (the full key) — or a **Live** card that streams new
  appends (`open-rt` + `EV_TRANGER_RECORD_ADDED`, newest on top, no history).
  The toolbar's **Live topic** button opens a Live card on the WHOLE topic
  (`open-rt` takes an empty key as "every key"); it names the key of each
  record, which a per-key card does not need. A Live card can be **paused**
  without closing its feed — the records that arrive meanwhile are held (capped
  like the table) and flushed on resume, so pausing to read a row does not cost
  you the rows that land while you read it. The records that arrive in one
  turn are written to the table together (one `addData`, the view's
  `EV_FLUSH_LIVE` posted to itself), so a feed that brings many at once
  redraws the card once. A card is written four times a second at most
  (`LIVE_FLUSH_MS`, 250 ms): the first record after a quiet time shows at once,
  and the ones that follow wait for the next write. Per-column header
  filters accept a comparison operator (`>200`, `<=5`, `=ok`) or a plain
  substring and filter the loaded rows client-side (no polling). A row opens the
  full record JSON in the shell dialog, with a **Copy** button; a card's
  **Export** downloads what its table HOLDS as CSV (the loaded page / the live
  buffer — not the key: a server-side dump of millions of records is not
  something this SPA can stream). In that CSV a text that starts with `=`,
  `+`, `-` or `@` (or a tab, a carriage return, a line feed) has a single
  quote in front, in the cells and in the column titles, because a
  spreadsheet would run it as a formula: a field `=HYPERLINK("http://x","ok")`
  is written `'=HYPERLINK("http://x","ok")` and `-pending` is `'-pending`.
  A number, and a text that is a plain number (`-5`, `+3.2`), stay as they
  are. The quote is part of the cell, also for a program that reads the CSV
  back: what must come back byte for byte is the record JSON. A card's **Share** copies a link that
  **rebuilds it** — the URL segment carries the topic AND the card
  (`<topic>~<base64url of {key, mode, match_cond}>`, one path segment), so
  "look at key X between A and B" is a link instead of a paragraph of
  instructions; a bare `<topic>` still works and an unreadable payload degrades
  to its topic. A **column chooser** decides what the table shows — on a phone
  only the first few columns are painted, and this is the way back.
  Requires a backend whose `c_tranger`
  exposes the iterator/rt read commands with `open-iterator` match conditions.
- **Authorization note:** the discovery addresses `__yuno__` (a `dst_service`
  beyond the connected service), and `C_IEVENT_SRV` only routes that for
  channels whose user is a **superuser** (a role with `service="*"`) or has
  roles in the target services — the same model as the gui_agent control
  plane. A non-authorized user sees the rejection in the error panel of the
  Connections page / the view banner; nothing fails silently.
- **Auth (multi-backend):** the SPA logs in once at the co-located **auth_bff**
  (BFF httpOnly cookie, same origin). Because that cookie cannot travel to a
  backend on another host, the SPA fetches the access_token from the BFF
  (`POST /auth/token`, opt-in — see yunetas `c_auth_bff.c` + `YUNO_AUTH.md §2.2`)
  and **forwards it in each `C_IEVENT_CLI` identity_card**. EVERY service the
  connection discovered is advertised in **that transport's own**
  `required_services` (a per-link `C_IEVENT_CLI` attr), which the backend's
  `C_AUTHZ` needs to authorize the treedb commands (else the `descs` is silently
  dropped) — every one, because which treedb opens is decided later, per tab,
  in the pickers; `C_AUTHZ` grants roles per service named and refuses nothing
  for a name the user has no role for. A discovery that changes the list
  recreates the connection to re-send the card (so a first connect reopens once,
  when its services arrive). It is per link, not the yuno-wide attr, because
  that one can only be the UNION of every configured backend's services — each
  backend would be told the service names of all the others. Each remote
  backend must have the issuer JWKS provisioned.

- **A session that survives the real world.** The access_token is refreshed
  before it expires, and a refresh that could not be MADE (network down, BFF
  502, request timed out) is not a denial: it retries with backoff and keeps the
  session, the shell and every open card; so does a 429, the BFF's
  `auth_rate_limited` or one of a proxy, with no BFF json or with a json and
  an `error_code` of its own (it is `auth_rate_limited` too: a 429 is a 429,
  and a code of its own, which reads as a denial, does not end the session). The BFF *answering* "no" with its `error_code` (a 4xx) logs you
  out, and so does an `error_code` a retry would give again
  (`token_too_large`, `auth_unexpected_error`, `auth_config_error`,
  `internal_error`), with its message on the login form. A code no locale
  knows (a newer BFF), at a login or a refresh, shows a generic text on the
  form, and the BFF's own text goes to the log as a WARNING, the only place
  that says what was refused:
  `BFF login denied: code_of_a_newer_bff (what the newer BFF says)`. A code
  the app translates stays an INFO (the BFF logged the cause itself). An
  answer that is not the BFF's json (a page of a proxy, a json with neither `success` nor
  `error_code`) is `auth_bad_response`, a WARNING, and is retried the same
  way; the fifth such answer since the last refresh that landed ends the
  session and the login form says it (answers of another kind in between do
  not start the count over). A retry waits for the `Retry-After` of the
  answer when it is longer than the backoff, up to 5 minutes. The
  `Retry-After` read is the one of RFC 9110: delay-seconds (digits, no sign,
  no fraction, of any length: `000000000030` is 30 seconds, and eleven nines
  are as long a wait as ten, though the BFF passes on ten at most), or an
  HTTP-date in its three forms, as the BFF reads them (IMF-fixdate
  `Sun, 06 Nov 1994 08:49:37 GMT`, rfc850-date
  `Sunday, 06-Nov-94 08:49:37 GMT`, asctime-date `Sun Nov  6 08:49:37 1994`,
  all GMT) that is a real date with the day name of that date. The two-digit
  year of an rfc850-date is the latest one with those digits that is not more
  than 50 years ahead, to the second: on 2026-10-31 `06-Nov-76` is 1976, and
  in 2060 `05` is 2105. Anything else is ignored, and the WARNING says so; a
  429 whose `Retry-After` is longer, or the fifth 429 since the
  last refresh that landed, ends the session with `auth_rate_limited` (a
  browser reads `Retry-After` from a BFF on another origin only when the BFF
  sends `Access-Control-Expose-Headers: Retry-After`). The answer of a
  request made for an earlier session (a refresh in flight while you logged
  out and in again) is dropped. A logout in flight (`ST_LOGGING_OUT` of
  `C_TREEDB_LOGIN`) lets no refresh out, a wake-up and an identity NAK then
  ask for none, and a login asked for meanwhile waits for the logout to
  settle, so the cookies the logout clears are cleared before the new ones
  are written. A logout asked for while the login is in flight
  (`ST_WAIT_TOKEN`) waits for the login and goes out when it settles, so the
  cookies the login set are cleared too. A logout the BFF did not answer with
  success still ends the session here, and the login form says what is left,
  with the cause. An error of the BFF clears the cookies like every answer to
  a logout, a 400 or a 5xx alike, so the session may only be open at the
  identity server: *"the session may still be open at the identity server"*
  (`cookies_cleared` true in `EV_LOGOUT_DONE`). The Origin it refuses (a 403
  of an `allowed_origin` that does not name this origin), a page of a gateway
  or no answer leave the cookies, and a reload may restore the session: *"the
  server did not end the session"*. Either way the log has a WARNING (the
  peer did it, no contract of the app is broken). A logout that settles with the
  form up gives the form back, unless the login that waited for it goes out
  next (`EV_LOGOUT_DONE` says so, `login_follows`). The refresh timer of a
  login starts when its token has come: until then the session is not
  published and the app is not in it. One refresh is in flight at a time:
  a refresh asked for, the refresh timer or a wake-up while one is in flight
  sends nothing more (two at once would carry the same refresh token, and an
  IdP that revokes a refresh token used twice ends the session). Because a background tab's timers are throttled — so the refresh of a
  sleeping laptop fires after the token is already dead — `visibilitychange` /
  `online` enter the FSM as `EV_WAKEUP` and refresh on the spot if the deadline
  has passed. A backend that NAKs the identity even after a fresh token is
  **rejected** (not while a logout is in flight: there is no session to
  refresh then, and the logout closes the links): its transport is closed, its connect intent cleared, and the
  cause shown in the picker (retrying would only NAK again — it takes fixing the
  user's roles on that backend and reconnecting in Connections).
- **View adapter:** `C_TREEDB_VIEW` hosts the gobj-ui `C_YUI_TREEDB_TOPICS` /
  `C_YUI_TREEDB_GRAPH` as a **named service** (so `C_IEVENT_CLI` can route their
  command answers back) and resolves the live transport by `conn_id`.
- **A view takes what the backend says from its own connection only.**
  `C_IEVENT_CLI` gives a frame to the service that the frame names, whatever
  connection it came by, and the backend writes that name. So with two
  connections, backend B reached the views of backend A by their names. Each
  view (`C_TRANGER_VIEW` here, the treedb views in gobj-ui) takes
  `EV_MT_COMMAND_ANSWER`, `EV_TRANGER_RECORD_ADDED` and the `EV_TREEDB_NODE_*`
  events only when their `src` is its `gobj_remote_yuno`, the `C_IEVENT_CLI` of
  its connection. It drops the others with a WARNING, one a minute for each
  view, with the count of the drops:
  `C_TRANGER_VIEW^tranger_view_a: EV_MT_COMMAND_ANSWER from 'C_IEVENT_CLI^backend_b', which is not the transport of this view: dropped (1 since the last warning)`.
  `src/tranger_view_frame_source.wiring.test.js` holds it for `C_TRANGER_VIEW`.
  The treedb views do it from the gobj-ui release that follows 7.32.17.
- **Graphs and tables follow other operators' links** (`EV_TREEDB_NODE_LINKED`
  / `EV_TREEDB_NODE_UNLINKED`): the graph moves the edge, the topic table
  re-reads the parent's row (gobj-ui 7.25.26+). The backend publishes them when
  its `C_NODE` runs with `with_link_events`, the default since SDK 7.26.0. It
  is an either/or in the backend: with link events ON, a link/unlink does not
  publish the parent's `EV_TREEDB_NODE_UPDATED`, which is what a **v1** SPA
  reads, so a backend that serves one turns it off.
  Against such a backend an open Graph shows stale edges until reloaded.
- **The runtime is auditable — every action crosses an FSM.** This is a
  contract of this SPA, not an accident: a DOM click, a modal `on_close`, a
  resolved `fetch` do nothing but `gobj_send_event`; the work lives in the FSM
  action, so the `machine` trace IS the execution log. `C_TRANGER_VIEW` models
  its life as states (`ST_DISCONNECTED` → `ST_LOADING_TOPICS` →
  `ST_TOPIC_SELECTED`), so an action arriving with no topic fails LOUDLY naming
  its sender instead of no-opping a button. **The session is one of those
  states, and the link has two edges**: the view watches `EV_ON_OPEN` *and*
  `EV_ON_CLOSE` on `C_TREEDB_LINKS`, so a dropped backend sends it back to
  `ST_DISCONNECTED` — cards torn down but kept PERSISTED, picker closed, toolbar
  DISABLED (with no session the user actions are not declared at all, so the
  button must not be pressable in the first place) — and the reconnect returns to
  the same topic and reopens the saved cards by itself. `C_TREEDB_CONFIG`'s **mutations are
  events** (its reads stay plain functions). Two consequences worth keeping in
  mind when extending it: a `kw` must be **plain JSON** (the trace serializes
  it — pass `{key, mode}`, never a widget or a DOM node), and widget plumbing
  that is not an action stays a plain call (Tabulator's `ajaxRequestFunc` must
  RETURN a Promise — it is a data source, not an event).

Reference implementation for the treedb-view adapter: the treedb view of the
reference v2 application.

## i18n

Every text goes through i18n **and must be able to change language**: see
gobj-ui's README ("Conventions → i18n") for the full contract. In this SPA:

- The switch is the shell's: `C_TREEDB_APP` switches i18next and calls
  `yui_shell_language_changed(shell)`, which re-translates the document and
  publishes `EV_LANGUAGE_CHANGED`. Every view that builds DOM imperatively (the
  picker, Connections, the Tranger cards, and gobj-ui's own treedb views)
  subscribes to the shell and re-renders **in its action** — a Tabulator header,
  a paginator or anything a formatter paints is drawn ONCE and no `data-i18n`
  attribute can reach it.
- `npm run validate-locales` (a `prebuild` step, so it breaks the build) enforces
  four rules: keys are ASCII + lower-case, the locales are symmetric, **no
  duplicate key** in a file (an object literal keeps the last one and says
  nothing), and **every key the source uses is defined** — including the ones the
  **gobj-ui views this app mounts** ask for, because the library translates
  through THIS app's i18next. A key it asks for and this app does not define
  renders as the raw key, in every language.


## Install

This project uses [`vite`](https://vite.dev/) as build tool.

Install the latest `node`:

    nvm install --lts

When writing this readme the LTS version was:

    node --version
        v22.17.0

    npm install -g vite

This project was created using:

    npm create vite@latest test -- --template vanilla
    cd test
    npm install
    npm run dev

To start Vite dev server:

    vite

To build for production:

    vite build



To preview the production build:

    vite preview

To test

    npm test
or

    npm run test:coverage

The login service runs against a BFF double in `src/c_login.bff.test.js`,
the real login form in jsdom in `src/login.test.js`, that form's life with the
real login service in `src/login_form.wiring.test.js`, and a connection refused
through the real `C_IEVENT_CLI` over a socket double in
`src/real_transport.wiring.test.js`.

`src/c_login.bff.test.js` compares its copy of the BFF's `error_code` catalog
with `kernel/c/root-linux/src/c_auth_bff.h`. It finds the header only when this
repo is the `yunos/js` submodule of yunetas, so run it there:

    git clone --recurse-submodules https://github.com/artgins/yunetas
    cd yunetas/yunos/js/gui_treedb
    npm ci && npm test

In a checkout of yunos-js alone that one test is skipped, and the report counts
it as skipped; `npx vitest run --reporter=verbose` prints the reason. The other
tests of the catalog then use the copy.

The suite covers `src/tranger_helpers.js` — the PURE part of the tranger
browser (record → table row, epoch ↔ local wall clock, the header-filter
grammar). It lives apart from the gclass precisely because that is where the
view's real traps are — the two time axes (`t` persistence vs `tm` message
origin), the two time units (seconds vs `sf_t_ms` milliseconds), a record free
to carry its own field named like a metadata column — and there a test can
reach them with no DOM, no Tabulator and no websocket.

`src/controls_named.test.js` is a check of the SOURCE, not of the DOM: it
parses every module of the app and never runs it. It reads createElement2 specs
whose attrs it can follow -- written in place (spreads too), an
`Object.assign()` of those, a variable of the function, of a function around
it or of the module, or the single `return` of a helper of the same module --,
the tags of html strings (a template, a string literal, or a `+` chain of them
read as one string), and every `document.createElement()` held in a variable,
with what its function writes into it (`.title`, `.ariaLabel`,
`.dataset.i18nTitle`, `setAttribute()`, ...); in all three the tag is a text,
a `+` of texts, or a const of the file given one (`[TAG, attrs]`,
`"<" + TAG + ">"`, `document.createElement(TAG)`), read in lower case as the
DOM reads it (`["BUTTON", attrs]` is a button), and a name is the one of the
nearest block that declares it (a const shadowed in a block is the block's).
A control (an `input`, `select`,
`textarea` or `button`, or anything with the role of one) must carry a `title`
AND an `aria-label`; on any element, a name may not be WRITTEN as text -- a
string literal, a template with no `${}`, a `+` of those, a branch of `?:` /
`||` that is one, a const given one: it never changes language --, a name given
with `t()` carries its key (`data-i18n-title` / `data-i18n-aria-label`), and
that key is the one handed to `t()`. A name that is data (a role id, a command,
a connection) needs no key; a control whose name is painted with its state
after it is built says so with a `named by <function>` comment in its attrs.
The test's header lists exactly what it CANNOT see; that is checked on the
deployed page, switching language: what a widget draws for itself (Tabulator's
header filters and row boxes, Tom Select) and what gobj-ui builds; attrs
reached through a parameter, a property, an import or a helper with several
`return`s, a variable given its attrs by a later `v = {...}`, or a spread or an
`Object.assign()` argument it cannot read (the whole spec is skipped); a name
written by another function, or into an element that no `createElement()` of
the file made (a parameter, a query of the DOM); the key of a `t()` in a
branch, and a name inside `${}` of an html string that is a branch
(`title="${on ? "On" : "Off"}"`); an element whose tag is a parameter, a `let` or a `var`, a destructured
const, a property, an import, a branch, a call, or a `+` with any of those
in it (`"<" + tag + ">"`, `document.createElement(t)`: the whole element is
skipped);
an element that acts as a control without the tag or role of one (an `<a>` or
a `<div>` with a click handler); and whether the text says the right thing.

`src/i18n_keys_seen.test.js` asks the `validate-locales` of the prebuild which
keys of the locales it sees used, and holds the rest in a list that may only
shrink: a key of the locales that the reader stops seeing fails it. It starts
from the keys the locales HAVE, so a key that is in NO locale is not its case:
that is `src/i18n_key_reads.test.js`, which lists every place a key is read
(`t()`, an `i18n` / `data-i18n*` value) through a value the reader cannot
follow (a parameter, a property of data) and nobody marked. That list may only
shrink too: a NEW such read fails until it is marked. Make the key visible the
gobj-ui way -- publish it in a `<NAME>_I18N_KEYS` list and mark the place that
reads it (`t(/* i18n: <NAME>_I18N_KEYS */ key)`), so the locales are asked for
every key of the list; `/* i18n: data */` says it is no key -- never add it to
either list. What stays invisible: a new value reaching a read of that list,
or a value at run time that is not in the list its marker names.

`src/tranger_view_i18n_keys.test.js` ties `C_TRANGER_VIEW_ERROR_I18N_KEYS` to
what `show_error()` is handed and to the commands the view sends. It reads a
key as `validate-locales` does: a literal, a const followed to its literals
(a key reached through a table), and a read marked with a list as every key of
that list. A call it cannot see fails it, with its line: `show_error` or
`gobj_command` used other than called by its name (an alias, a table of
functions, `.call()`, a callback), and so does a call without the argument
that carries the key (`show_error(gobj)`):

```js
show_error(gobj, ERRORS.no_topics);                          // read: a const table
show_error(gobj, /* i18n: C_TRANGER_VIEW_ERROR_I18N_KEYS */ key);  // read: the list
const say = show_error;                                      // fails: its calls are not seen
```

`src/tabulator_filter_names.test.js` runs a real Tabulator under jsdom: a header
filter box keeps its name after every build of its columns -- the Keys picker's
on a language change, a Rows card's on page 2, a Live card's when its first
record seeds it.

## A tab keeps what it had open

A tab's nav item is a **fixed route**: `yui_shell_set_submenu()` registers it in
the shell's item index, and that route is where the tab's view is *mounted* and
what a deep link resolves to. So the position inside a tab cannot travel in the
item — moving it would move the mount — and is **replayed** when the tab is
entered again (`route_helpers.js`, `tab_position_plan()`).

Which tab was active was already remembered (`active_tabs`); the topic open
inside it was not, so clicking back onto a tab landed on its cards and browser
Back was the only way to the table that was there.

*Entered again* is the whole subtlety, and it is why the decision is a tested
function rather than three lines inside an action: arriving at the root of the
tab you were **already** in is the way OUT of a topic — the view's own
"← Topics" button — and replaying the position there would make that button do
nothing. The previous base has to be a different tab for the position to come
back. A tab that is closed takes its remembered position with it.

Same mechanism as the agent console's node tabs. Not to be confused with
gobj-ui's `remember_position`, which does the equivalent for a `C_YUI_NODE`
tree, where an item route is only a link and moving it is free; this app has no
node tree.

## Update js packages

ONLY one time: to update all js packages, install the module::

    npm install -g npm-check-updates

To download new releases::

    ncu -u

And to install the new versions::

    npm install

Commit `package.json` and `package-lock.json` together. A fresh checkout
installs with `npm ci`, which installs exactly what the lockfile holds.

## Update app version

gui_treedb has its own version line (like gui_agent), not tied to
`YUNETA_VERSION`. `package.json` is the single source — `main.js`
(yuno identity) and the About dialog both import `pkg.version`:

    npm version 0.?.? --no-git-tag-version
