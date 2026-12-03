/***********************************************************************
 *          c_nodes.wiring.test.js
 *
 *      The node picker (C_NODES) driven through its FSM: the table of
 *      the nodes of the control center, its clicks, and the record of a
 *      node. The link, the shell and the table are doubles; the config
 *      service is the real C_AGENT_CONFIG. What is asserted is what the
 *      view SENDS, what each answer does to the table, and the dialog of
 *      a record.
 *
 *          Copyright (c) 2026, ArtGins.
 *          All Rights Reserved.
 ***********************************************************************/
import {describe, test, expect, beforeAll, beforeEach, vi} from "vitest";
import {install_dom_double} from "../test/dom_double.js";
import {NODE_STACKS, with_node_stack} from "../test/node_stacks.js";

install_dom_double();

/*  yui_toolbar() watches its width with a ResizeObserver: the document
 *  double has none.  */
if(typeof globalThis.ResizeObserver === "undefined") {
    globalThis.ResizeObserver = class {
        observe() {
        }
        unobserve() {
        }
        disconnect() {
        }
    };
}

const modals = [];
const warnings_shown = [];
vi.mock("@yuneta/gobj-ui/src/shell_modals.js", () => ({
    yui_shell_show_modal: (shell, $content, opts) => {
        const modal = {$content, opts, closed: false};
        modals.push(modal);
        return {close() {
            modal.closed = true;
        }};
    },
    yui_shell_show_warning: (shell, message) => {
        warnings_shown.push(message);
    },
}));

const test_shell = {shell: null};
vi.mock("@yuneta/gobj-ui/src/c_yui_shell.js", () => ({
    yui_shell_of: () => test_shell.shell,
}));

vi.mock("@yuneta/gobj-ui/src/yui_tabulator_i18n.js", () => ({
    yui_tabulator_lang: () => ({}),
    yui_tabulator_relocalize: () => {},
    /*  read by yui_table_standard.js, the standard table  */
    yui_tabulator_name_filters: () => {},
}));

vi.mock("@yuneta/gobj-ui/src/yui_inputs.js", () => ({
    attach_clear: () => {},
}));

vi.mock("tabulator-tables", () => ({
    TabulatorFull: class {
        constructor(el, options) {
            this.options = options;
            this.data = [];
        }
        on(ev, fn) {
            if(ev === "tableBuilt") {
                fn();
            }
        }
        setData(d) {
            this.data = d;
        }
        replaceData(d) {
            this.data = d;
        }
        getRows() {
            return this.rows || [];
        }
        setFilter() {}
        clearFilter() {}
        setColumns() {}
        destroy() {}
    }
}));

const {
    SDATA, SDATA_END, data_type_t, event_flag_t,
    gclass_create,
    gobj_start_up, gobj_create_yuno, gobj_create, gobj_create_service,
    gobj_start, gobj_stop, gobj_send_event, gobj_change_state,
    gobj_read_attr,
    set_log_callback,
    register_c_timer,
} = await import("@yuneta/gobj-js");
const {register_c_agent_config, agent_config_is_node_selected} = await import("./c_agent_config.js");
const {register_c_nodes} = await import("./c_nodes.js");
const {register_c_stats_nodes} = await import("./c_stats_nodes.js");

const logged = [];
const sent = [];

function iev_command_parser(gobj, command, kw, src)
{
    sent.push({command, kw});
    return null;
}

let host = null;
let link = null;
let config = null;
let view = null;
let n_views = 0;

const LINES = [
    "UUID:uuid-a (yuneta_agent, 7.32.12) HOSTNAME:'node-a'",
    "UUID:uuid-b (yuneta_agent, 7.32.9) HOSTNAME:'node-b'"
];

function card(id, name, version, extra)
{
    return Object.assign({
        id: id, yuno_role: "yuneta_agent", yuno_name: name, yuno_version: version,
        os: {id: "debian", version_id: "13"},
        __md_iev__: {ievent_gate_stack: [{host: name}]}
    }, extra || {});
}

