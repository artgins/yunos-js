/***********************************************************************
 *          c_treedb_connections.js
 *
 *      C_TREEDB_CONNECTIONS — the Settings page: an EDITABLE Tabulator table
 *      of backend connections, persisted to browser localStorage (via
 *      C_TREEDB_CONFIG, whose `connections` attr is SDF_PERSIST).
 *
 *      The table is the single source of truth for connections: editing a
 *      cell, adding a row, or deleting a row writes the whole list back to
 *      C_TREEDB_CONFIG, which persists it and publishes
 *      EV_CONNECTIONS_CHANGED; the app root then reconciles the live
 *      transports (open new, recreate edited, close removed). The picker in
 *      each workspace only SELECTS which services to open — connection
 *      management lives here.
 *
 *      Each connection is the C_IEVENT_CLI entry to ONE yuno: its public
 *      wss url + remote role + service. Transports open ONLY from the
 *      connect/disconnect button of a row (the persisted `enabled`
 *      intent) — editing a row's coordinates never auto-connects; it
 *      DISABLES the connection until the user reconnects. On the first
 *      connect C_TREEDB_LINKS discovers that yuno's C_NODE / C_TRANGER
 *      services automatically (`services` command) and persists the
 *      WHOLE found list in the connection's `services`; the refresh
 *      button of a row re-runs the discovery.
 *
 *      ONE ROW PER CONNECTION, with no services under it. The services a
 *      connection discovers are handed WHOLE to the pickers of Topics /
 *      Graphs, and those decide which treedb to open; this page says which
 *      BACKENDS there are. Its checkbox MARKS a connection (`browse`): the
 *      pickers list the connections that are connected or marked. The live
 *      state is a dot and a word in one cell; what only exists here —
 *      editing the url, connect, clone, delete — stays here, as icons at
 *      the end of the row.
 *      Deleting a row asks for confirmation (shell yes/no dialog).
 *
 *      A view: builds its own `$container` for the shell to mount.
 *
 *      Every click of the table is an EVENT (the SPA's contract: a DOM
 *      handler's only job is to make one). A Tabulator `cellClick` — the
 *      browse checkbox, the refresh, the connect/disconnect, the ✕ — sends
 *      EV_TOGGLE_CONN_BROWSE /
 *      EV_REFRESH_SERVICES / EV_TOGGLE_CONN_ENABLED /
 *      EV_REMOVE_CONN carrying IDENTITIES (conn_id: a kw must stay
 *      plain JSON), and the work happens in the action. Even the removal's
 *      confirmation comes back as one (EV_CONFIRM_REMOVE_CONN), so no state
 *      is mutated inside a promise's `.then`. Widget plumbing that is not an
 *      action stays a plain call (the `cellEdited` → persist of the inline
 *      editor, the formatters).
 *
 *          Copyright (c) 2026, ArtGins.
 *          All Rights Reserved.
 ***********************************************************************/
import {
    SDATA, SDATA_END, data_type_t,
    gclass_create, log_error, log_warning, gobj_short_name,
    gobj_read_attr, gobj_write_attr,
    gobj_subscribe_event,
    gobj_unsubscribe_event,
    gobj_find_service,
    gobj_send_event,
    gobj_post_event,
    gobj_is_destroying,
    createElement2, refresh_language,
} from "@yuneta/gobj-js";

import {t} from "i18next";

import {TabulatorFull as Tabulator} from "tabulator-tables";

import {
    yui_shell_confirm_yesno,
    yui_shell_confirm_danger,
    yui_shell_show_modal,
} from "@yuneta/gobj-ui/src/shell_modals.js";
import {yui_shell_of} from "@yuneta/gobj-ui/src/c_yui_shell.js";
import {attach_clear} from "@yuneta/gobj-ui/src/yui_inputs.js";
import {yui_tabulator_lang, yui_tabulator_relocalize} from "@yuneta/gobj-ui/src/yui_tabulator_i18n.js";
import {yui_toolbar, yui_toolbar_icon} from "@yuneta/gobj-ui/src/yui_toolbar.js";
import {
    yui_table_paging,
    yui_table_filters,
    yui_table_wire,
} from "@yuneta/gobj-ui/src/yui_table_standard.js";

import {
    treedb_config_get_connections,
    treedb_config_get_connection,
    treedb_config_conn_services,
} from "./c_treedb_config.js";

import {
    treedb_links_is_connected,
    treedb_links_is_scanning,
} from "./c_treedb_links.js";

import {
    plan_conn_import,
    conn_is_marked,
    conns_browse_state,
    word_start_filter,
} from "./conn_helpers.js";


/***************************************************************
 *              Constants
 ***************************************************************/
const GCLASS_NAME = "C_TREEDB_CONNECTIONS";

/*  What the box of errors says: the failures of a discovery
 *  (C_TREEDB_LINKS), and those of a file of connections. The comment of a
 *  backend goes there too, as it came.  */
export const SCAN_ERROR_I18N_KEYS = [
    "scan failed", "scan timeout", "connection closed", "backend not connected",
    "services failed", "bad services answer",
    "the file could not be read", "the file is not a connections export",
    "the file holds no usable connection"
];

/*  The name under which the table keeps its rows per page (gobj-ui
 *  yui_table_standard.js), in the browser.  */
const TABLE_ID = "connections";

/*  What an exported connections file says it is. A file that does not say so
 *  is still accepted if it carries a `connections` list (or IS one) — an
 *  operator hand-writing the list is a legitimate way in — but the marker is
 *  what lets a future format be told apart from this one.  */
const EXPORT_KIND = "yuneta.treedb.connections";
const EXPORT_VERSION = 1;


/***************************************************************
 *              Attrs
 ***************************************************************/
const attrs_table = [
SDATA(data_type_t.DTP_POINTER,  "subscriber",  0,  null,  "Subscriber of output events"),
SDATA(data_type_t.DTP_STRING,   "title",       0,  "",    "Tab title"),
SDATA(data_type_t.DTP_POINTER,  "$container",  0,  null,  "Root HTML element (mounted by the shell)"),
SDATA(data_type_t.DTP_POINTER,  "tabulator",   0,  null,  "Tabulator instance"),
SDATA(data_type_t.DTP_STRING,   "table_id",    0,  "",    "DOM id of the table div"),
SDATA_END()
];

let PRIVATE_DATA = {
    $scan_errors: null,   /*  refresh failure report area  */
    $import_notice: null, /*  what the last import added / skipped  */
    $count:       null,   /*  "N connections · K to browse"  */
    delete_modal: null,   /*  the remove-several box, while it is up  */
    connect_modal: null,  /*  the connect-several box, while it is up  */
    paste_modal:  null,   /*  the paste box, while it is up  */
    $search:      null,
    search:       "",     /*  survives a reload (a scan finishing)  */
    import_notice: null,  /*  {added, skipped}: kept, so it survives a language change  */
    $help:        null,   /*  the how-to-use paragraph, folded by default  */
    $help_btn:    null,   /*  the (i) that folds/unfolds it  */
    $import_file: null,   /*  hidden <input type=file> of the Import button  */
    resize_pending: false,/*  a parent re-measure is already queued for this frame  */
    refilter_posted: false,/*  a pass of the status filter is posted for this turn  */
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
    gobj_write_attr(gobj, "table_id", "treedb_connections_table");
    build_ui(gobj);
}

/***************************************************************
 *          Framework Method: Start
 *
 *  Subscriptions live HERE so they pair with the unsubscribes in mt_stop.
 *  This view is `lazy_destroy`: it is destroyed and re-created on every
 *  visit to Settings, so a subscription taken in mt_create and never undone
 *  added a whole set per visit — each one delivering into a gobj that had
 *  already been destroyed.
 ***************************************************************/
function mt_start(gobj)
{
    /*  Refresh the status column when a connection goes up/down, and
     *  reload the tree when a discovery finishes (auto on first connect,
     *  or the refresh button). NOT subscribed to EV_CONNECTIONS_CHANGED:
     *  the table is the source of those changes, so reloading from them
     *  would fight the editor.  */
    let links = gobj_find_service("treedb_links", false);
    if(links) {
        gobj_subscribe_event(links, "EV_ON_OPEN", {}, gobj);
        gobj_subscribe_event(links, "EV_ON_CLOSE", {}, gobj);
        gobj_subscribe_event(links, "EV_TREEDB_SCAN_DONE", {}, gobj);
        gobj_subscribe_event(links, "EV_TREEDB_SCAN_ERROR", {}, gobj);
    } else {
        log_error(`${gobj_short_name(gobj)}: no treedb_links service: ` +
                  `Settings will not see a connection open, close or scan`);
    }

    /*  The table's headers, its placeholder and everything its formatters
     *  paint (the connect/refresh tooltips, the service checkbox, the status
     *  dot) are rendered by Tabulator from OUR t() calls — no i18n key lives in
     *  that DOM, so refresh_language() cannot reach it. The shell publishes the
     *  switch and the action re-renders the table.  */
    let shell = yui_shell_of(gobj);
    if(shell) {
        gobj_subscribe_event(shell, "EV_LANGUAGE_CHANGED", {}, gobj);
    }

    /*  The shell has appended $container by now, so the table div is in
     *  the DOM and Tabulator can attach.  */
    create_table(gobj);
}

/***************************************************************
 *          Framework Method: Stop
 ***************************************************************/
function mt_stop(gobj)
{
    let links = gobj_find_service("treedb_links", false);
    if(links) {
        gobj_unsubscribe_event(links, "EV_ON_OPEN", {}, gobj);
        gobj_unsubscribe_event(links, "EV_ON_CLOSE", {}, gobj);
        gobj_unsubscribe_event(links, "EV_TREEDB_SCAN_DONE", {}, gobj);
        gobj_unsubscribe_event(links, "EV_TREEDB_SCAN_ERROR", {}, gobj);
    }

    let shell = yui_shell_of(gobj);
    if(shell) {
        gobj_unsubscribe_event(shell, "EV_LANGUAGE_CHANGED", {}, gobj);
    }

    /*
     *  A dialog that outlives its view sends to a gobj that is gone
     */
    for(const name of ["delete_modal", "connect_modal", "paste_modal"]) {
        if(gobj.priv[name]) {
            gobj.priv[name].close();
        }
    }

    let table = gobj_read_attr(gobj, "tabulator");
    if(table) {
        try {
            table.destroy();
        } catch(e) {
            log_warning(`${GCLASS_NAME}: already gone: ${e}`);
        }
        gobj_write_attr(gobj, "tabulator", null);
    }
}

/***************************************************************
 *          Framework Method: Destroy
 *
 *  Remove our $container from the DOM (the view is lazy_destroy: a
 *  hidden leftover copy would shadow the fixed table div id of the
 *  next Settings instance, leaving its Tabulator invisible).
 ***************************************************************/
