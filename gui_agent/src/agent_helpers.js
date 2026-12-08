/***********************************************************************
 *          agent_helpers.js
 *
 *      The logic of this console that is DATA IN, DATA OUT: no gobj, no
 *      DOM, no i18next, no imports at all. Two reasons it lives here
 *      instead of inside the views.
 *
 *      1. It is the part that can be TESTED. Everything else in this app
 *         needs a running yuno, a shell and a backend answering over a
 *         websocket, which is what `scripts/qa.mjs` is for; these are
 *         plain functions with edge cases, and edge cases are what a unit
 *         test is good at (see agent_helpers.test.js). Same split
 *         gui_treedb made with `tranger_helpers.js`.
 *
 *      2. Five of them were DUPLICATED verbatim between the two node
 *         pickers (`version_tuple` / `version_gte` / `version_cmp` /
 *         `node_id` / `parse_agent_line`) and `esc` sat in three files.
 *         Identical copies today, and the kind of thing that quietly
 *         diverges the first time one of them is fixed.
 *
 *      What deliberately did NOT move here: anything reading a gobj attr
 *      or touching the DOM. `expand_shortkey` stays in the console
 *      because it reads the shortkey dict off the config service; what
 *      moved is its pure half, `apply_shortkey(shortkeys, cmd)`.
 *
 *          Copyright (c) 2026, ArtGins.
 *          All Rights Reserved.
 ***********************************************************************/


                    /***************************
                     *      Versions
                     ***************************/


/***************************************************************
 *  A dotted version as numbers. Missing or non-numeric components
 *  count as 0, so "7.7" and "7.7.0" compare equal and a stray
 *  "7.x.1" does not throw. Split at '-' too, as version_cmp() of
 *  the SDK: a yuno's version carries the SDK after a '-'
 *  ("1.9.1-7.27.11"), and "1-7" read as 1 lost the SDK's major.
 ***************************************************************/
function version_tuple(v)
{
    return String(v || "").split(/[.-]/).map((x) => parseInt(x, 10) || 0);
}

/***************************************************************
 *  Is a >= b? ("7.7.0" >= "7.7.0" -> true). An empty `b` accepts
 *  everything, which is how the Terminal workspace lists nodes of
 *  every agent version while Commands/Statistics/Schemas ask for
 *  7.7.0 (the marker of controlcenter command/stats forwarding).
 ***************************************************************/
function version_gte(a, b)
{
    if(!b) {
        return true;
    }
    let A = version_tuple(a);
    let B = version_tuple(b);
    let n = Math.max(A.length, B.length);
    for(let i = 0; i < n; i++) {
        let d = (A[i] || 0) - (B[i] || 0);
        if(d !== 0) {
            return d > 0;
        }
    }
    return true;
}

/***************************************************************
 *  Tabulator column sorter: compare two dotted versions NUMERICALLY,
 *  so 7.10.0 sorts above 7.9.0 — which a plain string sort gets
 *  backwards. Returns the ascending delta; Tabulator flips it for a
 *  "desc" sort.
 ***************************************************************/
function version_cmp(a, b)
{
    let A = version_tuple(a);
    let B = version_tuple(b);
    let n = Math.max(A.length, B.length);
    for(let i = 0; i < n; i++) {
        let d = (A[i] || 0) - (B[i] || 0);
        if(d !== 0) {
            return d;
        }
    }
    return 0;
}


                    /***************************
                     *      Nodes
                     ***************************/


/***************************************************************
 *  A node's id for selection and routing: the hostname when the
 *  agent reports one, else its uuid.
 ***************************************************************/
function node_id(n)
{
    return (n && (n.host || n.uuid)) || "";
}

/***************************************************************
 *  What makes ONE ROW one row, which is not what addresses it.
 *
 *  Neither key is unique on a control center that has old nodes on it:
 *  a fleet upgraded from an image shares one uuid across every machine,
 *  and four raspberries answer to the hostname `board-slave`.  So a
 *  table indexed by either collapses rows that are different nodes --
 *  and a table cannot show what it has merged.  The three fields
 *  together do separate them, and that is all this is for: it is the
 *  ROW's identity, never an `agent_id` (the operator picks that by
 *  clicking the column that disambiguates their case).
 ***************************************************************/
function node_row_key(n)
{
    if(!n) {
        return "";
    }
    return [n.uuid || "", n.role || "", n.host || ""].join("\u001f");
}

