/***********************************************************************
 *          c_app.js
 *
 *      C_APP — application root (the default service), the model of the
 *      reference v2 application's root gclass:
 *        1. Owns the BFF login flow (C_AGENT_LOGIN) and the shared link
 *           to the control center (C_AGENT_LINK).
 *        2. Shows the pre-shell login screen when there is no session
 *           (and on logout / restore-failure).
 *        3. Builds the declarative shell (C_YUI_SHELL) LAZILY — only on
 *           the first EV_ON_OPEN, so views that issue backend commands in
 *           mt_start find the session already open, and only once the
 *           control center has said what the user may do there
 *           (`my-permissions`, kept in C_AGENT_CONFIG): a user who may not
 *           command the agents gets a shell of Scenarios only
 *           (viewer_shell_config), and the agent22 plane (a control
 *           center of yuneta_agent22s, deploy_info().plane) one of
 *           Commands and Terminal only (agent22_shell_config). Tears it
 *           down on logout.
 *        4. Owns the app chrome the shell publishes: avatar initials,
 *           theme toggle, language toggle, logout.
 *
 *      The link is started ONLY after login (so it never NAK-loops
 *      against the control center without a cookie) and stopped on logout.
 *
 *          Copyright (c) 2026, ArtGins.
 *          All Rights Reserved.
 ***********************************************************************/
import {
    SDATA, SDATA_END, data_type_t,
    gclass_create, log_error, log_info, log_warning,
    gobj_short_name,
    gobj_read_attr, gobj_read_pointer_attr, gobj_write_attr, gobj_write_str_attr,
    gobj_create_service, gobj_create_pure_child,
    gobj_subscribe_event, gobj_send_event, gobj_post_event,
    gobj_find_service, gobj_yuno,
    gobj_start, gobj_start_tree, gobj_stop, gobj_stop_tree, gobj_destroy, gobj_is_running,
    refresh_language,
    msg_iev_read_key,
} from "@yuneta/gobj-js";

import {t} from "i18next";

import {
    yui_shell_set_avatar_provider,
    yui_shell_refresh_avatars,
    yui_shell_set_translator,
    yui_shell_set_toolbar_item_icon,
    yui_shell_set_connection_state,
    yui_shell_set_submenu,
    yui_shell_navigate,
    yui_shell_language_changed,
    yui_shell_register_event_handler,
} from "@yuneta/gobj-ui/src/c_yui_shell.js";
import {yui_install_ask_once} from "@yuneta/gobj-ui/src/yui_install.js";
import {yui_shell_show_modal} from "@yuneta/gobj-ui/src/shell_modals.js";
import {yui_shell_show_route_map} from "@yuneta/gobj-ui/src/shell_route_map.js";

import {
    agent_link_command,
    agent_link_is_connected,
    agent_link_answer_is_cc_own,
} from "./c_agent_link.js";
import {
    yui_tab_split_subpath,
    yui_tab_position_plan,
} from "@yuneta/gobj-ui/src/yui_tab_routes.js";
import {
    agent_config_get_selected_nodes,
    agent_config_remove_selected_node,
    agent_config_is_node_selected,
    agent_config_get_active_tab,
    agent_config_set_active_tab,
    agent_config_set_permissions,
    agent_config_may,
    stats_sel_parse,
} from "./c_agent_config.js";
import {session_shell_config, answered_command} from "./agent_helpers.js";
import {deploy_info} from "./conf/deploy.js";

import {
    setup_dev,
    apply_dev_traces,
    dev_window_was_open,
} from "@yuneta/gobj-ui/src/yui_dev.js";

import {setup_frontend_view} from "@yuneta/gobj-ui/src/yui_frontend_view.js";
import {setup_json_pad} from "@yuneta/gobj-ui/src/yui_json_pad.js";
import {yui_preferences_setup} from "@yuneta/gobj-ui/src/yui_preferences.js";

import {switch_locale, current_locale} from "./locales/locales.js";
import {current_theme, apply_theme, toggle_theme} from "./theme.js";
import {mount_login} from "./login.js";
import {AUTH_ERROR_I18N_KEYS, agent_login_is_logged_in} from "./c_agent_login.js";


/***************************************************************
 *              Constants
 ***************************************************************/
const GCLASS_NAME = "C_APP";

/*  The single C_APP instance, so module helpers (app_set_theme, called
 *  from the Preferences page) can reach the shell to repaint chrome. */
let __app_gobj__ = null;


/***************************************************************
 *              Attrs
 ***************************************************************/
const attrs_table = [
SDATA(data_type_t.DTP_POINTER,  "subscriber",  0,  null,  "Subscriber of output events"),
SDATA(data_type_t.DTP_JSON,     "config",      0,  null,  "Shell config (app_config.json)"),
SDATA(data_type_t.DTP_BOOLEAN,  "use_hash",    0,  true,  "Pass-through to C_YUI_SHELL"),
SDATA(data_type_t.DTP_STRING,   "username",    0,  "",    "Authenticated username"),
SDATA_END()
];

let PRIVATE_DATA = {
    shell:          null,
    login_ui:       null,
    link:           null,
    monitor_link:   null,
    live_hosts:     {},     /*  set of node ids currently in list-agents  */
    nak_recovering: false,  /*  a NAK is being recovered via silent refresh  */
    /*  Last route visited INSIDE each node tab, keyed "<ws>|<id>".  A tab
     *  whose content has depth -- Schemas, where the tail is
     *  <treedb>/<topic> -- is left where the operator was, not at its
     *  root, when they come back to it.  */
    tab_routes:     {},
    last_tab_base:  "",     /*  base of the previous route, to tell entering a
                                tab from walking up inside it  */
    viewer:         false,  /*  the user may not command the agents: a shell of Scenarios only  */
};

let __gclass__ = null;




                    /******************************
                     *      Framework Methods
                     ******************************/




/***************************************************************
 *          Framework Method: Create
 ***************************************************************/
function mt_create(gobj)
{
    __app_gobj__ = gobj;

    /*  The Preferences page (C_ACCOUNT_VIEW draws gobj-ui's three rows):
     *  how this app reads and changes its theme and its language.  */
    yui_preferences_setup({
        current_theme:    current_theme,
        set_theme:        app_set_theme,
        languages:        [{value: "en", text: "English"}, {value: "es", text: "Español"}],
        current_language: current_locale,
        set_language:     switch_locale,
    });

    /*  Re-apply any persisted developer-trace flags to the yuno NOW,
     *  before the link's C_IEVENT_CLI starts trafficking, so a refresh
     *  keeps capturing whatever was enabled (traffic, automata, …) from
     *  the very first inter-event. Independent of the dev window. */
    apply_dev_traces();

    /*  Config service (child of self).  Subscribe to selection changes so
     *  the multi-agent console tabs track selected_nodes. */
    let config = gobj_create_service("agent_config", "C_AGENT_CONFIG", {}, gobj);
    gobj_subscribe_event(config, "EV_SELECTED_NODES_CHANGED", {}, gobj);

    /*  Login service (child of self) — subscribe to all its output
     *  events (EV_LOGIN_ACCEPTED/DENIED/REFRESHED/LOGOUT_DONE) with the
     *  subscriber attr. mt_start runs its session-restore. */
    gobj_create_service("agent_login", "C_AGENT_LOGIN", {subscriber: gobj}, gobj);

    /*  Shared control-center link — child of the YUNO (NOT of self), so
     *  gobj_start_tree(self) does NOT start it. Started only after login
     *  so it never retries against the CC without a cookie.
     *  Subscribe ONLY to the events we act on (not the subscriber=ALL
     *  attr, which would also deliver events we don't declare — e.g.
     *  EV_MT_STATS_ANSWER / EV_TTY_* — and trip "event NOT defined in
     *  state"). */
    let link = gobj_create_service("agent_link", "C_AGENT_LINK", {}, gobj_yuno());
    gobj.priv.link = link;
    gobj_subscribe_event(link, "EV_ON_OPEN", {}, gobj);
    gobj_subscribe_event(link, "EV_ON_OPEN_ERROR", {}, gobj);
    gobj_subscribe_event(link, "EV_ON_ID_NAK", {}, gobj);
    /*  EV_ON_CLOSE (a plain socket drop, not a NAK): blank the live-node set
     *  so every node tab goes red instead of showing a stale "connected". */
    gobj_subscribe_event(link, "EV_ON_CLOSE", {}, gobj);
    /*  list-agents answers keep the live-node set fresh (tab red state). */
    gobj_subscribe_event(link, "EV_MT_COMMAND_ANSWER", {}, gobj);
    /*  What the user may do changed in the control center: asked again  */
    gobj_subscribe_event(link, "EV_PERMISSIONS_CHANGED", {}, gobj);

    /*  The Monitor's DIRECT link to one agent — child of the yuno too, and
     *  only its view subscribes to it. Started with the session, emptied
     *  and stopped when it ends (stop_monitor_link).  */
    gobj.priv.monitor_link = gobj_create_service(
        "monitor_link", "C_MONITOR_LINK", {}, gobj_yuno()
    );
}

