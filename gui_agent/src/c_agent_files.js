/***********************************************************************
 *          c_agent_files.js
 *
 *      C_AGENT_FILES — the file browser of a node, a routed stage view
 *      PINNED to one node (the `node` attr, set by the Files workspace tab
 *      at /files/node/<id>). Read only: it lists the directories of the
 *      node, shows the first megabyte of a text file and downloads a file.
 *      Only on the agent22 plane (agent22_shell_config).
 *
 *      Transport: the shared C_AGENT_LINK, through the control center:
 *          command-agent agent_id=<node> cmd2agent=list-directory {path}
 *          command-agent agent_id=<node> cmd2agent=read-file-chunk
 *              {path, offset, length}
 *      The path goes in the kw, not in the command line, so a name with
 *      spaces arrives as it is. Both commands are agent22's (7.34.4+),
 *      under its permission read-files: every directory and file that
 *      the user of the agents can read.
 *
 *      Each request is tagged console_purpose "files", console_node and
 *      files_req (a number). The control center answers each one twice:
 *      its dispatch ack (stack frame `command-agent`), dropped unless it
 *      failed, and the node's answer. Only the answer of the request in
 *      flight is taken; a new request replaces the one in flight.
 *
 *      The directory shown is a POSITION, so it is the route: the
 *      subpath of the tab's route is the path, each segment encoded
 *      (/files/node/<id>/etc/nginx is /etc/nginx; the bare route is /).
 *      The controls move the route, and EV_ROUTE_CHANGED lists the
 *      directory, so F5 and Back work.
 *
 *      States:
 *          ST_IDLE     a directory shown, or nothing yet
 *          ST_LISTING  list-directory in flight
 *          ST_READING  read-file-chunk in flight (a view, or a download
 *                      chunk by chunk, FILE_CHUNK bytes each)
 *
 *          Copyright (c) 2026, ArtGins.
 *          All Rights Reserved.
 ***********************************************************************/
import {
    SDATA,
    SDATA_END,
    data_type_t,
    gclass_create,
    log_error,
    log_warning,
    gobj_create_pure_child,
    gobj_name,
    gobj_parent,
    gobj_short_name,
    gobj_read_attr,
    gobj_read_str_attr,
    gobj_read_pointer_attr,
    gobj_write_attr,
    gobj_subscribe_event,
    gobj_unsubscribe_event,
    gobj_send_event,
    gobj_change_state,
    gobj_current_state,
    gobj_find_service,
    set_timeout,
    clear_timeout,
    createElement2,
    refresh_language,
    msg_iev_write_key,
    msg_iev_read_key,
} from "@yuneta/gobj-js";

import i18next, {t} from "i18next";

import {fmt_date_time} from "@yuneta/gobj-ui/src/yui_date_text.js";
import {yui_shell_of, yui_shell_navigate} from "@yuneta/gobj-ui/src/c_yui_shell.js";
import {yui_shell_show_modal} from "@yuneta/gobj-ui/src/shell_modals.js";
import {yui_tabulator_lang, yui_tabulator_relocalize} from "@yuneta/gobj-ui/src/yui_tabulator_i18n.js";
import {yui_toolbar, yui_toolbar_icon} from "@yuneta/gobj-ui/src/yui_toolbar.js";
import {
    yui_table_paging,
    yui_table_filters,
    yui_text_filter,
    yui_table_wire,
} from "@yuneta/gobj-ui/src/yui_table_standard.js";
import {TabulatorFull as Tabulator} from "tabulator-tables";

import {
    agent_link_command,
    agent_link_is_connected,
    agent_link_answer_is_of_node,
} from "./c_agent_link.js";
import {esc, answered_command} from "./agent_helpers.js";
import {
    FILES_VIEW_MAX,
    FILES_DOWNLOAD_MAX,
    path_from_subpath,
    subpath_from_path,
    parent_path,
    size_text,
    bytes_as_text,
    base64_to_bytes,
    entry_rows,
} from "./files_helpers.js";

/***************************************************************
 *              Constants
 ***************************************************************/
const GCLASS_NAME = "C_AGENT_FILES";

/*  The name under which the table keeps its rows per page (gobj-ui
 *  yui_table_standard.js), in the browser.  */
const TABLE_ID = "agent_files";
const PURPOSE = "files";
const REQUEST_TIMEOUT_MS = 30000;   // one answer of the node
const FILE_CHUNK = 8388608;         // read-file-chunk gives 8 MiB at most
const BUSY_RETRY_MS = 1000;         // a chunk or a listing refused busy is asked again after this
const BUSY_RETRIES = 5;

/*  The keys that reach t() in a variable: the messages of the message
 *  line (set_message) and the names of the toolbar's buttons
 *  (button_spec)  */
export const FILES_I18N_KEYS = [
    "not connected", "loading", "select a node", "cannot list the directory",
    "directory truncated", "file too big to download here", "reading the file",
    "downloading", "downloaded", "cannot read the file", "the file changed while it was read",
    "the path must start with /", "name not utf8", "only a regular file can be read",
    "download cancelled", "the node did not answer in time",
    "parent directory", "up", "go to the path", "go", "refresh", "cancel the download", "cancel",
];

/*  The icon of each type of entry  */
const TYPE_ICON = {
    "directory":    "yi-folder",
    "file":         "yi-file-code",
    "link":         "yi-link",
};