beforeAll(async () => {
    /*  No resources: t() answers each key, which is what is asserted.  */
    const i18next = (await import("i18next")).default;
    await i18next.init({lng: "en", resources: {}});
    gobj_start_up(null, null, null, null, null, null, null);
    set_log_callback((level, msg) => {
        logged.push({level: String(level), msg: String(msg)});
    });
    register_c_timer();
    register_c_agent_config();
    register_c_nodes();
    register_c_stats_nodes();

    gclass_create("C_TEST_HOST", [], [["ST_IDLE", []]], {}, 0, [SDATA_END()], {}, 0, 0, 0, 0);
    gclass_create("C_TEST_SHELL", [["EV_LANGUAGE_CHANGED", event_flag_t.EVF_OUTPUT_EVENT]],
        [["ST_IDLE", []]], {}, 0, [SDATA_END()], {}, 0, 0, 0, 0);
    gclass_create("C_TEST_IEV", [], [["ST_SESSION", []], ["ST_DISCONNECTED", []]],
        {mt_command_parser: iev_command_parser}, 0, [SDATA_END()], {}, 0, 0, 0, 0);
    gclass_create("C_TEST_LINK", [
        ["EV_ON_OPEN",           event_flag_t.EVF_OUTPUT_EVENT],
        ["EV_ON_CLOSE",          event_flag_t.EVF_OUTPUT_EVENT],
        ["EV_MT_COMMAND_ANSWER", event_flag_t.EVF_OUTPUT_EVENT]
    ], [["ST_IDLE", []]], {}, 0,
        [SDATA(data_type_t.DTP_POINTER, "iev", 0, null, "session"), SDATA_END()], {}, 0, 0, 0, 0);

    const yuno = gobj_create_yuno("nodes_yuno", "C_TEST_HOST", {});
    gobj_start(yuno);
    const iev = gobj_create_service("iev", "C_TEST_IEV", {}, yuno);
    gobj_change_state(iev, "ST_SESSION");
    link = gobj_create_service("agent_link", "C_TEST_LINK", {iev: iev}, yuno);
    config = gobj_create_service("agent_config", "C_AGENT_CONFIG", {}, yuno);
    gobj_start(config);
    test_shell.shell = gobj_create_service("shell", "C_TEST_SHELL", {}, yuno);
    host = gobj_create("host", "C_TEST_HOST", {}, yuno);
});

beforeEach(() => {
    logged.length = 0;
    sent.length = 0;
    modals.length = 0;
    warnings_shown.length = 0;
    view = gobj_create(`nodes_${++n_views}`, "C_NODES", {workspace: "commands"}, host);
    gobj_start(view);
    answer({command: "list-agents", data: LINES});
    sent.length = 0;
});

/*  An answer of the control center, as the link re-publishes it.  */
function answer({command, data, md = {}, result = 0, comment = ""})
{
    gobj_send_event(view, "EV_MT_COMMAND_ANSWER", {
        result: result, comment: comment, data: data,
        __md_iev__: Object.assign({}, md, {command_stack: [{command: command, kw: {}}]})
    }, link);
}

function rows()
{
    return gobj_read_attr(view, "nodes");
}

function column(field)
{
    return gobj_read_attr(view, "tabulator").options.columns.find((c) => c.field === field);
}

function fake_cell(n, field)
{
    return {getData: () => n, getValue: () => n[field]};
}

function errors()
{
    return logged.filter((l) => l.level === "error").map((l) => l.msg);
}