/***************************************************************
 *          Framework Method: Start
 ***************************************************************/
function mt_start(gobj)
{
    /*  Start our subtree → C_AGENT_LOGIN.mt_start runs try_restore_session,
     *  which answers EV_LOGIN_ACCEPTED (valid cookie) or EV_RESTORE_FAILED.
     *  The link (child of yuno) is started later, on login. */
    gobj_start_tree(gobj);
}

/***************************************************************
 *          Framework Method: Stop
 ***************************************************************/
function mt_stop(gobj)
{
}

/***************************************************************
 *          Framework Method: Destroy
 ***************************************************************/
function mt_destroy(gobj)
{
}




                    /***************************
                     *      Local Methods
                     ***************************/




function compute_initials(gobj)
{
    /*  Read THIS gobj's username attr — set from a fresh /auth/login
     *  (kw.username) and, crucially after F5, from the control-center
     *  identity-ack in ac_on_open (the BFF /auth/refresh used to restore
     *  the session does not return a username). */
    let name = gobj_read_attr(gobj, "username") || "";
    if(!name) {
        return "";
    }
    let local = String(name).split("@")[0];
    let parts = local.split(/[._\-\s]+/).filter(Boolean);
    let ini = parts.slice(0, 2).map(p => p[0]).join("");
    return (ini || local.slice(0, 2)).toUpperCase();
}

/***************************************************************
 *  Show / hide the pre-shell login screen.
 ***************************************************************/
function show_login_screen(gobj)
{
    let priv = gobj.priv;
    if(priv.login_ui) {
        return;
    }
    priv.login_ui = mount_login({
        on_submit: function(creds) {
            let login = gobj_find_service("agent_login", false);
            if(login) {
                gobj_send_event(login, "EV_DO_LOGIN", creds, gobj);
            }
        }
    });
}

/***************************************************************
 *  The session ended: drop the Monitor's link (back to its ST_IDLE,
 *  so the next session starts clean) and stop it.
 ***************************************************************/
function stop_monitor_link(gobj)
{
    let mlink = gobj.priv.monitor_link;
    if(mlink && gobj_is_running(mlink)) {
        gobj_send_event(mlink, "EV_DISCONNECT", {}, gobj);
        gobj_stop(mlink);
    }
}

/***************************************************************
 *  True while the login service holds a session: not during a logout.
 ***************************************************************/
function session_is_alive(gobj)
{
    return agent_login_is_logged_in(gobj_find_service("agent_login", false));
}

function hide_login_screen(gobj)
{
    let priv = gobj.priv;
    if(priv.login_ui) {
        priv.login_ui.unmount();
        priv.login_ui = null;
    }
}

/***************************************************************
 *  Build the declarative shell (once, on the first session-open).
 ***************************************************************/
function build_shell(gobj)
{
    let priv = gobj.priv;
    if(priv.shell) {
        return priv.shell;
    }

    /*  Create the shell WITHOUT subscriber=ALL: the shell publishes its
     *  own chrome (EV_ROUTE_REQUESTED/CHANGED, search, resize, …) to its
     *  subscriber, and C_APP must not receive events it does not declare
     *  ("event NOT defined in state"). Subscribe ONLY to the chrome we
     *  act on: theme/language toggles and Sign Out. */
    let config = session_shell_config(
        gobj_read_attr(gobj, "config"), priv.viewer, deploy_info().plane);
    let shell = gobj_create_pure_child("shell", "C_YUI_SHELL", {
        config:     config,
        use_hash:   gobj_read_attr(gobj, "use_hash")
    }, gobj);
    priv.shell = shell;
    /*  What the per-node workspaces controller may build tabs in  */
    priv.shell_workspaces = ((config.menu && config.menu.primary && config.menu.primary.items) || [])
        .map((it) => it.id);
    gobj_subscribe_event(shell, "EV_TOGGLE_THEME",    {}, gobj);
    gobj_subscribe_event(shell, "EV_TOGGLE_LANGUAGE", {}, gobj);
    gobj_subscribe_event(shell, "EV_LOGOUT",          {}, gobj);
    gobj_subscribe_event(shell, "EV_OPEN_DEVTOOLS",   {}, gobj);
    gobj_subscribe_event(shell, "EV_OPEN_FRONTEND_VIEW", {}, gobj);
    gobj_subscribe_event(shell, "EV_OPEN_JSON_VIEWER",   {}, gobj);
    gobj_subscribe_event(shell, "EV_OPEN_ABOUT",      {}, gobj);
    gobj_subscribe_event(shell, "EV_OPEN_SITEMAP",    {}, gobj);
    /*  Multi-agent console: a tab's ✕ removes its node; landing on the
     *  console home redirects to the first open node tab. */
    gobj_subscribe_event(shell, "EV_NAV_ITEM_CLOSE",  {}, gobj);
    gobj_subscribe_event(shell, "EV_ROUTE_CHANGED",   {}, gobj);

    /*  Declare who handles each toolbar/account action, so the site map
     *  shows where it is implemented (ROUTING.md). */
    ["EV_TOGGLE_THEME", "EV_TOGGLE_LANGUAGE", "EV_LOGOUT", "EV_OPEN_DEVTOOLS",
     "EV_OPEN_FRONTEND_VIEW", "EV_OPEN_JSON_VIEWER", "EV_OPEN_ABOUT", "EV_OPEN_SITEMAP"].forEach(function(ev) {
        yui_shell_register_event_handler(shell, ev, GCLASS_NAME);
    });
    gobj_start_tree(shell);

    yui_shell_set_avatar_provider(shell, () => compute_initials(gobj));
    yui_shell_set_translator(shell, t);
    /*  set_translator only stores the t-function; the static shell tree
     *  (toolbar + nav labels carrying i18n keys) must be translated once
     *  now, else it shows the raw keys until the first language toggle. */
    refresh_language(document.body, t);
    update_theme_icon(gobj);

    /*  If the developer window was open last session, reopen it now as
     *  the first thing after the shell paints, so it resumes collecting
     *  the traffic/automata traces it had enabled (the traffic logger
     *  only renders into the open panel). setup_dev re-arms
     *  apply_dev_traces; guard against a double open. */
    if(dev_window_was_open() && !gobj_find_service("Developer-Window", false)) {
        setup_dev(gobj, true);
    }
    return shell;
}

/***************************************************************
 *  Reflect the current theme on the toolbar toggle icon
 *  (sun when light, moon when dark), like the reference v2 application.
 ***************************************************************/
