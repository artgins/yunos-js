/***********************************************************************
 *          c_nodes.js
 *
 *      C_NODES — node picker. Lists the nodes connected to the control
 *      center (`list-agents`) and lets the operator choose the ACTIVE
 *      node; the Console then routes commands to it via command-agent.
 *
 *      The list is a Tabulator table (the repo's official table
 *      manager): header-click sorting, a live search box, and a
 *      strongly highlighted active row. Tabulator's dark palette is
 *      supplied by src/app.css (the v2 shell does not ship gobj-ui v1's
 *      c_yui_main.css override).
 *
 *      WHICH KEY ADDRESSES A NODE IS THE OPERATOR'S CHOICE, and it has
 *      to be: on a control center with old nodes on it neither key is
 *      unique.  A fleet cloned from one image shares a single uuid
 *      across every machine, and four raspberries all answer to the
 *      hostname `board-slave`.  So clicking the HOST cell opens the node
 *      as `agent_id=<hostname>` and clicking the UUID cell opens it as
 *      `agent_id=<uuid>` -- whichever of the two tells this node from
 *      its twins.  The checkbox keeps the default (hostname, else uuid).
 *      The ROW's own identity is a third thing (`node_row_key`): the
 *      three fields together, so a table indexed by one of the repeated
 *      keys stops merging rows that are different nodes.
 *
 *      A click on any OTHER cell (role, version) shows the node's record
 *      in a dialog: its card as the control center has it, which is far
 *      more than the row (os, pids, start date, user, yuneta version).
 *      The table reads the text lines of `list-agents`, which every
 *      control center answers; the card comes from `list-agents expand=1`,
 *      asked when the cell is clicked, tagged console_purpose
 *      "node_record" with this view's workspace and the row, and matched
 *      to the row by uuid, role, version and hostname.
 *
 *      The control-center link re-publishes EV_MT_COMMAND_ANSWER to all
 *      panels, so this view filters by the command in the command_stack
 *      and only handles untagged `list-agents` answers (the Console
 *      handles `command-agent`), and its own tagged record answers. A
 *      tagged answer of another panel is not the node list.
 *
 *          Copyright (c) 2026, ArtGins.
 *          All Rights Reserved.
 ***********************************************************************/
import {
    escapeHtml,
    SDATA, SDATA_END, data_type_t,
    gclass_create, log_error,
    gobj_parent, gobj_name,
    gobj_read_attr, gobj_read_pointer_attr, gobj_write_attr,
    gobj_send_event,
    gobj_create_pure_child,
    set_timeout,
    clear_timeout,
    gobj_subscribe_event,
    gobj_unsubscribe_event,
    gobj_short_name,
    gobj_is_destroying,
    gobj_find_service,
    createElement2,
    refresh_language,
    msg_iev_write_key,
    msg_iev_read_key,
    log_warning,
} from "@yuneta/gobj-js";

import {t} from "i18next";

import {yui_shell_of} from "@yuneta/gobj-ui/src/c_yui_shell.js";
import {yui_shell_show_modal, yui_shell_show_warning} from "@yuneta/gobj-ui/src/shell_modals.js";
import {yui_tabulator_lang, yui_tabulator_relocalize} from "@yuneta/gobj-ui/src/yui_tabulator_i18n.js";
import {yui_toolbar, yui_toolbar_icon} from "@yuneta/gobj-ui/src/yui_toolbar.js";
import {
    yui_table_paging,
    yui_table_filters,
    yui_table_wire,
} from "@yuneta/gobj-ui/src/yui_table_standard.js";
import {TabulatorFull as Tabulator} from "tabulator-tables";

import {
    agent_link_command,
    agent_link_is_connected,
    agent_link_answer_is_cc_own,
} from "./c_agent_link.js";
import {
    version_cmp,
    version_gte,
    node_id,
    node_row_key,
    parse_agent_line,
    esc,
    answered_command,
} from "./agent_helpers.js";
import {
    agent_config_get_selected_nodes,
    agent_config_set_selected_nodes,
    agent_config_is_node_selected,
    agent_config_toggle_selected_node,
} from "./c_agent_config.js";
import {attach_clear} from "@yuneta/gobj-ui/src/yui_inputs.js";
import {
    yui_copy_table_json,
    yui_button_mark_done,
    yui_button_unmark,
} from "@yuneta/gobj-ui/src/yui_clipboard.js";


/***************************************************************
 *              Constants
 ***************************************************************/
const GCLASS_NAME = "C_NODES";

/*  The name under which the table keeps its rows per page (gobj-ui
 *  yui_table_standard.js), in the browser.  */
const TABLE_ID = "nodes";
const RECORD_PURPOSE = "node_record";    /*  the tag of the fetch of a node's card  */


/***************************************************************
 *              Attrs
 ***************************************************************/