/***************************************************************
 *  One `list-agents` line into a node record. The agent answers
 *  free text, e.g.
 *
 *      Yuneta agent (yuneta_agent, 7.12.0) UUID:abc-123 HOSTNAME:'nitro'
 *
 *  so this is four regexes and no assumptions: a field that is not
 *  there comes back as "" rather than undefined, because these values
 *  reach Tabulator cells and a `undefined` renders as the word.
 ***************************************************************/
function parse_agent_line(s)
{
    s = String(s || "");
    let uuid = (/UUID:(\S+)/.exec(s) || [])[1] || "";
    let rv   = /\(([^,]+),\s*([^)]+)\)/.exec(s);
    let host = (/HOSTNAME:'([^']*)'/.exec(s) || [])[1] || "";
    return {
        uuid:    uuid,
        role:    rv ? rv[1].trim() : "",
        version: rv ? rv[2].trim() : "",
        host:    host
    };
}


                    /***************************
                     *      Answers
                     ***************************/


/***************************************************************
 *  The command that an answer answers: the `command` of the top
 *  frame of its `__md_iev__.command_stack`, "" when there is none.
 *
 *  Read by SHAPE, never with the strict kw readers. A node writes
 *  that stack -- the control center relays the `__md_iev__` of an
 *  agent as it is -- so it can be missing, a text, a number, or carry
 *  a `command` that is not a text; a stream frame has none at all.
 *  msg_iev_get_stack() hands such a value back as it is, and
 *  kw_get_str() over it logs an ERROR ("kw must be list or dict",
 *  "MUST BE a json str"), in every panel subscribed to the link and
 *  for every frame.
 ***************************************************************/
function answered_command(kw)
{
    let md = (kw && typeof kw === "object") ? kw.__md_iev__ : null;
    let stack = (md && typeof md === "object") ? md.command_stack : null;
    let top = Array.isArray(stack) ? stack[0] : null;
    return (top && typeof top === "object" && typeof top.command === "string") ? top.command : "";
}


                    /***************************
                     *      Rendering
                     ***************************/


/***************************************************************
 *  HTML-escape a value that goes into a formatter's markup string.
 *  Tabulator formatters and the stats cards build HTML by hand, and
 *  every string in them comes from an agent — a role, a hostname, a
 *  counter name — so it gets escaped.
 ***************************************************************/
function esc(s)
{
    return String(s == null ? "" : s).replace(/[&<>"]/g, (c) => {
        return {"&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;"}[c];
    });
}

/***************************************************************
 *  Format a counter. Integers get "." thousands grouping with a
 *  FIXED separator, never `Intl` + `navigator.language`: a browser
 *  reporting a non-standard language throws `RangeError: invalid
 *  language tag` there, and Playwright's firefox reports the literal
 *  string "undefined" (which is how this app learned).
 ***************************************************************/
function fmt_value(v)
{
    if(v === null || v === undefined) {
        return "";
    }
    if(typeof v === "number" && Number.isInteger(v)) {
        let neg = v < 0 ? "-" : "";
        let s = String(Math.abs(v));
        return neg + s.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
    }
    return String(v);
}


                    /***************************
                     *      Console commands
                     ***************************/


/***************************************************************
 *  Split a command line into tokens, quote-aware ('…' and "…"),
 *  the way ycli does it. Empty quotes ARE a token — `error ""`
 *  passes an empty argument on purpose — which is what `has`
 *  tracks: a token is emitted because something was seen, not
 *  because characters accumulated.
 ***************************************************************/
function split_args(s)
{
    let tokens = [];
    let cur = "";
    let has = false;      /*  saw a char (even in empty quotes) → emit a token  */
    let quote = null;
    for(let i = 0; i < String(s || "").length; i++) {
        let ch = s[i];
        if(quote) {
            if(ch === quote) {
                quote = null;
            } else {
                cur += ch;
            }
            has = true;
        } else if(ch === "\"" || ch === "'") {
            quote = ch;
            has = true;
        } else if(ch === " " || ch === "\t") {
            if(has) {
                tokens.push(cur);
                cur = "";
                has = false;
            }
        } else {
            cur += ch;
            has = true;
        }
    }
    if(has) {
        tokens.push(cur);
    }
    return tokens;
}

