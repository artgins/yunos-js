/***********************************************************************
 *          c_agent_console.wiring.test.js
 *
 *      The console (C_AGENT_CONSOLE) shows a structured answer in the
 *      lazy JSON viewer (C_YUI_JSON). An answer can carry `__collapsed__`
 *      stubs: `print-tranger expanded=1` of a C_NODE or a C_TRANGER
 *      collapses every list and dict above 100 items (kw_collapse() in
 *      kwid.c). A click on a stub makes the viewer PUBLISH EV_EXPAND_PATH
 *      and show "loading" until its host answers.
 *
 *      Until gui_agent 0.22.96 the console created the viewer with no
 *      subscriber: EV_EXPAND_PATH (EVF_NO_WARN_SUBS) went to nobody, in
 *      silence, and the stub stayed on "loading" for the life of the
 *      answer -- C_YUI_JSON ignores every click on a pending path. The
 *      console now answers that it cannot, by design: the answer came
 *      whole, and a command in general has no path to re-issue.
 *
 *          Copyright (c) 2026, ArtGins.
 *          All Rights Reserved.
 ***********************************************************************/
import {describe, test, expect, beforeAll, beforeEach, vi} from "vitest";
import {install_dom_double} from "../test/dom_double.js";
import {NODE_STACKS, with_node_stack} from "../test/node_stacks.js";

install_dom_double();

/*  Tabulator does not run on the DOM double: a table answer is read from
 *  the options it was built with.  */
vi.mock("tabulator-tables", () => ({
    TabulatorFull: class {
        constructor(el, options) {
            this.options = options;
        }
        on() {}
        getSelectedRows() {
            return [];
        }
        redraw() {}
        destroy() {}
    }
}));

if(typeof globalThis.ResizeObserver === "undefined") {
    globalThis.ResizeObserver = class {
        observe() {}
        unobserve() {}
        disconnect() {}
    };
}

const {
    SDATA, SDATA_END, data_type_t, event_flag_t,
    gclass_create,
    gobj_start_up, gobj_create_yuno, gobj_create, gobj_create_service,
    gobj_start, gobj_send_event, gobj_change_state, gobj_write_attr, gobj_read_attr,
    register_c_timer,
    set_log_callback,
} = await import("@yuneta/gobj-js");
const {register_c_yui_json} = await import("@yuneta/gobj-ui/src/c_yui_json.js");
const {register_c_agent_link} = await import("./c_agent_link.js");
const {register_c_agent_console} = await import("./c_agent_console.js");

const NODE = "node_1";
const logged = [];
const sent = [];

function iev_command_parser(gobj, command, kw, src)
{
    sent.push({command, kw});
    return null;
}

let yuno = null;
let link = null;
let host = null;

beforeAll(async () => {
    const i18next = (await import("i18next")).default;
    await i18next.init({lng: "en", resources: {}});
    gobj_start_up(null, null, null, null, null, null, null);
    set_log_callback((level, msg) => {
        logged.push({level: String(level), msg: String(msg)});
    });
    register_c_timer();
    register_c_yui_json();
    register_c_agent_link();
    register_c_agent_console();

    gclass_create("C_TEST_HOST", [], [["ST_IDLE", []]], {}, 0, [SDATA_END()], {}, 0, 0, 0, 0);
    gclass_create("C_TEST_IEV", [], [["ST_SESSION", []], ["ST_DISCONNECTED", []]],
        {mt_command_parser: iev_command_parser}, 0, [SDATA_END()], {}, 0, 0, 0, 0);
    gclass_create(
        "C_TEST_CONFIG",
        [],
        [["ST_IDLE", []]],
        {}, 0,
        [
            SDATA(data_type_t.DTP_STRING, "display_mode", 0, "table", ""),
            SDATA(data_type_t.DTP_LIST,   "cmd_history",  0, "[]",    ""),
            SDATA(data_type_t.DTP_DICT,   "shortkeys",    0, "{}",    ""),
            SDATA_END()
        ],
        {}, 0, 0, 0, 0
    );

    yuno = gobj_create_yuno("console_yuno", "C_TEST_HOST", {});
    gobj_start(yuno);
    const iev = gobj_create_service("iev", "C_TEST_IEV", {}, yuno);
    gobj_change_state(iev, "ST_SESSION");
    /*  The real link, not started: no transport of its own, the test's.  */
    link = gobj_create_service("agent_link", "C_AGENT_LINK", {}, yuno);
    gobj_write_attr(link, "iev", iev);
    gobj_create_service("agent_config", "C_TEST_CONFIG", {}, yuno);
    host = gobj_create("host", "C_TEST_HOST", {}, yuno);
});