describe("the table of the nodes", () => {

    test("an untagged list-agents fills it; a tagged answer of another panel does not", () => {
        expect(rows().map((n) => n.host)).toEqual(["node-a", "node-b"]);
        answer({command: "list-agents", data: ["UUID:x (yuneta_agent, 7.32.12) HOSTNAME:'other'"],
                md: {console_purpose: "statnodes"}});
        expect(rows().map((n) => n.host)).toEqual(["node-a", "node-b"]);
    });

    test("host and uuid are links that open the node; role and version show its record", () => {
        const n = rows()[0];
        const host_html = column("host").formatter(fake_cell(n, "host"));
        const uuid_html = column("uuid").formatter(fake_cell(n, "uuid"));
        expect(host_html).toContain("NODES_OPENER has-text-link");
        expect(uuid_html).toContain("NODES_OPENER has-text-link");
        for(const field of ["role", "version"]) {
            const html = column(field).formatter(fake_cell(n, field));
            expect(html).toContain("NODES_RECORD_OPENER");
            expect(html).not.toContain("has-text-link");
        }
    });

    test("each opener is a button: a tab stop, its action as title, its value and action as name", () => {
        /*  A <button> is reached by Tab and pressed by Enter and Space,
         *  and its click is the click of the cell (cellClick, the FSM).
         *  The name keeps the VALUE: a name that said only the action
         *  would hide the host, the uuid, the role or the version from a
         *  reader. So the name has no data-i18n key (refresh_language()
         *  would put the bare action in its place); it changes language
         *  because the language action draws the columns again.  */
        const n = rows()[0];
        const openers = [
            ["host",    "open by host",     "NODES_HOST NODES_OPENER"],
            ["uuid",    "open by uuid",     "NODES_UUID NODES_OPENER"],
            ["role",    "show node record", "NODES_RECORD_OPENER"],
            ["version", "show node record", "NODES_RECORD_OPENER"],
        ];
        for(const [field, key, cls] of openers) {
            const html = column(field).formatter(fake_cell(n, field));
            expect(html).toMatch(new RegExp(`^<button type="button" class="${cls}[ "]`));
            expect(html).toContain(` title="${key}" data-i18n-title="${key}"`);
            expect(html).toContain(` aria-label="${n[field]}, ${key}"`);
            expect(html).not.toContain("data-i18n-aria-label");
            expect(html).toMatch(new RegExp(`>${n[field].replace(/\./g, "\\.")}</button>$`));
        }
    });

    test("a value that comes from the agent is escaped, in the text and in the name", () => {
        const n = Object.assign({}, rows()[0], {role: "<b>x\"y</b>"});
        const html = column("role").formatter(fake_cell(n, "role"));
        expect(html).not.toContain("<b>");
        expect(html).toContain("aria-label=\"&lt;b&gt;x&quot;y&lt;/b&gt;, show node record\"");
        expect(html).toContain(">&lt;b&gt;x&quot;y&lt;/b&gt;</button>");
    });

    test("an empty value draws no button", () => {
        const n = Object.assign({}, rows()[0], {role: "", host: "", uuid: ""});
        for(const field of ["host", "uuid", "role"]) {
            expect(column(field).formatter(fake_cell(n, field))).toBe("");
        }
    });

    test("a click on host or uuid opens the node by that key, and a second one closes it", () => {
        const n = rows()[1];
        column("uuid").cellClick(null, fake_cell(n, "uuid"));
        expect(agent_config_is_node_selected(config, "commands", "uuid-b")).toBe(true);
        expect(agent_config_is_node_selected(config, "commands", "node-b")).toBe(false);
        column("uuid").cellClick(null, fake_cell(n, "uuid"));
        expect(agent_config_is_node_selected(config, "commands", "uuid-b")).toBe(false);
        column("host").cellClick(null, fake_cell(n, "host"));
        expect(agent_config_is_node_selected(config, "commands", "node-b")).toBe(true);
        column("host").cellClick(null, fake_cell(n, "host"));
        expect(errors()).toEqual([]);
    });
});

describe("the record of a node", () => {

    test("a click on role or version asks for the cards, tagged with the workspace and the row", () => {
        const n = rows()[0];
        column("version").cellClick(null, fake_cell(n, "version"));
        const asked = sent.filter((r) => r.command === "list-agents");
        expect(asked.length).toBe(1);
        expect(asked[0].kw.expand).toBe(1);
        expect(asked[0].kw.__md_iev__).toMatchObject({
            console_purpose: "node_record", console_workspace: "commands", console_record: n.id
        });
    });

    test("the answer shows the card of the row, without its transport, and leaves the table", () => {
        const n = rows()[0];
        answer({command: "list-agents", md: {console_purpose: "node_record",
            console_workspace: "commands", console_record: n.id},
            data: [card("uuid-b", "node-b", "7.32.9"), card("uuid-a", "node-a", "7.32.12", {pid: 4321})]});
        expect(modals.length).toBe(1);
        expect(modals[0].opts).toMatchObject({title: "node record", title_prefix: "node-a", dialog: true});
        const shown = JSON.parse(modals[0].$content.textContent);
        expect(shown).toMatchObject({id: "uuid-a", yuno_name: "node-a", pid: 4321, os: {id: "debian"}});
        expect(shown.__md_iev__).toBeUndefined();
        expect(modals[0].$content.textContent).toContain('\n    "id"');
        expect(rows().map((n2) => n2.host)).toEqual(["node-a", "node-b"]);
    });

    test("the record answer of another workspace is not shown here", () => {
        const n = rows()[0];
        answer({command: "list-agents", md: {console_purpose: "node_record",
            console_workspace: "terminal", console_record: n.id},
            data: [card("uuid-a", "node-a", "7.32.12")]});
        expect(modals.length).toBe(0);
        expect(rows().length).toBe(2);
    });

    test("a row the control center no longer lists gives a warning, no dialog", () => {
        const n = rows()[1];
        answer({command: "list-agents", md: {console_purpose: "node_record",
            console_workspace: "commands", console_record: n.id},
            data: [card("uuid-a", "node-a", "7.32.12")]});
        expect(modals.length).toBe(0);
        expect(warnings_shown).toEqual(["node record not listed"]);
    });
});