const attrs_table = [
SDATA(data_type_t.DTP_POINTER,  "subscriber",  0,  null,     "Subscriber of output events"),

SDATA(data_type_t.DTP_STRING,   "title",       0,  "nodes",  "View title (i18n key)"),
SDATA(data_type_t.DTP_STRING,   "workspace",   0,  "commands", "Owning workspace: selection bucket + tab routing"),
SDATA(data_type_t.DTP_STRING,   "min_version", 0,  "",       "Only list nodes with version >= this (empty = all)"),
SDATA(data_type_t.DTP_POINTER,  "$container",  0,  null,     "Root HTMLElement"),
SDATA(data_type_t.DTP_POINTER,  "tabulator",   0,  null,     "Tabulator instance"),
SDATA(data_type_t.DTP_POINTER,  "link_svc",    0,  null,     "C_AGENT_LINK service"),
SDATA(data_type_t.DTP_POINTER,  "config_svc",  0,  null,     "C_AGENT_CONFIG service"),
SDATA(data_type_t.DTP_JSON,     "nodes",       0,  "[]",     "Parsed list-agents result"),
SDATA_END()
];

let PRIVATE_DATA = {};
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
    priv.table_id = `nodes_table_${gobj_name(gobj)}`;

    priv.gobj_timer = gobj_create_pure_child(gobj_name(gobj), "C_TIMER", {}, gobj);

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
    let config = gobj_find_service("agent_config", true);
    gobj_write_attr(gobj, "config_svc", config);
    if(config) {
        gobj_subscribe_event(config, "EV_SELECTED_NODES_CHANGED", {}, gobj);
    }

    let $c = createElement2(
        ["div", {class: `${GCLASS_NAME} NODES_CARD view-card`,
                 style: "display:flex; flex-direction:column; height:100%;"}, []]
    );
    gobj_write_attr(gobj, "$container", $c);
}

/***************************************************************
 *          Framework Method: Start
 ***************************************************************/
function mt_start(gobj)
{
    let priv = gobj.priv;


    build_dom(gobj);
    create_table(gobj);
    update_table(gobj);
    request_agents(gobj);

    /*  Tabulator headers + cell text are rendered by formatters, not
     *  data-i18n DOM, so refresh_language() can't touch them. Rebuild
     *  the columns on a language switch so titles + the Select button
     *  re-translate live (no browser refresh).  */
    let shell = yui_shell_of(gobj);
    if(shell) {
        gobj_subscribe_event(shell, "EV_LANGUAGE_CHANGED", {}, gobj);
    }
}

/***************************************************************
 *          Framework Method: Stop
 ***************************************************************/
function mt_stop(gobj)
{
    clear_timeout(gobj.priv.gobj_timer);

    let shell = yui_shell_of(gobj);
    if(shell) {
        gobj_unsubscribe_event(shell, "EV_LANGUAGE_CHANGED", {}, gobj);
    }
    let table = gobj_read_attr(gobj, "tabulator");
    if(table) {
        table.destroy();
        gobj_write_attr(gobj, "tabulator", null);
    }
}

/***************************************************************
 *          Framework Method: Destroy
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




function clear_node($n)
{
    while($n && $n.firstChild) {
        $n.removeChild($n.firstChild);
    }
}

/***************************************************************
 *  Ask the control center for the connected nodes.
 ***************************************************************/
function request_agents(gobj)
{
    let link = gobj_read_attr(gobj, "link_svc");
    if(link && agent_link_is_connected(link)) {
        /*  src defaults to the link service; the answer routes back
         *  there and is re-published to this panel (a routed view is
         *  not a service and cannot receive the inter-yuno reply).  */
        agent_link_command(link, "list-agents", {});
    }
}

/***************************************************************
 *  Does this node meet the workspace's minimum version? Commands
 *  and Statistics need agent >= 7.7.0 (the capability marker that
 *  gates controlcenter command/stats forwarding); Terminal (PTY
 *  backdoor) accepts every version (empty min_version).
 ***************************************************************/
function node_meets_min_version(gobj, n)
{
    let min = gobj_read_attr(gobj, "min_version") || "";
    return version_gte(n && n.version, min);
}

/***************************************************************
 *  By WHICH key is this node open in this workspace, "" when it is
 *  not open at all.
 *
 *  Two answers and not one, because there are two ways in: the row was
 *  opened by its hostname or by its uuid, and the checkbox has to show
 *  the tab that exists rather than the tab the default would have made.
 ***************************************************************/
function selected_key(gobj, n)
{
    let config = gobj_read_attr(gobj, "config_svc");
    let ws = gobj_read_attr(gobj, "workspace");
    if(!config || !n) {
        return "";
    }
    for(let key of [n.host, n.uuid]) {
        if(key && agent_config_is_node_selected(config, ws, key)) {
            return key;
        }
    }
    return "";
}

/***************************************************************
 *  Is this node currently selected in THIS workspace (has an open
 *  tab here)?
 ***************************************************************/
