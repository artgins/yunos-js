/***********************************************************************
 *          c_agent_link.answered_by.wiring.test.js
 *
 *      Which node gave an answer. The control center (SDK 7.33.0+)
 *      writes `__md_iev__.cc_answered_by` = {id, host} in every answer
 *      and stream of an agent that it relays, over whatever the agent
 *      wrote. And the first answer of a request that it sends to an
 *      agent (command-agent, stats-agent, info-machine, watch-scenario:
 *      "Command sent to 1 nodes") says in its `data` where the request
 *      went: {agent_id, id, host}. A panel addresses its node by its uuid
 *      OR by its hostname (C_NODES), so the link keeps, for each
 *      agent_id, the uuid of that answer, and agent_link_answer_is_of_node()
 *      tells a panel whether the stamp is that uuid.
 *
 *      An answer with no stamp is the control center's own:
 *      agent_link_answer_is_cc_own() tells a panel that waits for one.
 *
 *      Only what the link's own transport hands it is the control
 *      center's: its answer events are public, so the transport of
 *      another link (the Monitor's direct link to an agent) delivers to
 *      "agent_link" whatever a node of it addresses there by name. Up to
 *      gui_agent 1.5.9 the link re-published it to the panels; with the
 *      stamps, an unstamped dispatch answer from there taught it a node,
 *      and an unstamped answer passed as the control center's own.
 *
 *      Until gui_agent 1.5.9 nothing looked at the stamp: a node that the
 *      client asked something could name another node in the keys that
 *      come back from it (console_node, monitor_node, a seq), and paint in
 *      that node's panel. In the unreleased work after it, the link
 *      learned the hostname of a uuid from the text lines of list-agents,
 *      where a node writes its own role: a node whose role held
 *      "HOSTNAME:'web-02'" was taken for web-02.
 *
 *          Copyright (c) 2026, ArtGins.
 *          All Rights Reserved.
 ***********************************************************************/
import {describe, test, expect, beforeAll, beforeEach} from "vitest";
import {install_dom_double} from "../test/dom_double.js";

install_dom_double();

const {
    SDATA, SDATA_END, data_type_t, event_flag_t,
    gclass_create,
    gobj_start_up, gobj_create_yuno, gobj_create_service,
    gobj_start, gobj_stop, gobj_send_event, gobj_change_state, gobj_write_attr,
    gobj_read_attr, gobj_read_pointer_attr, gobj_subscribe_event,
    set_log_callback,
} = await import("@yuneta/gobj-js");
const {
    register_c_agent_link,
    agent_link_answer_is_of_node,
    agent_link_answer_is_cc_own,
} = await import("./c_agent_link.js");

const logged = [];
const sent = [];
const heard = [];

/*  Everything the link takes from its transport and re-publishes.  */
const LINK_EVENTS = [
    "EV_ON_OPEN", "EV_ON_CLOSE", "EV_ON_OPEN_ERROR", "EV_ON_ID_NAK",
    "EV_MT_COMMAND_ANSWER", "EV_MT_STATS_ANSWER",
    "EV_TTY_OPEN", "EV_TTY_CLOSE", "EV_TTY_DATA", "EV_YUNO_STATS",
    "EV_PERMISSIONS_CHANGED", "EV_SCENARIO_RUN_ENDED"
];

function iev_command_parser(gobj, command, kw, src)
{
    sent.push({command, kw});
    return null;
}

let yuno = null;
let iev = null;
let seq = 0;