/***************************************************************
 *  ycli's shortkeys: the FIRST token of a command is looked up in a
 *  {key: template} dict, and a hit expands to the template with
 *  `$1 $2 …` replaced by the following positional args.
 *
 *  The substitution runs HIGH TO LOW on purpose: replacing $1 first
 *  would eat the "$1" inside "$10" and leave a stray "0".
 *
 *  No match (or no dict) returns the command untouched — a shortkey
 *  manager must never swallow what the operator typed.
 ***************************************************************/
function apply_shortkey(shortkeys, cmd)
{
    if(!shortkeys || typeof shortkeys !== "object") {
        return cmd;
    }
    let tokens = split_args(cmd);
    if(tokens.length === 0) {
        return cmd;
    }
    let key = tokens[0];
    if(!Object.prototype.hasOwnProperty.call(shortkeys, key)) {
        return cmd;
    }
    let out = shortkeys[key];
    let args = tokens.slice(1);
    for(let i = args.length; i >= 1; i--) {
        out = out.split("$" + i).join(args[i - 1]);
    }
    return out;
}

/***************************************************************
 *  Normalize a persisted command history into deduped entries
 *  `{cmd, count, last}`, most-recently-used first.
 *
 *  It accepts the LEGACY format too — a plain array of strings with
 *  repetitions — because a browser that used an older build still
 *  holds one: duplicates collapse into a single entry whose `count`
 *  is the number of occurrences, and the original order survives via
 *  a synthetic descending `last`.
 *
 *  `now` is a parameter so a test can pin it; callers omit it.
 ***************************************************************/
function normalize_history(list, now)
{
    let entries = [];
    let index = {};
    let stamp = (now === undefined) ? Date.now() : now;
    for(let it of (Array.isArray(list) ? list : [])) {
        let is_entry = it && typeof it === "object";
        let cmd = is_entry ? it.cmd : it;
        if(typeof cmd !== "string" || !cmd) {
            continue;
        }
        let count = (is_entry && it.count > 0) ? it.count : 1;
        if(Object.prototype.hasOwnProperty.call(index, cmd)) {
            entries[index[cmd]].count += count;
            continue;
        }
        index[cmd] = entries.length;
        entries.push({
            cmd:   cmd,
            count: count,
            last:  (is_entry && it.last > 0) ? it.last : stamp - entries.length
        });
    }
    return entries;
}


/***************************************************************
 *  Addressing a SERVICE behind a node's agent.
 *
 *  A managed yuno is reached with the agent's `command-yuno id=<yuno>`.
 *  The AGENT ITSELF is not a managed yuno -- it never appears in
 *  `list-yunos` -- but it runs the same kind of services, its own
 *  treedbs included (`treedb_yuneta_agent`, `treedb_system_schema`,
 *  `treedb_authzs`), and it reaches them with its own `command-agent
 *  service=<svc>`.
 *
 *  So the two differ in ONE line, and this is that line: everything
 *  else -- discovery, the treedb views, the routing adapter -- is the
 *  same. `AGENT_YUNO_ID` is the sentinel this app uses for the agent
 *  wherever a yuno id is expected; it cannot collide with a real one,
 *  which is a number.
 ***************************************************************/
const AGENT_YUNO_ID = "__agent__";

/*  The treedb every yuno with a C_TREEDB keeps its own schemas in, as
 *  data: treedbs -> topics -> cols. The Schemas workspace exists for
 *  it, and three files address it by name — the tab that opens it, the
 *  viewer that decides which landing it gets, and the picker that marks
 *  a yuno without one.  */
const SYSTEM_TREEDB = "treedb_system_schema";


function is_agent_yuno(yuno_id)
{
    return yuno_id === AGENT_YUNO_ID;
}

function cmd2agent_service(yuno_id, service, command)
{
    if(is_agent_yuno(yuno_id)) {
        return `command-agent service="${service}" command="${command}"`;
    }
    return `command-yuno id="${yuno_id}" service="${service}" command="${command}"`;
}


