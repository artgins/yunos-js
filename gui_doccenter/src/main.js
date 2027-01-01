/***********************************************************************
 *          main.js
 *
 *          DocCenter, the SPA of the yuno doccenter -- entry point.
 *
 *          The GUI is the declarative shell of @yuneta/gobj-ui
 *          (C_YUI_SHELL + C_YUI_NAV); its structure is in
 *          src/app_config.json. This file registers the GClasses and
 *          starts the yuno.
 *
 *          What stays in this browser (localStorage) is what the reader
 *          prefers: theme, language, navigation. The text of a document
 *          and its title never are.
 *
 *          Copyright (c) 2027, ArtGins.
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

/*  The modules of gobj-ui one by one, and not its index.js: the index
 *  brings every component, with the libraries of each one.  */
import {register_c_yui_shell}  from "@yuneta/gobj-ui/src/c_yui_shell.js";
import {register_c_yui_nav}    from "@yuneta/gobj-ui/src/c_yui_nav.js";
import {register_c_yui_preferences} from "@yuneta/gobj-ui/src/c_yui_preferences.js";
import {register_c_yui_window} from "@yuneta/gobj-ui/src/c_yui_window.js";
import {register_c_yui_window_manager} from "@yuneta/gobj-ui/src/c_yui_window_manager.js";
import {register_c_yui_update_watch} from "@yuneta/gobj-ui/src/c_yui_update_watch.js";
import {yui_install_start_watch} from "@yuneta/gobj-ui/src/yui_install.js";

import {register_c_app} from "./c_app.js";
import {register_c_login} from "./c_login.js";
import {register_c_doc_link} from "./c_doc_link.js";
import {register_c_doc_home} from "./c_doc_home.js";
import {register_c_doc_reader} from "./c_doc_reader.js";

import {setup_locale} from "./locales/locales.js";
import {apply_theme, current_theme} from "./theme.js";

import "bulma/css/bulma.css";
import "@yuneta/gobj-ui/src/c_yui_shell.css";
import "@yuneta/gobj-ui/src/yui_icons.css";
import "./app.css";
import "./login.css";

import app_config from "./app_config.json";
import pkg from "../package.json";


/************************************************
 *          Yuno identity
 ************************************************/
const yuno_name    = "DocCenter";
const yuno_role    = "gui_doccenter";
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
    register_c_ievent_cli();

    /*  Shell  */
    register_c_yui_shell();
    register_c_yui_nav();
    register_c_yui_preferences();
    register_c_yui_window();            // host of the developer panel
    register_c_yui_window_manager();    // ...and its dock
    register_c_yui_update_watch();      // "a new version is available"

    /*  App root, login, link and views  */
    register_c_app();
    register_c_login();
    register_c_doc_link();
    register_c_doc_home();
    register_c_doc_reader();

    /*------------------------------------------------*
     *          Start yuneta
     *------------------------------------------------*/
    /*  A plain string given to createElement2() is TEXT, never markup:
     *  markup is said with html_markup().  */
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
    /*  Avoid timer trace, too much information  */
    gobj_set_gclass_no_trace("C_TIMER", "machine", true);
    gobj_set_global_no_trace("timer_periodic", true);

    /*  Listen for the install offer. The event itself was caught earlier
     *  by public/install-prompt.js; this picks up the re-emission.  */
    yui_install_start_watch();

    /*------------------------------------------------*
     *          Create the __yuno__
     *------------------------------------------------*/
    const yuno = gobj_create_yuno(
        "gui_doccenter_yuno",
        "C_YUNO",
        {
            yuno_name:    yuno_name,
            yuno_role:    yuno_role,
            yuno_version: yuno_version
        }
    );

    setup_locale();

    /*  The theme of the reader, before anything is drawn  */
    apply_theme(current_theme());

    /*------------------------------------------------*
     *      C_APP is the default service: it owns the login and the
     *      link, and shows the shell only with a session.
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
     *      Window manager: the dock of the developer panel. Floating
     *      on a desktop, a row above the bottom menu on a phone.
     *      c_yuno starts only the default service: the others are
     *      started here.
     *------------------------------------------------*/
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
     *      Is this page still the deployed build? Outside the
     *      shell: the bar is for the login screen too.
     *------------------------------------------------*/
    gobj_start(gobj_create_service(
        "__update_watch__",
        "C_YUI_UPDATE_WATCH",
        {},
        yuno
    ));

    /*------------------------------------------------*
     *          Play
     *------------------------------------------------*/
    gobj_start(yuno);
    gobj_play(yuno);
}


/***************************************************************
 *          Bootstrap on window load
 ***************************************************************/
window.addEventListener("load", function() {
    /*  Remove the static loading banner injected by index.html  */
    const loading = document.getElementById("loading-message");
    if(loading) {
        loading.remove();
    }
    main();
});