beforeEach(() => {
    logged.length = 0;
    sent.length = 0;
});

function errors()
{
    return logged.filter((l) => l.level === "error").map((l) => l.msg);
}

function warnings()
{
    return logged.filter((l) => l.level === "warning").map((l) => l.msg);
}

/*  The answer of a typed command, the way the link re-publishes it.  */
function answer(console_gobj, data)
{
    gobj_send_event(console_gobj, "EV_MT_COMMAND_ANSWER", {
        result: 0,
        comment: "",
        data: data,
        __md_iev__: {
            console_node: NODE,
            console_seq: String(console_gobj.priv.req_seq),
            command_stack: [{command: "print-tranger", kw: {}}]
        }
    }, link);
}

describe("a console answer that carries __collapsed__ stubs", () => {

    test("a click on a stub is answered: it cannot be loaded here, by design", () => {
        const con = gobj_create("con1", "C_AGENT_CONSOLE", {node: NODE}, host);
        gobj_start(con);
        logged.length = 0;
        sent.length = 0;    /*  the help cache its start asks for  */

        /*  What `print-tranger expanded=1` answers for a big topic.  */
        answer(con, {topics: {users: {__collapsed__: {path: "topics`users", size: 250}}}});
        const viewer = con.priv.json_view;
        expect(viewer).toBeTruthy();

        gobj_send_event(viewer, "EV_EXPAND_COLLAPSED", {path: "topics`users", size: 250}, viewer);

        expect(viewer.priv.pending.has("topics`users")).toBe(false);
        expect(viewer.priv.errors.get("topics`users")).toEqual(
            {error: "this part cannot be loaded here", is_key: true});
        expect(errors()).toEqual([]);
        expect(warnings()).toEqual([
            "C_YUI_JSON: subtree not loaded at 'topics`users': this part cannot be loaded here"
        ]);
        /*  Nothing is asked of the agent for it.  */
        expect(sent).toEqual([]);
    });

    test("a new answer replaces the viewer, and its stubs are answered too", () => {
        const con = gobj_create("con2", "C_AGENT_CONSOLE", {node: NODE}, host);
        gobj_start(con);
        answer(con, {a: [{__collapsed__: {path: "a", size: 101}}]});
        answer(con, {b: [{__collapsed__: {path: "b", size: 101}}]});
        logged.length = 0;

        const viewer = con.priv.json_view;
        gobj_send_event(viewer, "EV_EXPAND_COLLAPSED", {path: "b", size: 101}, viewer);
        expect(viewer.priv.pending.has("b")).toBe(false);
        expect(errors()).toEqual([]);
    });
});

/*  An answer that crosses the shared link for somebody else: C_APP's
 *  `my-permissions` (on each session open and each EV_PERMISSIONS_CHANGED),
 *  the fetches of another tab of the same node (Files). None carries the
 *  console's markers; until gui_agent 1.1.7 every open console painted them
 *  as the answer to its own command.  */
