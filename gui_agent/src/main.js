/***********************************************************************
 *          main.js
 *
 *          Yuneta Agent Console — entry point.
 *
 *          The GUI is built on the declarative shell + nav stack
 *          (C_YUI_SHELL + C_YUI_NAV) from the v2 line of @yuneta/gobj-ui,
 *          consumed from the npm REGISTRY (not from the kernel/js
 *          checkouts — see vite.config.js). All menu structure lives in
 *          src/app_config.json; this file only wires the GClasses and
 *          starts the yuno.
 *
 *          Persistence: writable+SDF_PERSIST attrs are stored in the
 *          browser localStorage via the db_*_persistent_attrs helpers
 *          wired into gobj_start_up() below. What lives there is the
 *          OPERATOR's own state (theme, language, selected nodes, command
 *          history, shortkeys) on the agent_config service — the
 *          endpoints are derived from the hostname (src/conf/deploy.js),
 *          so no private data is committed to the repo either way.
 *
 *          Copyright (c) 2026, ArtGins.
 *          All Rights Reserved.
 ***********************************************************************/
import {
    gobj_start_up,
    gobj_set_gclass_no_trace,
    gobj_set_global_no_trace,
    db_load_persistent_attrs,
    db_save_persistent_attrs,
    db_remove_persistent_attrs,
    db_list_persistent_attrs,
    gobj_create_yuno,
    gobj_create_default_service,
    gobj_create_service,
    gobj_start,
    gobj_play,
    register_c_yuno,
    register_c_timer,
    register_c_ievent_cli,
    set_strings_are_text,
} from "@yuneta/gobj-js";

/*
 *  Import the specific gobj-ui modules (NOT the @yuneta/gobj-ui/index.js
 *  barrel): the barrel transitively loads c_yui_uplot.js -> uplot, whose
 *  module-top-level Intl.NumberFormat(navigator.language) throws on any
 *  browser that reports a non-standard navigator.language (and crashes the
 *  whole app before the shell renders). Same pattern as the applications.
 */
import {register_c_yui_shell}  from "@yuneta/gobj-ui/src/c_yui_shell.js";
import {yui_install_start_watch} from "@yuneta/gobj-ui/src/yui_install.js";
import {register_c_yui_nav}    from "@yuneta/gobj-ui/src/c_yui_nav.js";
import {register_c_yui_node}   from "@yuneta/gobj-ui/src/c_yui_node.js";
import {register_c_yui_window} from "@yuneta/gobj-ui/src/c_yui_window.js";
import {register_c_yui_window_manager} from "@yuneta/gobj-ui/src/c_yui_window_manager.js";
import {register_c_yui_update_watch} from "@yuneta/gobj-ui/src/c_yui_update_watch.js";
import {register_c_yui_gobj_tree_js} from "@yuneta/gobj-ui/src/c_yui_gobj_tree_js.js";
import {register_c_yui_json}   from "@yuneta/gobj-ui/src/c_yui_json.js";

/*  TreeDB editor (Schemas workspace): the topics view, the per-topic
 *  table+form it builds, and the schema graph its landing toggles to.  */
import {register_c_yui_treedb_topics}          from "@yuneta/gobj-ui/src/c_yui_treedb_topics.js";
import {register_c_yui_treedb_topic_with_form} from "@yuneta/gobj-ui/src/c_yui_treedb_topic_with_form.js";
import {register_c_yui_treedb_schema}          from "@yuneta/gobj-ui/src/c_yui_treedb_schema.js";
import {register_c_yui_treedb_graph}           from "@yuneta/gobj-ui/src/c_yui_treedb_graph.js";
import {register_c_yui_schema_editor}          from "@yuneta/gobj-ui/src/c_yui_schema_editor.js";
import {register_c_g6_nodes_tree}              from "@yuneta/gobj-ui/src/c_g6_nodes_tree.js";
import {register_c_yui_uplot}                  from "@yuneta/gobj-ui/src/c_yui_uplot.js";