function mt_destroy(gobj)
{
    let $c = gobj_read_attr(gobj, "$container");
    if($c && $c.parentNode) {
        $c.parentNode.removeChild($c);
    }
    gobj_write_attr(gobj, "$container", null);
}




                    /***************************
                     *      Local Methods
                     ***************************/




/***************************************************************
 *  A stable connection id (survives coordinate edits).
 ***************************************************************/
function new_id()
{
    if(typeof window !== "undefined" && window.crypto && window.crypto.randomUUID) {
        return window.crypto.randomUUID();
    }
    return "c-" + Date.now() + "-" + Math.floor(Math.random() * 1e9);
}

/***************************************************************
 *  Build the root container (header + Add button + table div).
 ***************************************************************/
function build_ui(gobj)
{
    let priv = gobj.priv;
    let table_id = gobj_read_attr(gobj, "table_id");

    let $add = createElement2(
        ["button", {class: "button is-primary CONNECTIONS_ADD", id: "treedb-connections-add",
                    title: t("add connection"),
                    "aria-label": t("add connection"),
                    "data-i18n-title": "add connection",
                    "data-i18n-aria-label": "add connection"},
            [
                ["span", {class: "icon"}, [yui_toolbar_icon("yi-plus")]],
                ["span", {class: "is-hidden-mobile", i18n: "add connection"}, t("add connection")]
            ]
        ]);
    $add.addEventListener("click", () => {
        gobj_send_event(gobj, "EV_ADD_CONN", {}, gobj);
    });

    /*  The connection set is browser-local: without these, moving it to another
     *  browser (or another operator's machine) means retyping every row.  */
    let $export = createElement2(
        ["button", {class: "button CONNECTIONS_EXPORT",
                    title: t("download the connections as a json file"),
                    "aria-label": t("export"),
                    "data-i18n-title": "download the connections as a json file",
                    "data-i18n-aria-label": "export"},
            [
                ["span", {class: "icon"}, [yui_toolbar_icon("yi-file-code")]],
                ["span", {class: "is-hidden-mobile", i18n: "export"}, t("export")]
            ]
        ]);
    $export.addEventListener("click", () => {
        gobj_send_event(gobj, "EV_EXPORT_CONNS", {}, gobj);
    });

    /*  The file input is the OS's, so it stays hidden behind our own button:
     *  its `change` does nothing but turn the picked file into an event.  */
    let $file = createElement2(
        ["input", {type: "file", accept: "application/json,.json",
                   class: "is-hidden CONNECTIONS_IMPORT_FILE",
                   title: t("add the connections of a json file"),
                   "data-i18n-title": "add the connections of a json file",
                   "aria-label": t("add the connections of a json file"),
                   "data-i18n-aria-label": "add the connections of a json file"}]);
    $file.addEventListener("change", () => {
        let file = $file.files && $file.files[0];
        $file.value = "";       /*  so picking the same file twice fires again  */
        if(!file) {
            return;
        }
        file.text()
            .then((text) => {
                if(gobj_is_destroying(gobj)) {
                    return;     /*  Settings left while the file was read  */
                }
                gobj_send_event(gobj, "EV_IMPORT_CONNS", {text: text}, gobj);
            })
            .catch((e) => {
                if(gobj_is_destroying(gobj)) {
                    return;
                }
                gobj_send_event(gobj, "EV_IMPORT_CONNS",
                    {text: "", error: String(e)}, gobj);
            });
    });
    priv.$import_file = $file;

    let $import = createElement2(
        ["button", {class: "button CONNECTIONS_IMPORT",
                    title: t("add the connections of a json file"),
                    "aria-label": t("import"),
                    "data-i18n-title": "add the connections of a json file",
                    "data-i18n-aria-label": "import"},
            [
                ["span", {class: "icon"}, [yui_toolbar_icon("yi-upload")]],
                ["span", {class: "is-hidden-mobile", i18n: "import"}, t("import")]
            ]
        ]);
    $import.addEventListener("click", () => {
        gobj_send_event(gobj, "EV_PICK_IMPORT_FILE", {}, gobj);
    });

    /*  The same import, without the file. The agent console can put a set of
     *  connections on the clipboard (its Schemas picker knows every yuno's
     *  coordinates), and a file on disk between two tabs of one browser is a
     *  detour. Reads the same document as the file import — it is the same
     *  event.  */
    let $paste = createElement2(
        ["button", {class: "button CONNECTIONS_PASTE",
                    title: t("add the connections on the clipboard"),
                    "aria-label": t("paste"),
                    "data-i18n-title": "add the connections on the clipboard",
                    "data-i18n-aria-label": "paste"},
            [
                ["span", {class: "icon"}, [yui_toolbar_icon("yi-paste")]],
                ["span", {class: "is-hidden-mobile", i18n: "paste"}, t("paste")]
            ]
        ]);
    $paste.addEventListener("click", () => {
        gobj_send_event(gobj, "EV_PASTE_CONNS", {}, gobj);
    });

    /*  The how-to-use paragraph is long, and on a phone it pushed the table
     *  itself below the fold. It lives behind this toggle, folded away until
     *  asked for. Like every other control here, the click is an EVENT.  */
    let $help_btn = createElement2(
        ["button", {class: "button ml-2 CONNECTIONS_HELP_TOGGLE",
                    "aria-expanded": "false",
                    title: t("show help"),
                    "aria-label": t("show help"),
                    "data-i18n-title": "show help",
                    "data-i18n-aria-label": "show help"},
            [
                ["span", {class: "icon"}, [yui_toolbar_icon("yi-question")]]
            ]
        ]);
    $help_btn.addEventListener("click", () => {
        gobj_send_event(gobj, "EV_TOGGLE_HELP", {}, gobj);
    });
    priv.$help_btn = $help_btn;
    priv.$paste_btn = $paste;

    let $help = createElement2(
        ["p", {class: "is-size-7 has-text-grey mb-3 is-hidden CONNECTIONS_HELP",
               i18n: "connections help"},
            "Edit cells inline. Each URL is a yuno's public wss endpoint " +
            "(plus its role and service). Connect with the plug button — " +
            "its services are discovered on the first connect and offered " +
            "whole in Topics and Graphs. Mark a connection to list it there " +
            "while it is not connected."]);
    priv.$help = $help;

    let $scan_errors = createElement2(
        ["div", {class: "is-size-7 has-text-danger mb-2 is-hidden CONNECTIONS_SCAN_ERRORS"}, []]);
    priv.$scan_errors = $scan_errors;

    /*  An import that adds nothing because everything was already here is a
     *  correct outcome, not a failure: it says so in grey, beside the red
     *  box and not in it. */
    let $import_notice = createElement2(
        ["div", {class: "is-size-7 has-text-grey mb-2 is-hidden CONNECTIONS_IMPORT_NOTICE"}, []]);
    priv.$import_notice = $import_notice;

    /*  A search box and a count, the same two the pickers carry: this table
     *  holds one row per backend of a deploy centre.  */
    let $search = createElement2(["input", {
        class:        "CONNECTIONS_SEARCH input",
        type:         "text",
        placeholder:  t("search a node or a treedb"),
        "data-i18n-placeholder": "search a node or a treedb",
        /*  A placeholder is not a NAME: it goes away as soon as anything
         *  is typed, and a reader is not required to announce it. The
         *  other searches of this family carry both.  */
        title:        t("search a node or a treedb"),
        "data-i18n-title": "search a node or a treedb",
        "aria-label": t("search a node or a treedb"),
        "data-i18n-aria-label": "search a node or a treedb"
    }]);
    $search.addEventListener("input", () => {
        gobj_send_event(gobj, "EV_SEARCH", {text: $search.value || ""}, gobj);
    });
    priv.$search = $search;

    let $search_control = createElement2(
        ["div", {class: "CONNECTIONS_SEARCH_CONTROL control has-icons-left",
                 style: "width:14rem;"}, [
            $search,
            ["span", {class: "icon is-left"}, [["span", {class: "yi-magnifying-glass"}, ""]]]
        ]]
    );
    attach_clear($search_control, $search);

    priv.$count = createElement2(
        ["span", {class: "CONNECTIONS_COUNT is-size-7 has-text-grey ml-2"}, ""]);

    /*  Deleting SEVERAL connections without touching the row checkbox — which
     *  means "browse this backend" and cannot also mean "kill this backend".
     *  A deliberate, rare, destructive job gets its own dialog: tick what
     *  goes, read the list, press once.  */
    let $delete_many = createElement2(
        ["button", {class: "button CONNECTIONS_DELETE_MANY", type: "button",
                    title: t("remove several connections"),
                    "aria-label": t("remove several connections"),
                    "data-i18n-title": "remove several connections",
                    "data-i18n-aria-label": "remove several connections"},
            [
                ["span", {class: "icon"}, [yui_toolbar_icon("yi-trash")]],
                ["span", {class: "is-hidden-mobile", i18n: "remove"}, "Remove"]
            ]
        ]);
    $delete_many.addEventListener("click", () => {
        gobj_send_event(gobj, "EV_DELETE_MANY", {}, gobj);
    });

    /*  Connecting SEVERAL. The row's plug does one; a pasted deploy centre
     *  is two hundred rows, and the browse checkbox cannot be borrowed for
     *  this — it already means "browse this backend". Its own dialog, like
     *  the removal, except this one is not destructive: it opens showing
     *  the connect INTENT of every connection, so the same box that
     *  connects a selection disconnects one.  */
    let $connect_many = createElement2(
        ["button", {class: "button CONNECTIONS_CONNECT_MANY", type: "button",
                    title: t("connect several connections"),
                    "aria-label": t("connect several connections"),
                    "data-i18n-title": "connect several connections",
                    "data-i18n-aria-label": "connect several connections"},
            [
                ["span", {class: "icon"}, [yui_toolbar_icon("yi-plug")]],
                ["span", {class: "is-hidden-mobile", i18n: "connect"}, "Connect"]
            ]
        ]);
    $connect_many.addEventListener("click", () => {
        gobj_send_event(gobj, "EV_CONNECT_MANY", {}, gobj);
    });

    /*  A flex column of the height of the stage, as the picker: the
     *  toolbar and the notes take their own height, and the table takes
     *  what is left (`flex:1; min-height:0` around it, `maxHeight: 100%`
     *  in Tabulator). Up to 1.3.15 the table was capped at 70vh, a share
     *  of the WINDOW: it scrolled its rows with free space under it on a
     *  tall screen, and pushed its paginator off a short one.  */
    let $container = createElement2(
        ["div", {class: "C_TREEDB_CONNECTIONS ytreedb-connections p-4",
                 style: "display:flex; flex-direction:column; height:100%;"},
            [
                /*  ONE row that scrolls sideways when it does not fit, never
                 *  two (gobj-ui README, "Conventions" -> "A table: a filter
                 *  on every column, the paginator always, the toolbar in one
                 *  row"). Up to gui_treedb 1.3.10 it wrapped, and on a phone
                 *  the title, the search and the actions took three rows of
                 *  the screen the table needed. Each group is a section of
                 *  the toolbar: it does not shrink and does not wrap. The
                 *  actions take the right with `margin-left:auto` while the
                 *  row fits.  */
                yui_toolbar({class: "CONNECTIONS_HEADER mb-3", style: "flex:none;"}, [
                    ["div", {class: "CONNECTIONS_TITLE yui-horizontal-toolbar-section mr-2"}, [
                        ["h2", {class: "title is-5 mb-0", i18n: "connections"}, "Connections"],
                        $help_btn
                    ]],
                    ["div", {class: "CONNECTIONS_FINDER yui-horizontal-toolbar-section mr-2"},
                        [$search_control]],
                    ["div", {class: "yui-horizontal-toolbar-section mr-2"}, [priv.$count]],
                    ["div", {class: "CONNECTIONS_ACTIONS yui-horizontal-toolbar-section",
                             style: "gap:.5rem; margin-left:auto;"},
                        [$add, $connect_many, $delete_many, $export, $import,
                         $paste, $file]]
                ]),
                $help,
                $scan_errors,
                $import_notice,
                ["div", {class: "CONNECTIONS_TABLEWRAP", style: "flex:1; min-height:0;"},
                    [["div", {class: "CONNECTIONS_TABLE", id: table_id}, []]]]
            ]
        ]
    );

    gobj_write_attr(gobj, "$container", $container);
    refresh_language($container, t);
}