describe("an answer the console did not ask for", () => {
    function foreign(console_gobj, command, md)
    {
        gobj_send_event(console_gobj, "EV_MT_COMMAND_ANSWER", {
            result: 0,
            comment: "",
            data: {"command-agent": {parameters: {}}},
            __md_iev__: Object.assign({command_stack: [{command: command, kw: {}}]}, md || {})
        }, link);
    }

    test("C_APP's my-permissions is not painted", () => {
        const con = gobj_create("con3", "C_AGENT_CONSOLE", {node: NODE}, host);
        gobj_start(con);
        foreign(con, "my-permissions");
        expect(con.priv.json_view).toBeFalsy();
        expect(con.priv.$data.childNodes.length).toBe(0);
    });

    test("a fetch of the Files tab of the same node is not painted", () => {
        const con = gobj_create("con4", "C_AGENT_CONSOLE", {node: NODE}, host);
        gobj_start(con);
        foreign(con, "list-directory", {console_purpose: "files", console_node: NODE});
        expect(con.priv.json_view).toBeFalsy();
        expect(con.priv.$data.childNodes.length).toBe(0);
    });

    test("the answer to its own command still is", () => {
        const con = gobj_create("con5", "C_AGENT_CONSOLE", {node: NODE}, host);
        gobj_start(con);
        gobj_send_event(con, "EV_MT_COMMAND_ANSWER", {
            result: 0,
            comment: "",
            data: {a: 1},
            __md_iev__: {
                console_node: NODE,
                console_seq: String(con.priv.req_seq),
                command_stack: [{command: "list-yunos", kw: {}}]
            }
        }, link);
        expect(con.priv.json_view).toBeTruthy();
    });
});

/*  An answer whose command_stack a node wrote in another shape: the
 *  control center relays the agent's __md_iev__ as it is. Up to
 *  gui_agent 1.5.9 every open console logged an ERROR for each one ("kw
 *  must be list or dict", "path MUST BE a json str"), its own or not.  */
describe("an answer whose stack a node wrote in another shape", () => {
    let n_cons = 0;

    test.each(NODE_STACKS)("another panel's is not painted, with no ERROR: $what", ({stack}) => {
        const con = gobj_create(`con_stack_${++n_cons}`, "C_AGENT_CONSOLE", {node: NODE}, host);
        gobj_start(con);
        logged.length = 0;
        gobj_send_event(con, "EV_MT_COMMAND_ANSWER", {
            result: 0, comment: "", data: {a: 1},
            __md_iev__: with_node_stack({}, stack)
        }, link);
        expect(con.priv.json_view).toBeFalsy();
        expect(errors()).toEqual([]);
    });

    test.each(NODE_STACKS)("the answer to its own command is painted, with no ERROR: $what", ({stack}) => {
        const con = gobj_create(`con_stack_${++n_cons}`, "C_AGENT_CONSOLE", {node: NODE}, host);
        gobj_start(con);
        logged.length = 0;
        gobj_send_event(con, "EV_MT_COMMAND_ANSWER", {
            result: 0, comment: "", data: {a: 1},
            __md_iev__: with_node_stack({console_node: NODE, console_seq: String(con.priv.req_seq)}, stack)
        }, link);
        expect(con.priv.json_view).toBeTruthy();
        expect(errors()).toEqual([]);
    });
});

/*  A moment in seconds is painted as a date: a column of type `time` (the
 *  table schema of the control center's list-nodes) or one flagged `time`
 *  (the cols of a treedb topic, type integer). Until gui_agent 1.4.6 both
 *  were painted as the number.  */
describe("a table answer with a time column", () => {
    test("its cells are dates, and 0 is no date", () => {
        const con = gobj_create("con6", "C_AGENT_CONSOLE", {node: NODE}, host);
        gobj_start(con);
        gobj_send_event(con, "EV_MT_COMMAND_ANSWER", {
            result: 0,
            comment: "",
            schema: [
                {id: "id",         header: "Node",      type: "string",  fillspace: 38},
                {id: "last_seen",  header: "Last Seen", type: "time",    fillspace: 24},
                {id: "decided_at", header: "Decided",   type: "integer", fillspace: 10, flag: ["time", "persistent"]},
                {id: "knocks",     header: "Knocks",    type: "integer", fillspace: 8}
            ],
            data: [{id: "n1", last_seen: 1794952462, decided_at: 0, knocks: 3}],
            __md_iev__: {
                console_node: NODE,
                console_seq: String(con.priv.req_seq),
                command_stack: [{command: "list-nodes", kw: {}}]
            }
        }, link);
        const cols = con.priv.tabulator.options.columns;
        const fmt = (field, v) => cols.find((c) => c.field === field).formatter({getValue: () => v});

        expect(fmt("last_seen", 1794952462)).toMatch(/CONSOLE_TIME.*2026/);
        expect(fmt("last_seen", 1794952462)).not.toMatch(/1794952462/);
        expect(fmt("decided_at", 1794952462)).toMatch(/2026/);
        expect(fmt("decided_at", 0)).toBe("");
        expect(fmt("knocks", 3)).toBe("3");
        expect(errors()).toEqual([]);
    });
});