function update_theme_icon(gobj)
{
    let priv = gobj.priv;
    if(!priv.shell) {
        return;
    }
    let icon = (current_theme() === "light") ? "yi-sun" : "yi-moon";
    yui_shell_set_toolbar_item_icon(priv.shell, "theme", icon);
}

function destroy_shell(gobj)
{
    let priv = gobj.priv;
    if(priv.shell) {
        if(gobj_is_running(priv.shell)) {
            gobj_stop_tree(priv.shell);
        }
        gobj_destroy(priv.shell);
        priv.shell = null;
    }
    priv.shell_workspaces = [];
}


/***************************************************************
 *      Per-node workspaces controller
 *
 *  Four workspaces of the primary rail are per node or per yuno --
 *  Commands, Terminal, Schemas, Users -- and the fifth, Scenarios, has
 *  fixed tabs of its own (app_config.json); preferences hang off the
 *  avatar menu. Each of the four owns a submenu = one FIXED
 *  node-picker tab (C_NODES, filtered by
 *  min_version) followed by one DYNAMIC, closable tab per node the
 *  operator selected in that picker. Selection lives per workspace in
 *  C_AGENT_CONFIG; the submenu is (re)built at runtime via
 *  yui_shell_set_submenu(). A node tab is red when the node is not in
 *  the live list-agents set.
 *
 *  Routes per workspace <ws>:
 *      /<ws>/nodes         fixed picker  (declared in app_config)
 *      /<ws>/node          resolution ancestor + empty state
 *      /<ws>/node/<id>     one dynamic tab per selected node
 *
 *  WORKSPACES is the single source of truth of which workspaces build
 *  dynamic tabs and with which tab gclass. A workspace whose picker
 *  exists in app_config but that is absent here shows its picker only
 *  (selecting a node there is a no-op until it is wired in).
 ***************************************************************/
const WORKSPACES = {
    commands:   {min_version: "7.7.0", tab_gclass: "C_AGENT_CONSOLE"},
    terminal:   {min_version: "",      tab_gclass: "C_AGENT_TTY"},
    /*  Schemas selects YUNOS: its picker is the C_STATS_NODES tree and a
     *  selected item id is the composite "node<US>yuno_id" (stats_sel_parse),
     *  so a tab is opened per yuno rather than per node. It edits a yuno's
     *  `treedb_system_schema` — the treedb that holds its schemas as data —
     *  through the routing adapter (C_AGENT_TREEDB).  */
    schemas:    {min_version: "7.7.0", tab_gclass: "C_AGENT_TREEDB", unit: "yuno",
                 treedb_check: true, routed: true},
    /*  Users manages the users a yuno's C_AUTHZ keeps -- each node's agent,
     *  each control center: a store per yuno, so a tab per yuno, from the
     *  same tree picker, asked whether each yuno keeps users.  */
    users:      {min_version: "7.7.0", tab_gclass: "C_AGENT_USERS", unit: "yuno",
                 authz_check: true, routed: true},
    /*  Files browses the disk of a node: agent22's list-directory and
     *  read-file-chunk (7.34.4), so only on the agent22 plane's shell.
     *  Its tab's subpath is the path of the directory shown.  */
    files:      {min_version: "7.34.4", tab_gclass: "C_AGENT_FILES", routed: true}
};

function picker_route(ws)
{
    return "/" + ws + "/nodes";
}

function node_home_route(ws)
{
    return "/" + ws + "/node";
}

function node_tab_route(ws, id)
{
    return node_home_route(ws) + "/" + encodeURIComponent(id);
}

function tab_key(ws, id)
{
    return ws + "|" + id;
}

function priv_tab_routes(gobj)
{
    let priv = gobj.priv;
    if(!priv.tab_routes) {
        priv.tab_routes = {};
    }
    return priv.tab_routes;
}

/***************************************************************
 *  Where a tab's nav item points: the last position visited inside
 *  it, or its root the first time. Only positions of tabs that are
 *  still open survive -- see prune_tab_routes().
 ***************************************************************/
function tab_route_of(gobj, ws, id)
{
    return priv_tab_routes(gobj)[tab_key(ws, id)] || node_tab_route(ws, id);
}

/***************************************************************
 *  Forget the remembered position of every tab of `ws` that is no
 *  longer open: a tab closed and opened again starts at its root,
 *  and a route into a treedb that is not there any more is not
 *  something to navigate back into.
 ***************************************************************/
function prune_tab_routes(gobj, ws, nodes)
{
    let routes = priv_tab_routes(gobj);
    let open = {};
    for(let n of (nodes || [])) {
        if(n && n.id) {
            open[tab_key(ws, n.id)] = true;
        }
    }
    for(let k in routes) {
        if(k.startsWith(ws + "|") && !open[k]) {
            delete routes[k];
        }
    }
}

/*  Resolve "/<ws>/..." to a KNOWN workspace id, or "".  */
function ws_from_route(route)
{
    let m = /^\/([^/]+)\//.exec(String(route || ""));
    let ws = m ? m[1] : "";
    return WORKSPACES[ws] ? ws : "";
}

/*  nav item id "node-<id>" -> "<id>"  */
function node_id_from_item(item_id)
{
    let s = String(item_id || "");
    return s.startsWith("node-") ? s.slice(5) : "";
}

/*  Parse a RESOLVED node-tab route "/<ws>/node/<id>" -> {ws, id}, or null.
 *  The node home "/<ws>/node" and the picker "/<ws>/nodes" don't match, so
 *  only a real, open node tab is recognised.  */
function parse_node_route(route)
{
    let m = /^\/([^/]+)\/node\/(.+)$/.exec(String(route || ""));
    if(!m || !WORKSPACES[m[1]]) {
        return null;
    }
    let id = m[2];
    try {
        id = decodeURIComponent(id);
    } catch(e) {
        /*  malformed % escape: use the raw tail  */
    }
    return {ws: m[1], id: id};
}

/*  Parse a list-agents result into the set of live node ids.
 *
 *  BOTH keys of every node, not `host||uuid`: a tab can be opened
 *  addressing a node by its hostname OR by its uuid (the node picker
 *  lets the operator pick, because on a control center with old nodes
 *  neither key is unique), and the tab's connection dot asks this set
 *  by the key the tab was opened with.  Registering only one of them
 *  painted every uuid-addressed tab as offline. */
function parse_live_hosts(data)
{
    let live = {};
    if(Array.isArray(data)) {
        for(let line of data) {
            let s = String(line || "");
            let uuid = (/UUID:(\S+)/.exec(s) || [])[1] || "";
            let host = (/HOSTNAME:'([^']*)'/.exec(s) || [])[1] || "";
            for(let id of [host, uuid]) {
                if(id) {
                    live[id] = true;
                }
            }
        }
    }
    return live;
}

/*  The fixed picker tab for a workspace: the flat C_NODES for node-unit
 *  workspaces (Commands/Terminal), the C_STATS_NODES tree for the
 *  yuno-unit ones (Schemas/Users). Version-filtered. */
function workspace_picker_item(ws)
{
    let spec = WORKSPACES[ws];
    let picker_gclass = (spec.unit === "yuno") ? "C_STATS_NODES" : "C_NODES";
    let kw = {workspace: ws, min_version: spec.min_version, title: "nodes"};
    /*  Only the tree picker declares it. A kw key the gclass does not have
     *  fails the WHOLE load ("GClass Attribute NOT FOUND" + "json2data()
     *  FAILED"), so C_NODES must not be handed it — not even as false.  */
    if(spec.treedb_check) {
        kw.with_treedb_check = true;
    }
    if(spec.authz_check) {
        kw.with_authz_check = true;
    }
    return {
        id:       "picker",
        name:     "nodes",
        icon:     "yi-server",
        route:    picker_route(ws),
        closable: false,
        target: {
            stage:     "main",
            gclass:    picker_gclass,
            kw:        kw,
            lifecycle: "keep_alive"
        }
    };
}