/***************************************************************
 *  The rows of the table: one per connection. Its discovered
 *  services are not rows here — they are handed whole to the pickers
 *  of Topics / Graphs; only their count, and their names for the
 *  search, travel with the row.
 ***************************************************************/
function rows_from_config(gobj)
{
    let config = gobj_find_service("treedb_config", false);
    let conns = config ? treedb_config_get_connections(config) : [];

    /*  No `connected` here: the link state is read LIVE by the formatters
     *  (status_dot, status, actions), so the reformat of a link going up or
     *  down repaints it. Up to 1.4.0 the dot of the label read a copy taken
     *  when the rows were loaded, and kept the old colour until the next
     *  load (a visit to another menu).  */
    return conns.map(function(c) {
        let services = treedb_config_conn_services(c);
        return {
            id:                  c.id,
            _type:               "conn",
            conn_id:             c.id,
            label:               c.label || "",
            url:                 c.url || "",
            remote_yuno_role:    c.remote_yuno_role || "",
            remote_yuno_service: c.remote_yuno_service || "",
            browse:              conn_is_marked(c),
            n_services:          services.length,
            _services:           services.map((svc) => svc.service).join(" ")
        };
    });
}

/***************************************************************
 *  Write the whole table back to C_TREEDB_CONFIG (persist +
 *  reconcile links). Each connection keeps its discovered `services`
 *  and its `browse` mark (the checkbox column edits that one through
 *  EV_SET_CONNS_BROWSE).
 ***************************************************************/
function persist(gobj)
{
    let table = gobj_read_attr(gobj, "tabulator");
    if(!table) {
        return;
    }
    let config = gobj_find_service("treedb_config", false);
    let list = table.getData().map((r) => {
        let prev = config ? treedb_config_get_connection(config, r.id) : null;
        let url     = (r.url || "").trim();
        let role    = (r.remote_yuno_role || "").trim();
        let service = (r.remote_yuno_service || "").trim();
        /*
         *  Editing the entry coordinates NEVER auto-connects: the edited
         *  row comes back disabled and stays down until the user clicks
         *  its connect button.
         */
        let enabled = !!(prev && prev.enabled);
        if(prev && (url !== (prev.url || "")
                || role !== (prev.remote_yuno_role || "")
                || service !== (prev.remote_yuno_service || ""))) {
            enabled = false;
        }
        return {
            id:                  r.id || new_id(),
            label:               (r.label || "").trim() || url,
            url:                 url,
            remote_yuno_role:    role,
            remote_yuno_service: service,
            enabled:             enabled,
            browse:              prev ? conn_is_marked(prev) : false,
            services:            (prev && Array.isArray(prev.services)) ? prev.services : []
        };
    });
    if(config) {
        gobj_send_event(config, "EV_SET_CONNECTIONS", {connections: list}, gobj);
    }
}

/***************************************************************
 *  Repaint one row of the table (its formatters read the live
 *  connection/link state, so a state change is a reformat). Silent when
 *  the row is gone — the table may be mid-rebuild.
 ***************************************************************/
function reformat_row(gobj, row_id)
{
    let table = gobj_read_attr(gobj, "tabulator");
    if(!table) {
        return;
    }
    try {
        let row = table.getRow(row_id);
        if(row) {
            row.reformat();
        }
    } catch(e) {
        log_warning(`${GCLASS_NAME}: table mid-rebuild: ${e}`);
    }
}

/***************************************************************
 *  Paint (or clear) the scan failure report.
 ***************************************************************/
function show_scan_errors(gobj, errors)
{
    let priv = gobj.priv;
    let $box = priv.$scan_errors;
    if(!$box) {
        return;
    }
    while($box.firstChild) {
        $box.removeChild($box.firstChild);
    }
    if(!errors || !errors.length) {
        $box.classList.add("is-hidden");
        return;
    }
    for(let err of errors) {
        let $line = createElement2(["div", {class: "CONNECTIONS_SCAN_ERROR"}, []]);
        $line.textContent = (err.yuno ? `${err.yuno}: ` : "") +
            t(/* i18n: SCAN_ERROR_I18N_KEYS */ err.error || "scan failed");
        $box.appendChild($line);
    }
    $box.classList.remove("is-hidden");
}

/***************************************************************
 *  Say what the last import did. Kept in priv, because a count
 *  composed at render time cannot re-translate itself: the language
 *  can change while the line is on screen.
 ***************************************************************/
function render_import_notice(gobj)
{
    let priv = gobj.priv;
    let $box = priv.$import_notice;
    if(!$box) {
        return;
    }
    let n = priv.import_notice;
    if(!n || (!n.added && !n.skipped)) {
        $box.textContent = "";
        $box.classList.add("is-hidden");
        return;
    }
    let parts = [];
    if(n.added) {
        parts.push(t("{{n}} connections added", {n: n.added}));
    }
    if(n.skipped) {
        parts.push(t("{{n}} connections already here", {n: n.skipped}));
    }
    $box.textContent = parts.join(" \u00b7 ");
    $box.classList.remove("is-hidden");
}

/***************************************************************
 *  Record what an import did and show it.
 ***************************************************************/
function set_import_notice(gobj, notice)
{
    gobj.priv.import_notice = notice;
    render_import_notice(gobj);
}

/***************************************************************
 *  A formatter returns HTML, so what comes from the data is escaped:
 *  a connection label is typed by the operator.
 ***************************************************************/
function esc(v)
{
    return String(v === undefined || v === null ? "" : v)
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;");
}

/***************************************************************
 *  The live dot of a connection — the same one the picker of
 *  gui_treedb and the one of gui_agent paint.
 ***************************************************************/
function status_dot(connected)
{
    return `<span class="CONNECTIONS_STATUS_DOT" style="display:inline-block; ` +
        `width:0.7em; height:0.7em; border-radius:50%; margin-right:0.5em; ` +
        `vertical-align:middle; background:${connected ? "#48c78e" : "#b5b5b5"};"></span>`;
}

/***************************************************************
 *  Which of the four row actions a control IS. One table, read
 *  by the pointer path and by the keyboard path alike.
 ***************************************************************/
function action_of($el)
{
    if(!$el || !$el.classList) {
        return null;
    }
    if($el.classList.contains("CONNECTIONS_REFRESH")) {
        return "EV_REFRESH_SERVICES";
    }
    if($el.classList.contains("CONNECTIONS_CONNECT")) {
        return "EV_TOGGLE_CONN_ENABLED";
    }
    if($el.classList.contains("CONNECTIONS_CLONE")) {
        return "EV_CLONE_CONN";
    }
    if($el.classList.contains("CONNECTIONS_DELETE")) {
        return "EV_REMOVE_CONN";
    }
    return null;
}