function is_selected_node(gobj, n)
{
    return !!selected_key(gobj, n);
}

/***************************************************************
 *  Open (or close) a node ADDRESSED BY `key` -- its hostname or its
 *  uuid, whichever cell was clicked.  The label is the key itself:
 *  the whole point of choosing is that the other one does not tell
 *  this node from its twins, so a tab labelled with it would not
 *  either.
 ***************************************************************/
function toggle_node_by(gobj, n, key)
{
    let config = gobj_read_attr(gobj, "config_svc");
    let ws = gobj_read_attr(gobj, "workspace");
    if(!config || !key) {
        return;
    }
    agent_config_toggle_selected_node(config, ws, {id: key, host: key});
}

/***************************************************************
 *  Build the static shell once: header, search toolbar, the
 *  Tabulator host div, and the not-connected notice slot.
 ***************************************************************/
function build_dom(gobj)
{
    let priv = gobj.priv;
    let $c = gobj_read_attr(gobj, "$container");
    if(!$c) {
        return;
    }
    clear_node($c);

    /*  Single-line toolbar: search (grows) · copy · refresh.  The count
     *  is not here any more — it is the status line under the table.
     *  No title/subtitle block — the nav already labels the view, and
     *  on mobile every extra header line steals the table's space.  */
    let $input = createElement2(["input", {
        class:        "NODES_SEARCH input",
        type:         "text",
        placeholder:  t("search nodes"),
        "data-i18n-placeholder": "search nodes",
        title:        t("search nodes"),
        "data-i18n-title": "search nodes",
        "aria-label": t("search nodes"),
        "data-i18n-aria-label": "search nodes"
    }, null, {
        input: () => apply_filter(gobj)
    }]);
    priv.$input = $input;

    let $search_control = createElement2(
        ["div", {class: "NODES_SEARCH_CONTROL control has-icons-left",
                 style: "flex:0 1 22rem; min-width:8rem;"}, [
            $input,
            ["span", {class: "icon is-left"}, [
                ["span", {class: "yi-magnifying-glass"}, ""]
            ]]
        ]]
    );
    attach_clear($search_control, $input);

    /*  Copy is icon + label, but the label hides on a phone: the row
     *  already carries a search box and Refresh, and "Copiar JSON" +
     *  "Actualizar" do not both fit at 360px in Spanish.  */
    let $copy = createElement2(
        ["button", {
            class:        "NODES_COPY button",
            type:         "button",
            title:        t("copy the rows shown as json"),
            "aria-label": t("copy the rows shown as json"),
            "data-i18n-title": "copy the rows shown as json",
            "data-i18n-aria-label": "copy the rows shown as json"
        }, [
            ["span", {class: "icon"}, [yui_toolbar_icon("yi-copy")]],
            ["span", {class: "is-hidden-mobile", i18n: "copy json"}, "Copy JSON"]
        ], {
            click: () => gobj_send_event(gobj, "EV_COPY_JSON", {}, gobj)
        }]
    );

    priv.$copy = $copy;

    /*  ONE row that scrolls sideways when it does not fit (gobj-ui README,
     *  "Conventions" -> "A table: a filter on every column, the paginator
     *  always, the toolbar in one row"). The search gives way down to 8rem
     *  first; the buttons are a section, which does not shrink.  */
    priv.$toolbar = yui_toolbar({class: "NODES_TOOLBAR mb-2"}, [
        $search_control,
        ["div", {class: "NODES_ACTIONS yui-horizontal-toolbar-section",
                 style: "gap:0.5rem; margin-left:auto; padding-left:0.5rem;"}, [
            $copy,
            ["button", {class: "NODES_REFRESH button", type: "button",
                        title: t("refresh"), "data-i18n-title": "refresh",
                        "aria-label": t("refresh"), "data-i18n-aria-label": "refresh"}, [
                ["span", {class: "icon"}, [yui_toolbar_icon("yi-arrows-rotate")]],
                ["span", {class: "is-hidden-mobile", i18n: "refresh"}, "Refresh"]
            ], {click: () => gobj_send_event(gobj, "EV_REFRESH", {}, gobj)}]
        ]]
    ]);
    $c.appendChild(priv.$toolbar);

    /*  Tabulator host  */
    priv.$tablewrap = createElement2(
        ["div", {class: "NODES_TABLEWRAP", style: "flex:1; min-height:0;"}, [
            ["div", {class: "NODES_TABLE", id: priv.table_id}, []]
        ]]
    );
    $c.appendChild(priv.$tablewrap);

    /*
     *  No status line under the table: the footer of the table counts its
     *  rows (gobj-ui's standard table: "27 rows", "12 / 27 rows" with a
     *  filter on). Up to gui_agent 1.4.11 a line under it said the same
     *  ("27 Nodes").
     */

    /*  Not-connected notice (Tabulator's own placeholder covers no-nodes)  */
    priv.$notif = createElement2(
        ["div", {class: "NODES_NOTICE notification", style: "display:none;",
                 i18n: "not connected to an agent"},
            "Not connected"]
    );
    $c.appendChild(priv.$notif);

    refresh_language($c, t);
}