import {register_c_app} from "./c_app.js";
import {register_c_account_view} from "./c_account_view.js";
import {register_c_agent_config} from "./c_agent_config.js";
import {register_c_agent_login} from "./c_agent_login.js";
import {register_c_agent_link} from "./c_agent_link.js";
import {register_c_nodes} from "./c_nodes.js";
import {register_c_stats_nodes} from "./c_stats_nodes.js";
import {register_c_agent_console} from "./c_agent_console.js";
import {register_c_agent_tty} from "./c_agent_tty.js";
import {register_c_agent_treedb} from "./c_agent_treedb.js";
import {register_c_agent_treedb_link} from "./c_agent_treedb_link.js";
import {register_c_agent_treedb_view} from "./c_agent_treedb_view.js";
import {register_c_monitor_link} from "./c_monitor_link.js";
import {register_c_agent_monitor} from "./c_agent_monitor.js";
import {register_c_agent_yuno_tree} from "./c_agent_yuno_tree.js";
import {register_c_scenarios} from "./c_scenarios.js";
import {register_c_agent_users} from "./c_agent_users.js";
import {register_c_agent_files} from "./c_agent_files.js";

import {setup_locale} from "./locales/locales.js";
import {apply_theme, current_theme} from "./theme.js";

import "bulma/css/bulma.css";
import "@yuneta/gobj-ui/src/c_yui_shell.css";
import "@yuneta/gobj-ui/src/yui_icons.css";
import "tabulator-tables/dist/css/tabulator.min.css";
import "tabulator-tables/dist/css/tabulator_bulma.css";
import "@yuneta/gobj-ui/src/tabulator.css";   // global Tabulator theme fixes
import "./app.css";
import "./login.css";

import app_config from "./app_config.json";
import pkg from "../package.json";


/************************************************
 *          Yuno identity
 ************************************************/
const yuno_name    = "Yuneta Agent Console";
const yuno_role    = "gui_agent";
const yuno_version = pkg.version;   // single source: package.json


/***************************************************************
 *          Startup checks
 ***************************************************************/
if(!("WebSocket" in window)) {
    window.alert("This app cannot run without WebSockets!");
}


/***************************************************************
 *          main()
 ***************************************************************/