/*  The answers of the control center itself have no `cc_answered_by`:
 *  it stamps everything that it relays of an agent (SDK 7.33.0+). A node
 *  answers a `list-agents` typed in a console, or with the keys of a
 *  request to it; up to gui_agent 1.5.9 its lines were the table of the
 *  nodes, its cards the record of a node, and each of its rows was asked
 *  its yunos by the tree picker.  */
describe("a list of nodes that a node gave", () => {
    const BY_A = {id: "uuid-a", host: "node-a"};
    const FORGED = [
        "UUID:uuid-x (yuneta_agent, 7.32.12) HOSTNAME:'x1'",
        "UUID:uuid-y (yuneta_agent, 7.32.12) HOSTNAME:'x2'"
    ];

    test("is not the table of the nodes", () => {
        answer({command: "list-agents", data: FORGED, md: {cc_answered_by: BY_A}});
        expect(rows().map((n) => n.host)).toEqual(["node-a", "node-b"]);
        expect(logged.filter((l) => l.level === "warning" && l.msg.includes("uuid-a")).length).toBe(1);
    });

    test("is not the record of a node", () => {
        const n = rows()[0];
        answer({command: "list-agents", md: {console_purpose: "node_record",
            console_workspace: "commands", console_record: n.id, cc_answered_by: BY_A},
            data: [card("uuid-a", "node-a", "7.32.12", {pid: 666})]});
        expect(modals.length).toBe(0);
    });

    test("is not the tree of the picker: no row of it is asked its yunos", () => {
        const picker = gobj_create(`picker_${++n_views}`, "C_STATS_NODES", {workspace: "statistics"}, host);
        gobj_start(picker);
        sent.length = 0;
        gobj_send_event(picker, "EV_MT_COMMAND_ANSWER", {
            result: 0, comment: "", data: FORGED,
            __md_iev__: {command_stack: [{command: "list-agents", kw: {}}], cc_answered_by: BY_A}
        }, link);
        expect(picker.priv.nodes).toEqual([]);
        expect(sent.filter((r) => r.command === "command-agent")).toEqual([]);
        /*  The control center's own is taken  */
        gobj_send_event(picker, "EV_MT_COMMAND_ANSWER", {
            result: 0, comment: "", data: LINES,
            __md_iev__: {command_stack: [{command: "list-agents", kw: {}}]}
        }, link);
        expect(picker.priv.nodes.map((n) => n.host)).toEqual(["node-a", "node-b"]);
        expect(sent.filter((r) => r.command === "command-agent").map((r) => r.kw.agent_id))
            .toEqual(["node-a", "node-b"]);
        gobj_stop(picker);
    });
});

/*  An answer whose command_stack a node wrote in another shape: the
 *  control center relays the agent's __md_iev__ as it is. Up to
 *  gui_agent 1.5.9 each of these panels logged an ERROR for it ("kw
 *  must be list or dict", "path MUST BE a json str").  */