/***************************************************************
 *  cert_host_of_config(config, port)
 *
 *      -> the FQDN of the certificate the yuno's TOP gate serves, ""
 *      when the config names none.
 *
 *      A certificate's filename is the name a client MUST use, which
 *      makes it the best evidence a scan can find. Some yunos say it as
 *      the config VARIABLE `__ssl_certificate__`; the rest say it where
 *      it is actually used -- a plain `ssl_certificate` inside the
 *      `crypto` of the gate -- and reading only the first form is how a
 *      backend whose cert says `app.example.es` got proposed as
 *      `demo.app.example.es`, its realm id, which resolves nowhere.
 *
 *      A yuno holds several gates (an mqtt one, a raw one) and they may
 *      carry different certificates, so the gate whose url wears the TOP
 *      port wins; any certificate is better than none, so the first one
 *      found answers when no url matches.
 *
 *      A wildcard certificate (`*.example.com.crt`) names no host and is
 *      skipped: the guess has to be something a browser can dial.
 ***************************************************************/
function cert_host_of_config(config, port)
{
    let found = [];

    let walk = (node, depth) => {
        if(!node || typeof node !== "object" || depth > 12 || found.length > 32) {
            return;
        }
        if(Array.isArray(node)) {
            for(let item of node) {
                walk(item, depth + 1);
            }
            return;
        }
        let crypto = node.crypto;
        if(crypto && typeof crypto === "object" &&
                typeof crypto.ssl_certificate === "string" && crypto.ssl_certificate) {
            found.push({
                cert: crypto.ssl_certificate,
                url:  (typeof node.url === "string") ? node.url : ""
            });
        }
        for(let key of Object.keys(node)) {
            walk(node[key], depth + 1);
        }
    };
    walk(config, 0);

    let host_of = (path) => {
        let base = String(path).split("/").pop() || "";
        base = base.replace(/\.(crt|pem|cer)$/i, "");
        if(!base || base.startsWith("*.")) {
            return "";
        }
        return base;
    };

    if(port) {
        for(let f of found) {
            if(f.url && f.url.match(new RegExp(":" + port + "\\s*$"))) {
                let host = host_of(f.cert);
                if(host) {
                    return host;
                }
            }
        }
    }
    for(let f of found) {
        let host = host_of(f.cert);
        if(host) {
            return host;
        }
    }
    return "";
}

/***************************************************************
 *  agent_endpoint_of_config(config)
 *
 *      -> {port, host} where the node's AGENT listens for a browser,
 *      both "" when it does not.
 *
 *      The agent is not a yuno and its config does not say it the
 *      yunos' way: there is no `__top_url__`, and `view-config` answers
 *      with the variables already expanded. What it does carry is the
 *      gate itself, `agent_secure_port`, a `wss://0.0.0.0:1993` with a
 *      `crypto` -- the only `wss://` url in it, so that is the port.
 *      `yuneta_agent22` has no such gate (it only dials out to its
 *      control center) and answers nothing, which is right: there is
 *      no endpoint to hand over.
 *
 *      The host is the gate's certificate only when that names one: the
 *      agent ships `yuneta_agent.crt`, which is not a host, and then the
 *      caller falls back to the node's name. An agent given its own
 *      certificate (`agent.<domain>`) gets it through a GLOBAL override
 *      (`"agent_secure_port.crypto"`), which this walk does not see: ask
 *      the gate itself instead (agent_endpoint_of_cert). This reading is
 *      the fallback for an agent that does not answer `view-cert`.
 ***************************************************************/
function agent_endpoint_of_config(config)
{
    let out = {port: "", host: ""};
    let gate = null;

    let walk = (node, depth) => {
        if(gate || !node || typeof node !== "object" || depth > 12) {
            return;
        }
        if(Array.isArray(node)) {
            for(let item of node) {
                walk(item, depth + 1);
            }
            return;
        }
        if(typeof node.url === "string" && /^wss:\/\//i.test(node.url)) {
            gate = node;
            return;
        }
        for(let key of Object.keys(node)) {
            walk(node[key], depth + 1);
        }
    };
    walk(config, 0);

    if(!gate) {
        return out;
    }
    let m = gate.url.match(/:(\d+)\s*$/);
    out.port = m ? m[1] : "";

    let host = cert_host_of_config({kw: gate}, out.port);
    if(host.includes(".")) {
        out.host = host;
    }
    return out;
}