/***************************************************************
 *              Data
 ***************************************************************/
const attrs_table = [
SDATA(data_type_t.DTP_POINTER,  "subscriber",   0,  null,       "Subscriber of output events"),
SDATA(data_type_t.DTP_STRING,   "title",        0,  "files",    "View title (i18n key)"),
SDATA(data_type_t.DTP_STRING,   "workspace",    0,  "files",    "Owning workspace"),
SDATA(data_type_t.DTP_STRING,   "node",         0,  "",         "Pinned node id (host/uuid); '' = empty state"),
SDATA(data_type_t.DTP_STRING,   "base_route",   0,  "",         "This tab's route: its subpath is the path of the directory shown"),
SDATA(data_type_t.DTP_POINTER,  "$container",   0,  null,       "Root HTMLElement"),
SDATA(data_type_t.DTP_POINTER,  "link_svc",     0,  null,       "C_AGENT_LINK service"),
SDATA(data_type_t.DTP_POINTER,  "tabulator",    0,  null,       "The table of the directory"),
SDATA_END()
];

let PRIVATE_DATA = {
    gobj_timer: null,
    path:       "/",        // the directory shown, or asked for
    routed:     false,      // the route of this tab said its directory (ac_route_changed)
    loaded:     "",         // the directory whose entries the table holds
    rows:       [],
    req_seq:    0,
    req:        null,       // the request in flight: {id, op, path, ...}
    read:       null,       // a read: {mode: "view"|"download", path, name, offset, length, size, mtime, parts, busy}
    list_busy:  0,          // the listing in flight was refused busy this many times
    list_retry: false,      // the listing is asked again at the next EV_TIMEOUT
    modal:      null,
    table_id:   "",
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
    let priv = gobj.priv;

    priv.gobj_timer = gobj_create_pure_child(gobj_name(gobj), "C_TIMER", {}, gobj);
    priv.table_id = `files-table-${Math.random().toString(36).slice(2, 10)}`;

    /*
     *  CHILD subscription model
     */
    let subscriber = gobj_read_pointer_attr(gobj, "subscriber");
    if(!subscriber) {
        subscriber = gobj_parent(gobj);
    }
    gobj_subscribe_event(gobj, null, {}, subscriber);

    let link = gobj_find_service("agent_link", true);
    gobj_write_attr(gobj, "link_svc", link);
    if(link) {
        gobj_subscribe_event(link, "EV_ON_OPEN", {}, gobj);
        gobj_subscribe_event(link, "EV_ON_CLOSE", {}, gobj);
        gobj_subscribe_event(link, "EV_MT_COMMAND_ANSWER", {}, gobj);
    }

    let $c = createElement2(
        ["div", {class: `${GCLASS_NAME} FILES_CARD view-card`,
                 style: "display:flex; flex-direction:column; height:100%; min-height:0;"}, []]
    );
    gobj_write_attr(gobj, "$container", $c);
}

/***************************************************************
 *          Framework Method: Start
 ***************************************************************/
function mt_start(gobj)
{
    build_dom(gobj);
    create_table(gobj);
    render(gobj);

    let shell = yui_shell_of(gobj);
    if(shell) {
        gobj_subscribe_event(shell, "EV_LANGUAGE_CHANGED", {}, gobj);
        gobj_subscribe_event(shell, "EV_ROUTE_CHANGED", {}, gobj);
    }

    if(!gobj_read_str_attr(gobj, "node")) {
        set_message(gobj, "select a node", "", "");
        return;
    }
    /*  A tab with a route of its own lists what its route says
     *  (EV_ROUTE_CHANGED, sent by the shell after the mount)  */
    if(!gobj_read_str_attr(gobj, "base_route")) {
        list_directory(gobj, gobj.priv.path);
    }
}

/***************************************************************
 *          Framework Method: Stop
 ***************************************************************/
function mt_stop(gobj)
{
    let priv = gobj.priv;

    clear_timeout(priv.gobj_timer);
    priv.req = null;
    priv.read = null;
    close_modal(gobj);

    let shell = yui_shell_of(gobj);
    if(shell) {
        gobj_unsubscribe_event(shell, "EV_LANGUAGE_CHANGED", {}, gobj);
        gobj_unsubscribe_event(shell, "EV_ROUTE_CHANGED", {}, gobj);
    }
}

/***************************************************************
 *          Framework Method: Destroy
 ***************************************************************/
function mt_destroy(gobj)
{
    let table = gobj_read_attr(gobj, "tabulator");
    if(table) {
        try {
            table.destroy();
        } catch(e) {
            log_warning(`${gobj_short_name(gobj)}: cannot destroy the table: ${e}`);
        }
        gobj_write_attr(gobj, "tabulator", null);
    }
}




                    /***************************
                     *      Local Methods
                     ***************************/




function clear_node($n)
{
    while($n && $n.firstChild) {
        $n.removeChild($n.firstChild);
    }
}

/***************************************************************
 *  A button of the toolbar: its glyph at the toolbar's one size, a
 *  label that hides on a phone, and its name for the pointer and for
 *  a reader, all by key.
 ***************************************************************/