/*  Fixed picker + one tab per selected node; red when not live; each
 *  node tab closable. */
function rebuild_workspace_tabs(gobj, ws)
{
    let priv = gobj.priv;
    if(!priv.shell || !WORKSPACES[ws] || (priv.shell_workspaces || []).indexOf(ws) < 0) {
        return;     /*  not in this shell: a viewer's, the agent22 plane's  */
    }
    let spec = WORKSPACES[ws];
    let config = gobj_find_service("agent_config", false);
    let nodes = config ? agent_config_get_selected_nodes(config, ws) : [];
    let live = priv.live_hosts || {};
    let is_yuno = spec.unit === "yuno";
    let items = [workspace_picker_item(ws)];

    prune_tab_routes(gobj, ws, nodes);

    for(let n of nodes) {
        /*  For the yuno-unit workspace, the selected id is the composite
         *  "node<US>yuno_id"; the connection dot + tab kw need the node part.  */
        let parsed = is_yuno ? stats_sel_parse(n.id) : {node: n.id, yuno_id: ""};
        let connected = !!live[parsed.node];
        let kw = is_yuno
            ? {node: parsed.node, yuno_id: parsed.yuno_id, yuno_label: n.host || n.id}
            : {node: n.id, title: n.host || n.id};
        /*  A tab that mirrors its position into the URL needs to know its
         *  own route: the shell publishes EV_ROUTE_CHANGED with `base`,
         *  and the tab keeps only what matches it. Only the gclass that
         *  declares the attr gets it — an unknown kw key fails the load. */
        if(spec.routed) {
            kw.base_route = node_tab_route(ws, n.id);
        }
        /*  A yuno-unit tab is named by the YUNO, and that is not enough
         *  to tell two of them apart: every node runs a `yuneta_agent`,
         *  so two tabs of two nodes read the same and the operator has
         *  no way to know which one they are typing into. The node
         *  qualifies it, after the yuno — the yuno is what was picked
         *  and what the eye scans for, and a tab strip truncates at the
         *  end, so the half that must survive goes first. Both halves
         *  are DATA (a hostname, a yuno role), never i18n keys.  */
        let tab_name = n.host || n.id;
        if(is_yuno && n.host && parsed.node) {
            tab_name = `${n.host} · ${parsed.node}`;
        }
        items.push({
            id:       "node-" + n.id,
            name:     tab_name,
            tooltip:  tab_name,
            /*  Per-tab connection status dot: a small circle (like the old
             *  global toolbar dot, but one per tab) — green when the node is in
             *  the live list-agents set, red when it dropped. A CSS circle
             *  (app.css) keyed off the connected/disconnected class below.  */
            icon:     "agent-conn-dot",
            /*  The BASE route, always: yui_shell_set_submenu() registers
             *  it in the shell's item index -- it is where this tab's view
             *  is mounted and what a deep link resolves to. Returning the
             *  operator to their position inside the tab is done in
             *  ac_route_changed(), not by moving the mount.  */
            route:    node_tab_route(ws, n.id),
            class:    connected ? "yui-nav-connected" : "yui-nav-disconnected",
            closable: true,
            target: {
                stage:     "main",
                gclass:    spec.tab_gclass,
                kw:        kw,
                lifecycle: "keep_alive"
            }
        });
    }
    yui_shell_set_submenu(priv.shell, ws, items);
    translate_nav(gobj);
}

/***************************************************************
 *  The submenu DOM is BRAND NEW: translate it.
 *
 *  yui_shell_set_submenu builds fresh nav elements, after the app's one-time
 *  refresh_language, so their i18n labels rendered as the RAW KEY — the node
 *  tabs read "nodes", not "Nodos", until the user happened to switch language
 *  (which is what re-translates the document, and was hiding the bug).
 ***************************************************************/
function translate_nav(gobj)
{
    refresh_language(document.body, t);
}

/*  Rebuild every wired workspace (on session-open and list-agents). */
function rebuild_all_workspaces(gobj)
{
    for(let ws in WORKSPACES) {
        rebuild_workspace_tabs(gobj, ws);
    }
}

/*  Route to land on for a workspace: its last-active tab when that node is
 *  still open, else the first open node tab, else the picker. Persisting the
 *  active tab is what makes returning to a workspace (or a fresh load / login)
 *  restore the tab the operator was on. */
function workspace_first_route(gobj, ws)
{
    let config = gobj_find_service("agent_config", false);
    let nodes = config ? agent_config_get_selected_nodes(config, ws) : [];
    if(!nodes.length) {
        return picker_route(ws);
    }
    let active = config ? agent_config_get_active_tab(config, ws) : "";
    if(active && nodes.some((n) => n && n.id === active)) {
        return tab_route_of(gobj, ws, active);
    }
    return tab_route_of(gobj, ws, nodes[0].id);
}

/*
 *  Ask the control center once for the live-agent set (tab red state).
 *  NOT polled: polling is a discarded pattern in Yuneta. The set is
 *  refreshed on session-open (below) and on every list-agents answer on
 *  the shared link — e.g. when the operator hits the Nodes "Refresh"
 *  button (ac_link_answer catches any list-agents reply). To make the
 *  tab liveness track in real time, controlcenter should PUBLISH an event
 *  the SPA subscribes to, instead of the SPA re-asking on a timer.
 */
function request_live_agents(gobj)
{
    let link = gobj.priv.link;
    if(!agent_config_may(gobj_find_service("agent_config", false), "list-agents")) {
        return;     /*  it would be refused: there is no node tab to paint  */
    }
    if(link && agent_link_is_connected(link)) {
        agent_link_command(link, "list-agents", {});
    }
}




                    /***************************
                     *      Actions
                     ***************************/




/***************************************************************
 *  Login accepted (fresh or restored). Connect the link; the shell
 *  is built on the first EV_ON_OPEN.
 ***************************************************************/
function ac_login_accepted(gobj, event, kw, src)
{
    if(kw && kw.username) {
        gobj_write_str_attr(gobj, "username", kw.username);
    }
    hide_login_screen(gobj);
    let link = gobj.priv.link;
    if(link && !gobj_is_running(link)) {
        gobj_start(link);
    }
    let mlink = gobj.priv.monitor_link;
    if(mlink && !gobj_is_running(mlink)) {
        gobj_start(mlink);
    }
    return 0;
}

/***************************************************************
 *  Control-center session open → ask what the user may do there
 *  (`my-permissions`); the shell is built with the answer, because a
 *  user who may not command the agents gets one of Scenarios only
 *  (viewer_shell_config). A shell already up (a reconnect) goes on at
 *  once; the answer refreshes the permissions the views ask.
 *
 *  The CC identity-ack carries the authenticated username — this is
 *  the authoritative source (the BFF /auth/refresh used on F5 does
 *  NOT return a username, unlike /auth/login). Adopt it before
 *  building the shell so the avatar initials are correct, and repaint
 *  if the shell already existed.
 ***************************************************************/
function ac_on_open(gobj, event, kw, src)
{
    let priv = gobj.priv;
    priv.nak_recovering = false;   /*  session open again: recovery done  */
    if(kw && kw.username) {
        gobj_write_str_attr(gobj, "username", kw.username);
    }
    /*  A failed first open brought the form back (ac_on_open_error), and
     *  the shell is built under it: it goes now, unless a login handed in
     *  there is replacing the session.  */
    if(session_is_alive(gobj)) {
        hide_login_screen(gobj);
    }
    agent_link_command(priv.link, "my-permissions", {});
    if(priv.shell) {
        open_session(gobj);
    }
    return 0;
}

/***************************************************************
 *  What the user may do in the control center. A control center older
 *  than the command answers that it does not know it: everything is
 *  offered, as before, and the control center refuses what it must.
 ***************************************************************/