/***************************************************************
 *  agent_endpoint_of_cert(data)
 *
 *      -> {port, host} out of what the agent's secure gate answers to
 *      `view-cert` (C_TCP_S `agent_secure_port`): the certificate it
 *      has LOADED -- not a file named in a config -- and the url it
 *      listens on.
 *
 *          {"subject": "/CN=agent.artgins.com", ...,
 *           "url": "wss://0.0.0.0:1993"}
 *          -> {port: "1993", host: "agent.artgins.com"}
 *
 *      The port is the url's (the host there is the BIND address). The
 *      host is the subject's CN -- the name the certificate is issued
 *      for, which a browser must dial -- when it is a HOSTNAME: a
 *      wildcard names nothing, and neither does the certificate the
 *      package ships (`yuneta_agent.yuneta.io`, self-signed, with an `_`
 *      no hostname may carry); host stays "" and the caller falls back.
 ***************************************************************/
const HOSTNAME_RE = /^[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)+$/i;

function agent_endpoint_of_cert(data)
{
    let out = {port: "", host: ""};
    let info = Array.isArray(data) ? data[0] : data;
    if(!info || typeof info !== "object") {
        return out;
    }
    let m = String(info.url || "").match(/:(\d+)\s*$/);
    out.port = m ? m[1] : "";
    let cn = String(info.subject || "").match(/(?:^|[\/,]\s*)CN\s*=\s*([^\/,]+)/);
    let host = cn ? cn[1].trim() : "";
    if(HOSTNAME_RE.test(host)) {
        out.host = host;
    }
    return out;
}


/***************************************************************
 *  May the user do `permission` in the control center, on this
 *  scenario? `perms` is what `my-permissions` answers: a permission is
 *  true, false, or the list of the scenarios it is granted for (a role
 *  scoped by `parameters` in C_AUTHZ). null is not known -- a control
 *  center older than that command: everything is offered, and the
 *  control center refuses what it must. With no scenario_id, a
 *  permission granted for some scenarios only is not granted.
 ***************************************************************/
function cc_may(perms, permission, scenario_id)
{
    if(!perms || typeof perms !== "object") {
        return true;
    }
    let v = perms[permission];
    if(v === true) {
        return true;
    }
    if(Array.isArray(v) && scenario_id) {
        return v.indexOf(scenario_id) >= 0;
    }
    return false;
}

/***************************************************************
 *  shell_config_keeping(config, keep)
 *
 *      -> a copy of the shell config with only the primary workspaces
 *      of `keep.workspaces`, without the tabs of `keep.hidden_tabs`,
 *      landing on `keep.home`. The routes of the workspaces dropped go,
 *      /preferences always stays, and a toolbar item that navigates
 *      into a workspace dropped (the brand, to Commands) goes to the
 *      home instead. The config of the app is not touched.
 *
 *      A list of what STAYS, not of what goes: a workspace added to
 *      the app later is not offered where nobody checked that it works.
 ***************************************************************/
function shell_route_kept(route, keep)
{
    let ws = (typeof route === "string" ? route : "").split("/")[1] || "";
    return !ws || ws === "preferences" || keep.workspaces.indexOf(ws) >= 0;
}

function shell_toolbar_routes(items, keep)
{
    for(let it of (Array.isArray(items) ? items : [])) {
        let action = it && it.action;
        if(!action) {
            continue;
        }
        if(action.type === "navigate" && !shell_route_kept(action.route, keep)) {
            action.route = keep.home;
        }
        if(Array.isArray(action.items)) {
            shell_toolbar_routes(action.items, keep);
        }
    }
}

function shell_config_keeping(config, keep)
{
    let c = JSON.parse(JSON.stringify(config));
    let primary = c.menu && c.menu.primary;
    if(primary && Array.isArray(primary.items)) {
        primary.items = primary.items.filter((it) => keep.workspaces.indexOf(it.id) >= 0);
        for(let it of primary.items) {
            if(it.submenu && Array.isArray(it.submenu.items)) {
                it.submenu.items = it.submenu.items.filter(
                    (sub) => keep.hidden_tabs.indexOf(sub.id) < 0);
            }
        }
    }
    let shell = c.shell || {};
    if(shell.stages && shell.stages.main) {
        shell.stages.main.default_route = keep.home;
    }
    if(shell.routes && typeof shell.routes === "object") {
        for(let route of Object.keys(shell.routes)) {
            if(!shell_route_kept(route, keep)) {
                delete shell.routes[route];
            }
        }
    }
    if(c.toolbar) {
        shell_toolbar_routes(c.toolbar.items, keep);
    }
    return c;
}

/***************************************************************
 *  The shell config of a user who may not command the agents (no
 *  `command-agent`): Scenarios only -- its list and its live view.
 *  Commands, Terminal, Schemas, Users and the tree of yunos all talk
 *  to the agents through `command-agent`, so they would show nothing
 *  but refusals.
 ***************************************************************/