/***************************************************************
 *  Column definitions. Built fresh (so titles + cell text pick up
 *  the current language) on create and on every languageChanged.
 *  Select is its own first column, wide enough for the longest
 *  label ("Seleccionar"); the active row shows a ✓ there instead.
 ***************************************************************/
function make_columns(gobj)
{

    /*  A value of the row that does something when pressed: a <button>,
     *  so Tab reaches it and Enter and Space press it, and its click is
     *  the click of the cell (`cellClick`, which sends the event). Up
     *  to gui_agent 1.5.9 it was a <span> with a title only: no name for
     *  a reader, and no keyboard.
     *
     *  The title is the action, with its key. The name is the value AND
     *  the action ("node-a, Open this node ..."): a name of the action
     *  alone would hide the value from a reader. So the name carries no
     *  `data-i18n-aria-label`: refresh_language() would put the bare
     *  action in its place. It changes language because the language
     *  action draws the columns again (`setColumns(make_columns())`),
     *  which runs this again. Each caller translates its action with
     *  the key written out (`t("open by host")`), so validate-locales
     *  sees the key.  */
    function opener_button(cls, action_key, action, value)
    {
        return `<button type="button" class="${cls}" ` +
               `title="${esc(action)}" data-i18n-title="${esc(action_key)}" ` +
               `aria-label="${esc(value)}, ${esc(action)}">${esc(value)}</button>`;
    }

    /*  host: link-coloured because it OPENS the node -- by hostname --,
     *  and bold when the node is open by it.  */
    function host_formatter(cell)
    {
        let n = cell.getData();
        let host = n.host || "";
        if(!host) {
            return "";      /*  nothing to address it by: no link to offer  */
        }
        let bold = (selected_key(gobj, n) === host)? " has-text-weight-bold": "";
        return opener_button(`NODES_HOST NODES_OPENER has-text-link${bold}`,
            "open by host", t("open by host"), host);
    }

    /*  uuid: monospace, link-coloured because it OPENS the node too --
     *  by uuid.  */
    function uuid_formatter(cell)
    {
        let n = cell.getData();
        let uuid = n.uuid || "";
        if(!uuid) {
            return "";
        }
        let bold = (selected_key(gobj, n) === uuid)? " has-text-weight-bold": "";
        return opener_button(
            `NODES_UUID NODES_OPENER has-text-link is-family-monospace is-size-7${bold}`,
            "open by uuid", t("open by uuid"), uuid);
    }

    /*  role, version: plain text, and a click shows the record of the
     *  node.  */
    function record_formatter(cell)
    {
        let value = cell.getValue();
        if(value === undefined || value === null || value === "") {
            return "";
        }
        return opener_button("NODES_RECORD_OPENER",
            "show node record", t("show node record"), value);
    }

    function host_click(e, cell)
    {
        gobj_send_event(gobj, "EV_OPEN_NODE", {row: cell.getData().id, by: "host"}, gobj);
    }

    function uuid_click(e, cell)
    {
        gobj_send_event(gobj, "EV_OPEN_NODE", {row: cell.getData().id, by: "uuid"}, gobj);
    }

    function record_click(e, cell)
    {
        gobj_send_event(gobj, "EV_SHOW_NODE_RECORD", {row: cell.getData().id}, gobj);
    }

    /*  Per-row checkbox: checked when the node has an open Console tab.
     *  State is config-driven — the formatter always reflects
     *  selected_nodes, so no separate selection bookkeeping. */
    /*  A Tabulator formatter returns an HTML STRING, so there is no
     *  attribute to hang `data-i18n-aria-label` on -- and none is needed:
     *  the language action re-runs `setColumns(make_columns(gobj))`, which
     *  re-runs this formatter. `escapeHtml` because a translation is text
     *  going into an attribute.  */
    function sel_formatter(cell)
    {
        let checked = is_selected_node(gobj, cell.getData()) ? " checked" : "";
        let name = escapeHtml(t("open console tab"));
        return `<input type="checkbox" class="NODES_SEL node-sel"${checked} ` +
            `title="${name}" aria-label="${name}">`;
    }

    function sel_click(e, cell)
    {
        gobj_send_event(gobj, "EV_TOGGLE_NODE", {row: cell.getData().id}, gobj);
    }

    /*  Header "select all": checked when every node is selected;
     *  clicking selects all (or clears when already all).  */
    function selall_formatter()
    {
        let checked = all_nodes_selected(gobj) ? " checked" : "";
        let name = escapeHtml(t("select all nodes"));
        return `<input type="checkbox" class="NODES_SEL_ALL node-sel-all"${checked} ` +
            `title="${name}" aria-label="${name}">`;
    }

    function selall_click(e, column)
    {
        gobj_send_event(gobj, "EV_TOGGLE_ALL_NODES", {}, gobj);
    }

    /*  Checkbox first: on mobile the toggle is visible without scrolling
     *  right; the node detail columns follow.  */
    return [
        {title: "", field: "_sel", width: 44, headerSort: false, hozAlign: "center",
            headerFilter: false,
            formatter: sel_formatter, cellClick: sel_click,
            titleFormatter: selall_formatter, headerClick: selall_click},
        {title: t("host"),    field: "host",    formatter: host_formatter,
            cellClick: host_click},
        {title: t("role"),    field: "role",    formatter: record_formatter,
            cellClick: record_click},
        {title: t("version"), field: "version", sorter: version_cmp,
            formatter: record_formatter, cellClick: record_click},
        {title: t("uuid"),    field: "uuid",    formatter: uuid_formatter,
            cellClick: uuid_click}
    ];
}