function button_spec(cls, icon, key, label_key)
{
    return ["button", {
        class: `${cls} button`,
        type: "button",
        title: t(/* i18n: FILES_I18N_KEYS */ key), "data-i18n-title": /* i18n: FILES_I18N_KEYS */ key,
        "aria-label": t(/* i18n: FILES_I18N_KEYS */ key), "data-i18n-aria-label": /* i18n: FILES_I18N_KEYS */ key
    }, [
        ["span", {class: "icon"}, [yui_toolbar_icon(icon)]],
        ["span", {class: "is-hidden-mobile", i18n: /* i18n: FILES_I18N_KEYS */ label_key || key},
            t(/* i18n: FILES_I18N_KEYS */ label_key || key)]
    ]];
}

/***************************************************************
 *  Static shell: the toolbar (parent directory, the path, go,
 *  refresh, cancel), the message line and the table.
 ***************************************************************/
function build_dom(gobj)
{
    let priv = gobj.priv;
    let $c = gobj_read_attr(gobj, "$container");
    if(!$c) {
        return;
    }
    clear_node($c);

    priv.$up = createElement2(button_spec("FILES_UP", "yi-arrow-up", "parent directory", "up"));
    priv.$up.addEventListener("click", () => gobj_send_event(gobj, "EV_GO_UP", {}, gobj));

    priv.$path = createElement2(["input", {
        class:        "FILES_PATH input is-family-monospace",
        type:         "text",
        spellcheck:   "false",
        autocomplete: "off",
        title:        t("path of a directory"),
        "data-i18n-title": "path of a directory",
        "aria-label": t("path of a directory"),
        "data-i18n-aria-label": "path of a directory"
    }, null, {
        keydown: (ev) => {
            if(ev.key === "Enter") {
                gobj_send_event(gobj, "EV_GO_PATH", {path: priv.$path.value}, gobj);
            }
        }
    }]);

    priv.$go = createElement2(button_spec("FILES_GO", "yi-arrow-right", "go to the path", "go"));
    priv.$go.addEventListener("click", () =>
        gobj_send_event(gobj, "EV_GO_PATH", {path: priv.$path.value}, gobj));

    priv.$refresh = createElement2(button_spec("FILES_REFRESH", "yi-arrows-rotate", "refresh"));
    priv.$refresh.addEventListener("click", () => gobj_send_event(gobj, "EV_REFRESH", {}, gobj));

    priv.$cancel = createElement2(button_spec("FILES_CANCEL", "yi-xmark", "cancel the download", "cancel"));
    priv.$cancel.addEventListener("click", () => gobj_send_event(gobj, "EV_CANCEL_READ", {}, gobj));

    /*  ONE row that scrolls sideways when it does not fit (gobj-ui
     *  README, "Conventions"): the path gives way first.  */
    priv.$toolbar = yui_toolbar({class: "FILES_TOOLBAR mb-2"}, [
        ["div", {class: "FILES_NAV yui-horizontal-toolbar-section", style: "gap:0.5rem;"},
            [priv.$up]],
        ["div", {class: "FILES_PATH_CONTROL control", style: "flex:1 1 24rem; min-width:10rem; margin:0 0.5rem;"},
            [priv.$path]],
        ["div", {class: "FILES_ACTIONS yui-horizontal-toolbar-section",
                 style: "gap:0.5rem; margin-left:auto;"},
            [priv.$go, priv.$refresh, priv.$cancel]]
    ]);
    $c.appendChild(priv.$toolbar);

    priv.$message = createElement2(
        ["div", {class: "FILES_MESSAGE mb-2", style: "white-space:pre-wrap;"}, ""]
    );
    $c.appendChild(priv.$message);

    priv.$tablewrap = createElement2(
        ["div", {class: "FILES_TABLEWRAP", style: "flex:1; min-height:0;"}, [
            ["div", {class: "FILES_TABLE", id: priv.table_id}, []]
        ]]
    );
    $c.appendChild(priv.$tablewrap);
}

/***************************************************************
 *  The time of an entry, in the language of the app
 ***************************************************************/
function fmt_time(secs)
{
    if(typeof secs !== "number") {
        return "";
    }
    return fmt_date_time(new Date(secs * 1000), i18next.language);
}

/***************************************************************
 *  A row that is read as a file: a regular file, or a link to one
 ***************************************************************/
function row_is_file(r)
{
    return r && (r.type === "file" || (r.type === "link" && r.target_type === "file"));
}

/***************************************************************
 *  The name of an entry: a button when it can be opened, for the
 *  keyboard and for a reader. Its click is a click of the row, which
 *  opens the entry (create_table).
 *
 *  Its aria-label is composed (the name of the entry, then the action)
 *  and carries no data-i18n-aria-label: refresh_language() would put
 *  the action alone in its place. ac_language_changed() draws the
 *  columns again. The action comes translated, with its key written out
 *  in the caller, so validate-locales sees it.
 ***************************************************************/
function name_html(r, action_key, action)
{
    let cls = "FILES_NAME" + (action_key ? " FILES_OPENER" : "") +
        (r.is_dir ? " has-text-weight-semibold" : "");
    if(!action_key) {
        return `<span class="${cls}">${esc(r.name)}</span>`;
    }
    return `<button type="button" class="${cls}" ` +
        `title="${esc(action)}" data-i18n-title="${esc(action_key)}" ` +
        `aria-label="${esc(r.name)}, ${esc(action)}">${esc(r.name)}</button>`;
}