/*  Every column of a table answer has a filter box in its header (gui_agent
 *  1.4.7): a boolean a three-state tick, anything else a text the cell must
 *  contain as it is SHOWN, case ignored -- a date as written, an object as
 *  its json.  */
describe("a table answer has a filter per column", () => {
    test("text, date and boolean columns filter on what they show", () => {
        const con = gobj_create("con7", "C_AGENT_CONSOLE", {node: NODE}, host);
        gobj_start(con);
        gobj_send_event(con, "EV_MT_COMMAND_ANSWER", {
            result: 0,
            comment: "",
            schema: [
                {id: "id",         header: "Node",      type: "string",  fillspace: 38},
                {id: "hostname",   header: "Hostname",  type: "string",  fillspace: 24},
                {id: "connected",  header: "Connected", type: "boolean", fillspace: 9},
                {id: "last_seen",  header: "Last Seen", type: "time",    fillspace: 24},
                {id: "extra",      header: "Extra",     type: "json",    fillspace: 10}
            ],
            data: [{id: "n1", hostname: "Box-B2", connected: true,
                    last_seen: 1794952462, extra: {os: "Ubuntu"}}],
            __md_iev__: {
                console_node: NODE,
                console_seq: String(con.priv.req_seq),
                command_stack: [{command: "list-nodes", kw: {}}]
            }
        }, link);
        const cols = con.priv.tabulator.options.columns;
        const col = (field) => cols.find((c) => c.field === field);
        const match = (field, term, v) => col(field).headerFilterFunc(
            term, v, {}, col(field).headerFilterFuncParams || {}
        );

        expect(col("hostname").headerFilter).toBe("input");
        expect(match("hostname", "b2", "Box-B2")).toBe(true);
        expect(match("hostname", "a1", "Box-B2")).toBe(false);
        expect(match("hostname", "", "Box-B2")).toBe(true);
        expect(match("last_seen", "2026", 1794952462)).toBe(true);
        expect(match("last_seen", "17949", 1794952462)).toBe(false);
        expect(match("extra", "ubuntu", {os: "Ubuntu"})).toBe(true);
        expect(col("connected").headerFilter).toBe("tickCross");
        expect(col("connected").headerFilterParams).toEqual({tristate: true});
        expect(errors()).toEqual([]);
    });
});

/*  Which node gave an answer: the control center (SDK 7.33.0+) writes
 *  `cc_answered_by` = {id, host} of the node that it relays the answer
 *  from, over whatever the agent wrote. The keys of the console
 *  (`console_node`, `console_seq`) come back from the agent, so a node
 *  that the client asked something can put another node's key there.
 *  Until gui_agent 1.5.9 that answer was painted in the other node's
 *  panel.  */