/***************************************************************
 *  Create the Tabulator instance with sortable columns, the
 *  active-row formatter, and the Select action column.
 ***************************************************************/
function create_table(gobj)
{
    let priv = gobj.priv;

    /*  green wash + accent on rows with an open Console tab (the shared
     *  .yui-row-active class from @yuneta/gobj-ui/src/tabulator.css)  */
    function row_formatter(row)
    {
        let n = row.getData();
        row.getElement().classList.toggle("yui-row-active", is_selected_node(gobj, n));
    }

    let settings = {
        ...yui_tabulator_lang(t),   /*  Tabulator's OWN chrome, in our language  */
        /*
         *  The row's own identity, not one of the two addressing keys:
         *  `uuid` was the index and six machines of one cloned fleet
         *  share theirs, so the table was told they were the same row.
         */
        index:       "id",
        layout:      "fitDataFill",
        maxHeight:   "100%",
        placeholder: t("no nodes"),
        /*  Column widths are the operator's: a uuid column and a host
         *  column want very different room, and which of the two is
         *  being read changes with the fleet in front of them.  */
        columnDefaults: {headerHozAlign: "left", resizable: true},
        /*  The standard table: a filter on every column of data, the
         *  paginator always, every node loaded.  */
        ...yui_table_paging({persist_id: TABLE_ID}),
        columns:     yui_table_filters(make_columns(gobj)),
        /*  Default order: by host, alphabetically -- a list of nodes is
         *  looked through by NAME. The version still sorts from its
         *  header, numerically (version_cmp).  */
        initialSort: [{column: "host", dir: "asc"}],
        rowFormatter: row_formatter
    };

    let table = new Tabulator(`#${priv.table_id}`, settings);
    yui_table_wire(table, t, {persist_id: TABLE_ID});
    table._ready = false;
    table.on("tableBuilt", function() {
        table._ready = true;
        if(table._pendingData !== undefined) {
            table.setData(table._pendingData);
            delete table._pendingData;
        }
    });
    gobj_write_attr(gobj, "tabulator", table);
}

/***************************************************************
 *  Push the current node list into the table and refresh the
 *  connected / disconnected state.
 ***************************************************************/
function update_table(gobj)
{
    let nodes = gobj_read_attr(gobj, "nodes");
    if(!Array.isArray(nodes)) {
        nodes = [];
    }

    let table = gobj_read_attr(gobj, "tabulator");
    if(table) {
        if(table._ready) {
            table.replaceData(nodes);
        } else {
            table._pendingData = nodes;
        }
    }
    render_state(gobj);
}

/***************************************************************
 *  Is every node of the list open in this workspace?
 ***************************************************************/
function all_nodes_selected(gobj)
{
    let config = gobj_read_attr(gobj, "config_svc");
    let ws = gobj_read_attr(gobj, "workspace");
    let nodes = gobj_read_attr(gobj, "nodes") || [];
    let sel = config ? agent_config_get_selected_nodes(config, ws).length : 0;
    return nodes.length > 0 && sel >= nodes.length;
}

/***************************************************************
 *  Move the active highlight without reloading the data (the
 *  selection changed, not the list): the class of each row, its
 *  checkbox, and the bold of the key it is open by, changed IN PLACE.
 *  Up to gui_agent 1.5.9 every row was formatted again (row.reformat(),
 *  ~125 cells per change): the button that the operator pressed with
 *  Enter or Space was replaced under the focus, and the focus fell to
 *  the page. A row not drawn yet has no cells: its formatters read
 *  the selection when it is drawn.
 ***************************************************************/