function main()
{
    /*----------------------------*
     *      Register gclasses
     *----------------------------*/
    /*  Yunetas-js kernel  */
    register_c_yuno();
    register_c_timer();
    register_c_ievent_cli();    // control-plane transport to the agent

    /*  Shell + nav stack (v2)  */
    register_c_yui_shell();
    register_c_yui_nav();
    /*  Navigation as a TREE of gobjs: the Schemas tab roots one at its
     *  own route, with a node per treedb of the yuno it opened.  */
    register_c_yui_node();
    register_c_yui_window();     // legacy window host for the developer panel
    register_c_yui_window_manager(); // dock/taskbar for windows (Developer monitor)
    register_c_yui_update_watch();   // "a new version is available"
    register_c_yui_gobj_tree_js();   // gobj tree of this yuno (Frontend view window)
    register_c_yui_json();           // lazy JSON tree viewer (console answers)

    /*  TreeDB editor of the Schemas workspace. C_YUI_TREEDB_TOPICS builds a
     *  C_YUI_TREEDB_TOPIC_WITH_FORM per topic (which registers C_YUI_FORM
     *  itself) and a C_YUI_TREEDB_SCHEMA for its schema-graph landing.  */
    register_c_yui_treedb_topics();
    register_c_yui_treedb_topic_with_form();
    register_c_yui_treedb_schema();
    register_c_yui_treedb_graph();   // the treedb as a graph of records (Schemas)
    register_c_yui_schema_editor();  // the schemas of a yuno, edited as schemas (Schemas)
    register_c_g6_nodes_tree();      // its G6 canvas
    register_c_yui_uplot();          // the charts of the Monitor

    /*  App root + config + login + link services + views  */
    register_c_app();
    register_c_account_view();
    register_c_agent_config();
    register_c_agent_login();
    register_c_agent_link();
    register_c_nodes();
    register_c_stats_nodes();
    register_c_agent_console();
    register_c_agent_tty();
    register_c_agent_treedb_link();  // treedb commands routed through the agent
    register_c_agent_treedb_view();  // one treedb: the link node of the Schemas tree
    register_c_agent_treedb();
    register_c_monitor_link();       // direct link to one agent (Monitor)
    register_c_scenarios();          // the Scenarios workspace: the list
    register_c_agent_monitor();      // the Scenarios workspace: the live view
    register_c_agent_yuno_tree();    // the gobj tree of a yuno of the live view, in a window
    register_c_agent_users();        // the Users workspace
    register_c_agent_files();        // the Files workspace (agent22 plane)

    /*------------------------------------------------*
     *          Start yuneta
     *  Wire localStorage-backed persistence so that
     *  SDF_PERSIST attrs (user connection/auth config)
     *  survive reloads.
     *------------------------------------------------*/
    /*
     *  A plain string given to createElement2() is TEXT, never markup:
     *  markup is said with html_markup() (gobj-js 7.26.3+, gobj-ui
     *  7.26.10+ pass all theirs that way). A string that starts with
     *  '<' is logged once -- a datum that used to run as html.
     */
    set_strings_are_text(true);

    gobj_start_up(
        null,                       // jn_global_settings
        db_load_persistent_attrs,
        db_save_persistent_attrs,
        db_remove_persistent_attrs,
        db_list_persistent_attrs,
        null,                       // global_command_parser_fn
        null                        // global_stats_parser_fn
    );

    /*------------------------------------------------*
     *          Traces
     *------------------------------------------------*/
    /*  Avoid timer trace, too much information: `machine` traces every
     *  event by design, so a one-second periodic tick buries whatever
     *  you were following. Same block every C main() carries.  */
    gobj_set_gclass_no_trace("C_TIMER", "machine", true);
    gobj_set_global_no_trace("timer_periodic", true);

    /*  Listen for the install offer. The event itself was caught earlier
     *  by public/install-prompt.js; this picks up the re-emission.  */
    yui_install_start_watch();

    /*------------------------------------------------*
     *          Create the __yuno__
     *------------------------------------------------*/
    let yuno = gobj_create_yuno(
        "gui_agent_yuno",
        "C_YUNO",
        {
            yuno_name:    yuno_name,
            yuno_role:    yuno_role,
            yuno_version: yuno_version
        }
    );

    /*------------------------------------------------*
     *      Initialise i18n (en / es).
     *------------------------------------------------*/
    setup_locale();

    /*  Apply the saved light/dark theme before anything renders.  */
    apply_theme(current_theme());

    /*------------------------------------------------*
     *      C_APP is the default service: it owns login + the
     *      control-center link, gates the shell behind a session,
     *      and shows the login screen when signed out.
     *------------------------------------------------*/
    gobj_create_default_service(
        "app",
        "C_APP",
        {
            config:   app_config,
            use_hash: true
        },
        yuno
    );

    /*------------------------------------------------*
     *      Window manager (dock/taskbar). A named service so
     *      C_YUI_WINDOW hosts (e.g. the Developer monitor) can
     *      opt in via gobj_find_service("__window_manager__").
     *
     *      Responsive placement: a floating bar pinned bottom-left on
     *      desktop (where the bottom is clear), an inline taskbar row in
     *      the shell's free `bottom-sub` zone on mobile (above the primary
     *      menu, which owns the `bottom` zone) so it never covers it.
     *------------------------------------------------*/
    /*  Started here on purpose: c_yuno's mt_play only starts the DEFAULT
     *  service, so every other service is the creator's to start. Left
     *  unstarted it still WORKED -- the dock is built in mt_create and
     *  driven by events, and the gclass has no mt_start -- so nothing
     *  ever complained; it just showed up as `!!C_YUI_WINDOW_MANAGER`
     *  in every trace line and as "stopped" in the frontend view.  */
    gobj_start(gobj_create_service(
        "__window_manager__",
        "C_YUI_WINDOW_MANAGER",
        {
            dock_mode:       "responsive",
            dock_corner:     "bottom-left",
            inline_selector: '[data-zone="bottom-sub"]'
        },
        yuno
    ));

    /*------------------------------------------------*
     *      Is this page still the deployed build? A bar says
     *      so when it is not (C_APP also asks on every
     *      EV_ON_OPEN). Outside the shell: it is the login's
     *      too, the morning after.
     *------------------------------------------------*/
    gobj_start(gobj_create_service(
        "__update_watch__",
        "C_YUI_UPDATE_WATCH",
        {},
        yuno
    ));

    /*------------------------------------------------*
     *          Play
     ***************************************************************/
    gobj_start(yuno);
    gobj_play(yuno);
}


/***************************************************************
 *          Bootstrap on window load
 ***************************************************************/
window.addEventListener("load", function() {
    /*  Remove the static loading banner injected by index.html  */
    let loading = document.getElementById("loading-message");
    if(loading) {
        loading.remove();
    }

    /*  Clean any leftover hash from a previous session  */
    if(!window.location.hash) {
        window.location.hash = "";
    }

    main();
});