describe("an answer stamped by the control center", () => {
    function stamped(console_gobj, by, data)
    {
        let md = {
            console_node: NODE,
            console_seq: String(console_gobj.priv.req_seq),
            command_stack: [{command: "list-yunos", kw: {}}]
        };
        if(by) {
            md.cc_answered_by = by;
        }
        gobj_send_event(console_gobj, "EV_MT_COMMAND_ANSWER", {
            result: 0, comment: "", data: data || {a: 1}, __md_iev__: md
        }, link);
    }

    /*  The control center's dispatch answer of a request of `agent_id`
     *  (SDK 7.33.0+), as the transport hands it to the link: the link
     *  learns which node the control center sent it to.  */
    function dispatched(agent_id, uuid)
    {
        gobj_send_event(link, "EV_MT_COMMAND_ANSWER", {
            result: 0,
            comment: "Command sent to 1 nodes",
            data: {agent_id: agent_id, id: uuid, host: agent_id},
            __md_iev__: {command_stack: [{command: "command-agent", kw: {}}]}
        }, gobj_read_attr(link, "iev"));
    }

    test("an answer of another node is dropped, said once per window", () => {
        dispatched(NODE, "uuid-1");
        const con = gobj_create("con8", "C_AGENT_CONSOLE", {node: NODE}, host);
        gobj_start(con);
        logged.length = 0;
        sent.length = 0;

        stamped(con, {id: "node_9", host: NODE});
        expect(con.priv.json_view).toBeFalsy();
        expect(con.priv.$data.childNodes.length).toBe(0);
        stamped(con, {id: "node_9", host: NODE});
        expect(con.priv.$data.childNodes.length).toBe(0);

        const w = warnings();
        expect(w.length).toBe(1);
        expect(w[0]).toMatch(/node_9/);
        expect(w[0]).toMatch(/node_1/);
        expect(errors()).toEqual([]);
    });

    test("a stamp with no id names no node", () => {
        const con = gobj_create("con9", "C_AGENT_CONSOLE", {node: NODE}, host);
        gobj_start(con);
        stamped(con, {host: NODE});
        expect(con.priv.$data.childNodes.length).toBe(0);
    });

    test("an answer of its node is painted: addressed by its hostname or by its uuid", () => {
        dispatched(NODE, "uuid-1");
        dispatched("uuid-1", "uuid-1");
        const con = gobj_create("con10", "C_AGENT_CONSOLE", {node: NODE}, host);
        gobj_start(con);
        logged.length = 0;
        stamped(con, {id: "uuid-1", host: "whatever"});
        expect(con.priv.json_view).toBeTruthy();

        const con2 = gobj_create("con10b", "C_AGENT_CONSOLE", {node: "uuid-1"}, host);
        gobj_start(con2);
        gobj_send_event(con2, "EV_MT_COMMAND_ANSWER", {
            result: 0, comment: "", data: {a: 1},
            __md_iev__: {
                console_node: "uuid-1",
                console_seq: String(con2.priv.req_seq),
                command_stack: [{command: "list-yunos", kw: {}}],
                cc_answered_by: {id: "uuid-1", host: NODE}
            }
        }, link);
        expect(con2.priv.json_view).toBeTruthy();
        expect(warnings()).toEqual([]);
    });

    test("an answer with no stamp (a control center before 7.33.0) is painted as before", () => {
        const con = gobj_create("con11", "C_AGENT_CONSOLE", {node: NODE}, host);
        gobj_start(con);
        logged.length = 0;
        stamped(con, null);
        expect(con.priv.json_view).toBeTruthy();
        expect(warnings()).toEqual([]);
    });
});

/*  `stats-yuno` answers with EV_MT_STATS_ANSWER, not with
 *  EV_MT_COMMAND_ANSWER: the agent asks the yuno its stats, and relays the
 *  answer as it comes. Until gui_agent 1.9.2 the console did not subscribe
 *  to it, and its panel stayed on "running…". The frames are the ones that a
 *  control center 7.44.2 sent, handed to the real link by its transport.  */