function refresh_active(gobj)
{
    let table = gobj_read_attr(gobj, "tabulator");
    if(!table || !table._ready) {
        return;
    }
    for(let row of table.getRows()) {
        let $row = row.getElement();
        if(!$row) {
            continue;
        }
        let n = row.getData();
        let key = selected_key(gobj, n);
        $row.classList.toggle("yui-row-active", !!key);
        let $sel = $row.querySelector(".NODES_SEL");
        if($sel) {
            $sel.checked = !!key;
        }
        let $host = $row.querySelector(".NODES_HOST");
        if($host) {
            $host.classList.toggle("has-text-weight-bold", !!key && key === n.host);
        }
        let $uuid = $row.querySelector(".NODES_UUID");
        if($uuid) {
            $uuid.classList.toggle("has-text-weight-bold", !!key && key === n.uuid);
        }
    }
    let $c = gobj_read_attr(gobj, "$container");
    let $all = $c ? $c.querySelector(".NODES_SEL_ALL") : null;
    if($all) {
        $all.checked = all_nodes_selected(gobj);
    }
}

/***************************************************************
 *  Toggle table/toolbar vs the not-connected notice.
 ***************************************************************/
function render_state(gobj)
{
    let priv = gobj.priv;
    let link = gobj_read_attr(gobj, "link_svc");
    let connected = !!(link && agent_link_is_connected(link));

    priv.$toolbar.style.display = connected ? "" : "none";
    priv.$tablewrap.style.display = connected ? "" : "none";
    priv.$notif.style.display = connected ? "none" : "";
}

/***************************************************************
 *  Apply the live search across host / role / version / uuid.
 ***************************************************************/
function apply_filter(gobj)
{
    let priv = gobj.priv;
    let table = gobj_read_attr(gobj, "tabulator");
    if(!table) {
        return;
    }
    let term = String(priv.$input.value || "").trim().toLowerCase();
    if(term) {
        table.setFilter((data) => {
            return ["host", "role", "version", "uuid"].some((k) => {
                return String(data[k] || "").toLowerCase().includes(term);
            });
        });
    } else {
        table.clearFilter();
    }
}

/***************************************************************
 *  The row of the table whose identity (node_row_key) is `id`.
 ***************************************************************/
function row_of(gobj, id)
{
    let nodes = gobj_read_attr(gobj, "nodes") || [];
    return nodes.find((n) => n.id === id) || null;
}

/***************************************************************
 *  Ask the control center for the cards of its nodes
 *  (`list-agents expand=1`), to show the one of row `n`. Tagged, so
 *  that this view takes the answer and no panel takes it for the
 *  node list.
 ***************************************************************/
function request_node_record(gobj, n)
{
    let link = gobj_read_attr(gobj, "link_svc");
    if(!link || !agent_link_is_connected(link)) {
        log_warning(`${gobj_short_name(gobj)}: no link to the control center: no record of '${n.id}'`);
        return -1;
    }
    let kw_send = {expand: 1};
    msg_iev_write_key(kw_send, "console_purpose", RECORD_PURPOSE);
    msg_iev_write_key(kw_send, "console_workspace", gobj_read_attr(gobj, "workspace"));
    msg_iev_write_key(kw_send, "console_record", n.id);
    agent_link_command(link, "list-agents", kw_send);
    return 0;
}

/***************************************************************
 *  The cards of `list-agents expand=1` that are row `n`: the same
 *  uuid (`id`), role, version and hostname (`yuno_name`). More than one
 *  only when twins share all four.
 ***************************************************************/
function cards_of_node(cards, n)
{
    if(!Array.isArray(cards)) {
        return [];
    }
    return cards.filter((c) => {
        return c && typeof c === "object" &&
            (c.id || "") === n.uuid &&
            (c.yuno_role || "") === n.role &&
            (c.yuno_version || "") === n.version &&
            (c.yuno_name || "") === n.host;
    });
}

/***************************************************************
 *  A card without the keys of its transport (`__md_iev__`, any key
 *  that starts with "__"): what the node is, not how it came.
 ***************************************************************/
function card_record(card)
{
    let record = {};
    for(let k of Object.keys(card)) {
        if(!k.startsWith("__")) {
            record[k] = card[k];
        }
    }
    return record;
}

/***************************************************************
 *  The answer to request_node_record(): show the card of the row in
 *  a dialog, as indented json.
 ***************************************************************/
function node_record_answered(gobj, kw)
{
    let shell = yui_shell_of(gobj);
    if(!shell) {
        log_error(`${gobj_short_name(gobj)}: no shell to show a node record`);
        return -1;
    }
    let id = msg_iev_read_key(kw, "console_record") || "";
    if(typeof kw.result === "number" && kw.result < 0) {
        log_warning(`${gobj_short_name(gobj)}: no record of '${id}': ${kw.comment || "list-agents refused"}`);
        yui_shell_show_warning(shell, "node record not listed");
        return -1;
    }
    let n = row_of(gobj, id);
    let matches = n ? cards_of_node(kw.data, n) : [];
    if(matches.length === 0) {
        log_warning(`${gobj_short_name(gobj)}: the control center lists no card of '${id}'`);
        yui_shell_show_warning(shell, "node record not listed");
        return -1;
    }
    let value = (matches.length === 1)? card_record(matches[0]) : matches.map(card_record);
    let $content = createElement2(
        ["div", {class: "NODES_RECORD box"}, [
            ["pre", {class: "NODES_RECORD_JSON is-size-7", style: "white-space:pre-wrap;"},
                JSON.stringify(value, null, 4)]
        ]]
    );
    yui_shell_show_modal(shell, $content, {
        dialog: true, wide: true, logical_class: "NODES_RECORD_DIALOG",
        title: "node record", title_prefix: n.host || n.uuid || "", t: t
    });
    return 0;
}




                    /***************************
                     *      Actions
                     ***************************/