function permissions_answered(gobj, kw)
{
    let priv = gobj.priv;
    let config = gobj_find_service("agent_config", false);
    let perms = null;
    if(typeof kw.result === "number" && kw.result < 0) {
        log_warning(`${gobj_short_name(gobj)}: the control center does not say the ` +
            `permissions of the user (${kw.comment || "no comment"}): everything is offered`);
    } else if(kw.data && typeof kw.data === "object" && !Array.isArray(kw.data)) {
        perms = kw.data;
    }
    agent_config_set_permissions(config, perms);
    let viewer = !agent_config_may(config, "command-agent");
    if(!priv.shell) {
        priv.viewer = viewer;
        open_session(gobj);
    } else if(viewer !== priv.viewer) {
        /*  The shell is built for one or the other: built again  */
        log_info(`${gobj_short_name(gobj)}: the user ${viewer ? "may not" : "may"} command ` +
            `the agents now: the shell is built again`);
        priv.viewer = viewer;
        destroy_shell(gobj);
        open_session(gobj);
    }
    return 0;
}

/***************************************************************
 *  The control center says what a user may do changed (a role, or who
 *  holds it): ask what THIS user may do now. No polling: it is told.
 ***************************************************************/
function ac_permissions_changed(gobj, event, kw, src)
{
    agent_link_command(gobj.priv.link, "my-permissions", {});
    return 0;
}

/***************************************************************
 *  The shell, and what a session in it starts with.
 ***************************************************************/
function open_session(gobj)
{
    let shell = build_shell(gobj);
    yui_shell_refresh_avatars(shell);

    /*  Offer the install, once per browser. Chrome stops showing its own
     *  banner for months after a dismissal or an uninstall, so the app
     *  does the asking; on a browser that never offered this is a no-op. */
    yui_install_ask_once(shell, {
        t:         t,
        message:   "install this app",
        yes_label: "install",
        no_label:  "not now"
    });
    yui_shell_set_connection_state(shell, true);    // control-center link up

    /*  A backend deploy often comes with a deploy of this SPA.  */
    let update_watch = gobj_find_service("__update_watch__", true);
    if(update_watch) {
        gobj_send_event(update_watch, "EV_CHECK_BUILD", {}, gobj);
    }

    /*  Per-node workspaces: paint each workspace's fixed picker + per-node
     *  tabs from the persisted selection, then seed the live-node set (tab
     *  red state) once. No polling — later refreshes come from the picker's
     *  "Refresh" button. */
    rebuild_all_workspaces(gobj);
    request_live_agents(gobj);
}

/***************************************************************
 *  Control-center link dropped (a plain socket close, NOT a NAK — a NAK
 *  arrives as EV_ON_ID_NAK and is recovered separately). Nothing is
 *  reachable through the link anymore, so blank the live-node set and
 *  repaint: every workspace's node tabs go red (disconnected) instead of
 *  showing a stale "connected" state until the link returns. The shell
 *  stays up; ac_on_open re-seeds the live set + recolors on reconnect.
 ***************************************************************/
function ac_on_close(gobj, event, kw, src)
{
    gobj.priv.live_hosts = {};
    if(gobj.priv.shell) {
        yui_shell_set_connection_state(gobj.priv.shell, false);    // control-center link down
    }
    rebuild_all_workspaces(gobj);
    return 0;
}

/***************************************************************
 *  Control-center link could not open (backend down / TLS / port),
 *  or a reconnect attempt failed to re-open. Backend connection is
 *  orthogonal to the session: NO logout — C_IEVENT_CLI keeps
 *  retrying and the next EV_ON_OPEN restores normal operation.
 *
 *  If the shell is up, blank the live-node set so every node tab
 *  shows red (the per-node "disconnected" glyph; by design there is
 *  no global connection dot — see app_config).  If we are still in
 *  the pre-shell window (the first open after login has not landed
 *  yet, ac_login_accepted already hid the login form), bring the
 *  login screen back with a non-destructive "reconnecting" notice
 *  instead of a blank page; EV_ON_OPEN then takes the form away and
 *  builds the shell. A login handed in there replaces the session
 *  (ac_replace_session of C_AGENT_LOGIN): while its logout is in
 *  flight the form belongs to it, busy, and the link goes when the
 *  logout settles.
 ***************************************************************/
function ac_on_open_error(gobj, event, kw, src)
{
    let priv = gobj.priv;
    if(priv.shell) {
        priv.live_hosts = {};
        yui_shell_set_connection_state(priv.shell, false);    // control-center link down
        rebuild_all_workspaces(gobj);
        return 0;
    }
    if(!session_is_alive(gobj)) {
        return 0;
    }
    show_login_screen(gobj);
    if(priv.login_ui) {
        let url = (kw && kw.url) || "";
        priv.login_ui.set_busy(false);
        /*  A COMPOSER, not a string: the login screen's own language
         *  quick-toggle re-runs it (repaint_error), so this long-lived
         *  notice follows the switch — composed text carries no key.  */
        priv.login_ui.set_error(() =>
            url ? `${t("cannot connect")} (${url}) — ${t("reconnecting")}`
                : `${t("cannot connect")} — ${t("reconnecting")}`
        );
    }
    return 0;
}

/***************************************************************
 *  What a denial says, in the language of the app: t(error_code) when the
 *  code is a key of the locales (AUTH_ERROR_I18N_KEYS), else a generic text
 *  (a code no locale knows: a newer BFF). The BFF's `error` is in English
 *  and goes to the log, where the login module wrote it with its code: a
 *  WARNING for a code no locale knows, as nothing else says what it was.
 ***************************************************************/
function denial_message(kw)
{
    let code = (kw && kw.error_code) || "";
    if(AUTH_ERROR_I18N_KEYS.includes(code)) {
        return t(/* i18n: AUTH_ERROR_I18N_KEYS */ code);
    }
    return t("auth_unknown_error");
}

/***************************************************************
 *  Login refused / refresh failed: what a session had goes, the shell
 *  and the links -- the link is up with no shell when its first open
 *  failed, and it would go on retrying with no session -- and the form
 *  says why.
 ***************************************************************/
function ac_login_denied(gobj, event, kw, src)
{
    let priv = gobj.priv;
    priv.nak_recovering = false;

    destroy_shell(gobj);
    if(priv.link && gobj_is_running(priv.link)) {
        gobj_stop(priv.link);
    }
    stop_monitor_link(gobj);
    show_login_screen(gobj);
    if(priv.login_ui) {
        const denial = {error_code: (kw && kw.error_code) || "", error: (kw && kw.error) || ""};
        priv.login_ui.set_busy(false);
        priv.login_ui.set_error(() => `${t("login failed")}: ${denial_message(denial)}`);
    }
    return 0;
}

/***************************************************************
 *  The control center rejected the (cookie) identity → session
 *  invalid; behave like a denied login.
 ***************************************************************/
function ac_on_id_nak(gobj, event, kw, src)
{
    let priv = gobj.priv;
    let login = gobj_find_service("agent_login", false);

    /*  No session to refresh: a logout is in flight (it ends the link
     *  when it settles), and the login takes no refresh then.  */
    if(login && !agent_login_is_logged_in(login)) {
        log_info(`${gobj_short_name(gobj)}: identity refused with no session to refresh: ` +
            `${(kw && kw.comment) || "?"}`);
        return 0;
    }

    /*  A WebSocket NAK after sleep is usually just an expired access token
     *  while the refresh token is still valid (an F5 would restore the
     *  session).  Try a SILENT refresh + reconnect ONCE, keeping the shell
     *  up; only fall back to the login screen if the refresh is denied
     *  (login self-resets to ST_LOGOUT then) or a second NAK follows.  */
    if(login && !priv.nak_recovering) {
        priv.nak_recovering = true;
        gobj_send_event(login, "EV_DO_REFRESH", {}, gobj);
        return 0;
    }

    /*  Second NAK after a successful refresh (deeper auth problem): the
     *  session ends, on the next turn. This runs inside the transport's
     *  own EV_ON_ID_NAK publication, and ending the session stops the link,
     *  which destroys that transport. What the control center said is
     *  in one language, the app's may be another: it goes to the log, and
     *  the form shows a key of the locales.  */
    priv.nak_recovering = false;
    log_warning(`${gobj_short_name(gobj)}: identity refused again after a token refresh: ` +
        `${(kw && kw.comment) || "?"}`);
    gobj_post_event(gobj, "EV_SESSION_REFUSED", {
        error_code: "authentication required",
        error:      (kw && kw.comment) || ""
    }, gobj);
    return 0;
}

