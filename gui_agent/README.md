# gui_agent — Yuneta Agent Console

A web SPA (single-page app) to operate yuneta **agents** from the browser,
built on the **v2 declarative shell** of `@yuneta/gobj-ui`
(`C_YUI_SHELL` + `C_YUI_NAV`).

It is the modern successor of the old webix "Yuneta CLI"
(`yuno_gui/v2/.../ui_yuneta_cli.js`). **Five workspaces** in the primary rail
of the `.com` plane, and all five are WORK: **Commands** (control-plane CLI to a node's yunos),
**Terminal** (an interactive xterm.js PTY console), **Schemas** (edit the
schemas a yuno keeps in its `treedb_system_schema`), **Users** (the users a
yuno lets in, and their roles — see [Users](#users-who-each-yuno-lets-in)) and
**Scenarios** (yunos watched and run together, live, as a graph and charts or
as cards of counters — see [Scenarios](#scenarios-yunos-watched-and-run-together)).
The `.ovh` plane has a sixth, **Files** (the disk of a node, read only — see
[Files](#files-the-disk-of-a-node)).
The preferences page is not a rail item:
it hangs off the toolbar avatar as the route **`/preferences`** (a route, not a
dialog — linkable, F5-proof, in the site map). **Commands** and **Terminal** share
one pattern — a flat node-picker tab (`C_NODES`) plus one closable tab per
selected node. **Schemas** and **Users** differ: their picker is a
**nodes→yunos tree** (`C_STATS_NODES`) where you select *yunos*, and they open
one tab per yuno. **Scenarios** has three fixed tabs of its own.
Commands/Schemas/Users list only agents **≥ 7.7.0**; Terminal works on any
version. Browsing the DATA of an application treedb lives in the separate
**`gui_treedb`** SPA; what is here is SCHEMA editing, because applying a schema
change means restarting the owning yuno and that is the agent's job.

**Where it is served:** one build serves every tenant and both agent planes,
because the deployment identity is **derived from the serving hostname**
(`src/conf/deploy.js`) — never baked in:

| Host | Plane | Control center | Auth BFF |
|---|---|---|---|
| `artgins.yunetacontrol.com` | `yuneta_agent`   | `wss://<host>:1996` | `https://<host>:1806` |
| `artgins.yunetacontrol.ovh` | `yuneta_agent22` | `wss://<host>:1997` | `https://<host>:1807` |

On the `.ovh` plane, the rail shows only Commands, Terminal (1.6.3) and Files
(1.7.0). `yuneta_agent22` answers its own commands, opens a console and
reads files, and it does nothing more. Schemas and Users address a service of the agent with
`command-agent`, and agent22 does not have that command. Before 1.6.3, those
two workspaces showed only the error `command not available: 'command-agent'`.
Scenarios watches and runs yunos, and agent22 runs no yunos.
`deploy_info().plane` selects the shell. It is the same value that selects the
control center (`session_shell_config()` in `agent_helpers.js`). A user without
the permission `command-agent` keeps the shell of Scenarios only, on both planes.

`deploy-com.sh` / `deploy-ovh.sh` rsync `dist/` to each vhost on `artgins.com`,
without the source maps: the build makes them `hidden` (kept in `dist/` to decode
a stack from the remote log) and the rsync hides `*.map`.
Everything is co-located on the SPA's own host, which is what makes the flow
work: a cookie is not scoped by port, so the cookie the BFF sets reaches both
the BFF and the control center, and one letsencrypt cert covers all of it. The
BFF writes `Domain` only when its `cookie_domain` matches the request's `Host`;
otherwise the cookie binds to the exact host, which is all this layout needs. A
new tenant is a new DNS name + cert + a redirect URI in the IdP — no rebuild.

## Key design choice: no private data in the repo

The app ships **no endpoints and no credentials**. The control-center and BFF
URLs come from the hostname (above); *Preferences → Diagnostics* only
**displays** the resolved pair, read-only. What the browser persists is the
operator's own state — theme, language, answer display mode, navigation mode,
the scenario watched, selected nodes per workspace, the last-active
tab, the command history and the shortkeys — as **gobj persistent attrs** on
the `agent_config` service (`db_save/load_persistent_attrs`, wired in
`src/main.js`, backed by `localStorage`).

> **CSP note:** `config.json` → `csp_connect_src` is a **build-time** security
> boundary: the browser only allows WebSocket/HTTPS connections to what is
> listed there. Because the host decides the endpoints, the list is the
> `wss:` and `https:` **schemes** rather than an origin allowlist (plus
> `ws://localhost:1991` for dev). Narrowing it to explicit origins would mean
> one build per tenant.

## Library consumption (v2)

Both kernel JS packages come from the **npm registry**, the same way every
application consumes them — not from the `kernel/js/*` submodule checkouts:

```
@yuneta/gobj-js ^7.13.2     (publishes only dist/ → resolved to its bundle)
@yuneta/gobj-ui ^6.2.1      (v2 / main line; imported as SOURCE by specifier,
                             @yuneta/gobj-ui/src/*.js via its exports map)
```

This is the v2 (`main`) line — **not** the published npm v1 line, which no
application uses any more.

**A local edit under `yunetas/kernel/js/**` does not reach this app.** To pick
up library work: commit + bump + `npm publish` there, bump the submodule
pointer in yunetas, then raise the range in `package.json`. Every shared
third-party lib must also stay in `resolve.dedupe` (`vite.config.js`) — gobj-ui
declares them as peers and npm will otherwise nest a second copy.

## Transport to the agent

A single shared **`C_AGENT_LINK`** service (`"agent_link"`) owns the one
`C_IEVENT_CLI` to the **control center** co-located on the SPA's host
(`wss://<host>:1996`, derived in `src/conf/deploy.js`); the control center then
federates to the remote nodes' agents. Panels don't own a transport — they call
`agent_link_command(link, command, kw)` and receive answers via the link's
re-published `EV_MT_COMMAND_ANSWER` (`{result, comment, schema, data}`).

**Inter-yuno service contract.** A command's answer is addressed (across the
browser↔backend yuno boundary) to the *name* of its `src`, and cross-boundary
delivery only works between **named services with public events**. So commands
are sent with `src` = the `agent_link` service (which declares the answer events
`EVF_PUBLIC_EVENT`), never a routed view; `agent_link` re-publishes the answer to
the view panels intra-yuno. A panel that *is* a named service (e.g.
`C_TREEDB_GATE`) may pass itself as `src` and receive the reply directly.

The Console targets remote role `controlcenter` / service `controlcenter` and
wraps each typed line in a `command-agent` (which returns a synchronous dispatch
ack plus the agent's asynchronous real answer). Each line carries the console's
markers in `__md_iev__` (`console_node`, `console_seq`), echoed by both answers,
and a console paints ONLY an answer that echoes its own: the link re-publishes
every answer it gets -- C_APP's `my-permissions` at each session open and each
`EV_PERMISSIONS_CHANGED`, the live view's `watch-scenario` -- and up to 1.1.6
every open console painted those as the answer to its own command.

**Which node answered.** The agent returns the markers in its answer. A node
that the client asked something can therefore write the key of another node in
them.
Up to 1.5.9 its answer then showed in the panel of that other node. A control
center of SDK 7.33.0 or later writes `cc_answered_by` = `{id, host}` in the
`__md_iev__` of every answer and stream of an agent that it relays. `id` is the
node uuid of the agent's session. `host` is only what the agent says of itself,
so the panels do not use it.

The control center also tells where it sent each request. The first answer of
`command-agent`, `stats-agent`, `info-machine` and `watch-scenario` (*"Command
sent to 1 nodes"*) has the `data` `{agent_id, id, host}`: the `agent_id` that
the panel gave (a hostname or a uuid), and the uuid of the node that got the
request. This answer arrives before any answer of the node. `C_AGENT_LINK`
keeps, for each `agent_id`, the uuid of the last such answer. It starts empty
at each open of its session, and forgets it all when the link stops (a
logout).

Each panel asks `agent_link_answer_is_of_node(link, kw, node, panel)` before it
takes an answer: the console, the terminal (also each frame of the terminal
stream), the live view (also each pushed reading), Schemas, Users, the tree
picker and the treedb adapter. `node` is the `agent_id` that the panel sends.
The function returns true in these cases:

- `id` is the uuid that the control center sent the last request of `node` to.
- The answer has no stamp: a control center before 7.33.0, or an answer that
  the control center makes itself (the dispatch ack).

In all other cases the panel drops the answer, and the link writes one warning
per minute with the count. For example, a tab opened as `web-01` sends
`command-agent agent_id=web-01 ...`. The control center answers first:

```json
{"result": 0, "comment": "Command sent to 1 nodes",
 "data": {"agent_id": "web-01", "id": "6f1c2e4a-...", "host": "web-01"}}
```

Then the tab takes an answer with
`"cc_answered_by": {"id": "6f1c2e4a-...", "host": "web-01"}`, and drops one
with any other `id`. Up to 1.5.9 the link learned the uuid of a hostname from
the lines of `list-agents`. A node writes its own role in its line, so a node
whose role held `HOSTNAME:'web-02'` was taken for `web-02`.

**The answers of the control center itself.** An answer with no stamp is the
answer of the control center: it stamps everything that it relays of an agent.
A panel that waits for an answer of the control center asks
`agent_link_answer_is_cc_own(link, kw, panel)`, and drops a stamped one (one
warning per minute, with the count):

- Scenarios: the list (`scenarios`).
- The live view: the answers of `scenarios`, `save-scenario`,
  `delete-scenario`, `run-scenario` and `scenario-runs` (its kinds `cc_*`, and
  these come only on the link of the control center), and the dispatch acks
  of `command-agent` and `watch-scenario`.
- Nodes: the node list and the record of a node (`list-agents`).
- The tree picker: the node list.
- `C_APP`: the nodes alive (`list-agents`) and `my-permissions`.

Up to 1.5.9 these panels took any answer with their keys, also the answer of a
node that the client asked something. Then its scenario was the one watched, and a scenario with an `agent_url` connected there with the access
token of the user. Or its data was the permissions of the user, or the node
list. With a control center before 7.33.0 nothing is stamped, and every answer
is taken, as before.

**A link takes events from its own transport only.** The console has two
transports: the `C_IEVENT_CLI` of `agent_link` to the control center
(`agent_iev`), and the one of `monitor_link` to the agent of a direct scenario
(`monitor_iev-<n>`, see *Scenarios*). `C_IEVENT_CLI` gives a frame to the
service that the frame names, whatever connection it came by, and the peer
writes that name. The events of the two links are public, so each transport
reaches the other link by its name. Up to 1.5.9 each link re-published such a
frame to its panels as a frame of its own transport. So a node of the control
center reached the live view of a direct scenario through `monitor_link`, and
the direct agent reached the panels of `agent_link`. There an answer with no
stamp passes as the answer of the control center, and a dispatch answer with no
stamp teaches the link a node. Now `agent_link` and `monitor_link` take each event
of a transport only when its `src` is their own `C_IEVENT_CLI` (their attribute
`iev`). Both check the events of the session (`EV_ON_OPEN`, `EV_ON_CLOSE`,
`EV_ON_OPEN_ERROR`, `EV_ON_ID_NAK`), the answers (`EV_MT_COMMAND_ANSWER`,
`EV_MT_STATS_ANSWER`) and `EV_YUNO_STATS`. `agent_link` also checks
`EV_TTY_OPEN`, `EV_TTY_DATA`, `EV_TTY_CLOSE`, `EV_PERMISSIONS_CHANGED` and
`EV_SCENARIO_RUN_ENDED`. They drop the others with a WARNING, one a minute for
each link, with the count of the drops:

```
C_AGENT_LINK^agent_link: EV_MT_COMMAND_ANSWER from 'C_IEVENT_CLI^monitor_iev-1', not from this link's transport (list-agents): dropped (1 since the last warning)
C_MONITOR_LINK^monitor_link: EV_YUNO_STATS from 'C_IEVENT_CLI^agent_iev', not from this link's transport: dropped (1 since the last warning)
```

`monitor_link` defines its three public events in every state, so a frame
that comes when it has no link is the same drop, not an *"Event NOT DEFINED in
state"* ERROR. `src/c_agent_link.answered_by.wiring.test.js` and
`src/c_monitor_link.bff.test.js` hold the rule. The views of Schemas get the
same rule from gobj-ui (see *Schemas*).

**The stack of an answer is the node's.** The control center relays the
`__md_iev__` of an agent as it is, so a node writes the `command_stack` of its
answer. Each panel reads the command of an answer with `answered_command(kw)`
(`src/agent_helpers.js`). It gives the `command` of the top frame, or `""` when
the stack is not there, is not a list, or its top frame has no `command` that
is a text:

```js
answered_command({__md_iev__: {command_stack: [{command: "list-agents", kw: {}}]}});  // "list-agents"
answered_command({__md_iev__: {command_stack: "list-agents"}});                     // ""
answered_command({__md_iev__: {command_stack: [{command: 7}]}});                    // ""
```

Up to 1.5.9 the panels read it with `msg_iev_get_stack()` and `kw_get_str()`.
Such a stack then logged an ERROR (*"kw must be list or dict"*, *"path MUST BE
a json str"*) in each panel on the link, for each answer. `C_AGENT_TREEDB_LINK`
puts the frame of its view on top of the stack before it gives the answer to
the view. It first replaces a stack that is not a list with an empty one,
because `msg_iev_push_stack()` adds nothing to a text or a number.

A structured answer (a dict, or a list with no table schema) is shown in the
lazy JSON viewer (`C_YUI_JSON`). An answer can carry `__collapsed__` stubs:
`print-tranger expanded=1` of a `C_NODE` or a `C_TRANGER` collapses every list
and dict above 100 items. The answer came whole, and a command in general has
no path to re-issue, so a click on a stub is answered at once with the key
`this part cannot be loaded here` (`by_design`, a warning, not an error). To
read the part, type the command again with its `path` (0.22.96; before, each
click logged *"Event NOT DEFINED in state"* -- the console was the viewer's
subscriber and did not declare `EV_EXPAND_PATH` -- and the stub stayed on
"loading" and ignored every further click):

```
command-yuno id=<yuno> service=<treedb> command=print-tranger expanded=1
// a stub at topics`users: "this part cannot be loaded here"
command-yuno id=<yuno> service=<treedb> command=print-tranger expanded=1 path=topics`users
```

## Scenarios: yunos watched, and run, together

**A link to a scenario**: `#/scenarios/live/<id>` opens the saved scenario
`<id>` (after the login, which keeps the hash). **A user who may see one
scenario only** (a role scoped by `scenario_id`, SDK 7.27.15): the control
center answers `my-permissions` before the shell is built, and without
`command-agent` the shell is Scenarios only -- its list (that scenario alone)
and the live view, watched with `watch-scenario` (the control center builds the
agents' watch); the actions need `run-scenarios` on it, edit and delete
`write-scenarios`. The controls of a scenario say what they run in their
tooltip, and the charts of a stopped or paused one hold its last run.
**Permissions follow without a reload** (1.0.0, SDK 7.27.16): the control
center publishes `EV_PERMISSIONS_CHANGED` when a role changes or is given or
taken; the link subscribes to it on the service `controlcenter`, C_APP asks
`my-permissions` again, the live view builds its controls again and the list
is read again; a user who goes from watching to commanding the agents gets
the other shell, whose brand goes to `/scenarios/list` (1.1.7; it went to
`/commands/nodes`, which that shell does not have). `scripts/qa.mjs --check permlive` (with `QA_PERM_OFF` /
`QA_PERM_ON` commands that take and give the role) checks it on the page.

A **scenario** is a set of yunos — the ones a test involves, or just the ones
worth watching together —, how the messages flow between them and the
commands of its actions. The control center keeps them
(`treedb_controlcenter`, SDK 7.25.14; see its README), so every operator sees
the same ones. The workspace (`/scenarios`) has three fixed tabs:

- **Scenarios** (`C_SCENARIOS`, `/scenarios/list`): the ones the control
  center keeps (`scenarios`). Each row is one line high, and a long
  description is cut. A click on the name of a scenario opens it in the live
  view. The name is a control: Enter or Space opens it too, and the scenario
  watched is underlined. A click on the rest of the row opens a popup with
  what the scenario holds (description, group, node, yunos, links, actions,
  `max_run`, runs, created and updated), and its button opens it (1.7.8). A
  control center older than 7.25.14 answers "command not available", and the
  tab says it keeps none.
- **Yunos** (`C_STATS_NODES`, `/scenarios/yunos`): the nodes→yunos tree.
  Ticking yunos makes them the scenario watched, as **cards** with every
  counter of each — what the Statistics workspace was, before it became a
  kind of scenario (gui_agent 0.29.0).
- **Live** (`C_AGENT_MONITOR`, `/scenarios/live`): the scenario watched, as a
  **graph** of the yunos in the order the messages flow (left to right), each
  card with its cpu %, its resident memory (`mem_rss_kb`), the free space of
  the FULLEST filesystem it writes to (`disk_min_free_percent`, its path and
  size in the row's title; warning under 20 % free, danger under 10 %), its
  messages per second in and out, its queue when its
  service reports one (`msgs_in_queue`) and what the agent says of it -- the
  memory still available on each NODE is in the status line, once per node
  (`mem_node_available_percent`, same thresholds; 1.0.9, SDK 7.28.4+, an
  older yuno shows "–"); the
  edges carry the messages per second through them; beside it the **charts**
  (`C_YUI_UPLOT`), messages per second, messages in queue (when a yuno has a
  queue), cpu, memory (MB, RSS) and disk (% free of the fullest filesystem),
  over 5 to 60 minutes, in a grid of columns of at least 22rem -- under the graph
  when the graph's width plus 24rem does not fit (a phone, a tablet, a
  scenario of many columns; 1.0.7). The series of each chart (which yuno each
  line is, its value under the cursor, a click hides or shows it) are folded
  behind a **Series** toggle with their count. A click on a card highlights it, the
  cards linked to it and their links (1.0.6); again, the empty canvas or
  Escape clears it. Or as **cards** (`view.mode`, and a selector in the
  toolbar).

The scenario watched is kept in `C_AGENT_CONFIG` (`monitor_scenario`) with
where it came from (`monitor_source`: `saved` in the control center,
`selection` of the tree, or `local` to this browser). The list, the tree and
the live view's editor all change it by writing it there
(`EV_MONITOR_SCENARIO_CHANGED`), and the live view shows whatever is written.
These two attributes are persistent: they live in the `localStorage` of the
site, key `persistent-attrs-C_AGENT_CONFIG^agent_config`. So the browser
shows the last scenario opened even when the control center no longer keeps
it (it was deleted there, or the control center moved to another machine).
When the control center answers *"scenario not found"* for the scenario shown
as its own, the view keeps it as what it is, a copy in this browser, and says
so in the status line. The url stops naming it, and saving it puts it back in
the control center (1.7.6).

**Hide the disabled yunos** (1.7.7). A scenario of a bench keeps the yunos of
every test, and the ones of the test that is not running are disabled on their
node. The eye button of the toolbar hides them: a yuno that its agent reports
as disabled has no card, in the graph and in the cards, and the graph is laid
out with the links of the yunos shown. A yuno that is enabled again is drawn
again at the next reading of the states. The choice is a setting of this
browser (`monitor_hide_disabled`), for every scenario.

A scenario, as the control center keeps it and as the editor writes it:

```json
{
    "id": "stress-demo",
    "description": "sim_load -> gate -> db_events, both nodes",
    "node": "node-a",
    "yunos": [
        {"key": "sim",      "id": "gen1",   "service": "sim_load", "rate": "tx"},
        {"key": "gate_a",   "id": "7601",   "label": "gate",
         "queue_service": "__output_side__"},
        {"key": "events_a", "id": "7501",   "label": "db_events"},
        {"key": "gate_b",   "id": "7601",   "label": "gate", "node": "node-b"},
        {"key": "events_b", "id": "7501",   "label": "db_events", "node": "node-b"}
    ],
    "links": [["sim", "gate_a"], ["gate_a", "events_a"], ["gate_b", "events_b"]],
    "actions": {
        "start":  [{"yuno": "sim", "command": "set-interval interval=2000"},
                   {"yuno": "sim", "command": "set-clients clients=10"},
                   {"yuno": "sim", "command": "resume-load"}],
        "pause":  [{"yuno": "sim", "command": "pause-load"}],
        "resume": [{"yuno": "sim", "command": "resume-load"}],
        "stop":   [{"yuno": "sim", "command": "set-clients clients=0"}],
        "report": [{"yuno": "gate_a", "service": "__yuno__", "command": "view-config"}]
    },
    "view": {"mode": "graph"}
}
```

`node` is the scenario's default, and a yuno carries its own when they are on
several nodes; each command then goes as `command-agent agent_id=<node>
cmd2agent=<line>` on the console's own control-center link: several nodes at
once, no token leaving the BFF, and no need for the node's agent to serve a
certificate a browser trusts. `key` names a yuno in `links` and `actions`
(default: its id), and is needed when two nodes carry the same id. `rate` is
the direction plotted as the yuno's throughput: `rx` (default) or `tx` (a
generator). `service` names the service whose counters are read (default: the
yuno's role), and is the service a step goes to when it names none.
`queue_service` (1.0.4, SDK 7.27.21) names the service whose stats hold the
yuno's output queue when it is not `service`: a gate's queue towards its
store is in `__output_side__`, answered per output gate and summed
(`queue_in_stats()`). A queue that is not empty is painted in the warning
colour.

A yuno may carry a **switch** (1.1.3, SDK 7.28.6): its graph card gets an
on/off switch, so one generator is turned on or off by hand while the others
keep going -- to climb the load one fleet at a time. Its `on` and `off` are
steps as those of an action; a step that names no `yuno` goes to the switch's
own:

```json
{"key": "gen2", "id": "gen2", "service": "sim_load", "rate": "tx", "node": "node-a",
 "switch": {
     "on":  [{"command": "set-clients clients=100"}, {"command": "resume-load"}],
     "off": [{"command": "pause-load"}, {"command": "set-clients clients=0"}]
 }}
```

The switch shows ON while the yuno's throughput (`rate`) is not zero -- what
the yuno does, not what was last clicked. A click runs the other one at once,
with no confirmation, through the control center (`run-scenario action=on|off
scenario_yuno=gen2`); its title says what a click does, or why it cannot be
used now. `on` is offered only while the scenario RUNS, so the `max_run` stop
is always there to stop it; `off` in any state. A switch run changes neither
the state of the scenario nor its max_run, and is listed in its Runs; the
scenario's `stop` is what turns every switch off, so it must name them too.
A user who may not run the scenario (`run-scenarios` on it, or `command-agent`
for one run from here) still sees the switch -- it says whether the yuno is
on -- but disabled, its title saying why (1.1.7; it was enabled, and a click
sent a `run-scenario` the control center refused).
`view.node_labels` gives a node the short name the view shows it by (cards,
status line, memory tags, chart series, confirmations; 1.1.4), with its full
name in the title: `"view": {"mode": "graph", "node_labels": {"node-a":
"a", "node-b": "b", "node-c": "c"}}` (16 characters at most).

`links`
gives the columns of the graph; each group of yunos that exchange messages is
laid out as its own horizontal band. The validator (`monitor_helpers.js`)
applies the rules of the control center's `save-scenario`, and names what is
wrong and where. The old form kept in browsers before 7.25.14 — a `name`, and
a `test` block of one yuno — is read and turned into this one.

**With `agent_url` it talks to the agent DIRECTLY**, not through the control center:
`C_MONITOR_LINK` (named service `monitor_link`) opens its own `C_IEVENT_CLI` to
`agent_url` (remote role `yuneta_agent`, service `agent`). The console's
session is the BFF's httpOnly cookie, which never reaches another host, so the
link asks the BFF for the access_token (`POST /auth/token`) and puts it in the
identity card. **That needs `expose_access_token: true` on this plane's BFF.**
The option lets the page read the access token, so a BFF that serves gui_agent
turns it on only when its operators use direct scenarios. Set it in the `kw` of
the BFF's `C_AUTH_BFF`, together with the origin of the page:

```json
"expose_access_token": true,
"allowed_origin":      "https://<host>"
```

The BFFs of the two planes in the table of *Where it is served*, above, have it off: `auth_bff` 1806
since its config v5 (2026-12-03, it was on from v3, 2026-09-29), and
`auth_bff` 1807 never sets it. So on these planes a direct scenario does not
connect, and the rest of gui_agent works. Without the option the BFF answers
`/auth/token` with `404 unknown_endpoint`, and the view says *"The login server
does not hand the access token to this console (expose_access_token is off),
so it cannot go to an agent directly"*.

The request has the deadline of every call to the BFF (15 s, headers and body): a BFF that
does not answer in time is said as unreachable, and the link does not wait
for it. The token is renewed whenever the login rotates the cookies, and once
after an identity NAK (an expired token); a second NAK in a row is a refusal of the user by
that agent, and the view says that too (the link stops hearing that transport
and the login at once, and drops the transport on the next turn). Only the answer of the last token asked
for is taken: a token of a link dropped before it came (the session ended,
another agent was picked) never opens the next link, and a renewal answered
late never replaces a newer one. Two conditions on the agent: the user
has to be in its authz, and its port 1993 must serve a certificate the
BROWSER trusts — `agent.example.com` with a public CA does; an agent still serving the
self-signed `yuneta_agent.yuneta.io` cannot be reached from a browser.

The control center decides which `agent_url` a saved scenario can have. Each
operator who opens the scenario sends the access token to that url. A control
center after 7.32.13 saves an `agent_url` only when its host is a host of a
node that it accepted. The host of a node is the hostname that the node had
when it was accepted, by `accept-node` or by an enrollment (`accepted_hostname`), or the address that its
agent connected from then (`accepted_address`). `list-nodes` shows them in the
columns *Accepted Hostname* and *Accepted Address*. The hostname that the node
gives now, and the address that it connects from now, do not count: a node can
change both. These hosts are never a host of a node, also when a node gives
one as its hostname:

- A loopback host: `localhost`, `127.0.0.1`, `127.1`, `[::1]`.
- A host with a label that starts with `xn--` (punycode, which a browser
  decodes: `xn--localhost-` is `localhost`).

A user with the permission `scenario-any-agent-url` saves any url. The
validator of the editor accepts any `ws://` or `wss://` url. When the control
center refuses the save, the editor shows its comment:

```
controlcenter^cc: scenario 't2': agent_url host 'other.example.com' is no node accepted here (its hostname or its address): saving it needs 'scenario-any-agent-url'
```

A node that an earlier control center (7.32.13 or before) accepted has no
accepted hostname and no accepted address. After the upgrade, the control
center refuses to save a scenario that names such a node, by its hostname or
by its address, until an operator runs `accept-hostname` for that node
(permission `manage-nodes`). Run it once for each node that a direct scenario
uses, with `hostname=`, `address=` or both. Write again the hostname that the
node gives now (column *Hostname* of `list-nodes`) and the address that it
connects from now (column *Address*, without its port):

```
accept-hostname node_id=<uuid> hostname=web-02
accept-hostname node_id=<uuid> address=203.0.113.20
accept-hostname node_id=<uuid> hostname=web-02 address=203.0.113.20
```

A scenario that was saved before the upgrade keeps its `agent_url` until
somebody saves it again. A scenario kept only in the browser (a control center
without scenarios) is not checked: it connects with the token of the user who
wrote it.

**Each reading** is a `list-yunos` plus, per yuno, two `stats-yuno`: one with
`service=__yuno__` for its `cpu` (the yuno computes it every second, % of one
core) and one to its own service for the message counters. `service` travels
INSIDE the command line (`stats-yuno service=__yuno__`), never in the kw:
`C_IEVENT_CLI` reads `kw.service` as the service the command is ADDRESSED to,
and the request would land on the agent's own `__yuno__`. A yuno's own
`rxMsgsec`/`txMsgsec` is used when its service reports one (an application
service such as an application's gates or the control center of SDK 7.25.21
computes it on its own timer, whoever reads; a `C_IOGATE`/`C_CHANNEL` below
a service still computes its own on the reading, so two readers disturb it);
otherwise the rate is
derived from the `rxMsgs`/`txMsgs` counters with a monotonic clock. A figure
that did not arrive since the previous reading is a GAP in the chart, not the
old value drawn again.

**The readings are pushed, or polled — per node** (0.26.0–0.27.0). The view
asks each node's agent for `watch-yuno-stats ids=… period=…` and the agent
SENDS every reading as `EV_YUNO_STATS` (state, cpu, service stats of each
yuno) every 1–30 s (default 2 s), directly or relayed by the control center
(`C_AGENT_LINK` re-publishes it; the node is told by the `monitor_node` the
watch was tagged with). The requester says it takes the pushes with
`__relays__: ["EV_YUNO_STATS"]` in the kw: the view writes it on every
watch, direct (0.29.6) and through the control center (0.29.7), and an agent
of SDK 7.25.21 or later refuses a watch without it. A control center of SDK
7.25.21 or later passes it on to the agent only when the client wrote it, so
with that control center an older gui_agent is refused the watch and polls. A
control center older than `watch-scenario` refuses it once per node; each node
is then watched with the agent's own line through `command-agent` (1.1.7: only
the first was, and the others showed *no answer* until the next renewal). The watch is renewed every third of the `ttl` the
agent answers (behind a control center the agent never sees the browser
leave); a hidden tab stops it, a visible one asks again, and Disconnect,
leaving the workspace or switching to another scenario stop it too
(0.29.3: before, a watch behind the control center pushed on until its `ttl`). A node whose
agent is older than the command, or whose control center does not relay the
event, refuses the watch, and the view POLLS that node — per tick a
`list-yunos` and two `stats-yuno` per yuno, the deliberate exception to the
no-polling rule approved for this view on 2026-09-29. Either way a periodic
timer closes each period into a row of the history, only while connected and
while the tab is the visible one.

**Each card can be paused, or read once** (0.29.94). In the cards mode every
card has two buttons in its head: **pause/resume** its readings and **read
once**. A paused yuno leaves its node's watch: the agent keeps one watch per
requester and the next replaces it, so the watch is asked again without that
yuno, and a node with no live yuno left is asked to stop (`watch-yuno-stats
stop=1`), once. A paused yuno is not polled either. Its card keeps its last
figures and shows a *Readings paused* tag, and so does its node in the
graph mode (0.29.105): figures that are not live never pass for live ones
there either. A reading of it that the watch
before the pause still pushes is dropped. **Read once** asks for that yuno
only: `list-yunos id=<id>` and its two `stats-yuno`, live or paused. With the
card paused and the Developer window's traffic in the **Line** view, each
click shows exactly three requests and three answers. The pause is kept per
yuno (node, id, service) for the session only. A new scenario that still
holds the yuno keeps it, for example after one more tick in the tree.

**Each card opens the gobj tree of its yuno** (0.29.95). The third button of a
card opens a window with the yuno's gobjs: what each one IS (gclass, role) and
what it is DOING (running, playing, FSM state), on gobj-ui's
`C_YUI_GOBJ_TREE_JS` in its `remote` mode. `C_AGENT_YUNO_TREE`, a child of the
live view with one per open window, answers what the tree asks for with
commands to the yuno (`command-yuno id=<id> service=__yuno__ command=...`),
sent on the live view's own transport, directly or through the control center:

- **The tree:** `view-gobj-tree options=[...]`, with `get-gclass-trace` and
  `get-global-trace`. The options name the fields the view reads, because
  the command's default leaves out `gclass` and `fullname`, and an empty
  list means every attribute of every gobj. The status line counts the gobjs
  that trace something **of their own** and the gclasses that trace. A
  `main()` turns some gclass traces on by default (`C_TCP connections`), so
  a count that included them would be every connection of the yuno.
- **A card's trace levels:** `info-gclass-trace gclass=G`,
  `info-global-trace`, `get-gclass-trace gclass=G` and `get-global-trace`.
  Each scope is set where it belongs (0.29.101, gobj-ui 7.27.27):
  - the **card** sets the traces of *this gobj* only, one box per level
    (`set-gobj-trace gobj=<full name> level=L set=1|0`);
  - the **gclass viewer** (the card's GClass button) sets them for *every
    gobj of the gclass* (`set-gclass-trace gclass=G level=L set=1|0`);
  - the tree's **traces of the yuno** set them for the whole yuno
    (`set-global-trace level=L set=1|0`), and then the root's gclass is read
    again, because its answer carries the yuno's levels.

  After a set, the tree and the levels are read again: the boxes show what
  the backend answers, not the click.
- **The GClass button:** `view-gclass gclass=G`. This is the backend's
  class, not a same-named one of the browser.

What survives a restart of the yuno: a gclass trace and a global trace are
saved by the yuno and set again at start-up. A gobj trace on a **named
service** is saved under the service's name and set again at start-up too
(SDK 7.27.3+). A gobj trace on any other gobj lasts until the yuno ends. The
card and the gclass viewer each say which case applies (gobj-ui 7.27.28).
The traces go to the yuno's log on its node, not to the Developer window.
Nothing is read on a clock. A request made outside a session is answered at
once with an error.

Each request goes to the node of the tree's **own** yuno. A window closes
when its yuno leaves the scenario, and also when the scenario changes so
that its key names another yuno: another node, id or service, or another
agent or control center (0.29.105). Before that, a tree kept open across
such a change sent its commands to the yuno of the other node, and a
`set-gclass-trace` there is saved. Each window is named by its card, so two
cards of one yuno (two services) open two windows.

**Actions** (0.24.0; run by the control center since 0.29.0). A scenario that
declares actions gets their buttons — **Start**, **Pause**, **Resume**,
**Stop**, **Report**, one per action declared — and **Restart** whenever it
can stop AND start: stop, every yuno of the scenario asked to zero its
counters (`stats-yuno stats=__reset__`), the history cleared, start — in
PHASES since 0.29.3, each sent only when every answer of the one before has
come (a reset that lands after the start would zero the new run's first
figures). A step or a reset counts once, and only from the node and the yuno
that it was sent to: a second answer, or an answer with the key of a yuno of
another node, is dropped with a WARNING. A reset that fails (a yuno that does not run) does not stop the
restart; anything else that fails ends it there. One control at a time: the
buttons are off while one runs, every request carries the control's number,
and an answer of another one is dropped. A control run from here that is not
answered in 30 s per phase, or whose link drops, says so (*no answer in
time*, *interrupted*) instead of staying "running". The buttons also fit
the scenario's STATE (1.0.8), the one the control center's runs report:
Start only a stopped scenario, Pause only a running one, Resume only a paused
one, Stop one that runs or is paused, Restart and Report in any state; all
off out of session and while the state is being read. A disabled button's
title says why. A run in flight of another console, or the stop of a
`max_run`, turns them all off (1.1.1, with SDK 7.28.4+: `run_in_flight` of
`scenarios`, read when the view opens and after every run that ends). A run
that starts while the view is open is seen only when it ends, so a control
sent meanwhile is still refused by the control center (*a run is in flight,
one at a time*). While a scenario with a `max_run` runs or is paused, the
status line says when the control center stops it (*stops at 14:32*, from
`stop_at` of `scenarios`). When the control center gave that stop up after
ten tries that did nothing (`stop_given_up: true` and no `stop_at`, SDK
7.30.19+), a red tag says *max_run stop given up* instead (1.3.9): the
scenario runs on until a user stops it, or a save of it tries the stop again.
Each step is
`command-yuno id=<yuno> [service=<service>] command=<command>`; nothing about
any particular generator is written in the view. Every control is confirmed
in a dialog that lists the commands it will send (stop and restart in red),
and says who runs them:

- a scenario the control center KEEPS is run by it (`run-scenario
  scenario_id= action=`): the steps one after the other, a step that fails or
  does not answer ending the run, and the run written (who, when, the answer
  of every step). **Runs** lists them, newest first.
- any other one — kept in this browser, the yunos ticked, or a direct one — is
  run from here: every step sent at once, and no run kept.

What the last action answered, step by step, opens in a dialog (the ⓘ next to
the answer) — for a **Report**, which only asks, that is all it is for. The
controls work only while monitoring; a dialog answered after the link dropped
sends nothing and says so. A command is a name followed by `key=value`
parameters without spaces, because it travels inside a command line — and
none named like a parameter of `command-yuno` or a column of the agent's
`yunos` topic (`id`, `service`, `date`, `yuno_name`...), which would select
another yuno, nor any whose name starts with `__` (`__md_iev__`,
`__username__`...), which the agent would set over what the framework writes
(the routing of the answer, the user the control center stamps): the editor
refuses both as the control center does (0.29.6, SDK 7.25.21).

Every request also carries the GENERATION of the scenario shown: a reading
asked for the scenario shown before, or still pushed by its watch, is dropped
instead of landing on a card with the same key. Two
things the controls do not do: put the generator back where it was (write a
`stop` that restores it if that matters), and zero the counters of a service
that does not honour `__reset__`.

**Saving and deleting.** *New* opens the editor with a template; the pencil
opens it with the scenario watched. *Save* writes it to the control center
(`save-scenario`), asked first when the name is not the one watched (a
scenario with that name is replaced); a control center that keeps none makes
it a scenario of this browser. *Delete* (a saved one only) asks in red and
takes its runs with it. A save of the scenario watched carries the revision
it was read at (0.29.4, SDK 7.25.16): when somebody else saved it meanwhile,
the control center refuses it and the editor says so -- open it again from
the list and write the change over what it has now.

**Links proposed from the configs** (0.25.0). While monitoring, the scenario
editor's *Propose links* asks every yuno for its `view-config` and proposes the
`links`: A → B when A connects to a port B listens on, reading the naming
convention of the yuno configs (listen `__input*_url__` / `__top*_url__`,
connect `__output*_url__` / `target_url`). A connection to a local address is
looked for on the same node, any other host on every node, by port. It
rewrites only the links of the text being edited, and says which yunos did
not answer; the operator reviews and saves. It is a proposal because the
config is not always what runs — the stress generator's persisted `target_url`
overrides its config.

What it does not record: the PEAKS of a run (the console measures the rates,
not the control center).

## Handing the backends to the TreeDB GUI

The Schemas picker copies the yunos it shows as **gui_treedb connections**
("For TreeDB"), and that app's Connections page pastes them. Retyping a dozen
`wss://host:port` rows between two tabs of one browser was the alternative.

The node's **agent** is copied too: it is a row of the picker, and its treedbs
are real. Its config has no `__top_url__`, so the scan asks its secure gate
itself (0.29.5): `command-agent service=agent_secure_port command=view-cert`
answers the certificate it has LOADED and the url it listens on, and the url
copied is the certificate's CN with the gate's port --
`wss://agent.artgins.com:1993` on a node given its own agent domain. The
service is its `C_AGENT` one (`agent`). A CN that is not a hostname (the
package's self-signed `yuneta_agent.yuneta.io`) or an agent that does not
answer falls back to the config: the port of its `wss://` gate and the node's
name as the host -- a url a browser reaches only once that self-signed
certificate is trusted. `yuneta_agent22` has no such gate and is left out.

The document says what each yuno **exposes**, and nothing in it is ticked:
which treedbs to browse is decided where it is pasted, because a scanned
deploy centre pasted with everything ticked is two hundred backends asking to
be browsed at once. Connections takes the lot with one click on its header.

It works because this picker already asks every yuno what services it runs —
that is how it knows which ones hold a treedb — and used to throw the answer
away one line after it arrived. What it did NOT have is the endpoint, so the
copy makes one `view-config` per yuno and reads:

- the **port**, from `global["<gate>.__json_config_variables__"].__top_url__`
  (`"wss://0.0.0.0:1602"`). A yuno without it exposes no top gate and can
  never be a treedb backend, so its absence is the filter: a node with 17
  yunos contributes the 2 that are reachable.
- the **host**, which is NOT in that url — the yuno binds `0.0.0.0` and its
  realm binds `127.0.0.1`. Best evidence first, and all of it is the
  certificate: the filename of the config variable `__ssl_certificate__`, else
  the `crypto.ssl_certificate` of the gate itself — the same evidence written
  where it is USED, which is how the yunos carrying no such variable say it.
  A yuno holds several gates and they may serve different certificates, so the
  one whose url wears the top port wins, and a wildcard certificate names no
  host. Only then the realm id from the same config, which is the public FQDN
  for realms that publish and is not for the rest: reading the variable alone
  proposed `demo.app.example.es` — a realm id that resolves nowhere — for
  a backend whose certificate says `app.example.es`. Nothing here is
  guaranteed, so the url stays a **proposal**: connections arrive
  **disconnected** in gui_treedb and the operator fixes the odd one in the
  table.
- the **service**, which is the one NAMED like the yuno's role. Not "the first
  top-service": a yuno flags several (`authz`, `idp`, its gates…) and taking
  the first made all nine backends of a real scan read `authz`, which is a
  connection the backend refuses.

Two rows resolving to one url — the same yuno reached through two nodes, or a
local copy carrying the production realm — are one connection.

## Schemas: the treedb views over the agent's control plane

The Schemas workspace mounts gobj-ui's treedb views, pointed at one treedb of
one yuno. It opens the yuno's `treedb_system_schema` — the treedb where every
schema of that yuno lives as data (`treedbs` → `topics` → `cols`). Editing it
there is how a schema changes without touching the C literal; the change
reaches the yuno on its next restart (`kill-yuno` + `run-yuno`).

**A bare route on that treedb lands on the SCHEMA EDITOR**
(`C_YUI_SCHEMA_EDITOR`, gobj-ui ≥ 6.1.0), under the reserved segment `edit`.
Those three topics are the *storage* of every schema the yuno has, and reading
them as three tables is reading a schema by its rows: adding one column to one
topic meant finding it in a table holding every column of every topic of every
treedb, composing the parent fkey by hand, and remembering a version nothing
asks about. The editor puts the schema back together — treedb → topics →
columns in declared order, columns reordered by dragging, flags as checkboxes
that say what they do, the schema *drawn* from the records being edited, a
**check** of what the treedb would refuse, an **export** as the C literal and
an **import** shown as a plan before it runs.

**Every write it makes carries both versions**, and the operator is asked to
remember neither: `topic_version`, without which the persisted
`topic_cols.json` masks the edit — the restart succeeds and nothing moved — and
`schema_version`, which is what publishes the schema as a whole (raising it is
safe: re-projection from C compares `c_schema_version`, the version of the
literal, precisely so an edit made here survives every start). The **Apply**
confirmation says how many errors the check found, because Apply is the restart.

The raw meta tables are still there and still addressable: `raw` for the topic
grid, and each of the three by its own name. They are the topic editor
(`C_YUI_TREEDB_TOPICS`) and the record graph (`C_YUI_TREEDB_GRAPH`), mounted
**unchanged**, on the same adapter.

**The node's own AGENT is one of the entries.** It never appears in
`list-yunos` — it is the daemon that ANSWERS that command, not one of the yunos
it manages — and yet it runs the same kind of services, its treedbs included
(`treedb_yuneta_agent`, `treedb_system_schema`, `treedb_authzs`). The Schemas
picker therefore prepends a row for it, under the sentinel yuno id
`__agent__`, and everything downstream is unchanged except ONE line: the inner
command is the agent's own `command-agent service=<treedb>` instead of
`command-yuno id=<yuno> service=<treedb>`. That line is `cmd2agent_service()`
in `agent_helpers.js`, used by all four places that address a service behind an
agent. The `.ovh` plane does not offer Schemas or Users (1.6.3), because
`yuneta_agent22` has no `command-agent`. See *Where it is served*, above.

What it cannot do there is **Apply**: applying is restarting the owning yuno,
and the agent is not one of the yunos it manages, so `kill-yuno` does nothing
to it. The button is disabled on that tab and says the agent must be restarted
on the node (`yuneta_agent --stop` / `--start`); the event is refused too, since
hiding a button is not refusing an action.

**What is edited here is not what C declares, and nothing said so.** A treedb
opens from its projection in `__system__`, the projector never deletes, and a
re-projection publishes under a version of its own — so `schema_version` 24
over `c_schema_version` 23 is the shape of an operator edit AND the shape of a
plain re-projection. The **Differences** button answers which: it asks each
`C_TREEDB` service of the yuno for `diff-schema` (SDK > 7.13.0) and shows one
row per difference — `changed`, `only_in_stored` (an operator addition, or a
topic a later schema dropped and the upsert kept), `only_in_c` (declared and
never projected) or `version` — with what the command says about the versions
above them.

Three things about its scope, and each is a property of the backend:

- The command belongs to `C_TREEDB`, the service that owns `__system__`, not to
  the treedb's `C_NODE`. It is a different service, so it takes a different
  `read` permission: an identity that reads the schemas can still be refused
  here, and the report says so, per service.
- It compares against the schema the treedb was **opened** with, so a treedb
  opened from its projection alone has no other half and answers nothing.
- A treedb that no `C_TREEDB` opened — `treedb_authzs`, built by `C_AUTHZ`
  straight on a tranger — is owned by none and appears in no row.

A node too old to know the command says so in the same dialog, per service.

**Which treedbs a yuno has is discovered, not assumed.** A yuno exposes them as
services, so one round trip answers it —
`command-yuno id=<yuno> service=__yuno__ command=services` — and the `C_NODE`
rows are the treedbs this console can talk to. They become the children of a
`C_YUI_NODE` rooted at the tab's route, `treedb_system_schema` first — so the
depth (yuno → treedb → topic) is NAVIGATION, addressable in the url, and how it
is drawn (strips, back, breadcrumb) is a Preferences choice. Each treedb is a
`link` node with its own viewer, `C_AGENT_TREEDB_VIEW`, which owns the tail of
the url below it and holds that treedb's adapter: switching treedbs is a
navigation, and no answer of one lands in another's table. The others are
offered because an operator
already on the node should not need a second SPA and a second session to look
at the data — `gui_treedb` remains the browser for someone whose job is the
data itself.

Discovery also answers what the tab could not ask before: a yuno with **no**
treedb (a gate, a yuno with only a timeranger) says so, instead of mounting a
view that answers with an error toast per topic. The **picker** says it too:
expanding a node in the Schemas tree probes each of its yunos with the same
`services` call and marks the ones that expose no treedb — status column and
checkbox off, so a dead end is visible before a tab is opened. It is one round
trip per yuno, which is why it runs on EXPAND and only in this workspace; a
probe that fails or has not answered leaves the row untouched, because
"could not ask" is not "has none". The tab's states say which
screen you are on: `ST_IDLE` (no yuno, or no session), `ST_DISCOVERING`,
`ST_EMPTY`, `ST_READY`, and one state per command of the Apply in flight
(see *Applying is restarting* below): `ST_APPLYING` (`apply-schema`),
`ST_KILLING` (`kill-yuno`), `ST_STARTING` (`run-yuno play=0`) and
`ST_PLAYING` (`play-yuno`).

The piece that makes it work is `C_AGENT_TREEDB_LINK`, a **routing adapter**.
The library view talks to a "remote yuno" with `gobj_command(...)` and expects
`EV_MT_COMMAND_ANSWER` back — one hop with a direct `C_IEVENT_CLI`. From this
console the treedb is two hops away, so the adapter implements
`mt_command_parser` (which `gobj_command()` dispatches to before anything else),
re-wraps each command as

```
command-agent agent_id=<node>
    cmd2agent="command-yuno id=<yuno> service=<treedb> command=<the command>"
```

and hands the answer back in the shape the view already understands.
`C_AGENT_TREEDB` is the tab: it discovers the treedbs and builds the
`C_YUI_NODE` tree, and it waits for the session before building it, because a
view fetches its schema in `mt_start` and a second fetch would build a second
set of topic services. It mounts no view itself. Each treedb is a child node
whose viewer, `C_AGENT_TREEDB_VIEW`, creates that treedb's adapter and mounts
the library view on it with `yui_mount_service_view()` (transport = the
adapter). The schema editor and the record graph of that treedb hang off the
SAME adapter, mounted lazily on the first navigation to `edit` / `graph`: a
second transport would mean a second answer stream to disambiguate. What is
yuno-wide stays in the tab: discovery, Save, Apply and the pending-changes
mark; a viewer SENDS a write up to it (`EV_RECORD_WRITTEN`).

**A view takes what the backend says from its adapter only.** The three views
of a treedb are named services (`treedb_view_<node>_<yuno>_<treedb>`,
`treedb_graph_<…>`, `schema_editor_<…>`), and their answer and node events are
public. So a node can address a view by its name, and the transport of
`agent_link` gives it the frame directly, past the adapter. From the gobj-ui
release that follows 7.32.17, each view takes `EV_MT_COMMAND_ANSWER` and the
`EV_TREEDB_NODE_*` events only when their `src` is its `gobj_remote_yuno`,
which here is the adapter: the adapter sends each answer and each echo as
itself. The view drops a frame of another sender with a WARNING, one a minute
for each view, with the count of the drops:

```
C_YUI_TREEDB_TOPICS^treedb_view_web-01_7601_treedb_x: EV_MT_COMMAND_ANSWER from 'C_IEVENT_CLI^agent_iev', which is not the transport of this view: dropped (1 since the last warning)
```

gobj-ui 7.32.17, which this console uses now, does not check it: there a node
can paint its schema or its records in the view of another node. The rule
comes when the range of `@yuneta/gobj-ui` moves past 7.32.17. gui_treedb has
the same rule (its README, *A view takes what the backend says from its own
connection only*).

Two things the adapter learned from the editor, and both are scars of their own:

- **`update-node` with `options.create` is a CREATION**, and the echo has to say
  so. It is how every view here creates a node — the fkey carried in the record
  only becomes a link through the `autolink` that travels with it, which plain
  `create-node` does not do. Echoed as "updated", a subscriber answers that its
  table is missing a row: true, and not the news.
- **`autolink` rewrites a node's links from the fkey fields the record carries**,
  so it belongs to a create and to nothing else. On a partial update it finds
  none and reads that as "no parents" — raising a topic's version detached that
  topic from its treedb, and the write answered success. The editor sends only
  what changed, so every one of its updates is partial.

Three things the adapter is built around, all of them scars:

- **`command-yuno` uses its WHOLE kw as the filter that selects the yuno.** Keys
  that are columns of the agent's `yunos` topic filter it; the rest travel
  through untouched. So `treedb_name` / `topic_name` / `record` / `options` are
  safe, and a top-level `id` is not — it would name the yuno. The adapter
  refuses that request loudly instead of letting it come back "Yuno not found".
- **The controlcenter's `command-agent` deletes id/command/service from the kw**
  before forwarding, which is why they travel inline in the `cmd2agent` line.
- **Routing loses the live subscriptions.** `command-yuno` is
  request/response, so the treedb's `EV_TREEDB_NODE_*` never arrive. A schema
  does not change under you, so the cost is small; for its own writes the
  adapter echoes the matching node event locally, so the table reflects a save.

**Every request is answered, and on time.** Request ids are unique per page; a
session close answers every request in flight as failed; the 60 s deadline
restarts at the dispatch ack, and a write with `__files__` gets extra time for
its size; a late answer is logged, and a late successful write has its node
event echoed.

A request the adapter settles itself is answered to the view in the shape of
a refusal from the node, with an i18n KEY as the comment, so the view does
what it does with any refused request (the form comes back with what was
typed, a load shows its error):

```js
// the session closed with the request in flight
{result: -1, comment: "the connection dropped",   schema: null, data: null}
// no answer 60 s after the controlcenter's dispatch ack
{result: -1, comment: "the node did not answer",  schema: null, data: null}
```

The deadline of a write that carries `__files__` is 60 s plus the time its
base64 needs at 128 KiB/s (`request_timeout()` in `c_agent_treedb_link.js`):

```js
// record.__files__ = {photo: {content64: <1 MiB of base64>}, doc: {content64: <3 MiB>}}
// deadline = 60 s + ceil(4 MiB / 128 KiB/s) = 60 s + 32 s = 92 s
```

**Applying is restarting.** An edited schema reaches the yuno when it re-reads
it, so the tab's **Apply** button runs `apply-schema` on each owner, then
`kill-yuno` → `run-yuno play=0` → `play-yuno` on the owning yuno, after a
confirmation that names it and says that every client connected to it is
disconnected. Each of those commands answers only when it is DONE — the agent
waits for the killed yuno's channel to close, and for the launched one to
connect back — so the sequence is chained on those answers, with no polling;
each step (apply, kill, run, play) has its own 30 s `C_TIMER` deadline, and a
timeout of `apply` names the owners that did not answer. It ends by
re-discovering, which re-mounts the view against the schema the yuno has just
read.

**An edit is a draft; Save publishes it, Apply installs it.** A write of the
schema (the editor, or a table or graph of `treedb_system_schema`) is a draft
in `__system__`: it lights **unsaved changes** and paints **Save** in the
warning colour, and both go out with the next Save that every owner answers,
or with an Apply. A write in a DATA treedb is not a draft and lights nothing:
the yuno already uses it (0.22.94). **Apply** is lit by what the node says it
has SAVED (`saved-schema`, `can_apply`), not by the writes of this tab.

**Save, Differences and Apply work in `ST_READY` only, and in session**
(0.22.94, 0.22.95). The tree of a re-discovery -- after every Save and every
Apply -- stays on screen while the node is read again, and the three buttons
are OFF there (the Apply tooltip says `loading` or `applying`). Before, they
stayed live and a click answered *"Event NOT DEFINED in state"*. A **drop**
starts no re-discovery: the tab stays in `ST_READY` with its tree up, and the
three buttons are off until the session is back (tooltip `not connected to an
agent`; 0.22.95 -- in 0.22.94 they stayed live after a drop in `ST_READY`; and
until 0.22.96 Save went off still reading `save schema`, its name set once).
An Apply confirmed from a dialog left open across the drop is refused BEFORE
the tree is taken down, and said; before, the tree went down, the first step
failed to send and the tab fell to `ST_IDLE` for nothing.
The discovery has its own 30 s `C_TIMER` (`discover_deadline`), for `services`
and then the `treedb-info` of each treedb: when the node's agent is silent,
the tab goes to `ST_EMPTY` with the notice `discovery unanswered`, and the
tree of before is taken down -- as it is when a re-discovery answers an error
(the node's words are the notice) or no treedb.

```js
gobj_send_event(tab, "EV_SAVE_SCHEMA", {}, tab);
// every owner answers: ST_DISCOVERING, the old tree on screen, the 3 buttons off
// ... 30 s with no `services` answer: ST_EMPTY, notice "discovery unanswered"
```

**An `apply` timeout decides with the answers that came** (0.22.87). The rule
is the same as when every owner answers: one treedb applied means restart,
none applied means no restart. A treedb applied is a file in use that only a
restart reads, so the restart goes on without the silent owners. Before, the
sequence stopped and left the applied schema for the next unrelated restart to
read. The toast names each silent owner and says that its state is unknown:

| Answers that came | What the tab does | Toast key |
|---|---|---|
| a treedb applied | kill → run → play; the button stays marked | `apply unanswered, restarting` (plus `schema applied partially` if one was refused) |
| nothing applied | no restart; back to discovery | `apply unanswered, nothing restarted` |

A late `apply-schema` answer of a silent owner does not move the sequence; it
is logged as a warning, like any answer of a step that is over (0.22.90).

**Apply waits for a Save in flight** (0.22.90). The button is off while a
`save-schema` is unanswered (tooltip key `apply waits for the save`), and an
Apply that arrives anyway is refused: confirmed before the save answered, the
apply took every answer for its own sequence, dropped the save's, and Save
stayed off for good. The Apply dialog lists the saved schemas it would install,
so it closes when they are about to change -- a Save, a new `saved-schema`
round -- and says `the saved schemas changed: open apply again`. Its Apply
outside `ST_READY` is refused with `the tab is busy: open apply again when it
is ready`, not with *"Event NOT DEFINED"*. An answer of this tab's other
requests that lands during the apply is logged, not dropped in silence.

```js
gobj_send_event(tab, "EV_SAVE_SCHEMA", {}, tab);     // Apply off: "apply waits for the save"
gobj_send_event(tab, "EV_APPLY_CHANGES", {}, tab);   // refused, logged; no dialog
// ... the save answers, discovery runs, the saved-schema round lands: Apply on
```

**A Save and a `saved-schema` round have a deadline too** (0.22.91). Each
owner answers once, when it is done, so a silent one used to keep the round
open until the session dropped or the page was reloaded -- and since Apply
waits for a Save, Apply with it. Each round has its own 30 s `C_TIMER`
(`save_deadline`, `saved_deadline`), armed once after every request is sent.
When it fires, what is owed is settled as failed and the silent owners are
named in a toast:

| Round | What the tab does | Toast key |
|---|---|---|
| `save-schema` | the save ends (Save and Apply come back), the drafts stay marked, the node is read again | `save unanswered` |
| `saved-schema` | the round ends with what came: Apply stays off for the silent owners, the editor gets the drafts that came | `saved schemas unanswered` |
| `diff-schema` | the comparison ends with what came: the report shows the answers that came, Differences comes back | `differences unanswered`, at the top of the report |

The comparison got its deadline (`diff_deadline`) in 0.22.96: before, one
silent owner kept Differences off, "comparing", for the life of the tab, and a
click sent nothing. Its answers carry a round number (`diff_round`) like the
other two rounds, so an answer of an earlier comparison is not counted in the
next one; an answer after its round ended is logged as a warning.

```js
gobj_send_event(tab, "EV_DIFF_SCHEMA", {}, tab);   // diff_deadline armed: 30 s
// owner_a answers, owner_b says nothing
// ... 30 s: the report opens with owner_a's rows, "differences unanswered" + "owner_b"
```

A **Save cut by the drop** may have landed: the saved schemas (what Apply
offers, which topics are drafts) are read again when the session is back, as
for a `saved-schema` round the drop cut (0.22.91). When every owner answers
that re-read and it shows no draft, the Save landed, and **unsaved changes**
goes out (0.22.94). An owner that REFUSES the re-read (its yuno down or
restarting on the reconnect), or answers something that is not a list, names
no draft and proves nothing: the mark stays, and a warning says so (0.22.95;
in 0.22.94 a round of refusals put it out over a Save that never landed). An answer of a round that is over -- its deadline passed,
or a drop settled it -- is not counted, and is logged as a warning with the
owner, the round and what it said (0.22.94).

```js
gobj_send_event(tab, "EV_SAVE_SCHEMA", {}, tab);   // save_deadline armed: 30 s
// owner_a answers, owner_b says nothing
// ... 30 s: toast "save unanswered" + "owner_b"; discovery runs again
```

The round numbers of `save-schema`, `saved-schema` and `diff-schema` are
counted for the page, not per tab (0.22.90), as the adapter's request ids are: a tab opened
again on the same yuno started at round 1 again and took an answer of the
closed tab's round 1 as its own.

`play=0` is deliberate: with the implicit play, `run-yuno` answers twice and a
step that answers twice advances the sequence twice.

⚠️ **The node's agent must carry the `ac_final_count` fix** (SDK, this release).
Older agents drop the answer of those four commands for any client behind a
controlcenter — the work is done, the answer is lost. The tab gives up after
30 s and says so, but after a `kill` that means the yuno is DOWN and stays
down. Deploy the agent before using Apply on a node.

**Two views of one treedb, two positions of one url.** Below a treedb the
subpath is the viewer's: `<topic>` opens its table, `<topic>/info` its info
panel, `schema` the schema-graph landing, and **`graph[/<topic>]`** the record
GRAPH (gobj-ui's `C_YUI_TREEDB_GRAPH` over G6), optionally focused on one
topic. The third icon of every topic card goes there, and the graph's *Topics*
button comes back. That is the whole navigation: the graph is not a sibling tab
as in `gui_treedb`, because here a tab is a YUNO.

Two decisions worth keeping:

- The graph is mounted **lazily**, on the first navigation to `graph`. G6 is
  the heaviest thing this workspace can draw, most visits to a treedb never ask
  for it, and it measures its canvas when first shown — a graph created hidden
  would size itself to a zero rect.
- It opens with the **`dagre`** layout instead of the library's first one,
  `manual`. Manual places nodes where the records say they are, and a schema
  treedb carries no geometry, so it opened as one diagonal pile of 265 `cols`.
  Dagre is hierarchical, which is the shape of what is drawn: treedbs → topics
  → cols. It is only the FIRST value — `layout` is `SDF_PERSIST` and loaded
  after the mount kw, so the operator's own choice wins from the second visit.

A write made in the graph of `treedb_system_schema` is a draft exactly like one
made in the table: it lights *unsaved changes* and the Save (gobj-ui publishes
`EV_RECORD_WRITTEN` from both; since 7.25.19 the table publishes a delete too)
— except a save of the graph LAYOUT, which lands in the treedb's `__graphs__`
topic and is the view's own bookkeeping, not a schema change.

**Only the MASTER can edit; a replica opens read-only.** A treedb whose tranger
this yuno does not master is a replica: the yuno refuses every write on it
(SDK 7.13.0), and before that it *accepted* them into memory and lost them at
the next reload. So the tab asks each discovered treedb
`command-yuno id=<yuno> service=<treedb> command=treedb-info` —
`{treedb_name, master, schema_version, topics}` — and mounts the editor with
gobj-ui's `readonly`: no edition mode, no new/delete/paste, no in-row icons, and
the record form opens with its cells locked and only *copy* on its toolbar. The
form still opens, because reading is the point of a replica. The graph takes the
same flag and loses its `edition` mode, the only one that draws the create /
delete / link affordances.

The flag is per TREEDB, not per yuno: a yuno is routinely the master of its
`treedb_system_schema` and a replica of a data treedb it shares. Which one it
is comes from the yuno's config — only a configured master opens the store in
exclusive mode — so the start order does not change it. The
**picker** summarises it per yuno — *Master*, *Read only*, *Master (some)* when
its treedbs disagree — and says nothing at all when a treedb could not answer:
a node older than the command replies "command not available", and calling that
read-only would lock an editor that works. Unknown therefore mounts WRITABLE,
which is the pre-7.13.0 behaviour and a reason to upgrade the node.

**Permissions are the yuno's, not the console's.** The commands run inside the
target yuno with the logged-in identity, so reading a topic needs the `read`
authz of its `C_NODE` (and `create`/`update`/`delete` to edit) in **that yuno's**
`C_AUTHZ`. A user without it gets `-403 No permission to 'read' in service
'…'` as a toast per topic, and empty tables.

**The URL carries the position.** Under a tab's route the subpath is
`<treedb>[/<topic>[/info]]` (or `<treedb>/schema`), so a reload, a browser Back
or a link shared with a colleague lands on the same treedb and topic. The first
segment is the tab's — changing it is a remount — and the rest is the hosted
view's, which routes its own topics because it is mounted with `base_route` =
`<tab route>/<treedb>`: the card icons and the landing toggle are real hash
anchors it builds itself.

Two conventions that bite when mixed up: `base_route` is a **route** (what the
shell matches and the site map lists), while the card/landing templates are
**hrefs** and must carry the `#` — without it the anchor leaves the SPA on
click. And the mount stamps its treedb into the URL with `push: false`: nobody
navigated there, so it must not become a Back entry.

## Users: who each yuno lets in

Every yuno that authenticates keeps its own users, in its `C_AUTHZ` service,
which stores them in a treedb it opens as `treedb_authzs`: each node's agent,
and each control center — the two planes of the company server are two yunos,
`controlcenter` 1996 and 1997, with a store each. So **Users** is a per-yuno
workspace like Schemas: its picker is the same nodes→yunos tree, asked of each
yuno (on expanding its node) whether it keeps users — a `C_AUTHZ` **and** its
`treedb_authzs` among its `services`; a `C_AUTHZ` without its store ("No authz
db, authz only to local access") has nothing to list — and whether it is the
**master** of that store (`treedb-info`). A yuno that reads another's store is a
**read-only replica**: the picker says so, and its tab turns every write
control off and says where users are written. The node's agent is a row too.

The identities themselves live in the IdP. What is written here is which of
them this yuno lets in, and with which roles.

A tab (`C_AGENT_USERS`) is a table of the users: roles, enabled or not,
protected (an immutable user seeded by the configuration), open sessions,
when it was created. A click on a row opens its **sheet**: its roles as
checkboxes, *Save roles*, *Disable*/*Enable*, *Delete*. *New user* asks a
username, its roles and whether to create it disabled. Every write is a
command of `C_AUTHZ` over the agent, never a raw treedb write, because
`C_AUTHZ` does more than write — disabling or deleting a user drops its live
sessions:

| Action | Sent to the yuno |
|---|---|
| read | `users`, `roles` (service `authz`), `treedb-info` (`treedb_authzs`) |
| create | `create-user username=<u> disabled=<bool>`, then one `link-nodes` per role |
| enable / disable | `enable-user` / `disable-user username=<u>` (disable is confirmed first) |
| delete | `delete-user username=<u>`, `force=1` when it holds roles (confirmed in red, naming them) |
| give / take a role | `link-nodes` / `unlink-nodes parent_ref=roles^<role>^users child_ref=users^<u>` on `treedb_authzs` |

**A role is a link, never `update-user role=`.** `update-user` writes the user
with autolink, and autolink REPLACES every link of the columns the record
names: `update-user role=owner` leaves the user with `owner` and nothing else.
So a role is given and taken one link at a time, and a user is created without
roles and linked afterwards.

**Who is checked.** The commands arrive at the yuno as the logged-in user of
the console, and two checks apply. `create-user` & co. are `SDF_AUTHZ_X`,
checked only when the yuno has `enable_command_authz` — off by default (see
`YUNO_AUTH.md` §4.5) — so today anyone the control center lets run
`command-agent` can run them, on any node. `link-nodes` is a `C_NODE` command with its OWN check (`update` on
`treedb_authzs`), always on: a console user who has no role in that store gets
*"No permission to 'update'"*, which the tab shows as the answer. That is why
a role can be given in a control center where the operator is root, and not
in a node's agent that does not know them.

Requests go in **batches** of stages under one 30 s deadline (a stage's
commands together, the next only after every one answered; a write that fails
ends its batch there), and the store is read again after every write. The
answer of each command — in the backend's own words, naming the yuno — is
shown above the table. States: `ST_IDLE` (no session), `ST_LOADING`,
`ST_READY` (the only one that takes a write), `ST_WRITING`, `ST_NO_USERS`. A
row opened while the store is being read or written opens its sheet
read-only; a dialog answered when the tab is not READY sends nothing and says
so.

### Roles: what each one grants, and for what

The same tab has a second view, **Roles** (`<tab>/roles`, a route: a link, and
what a reload keeps; the *Users* / *Roles* buttons move it). A table of the
roles of the store: what each GRANTS -- its `permission`, and each entry of its
`permissions`, a red *Deny* tag on a denied one -- and **for what**, its scope
(`only scenario_id=load-test`); who holds it; its service; enabled or
not, protected (a seed role). A click opens its **sheet**:

- id (fixed once created), description, **service** and **realm**;
- **Permissions of the service**: what the service declares (`authzs` of it,
  read once per service of the roles), each permission with the keys it may be
  scoped on -- `read-scenarios` *may be scoped on* `scenario_id`,
  `command-agent` *not scoped*. C_AUTHZ grants nothing on a key a permission
  does not declare (SDK 7.27.15), so the sheet refuses one before it is sent;
- the **permission** and *Deny*, the role's **scope** as text,
  `scenario_id=a,b; key=v` (empty: no limit), and **more permissions**, each
  with *Deny* and *Own scope*: not ticked, the entry has no `parameters` and
  the role's scope applies to it; ticked, the text is its `parameters`, and
  empty is `{}` -- unscoped, which is how a role scoped on `scenario_id`
  grants a permission that does not declare that key (`command-agent`). Up to
  1.1.6 the sheet showed both as an empty text and saved `{}` as the second:
  the role's scope, or a refusal (*scope key not declared*);
- *Role disabled*, *Save role* / *Create role*, *Delete role* -- confirmed in
  red, and off for a role that has users or child roles (take it from them
  first) and for a seed role.

| Action | Sent to the yuno (`treedb_authzs`) |
|---|---|
| read | `roles` (service `authz`), `authzs` of each service the roles name |
| create | `create-node topic_name=roles record={...}` |
| save | `update-node topic_name=roles record={...}`: every column the sheet edits, nothing else (users and child roles are links) |
| delete | `delete-node topic_name=roles record={id}` |

So letting a user run a scenario it can only watch is a role, not a code
change: with `load-test-viewer` (read) and `load-test-operator` (read and run)
in the store, the user's sheet gives or takes the second with one checkbox.
`scripts/qa.mjs --check roles` reads the view; `--check roleswrite` creates,
edits and deletes a `qa-tmp-*` role and leaves the store as it found it.

## Files: the disk of a node

**Files** (1.7.0) lists the directories of a node and reads its files. It is
on the `.ovh` plane only, because its two commands are commands of
`yuneta_agent22` (7.34.4+): `list-directory` and `read-file-chunk`. The
operator needs the permission `read-files` of agent22. It reads any directory
and any file that the user of the agents can read, and it writes nothing on the
node.

1. Click **Files** in the rail, and click a node in the picker. The picker
   lists a node only when its `agent22` is 7.34.4 or later.
2. Click a directory to open it. **Up** opens the parent directory. To open a
   directory by its path, type the path in the box and press Enter or click
   **Go**.
3. Click a file to see its first MiB as text. A file that is not text says
   so.
4. Click the download button of a file to save it.

Each node opens a tab, `C_AGENT_FILES`, pinned to that node. The directory is
a position, so it is the route of the tab: `/files/node/<node>/etc/nginx`
shows `/etc/nginx`, with each segment encoded, and `/files/node/<node>` shows
`/`. **Up**, **Go** and a click on a directory move the route, and the change
of route lists the directory. So F5 and Back keep the directory.

The table is the table of an admin view: a filter on every column, the
paginator always, and every entry of the directory in the browser. The
directories come first, then the files, each group by name. A link to a
directory opens as a directory. Every column is shown. On a phone the table
scrolls sideways to the size, the date and the rest. The size of a directory
is the size of its entry (4.0 KiB on most filesystems), as `ls -l` gives it,
not the size of what it holds.

A view asks for the first MiB of the file and shows it when it is UTF-8 with
no NUL byte. A download asks for chunks of 8 MiB, one at a time, and joins
them in the browser, which holds the whole file before it saves it. So a
download takes 512 MiB at most. A chunk refused `busy` (the link holds an
answer that is not sent yet) is asked again after 1 s, 5 times at most. So
is a listing (1.7.1, `agent22` 7.34.5+): a click on **Up** during a download
can send it while the link still holds the last chunk. When
the size or the mtime of the file changes between two chunks, the download
stops, because the file changed. **Cancel** stops a read in flight. A name
that is not UTF-8 shows `?` in place of each byte over 0x7f, and that file
cannot be read, because no command can address it by that name.

Every request goes through the shared link (`C_AGENT_LINK`), with the tag
`console_purpose: "files"`. The control center answers each one twice: first
its own dispatch ack, which the view drops unless it failed, and then the
answer of the node.

`scripts/qa.mjs --check files` checks the workspace on a real node. Give
the node in `QA_FILES_NODE` and the `.ovh` plane in `--url`. The check
reads only. It lists `/` and `/yuneta/agent`, checks that every column is
shown, shows `yuneta_agent22.json`, downloads `yuneta_agent22` whole, goes
Up, and reloads.

## Every action crosses the FSM

A DOM handler in this app does exactly two things: whatever the browser needs
synchronously (`preventDefault`, `stopPropagation`, keeping the xterm focused),
and `gobj_send_event`. The work lives in the action. That is not style — the
`machine` trace is the execution log of a yuno, so an action that bypasses the
automaton is invisible when something breaks, and the only way left to chase it
is WebSocket traffic and screenshots.

Concretely, in every view: buttons, keys that mean something, `<select>`
changes, the outside-click that closes a popover, and the observers that tell a
tab it was revealed or hidden. Two supporting rules:

- **A `kw` is plain JSON.** The trace dumps it, and a gobj / widget / DOM node
  is circular — serializing one throws, so the first casualty is the trace the
  FSM exists to feed. Pass an identity (`{node, yuno_id}`, `{seq}`, `{kind}`)
  and resolve it inside the action.
- **A deferral is a posted event, not a `setTimeout(…, 0)`** — `gobj_post_event`
  arrives named in the trace. A `C_TIMER` is for a real time (a watchdog, an
  interval); `set_timeout_periodic` gives the auto-refresh tick its own
  `EV_TIMEOUT_PERIODIC`, which the `timer_periodic` trace level silences on its
  own.

Two deliberate exceptions, both commented where they live: xterm's `onData`
(a byte stream, not an action — one event per keystroke would bury the tab's
trace under the typing) and Tabulator's `ajaxRequestFunc` (a data source that
must return a Promise). Where the browser needs an answer the action cannot
give — Tab completion deciding `preventDefault` — the action reports through
`priv` and the handler reads it back.

## Logical DOM names

Every block a gclass builds carries a name in `UPPER_SNAKE`, so the tree is
self-describing in the browser Inspector: a bare `<pre class="is-size-7 mb-2">`
tells you nothing, `CONSOLE_COMMENT` tells you what it is. The case is the
namespace — **uppercase = logical block, lowercase = styling** (Bulma today,
anything else tomorrow) — and the logical name comes first in the attribute.

**Each view owns a prefix, and no two share one.** The picker of the
Statistics/Schemas tree used to write `STATS_TOOLBAR` / `STATS_REFRESH` while
the cards view wrote `STATS_CARD`, so `.STATS_REFRESH` matched a control in a
view that does not own it — which is exactly what these names exist to prevent:

| Prefix | View |
|---|---|
| `CONSOLE_` (+ `HELP_`, `HISTORY_`) | `C_AGENT_CONSOLE` — the Commands console |
| `NODES_` | `C_NODES` — the flat node picker |
| `STATNODES_` | `C_STATS_NODES` — the nodes→yunos tree picker |
| `USERS_` | `C_AGENT_USERS` — the users of one yuno |
| `SCENARIOS_` | `C_SCENARIOS` — the scenarios of the control center |
| `MONITOR_` | `C_AGENT_MONITOR` — the live view of a scenario (graph and cards) |
| `TTY_` | `C_AGENT_TTY` — the terminal |
| `TREEDB_`, `TREEDB_VIEW_` | `C_AGENT_TREEDB` (the tab) and `C_AGENT_TREEDB_VIEW` |
| `ACCOUNT_`, `PREF_`, `SK_`, `ABOUT_`, `DIAG_` | `C_ACCOUNT_VIEW` — its four sections |

They are primarily debug aids, but styling them is fine where useful (the
`.CONSOLE_INPUT_ROW` and `.MONITOR_CARD` rules in `src/app.css`). Tabulator cells
are drawn from HTML strings by formatters, so their names live in those strings
(`NODES_HOST`, `STATNODES_YUNO`, `USERS_NAME`).

**Button size: the default, or bigger — never `is-small`.** A small control is
hard to hit, and on a phone it makes the action look like chrome. The one
exception left in this app is `TTY_KEY`, the mobile key bar: nine keys have to
fit across a 360px screen, which is the dense-grid case. It says so in the code.

## i18n

Every text goes through i18n **and must be able to change language** (the full
contract is in gobj-ui's README, "Conventions → i18n"). Here: the Preferences page
switches i18next and calls `yui_shell_language_changed(shell)`, and the views
that build DOM imperatively — the three Tabulator tables above all — subscribe
to the shell's `EV_LANGUAGE_CHANGED` and re-render in their action. A `title`
needs `data-i18n-title`; a fresh nav submenu needs a `refresh_language()` after
`yui_shell_set_submenu` (without it the node tabs render the RAW KEY);
Tabulator's own chrome goes through `yui_tabulator_lang()`.
`npm run validate-locales` runs on every build and fails on a duplicate key or a
key used and not defined.


## Build & run

```bash
cd yunos/js/gui_agent
npm ci             # exactly what package-lock.json holds
npm run dev        # vite dev server
npm run build      # production bundle into dist/
npm test           # the tests of the app (vitest)
npm run qa         # drive the DEPLOYED plane in a real browser
```

The bundle is three chunks, by who changes them (`chunk_of()` in
`vite.config.js`): `vendor-*.js` (the third-party libraries), `yuneta-*.js`
(`@yuneta/gobj-js` and `@yuneta/gobj-ui`) and `index-*.js` (this app), plus the
one stylesheet. The page loads the three before the login, as it loaded the one
file before 1.6.2; what changes is a release: a chunk that did not change keeps
its name, so after a release of the app alone a browser that had the page
downloads `index-*.js` (132 kB gzip) and not the 1.37 MB of the whole.

`npm test` covers the data-in/data-out half of the app — versions, the
`list-agents` parser, the quote-aware command splitter, shortkey expansion, the
command history -- and the wiring of the gclasses over doubles: the login
service against a BFF double, `src/login.test.js` the real login form in jsdom,
`src/login_form.wiring.test.js` that form's life with the real login service,
and `src/real_transport.wiring.test.js` an identity refused through the real
`C_IEVENT_CLI` over a socket double. What needs a shell and a real backend is
`scripts/qa.mjs`'s job instead.

`src/c_agent_login.body.test.js` compares its copy of the BFF's `error_code`
catalog with `kernel/c/root-linux/src/c_auth_bff.h`. It finds the header only
when this repo is the `yunos/js` submodule of yunetas, so run it there:

```bash
git clone --recurse-submodules https://github.com/artgins/yunetas
cd yunetas/yunos/js/gui_agent
npm ci && npm test
```

In a checkout of yunos-js alone that one test is skipped, and the report counts
it as skipped; `npx vitest run --reporter=verbose` prints the reason. The other
tests of the catalog then use the copy.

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
`src/wrapper_keys.test.js` ties the three lists of this app
(`PREF_SEGMENT_I18N_KEYS`, `HISTORY_SORT_I18N_KEYS`,
`USERS_ROLE_FIELD_I18N_KEYS`) to the calls of the helpers that hand them to
`t()`. It reads a key as `validate-locales` does: a literal, a const followed
to its literals (a key reached through a table), and a read marked with a list
as every key of that list. A call it cannot see fails it, with its line: a
helper used other than called by its name (an alias, a table of functions,
`.call()`, a callback):

```js
role_input("USERS_ROLE_REALM", FIELD_KEYS.realm);           // read: a const table
role_input("USERS_ROLE_REALM", /* i18n: USERS_ROLE_FIELD_I18N_KEYS */ key);  // read: the list
const field = role_input;                                    // fails: its calls are not seen
```

## Roadmap

The phased build-out is **done**: scaffold (shell + nav), the Commands console,
BFF/OIDC authentication, the PTY Terminal, the Schemas editor, the Users
workspace and the Scenarios all ship. What is open:

| Open item | Note |
|---|---|
| **Operating yunos from the GUI** | The agent's own job — `kill-yuno` / `run-yuno` / `play-yuno`, binaries, configs, snaps — is reachable only by TYPING into Commands. The one exception is the Schemas tab's *Apply*, which drives the restart itself. A workspace over the existing nodes→yunos tree is the natural home. |
| **Counters *Reset* on app gclasses** | `stats-yuno stats="__reset__"` only lands where the gclass honours it; counters kept in private fields behind `mt_reading` need their own `mt_stats(__reset__)`. Backend work, not a GUI bug. |
| **The peaks of a scenario run** | The control center records every step of a run, not the rates the console measured while it ran. |
| **Terminal key bar on iOS / old Android** | Browsers without `interactive-widget=resizes-content` still overlay the on-screen keyboard; the bar needs pinning to `visualViewport` there. |

## Status

**Live**, in **five primary workspaces** — **Commands** (`C_AGENT_CONSOLE`),
**Terminal** (`C_AGENT_TTY`, xterm.js over the agent PTY), **Schemas**
(`C_STATS_NODES` tree picker + `C_AGENT_TREEDB`, the gobj-ui treedb editor over
the routing adapter), **Users** (`C_STATS_NODES` tree picker +
`C_AGENT_USERS`) and **Scenarios** (`C_SCENARIOS` list, the tree of yunos,
`C_AGENT_MONITOR` live view: see the section above), and on the `.ovh` plane
**Files** (`C_AGENT_FILES`, see the section above). Preferences left the rail
for the avatar menu (`/preferences`). **Commands** and **Terminal** share the
flat pattern: a node-picker tab (`C_NODES`) plus one closable tab per selected
node. Commands/Schemas/Users require agent **≥ 7.7.0**; Terminal works on any
version (needs the `open-console` authz — an admin role). **Schemas** picks
yunos from the tree and opens one treedb-editor tab per yuno, routed through
`C_AGENT_TREEDB_LINK` (see the section above); each tab discovers that yuno's
treedbs and declares them as a **tree of nodes** (`C_YUI_NODE` rooted at the
tab's route, one `link` child per treedb whose viewer is
`C_AGENT_TREEDB_VIEW`), `treedb_system_schema` first; how that depth is drawn
— stacked strips, a "← yuno", or a breadcrumb — is the operator's choice in
**Preferences → Navigation** and applies to the open tabs live. The counters
of a set of yunos, which the Statistics workspace showed until 0.29.0, are now
the **cards** of a scenario: tick the yunos in the Scenarios tree. Selecting a
tab focuses its input (Commands) / xterm (Terminal); node tabs carry a
green/red connection dot; the last-active tab is remembered per workspace.
Commands and Terminal both carry a per-tab **font-size** control (temporary)
over a shared default set in Preferences. Browsing the DATA of an application
treedb is **not** part of this app — that is the separate `gui_treedb` SPA;
what lives here is schema editing. See the `CHANGELOG.md` (repo root) for the
per-cycle detail.

## Changes

This yuno is JavaScript and deploys independently of the SDK (see
`deploy-com.sh`). The per-release detail lives in this repo's own
`CHANGELOG.md` (repo root); this section keeps the durable, feature-level
summary.

### 0.8.1

- **A yuno tab names its NODE too** — `yuneta_agent · node-a`. Every node runs
  a `yuneta_agent`, so two tabs of two nodes read the same and there was no way
  to tell which one you were typing into. The yuno stays first: it is what was
  picked and what the eye scans for, and a tab strip truncates at the end.
- **The strip of treedbs remembers what each one had open**
  (`remember_position`, gobj-ui 6.2.1). Opening a topic, moving to a sibling
  treedb and coming back landed on the cards, with browser Back the only way to
  the table that was there. The strip is a row of tabs and a treedb has a
  position inside it, so the item points at it.

### 0.8.0

- **The Schemas workspace edits a schema as a schema**, not as the three flat
  topics that store it: gobj-ui's `C_YUI_SCHEMA_EDITOR` is the landing of
  `treedb_system_schema` (segment `edit`; the raw tables keep `raw` and their
  own names). Columns in declared order and reordered by dragging, flags as
  checkboxes that say what they do, the schema drawn from the records being
  edited, a check of what the treedb would refuse, an export as the C literal,
  an import shown as a plan. **Both versions travel with every write** —
  `topic_version`, without which the restart succeeds having changed nothing,
  and `schema_version`, which publishes the schema — and the Apply confirmation
  reports what the check found, because Apply is the restart.
- **The routing adapter echoes CREATED for a create** (`update-node` +
  `options.create` is an upsert), so a sibling view stops answering that its
  table is missing a row.
- **The first route of a mount is applied**: `null` and `""` were read as one,
  so the route that decides a treedb's landing never arrived.

### 0.7.0

- **Every action crosses the FSM.** Executing a command, the whole Preferences
  page, the Terminal key bar and the Statistics toolbar used to do their work in
  DOM closures, invisible to the `machine` trace. See *Every action crosses the
  FSM* above for the contract, including its two commented exceptions.
- **The Statistics auto-refresh is a periodic `C_TIMER`**, so its tick is
  `EV_TIMEOUT_PERIODIC` and the `timer_periodic` trace level silences it;
  deferrals are posted events (`gobj_post_event`), not `setTimeout(…, 0)`.
- **The DOM names itself**: a logical `UPPER_SNAKE` class on every meaningful
  block, one prefix per view (see *Logical DOM names*), and `is-small` gone from
  every button except the mobile key bar.
- **The login screen is static** — no drifting orbs, no rotating spark, no
  fade-in, no transitions.
- **First unit tests** (`npm test`, 43 of them) over the new
  `src/agent_helpers.js`, which also de-duplicated nine functions that had been
  copied between the views.
- Removed: `src/c_gui_agent_view.js`, a Phase-0 placeholder view no route used.

### 0.6.0

- **Configurable console font size.** The Commands response pane
  (`CONSOLE_RESPONSE_TEXT`) gained the size control the Terminal already had:
  the `CONSOLE_STATUS_ROW` holds **A− / [N px] / A+** buttons that nudge **this
  console's** live size — TEMPORARY and per-console, never persisted, so
  reopening the tab returns to the default. The shared DEFAULT is a "Console
  font size" stepper in **Preferences**, persisted in
  `localStorage["console_font_size"]`, clamped to [8, 28] (default 12); each
  console seeds its live size from it on (re)open.
- **Command history is one shared list across all nodes.** The store was
  already global (`agent_config.cmd_history`), but each per-node console kept
  the snapshot taken at open and persisted *that* on every add — so a command
  run in one node clobbered history added from another (last-writer-wins) and
  already-open consoles never saw each other's commands. Every point of use now
  re-syncs from the shared store first (`sync_history_from_store`: add, remove,
  recall start, history-popover open), so adds merge onto the latest global
  list and Up/Down + the popover in any node reflect commands run in every
  other node.

### 7.7.0 cycle

- **Terminal mobile key bar.** A phone's on-screen keyboard has no Esc / Tab /
  Ctrl / arrow / Home-End keys, so on mobile the PTY console couldn't complete
  (Tab), walk history (↑ ↓), edit the line (← →) or interrupt (^C) — everything
  works on desktop, where physical keys already reach `onData`. `c_agent_tty.js`
  shows a two-row accessory bar (`is-hidden-tablet`, so desktop is unaffected)
  at the **top** of the card, under the toolbar: **^C | / - _ Home End Paste**
  over **Kbd Esc Tab Ctrl ← ↑ ↓ → ↵**, each key injecting the exact byte
  sequences through the same `send_keys` path (Enter ↵ is double-width with an
  enlarged glyph). **Ctrl** is a sticky modifier — arm it, then the next key
  (bar or soft keyboard) is sent as its control byte. **Kbd** toggles the
  browser soft keyboard, which is **opt-in** (`inputmode="none"` on xterm's
  hidden textarea): tapping the terminal focuses it without summoning the
  keyboard, so the whole screen stays for output until you ask to type; a
  tablet rotated past the Bulma breakpoint (bar hidden) restores normal input
  mode. **Paste** reads the clipboard (user gesture + permission; ✗ on denial)
  into the PTY via `term.paste()`. Buttons fire on `pointerdown` +
  `preventDefault`, so the xterm keeps focus. The viewport meta declares
  `interactive-widget=resizes-content`, so the on-screen keyboard shrinks the
  layout viewport and the terminal reflows above it. _Follow-up: browsers
  without `interactive-widget` support (older Android WebViews, current iOS
  Safari) still overlay — pin the bar to `visualViewport` there._
- **Terminal refit on resize (client-only).** The xterm was fit once at open
  and frozen: resizing the browser window or the devtools pane clipped the
  prompt out of view (xterm's scroll moves its buffer, not the DOM). A
  `ResizeObserver` on the host refits on every change — devtools/window
  resize, keyboard open/close, rotation — re-pinning the viewport to the
  prompt when it was following the bottom. The node PTY geometry stays
  **frozen** at `open-console`, the same contract as a native terminal running
  ycommand (a `resize-console`/SIGWINCH path was built and removed the same
  cycle in favour of this browser-only fix).
- **Terminal touch scrolling (mobile).** xterm has no touch scrolling: touches
  land on `.xterm-screen` (canvas) whose scrollable `.xterm-viewport` is a
  sibling, not an ancestor, so a finger drag scrolled nothing and Android
  turned it into pull-to-refresh. `tty_touch_scroll.js` owns the drag
  (`preventDefault` + `term.scrollLines()`, natural direction, sub-row deltas
  accumulated) and suppresses the native long-press menu (Translate/Cut/…)
  while a touch is in flight. An earlier long-press word-selection +
  Copy/Paste bubble fought that native UI and was removed; mobile paste is
  the key bar's Paste key, desktop selection/right-click stay native.
- **Commands input row on top + smart history.** `CONSOLE_INPUT_ROW` (+ its
  typing hint) moved to the top of the card (popovers open downward now). The
  history is **deduped** `{cmd, count, last}` (a re-run bumps the counter and
  moves the entry to the front, so ↑/↓ never repeats; the legacy plain-string
  format is normalized on load). The history popover sorts by **Recent** or
  **Frequent** (choice persisted in the browser) and each row shows ×N plus
  two actions: **+** preloads `add-shortkey key= command="<cmd>"` with the
  caret on `key=` (name it, Enter — the existing local command creates the
  shortkey), and **✕** deletes the entry from the persisted history.
- **Responsive window-manager dock.** `__window_manager__` is created in
  `responsive` mode (gobj-ui 2.1.9): floating bottom-left on desktop, an inline
  taskbar row in the shell's free `bottom-sub` zone on mobile so it sits above the
  primary menu instead of covering it.
- **Global Tabulator CSS.** Tabulator theme fixes moved to the library
  (`@yuneta/gobj-ui/src/tabulator.css`); the Nodes active-row uses the shared
  `.yui-row-active` class.
- **Statistics per-card Reset.** Each Statistics card gained a broom-icon **Reset**
  button that sends `stats-yuno id="<yuno>" stats="__reset__"` for that yuno; the
  zeroed values return on the same stats-answer path and refill the card. Effective
  only where the gclass honours `__reset__` (kernel iogate/channel/gates); app
  gclasses that keep counters in private fields surfaced via `mt_reading` need their
  own `mt_stats(__reset__)` — a pending backend review, not a gui bug.
- **Dev monitor Copy + Expanded (inherited).** From gobj-ui: a **Copy** button
  (copies the visible traffic) and an **Expanded** JSON view with Schema/Data/
  Metadata section toggles in the Developer window.
- **Account menu + adaptive dialogs.** The account (avatar) menu holds
  **Preferences** first (the `/preferences` route — it went back to the menu
  when the rail was reserved for the four workspaces), then Developer,
  **Site map**, **About** and Sign out. **About** opens as the standardized gobj-ui
  **adaptive dialog** (2.1.12): a centered card with the close **X top-right** on
  desktop, a full-screen sheet with a **back arrow top-left** on mobile; the popup
  backdrop was lightened (2.1.13). App at **0.2.0**.

### 7.6.8 cycle

- **Statistics (tree picker + cards).** The Statistics workspace picker is a
  **nodes→yunos tree** (`C_STATS_NODES`): each node (`list-agents`, ≥ 7.7.0)
  expands to its running yunos (`list-yunos` per node), and a checkbox on a yuno
  row selects it. Selected yunos' `SDF_RSTATS` counters render as **cards**
  (`C_AGENT_STATS`, `stats-yuno id=<yuno>`) — a single tab holding a card per
  selected yuno (default), or a tab per yuno (Preferences toggle). Fetches are
  tagged `console_purpose` + `console_node` + `console_yuno` (echoed in
  `__md_iev__`) so each answer updates exactly its own
  card and other panels ignore it. Integer counters get fixed "." grouping
  (Intl-free — the `navigator.language` crash landmine). The cards **auto-refresh**
  on a timer (default 2 s, Preferences "Auto-refresh stats", 0 = off; a deliberate
  opt-in exception to the no-polling rule — polls only the visible tab's current
  cards while the link is up) and a counter that **changed** since the last
  refresh is accented for that cycle. `C_YUI_UPLOT` time-series charts remain a
  possible follow-up.
- **TreeDB removed.** TreeDB browsing now lives in the dedicated `gui_treedb`
  SPA; the placeholder menu and the blocked `C_TREEDB_GATE`/`C_TREEDB_PANEL`
  adapters (plus the `C_YUI_TREEDB_*` registrations) were dropped from this app.
- **Multi-agent Console.** One top-sub tab per selected node (built on
  gobj-ui's runtime nav API); each tab is a `C_AGENT_CONSOLE` pinned to that
  node — red when disconnected, closable. On F5 (or landing on the console
  home) the exact open node is restored from the route subpath, falling back
  to the first open node.
- **Command helper.** A per-node `help` cache drives Tab completion (command
  name *and* parameters), a live signature/description hint, and a **“?”
  popover** of available commands. Up/Down recall shell-style **command
  history**, global to all nodes (persisted in the browser); a **history
  popover** lists recent commands. No polling — the node list refreshes on
  demand.
- **Shortkeys.** Like ycli, the first token of a command is looked up in a
  persistent `{key: template}` dict; a match expands to the template with
  `$1 $2 …` replaced by the following positional args (quote-aware). Seeded
  with ycli's defaults (`s` → `stats-yuno yuno_role=logcenter`, `ss`, `r`,
  `tt`, `error "text"` → a `logcenter` search). Global to all nodes; the
  history recalls the shortkey you typed, not the expansion. Manage them in
  **Preferences → Shortkeys**: a list with a per-row trash button and an add
  form (key + command). Power users can also type the local commands
  `shortkeys` (list), `add-shortkey key=<k> command="<template>"` and
  `remove-shortkey key=<k>` in the console — handled client-side, never sent to
  the agent. The manager was moved off the console input row so the command
  input stays full-width on mobile.
- **Answers.** Commands are sent from the shared `agent_link` service (honoring
  the inter-yuno contract), so the agent's real asynchronous answer routes back
  (not just the controlcenter dispatch ack). Table answers render on Tabulator;
  a `display_mode` toggle switches table vs raw JSON (like `ycommand`); the
  comment line under the input shows only on errors.
- **Mobile & theme.** Clear (✕) moved out of the input to its own button (no
  accidental taps); icon-only Execute on mobile; full-width help/history
  popovers; a terminal (`>_`) icon for the Console nav tab and Execute button;
  theme-aware response panes and active rows for dark mode.
- **Nodes.** Compact searchable/sortable nodes list on Tabulator with
  active-row highlight and a single search+refresh toolbar line. The host
  and the uuid of a row are link-coloured: a click on one opens the node,
  each by its own key. A click on the role or the version shows the record
  of the node in a dialog: its card as the control center has it
  (`list-agents expand=1`), as json, without `__md_iev__` (1.5.5).
- **Session.** Silent recovery after a sleep/reconnect NAK (refresh + reopen)
  instead of dropping to the login screen. A **transient** BFF outage during a
  token refresh (unreachable / 5xx, e.g. while a node reboots) is likewise
  ridden out: the session, shell, link and open views are kept and the refresh
  retries with backoff (5s→60s), and so does a 429, the BFF's
  `auth_rate_limited` or one of a proxy, with no BFF json or with a json and
  an `error_code` of its own (it is `auth_rate_limited` too: a 429 is a 429,
  and a code of its own, which reads as a denial, does not end the session). A retry waits for the
  `Retry-After` of the answer when it is longer than the backoff, up to 5
  minutes. The `Retry-After` read is the one of RFC 9110: delay-seconds
  (digits, no sign, no fraction, of any length: `000000000030` is 30 seconds,
  and eleven nines are as long a wait as ten, though the BFF passes on ten at
  most), or an HTTP-date in its three forms, as the BFF reads them
  (IMF-fixdate `Sun, 06 Nov 1994 08:49:37 GMT`, rfc850-date
  `Sunday, 06-Nov-94 08:49:37 GMT`, asctime-date `Sun Nov  6 08:49:37 1994`,
  all GMT) that is a real date with the day name of that date. The two-digit
  year of an rfc850-date is the latest one with those digits that is not more
  than 50 years ahead, to the second: on 2026-10-31 `06-Nov-76` is 1976, and
  in 2060 `05` is 2105. Anything else is ignored, and the WARNING says so. A 429 whose
  `Retry-After` is longer, or the fifth 429 since the last refresh that
  landed, ends the session with `auth_rate_limited` on the login form. (A
  browser reads `Retry-After` from a BFF on another origin only when the BFF
  sends `Access-Control-Expose-Headers: Retry-After`.) A denial the BFF gives
  with its `error_code` (a 4xx) logs out, and so does an `error_code` a retry
  would give again (`token_too_large`, `auth_unexpected_error`,
  `auth_config_error`, `internal_error`), with its message on the login form.
  A code no locale knows (a newer BFF), at a login or a refresh, shows a
  generic text on the form, and the BFF's own text goes to the log as a
  WARNING, the only place that says what was refused:
  `BFF login denied: code_of_a_newer_bff (what the newer BFF says)`. A code
  the app translates stays an INFO (the BFF logged the cause itself).
  An answer that is not the BFF's json (a page of a proxy, a json with neither
  `success` nor `error_code`) is `auth_bad_response`, logged as a WARNING, and
  retried the same way; the fifth such answer since the last refresh that
  landed ends the session and the login form says it (answers of another kind
  in between do not start the count over). The answer of a request made for an
  earlier session (a refresh in flight while the user logged out and in again)
  is dropped. **A logout in flight** (`ST_LOGGING_OUT` of `C_AGENT_LOGIN`)
  lets no refresh out, and an identity NAK then asks for none; a login asked
  for meanwhile (the form shows as soon as a session is refused) waits for the
  logout to settle, so the cookies the logout clears are cleared before the
  new ones are written, and only the end of that logout ends the session.
  A logout asked for while the login is in flight (`ST_WAIT_TOKEN`) waits
  for the login and goes out when it settles, so the cookies the login set
  are cleared too. A logout the BFF did not answer with success still ends
  the session here, and the login form says what is left, with the cause. An
  error of the BFF clears the cookies like every answer to a logout, a 400 or
  a 5xx alike, so the session may only be open at the identity server: *"the
  session may still be open at the identity server"* (`cookies_cleared` true
  in `EV_LOGOUT_DONE`). The Origin it refuses (a 403 of an `allowed_origin`
  that does not name this origin), a page of a gateway or no answer leave the
  cookies, and a reload may restore the session: *"the server did not end the
  session"*. Either way the log has a WARNING (the peer did it, no contract
  of the app is broken). A logout that settles with the form up gives the form
  back, unless the login that waited for it goes out next (`EV_LOGOUT_DONE`
  says so, `login_follows`). **The login form with a session alive:** the
  form comes back, *"cannot connect - reconnecting"*, when the first open of
  the link fails after the login was accepted. A login handed in there
  replaces the session: the logout goes first and the login when it settles,
  with the form busy across the two. The link opening at last takes the form
  away, and a session denied in that window stops the link. **An identity the
  control center refuses again** after a refresh ends the session, and the
  form says *"Login failed: Authentication required"* in the language of the
  app; what the control center said is in the log, as a WARNING. One refresh is in flight at a time: a refresh asked for or
  the refresh timer while one is in flight sends nothing more (two at once
  would carry the same refresh token, and an IdP that revokes a refresh token
  used twice ends the session). Mirrors gui_treedb.
- **Developer monitor & window manager.** The avatar → **Developer** window was
  reworked (in gobj-ui) from a raw traffic dumper into a yuno-monitor console: a
  folding **bullet** traffic log, a persistent view selector (Detailed / Compact
  / Name only), direction + free-text + hide-periodic filters, per-event mute,
  and a live stats strip. Its host `C_YUI_WINDOW` got neutral theme-aware chrome
  (SVG minimize / maximize / close, mobile full-screen sheet) and now opts into a
  new **dock / taskbar** (`C_YUI_WINDOW_MANAGER`): this app creates the
  `__window_manager__` service at startup, so minimizing the Developer window
  sends it to a dock chip (`yi-terminal` icon) that restores or closes it. The
  dock is created in **responsive** mode: a floating bar pinned bottom-left on
  desktop (where the bottom is clear), and an inline taskbar row in the shell's
  free `bottom-sub` zone on mobile (the primary menu owns the `bottom` zone), so
  it never covers the menu. Detail in the gobj-ui CHANGELOG (2.1.1–2.1.9).

- **Tabulator styling is global.** Tabulator is a first-class element across the
  yunos, so its theme fixes live in the library (`@yuneta/gobj-ui/src/tabulator.css`:
  dark-theme tree control + the reusable `.yui-row-active` row highlight) rather
  than in this app's `app.css`. The Nodes active-row uses the shared
  `.yui-row-active` class.