function make_columns(gobj)
{
    function name_formatter(cell)
    {
        let r = cell.getRow().getData();
        let icon = TYPE_ICON[r.type] || "yi-file-code";
        if(r.type === "link" && r.target_type === "directory") {
            icon = "yi-folder";
        }
        let name = `<span class="FILES_ICON ${icon} mr-2"></span>`;
        if(r.is_dir && !r.name_not_utf8) {
            name += name_html(r, "open the directory", t("open the directory"));
        } else if(row_is_file(r) && !r.name_not_utf8) {
            name += name_html(r, "show the file", t("show the file"));
        } else {
            name += name_html(r, "", "");
        }
        if(r.type === "link") {
            name += ` <span class="FILES_TARGET has-text-grey">→ ${esc(r.target)}</span>`;
        }
        if(r.error) {
            name += ` <span class="FILES_ENTRY_ERROR has-text-danger">${esc(r.error)}</span>`;
        }
        return name;
    }

    function download_formatter(cell)
    {
        let r = cell.getRow().getData();
        if(!row_is_file(r) || r.name_not_utf8) {
            return "";
        }
        let path = r.path;
        /*  The button takes its click: the row under it would open the
         *  file as well (EV_OPEN_ENTRY)  */
        return createElement2(["button", {
            class: "FILES_DOWNLOAD button is-small is-ghost",
            type: "button",
            title: t("download the file"), "data-i18n-title": "download the file",
            "aria-label": t("download the file"), "data-i18n-aria-label": "download the file"
        }, [["span", {class: "icon"}, [["span", {class: "yi-download"}, ""]]]], {
            click: (ev) => {
                ev.stopPropagation();
                gobj_send_event(gobj, "EV_DOWNLOAD_FILE", {path: path}, gobj);
            }
        }]);
    }

    return [
        {title: t("name"), field: "name", formatter: name_formatter, minWidth: 220, widthGrow: 3},
        {title: t("size"), field: "size", hozAlign: "right", sorter: "number", width: 110,
         formatter: (cell) => esc(size_text(cell.getValue())),
         headerFilterFunc: yui_text_filter((d) => size_text(d.size))},
        {title: t("modified"), field: "mtime", sorter: "number", width: 190,
         formatter: (cell) => esc(fmt_time(cell.getValue())),
         headerFilterFunc: yui_text_filter((d) => fmt_time(d.mtime))},
        {title: t("mode"), field: "mode", width: 130,
         formatter: (cell) => `<span class="FILES_MODE is-family-monospace">${esc(cell.getValue())}</span>`},
        {title: t("owner"), field: "owner", width: 110},
        {title: t("group"), field: "group", width: 110},
        {title: "", field: "path", formatter: download_formatter, headerSort: false, headerFilter: false,
         width: 56, hozAlign: "center"}
    ];
}

function create_table(gobj)
{
    let priv = gobj.priv;
    let table = new Tabulator(`#${priv.table_id}`, {
        ...yui_tabulator_lang(t),
        index:            "path",
        /*  No responsiveLayout: every column is shown, and on a phone
         *  the table scrolls sideways  */
        layout:           "fitColumns",
        maxHeight:        "100%",
        placeholder:      t("no entries"),
        columnDefaults:   {headerHozAlign: "left", resizable: true},
        /*  The standard table: a filter on every column of data, the
         *  paginator always, every entry of the directory loaded.  */
        ...yui_table_paging({persist_id: TABLE_ID}),
        columns:          yui_table_filters(make_columns(gobj)),
    });
    yui_table_wire(table, t, {persist_id: TABLE_ID});
    table._ready = false;
    table.on("tableBuilt", function() {
        table._ready = true;
        if(table._pendingData !== undefined) {
            table.setData(table._pendingData);
            delete table._pendingData;
        }
    });
    table.on("rowClick", function(e, row) {
        if(e && e.target && e.target.closest && e.target.closest(".FILES_DOWNLOAD")) {
            return;     /*  the download button's own click  */
        }
        let r = row.getData();
        if(r && r.path) {
            gobj_send_event(gobj, "EV_OPEN_ENTRY", {path: r.path}, gobj);
        }
    });
    gobj_write_attr(gobj, "tabulator", table);
}

function set_table_data(gobj)
{
    let table = gobj_read_attr(gobj, "tabulator");
    if(!table) {
        return;
    }
    let data = gobj.priv.rows;
    if(!table._ready) {
        table._pendingData = data;
        return;
    }
    table.setData(data);
}

/***************************************************************
 *  The message line: a text of the app (by key, so it changes
 *  language) and a text of the node (data, as it came).
 ***************************************************************/
function set_message(gobj, key, data, level)
{
    let priv = gobj.priv;
    if(!priv.$message) {
        return;
    }
    clear_node(priv.$message);
    priv.$message.className = "FILES_MESSAGE mb-2" +
        (level === "error" ? " has-text-danger" : (level === "warning" ? " has-text-warning-dark" : ""));
    if(key) {
        priv.$message.appendChild(createElement2(["span", {class: "FILES_MESSAGE_TEXT",
            i18n: /* i18n: FILES_I18N_KEYS */ key}, t(/* i18n: FILES_I18N_KEYS */ key)]));
    }
    if(data) {
        priv.$message.appendChild(createElement2(["span", {class: "FILES_MESSAGE_DATA ml-2"},
            String(data)]));
    }
}

/***************************************************************
 *  The controls follow the state: the path box says where the view
 *  is, and the cancel button shows while a download goes on.
 ***************************************************************/