/***************************************************************
 *  {error_code, error} -- the deferred half of a refused identity
 *  (ac_on_id_nak): reset the login FSM so the login form accepts a
 *  fresh submit, and behave like a denied login.
 ***************************************************************/
function ac_session_refused(gobj, event, kw, src)
{
    let login = gobj_find_service("agent_login", false);
    if(login) {
        gobj_send_event(login, "EV_DO_LOGOUT", {}, gobj);
    }
    return ac_login_denied(gobj, event, kw, src);
}

/***************************************************************
 *  No valid session on load — show the login form (no error).
 ***************************************************************/
function ac_restore_failed(gobj, event, kw, src)
{
    show_login_screen(gobj);
    return 0;
}

/***************************************************************
 *  {error_code, error, retry_ms} -- a token refresh failed for a reason
 *  that may pass (no answer, a 5xx, a 429 of the BFF, an answer that is
 *  not the BFF's json). The session is NOT over — the login service is
 *  backing off and will retry — so keep the shell, the link and the open
 *  views up. Only EV_LOGIN_DENIED tears the session down to the login
 *  form: a denial, an error_code a retry would give again, or too many
 *  answers that are not the BFF's json.
 ***************************************************************/
function ac_refresh_failed(gobj, event, kw, src)
{
    let secs = Math.round(((kw && kw.retry_ms) || 0) / 1000);
    log_warning(`${gobj_short_name(gobj)}: token refresh failed: ` +
                `${(kw && kw.error_code) || "?"} (${(kw && kw.error) || "?"}) — ` +
                `retrying in ${secs}s, session kept`);
    return 0;
}

/***************************************************************
 *  Silent refresh ok — no UI change.
 ***************************************************************/
function ac_login_refreshed(gobj, event, kw, src)
{
    let priv = gobj.priv;
    /*  If this refresh was triggered to recover from a NAK, the cookie is
     *  now fresh — reconnect the control-center link.  nak_recovering
     *  stays set until EV_ON_OPEN confirms success, so a second NAK falls
     *  back to the login screen instead of looping. */
    if(priv.nak_recovering && priv.link) {
        gobj_send_event(priv.link, "EV_REOPEN", {}, gobj);
    }
    return 0;
}

/***************************************************************
 *  Logout requested (from the shell user menu) → ask the BFF.
 ***************************************************************/
function ac_logout(gobj, event, kw, src)
{
    let login = gobj_find_service("agent_login", false);
    if(login) {
        gobj_send_event(login, "EV_DO_LOGOUT", {}, gobj);
    }
    return 0;
}

/***************************************************************
 *  Logout done — tear down shell + link, back to login. A logout the
 *  server did not end (ended_on_server false) says so on the login
 *  screen, with the cause, so the user does not take a shared browser
 *  for logged out. What it says depends on what is left: an answer of
 *  the BFF cleared the cookies (cookies_cleared), and the session may
 *  be open only at the identity server; a refused Origin, an answer
 *  that is not the BFF's or no answer left them, and a reload of the
 *  page may restore the session.
 *  A form that was up is given back (a logout that waited for a login
 *  leaves it busy), unless the login that waited for this logout goes
 *  out next (login_follows): that one answers it.
 ***************************************************************/
function ac_logout_done(gobj, event, kw, src)
{
    let priv = gobj.priv;
    gobj_write_str_attr(gobj, "username", "");
    destroy_shell(gobj);
    if(priv.link && gobj_is_running(priv.link)) {
        gobj_stop(priv.link);
    }
    stop_monitor_link(gobj);
    show_login_screen(gobj);
    if(priv.login_ui && !(kw && kw.login_follows)) {
        priv.login_ui.set_busy(false);
    }
    if(kw && kw.ended_on_server === false && priv.login_ui) {
        const cause = {error_code: kw.error_code || "", error: kw.error || ""};
        const cookies_cleared = !!kw.cookies_cleared;
        priv.login_ui.set_error(() => {
            const what_is_left = cookies_cleared ?
                t("logout not ended at the identity server") :
                t("logout not ended on the server");
            return `${what_is_left} (${denial_message(cause)})`;
        });
    }
    return 0;
}

/***************************************************************
 *  Shell chrome — theme / language toggles.
 ***************************************************************/
function ac_toggle_theme(gobj, event, kw, src)
{
    toggle_theme();
    update_theme_icon(gobj);
    return 0;
}

function ac_toggle_language(gobj, event, kw, src)
{
    switch_locale(current_locale() === "es" ? "en" : "es");

    /*  The SHELL fans it out: it re-translates the document AND publishes
     *  EV_LANGUAGE_CHANGED to every subscribed view — which is the only
     *  path that reaches the Tabulator chrome (Nodes, Stats, the Console
     *  answers): those tables draw their headers/paginator once, so a bare
     *  refresh_language() left them in the old language. Same contract as
     *  the account view's language segment.  */
    let priv = gobj.priv;
    if(priv.shell) {
        yui_shell_language_changed(priv.shell);
    } else {
        refresh_language(document.body, t);
    }
    return 0;
}

/***************************************************************
 *  Developer entry in the account menu — toggle the dev window
 *  (traffic/automata/creation/... traces in a C_YUI_WINDOW). If
 *  it is up, tear it down; otherwise open it. setup_dev persists
 *  "open_developer_window" so a refresh reopens it (see build_shell).
 ***************************************************************/
function ac_open_devtools(gobj, event, kw, src)
{
    let win = gobj_find_service("Developer-Window", false);
    if(win) {
        if(gobj_is_running(win)) {
            gobj_stop_tree(win);
        }
        gobj_destroy(win);
        return 0;
    }
    setup_dev(gobj, true);
    return 0;
}

/***************************************************************
 *  Frontend view entry in the account menu — toggle the gobj-tree
 *  window (the live gobj tree of this yuno in a C_YUI_WINDOW, peer
 *  of the developer window). If it is up, tear it down; otherwise
 *  open it. Destroying the window takes the tree child with it.
 ***************************************************************/
function ac_open_frontend_view(gobj, event, kw, src)
{
    let win = gobj_find_service("Frontend-View-Window", false);
    if(win) {
        if(gobj_is_running(win)) {
            gobj_stop_tree(win);
        }
        gobj_destroy(win);
        return 0;
    }
    setup_frontend_view(gobj);
    return 0;
}

/***************************************************************
 *  EV_OPEN_JSON_VIEWER -- the "JSON viewer" entry in the account
 *  menu: a blank pad to paste JSON from outside and read it with
 *  the library's own viewer (setup_json_pad, gobj-ui). A toggle,
 *  like the frontend view: destroying the window takes the pad
 *  down with it.
 ***************************************************************/
function ac_open_json_viewer(gobj, event, kw, src)
{
    let win = gobj_find_service("Json-Viewer-Window", false);
    if(win) {
        if(gobj_is_running(win)) {
            gobj_stop_tree(win);
        }
        gobj_destroy(win);
        return 0;
    }
    setup_json_pad(gobj);
    return 0;
}