function make_columns(gobj)
{
    /*  One row per connection: the checkbox MARKS it to browse (the pickers
     *  of Topics / Graphs list the connections connected or marked), the
     *  status is a dot and a word in one cell, and what only lives here
     *  (edit the url, connect, clone, delete) sits at the end of the row.
     *
     *  A cellClick is an OS notification: its only job is to make an event,
     *  and the kw carries an IDENTITY (conn_id) — never the row or the
     *  cell: a kw must stay plain JSON (the machine trace serializes it).  */
    function browse_formatter(cell)
    {
        let d = cell.getData();
        let $cb = document.createElement("input");
        $cb.type = "checkbox";
        $cb.className = "CONNECTIONS_CONN_CHECK";
        $cb.checked = !!d.browse;
        $cb.setAttribute("aria-label", t("browse"));
        $cb.title = t("browse");
        $cb.dataset.i18nTitle = "browse";
        $cb.dataset.i18nAriaLabel = "browse";
        return $cb;
    }

    function browse_click(e, cell)
    {
        gobj_send_event(gobj, "EV_TOGGLE_CONN_BROWSE", {conn_id: cell.getData().conn_id}, gobj);
    }

    /*  The column's own box, in the header: it marks or unmarks every
     *  connection the filter leaves ON SCREEN. A pasted deploy centre
     *  arrives with nothing marked and two hundred backends in it.
     *
     *  A `titleFormatter` runs again only on `setColumns()`, which redraws
     *  every row with it — a whole table repainted to move one checkbox
     *  between its three states. So the states are written on the LIVE
     *  element after every change (paint_browse_header), and this runs once.  */
    function browse_title_formatter(cell)
    {
        let $cb = document.createElement("input");
        $cb.type = "checkbox";
        $cb.className = "CONNECTIONS_ALL_CHECK";
        $cb.setAttribute("aria-label", t("browse everything on screen"));
        $cb.title = t("browse everything on screen");
        $cb.dataset.i18nTitle = "browse everything on screen";
        $cb.dataset.i18nAriaLabel = "browse everything on screen";
        paint_browse_box($cb, browse_header_state(gobj));
        return $cb;
    }

    /*  The click is an OS notification: its whole job is to make an event.
     *
     *  Do NOT preventDefault() here to stop the browser ticking the box on
     *  its own. Cancelling a checkbox click makes the browser REVERT the
     *  tick when the dispatch ends — and the repaint that the event
     *  triggers runs in a microtask BEFORE that, so the revert lands last
     *  and the header answers a click by doing nothing at all.  */
    function browse_header_click(e, column)
    {
        gobj_send_event(gobj, "EV_TOGGLE_ALL_BROWSE", {}, gobj);
    }

    /*  Name: the label with the live dot in front, and how many services
     *  the connection discovered — the ones it hands to the pickers.  */
    function name_formatter(cell)
    {
        let d = cell.getData();
        let links = gobj_find_service("treedb_links", false);
        let connected = links ? treedb_links_is_connected(links, d.conn_id) : false;
        let count = d.n_services
            ? ` <span class="CONNECTIONS_SERVICES_COUNT is-size-7 has-text-grey">` +
              `· ${d.n_services} ${esc(t("services"))}</span>`
            : "";
        return status_dot(connected) +
            `<span class="CONNECTIONS_CONN has-text-weight-semibold">${esc(d.label)}</span>${count}`;
    }

    /*  What the status cell of a connection says, and whether its link is
     *  up. Read LIVE from the links: the status is not in the row. The
     *  formatter paints it, and the header filter searches it.  */
    function conn_status(d)
    {
        let links = gobj_find_service("treedb_links", false);
        let config = gobj_find_service("treedb_config", false);
        let conn = config ? treedb_config_get_connection(config, d.conn_id) : null;
        let connected = links ? treedb_links_is_connected(links, d.conn_id) : false;
        let scanning = links ? treedb_links_is_scanning(links, d.conn_id) : false;
        let key = connected
            ? (scanning ? "refreshing services" : "connected")
            : ((conn && conn.enabled) ? "connecting" : "disconnected");
        return {text: t(key), connected: connected};
    }

    function status_text(d)
    {
        if(!d || d._type !== "conn") {
            return "";
        }
        return conn_status(d).text;
    }

    /*  Status: a dot and the word, in ONE cell — the picker's shape. The
     *  three icon columns it used to take are back to being what they are:
     *  actions, at the end of the row.  */
    function status_formatter(cell)
    {
        let d = cell.getData();
        if(d._type !== "conn") {
            return "";
        }
        let status = conn_status(d);
        let cls = status.connected ? "has-text-success" : "has-text-grey";
        return `<span class="CONNECTIONS_STATUS is-size-7 ${cls}">${esc(status.text)}</span>`;
    }

    function action_formatter(cell)
    {
        let d = cell.getData();
        if(d._type !== "conn") {
            return "";
        }
        let config = gobj_find_service("treedb_config", false);
        let links = gobj_find_service("treedb_links", false);
        let conn = config ? treedb_config_get_connection(config, d.conn_id) : null;
        let enabled = !!(conn && conn.enabled);
        let connected = links ? treedb_links_is_connected(links, d.conn_id) : false;
        let scanning = links ? treedb_links_is_scanning(links, d.conn_id) : false;

        let refresh_cls = (connected && !scanning) ? "" : " has-text-grey-light";
        let refresh_title = scanning ? t("refreshing services") : t("refresh services");
        let plug_icon = enabled ? "yi-plug-slash" : "yi-plug";
        let plug_cls = enabled ? " has-text-danger" : " has-text-success";
        let plug_title = enabled ? t("disconnect") : t("connect");

        /*
         *  role + tabindex, because a <span> is not a control: these four
         *  had their title and their aria-label and were still unreachable
         *  from the keyboard -- no tab stop, and Enter over them does
         *  nothing a browser understands. The keydown handler below is the
         *  other half; a real <button> would bring both for free, and it
         *  also brings Bulma's button box, which is not what a 44px action
         *  cell can afford.
         *
         *  `data-conn_id` so the keyboard path can name the row without
         *  going back through Tabulator for the cell it came from.
         */
        const ctl = (cls, title, label, icon) =>
            `<span class="icon ${cls}" role="button" tabindex="0" ` +
            `data-conn_id="${esc(d.conn_id)}" ` +
            `title="${esc(title)}" aria-label="${esc(label)}">` +
            `<i class="${icon}"></i></span>`;

        return ctl(`CONNECTIONS_REFRESH${refresh_cls}`,
                   refresh_title, refresh_title, "yi-arrows-rotate") +
               ctl(`CONNECTIONS_CONNECT${plug_cls}`,
                   plug_title, plug_title, plug_icon) +
               ctl("CONNECTIONS_CLONE",
                   t("clone this connection"), t("clone"), "yi-copy") +
               ctl("CONNECTIONS_DELETE has-text-danger",
                   t("remove"), t("remove"), "yi-trash");
    }

    /*  One cell, four actions: which one was pressed is asked of the DOM,
     *  not of four columns of 48px that a phone cannot afford.  */
    function action_click(e, cell)
    {
        let d = cell.getData();
        if(d._type !== "conn") {
            return;
        }
        let $hit = e.target && e.target.closest ? e.target.closest("span.icon") : null;
        if(!$hit) {
            return;
        }
        let event = action_of($hit);
        if(!event) {
            return;
        }
        gobj_send_event(gobj, event, {conn_id: d.conn_id}, gobj);
    }

    /*
     *  minWidth per column so `fitColumns` never shrinks them below a
     *  legible size: on a narrow (mobile) viewport Tabulator then scrolls
     *  the table horizontally instead of squishing the columns unreadable;
     *  on desktop the widthGrow weights fill the extra width.
     */
    return [
        {title: "", field: "_browse", width: 44, minWidth: 44, headerSort: false,
            headerFilter: false,
            hozAlign: "center", headerHozAlign: "center", resizable: false,
            formatter: browse_formatter, cellClick: browse_click,
            titleFormatter: browse_title_formatter, headerClick: browse_header_click},
        {title: t("label"),   field: "label", minWidth: 220, widthGrow: 2,
            formatter: name_formatter, editor: "input"},
        {title: t("url"),     field: "url",                 editor: "input",
            minWidth: 200, widthGrow: 2},
        {title: t("role"),    field: "remote_yuno_role",    editor: "input",
            minWidth: 120, widthGrow: 1},
        {title: t("service"), field: "remote_yuno_service", editor: "input",
            minWidth: 120, widthGrow: 1},
        /*  The status is not in the row (the formatter asks the links
         *  for it), so its filter searches the words the cell shows, each
         *  from its start: "connected" is inside "disconnected". A link
         *  that goes up or down asks it again (refresh_status). Up to
         *  gui_treedb 1.5.2 the column had no filter. 150px: the
         *  placeholder of the filter in the longest locale.  */
        {title: t("status"), field: "_status", minWidth: 150, widthGrow: 1,
            headerSort: false, headerFilterFunc: word_start_filter(status_text),
            formatter: status_formatter},
        {title: "", field: "_actions", width: 152, minWidth: 152, headerSort: false,
            headerFilter: false,
            hozAlign: "right", formatter: action_formatter, cellClick: action_click}
    ];
}

/***************************************************************
 *  The connections the header box covers: the ones the search leaves
 *  ON SCREEN. Ticking what a filter hides is how one click takes a
 *  hundred backends you were not looking at — the same rule the
 *  library's selection column follows.
 *
 *  Read from the CONFIG and narrowed to what the table shows: a header
 *  drawn before the rows land covers nothing and paints itself dead,
 *  and reload_table repaints it the moment they do. Only a table that
 *  cannot be asked at all (not created, or asked mid-build) falls back
 *  to the whole set.
 ***************************************************************/
function visible_conns(gobj)
{
    let config = gobj_find_service("treedb_config", false);
    let all = config ? treedb_config_get_connections(config) : [];
    let table = gobj_read_attr(gobj, "tabulator");
    if(!table) {
        return all;
    }

    let shown = [];
    try {
        shown = table.getData("active") || [];
    } catch(e) {
        return all;     /*  asked before the table was built  */
    }
    let on_screen = new Set(shown
        .filter((d) => d && d._type === "conn")
        .map((d) => d.conn_id));
    return all.filter((c) => c && on_screen.has(c.id));
}

/***************************************************************
 *  What the header box has to say: the three states, and whether
 *  there is anything on screen at all (an empty table is a dead box,
 *  not an unmarked one).
 ***************************************************************/
function browse_header_state(gobj)
{
    let conns = visible_conns(gobj);
    return {
        state: conns_browse_state(conns),
        any:   conns.length > 0
    };
}

function paint_browse_box($cb, info)
{
    $cb.disabled = !info.any;
    $cb.checked = (info.state === "all");
    $cb.indeterminate = (info.state === "some");
}

/***************************************************************
 *  Repaint the live header box (the element the formatter left in the
 *  header, found where it is and not kept in a field that a redraw
 *  would leave pointing at a checkbox nobody can see).
 ***************************************************************/
function paint_browse_header(gobj)
{
    let $c = gobj_read_attr(gobj, "$container");
    let $cb = $c ? $c.querySelector(".CONNECTIONS_ALL_CHECK") : null;
    if(!$cb) {
        return;
    }
    paint_browse_box($cb, browse_header_state(gobj));
}

/***************************************************************
 *  Create the Tabulator instance and load the persisted rows.
 ***************************************************************/