beforeAll(() => {
    gobj_start_up(null, null, null, null, null, null, null);
    set_log_callback((level, msg) => {
        logged.push({level: String(level), msg: String(msg)});
    });
    register_c_agent_link();
    gclass_create("C_TEST_HOST", [], [["ST_IDLE", []]], {}, 0, [SDATA_END()], {}, 0, 0, 0, 0);
    /*  A panel: what the link re-publishes to it is kept.  */
    gclass_create("C_TEST_PANEL", LINK_EVENTS.map((ev) => [ev, 0]),
        [["ST_IDLE", LINK_EVENTS.map((ev) => [ev, (gobj, event, kw) => {
            heard.push({event, kw});
            return 0;
        }, null])]], {}, 0, [SDATA_END()], {}, 0, 0, 0, 0);
    gclass_create("C_TEST_IEV", [], [["ST_SESSION", []], ["ST_DISCONNECTED", []]],
        {mt_command_parser: iev_command_parser}, 0, [SDATA_END()], {}, 0, 0, 0, 0);
    /*  The transport that a started link creates (open_link())  */
    gclass_create("C_IEVENT_CLI", [
        ["EV_PERMISSIONS_CHANGED", event_flag_t.EVF_OUTPUT_EVENT],
        ["EV_SCENARIO_RUN_ENDED",  event_flag_t.EVF_OUTPUT_EVENT]
    ], [["ST_SESSION", []]],
        {
            mt_create: (gobj) => {
                const subscriber = gobj_read_pointer_attr(gobj, "subscriber");
                if(subscriber) {
                    gobj_subscribe_event(gobj, null, {}, subscriber);
                }
            },
            mt_command_parser: iev_command_parser
        }, 0, [
            SDATA(data_type_t.DTP_STRING, "url", 0, "", ""),
            SDATA(data_type_t.DTP_STRING, "remote_yuno_role", 0, "", ""),
            SDATA(data_type_t.DTP_STRING, "remote_yuno_service", 0, "", ""),
            SDATA(data_type_t.DTP_STRING, "remote_yuno_name", 0, "", ""),
            SDATA(data_type_t.DTP_STRING, "jwt", 0, "", ""),
            SDATA(data_type_t.DTP_POINTER, "subscriber", 0, null, ""),
            SDATA_END()
        ], {}, 0, 0, 0, 0);

    yuno = gobj_create_yuno("link_yuno", "C_TEST_HOST", {});
    gobj_start(yuno);
    iev = gobj_create_service("iev", "C_TEST_IEV", {}, yuno);
    gobj_change_state(iev, "ST_SESSION");
});

beforeEach(() => {
    logged.length = 0;
    sent.length = 0;
    heard.length = 0;
});

/*  A new link per test: what a link knows of the nodes and its windows
 *  are its own.  */
function new_link()
{
    seq++;
    const link = gobj_create_service(`agent_link_${seq}`, "C_AGENT_LINK", {}, yuno);
    gobj_write_attr(link, "iev", iev);
    return link;
}

/*  An answer of the control center, as the link's transport hands it
 *  to the link: `command` on top of its stack.  */
function cc_answer(link, command, data, extra_md, result)
{
    gobj_send_event(link, "EV_MT_COMMAND_ANSWER", {
        result: (result === undefined) ? 0 : result,
        comment: "",
        data: data,
        __md_iev__: Object.assign({command_stack: [{command: command, kw: {}}]}, extra_md || {})
    }, gobj_read_attr(link, "iev"));
}

/*  The control center's dispatch answer: it sent the request of
 *  `agent_id` to the node `uuid`.  */
function sent_to(link, agent_id, uuid, command)
{
    cc_answer(link, command || "command-agent",
        {agent_id: agent_id, id: uuid, host: "what-the-card-says"});
}

function line(uuid, host)
{
    return `UUID:${uuid} (yuneta_agent,7.33.0),  HOSTNAME:'${host}',  OS:'Debian'`;
}

function answer(by)
{
    const md = {console_node: "web-01", command_stack: [{command: "list-yunos", kw: {}}]};
    if(by !== undefined) {
        md.cc_answered_by = by;
    }
    return {result: 0, comment: "", data: [], __md_iev__: md};
}

function warnings()
{
    return logged.filter((l) => l.level === "warning").map((l) => l.msg);
}

function errors()
{
    return logged.filter((l) => l.level === "error").map((l) => l.msg);
}