function render(gobj)
{
    let priv = gobj.priv;
    if(priv.$path && document.activeElement !== priv.$path) {
        priv.$path.value = priv.path;
    }
    if(priv.$cancel) {
        let downloading = priv.read && priv.read.mode === "download";
        priv.$cancel.classList.toggle("is-hidden", !downloading);
    }
    if(priv.$up) {
        priv.$up.disabled = priv.path === "/";
    }
}

/***************************************************************
 *  Move the route to a directory: the route lists it
 *  (ac_route_changed). A tab with no route lists it at once.
 ***************************************************************/
function go_to(gobj, path)
{
    let base = gobj_read_str_attr(gobj, "base_route");
    let shell = yui_shell_of(gobj);
    if(base && shell) {
        let sub = subpath_from_path(path);
        yui_shell_navigate(shell, sub ? `${base}/${sub}` : base, {push: true});
        return;
    }
    list_directory(gobj, path);
}

/***************************************************************
 *  Send a request to the node, replacing the one in flight
 ***************************************************************/
function send_request(gobj, op, cmd2agent, kw_extra, data)
{
    let priv = gobj.priv;
    let link = gobj_read_attr(gobj, "link_svc");
    let node = gobj_read_str_attr(gobj, "node");
    if(!node) {
        return false;
    }
    if(!link || !agent_link_is_connected(link)) {
        set_message(gobj, "not connected", "", "warning");
        return false;
    }
    let id = String(++priv.req_seq);
    priv.req = Object.assign({id: id, op: op}, data || {});
    let kw = Object.assign({}, kw_extra || {}, {agent_id: node, cmd2agent: cmd2agent});
    msg_iev_write_key(kw, "console_purpose", PURPOSE);
    msg_iev_write_key(kw, "console_node", node);
    msg_iev_write_key(kw, "files_req", id);
    agent_link_command(link, "command-agent", kw);
    set_timeout(priv.gobj_timer, REQUEST_TIMEOUT_MS);
    return true;
}

function list_directory(gobj, path, again)
{
    let priv = gobj.priv;
    if(!again) {
        priv.list_busy = 0;
    }
    priv.list_retry = false;
    priv.path = path;
    priv.read = null;
    render(gobj);
    if(!send_request(gobj, "list", "list-directory", {path: path}, {path: path})) {
        gobj_change_state(gobj, "ST_IDLE");
        return;
    }
    set_message(gobj, "loading", path, "");
    gobj_change_state(gobj, "ST_LISTING");
}

function read_chunk(gobj)
{
    let priv = gobj.priv;
    let r = priv.read;
    if(!send_request(gobj, "read", "read-file-chunk",
            {path: r.path, offset: r.offset, length: r.length}, {path: r.path})) {
        priv.read = null;
        gobj_change_state(gobj, "ST_IDLE");
        render(gobj);
        return;
    }
    gobj_change_state(gobj, "ST_READING");
    render(gobj);
}

function start_read(gobj, mode, path)
{
    let priv = gobj.priv;
    let row = priv.rows.find((x) => x.path === path);
    if(mode === "download" && row && row.type === "file" && typeof row.size === "number" &&
            row.size > FILES_DOWNLOAD_MAX) {
        set_message(gobj, "file too big to download here", size_text(row.size), "warning");
        return;
    }
    priv.read = {
        mode:   mode,
        path:   path,
        name:   path.split("/").pop() || "file",
        offset: 0,
        length: mode === "view" ? FILES_VIEW_MAX : FILE_CHUNK,
        size:   null,
        mtime:  null,
        parts:  [],
        busy:   0
    };
    set_message(gobj, mode === "view" ? "reading the file" : "downloading", path, "");
    read_chunk(gobj);
}

/***************************************************************
 *  The answer of the request in flight. -1 when it is not it.
 ***************************************************************/
function answer_of_request(gobj, kw)
{
    let priv = gobj.priv;
    let node = gobj_read_str_attr(gobj, "node");
    if(msg_iev_read_key(kw, "console_purpose") !== PURPOSE ||
       msg_iev_read_key(kw, "console_node") !== node) {
        return null;
    }
    if(!agent_link_answer_is_of_node(gobj_read_attr(gobj, "link_svc"), kw, node, gobj)) {
        return null;
    }
    let failed = typeof kw.result === "number" && kw.result < 0;
    if(answered_command(kw) === "command-agent" && !failed) {
        return null;    /*  the dispatch ack: the node's answer comes next  */
    }
    if(!priv.req || String(msg_iev_read_key(kw, "files_req")) !== priv.req.id) {
        return null;    /*  of a request replaced by another one  */
    }
    return priv.req;
}

/***************************************************************
 *  The answer of a listing. -> TRUE when it is asked again: agent22
 *  (7.34.5+) refuses it busy while the link holds the answer of an
 *  earlier request, a chunk of a read just dropped
 ***************************************************************/