function create_table(gobj)
{
    let table_id = gobj_read_attr(gobj, "table_id");

    /*  Attach Tabulator to OUR table div (not the global `#id` selector):
     *  a stale hidden container with the same id would win the
     *  document-wide query and swallow the table.  */
    let $container = gobj_read_attr(gobj, "$container");
    let $div = $container ? $container.querySelector(`#${table_id}`) : null;
    if(!$div) {
        log_error(`${GCLASS_NAME}: table div '${table_id}' not found in $container`);
        return;
    }

    let settings = {
        ...yui_tabulator_lang(t),
        index:          "id",
        layout:         "fitColumns",
        maxHeight:      "100%",
        /*  The VIRTUAL renderer: every row is one line high, and virtual is
         *  what a deploy centre with hundreds of backends needs.  */
        placeholder:    t("no connections - click add connection"),
        columnDefaults: {headerHozAlign: "left", resizable: true},
        /*  The standard table: a filter on every column of data, the
         *  paginator always, every connection loaded.  */
        ...yui_table_paging({persist_id: TABLE_ID}),
        columns:        yui_table_filters(make_columns(gobj))
    };

    let table = new Tabulator($div, settings);
    yui_table_wire(table, t, {persist_id: TABLE_ID});
    /*  The header box covers the rows the filters leave, and a header
     *  filter changes them with no event of ours. `renderComplete` and not
     *  `dataFiltered`: the latter runs inside the filter, before the table
     *  holds the rows it kept, so `getData("active")` still answers the old
     *  set there.  */
    table.on("renderComplete", function() {
        paint_browse_header(gobj);
    });
    table.on("tableBuilt", function() {
        /*  The header is drawn BEFORE this, with no rows to cover, so the
         *  box it carries is born dead. Repaint it once the rows are in, or
         *  a fresh load leaves a checkbox that cannot even be clicked. And
         *  the count over the table: up to gui_treedb 1.5.2 only a reload
         *  wrote it, and the page opened with the line empty.  */
        let rows = rows_from_config(gobj);
        Promise.resolve(table.setData(rows)).then(function() {
            update_count(gobj, rows);
            paint_browse_header(gobj);
        }).catch(function(err) {
            log_warning(`${GCLASS_NAME}: first load failed: ${err && err.message}`);
        });
    });
    /*  Any inline cell edit → persist the whole table.  */
    table.on("cellEdited", function() {
        persist(gobj);
    });

    /*
     *  The keyboard half of the row actions.
     *
     *  They are spans carrying role="button" and a tab stop, and a span
     *  does nothing on Enter: the browser only does that for real controls.
     *  Delegated on the table and not wired per control, because the
     *  virtual renderer rebuilds every row it scrolls past -- a listener
     *  attached at render time is a race with the next one.
     *
     *  Space is taken too, and its default is suppressed: over a focused
     *  control it scrolls the page.
     */
    $div.addEventListener("keydown", function(e) {
        if(e.key !== "Enter" && e.key !== " " && e.key !== "Spacebar") {
            return;
        }
        let $hit = e.target && e.target.closest?
            e.target.closest("span.icon[role='button']") : null;
        if(!$hit) {
            return;
        }
        let event = action_of($hit);
        let conn_id = $hit.getAttribute("data-conn_id") || "";
        if(!event || !conn_id) {
            return;
        }
        e.preventDefault();
        gobj_send_event(gobj, event, {conn_id: conn_id}, gobj);
    });
    gobj_write_attr(gobj, "tabulator", table);
}

/***************************************************************
 *  Reload the table from the config (a scan finished, a row was
 *  added, marked or removed).
 *
 *  `replaceData()` and not `setData()`: it keeps the scroll and the
 *  page where the reader left them. Up to 1.4.0 every reload went
 *  back to the top: ticking the box of a row, or the scan that runs
 *  when a connection opens for the first time, lost the row the
 *  reader was looking at.
 *
 *  `show_id`: the row to bring into view after the reload -- the one
 *  just added or cloned, which is the one the reader fills next.
 ***************************************************************/
function reload_table(gobj, show_id)
{
    let table = gobj_read_attr(gobj, "tabulator");
    if(!table) {
        return;
    }
    let rows = rows_from_config(gobj);

    Promise.resolve(table.replaceData(rows)).then(function() {
        update_count(gobj, rows);
        paint_browse_header(gobj);
        if(show_id) {
            show_row(table, show_id);
        }
    }).catch(function(err) {
        log_warning(`${GCLASS_NAME}: table mid-rebuild: ${err && err.message}`);
    });
}

/***************************************************************
 *  Ask the status filter again ONCE for all the link events of this
 *  turn (EV_REFILTER_STATUS, posted to myself): a backend that goes
 *  down closes all its links at once, and each pass asks the status
 *  of every row. Up to gui_treedb 1.5.2 each event made its own pass.
 ***************************************************************/
function post_status_refilter(gobj)
{
    let priv = gobj.priv;
    if(priv.refilter_posted) {
        return;
    }
    if(gobj_post_event(gobj, "EV_REFILTER_STATUS", {}, gobj) < 0) {
        return;     // Error already logged
    }
    priv.refilter_posted = true;
}

/***************************************************************
 *  Bring a row into view: its page, then the row. A row that the
 *  header filters hide has nothing to show, and that is the
 *  reader's filter, not an error.
 ***************************************************************/
function show_row(table, row_id)
{
    let shown = table.getRows("active").some((row) => row.getIndex() === row_id);
    if(!shown) {
        return;
    }
    Promise.resolve(table.setPageToRow(row_id)).then(function() {
        return table.scrollToRow(row_id, "nearest", false);
    }).catch(function(err) {
        log_warning(`${GCLASS_NAME}: cannot bring row '${row_id}' into view: ` +
                    `${err && err.message}`);
    });
}

/***************************************************************
 *  Refresh the status/scan columns: of the connection `conn_id` that
 *  went up or down, or of every row ("": several changed). Its row
 *  only: up to gui_treedb 1.5.2 each link event formatted every row of
 *  the page again.
 ***************************************************************/
function refresh_status(gobj, conn_id)
{
    let table = gobj_read_attr(gobj, "tabulator");
    if(!table) {
        return;
    }
    try {
        /*  The status is not in the row, so Tabulator does not know it
         *  changed: a filter on it is asked again, or a row that no
         *  longer says the term stays on screen.  */
        if(table.getHeaderFilterValue("_status")) {
            post_status_refilter(gobj);
        }
        if(conn_id) {
            let row = table.getRow(conn_id);
            if(row) {
                row.reformat();
            }
            return;
        }
        table.getRows().forEach((row) => {
            row.reformat();
        });
    } catch(e) {
        log_warning(`${GCLASS_NAME}: table mid-rebuild: ${e}`);
    }
}




                    /***************************
                     *      Actions
                     ***************************/




function ac_conn_status(gobj, event, kw, src)
{
    refresh_status(gobj, (kw && kw.conn_id) || "");
    return 0;
}

/***************************************************************
 *  The pass of the status filter that the link events of the last
 *  turn asked for (post_status_refilter()). A filter cleared since
 *  then needs none.
 ***************************************************************/
function ac_refilter_status(gobj, event, kw, src)
{
    let priv = gobj.priv;
    priv.refilter_posted = false;

    let table = gobj_read_attr(gobj, "tabulator");
    if(!table) {
        return 0;
    }
    try {
        if(table.getHeaderFilterValue("_status")) {
            table.refreshFilter();
        }
    } catch(e) {
        log_warning(`${GCLASS_NAME}: table mid-rebuild: ${e}`);
    }
    return 0;
}

/***************************************************************
 *  Discovery finished: the found list is already persisted in the
 *  connection (C_TREEDB_LINKS stores it), so just reload the tree.
 *  Failures are reported above the table — never swallowed.
 ***************************************************************/
function ac_scan_done(gobj, event, kw, src)
{
    let conn_id = (kw && kw.conn_id) || "";
    if(!conn_id) {
        return 0;
    }
    show_scan_errors(gobj, (kw && kw.errors) || []);
    reload_table(gobj);
    return 0;
}

/***************************************************************
 *  Discovery could not start (backend not connected).
 ***************************************************************/
function ac_scan_error(gobj, event, kw, src)
{
    show_scan_errors(gobj, [{yuno: "", error: (kw && kw.error) || "scan failed"}]);
    refresh_status(gobj, (kw && kw.conn_id) || "");
    return 0;
}

/***************************************************************
 *  The language changed: re-translate what carries its key, and re-render
 *  what does not. The whole Tabulator is the second kind — its column
 *  headers, its placeholder and every string its formatters paint (connect /
 *  disconnect, refresh services, connected, browse this service, clone,
 *  remove) come from t() at RENDER time, so a fresh set of columns and a
 *  reformat is what puts them in the new language.
 ***************************************************************/
function ac_language_changed(gobj, event, kw, src)
{
    let $c = gobj_read_attr(gobj, "$container");
    if($c) {
        refresh_language($c, t);
    }
    render_import_notice(gobj);
    let table = gobj_read_attr(gobj, "tabulator");
    if(!table) {
        return 0;
    }
    try {
        yui_tabulator_relocalize(table, t);
        table.options.placeholder = t("no connections - click add connection");

        /*  setColumns re-renders every row in the new language.  */
        table.setColumns(yui_table_filters(make_columns(gobj)));
    } catch(e) {
        log_warning(`${GCLASS_NAME}: table gone: ${e}`);
    }
    return 0;
}

/***************************************************************
 *  The (i) beside the title: fold / unfold the how-to-use paragraph.
 *
 *  It is long, and on a phone it pushed the connections table below the
 *  fold — so it starts folded and the icon asks for it. Transient on
 *  purpose: this view is `lazy_destroy`, so every visit to Settings opens
 *  on the table. Bulma's `is-hidden` carries `!important`, so the class is
 *  what toggles (an inline `style.display` would lose to it).
 ***************************************************************/
function ac_toggle_help(gobj, event, kw, src)
{
    let priv = gobj.priv;
    if(!priv.$help || !priv.$help_btn) {
        log_error(`${gobj_short_name(gobj)}: no help paragraph to fold`);
        return -1;
    }
    let shown = !priv.$help.classList.toggle("is-hidden");
    let key = shown ? "hide help" : "show help";
    priv.$help_btn.setAttribute("aria-expanded", shown ? "true" : "false");
    priv.$help_btn.setAttribute("title", t(key));
    priv.$help_btn.setAttribute("aria-label", t(key));
    priv.$help_btn.setAttribute("data-i18n-title", key);
    priv.$help_btn.setAttribute("data-i18n-aria-label", key);
    return 0;
}

/***************************************************************
 *  Add a blank connection row (the user fills it in place; every cell
 *  edit persists the whole table).
 ***************************************************************/
function ac_add_conn(gobj, event, kw, src)
{
    let config = gobj_find_service("treedb_config", false);
    if(!config) {
        log_error(`${gobj_short_name(gobj)}: no treedb_config service, cannot add`);
        return -1;
    }
    let blank = {
        id:                  new_id(),
        label:               "",
        url:                 "",
        remote_yuno_role:    "",
        remote_yuno_service: "",
        enabled:             false,   /*  nothing this SPA creates auto-connects  */
        browse:              false,
        services:            []
    };
    gobj_send_event(config, "EV_SET_CONNECTIONS",
        {connections: treedb_config_get_connections(config).concat([blank])}, gobj);
    reload_table(gobj, blank.id);
    return 0;
}

/***************************************************************
 *  The checkbox of a row: mark the connection to browse, or unmark
 *  it. A marked connection is listed in the pickers of Topics /
 *  Graphs even while it is not connected.
 ***************************************************************/
function ac_toggle_conn_browse(gobj, event, kw, src)
{
    let conn_id = (kw && kw.conn_id) || "";
    let config = gobj_find_service("treedb_config", false);
    let conn = config ? treedb_config_get_connection(config, conn_id) : null;
    if(!conn) {
        log_error(`${gobj_short_name(gobj)}: no connection '${conn_id}' to mark`);
        return -1;
    }
    gobj_send_event(config, "EV_SET_CONNS_BROWSE",
        {conn_ids: [conn_id], browse: !conn_is_marked(conn)}, gobj);
    reload_table(gobj);
    return 0;
}