describe("the answer of stats-yuno", () => {
    function relayed(console_gobj, seq, kw, cmd)
    {
        gobj_send_event(link, "EV_MT_STATS_ANSWER", Object.assign({
            comment: "",
            data: null,
            schema: null,
            __md_iev__: {
                display_mode: "table",
                console_node: NODE,
                console_seq: String(seq),
                __msg_type__: "__message__",
                command_stack: [{command: cmd, kw: {}}, {command: "command-agent", kw: {}}],
                stats_stack: [{stats: "", kw: {}}],
                cc_answered_by: {id: "uuid-1", host: NODE}
            }
        }, kw), gobj_read_attr(link, "iev"));
    }

    function asked(name, cmd)
    {
        gobj_send_event(link, "EV_MT_COMMAND_ANSWER", {
            result: 0,
            comment: "Command sent to 1 nodes",
            data: {agent_id: NODE, id: "uuid-1", host: NODE},
            __md_iev__: {command_stack: [{command: "command-agent", kw: {}}]}
        }, gobj_read_attr(link, "iev"));
        const con = gobj_create(name, "C_AGENT_CONSOLE", {node: NODE}, host);
        gobj_start(con);
        gobj_send_event(con, "EV_ON_OPEN", {}, link);
        con.priv.$input.value = cmd;
        gobj_send_event(con, "EV_EXEC_COMMAND", {}, con);
        logged.length = 0;
        return con;
    }

    test("it is painted in the panel that asked", () => {
        const con = asked("con_st1", "stats-yuno id=2");
        expect(sent[sent.length - 1].kw.cmd2agent).toBe("stats-yuno id=2");
        expect(con.priv.json_view).toBeFalsy();

        relayed(con, con.priv.req_seq, {result: 0, data: {Error: 0, Info: 110}}, "stats-yuno id=2");
        expect(con.priv.json_view).toBeTruthy();
        expect(con.priv.json_view.priv.root).toEqual({Error: 0, Info: 110});
        expect(errors()).toEqual([]);
        expect(warnings()).toEqual([]);
    });

    test("a failure is said", () => {
        const con = asked("con_st2", "stats-yuno id=2 service=nope");
        relayed(con, con.priv.req_seq, {result: -1, comment: "Service not found: 'nope'"},
            "stats-yuno id=2 service=nope");
        expect(con.priv.$comment.textContent).toContain("Service not found: 'nope'");
        expect(errors()).toEqual([]);
    });

    test("the late answer of an older command is not painted", () => {
        const con = asked("con_st3", "stats-yuno id=2");
        relayed(con, con.priv.req_seq - 1, {result: 0, data: {Info: 1}}, "stats-yuno id=3");
        expect(con.priv.json_view).toBeFalsy();
        expect(errors()).toEqual([]);
    });
});

/***************************************************************
 *  The answers of the agent's own requests (view-config, read-file...):
 *  each one is an event of its own, whose record brings the content that
 *  was asked. Up to gui_agent 1.9.3 the link did not take them, and the
 *  panel stayed on "running..." for ever.
 ***************************************************************/