function listing_answered(gobj, kw)
{
    let priv = gobj.priv;
    if(typeof kw.result === "number" && kw.result < 0) {
        let reason = kw.data && kw.data.reason;
        if(reason === "busy" && priv.list_busy < BUSY_RETRIES) {
            priv.list_busy++;
            priv.list_retry = true;
            set_timeout(priv.gobj_timer, BUSY_RETRY_MS);
            return true;
        }
        /*  The entries of the last directory are not of the path shown  */
        priv.rows = [];
        priv.loaded = priv.path;
        set_table_data(gobj);
        set_message(gobj, "cannot list the directory", kw.comment || "", "error");
        return false;
    }
    let d = kw.data || {};
    let path = typeof d.path === "string" && d.path ? d.path : priv.path;
    priv.rows = entry_rows(d.entries, path);
    priv.loaded = priv.path;
    set_table_data(gobj);
    if(d.truncated === true) {
        set_message(gobj, "directory truncated", `${priv.rows.length} / ${d.total}`, "warning");
    } else {
        set_message(gobj, "", path === priv.path ? "" : `→ ${path}`, "");
    }
    return false;
}

/***************************************************************
 *  The bytes of a chunk, null (logged) when it is not the chunk
 *  asked: as many as it says, from the offset asked, no more than
 *  were asked nor than the file has, and none only at its end. So a
 *  read has an end, whatever the node answers.
 ***************************************************************/
function bytes_of_chunk(gobj, r, d)
{
    let bytes;
    try {
        bytes = base64_to_bytes(d.content64);
    } catch(e) {
        log_error(`${gobj_short_name(gobj)}: a chunk of '${r.path}' at ${r.offset} is not base64: ${e}`);
        return null;
    }
    let left = r.size - r.offset;
    if(d.offset !== r.offset || bytes.length !== d.length ||
            bytes.length > r.length || bytes.length > left || (!bytes.length && left > 0)) {
        log_error(`${gobj_short_name(gobj)}: a chunk of ${bytes.length} bytes at ${d.offset}, ` +
            `says ${d.length}: asked ${r.length} at ${r.offset}, of a file of ${r.size}`);
        return null;
    }
    return bytes;
}

/***************************************************************
 *  One chunk of the read in flight. -> TRUE when the read goes on
 ***************************************************************/
function chunk_answered(gobj, kw)
{
    let priv = gobj.priv;
    let r = priv.read;
    if(!r) {
        return false;
    }
    if(typeof kw.result === "number" && kw.result < 0) {
        let reason = kw.data && kw.data.reason;
        if(reason === "busy" && r.busy < BUSY_RETRIES) {
            r.busy++;
            r.retry = true;
            set_timeout(priv.gobj_timer, BUSY_RETRY_MS);
            return true;
        }
        set_message(gobj, "cannot read the file", kw.comment || "", "error");
        priv.read = null;
        return false;
    }
    let d = kw.data || {};
    if(r.size === null) {
        if(!Number.isInteger(d.size) || d.size < 0) {
            log_error(`${gobj_short_name(gobj)}: a chunk of '${r.path}' with no size of the file: ${d.size}`);
            set_message(gobj, "cannot read the file", r.path, "error");
            priv.read = null;
            return false;
        }
        r.size = d.size;
        r.mtime = d.mtime;
        if(r.mode === "download" && r.size > FILES_DOWNLOAD_MAX) {
            set_message(gobj, "file too big to download here", size_text(r.size), "warning");
            priv.read = null;
            return false;
        }
    } else if(d.size !== r.size || d.mtime !== r.mtime) {
        set_message(gobj, "the file changed while it was read", r.path, "error");
        priv.read = null;
        return false;
    }
    let bytes = bytes_of_chunk(gobj, r, d);
    if(!bytes) {
        set_message(gobj, "cannot read the file", r.path, "error");
        priv.read = null;
        return false;
    }
    r.offset += bytes.length;
    r.busy = 0;
    let whole = r.offset === r.size;

    if(r.mode === "view") {
        show_view(gobj, r, bytes, whole);
        priv.read = null;
        return false;
    }
    /*  As a Blob, which the browser keeps out of the memory of the page:
     *  the parts were the file whole there, and the Blob of the end its
     *  copy  */
    r.parts.push(new Blob([bytes]));
    if(whole) {
        save_download(gobj, r);
        priv.read = null;
        return false;
    }
    set_message(gobj, "downloading",
        `${r.path}  ${size_text(r.offset)} / ${size_text(r.size)}`, "");
    read_chunk(gobj);
    return true;
}

/***************************************************************
 *  The first megabyte of a file, as text, in a dialog with its
 *  download button. A binary file says so instead.
 ***************************************************************/