/***************************************************************
 *  Mark every connection ON SCREEN, or unmark them all.
 *
 *  All-marked unmarks the lot, anything else marks it — which is what
 *  "some are ticked and I pressed it" means.
 *
 *  ONE gesture, ONE write: a hundred connections written one at a time
 *  is a hundred trips to localStorage and a hundred rebuilt pickers.
 ***************************************************************/
function ac_toggle_all_browse(gobj, event, kw, src)
{
    let config = gobj_find_service("treedb_config", false);
    if(!config) {
        log_error(`${gobj_short_name(gobj)}: no treedb_config service, ` +
                  `cannot take the browse column`);
        return -1;
    }

    let conns = visible_conns(gobj);
    let ids = conns.map((c) => c.id);
    if(!ids.length) {
        return 0;       /*  nothing on screen: nothing to mark  */
    }

    let want = (conns_browse_state(conns) !== "all");
    gobj_send_event(config, "EV_SET_CONNS_BROWSE",
        {conn_ids: ids, browse: want}, gobj);

    reload_table(gobj);
    return 0;
}

/***************************************************************
 *  Re-run the service discovery of a connection (the same scan the first
 *  connect does automatically).
 ***************************************************************/
function ac_refresh_services(gobj, event, kw, src)
{
    let conn_id = (kw && kw.conn_id) || "";
    let links = gobj_find_service("treedb_links", false);
    if(!links) {
        log_error(`${gobj_short_name(gobj)}: no treedb_links service, cannot refresh`);
        return -1;
    }
    if(treedb_links_is_scanning(links, conn_id)) {
        return 0;   /*  its scan is already in flight: a second click is a no-op  */
    }
    show_scan_errors(gobj, []);
    gobj_send_event(links, "EV_SCAN_CONN", {conn_id: conn_id}, gobj);
    reformat_row(gobj, conn_id);    /*  paint the refresh icon as busy  */
    return 0;
}

/***************************************************************
 *  The connect / disconnect button: flip the connection's connect INTENT.
 *  The app root reconciles the transports on the change.
 ***************************************************************/
function ac_toggle_conn_enabled(gobj, event, kw, src)
{
    let conn_id = (kw && kw.conn_id) || "";
    let config = gobj_find_service("treedb_config", false);
    let conn = config ? treedb_config_get_connection(config, conn_id) : null;
    if(!conn) {
        log_error(`${gobj_short_name(gobj)}: no connection '${conn_id}' to connect`);
        return -1;
    }
    gobj_send_event(config, "EV_SET_CONN_ENABLED",
        {conn_id: conn_id, enabled: !conn.enabled}, gobj);
    reformat_row(gobj, conn_id);
    return 0;
}

/***************************************************************
 *  The ✕ of a connection row: ask first (removing a connection drops its
 *  open tabs and its saved Tranger views with it). The confirm's resolved
 *  promise is an OS notification like any other — it becomes an event, and
 *  the removal happens in ITS action, never in the `.then`.
 ***************************************************************/
function ac_remove_conn(gobj, event, kw, src)
{
    let conn_id = (kw && kw.conn_id) || "";
    let shell = yui_shell_of(gobj);
    if(!shell) {
        log_error(`${gobj_short_name(gobj)}: no shell, cannot confirm the removal`);
        return -1;
    }
    yui_shell_confirm_yesno(shell, "are you sure", {
        title:     "remove",
        type:      "danger",
        yes_label: "yes",
        no_label:  "no",
        t:         t
    }).then((yes) => {
        if(gobj_is_destroying(gobj)) {
            return;     /*  Settings left while the dialog was up  */
        }
        gobj_send_event(gobj, "EV_CONFIRM_REMOVE_CONN",
            {conn_id: conn_id, yes: !!yes}, gobj);
    });
    return 0;
}

/***************************************************************
 *  The answer to that confirmation.
 *
 *  Remove in config + reload via setData — NOT Tabulator's row.delete():
 *  the config is the source of the rows, so the table is rebuilt from it
 *  rather than edited apart from it.
 ***************************************************************/
function ac_confirm_remove_conn(gobj, event, kw, src)
{
    if(!kw || !kw.yes) {
        return 0;   /*  the user said no  */
    }
    let conn_id = kw.conn_id || "";
    let config = gobj_find_service("treedb_config", false);
    if(!config) {
        log_error(`${gobj_short_name(gobj)}: no treedb_config service, cannot remove`);
        return -1;
    }
    let list = treedb_config_get_connections(config).filter((c) => c && c.id !== conn_id);
    gobj_send_event(config, "EV_SET_CONNECTIONS", {connections: list}, gobj);
    reload_table(gobj);
    return 0;
}

/***************************************************************
 *  "N connections · K to browse"
 ***************************************************************/
function update_count(gobj, rows)
{
    let priv = gobj.priv;
    if(!priv.$count) {
        return;
    }
    /*  How many are marked to browse: the footer of the table counts the
     *  connections (gobj-ui's standard table). Up to gui_treedb 1.3.11 this
     *  line said both.
     *
     *  The number is data, and the word carries its key, so a change of
     *  language (refresh_language() of ac_language_changed) reaches it. Up
     *  to gui_treedb 1.5.2 it was one text, which stayed in the language it
     *  was drawn in until the next reload.  */
    let browse = rows.filter((r) => r && r.browse).length;
    priv.$count.replaceChildren(
        createElement2(["span", {class: "CONNECTIONS_COUNT_NUMBER"}, String(browse)]),
        " ",
        createElement2(["span", {class: "CONNECTIONS_COUNT_WORD", i18n: "to browse"},
            t("to browse")])
    );
}

/***************************************************************
 *  The search box typed into: it matches a connection by its label,
 *  its url or the name of one of its services.
 ***************************************************************/
function ac_search(gobj, event, kw, src)
{
    let priv = gobj.priv;
    let table = gobj_read_attr(gobj, "tabulator");

    priv.search = (kw && kw.text) || "";
    if(!table) {
        return 0;
    }
    let term = priv.search.trim().toLowerCase();
    try {
        if(!term) {
            table.clearFilter();
        } else {
            table.setFilter(function(data) {
                let hay = `${data.label || ""} ${data.url || ""} ${data._services || ""}`;
                return hay.toLowerCase().includes(term);
            });
        }
    } catch(e) {
        log_warning(`${GCLASS_NAME}: cannot filter: ${e}`);
    }
    /*  The header covers what is on screen, and that is what just changed. */
    paint_browse_header(gobj);
    return 0;
}

/***************************************************************
 *  Connect or disconnect SEVERAL connections.
 *
 *  Not a "connect all" button: what the operator wants after pasting a
 *  scanned deploy centre is *these* backends, not every one of them.
 *  So the box opens showing the connect INTENT of every connection —
 *  ticked is connected — and the whole set is edited at once. Ticking
 *  everything is one click on its select-all; disconnecting a handful is
 *  the same box, which is why it is not two buttons.
 *
 *  Nothing is applied while the box moves: it says what will change, and
 *  the action does it when Apply names the list.
 ***************************************************************/
function ac_connect_many(gobj, event, kw, src)
{
    let priv = gobj.priv;
    let config = gobj_find_service("treedb_config", false);
    let shell = yui_shell_of(gobj);
    let conns = config ? treedb_config_get_connections(config) : [];

    if(!shell) {
        log_error(`${gobj_short_name(gobj)}: no shell, cannot open the connect box`);
        return -1;
    }
    if(!conns.length) {
        return 0;   /*  nothing to connect  */
    }
    if(priv.connect_modal) {
        return 0;   /*  already asking  */
    }

    let was = {};
    let $rows = [];
    for(let conn of conns) {
        was[conn.id] = !!conn.enabled;
        let conn_name = String(conn.label || conn.url || conn.id);
        let $cb = createElement2(["input", {type: "checkbox",
            class: "CONNECTIONS_CONNECT_PICK", "data-conn": conn.id,
            title: conn_name, "aria-label": conn_name}]);
        $cb.checked = !!conn.enabled;
        $rows.push(createElement2(
            ["label", {class: "CONNECTIONS_CONNECT_ROW checkbox is-block mb-1"}, [
                $cb,
                ["span", {class: "ml-2 has-text-weight-semibold"},
                    conn_name],
                ["span", {class: "ml-2 is-size-7 has-text-grey"}, String(conn.url || "")]
            ]]
        ));
    }

    let $all = createElement2(["input", {type: "checkbox", class: "CONNECTIONS_CONNECT_ALL",
        title: t("select all"), "data-i18n-title": "select all",
        "aria-label": t("select all"), "data-i18n-aria-label": "select all"}]);
    let $count_line = createElement2(
        ["p", {class: "CONNECTIONS_CONNECT_COUNT is-size-7 has-text-grey mt-2"}, ""]);
    let $go = createElement2(
        ["button", {class: "button is-primary CONNECTIONS_CONNECT_GO", type: "button",
                    title: t("connect the ticked ones"), "data-i18n-title": "connect the ticked ones",
                    "aria-label": t("connect the ticked ones"),
                    "data-i18n-aria-label": "connect the ticked ones",
                    disabled: "disabled", i18n: "apply"}, "Apply"]);

    let $box = createElement2(
        ["div", {class: "CONNECTIONS_CONNECT_BOX"}, [
            ["label", {class: "checkbox is-block mb-2 has-text-weight-semibold"}, [
                $all,
                ["span", {class: "ml-2", i18n: "select all"}, t("select all")]
            ]],
            ["div", {class: "CONNECTIONS_CONNECT_LIST", style: "max-height:50vh; overflow:auto;"},
                $rows],
            $count_line,
            ["p", {class: "is-size-7 has-text-grey mb-3",
                   i18n: "each connection opens its own socket"},
                t("each connection opens its own socket")],
            ["div", {class: "is-flex", style: "gap:.5rem; justify-content:flex-end;"}, [
                ["button", {class: "button CONNECTIONS_CONNECT_CANCEL", type: "button",
                            title: t("cancel"), "data-i18n-title": "cancel",
                            "aria-label": t("cancel"), "data-i18n-aria-label": "cancel",
                            i18n: "cancel"}, "Cancel"],
                $go
            ]]
        ]]
    );

    let picks = () => Array.from($box.querySelectorAll(".CONNECTIONS_CONNECT_PICK"));
    /*  What Apply would CHANGE, which is not what is ticked: a box that
     *  opens with half the set connected would otherwise announce work it
     *  is not going to do.  */
    let refresh = () => {
        let on = picks().filter(($x) => $x.checked);
        let up = on.filter(($x) => !was[$x.getAttribute("data-conn")]).length;
        let down = picks().filter(($x) => !$x.checked &&
            was[$x.getAttribute("data-conn")]).length;
        $go.disabled = (up === 0 && down === 0);
        let says = [];
        if(up) {
            says.push(`${up} ${t("to connect")}`);
        }
        if(down) {
            says.push(`${down} ${t("to disconnect")}`);
        }
        $count_line.textContent = says.join(" · ");
        $all.checked = on.length > 0 && on.length === $rows.length;
        $all.indeterminate = on.length > 0 && on.length < $rows.length;
    };

    $box.addEventListener("change", (e) => {
        if(e.target === $all) {
            let on = $all.checked;
            picks().forEach(($x) => {
                $x.checked = on;
            });
        }
        refresh();
    });
    $box.querySelector(".CONNECTIONS_CONNECT_CANCEL").addEventListener("click", () => {
        if(priv.connect_modal) {
            priv.connect_modal.close();
        }
    });
    $go.addEventListener("click", () => {
        /*  The click is an OS notification: the connecting happens in the
         *  action, with the list it names.  */
        let conns_kw = picks().map(($x) => ({
            id:      $x.getAttribute("data-conn"),
            enabled: $x.checked
        }));
        if(priv.connect_modal) {
            priv.connect_modal.close();
        }
        gobj_send_event(gobj, "EV_APPLY_CONNECT_MANY", {conns: conns_kw}, gobj);
    });
    refresh();

    priv.connect_modal = yui_shell_show_modal(shell, $box, {
        dialog: true,
        logical_class: "CONNECTIONS_CONNECT_DIALOG",
        title: "connect several connections",
        t: t,
        on_close: function() {
            priv.connect_modal = null;
        }
    });
    return 0;
}