describe("the answers of view-config, read-file and the others", () => {
    function relayed(event, seq, kw, cmd)
    {
        gobj_send_event(link, event, Object.assign({
            result: 0,
            comment: "",
            data: null,
            schema: null,
            __md_iev__: {
                display_mode: "table",
                console_node: NODE,
                console_seq: String(seq),
                __msg_type__: "__message__",
                command_stack: [{command: cmd, kw: {}}, {command: "command-agent", kw: {}}],
                cc_answered_by: {id: "uuid-1", host: NODE}
            }
        }, kw), gobj_read_attr(link, "iev"));
    }

    function asked(name, cmd)
    {
        gobj_send_event(link, "EV_MT_COMMAND_ANSWER", {
            result: 0,
            comment: "Command sent to 1 nodes",
            data: {agent_id: NODE, id: "uuid-1", host: NODE},
            __md_iev__: {command_stack: [{command: "command-agent", kw: {}}]}
        }, gobj_read_attr(link, "iev"));
        const con = gobj_create(name, "C_AGENT_CONSOLE", {node: NODE}, host);
        gobj_start(con);
        gobj_send_event(con, "EV_ON_OPEN", {}, link);
        con.priv.$input.value = cmd;
        gobj_send_event(con, "EV_EXEC_COMMAND", {}, con);
        logged.length = 0;
        return con;
    }

    function no_noise()
    {
        expect(errors()).toEqual([]);
        expect(warnings()).toEqual([]);
    }

    const CONFIG = {__version__: "3", global: {"x.y": 1}};

    test.each([
        ["view-config id=logcenter.x", "EV_VIEW_CONFIG"],
        ["view-yuno-config id=2", "EV_VIEW_YUNO_CONFIG"],
        ["edit-config id=logcenter.x", "EV_EDIT_CONFIG"],
        ["edit-yuno-config id=2", "EV_EDIT_YUNO_CONFIG"],
    ])("%s: the configuration, and not its record", (cmd, event) => {
        const con = asked(`con_rq_${event}`, cmd);
        relayed(event, con.priv.req_seq, {
            data: [{id: "logcenter.x", version: "3", zcontent: CONFIG}],
            schema: [{id: "id", header: "Id"}]
        }, cmd);
        expect(con.priv.tabulator).toBeFalsy();
        expect(con.priv.json_view.priv.root).toEqual(CONFIG);
        /*  An edit- command edits nothing here, and it is said  */
        const is_edit = /^edit-/.test(cmd);
        expect(con.priv.$comment.classList.contains("is-hidden")).toBe(!is_edit);
        expect(con.priv.$comment.classList.contains("has-text-danger")).toBe(false);
        expect(con.priv.$comment.getAttribute("data-i18n")).toBe(
            is_edit? "only to read here, edit it with ycommand" : null);
        no_noise();

        /*  The next command takes the note away  */
        con.priv.$input.value = "list-yunos";
        gobj_send_event(con, "EV_EXEC_COMMAND", {}, con);
        expect(con.priv.$comment.textContent).toBe("");
        expect(con.priv.$comment.hasAttribute("data-i18n")).toBe(false);
    });

    test("read-file: the text of the file, never markup", () => {
        const con = asked("con_rq_file", "read-file filename=/yuneta/x.txt");
        relayed("EV_READ_FILE", con.priv.req_seq,
            {data: {name: "x.txt", zcontent: "<b>one</b>\ntwo\n"}}, "read-file filename=/yuneta/x.txt");
        const $pre = con.priv.$data.querySelector(".CONSOLE_RESPONSE_TEXT");
        expect($pre.textContent).toBe("<b>one</b>\ntwo\n");
        expect($pre.querySelector("b")).toBe(null);
        no_noise();
    });

    test("read-binary-file: its base64", () => {
        const con = asked("con_rq_bin", "read-binary-file filename=/yuneta/x.bin");
        relayed("EV_READ_BINARY_FILE", con.priv.req_seq,
            {data: {name: "x.bin", content64: "AAEC"}}, "read-binary-file filename=/yuneta/x.bin");
        expect(con.priv.$data.querySelector(".CONSOLE_RESPONSE_TEXT").textContent).toBe("AAEC");
        no_noise();
    });

    test("read-json: a list is a tree, and a json null is said", () => {
        let con = asked("con_rq_json1", "read-json filename=/yuneta/x.json");
        relayed("EV_READ_JSON", con.priv.req_seq,
            {data: {name: "x.json", zcontent: [1, {a: 2}]}}, "read-json filename=/yuneta/x.json");
        expect(con.priv.json_view.priv.root).toEqual([1, {a: 2}]);

        con = asked("con_rq_json2", "read-json filename=/yuneta/x.json");
        relayed("EV_READ_JSON", con.priv.req_seq,
            {data: {name: "x.json", zcontent: null}}, "read-json filename=/yuneta/x.json");
        expect(con.priv.$data.querySelector(".CONSOLE_RESPONSE_TEXT").textContent).toBe("null");
        no_noise();
    });

    test("an empty file is said, and the panel does not stay on running", () => {
        const con = asked("con_rq_empty", "read-file filename=/yuneta/empty");
        expect(con.priv.$data.querySelector(".CONSOLE_PENDING")).toBeTruthy();
        relayed("EV_READ_FILE", con.priv.req_seq,
            {data: {name: "empty", zcontent: ""}}, "read-file filename=/yuneta/empty");
        expect(con.priv.$data.querySelector(".CONSOLE_PENDING")).toBe(null);
        expect(con.priv.$comment.getAttribute("data-i18n")).toBe("the file is empty");
        no_noise();
    });

    test("a failure is said, with no note", () => {
        const con = asked("con_rq_err", "edit-config id=nope");
        relayed("EV_EDIT_CONFIG", con.priv.req_seq,
            {result: -1, comment: "Configuration not found"}, "edit-config id=nope");
        expect(con.priv.$comment.textContent).toBe("Configuration not found");
        expect(con.priv.$comment.classList.contains("has-text-danger")).toBe(true);
        expect(con.priv.$data.querySelector(".CONSOLE_PENDING")).toBe(null);
        no_noise();
    });

    test("the late answer of an older command is not painted, nor its note", () => {
        const con = asked("con_rq_late", "list-yunos");
        relayed("EV_EDIT_CONFIG", con.priv.req_seq - 1,
            {data: [{id: "a.b", zcontent: CONFIG}]}, "edit-config id=a.b");
        expect(con.priv.json_view).toBeFalsy();
        expect(con.priv.$comment.classList.contains("is-hidden")).toBe(true);
        no_noise();
    });
});