const VIEWER_SHELL = {
    workspaces:  ["scenarios"],
    hidden_tabs: ["yunos"],
    home:        "/scenarios/list"
};

function viewer_shell_config(config)
{
    return shell_config_keeping(config, VIEWER_SHELL);
}

/***************************************************************
 *  The shell config of the agent22 plane: a control center whose
 *  agents are `yuneta_agent22` (deploy_info().plane, the hostname that
 *  also chose the control center). Commands, Terminal and Files.
 *
 *  yuneta_agent22 is the minimal agent: it answers its own commands
 *  (help, the consoles, the packages, the files) and opens a console,
 *  and that is all. It has no `command-agent`, so Schemas and Users,
 *  which address a service of the agent with it, get "command not
 *  available: 'command-agent'"; and it runs no yunos, which is what
 *  Scenarios watches and runs. Files is its own: list-directory and
 *  read-file-chunk (7.34.4).
 ***************************************************************/
const AGENT22_SHELL = {
    workspaces:  ["commands", "terminal", "files"],
    hidden_tabs: [],
    home:        "/commands/node"
};

/***************************************************************
 *  The shell config of the agents plane (`yuneta_agent`): every
 *  workspace but Files, whose commands the main agent does not have
 *  (its dir-* and read-file stay under /yuneta, by design).
 ***************************************************************/
const AGENTS_SHELL = {
    workspaces:  ["commands", "terminal", "schemas", "users", "scenarios"],
    hidden_tabs: [],
    home:        "/commands/node"
};

function agent22_shell_config(config)
{
    return shell_config_keeping(config, AGENT22_SHELL);
}

/***************************************************************
 *  session_shell_config(config, viewer, plane)
 *
 *      -> the config of the shell a session gets: the viewer's
 *      (Scenarios only) when the user may not command the agents, the
 *      agent22 plane's (Commands, Terminal, Files) when `plane` is
 *      "agent22", else the agents plane's (all but Files). A viewer
 *      on the agent22 plane keeps the viewer's: the plane's would
 *      leave it nothing.
 *
 *          session_shell_config(app_config, false, deploy_info().plane)
 ***************************************************************/
function session_shell_config(config, viewer, plane)
{
    if(viewer) {
        return viewer_shell_config(config);
    }
    if(plane === "agent22") {
        return agent22_shell_config(config);
    }
    return shell_config_keeping(config, AGENTS_SHELL);
}

/***************************************************************
 *  word_start_filter(text_of)
 *
 *      -> a header filter function of Tabulator (term, value, data)
 *      for a column of STATES, whose cell shows `text_of(data)`.
 *
 *      A row passes when the term is empty, or when the text, from the
 *      start of one of its words, begins with the term (case ignored).
 *      A search of any part of the text (yui_text_filter) cannot tell
 *      the states apart: "Habilitado" is inside "Deshabilitado". From
 *      the start of a word, "habilitado" finds only "Habilitado".
 *
 *          {field: "disabled", headerFilterFunc: word_start_filter(status_text)}
 ***************************************************************/
const WORD_CHAR = /[\p{L}\p{N}]/u;

function word_start_filter(text_of)
{
    return function(term, value, data) {
        let needle = String(term ?? "").trim().toLowerCase();
        if(!needle) {
            return true;
        }
        let text = "";
        try {
            text = String(text_of(data) ?? "").toLowerCase();
        } catch(e) {
            text = "";
        }
        for(let i = 0; i < text.length; i++) {
            if(i > 0 && WORD_CHAR.test(text[i - 1])) {
                continue;
            }
            if(text.startsWith(needle, i)) {
                return true;
            }
        }
        return false;
    };
}

export {
    word_start_filter,
    cc_may,
    viewer_shell_config,
    agent22_shell_config,
    session_shell_config,
    AGENT_YUNO_ID,
    SYSTEM_TREEDB,
    is_agent_yuno,
    cmd2agent_service,
    version_tuple,
    version_gte,
    version_cmp,
    node_id,
    node_row_key,
    parse_agent_line,
    answered_command,
    esc,
    fmt_value,
    split_args,
    apply_shortkey,
    normalize_history,
    cert_host_of_config,
    agent_endpoint_of_config,
    agent_endpoint_of_cert,
};