function show_view(gobj, r, bytes, whole)
{
    let priv = gobj.priv;
    let shell = yui_shell_of(gobj);
    if(!shell) {
        log_error(`${gobj_short_name(gobj)}: no shell to show '${r.path}' in`);
        return;
    }
    close_modal(gobj);
    set_message(gobj, "", "", "");

    let shown = bytes_as_text(bytes, whole);
    let $note = null;
    if(shown.binary) {
        $note = createElement2(["p", {class: "FILES_VIEW_NOTE mb-2", i18n: "binary file not shown"},
            t("binary file not shown")]);
    } else if(!whole) {
        $note = createElement2(["p", {class: "FILES_VIEW_NOTE mb-2 has-text-grey",
            i18n: "only the first megabyte is shown"}, t("only the first megabyte is shown")]);
    }
    let $pre = createElement2(["pre", {class: "FILES_VIEW_TEXT is-size-7",
        style: "max-height:70vh; overflow:auto; white-space:pre; margin:0;"}, []]);
    $pre.textContent = shown.text;     /*  the bytes of a file: text, never markup  */

    let $size = createElement2(["span", {class: "FILES_VIEW_SIZE has-text-grey"},
        size_text(r.size)]);
    let $download = createElement2(["button", {
        class: "FILES_VIEW_DOWNLOAD button is-link",
        type: "button",
        title: t("download the file"), "data-i18n-title": "download the file",
        "aria-label": t("download the file"), "data-i18n-aria-label": "download the file"
    }, [
        ["span", {class: "icon"}, [["span", {class: "yi-download"}, ""]]],
        ["span", {i18n: "download"}, t("download")]
    ]]);
    let path = r.path;
    $download.addEventListener("click", () =>
        gobj_send_event(gobj, "EV_DOWNLOAD_FILE", {path: path}, gobj));

    let $content = createElement2(["div", {class: "FILES_VIEW box"}, [
        ["div", {class: "FILES_VIEW_BAR is-flex mb-2", style: "gap:0.75rem; align-items:center;"},
            [$size, ["span", {style: "flex:1;"}, ""], $download]],
        $note,
        shown.binary ? null : $pre
    ].filter((x) => x)]);

    priv.modal = yui_shell_show_modal(shell, $content, {
        dialog:        true,
        logical_class: "FILES_VIEW_DIALOG",
        title:         "file",
        title_prefix:  path,
        max_width:     "64rem",
        t:             t,
        on_close:      function() {
            priv.modal = null;
        }
    });
}

function close_modal(gobj)
{
    let priv = gobj.priv;
    if(priv.modal) {
        let m = priv.modal;
        priv.modal = null;
        m.close();
    }
}

/***************************************************************
 *  The chunks of a download, saved as a file by the browser
 ***************************************************************/
function save_download(gobj, r)
{
    let blob = new Blob(r.parts, {type: "application/octet-stream"});
    let url = URL.createObjectURL(blob);
    let $a = document.createElement("a");
    $a.href = url;
    $a.download = r.name;
    document.body.appendChild($a);
    $a.click();
    document.body.removeChild($a);
    setTimeout(() => URL.revokeObjectURL(url), 60000);
    set_message(gobj, "downloaded", `${r.path}  ${size_text(r.offset)}`, "");
}

/***************************************************************
 *  A new request replaces the one in flight: a read is dropped,
 *  and said when it was a download.
 ***************************************************************/
function drop_read(gobj)
{
    let priv = gobj.priv;
    if(priv.read && priv.read.mode === "download") {
        log_warning(`${gobj_short_name(gobj)}: the download of '${priv.read.path}' was dropped`);
    }
    priv.read = null;
    priv.req = null;
    priv.list_retry = false;
    clear_timeout(priv.gobj_timer);
}




                    /***************************
                     *      Actions
                     ***************************/




/***************************************************************
 *  The route moved: list the directory it names, when it is not
 *  the one shown.
 ***************************************************************/
function ac_route_changed(gobj, event, kw, src)
{
    let priv = gobj.priv;
    let base = gobj_read_str_attr(gobj, "base_route");
    if(!base || !kw || kw.base !== base) {
        return 0;   /*  not this tab  */
    }
    let path = path_from_subpath(kw.subpath);
    priv.routed = true;
    if(path === priv.path && priv.loaded === path && gobj_current_state(gobj) === "ST_IDLE") {
        return 0;
    }
    drop_read(gobj);
    list_directory(gobj, path);
    return 0;
}

function ac_go_path(gobj, event, kw, src)
{
    let path = String((kw && kw.path) || "").trim();
    if(!path.startsWith("/")) {
        set_message(gobj, "the path must start with /", path, "warning");
        render(gobj);
        return 0;
    }
    drop_read(gobj);
    go_to(gobj, path_from_subpath(subpath_from_path(path)));
    return 0;
}

function ac_go_up(gobj, event, kw, src)
{
    drop_read(gobj);
    go_to(gobj, parent_path(gobj.priv.path));
    return 0;
}

function ac_refresh(gobj, event, kw, src)
{
    drop_read(gobj);
    list_directory(gobj, gobj.priv.path);
    return 0;
}

/***************************************************************
 *  A click on an entry: a directory (or a link to one) is entered,
 *  a file (or a link to one) is shown, anything else is said.
 ***************************************************************/
function ac_open_entry(gobj, event, kw, src)
{
    let priv = gobj.priv;
    let r = priv.rows.find((x) => x.path === (kw && kw.path));
    if(!r) {
        log_error(`${gobj_short_name(gobj)}: EV_OPEN_ENTRY of no entry shown: '${kw && kw.path}'`);
        return -1;
    }
    if(r.name_not_utf8) {
        set_message(gobj, "name not utf8", r.name, "warning");
        return 0;
    }
    if(r.is_dir) {
        drop_read(gobj);
        go_to(gobj, r.path);
        return 0;
    }
    if(row_is_file(r)) {
        drop_read(gobj);
        start_read(gobj, "view", r.path);
        return 0;
    }
    set_message(gobj, "only a regular file can be read", r.name, "warning");
    return 0;
}

function ac_download_file(gobj, event, kw, src)
{
    let path = kw && kw.path;
    if(typeof path !== "string" || !path.startsWith("/")) {
        log_error(`${gobj_short_name(gobj)}: EV_DOWNLOAD_FILE with no path`);
        return -1;
    }
    close_modal(gobj);
    drop_read(gobj);
    start_read(gobj, "download", path);
    return 0;
}