describe("agent_link_answer_is_of_node", () => {
    test("no stamp: taken, as with a control center before 7.33.0", () => {
        const link = new_link();
        sent_to(link, "web-01", "uuid-a");
        expect(agent_link_answer_is_of_node(link, answer(), "web-01", link)).toBe(true);
        expect(agent_link_answer_is_of_node(link, answer(), "uuid-b", link)).toBe(true);
        expect(warnings()).toEqual([]);
        expect(sent).toEqual([]);
    });

    test("a node addressed by its hostname: the uuid that the control center sent it to", () => {
        const link = new_link();
        sent_to(link, "web-01", "uuid-a");
        sent_to(link, "web-02", "uuid-b", "stats-agent");
        expect(agent_link_answer_is_of_node(link, answer({id: "uuid-a", host: "web-01"}), "web-01", link))
            .toBe(true);
        expect(agent_link_answer_is_of_node(link, answer({id: "uuid-b", host: "web-02"}), "web-02", link))
            .toBe(true);
        /*  The host of the stamp is what the agent says of itself: never
         *  taken.  */
        expect(agent_link_answer_is_of_node(link, answer({id: "uuid-b", host: "web-01"}), "web-01", link))
            .toBe(false);
        expect(errors()).toEqual([]);
    });

    test("a node addressed by its uuid: the dispatch answer names it so", () => {
        const link = new_link();
        sent_to(link, "uuid-a", "uuid-a", "watch-scenario");
        expect(agent_link_answer_is_of_node(link, answer({id: "uuid-a"}), "uuid-a", link)).toBe(true);
        expect(agent_link_answer_is_of_node(link, answer({id: "uuid-b"}), "uuid-a", link)).toBe(false);
        /*  A uuid that the panel names, with no request of it sent: a
         *  node whose card says that uuid is not taken on its word.  */
        expect(agent_link_answer_is_of_node(link, answer({id: "uuid-z"}), "uuid-z", link)).toBe(false);
    });

    test("a node that writes another's hostname in its role in list-agents is not taken for it", () => {
        const link = new_link();
        cc_answer(link, "list-agents", [
            line("uuid-b", "web-02"),
            "UUID:uuid-a (x HOSTNAME:'web-02',7.33.0),  HOSTNAME:'web-01',  OS:''"
        ]);
        sent_to(link, "web-02", "uuid-b");
        expect(agent_link_answer_is_of_node(link, answer({id: "uuid-a"}), "web-02", link)).toBe(false);
        expect(agent_link_answer_is_of_node(link, answer({id: "uuid-b"}), "web-02", link)).toBe(true);
    });

    test("a dispatch answer that a node gave (stamped) teaches nothing", () => {
        const link = new_link();
        sent_to(link, "web-01", "uuid-a");
        cc_answer(link, "command-agent", {agent_id: "web-01", id: "uuid-evil", host: "web-01"},
            {cc_answered_by: {id: "uuid-evil", host: "evil"}});
        expect(agent_link_answer_is_of_node(link, answer({id: "uuid-evil"}), "web-01", link)).toBe(false);
        expect(agent_link_answer_is_of_node(link, answer({id: "uuid-a"}), "web-01", link)).toBe(true);
    });

    test("only a dispatch answer that sent something teaches, and only of a dispatch command", () => {
        const link = new_link();
        cc_answer(link, "command-agent", {agent_id: "web-01", id: "uuid-a"}, {}, -1);
        cc_answer(link, "scenarios", {agent_id: "web-02", id: "uuid-b"});
        cc_answer(link, "command-agent", null);     /*  a control center before 7.33.0  */
        expect(agent_link_answer_is_of_node(link, answer({id: "uuid-a"}), "web-01", link)).toBe(false);
        expect(agent_link_answer_is_of_node(link, answer({id: "uuid-b"}), "web-02", link)).toBe(false);
        sent_to(link, "web-03", "uuid-c", "info-machine");
        expect(agent_link_answer_is_of_node(link, answer({id: "uuid-c"}), "web-03", link)).toBe(true);
    });

    test("the last dispatch of a name is the node it names: the control center moved it", () => {
        const link = new_link();
        sent_to(link, "web-01", "uuid-a");
        sent_to(link, "web-01", "uuid-b");
        expect(agent_link_answer_is_of_node(link, answer({id: "uuid-b"}), "web-01", link)).toBe(true);
        expect(agent_link_answer_is_of_node(link, answer({id: "uuid-a"}), "web-01", link)).toBe(false);
    });

    test("a stamp with no id, a null stamp, or a panel with no node, names no node", () => {
        const link = new_link();
        sent_to(link, "web-01", "uuid-a");
        expect(agent_link_answer_is_of_node(link, answer({host: "web-01"}), "web-01", link)).toBe(false);
        expect(agent_link_answer_is_of_node(link, answer(null), "web-01", link)).toBe(false);
        expect(agent_link_answer_is_of_node(link, answer({id: "uuid-a"}), "", link)).toBe(false);
        expect(agent_link_answer_is_of_node(link, answer("uuid-a"), "web-01", link)).toBe(false);
    });

    test("a node that connected after the last node list: its answer after the dispatch is taken", () => {
        const link = new_link();
        cc_answer(link, "list-agents", [line("uuid-a", "web-01")]);
        sent_to(link, "web-03", "uuid-c");
        /*  The open of a console (EV_TTY_OPEN) of the node, stamped  */
        expect(agent_link_answer_is_of_node(link, answer({id: "uuid-c"}), "web-03", link)).toBe(true);
        /*  and no node list is asked again: nothing to read there  */
        expect(sent).toEqual([]);
        expect(warnings()).toEqual([]);
    });

    test("what a link knows goes with its session: a new open starts empty", () => {
        const link = new_link();
        sent_to(link, "web-01", "uuid-a");
        expect(agent_link_answer_is_of_node(link, answer({id: "uuid-a"}), "web-01", link)).toBe(true);
        gobj_send_event(link, "EV_ON_OPEN", {}, iev);
        expect(agent_link_answer_is_of_node(link, answer({id: "uuid-a"}), "web-01", link)).toBe(false);
    });

    test("and a link stopped (a logout) forgets it", () => {
        const link = gobj_create_service(`agent_link_${++seq}`, "C_AGENT_LINK", {}, yuno);
        gobj_start(link);
        const transport = gobj_read_attr(link, "iev");
        expect(transport).toBeTruthy();
        sent_to(link, "web-01", "uuid-a");
        expect(agent_link_answer_is_of_node(link, answer({id: "uuid-a"}), "web-01", link)).toBe(true);
        gobj_stop(link);
        expect(agent_link_answer_is_of_node(link, answer({id: "uuid-a"}), "web-01", link)).toBe(false);
        expect(errors()).toEqual([]);
    });

    test("a drop is said once per window, with the count, and asks nothing", () => {
        const link = new_link();
        sent_to(link, "web-01", "uuid-a");
        sent_to(link, "web-02", "uuid-b");
        for(let i = 0; i < 5; i++) {
            expect(agent_link_answer_is_of_node(link, answer({id: "uuid-b", host: "web-02"}), "web-01", link))
                .toBe(false);
        }
        const w = warnings();
        expect(w.length).toBe(1);
        expect(w[0]).toMatch(/uuid-b/);
        expect(w[0]).toMatch(/web-01/);
        expect(w[0]).toMatch(/list-yunos/);
        expect(sent).toEqual([]);
        expect(errors()).toEqual([]);
    });
});