/***************************************************************
 *  A click on the host or the uuid of a row: open (or close) the node
 *  addressed by that key.
 ***************************************************************/
function ac_open_node(gobj, event, kw, src)
{
    let n = row_of(gobj, kw.row);
    if(!n) {
        log_error(`${gobj_short_name(gobj)}: no node row '${kw.row}'`);
        return -1;
    }
    toggle_node_by(gobj, n, (kw.by === "uuid")? (n.uuid || "") : (n.host || ""));
    return 0;
}

/***************************************************************
 *  The checkbox of a row. Unchecking closes the tab that IS open,
 *  whichever key opened it; checking opens the default one (hostname,
 *  else uuid). Toggling by the default alone would answer a
 *  uuid-opened tab by opening a SECOND one next to it.
 ***************************************************************/
function ac_toggle_node(gobj, event, kw, src)
{
    let n = row_of(gobj, kw.row);
    if(!n) {
        log_error(`${gobj_short_name(gobj)}: no node row '${kw.row}'`);
        return -1;
    }
    toggle_node_by(gobj, n, selected_key(gobj, n) || node_id(n));
    return 0;
}

/***************************************************************
 *  The checkbox of the header: select every node, or clear them all
 *  when all are selected.
 ***************************************************************/
function ac_toggle_all_nodes(gobj, event, kw, src)
{
    let config = gobj_read_attr(gobj, "config_svc");
    let ws = gobj_read_attr(gobj, "workspace");
    if(!config) {
        log_error(`${gobj_short_name(gobj)}: no agent_config service`);
        return -1;
    }
    let nodes = gobj_read_attr(gobj, "nodes") || [];
    let cur = agent_config_get_selected_nodes(config, ws).length;
    if(nodes.length > 0 && cur >= nodes.length) {
        agent_config_set_selected_nodes(config, ws, []);
    } else {
        agent_config_set_selected_nodes(config, ws, nodes.map((n) => {
            let id = node_id(n);
            return {id: id, host: n.host || id};
        }));
    }
    return 0;
}

/***************************************************************
 *  A click on the role or the version of a row: show its record.
 ***************************************************************/
function ac_show_node_record(gobj, event, kw, src)
{
    let n = row_of(gobj, kw.row);
    if(!n) {
        log_error(`${gobj_short_name(gobj)}: no node row '${kw.row}'`);
        return -1;
    }
    return request_node_record(gobj, n);
}

/***************************************************************
 *  Ask the control center for the list again.
 ***************************************************************/
function ac_refresh(gobj, event, kw, src)
{
    request_agents(gobj);
    return 0;
}

/***************************************************************
 *  Hand the list over as JSON: the checked rows if any are
 *  checked, otherwise everything the current search leaves on
 *  screen. What you see is what you get.
 ***************************************************************/
function ac_copy_json(gobj, event, kw, src)
{
    let tabulator = gobj_read_attr(gobj, "tabulator");

    let priv = gobj.priv;

    yui_copy_table_json(tabulator).then(function(copied) {
        if(gobj_is_destroying(gobj)) {
            return;     /*  the page left while the browser copied  */
        }
        if(!copied) {
            log_error(`${gobj_short_name(gobj)}: nothing copied to the clipboard`);
            return;
        }
        /*  Say it happened: the clipboard gives no sign of its own.
         *  Going back is EV_TIMEOUT, an FSM transition, not a hidden
         *  setTimeout.  */
        yui_button_mark_done(priv.$copy, t("copied"));
        set_timeout(priv.gobj_timer, 1200);
    });

    return 0;
}

/***************************************************************
 *  The "copied" mark has had its moment.
 ***************************************************************/
function ac_timeout(gobj, event, kw, src)
{
    yui_button_unmark(gobj.priv.$copy);
    return 0;
}

/***************************************************************
 *  Selection changed (here or from a closed Console tab) — move
 *  the row highlight + checkboxes without reloading the list.
 ***************************************************************/
function ac_selected_nodes_changed(gobj, event, kw, src)
{
    /*  Only react to our own workspace's selection (the config service
     *  is shared by every workspace's picker).  */
    let ws = gobj_read_attr(gobj, "workspace");
    if(kw && kw.workspace && kw.workspace !== ws) {
        return 0;
    }
    refresh_active(gobj);
    return 0;
}