/***************************************************************
 *  EV_OPEN_SITEMAP — the "Site map" entry in the account menu. Shows
 *  the app's route tree (the filesystem-like map of every reachable
 *  position), clickable + printable (ROUTING.md).
 ***************************************************************/
function ac_open_sitemap(gobj, event, kw, src)
{
    let priv = gobj.priv;
    if(priv.shell) {
        yui_shell_show_route_map(priv.shell, {t: t});
    }
    return 0;
}

/***************************************************************
 *  EV_OPEN_ABOUT — the "About" entry in the account menu. Opens the
 *  About view (C_ACCOUNT_VIEW view=about) as the standardized adaptive
 *  dialog (desktop X top-right / mobile back top-left); the view gobj is
 *  created here and destroyed on close. Idempotent toggle.
 ***************************************************************/
function ac_open_about(gobj, event, kw, src)
{
    let priv = gobj.priv;
    if(priv.about_modal) {                 /*  toggle: close  */
        priv.about_modal.close();
        return 0;
    }
    if(!priv.shell) {
        return 0;
    }
    let view = gobj_create_pure_child("about-view", "C_ACCOUNT_VIEW", {view: "about"}, gobj);
    gobj_start(view);
    let $c = gobj_read_attr(view, "$container");
    priv.about_modal = yui_shell_show_modal(priv.shell, /* i18n: data */ $c, {     // the view's own DOM
        dialog: true,
        logical_class: "AGENT_ABOUT",
        title: "about",
        t: t,
        on_close: function() {
            priv.about_modal = null;
            if(gobj_is_running(view)) {
                gobj_stop(view);
            }
            gobj_destroy(view);
        }
    });
    return 0;
}

/***************************************************************
 *  Selected nodes changed (a picker checkbox or a closed tab) →
 *  rebuild just that workspace's tabs.
 ***************************************************************/
function ac_selected_nodes_changed(gobj, event, kw, src)
{
    let ws = (kw && kw.workspace) || "";
    if(!WORKSPACES[ws]) {
        return 0;
    }
    rebuild_workspace_tabs(gobj, ws);

    /*
     *  If we are currently on a node tab in this workspace whose node was just
     *  deselected — the tab ✕, or a terminal that closed itself on `exit` —
     *  move to a remaining tab (or the picker) so we don't sit on a dead route.
     */
    let shell = gobj.priv.shell;
    let cur = shell ? gobj_read_attr(shell, "current_route") : "";
    let prefix = node_home_route(ws) + "/";
    if(shell && cur && cur.indexOf(prefix) === 0) {
        let id = cur.slice(prefix.length);
        try {
            id = decodeURIComponent(id);
        } catch(e) {
            /*  malformed % escape: use the raw tail  */
        }
        let config = gobj_find_service("agent_config", false);
        let nodes = config ? agent_config_get_selected_nodes(config, ws) : [];
        if(!nodes.some((n) => n && n.id === id)) {
            /*  Fix-up after the current node tab was deselected — code decided
             *  the move, so no Back entry (it would return to a dead tab). */
            yui_shell_navigate(shell, workspace_first_route(gobj, ws), {replace: true});
        }
    }
    return 0;
}

/***************************************************************
 *  A node tab's ✕ → drop that node from its workspace; if it was
 *  the visible tab, land on a remaining one (or that workspace's
 *  picker).
 ***************************************************************/
function ac_nav_item_close(gobj, event, kw, src)
{
    let id = node_id_from_item(kw && kw.item_id);
    if(!id) {
        return 0;
    }
    let ws = ws_from_route((kw && kw.route) || "");
    if(!ws) {
        return 0;
    }
    /*  Deselect the node → EV_SELECTED_NODES_CHANGED rebuilds this workspace's
     *  tabs AND (in ac_selected_nodes_changed) navigates away if it was the
     *  visible tab. Same path a self-closing terminal takes on `exit`. */
    let config = gobj_find_service("agent_config", false);
    if(config) {
        agent_config_remove_selected_node(config, ws, id);
    }
    return 0;
}

/***************************************************************
 *  Landing on a workspace's node-less home (/<ws>/node) with nodes
 *  open → jump to the right node tab (deferred, so we don't re-enter
 *  navigate_to mid-publish).
 *
 *  Match on the RESOLVED `base`, not the raw `route`: after an F5 the
 *  restored hash is a node route (/<ws>/node/<id>) that resolves to the
 *  declared ancestor /<ws>/node because the per-node tabs aren't rebuilt
 *  yet. `base` is /<ws>/node in that fallback, so we catch it and
 *  redirect; a real, resolved node tab has `base` === its own node route
 *  and is left alone (no yank on every tab switch).
 ***************************************************************/
function ac_route_changed(gobj, event, kw, src)
{
    let priv = gobj.priv;
    let base = (kw && kw.base) || "";

    /*  On a real, resolved node tab (/<ws>/node/<id>) → remember it as this
     *  workspace's active tab (only if still selected), so a later return to
     *  the workspace or a fresh load restores it (workspace_first_route). No
     *  redirect here — this IS the destination. */
    let hit = parse_node_route(base);
    if(hit) {
        let config = gobj_find_service("agent_config", false);
        if(config && agent_config_is_node_selected(config, hit.ws, hit.id)) {
            agent_config_set_active_tab(config, hit.ws, hit.id);
        }
        /*
         *  ...and WHERE in the tab. A tab's nav item is a FIXED route (the
         *  base, which is where its view is mounted), so clicking back onto
         *  it landed on the tab's root and threw away the position inside:
         *  open a topic in Schemas, look at another tab, come back, and the
         *  topic was gone.
         *
         *  The tail belongs to the tab (Schemas: `<treedb>/<topic>`), so it
         *  is remembered here and replayed when the tab is ENTERED AGAIN.
         *  "Entered again" is the whole subtlety: arriving at the root of
         *  the tab you were already in is the way OUT of a topic -- the
         *  view's own "Topics" button -- and replaying the position there
         *  would make that button do nothing. So the previous base has to
         *  be a different tab for the position to be restored.
         */
        let key = tab_key(hit.ws, hit.id);
        let routes = priv_tab_routes(gobj);
        let plan = yui_tab_position_plan(
            priv.last_tab_base || "",
            base,
            (kw && kw.subpath) || "",
            routes[key]
        );
        priv.last_tab_base = base;

        if(plan.record) {
            routes[key] = plan.record;
        }
        if(plan.replay) {
            /*  Deferred and `replace`, like every other normalization here:
             *  nobody navigated to the root on purpose, so it must not
             *  become a Back entry of its own.  */
            gobj_post_event(gobj, "EV_NORMALIZE_ROUTE", {route: plan.replay}, gobj);
        }
        return 0;
    }

    /*  Not on a node tab: leaving the tabs entirely (Preferences, a picker)
     *  must not read later as "still in the same tab", or coming back would
     *  be taken for walking up inside it and the position would be lost.  */
    priv.last_tab_base = "";

    let ws = "";
    for(let w in WORKSPACES) {
        if(base === node_home_route(w)) {
            ws = w;
            break;
        }
    }
    if(!ws) {
        return 0;
    }
    /*  Prefer the EXACT node from the restored URL tail (subpath) when it is
     *  still an open tab — so F5 lands back on the very tab you were on, not
     *  just the first. Fall back to the first open node (or the picker)
     *  otherwise (bare workspace home, or a node that was closed).
     *
     *  The tail is `<id>` for a bare tab and `<id>/<what the tab was
     *  showing>` for anything deeper, and a deep one only ever reaches
     *  here on a COLD load: the tab's own route is registered when the
     *  node is opened, so before that the shell can only resolve the
     *  workspace home and hands the whole rest over. Reading all of it
     *  as the id matched no node, so F5 on a topic gave up and landed
     *  on the first tab's default — which is the one thing a reload
     *  must not do. The id is the first segment; the rest is the tab's
     *  own position and travels with it.  */
    let target = workspace_first_route(gobj, ws);
    let sub = (kw && kw.subpath) || "";
    if(sub) {
        let {id, tail} = yui_tab_split_subpath(sub);
        let config = gobj_find_service("agent_config", false);
        let nodes = config ? agent_config_get_selected_nodes(config, ws) : [];
        if(id && nodes.some((n) => n && n.id === id)) {
            target = node_tab_route(ws, id);
            if(tail) {
                target += "/" + tail;
            }
        }
    }
    if(target) {
        /*  Deferred so we don't re-enter navigate mid-publish. Normalizing a
         *  bare/deep-linked workspace route onto its tab: no Back entry. */
        gobj_post_event(gobj, "EV_NORMALIZE_ROUTE", {route: target}, gobj);
    }
    return 0;
}