describe("agent_link_answer_is_cc_own", () => {
    test("no stamp: the control center's own", () => {
        const link = new_link();
        expect(agent_link_answer_is_cc_own(link, answer(), link)).toBe(true);
        expect(warnings()).toEqual([]);
    });

    test("a stamp, of any shape: a node gave it; said once per window, with the count", () => {
        const link = new_link();
        expect(agent_link_answer_is_cc_own(link, answer({id: "uuid-a", host: "web-01"}), link)).toBe(false);
        expect(agent_link_answer_is_cc_own(link, answer({}), link)).toBe(false);
        expect(agent_link_answer_is_cc_own(link, answer(null), link)).toBe(false);
        const w = warnings();
        expect(w.length).toBe(1);
        expect(w[0]).toMatch(/uuid-a/);
        expect(w[0]).toMatch(/control center/);
        expect(errors()).toEqual([]);
    });
});

describe("only what the link's own transport hands it", () => {
    /*  The transport of another link: the Monitor's direct link to an
     *  agent delivers to "agent_link" what a node of it addresses there.  */
    let other = null;

    function link_with_panel()
    {
        seq++;
        const panel = gobj_create_service(`panel_${seq}`, "C_TEST_PANEL", {}, yuno);
        const link = gobj_create_service(`agent_link_${seq}`, "C_AGENT_LINK", {subscriber: panel}, yuno);
        gobj_write_attr(link, "iev", iev);
        return link;
    }

    function dispatch_answer(link, src, agent_id, uuid)
    {
        gobj_send_event(link, "EV_MT_COMMAND_ANSWER", {
            result: 0, comment: "Command sent to 1 nodes",
            data: {agent_id: agent_id, id: uuid, host: agent_id},
            __md_iev__: {command_stack: [{command: "command-agent", kw: {}}]}
        }, src);
    }

    beforeAll(() => {
        other = gobj_create_service("monitor_iev-1", "C_TEST_IEV", {}, yuno);
    });

    test("a dispatch answer from another transport teaches nothing and reaches no panel", () => {
        const link = link_with_panel();
        dispatch_answer(link, other, "web-02", "uuid-a");
        expect(agent_link_answer_is_of_node(link, answer({id: "uuid-a"}), "web-02", link)).toBe(false);
        expect(heard).toEqual([]);
        const w = warnings().filter((m) => /not from this link's transport/.test(m));
        expect(w.length).toBe(1);
        expect(w[0]).toMatch(/EV_MT_COMMAND_ANSWER/);
        expect(w[0]).toMatch(/monitor_iev-1/);
        /*  The same from its own transport teaches, and is re-published  */
        dispatch_answer(link, iev, "web-02", "uuid-b");
        expect(agent_link_answer_is_of_node(link, answer({id: "uuid-b"}), "web-02", link)).toBe(true);
        expect(heard.map((h) => h.event)).toEqual(["EV_MT_COMMAND_ANSWER"]);
        expect(errors()).toEqual([]);
    });

    test("an answer with no stamp from another transport is not the control center's own", () => {
        const link = link_with_panel();
        const mine = {
            result: 0, comment: "", data: {"command-agent": true},
            __md_iev__: {command_stack: [{command: "my-permissions", kw: {}}]}
        };
        gobj_send_event(link, "EV_MT_COMMAND_ANSWER", mine, other);
        gobj_send_event(link, "EV_PERMISSIONS_CHANGED", {}, other);
        expect(heard).toEqual([]);
        gobj_send_event(link, "EV_MT_COMMAND_ANSWER", mine, iev);
        expect(heard.map((h) => h.event)).toEqual(["EV_MT_COMMAND_ANSWER"]);
    });

    test("every event of a transport: from another, dropped, said once per window with the count", () => {
        const link = link_with_panel();
        for(const ev of LINK_EVENTS) {
            gobj_send_event(link, ev, {}, other);
        }
        expect(heard).toEqual([]);
        expect(warnings().filter((m) => /not from this link's transport/.test(m)).length).toBe(1);
        /*  Its own transport's, all re-published  */
        for(const ev of LINK_EVENTS) {
            gobj_send_event(link, ev, {}, iev);
        }
        expect(heard.map((h) => h.event)).toEqual(LINK_EVENTS);
        expect(errors()).toEqual([]);
    });

    test("a frame of a stream of another node is dropped with a warning, never an error", () => {
        const link = link_with_panel();
        dispatch_answer(link, iev, "web-01", "uuid-a");
        const frame = {data: {}, __md_iev__: {cc_answered_by: {id: "uuid-b", host: "web-02"}}};
        expect(agent_link_answer_is_of_node(link, frame, "web-01", link)).toBe(false);
        /*  A stack of a node, of any shape  */
        const bad_stack = {data: {}, __md_iev__: {command_stack: [5], cc_answered_by: {id: "uuid-b"}}};
        expect(agent_link_answer_is_of_node(link, bad_stack, "web-01", link)).toBe(false);
        expect(agent_link_answer_is_cc_own(link, frame, link)).toBe(false);
        expect(errors()).toEqual([]);
        expect(warnings().filter((m) => /a stream/.test(m)).length).toBe(2);
    });
});