/***************************************************************
 *  What that dialog decided: one write, one reconciliation.
 ***************************************************************/
function ac_apply_connect_many(gobj, event, kw, src)
{
    let conns = (kw && Array.isArray(kw.conns)) ? kw.conns : null;
    let config = gobj_find_service("treedb_config", false);
    if(!config) {
        log_error(`${gobj_short_name(gobj)}: no treedb_config service, cannot connect`);
        return -1;
    }
    if(!conns || !conns.length) {
        log_error(`${gobj_short_name(gobj)}: EV_APPLY_CONNECT_MANY with no connections`);
        return -1;
    }

    gobj_send_event(config, "EV_SET_CONNS_ENABLED", {conns: conns}, gobj);
    refresh_status(gobj);
    return 0;
}

/***************************************************************
 *  The dialog that removes SEVERAL connections.
 *
 *  Its own list with its own checkboxes: the table's checkbox says
 *  which connections to browse, and one checkbox cannot mean two things.
 *  Everything starts unticked — this dialog opens with nothing
 *  selected to delete, and the operator says what goes.
 ***************************************************************/
function ac_delete_many(gobj, event, kw, src)
{
    let priv = gobj.priv;
    let config = gobj_find_service("treedb_config", false);
    let shell = yui_shell_of(gobj);
    let conns = config ? treedb_config_get_connections(config) : [];

    if(!shell) {
        log_error(`${gobj_short_name(gobj)}: no shell, cannot open the removal box`);
        return -1;
    }
    if(!conns.length) {
        return 0;   /*  nothing to remove  */
    }
    if(priv.delete_modal) {
        return 0;   /*  already asking  */
    }

    let $rows = [];
    for(let conn of conns) {
        let conn_name = String(conn.label || conn.url || conn.id);
        let $cb = createElement2(["input", {type: "checkbox",
            class: "CONNECTIONS_DELETE_PICK", "data-conn": conn.id,
            title: conn_name, "aria-label": conn_name}]);
        $rows.push(createElement2(
            ["label", {class: "CONNECTIONS_DELETE_ROW checkbox is-block mb-1"}, [
                $cb,
                ["span", {class: "ml-2 has-text-weight-semibold"},
                    conn_name],
                ["span", {class: "ml-2 is-size-7 has-text-grey"}, String(conn.url || "")]
            ]]
        ));
    }

    let $all = createElement2(["input", {type: "checkbox", class: "CONNECTIONS_DELETE_ALL",
        title: t("select all"), "data-i18n-title": "select all",
        "aria-label": t("select all"), "data-i18n-aria-label": "select all"}]);
    let $count_line = createElement2(
        ["p", {class: "CONNECTIONS_DELETE_COUNT is-size-7 has-text-grey mt-2"}, ""]);
    let $go = createElement2(
        ["button", {class: "button is-danger CONNECTIONS_DELETE_GO", type: "button",
                    title: t("remove the ticked connections"),
                    "data-i18n-title": "remove the ticked connections",
                    "aria-label": t("remove the ticked connections"),
                    "data-i18n-aria-label": "remove the ticked connections",
                    disabled: "disabled", i18n: "remove"}, "Remove"]);

    let $box = createElement2(
        ["div", {class: "CONNECTIONS_DELETE_BOX"}, [
            ["label", {class: "checkbox is-block mb-2 has-text-weight-semibold"}, [
                $all,
                ["span", {class: "ml-2", i18n: "select all"}, t("select all")]
            ]],
            ["div", {class: "CONNECTIONS_DELETE_LIST", style: "max-height:50vh; overflow:auto;"},
                $rows],
            $count_line,
            ["p", {class: "is-size-7 has-text-grey mb-3", i18n: "removing drops its tabs"},
                t("removing drops its tabs")],
            ["div", {class: "is-flex", style: "gap:.5rem; justify-content:flex-end;"}, [
                ["button", {class: "button CONNECTIONS_DELETE_CANCEL", type: "button",
                            title: t("cancel"), "data-i18n-title": "cancel",
                            "aria-label": t("cancel"), "data-i18n-aria-label": "cancel",
                            i18n: "cancel"}, "Cancel"],
                $go
            ]]
        ]]
    );

    let picks = () => Array.from(
        $box.querySelectorAll(".CONNECTIONS_DELETE_PICK")).filter(($x) => $x.checked);
    let refresh = () => {
        let n = picks().length;
        $go.disabled = (n === 0);
        $count_line.textContent = n ? `${n} ${t("selected to remove")}` : "";
        $all.checked = n > 0 && n === $rows.length;
        $all.indeterminate = n > 0 && n < $rows.length;
    };

    $box.addEventListener("change", (e) => {
        if(e.target === $all) {
            let on = $all.checked;
            $box.querySelectorAll(".CONNECTIONS_DELETE_PICK").forEach(($x) => {
                $x.checked = on;
            });
        }
        refresh();
    });
    $box.querySelector(".CONNECTIONS_DELETE_CANCEL").addEventListener("click", () => {
        if(priv.delete_modal) {
            priv.delete_modal.close();
        }
    });
    $go.addEventListener("click", () => {
        /*  The click is an OS notification: the removal happens in the
         *  action, with the ids it names.  */
        let ids = picks().map(($x) => $x.getAttribute("data-conn"));
        if(priv.delete_modal) {
            priv.delete_modal.close();
        }
        gobj_send_event(gobj, "EV_CONFIRM_DELETE_MANY", {conn_ids: ids}, gobj);
    });
    refresh();

    priv.delete_modal = yui_shell_show_modal(shell, $box, {
        dialog: true,
        logical_class: "CONNECTIONS_DELETE_DIALOG",
        title: "remove several connections",
        t: t,
        on_close: function() {
            priv.delete_modal = null;
        }
    });
    return 0;
}

/***************************************************************
 *  What that dialog decided.
 ***************************************************************/
function ac_confirm_delete_many(gobj, event, kw, src)
{
    let config = gobj_find_service("treedb_config", false);
    let ids = (kw && Array.isArray(kw.conn_ids)) ? kw.conn_ids : [];

    if(!config) {
        log_error(`${gobj_short_name(gobj)}: no treedb_config service, cannot remove`);
        return -1;
    }
    if(!ids.length) {
        return 0;
    }
    let going = new Set(ids);
    let list = treedb_config_get_connections(config).filter((c) => c && !going.has(c.id));
    gobj_send_event(config, "EV_SET_CONNECTIONS", {connections: list}, gobj);
    reload_table(gobj);
    return 0;
}

/***************************************************************
 *  Clone a connection: same coordinates, a NEW id, and DISABLED.
 *
 *  Disabled because a clone is a starting point for an edit ("the same
 *  backend, its other treedb service"), and this SPA never auto-connects
 *  something the user has not pressed connect on. Its discovered services
 *  travel with it — they belong to the yuno, not to the row.
 ***************************************************************/
function ac_clone_conn(gobj, event, kw, src)
{
    let conn_id = (kw && kw.conn_id) || "";
    let config = gobj_find_service("treedb_config", false);
    if(!config) {
        log_error(`${gobj_short_name(gobj)}: no treedb_config service, cannot clone`);
        return -1;
    }
    let list = treedb_config_get_connections(config);
    let src_conn = list.find((c) => c && c.id === conn_id);
    if(!src_conn) {
        log_error(`${gobj_short_name(gobj)}: no connection '${conn_id}' to clone`);
        return -1;
    }

    let clone = Object.assign({}, src_conn, {
        id:      new_id(),
        label:   `${src_conn.label || src_conn.url || ""} (${t("copy")})`,
        enabled: false
    });
    gobj_send_event(config, "EV_SET_CONNECTIONS",
        {connections: list.concat([clone])}, gobj);
    reload_table(gobj, clone.id);
    return 0;
}

/***************************************************************
 *  Download the connection set as a JSON file.
 *
 *  Nothing secret travels: the access_token is never stored here (it is
 *  fetched from the BFF per session), so a connection is only its
 *  coordinates plus the services discovered behind them.
 ***************************************************************/
function ac_export_conns(gobj, event, kw, src)
{
    let config = gobj_find_service("treedb_config", false);
    if(!config) {
        log_error(`${gobj_short_name(gobj)}: no treedb_config service, cannot export`);
        return -1;
    }
    let doc = {
        kind:        EXPORT_KIND,
        version:     EXPORT_VERSION,
        connections: treedb_config_get_connections(config)
    };

    let url = URL.createObjectURL(
        new Blob([JSON.stringify(doc, null, 4)], {type: "application/json"}));
    let $a = createElement2(
        ["a", {href: url, download: "treedb-connections.json"}, ""]);
    $a.click();
    URL.revokeObjectURL(url);
    return 0;
}

/***************************************************************
 *  Open the OS file picker (the input is ours, hidden).
 ***************************************************************/
function ac_pick_import_file(gobj, event, kw, src)
{
    let priv = gobj.priv;
    if(!priv.$import_file) {
        log_error(`${gobj_short_name(gobj)}: no file input`);
        return -1;
    }
    priv.$import_file.click();
    return 0;
}