/***************************************************************
 *  Land on `route` after the event that decided it has finished
 *  publishing — a deferral, which is what a posted event IS (a
 *  `setTimeout` would do the same thing invisibly to the trace).
 *
 *  Always a `replace`: nobody navigated here, we are normalizing a
 *  bare or deep-linked workspace route onto the tab that serves it,
 *  so it must not become a Back entry.
 ***************************************************************/
function ac_normalize_route(gobj, event, kw, src)
{
    let route = (kw && kw.route) || "";
    if(!route || !gobj.priv.shell) {
        return 0;
    }
    yui_shell_navigate(gobj.priv.shell, route, {replace: true});
    return 0;
}

/***************************************************************
 *  list-agents answer → refresh the live-node set + recolor tabs.
 ***************************************************************/
function ac_link_answer(gobj, event, kw, src)
{
    /*  A tagged answer is the fetch of one panel (the card of a node in
     *  C_NODES, a list of yunos, ...), never the live list: a
     *  `list-agents expand=1` answers cards, not the lines that
     *  parse_live_hosts() reads, and every tab would turn red.  */
    if(msg_iev_read_key(kw, "console_purpose")) {
        return 0;
    }
    let command = answered_command(kw);
    if(command !== "my-permissions" && command !== "list-agents") {
        return 0;
    }
    /*  Both are the control center's own: a node answers a command of
     *  that name typed in a console, and its data would be the
     *  permissions of the user (the shell is built with them) or the
     *  nodes alive (the link says the drop).  */
    if(!agent_link_answer_is_cc_own(gobj.priv.link, kw, gobj)) {
        return 0;
    }
    if(command === "my-permissions") {
        return permissions_answered(gobj, kw);
    }
    gobj.priv.live_hosts = parse_live_hosts(kw.data);
    rebuild_all_workspaces(gobj);
    return 0;
}




                    /***************************
                     *              FSM
                     ***************************/




/*---------------------------------------------*
 *          Global methods table
 *---------------------------------------------*/
const gmt = {
    mt_create:  mt_create,
    mt_start:   mt_start,
    mt_stop:    mt_stop,
    mt_destroy: mt_destroy
};

/***************************************************************
 *          Create the GClass
 ***************************************************************/
function create_gclass(gclass_name)
{
    if(__gclass__) {
        log_error(`GClass ALREADY created: ${gclass_name}`);
        return -1;
    }

    /*---------------------------------------------*
     *          States
     *---------------------------------------------*/
    const states = [
        ["ST_IDLE", [
            ["EV_LOGIN_ACCEPTED",   ac_login_accepted,  null],
            ["EV_LOGIN_REFRESHED",  ac_login_refreshed, null],
            ["EV_REFRESH_FAILED",   ac_refresh_failed,  null],
            ["EV_LOGIN_DENIED",     ac_login_denied,    null],
            ["EV_RESTORE_FAILED",   ac_restore_failed,  null],
            ["EV_LOGOUT_DONE",      ac_logout_done,     null],
            ["EV_ON_OPEN",          ac_on_open,         null],
            ["EV_ON_CLOSE",         ac_on_close,        null],
            ["EV_ON_OPEN_ERROR",    ac_on_open_error,   null],
            ["EV_ON_ID_NAK",        ac_on_id_nak,       null],
            ["EV_SESSION_REFUSED",  ac_session_refused, null],
            /*  shell chrome  */
            ["EV_LOGOUT",           ac_logout,          null],
            ["EV_TOGGLE_THEME",     ac_toggle_theme,    null],
            ["EV_TOGGLE_LANGUAGE",  ac_toggle_language, null],
            ["EV_OPEN_DEVTOOLS",    ac_open_devtools,   null],
            ["EV_OPEN_FRONTEND_VIEW", ac_open_frontend_view, null],
            ["EV_OPEN_JSON_VIEWER",   ac_open_json_viewer,   null],
            ["EV_OPEN_SITEMAP",     ac_open_sitemap,    null],
            ["EV_OPEN_ABOUT",       ac_open_about,      null],
            /*  multi-agent console tabs  */
            ["EV_SELECTED_NODES_CHANGED", ac_selected_nodes_changed, null],
            ["EV_NAV_ITEM_CLOSE",   ac_nav_item_close,  null],
            ["EV_ROUTE_CHANGED",    ac_route_changed,   null],
            ["EV_NORMALIZE_ROUTE",  ac_normalize_route, null],
            ["EV_MT_COMMAND_ANSWER", ac_link_answer,    null],
            ["EV_PERMISSIONS_CHANGED", ac_permissions_changed, null]
        ]]
    ];

    /*---------------------------------------------*
     *          Events
     *---------------------------------------------*/
    const event_types = [
        ["EV_LOGIN_ACCEPTED",   0],
        ["EV_LOGIN_REFRESHED",  0],
        ["EV_REFRESH_FAILED",   0],
        ["EV_LOGIN_DENIED",     0],
        ["EV_RESTORE_FAILED",   0],
        ["EV_LOGOUT_DONE",      0],
        ["EV_ON_OPEN",          0],
        ["EV_ON_CLOSE",         0],
        ["EV_ON_OPEN_ERROR",    0],
        ["EV_ON_ID_NAK",        0],
        ["EV_SESSION_REFUSED",  0],     /*  internal: posted by ac_on_id_nak  */
        ["EV_LOGOUT",           0],
        ["EV_TOGGLE_THEME",     0],
        ["EV_TOGGLE_LANGUAGE",  0],
        ["EV_OPEN_DEVTOOLS",    0],
        ["EV_OPEN_FRONTEND_VIEW", 0],
        ["EV_OPEN_JSON_VIEWER",   0],
        ["EV_OPEN_SITEMAP",     0],
        ["EV_OPEN_ABOUT",       0],
        ["EV_SELECTED_NODES_CHANGED", 0],
        ["EV_NAV_ITEM_CLOSE",   0],
        ["EV_ROUTE_CHANGED",    0],
        ["EV_NORMALIZE_ROUTE",  0],
        ["EV_MT_COMMAND_ANSWER", 0],
        ["EV_PERMISSIONS_CHANGED", 0]
    ];

    __gclass__ = gclass_create(
        gclass_name,
        event_types,
        states,
        gmt,
        0,  // lmt
        attrs_table,
        PRIVATE_DATA,
        0,  // authz_table
        0,  // command_table
        0,  // s_user_trace_level
        0   // gclass_flag
    );

    if(!__gclass__) {
        return -1;
    }

    return 0;
}

/***************************************************************
 *          Register GClass
 ***************************************************************/
function register_c_app()
{
    return create_gclass(GCLASS_NAME);
}

/***************************************************************
 *  Set the theme from elsewhere (the Preferences page) and keep
 *  the toolbar toggle icon in sync.
 ***************************************************************/
function app_set_theme(theme)
{
    apply_theme(theme);
    if(__app_gobj__) {
        update_theme_icon(__app_gobj__);
    }
}

export {register_c_app, app_set_theme};