describe("an answer whose stack a node wrote in another shape", () => {
    const BY_A = {id: "uuid-a", host: "node-a"};
    const FORGED = ["UUID:uuid-x (yuneta_agent, 7.32.12) HOSTNAME:'x1'"];

    function forged(panel, stack, md)
    {
        gobj_send_event(panel, "EV_MT_COMMAND_ANSWER", {
            result: 0, comment: "", data: FORGED,
            __md_iev__: with_node_stack(Object.assign({cc_answered_by: BY_A}, md || {}), stack)
        }, link);
    }

    test.each(NODE_STACKS)("is not the list of the nodes, with no ERROR: $what", ({stack}) => {
        logged.length = 0;
        forged(view, stack);
        expect(rows().map((n) => n.host)).toEqual(["node-a", "node-b"]);
        expect(errors()).toEqual([]);
    });

    test.each(NODE_STACKS)("is not the tree of the picker, with no ERROR: $what", ({stack}) => {
        const picker = gobj_create(`picker_${++n_views}`, "C_STATS_NODES", {workspace: "statistics"}, host);
        gobj_start(picker);
        logged.length = 0;
        sent.length = 0;
        forged(picker, stack);
        forged(picker, stack, {console_purpose: "statnodes"});
        expect(picker.priv.nodes).toEqual([]);
        expect(sent.filter((r) => r.command === "command-agent")).toEqual([]);
        expect(errors()).toEqual([]);
        gobj_stop(picker);
    });
});

/*  Enter or Space on the host or the uuid of a row opens the node, and the
 *  selection changes in the same turn. Up to gui_agent 1.5.9 that change
 *  formatted every row again (row.reformat()): the pressed button was
 *  replaced under the focus, and the focus fell to the page. What jsdom
 *  cannot show -- where a browser puts the focus -- is asserted as the
 *  same button still in its row.  */
describe("opening a node keeps the row it was opened from", () => {
    /*  A row as Tabulator draws it: the element, with the buttons and the
     *  checkbox that the formatters wrote.  */
    function drawn_row(n)
    {
        const $row = document.createElement("div");
        const $sel = document.createElement("input");
        $sel.classList.add("NODES_SEL");
        const $host = document.createElement("button");
        $host.classList.add("NODES_HOST");
        const $uuid = document.createElement("button");
        $uuid.classList.add("NODES_UUID");
        $row.appendChild($sel);
        $row.appendChild($host);
        $row.appendChild($uuid);
        return {
            reformats: 0,
            $row, $sel, $host, $uuid,
            getData: () => n,
            getElement: () => $row,
            reformat() {
                this.reformats++;
            }
        };
    }

    test("the class, the checkbox and the bold change in place: no row is formatted again", () => {
        const table = gobj_read_attr(view, "tabulator");
        const [a, b] = rows();
        table.rows = [drawn_row(a), drawn_row(b)];
        const [ra, rb] = table.rows;

        gobj_send_event(view, "EV_OPEN_NODE", {row: a.id, by: "host"}, view);
        expect(agent_config_is_node_selected(config, "commands", "node-a")).toBe(true);
        expect(ra.reformats + rb.reformats).toBe(0);
        expect(ra.$row.childNodes.includes(ra.$host)).toBe(true);
        expect(ra.$row.classList.contains("yui-row-active")).toBe(true);
        expect(ra.$sel.checked).toBe(true);
        expect(ra.$host.classList.contains("has-text-weight-bold")).toBe(true);
        expect(ra.$uuid.classList.contains("has-text-weight-bold")).toBe(false);
        expect(rb.$row.classList.contains("yui-row-active")).toBe(false);
        expect(rb.$sel.checked).toBe(false);

        /*  Opened by its uuid, the other row: the bold goes to the uuid  */
        gobj_send_event(view, "EV_OPEN_NODE", {row: b.id, by: "uuid"}, view);
        expect(rb.$row.classList.contains("yui-row-active")).toBe(true);
        expect(rb.$uuid.classList.contains("has-text-weight-bold")).toBe(true);
        expect(rb.$host.classList.contains("has-text-weight-bold")).toBe(false);

        /*  Closed again  */
        gobj_send_event(view, "EV_OPEN_NODE", {row: a.id, by: "host"}, view);
        expect(ra.$row.classList.contains("yui-row-active")).toBe(false);
        expect(ra.$sel.checked).toBe(false);
        expect(ra.$host.classList.contains("has-text-weight-bold")).toBe(false);
        expect(ra.reformats + rb.reformats).toBe(0);

        gobj_send_event(view, "EV_OPEN_NODE", {row: b.id, by: "uuid"}, view);
        expect(errors()).toEqual([]);
    });
});