function ac_cancel_read(gobj, event, kw, src)
{
    drop_read(gobj);
    set_message(gobj, "download cancelled", "", "");
    gobj_change_state(gobj, "ST_IDLE");
    render(gobj);
    return 0;
}

/***************************************************************
 *  An answer of the node, re-published by the link to every panel
 ***************************************************************/
function ac_mt_command_answer(gobj, event, kw, src)
{
    let priv = gobj.priv;
    let req = answer_of_request(gobj, kw);
    if(!req) {
        return 0;
    }
    clear_timeout(priv.gobj_timer);
    priv.req = null;
    if(req.op === "list") {
        if(!listing_answered(gobj, kw)) {
            gobj_change_state(gobj, "ST_IDLE");
        }
        render(gobj);
        return 0;
    }
    if(!chunk_answered(gobj, kw)) {
        gobj_change_state(gobj, "ST_IDLE");
    }
    render(gobj);
    return 0;
}

/***************************************************************
 *  The node did not answer the request in flight, or a chunk or a
 *  listing refused busy is asked again.
 ***************************************************************/
function ac_timeout(gobj, event, kw, src)
{
    let priv = gobj.priv;
    if(priv.read && priv.read.retry) {
        priv.read.retry = false;
        read_chunk(gobj);
        return 0;
    }
    if(priv.list_retry) {
        list_directory(gobj, priv.path, true);
        return 0;
    }
    log_warning(`${gobj_short_name(gobj)}: node '${gobj_read_str_attr(gobj, "node")}' did not ` +
        `answer ${priv.req ? priv.req.op : "a request"} of '${priv.req ? priv.req.path : ""}' ` +
        `in ${REQUEST_TIMEOUT_MS / 1000} s`);
    priv.req = null;
    priv.read = null;
    set_message(gobj, "the node did not answer in time", "", "error");
    gobj_change_state(gobj, "ST_IDLE");
    render(gobj);
    return 0;
}

/***************************************************************
 *  The link is up again: list the directory shown, or asked for
 *  while it was down
 ***************************************************************/
function ac_on_open(gobj, event, kw, src)
{
    let priv = gobj.priv;
    if(gobj_read_str_attr(gobj, "base_route") && !priv.routed) {
        return 0;   /*  its route comes later, and lists it  */
    }
    drop_read(gobj);
    list_directory(gobj, priv.path);
    return 0;
}

function ac_on_close(gobj, event, kw, src)
{
    drop_read(gobj);
    set_message(gobj, "not connected", "", "warning");
    gobj_change_state(gobj, "ST_IDLE");
    render(gobj);
    return 0;
}

function ac_language_changed(gobj, event, kw, src)
{
    let $c = gobj_read_attr(gobj, "$container");
    if($c) {
        refresh_language($c, t);
    }
    let table = gobj_read_attr(gobj, "tabulator");
    if(table) {
        yui_tabulator_relocalize(table, t);
        try {
            table.options.placeholder = t("no entries");
            table.setColumns(yui_table_filters(make_columns(gobj)));
        } catch(e) {
            log_error(`${gobj_short_name(gobj)}: cannot re-render the table: ${e}`);
        }
    }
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
    /*  What the operator and the link can do is the same in the three
     *  states: a new request replaces the one in flight. Only a request
     *  in flight has a deadline.  */
    const common = [
        ["EV_ROUTE_CHANGED",        ac_route_changed,       null],
        ["EV_GO_PATH",              ac_go_path,             null],
        ["EV_GO_UP",                ac_go_up,               null],
        ["EV_REFRESH",              ac_refresh,             null],
        ["EV_OPEN_ENTRY",           ac_open_entry,          null],
        ["EV_DOWNLOAD_FILE",        ac_download_file,       null],
        ["EV_MT_COMMAND_ANSWER",    ac_mt_command_answer,   null],
        ["EV_ON_OPEN",              ac_on_open,             null],
        ["EV_ON_CLOSE",             ac_on_close,            null],
        ["EV_LANGUAGE_CHANGED",     ac_language_changed,    null]
    ];
    const states = [
        ["ST_IDLE", common],
        ["ST_LISTING", common.concat([
            ["EV_TIMEOUT",              ac_timeout,             null]
        ])],
        ["ST_READING", common.concat([
            ["EV_CANCEL_READ",          ac_cancel_read,         null],
            ["EV_TIMEOUT",              ac_timeout,             null]
        ])]
    ];

    /*---------------------------------------------*
     *          Events
     *---------------------------------------------*/
    const event_types = [
        ["EV_ROUTE_CHANGED",        0],
        ["EV_GO_PATH",              0],
        ["EV_GO_UP",                0],
        ["EV_REFRESH",              0],
        ["EV_OPEN_ENTRY",           0],
        ["EV_DOWNLOAD_FILE",        0],
        ["EV_CANCEL_READ",          0],
        ["EV_MT_COMMAND_ANSWER",    0],
        ["EV_ON_OPEN",              0],
        ["EV_ON_CLOSE",             0],
        ["EV_LANGUAGE_CHANGED",     0],
        ["EV_TIMEOUT",              0]
    ];

    __gclass__ = gclass_create(
        gclass_name,
        event_types,
        states,
        gmt,
        0,  // lmt,
        attrs_table,
        PRIVATE_DATA,
        0,  // authz_table,
        0,  // command_table,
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
function register_c_agent_files()
{
    return create_gclass(GCLASS_NAME);
}

export { register_c_agent_files };