/***************************************************************
 *  Link in session — fetch the node list.
 ***************************************************************/
function ac_on_open(gobj, event, kw, src)
{
    request_agents(gobj);
    return 0;
}

function ac_on_close(gobj, event, kw, src)
{
    render_state(gobj);
    return 0;
}

/***************************************************************
 *  Command answer — only handle our own list-agents result.
 ***************************************************************/
function ac_mt_command_answer(gobj, event, kw, src)
{
    let purpose = msg_iev_read_key(kw, "console_purpose");
    if(purpose === RECORD_PURPOSE) {
        if(msg_iev_read_key(kw, "console_workspace") === gobj_read_attr(gobj, "workspace") &&
                agent_link_answer_is_cc_own(gobj_read_attr(gobj, "link_svc"), kw, gobj)) {
            node_record_answered(gobj, kw);
        }
        return 0;   /*  a record: never the node list  */
    }
    if(purpose) {
        return 0;   /*  another panel's tagged fetch  */
    }

    let command = answered_command(kw);
    if(command !== "list-agents") {
        return 0;   /*  belongs to another panel  */
    }
    /*  The list is the control center's own: an answer of a node to a
     *  command `list-agents` typed in a console is not (the link says
     *  the drop).  */
    if(!agent_link_answer_is_cc_own(gobj_read_attr(gobj, "link_svc"), kw, gobj)) {
        return 0;
    }

    let data = kw.data;
    let nodes = [];
    if(Array.isArray(data)) {
        for(let line of data) {
            let n = parse_agent_line(line);
            /*  Drop nodes that can't serve this workspace (e.g. agents
             *  below 7.7.0 for Commands/Statistics): they wouldn't answer,
             *  so they must not appear as selectable here.  */
            if(node_meets_min_version(gobj, n)) {
                n.id = node_row_key(n);
                nodes.push(n);
            }
        }
    }
    gobj_write_attr(gobj, "nodes", nodes);
    update_table(gobj);
    return 0;
}





/***************************************************************
 *  The language changed (the shell publishes it).
 *
 *  refresh_language() reaches every node that CARRIES its key; a Tabulator
 *  does not: its column headers, its paginator, its placeholder and whatever
 *  its formatters paint come from t() at RENDER time and are drawn ONCE. Hand
 *  the table the new language and rebuild its columns.
 ***************************************************************/
function ac_language_changed(gobj, event, kw, src)
{
    let table = gobj_read_attr(gobj, "tabulator");
    if(!table) {
        return 0;
    }
    yui_tabulator_relocalize(table, t);
    try {
        table.options.placeholder = t("no nodes");
        table.setColumns(yui_table_filters(make_columns(gobj)));
    } catch(e) {
        log_error(`${gobj_short_name(gobj)}: cannot re-render the table: ${e}`);
        return -1;
    }
    let $c = gobj_read_attr(gobj, "$container");
    if($c) {
        refresh_language($c, t);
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
    const states = [
        ["ST_IDLE", [
            ["EV_LANGUAGE_CHANGED",     ac_language_changed,    null],
            ["EV_ON_OPEN",              ac_on_open,               null],
            ["EV_ON_CLOSE",             ac_on_close,              null],
            ["EV_MT_COMMAND_ANSWER",    ac_mt_command_answer,     null],
            ["EV_SELECTED_NODES_CHANGED", ac_selected_nodes_changed, null],
            ["EV_REFRESH",              ac_refresh,               null],
            ["EV_COPY_JSON",            ac_copy_json,             null],
            ["EV_OPEN_NODE",            ac_open_node,             null],
            ["EV_TOGGLE_NODE",          ac_toggle_node,           null],
            ["EV_TOGGLE_ALL_NODES",     ac_toggle_all_nodes,      null],
            ["EV_SHOW_NODE_RECORD",     ac_show_node_record,      null],
            ["EV_TIMEOUT",              ac_timeout,               null]
        ]]
    ];

    /*---------------------------------------------*
     *          Events
     *---------------------------------------------*/
    const event_types = [
        ["EV_LANGUAGE_CHANGED",     0],
        ["EV_ON_OPEN",              0],
        ["EV_ON_CLOSE",             0],
        ["EV_MT_COMMAND_ANSWER",    0],
        ["EV_SELECTED_NODES_CHANGED", 0],
        ["EV_REFRESH",              0],
        ["EV_COPY_JSON",            0],
        ["EV_OPEN_NODE",            0],
        ["EV_TOGGLE_NODE",          0],
        ["EV_TOGGLE_ALL_NODES",     0],
        ["EV_SHOW_NODE_RECORD",     0],
        ["EV_TIMEOUT",              0]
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
function register_c_nodes()
{
    return create_gclass(GCLASS_NAME);
}

export {register_c_nodes};