/***************************************************************
 *  Import connections from a picked file or from the clipboard: ADD
 *  WHAT IS NEW, never replace the set and never repeat what is here.
 *
 *  Every connection that IS added gets a FRESH id and lands DISABLED.
 *  Fresh because the id is what everything else in this browser is keyed
 *  by (the open tabs, the Tranger views): reusing an exported id would
 *  silently adopt whatever local state a previous connection of that id
 *  had left behind. Disabled because importing must not open sockets.
 ***************************************************************/
/***************************************************************
 *  Import what is on the clipboard.
 *
 *  `navigator.clipboard.readText()` is the short path and it is not
 *  always allowed to take it: Firefox refuses a silent read outright,
 *  and Chrome may put a permission prompt in the way. So a refusal is
 *  not an error — it opens a box to paste into, which works in every
 *  browser and needs nobody's permission. Both roads end in the same
 *  EV_IMPORT_CONNS as the file import, which is where the document is
 *  understood.
 ***************************************************************/
function ac_paste_conns(gobj, event, kw, src)
{
    let read = null;
    try {
        read = navigator.clipboard && navigator.clipboard.readText
             ? navigator.clipboard.readText() : null;
    } catch(e) {
        read = null;
    }

    if(!read) {
        open_paste_dialog(gobj, "");
        return 0;
    }

    read.then((text) => {
        if(gobj_is_destroying(gobj)) {
            return;     /*  Settings left while Chrome asked for its permission  */
        }
        if(!text || !text.trim()) {
            open_paste_dialog(gobj, "");
            return;
        }
        gobj_send_event(gobj, "EV_IMPORT_CONNS", {text: text}, gobj);
    }).catch(() => {
        if(gobj_is_destroying(gobj)) {
            return;
        }
        open_paste_dialog(gobj, "");
    });

    return 0;
}

/***************************************************************
 *  The box to paste into, for when the clipboard cannot be read.
 ***************************************************************/
function open_paste_dialog(gobj, text)
{
    let priv = gobj.priv;
    let shell = yui_shell_of(gobj);
    if(!shell) {
        log_error(`${gobj_short_name(gobj)}: no shell, cannot open the paste box`);
        return;
    }

    let $area = createElement2(
        ["textarea", {class: "textarea CONNECTIONS_PASTE_AREA", rows: "10",
                      spellcheck: "false",
                      placeholder: t("paste the connections here"),
                      "data-i18n-placeholder": "paste the connections here",
                      title: t("paste the connections here"),
                      "data-i18n-title": "paste the connections here",
                      "aria-label": t("paste the connections here"),
                      "data-i18n-aria-label": "paste the connections here"}]);
    $area.value = text || "";

    let $ok = createElement2(
        ["button", {class: "button is-primary mt-3 CONNECTIONS_PASTE_OK",
                    title: t("import"), "data-i18n-title": "import",
                    "aria-label": t("import"), "data-i18n-aria-label": "import",
                    i18n: "import"}, t("import")]);

    let $box = createElement2(
        ["div", {class: "CONNECTIONS_PASTE_BOX"}, [$area, $ok]]);

    priv.paste_modal = yui_shell_show_modal(shell, $box, {
        dialog:        true,
        logical_class: "CONNECTIONS_PASTE_DIALOG",
        title:         "paste",
        t:             t,
        on_close: function() {
            priv.paste_modal = null;
        }
    });

    $ok.addEventListener("click", () => {
        let value = $area.value;
        if(priv.paste_modal) {
            priv.paste_modal.close();
        }
        gobj_send_event(gobj, "EV_IMPORT_CONNS", {text: value}, gobj);
    });

    /*  A paste box the caret is not in is a box you have to click first. */
    setTimeout(() => {
        try {
            $area.focus();
        } catch(e) {
            /*  the dialog was closed before the focus landed  */
        }
    }, 0);
}

function ac_import_conns(gobj, event, kw, src)
{
    let config = gobj_find_service("treedb_config", false);
    if(!config) {
        log_error(`${gobj_short_name(gobj)}: no treedb_config service, cannot import`);
        return -1;
    }
    if(kw && kw.error) {
        log_error(`${gobj_short_name(gobj)}: cannot read the file: ${kw.error}`);
        show_scan_errors(gobj, [{yuno: "", error: "the file could not be read"}]);
        return -1;
    }

    let doc = null;
    try {
        doc = JSON.parse((kw && kw.text) || "");
    } catch(e) {
        log_error(`${gobj_short_name(gobj)}: the file is not JSON: ${e}`);
        show_scan_errors(gobj, [{yuno: "", error: "the file is not a connections export"}]);
        return -1;
    }

    let rows = (doc && Array.isArray(doc.connections)) ? doc.connections
             : (Array.isArray(doc) ? doc : null);
    if(!rows) {
        log_error(`${gobj_short_name(gobj)}: the file carries no connections list`);
        show_scan_errors(gobj, [{yuno: "", error: "the file is not a connections export"}]);
        return -1;
    }

    /*  An import ADDS WHAT IS NEW. The same document is pasted again and
     *  again — the agent console rebuilds it whole every time it scans, and
     *  a node gained one yuno — and every re-paste used to duplicate the
     *  whole set, because every imported row was given a fresh id and a
     *  fresh id is a new row by construction. So the set already here is
     *  matched first, by what identifies a connection (url + service), and
     *  a row that is already here is left ALONE: it may have been edited
     *  since (a host fixed by hand, services unticked) and the document
     *  arriving is not more authoritative than that.  */
    let list = treedb_config_get_connections(config);
    let plan = plan_conn_import(list, rows);
    let skipped = plan.skipped;
    /*  The record's own key is kept: it is what tells the next import
     *  this connection is already here. Only a record that carries none
     *  gets one made up.  */
    let imported = plan.fresh.map((c) => ({
        id:                  (c.id && String(c.id).trim()) || new_id(),
        label:               String(c.label || ""),
        url:                 String(c.url),
        remote_yuno_role:    String(c.remote_yuno_role || ""),
        remote_yuno_service: String(c.remote_yuno_service || ""),
        enabled:             false,
        browse:              c.browse === true,
        services:            Array.isArray(c.services) ? c.services : []
    }));

    if(!imported.length) {
        if(skipped) {
            /*  Nothing new is not a failure: the operator pasted a document
             *  they already have. */
            show_scan_errors(gobj, []);
            set_import_notice(gobj, {added: 0, skipped: skipped});
            return 0;
        }
        log_error(`${gobj_short_name(gobj)}: the file holds no usable connection`);
        show_scan_errors(gobj, [{yuno: "", error: "the file holds no usable connection"}]);
        return -1;
    }

    gobj_send_event(config, "EV_SET_CONNECTIONS",
        {connections: list.concat(imported)}, gobj);
    show_scan_errors(gobj, []);
    set_import_notice(gobj, {added: imported.length, skipped: skipped});
    reload_table(gobj);
    return 0;
}




                    /***************************
                     *              FSM
                     ***************************/




const gmt = {
    mt_create:  mt_create,
    mt_start:   mt_start,
    mt_stop:    mt_stop,
    mt_destroy: mt_destroy
};

function create_gclass(gclass_name)
{
    if(__gclass__) {
        log_error(`GClass ALREADY created: ${gclass_name}`);
        return -1;
    }

    const states = [
        ["ST_IDLE", [
            ["EV_ON_OPEN",              ac_conn_status,          null],
            ["EV_ON_CLOSE",             ac_conn_status,          null],
            ["EV_REFILTER_STATUS",      ac_refilter_status,      null],
            ["EV_TREEDB_SCAN_DONE",     ac_scan_done,            null],
            ["EV_TREEDB_SCAN_ERROR",    ac_scan_error,           null],
            ["EV_LANGUAGE_CHANGED",     ac_language_changed,     null],
            /*  user actions: every click of the table crosses the machine  */
            ["EV_TOGGLE_HELP",          ac_toggle_help,          null],
            ["EV_ADD_CONN",             ac_add_conn,             null],
            ["EV_CLONE_CONN",           ac_clone_conn,           null],
            ["EV_TOGGLE_CONN_BROWSE",   ac_toggle_conn_browse,   null],
            ["EV_TOGGLE_ALL_BROWSE",    ac_toggle_all_browse,    null],
            ["EV_REFRESH_SERVICES",     ac_refresh_services,     null],
            ["EV_TOGGLE_CONN_ENABLED",  ac_toggle_conn_enabled,  null],
            ["EV_SEARCH",               ac_search,               null],
            ["EV_CONNECT_MANY",         ac_connect_many,         null],
            ["EV_APPLY_CONNECT_MANY",   ac_apply_connect_many,   null],
            ["EV_DELETE_MANY",          ac_delete_many,          null],
            ["EV_CONFIRM_DELETE_MANY",  ac_confirm_delete_many,  null],
            ["EV_REMOVE_CONN",          ac_remove_conn,          null],
            ["EV_CONFIRM_REMOVE_CONN",  ac_confirm_remove_conn,  null],
            ["EV_EXPORT_CONNS",         ac_export_conns,         null],
            ["EV_PICK_IMPORT_FILE",     ac_pick_import_file,     null],
            ["EV_IMPORT_CONNS",         ac_import_conns,         null],
            ["EV_PASTE_CONNS",          ac_paste_conns,          null],
        ]]
    ];

    const event_types = [
        ["EV_ON_OPEN",              0],
        ["EV_ON_CLOSE",             0],
        ["EV_REFILTER_STATUS",      0],
        ["EV_TREEDB_SCAN_DONE",     0],
        ["EV_TREEDB_SCAN_ERROR",    0],
        ["EV_LANGUAGE_CHANGED",     0],
        ["EV_TOGGLE_HELP",          0],
        ["EV_ADD_CONN",             0],
        ["EV_CLONE_CONN",           0],
        ["EV_TOGGLE_CONN_BROWSE",   0],
        ["EV_TOGGLE_ALL_BROWSE",    0],
        ["EV_REFRESH_SERVICES",     0],
        ["EV_TOGGLE_CONN_ENABLED",  0],
        ["EV_SEARCH",               0],
        ["EV_CONNECT_MANY",         0],
        ["EV_APPLY_CONNECT_MANY",   0],
        ["EV_DELETE_MANY",          0],
        ["EV_CONFIRM_DELETE_MANY",  0],
        ["EV_REMOVE_CONN",          0],
        ["EV_CONFIRM_REMOVE_CONN",  0],
        ["EV_EXPORT_CONNS",         0],
        ["EV_PICK_IMPORT_FILE",     0],
        ["EV_IMPORT_CONNS",         0],
        ["EV_PASTE_CONNS",          0],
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

function register_c_treedb_connections()
{
    return create_gclass(GCLASS_NAME);
}

export {register_c_treedb_connections};
