/***********************************************************************
 *          c_agent_link.answered_by.wiring.test.js
 *
 *      Which node gave an answer. The control center (SDK 7.33.0+)
 *      writes `__md_iev__.cc_answered_by` = {id, host} in every answer
 *      and stream of an agent that it relays, over whatever the agent
 *      wrote. A panel addresses its node by its uuid OR by its hostname
 *      (C_NODES), so the link keeps the hostname -> uuid pairs of the
 *      control center's own `list-agents`, and agent_link_answer_is_of_node()
 *      tells a panel whether the stamp names its node.
 *
 *      Until gui_agent 1.5.9 nothing looked at the stamp: a node that the
 *      client asked something could name another node in the keys that
 *      come back from it (console_node, monitor_node, a seq), and paint in
 *      that node's panel.
 *
 *          Copyright (c) 2026, ArtGins.
 *          All Rights Reserved.
 ***********************************************************************/
import {describe, test, expect, beforeAll, beforeEach} from "vitest";
import {install_dom_double} from "../test/dom_double.js";

install_dom_double();

const {
    SDATA_END,
    gclass_create,
    gobj_start_up, gobj_create_yuno, gobj_create_service,
    gobj_start, gobj_send_event, gobj_change_state, gobj_write_attr,
    set_log_callback,
} = await import("@yuneta/gobj-js");
const {
    register_c_agent_link,
    agent_link_answer_is_of_node,
} = await import("./c_agent_link.js");

const logged = [];
const sent = [];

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
    gclass_create("C_TEST_IEV", [], [["ST_SESSION", []], ["ST_DISCONNECTED", []]],
        {mt_command_parser: iev_command_parser}, 0, [SDATA_END()], {}, 0, 0, 0, 0);

    yuno = gobj_create_yuno("link_yuno", "C_TEST_HOST", {});
    gobj_start(yuno);
    iev = gobj_create_service("iev", "C_TEST_IEV", {}, yuno);
    gobj_change_state(iev, "ST_SESSION");
});

beforeEach(() => {
    logged.length = 0;
    sent.length = 0;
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

/*  The control center's own list-agents answer, as the transport hands
 *  it to the link.  */
function list_agents(link, lines, extra_md)
{
    gobj_send_event(link, "EV_MT_COMMAND_ANSWER", {
        result: 0,
        comment: "",
        data: lines,
        __md_iev__: Object.assign({command_stack: [{command: "list-agents", kw: {}}]}, extra_md || {})
    }, iev);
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
        list_agents(link, [line("uuid-a", "web-01")]);
        expect(agent_link_answer_is_of_node(link, answer(), "web-01", link)).toBe(true);
        expect(agent_link_answer_is_of_node(link, answer(), "uuid-b", link)).toBe(true);
        expect(warnings()).toEqual([]);
        expect(sent).toEqual([]);
    });

    test("a node addressed by its uuid: the stamp must be that uuid", () => {
        const link = new_link();
        list_agents(link, [line("uuid-a", "web-01"), line("uuid-b", "web-02")]);
        expect(agent_link_answer_is_of_node(link, answer({id: "uuid-a", host: "x"}), "uuid-a", link))
            .toBe(true);
        expect(agent_link_answer_is_of_node(link, answer({id: "uuid-b", host: "x"}), "uuid-a", link))
            .toBe(false);
        /*  A node that came after the list, asked by its uuid  */
        expect(agent_link_answer_is_of_node(link, answer({id: "uuid-z"}), "uuid-z", link)).toBe(true);
    });

    test("a node addressed by its hostname: the uuid that list-agents gave with it", () => {
        const link = new_link();
        list_agents(link, [line("uuid-a", "web-01"), line("uuid-b", "web-02")]);
        expect(agent_link_answer_is_of_node(link, answer({id: "uuid-a", host: "web-01"}), "web-01", link))
            .toBe(true);
        /*  The host of the stamp is what the agent says of itself: never
         *  taken.  */
        expect(agent_link_answer_is_of_node(link, answer({id: "uuid-b", host: "web-01"}), "web-01", link))
            .toBe(false);
        expect(errors()).toEqual([]);
    });

    test("a list-agents answer that a node gave (stamped) teaches nothing", () => {
        const link = new_link();
        list_agents(link, [line("uuid-a", "web-01")]);
        list_agents(link, [line("uuid-evil", "web-01")], {cc_answered_by: {id: "uuid-evil", host: "evil"}});
        expect(agent_link_answer_is_of_node(link, answer({id: "uuid-evil", host: "web-01"}), "web-01", link))
            .toBe(false);
    });

    test("a pair once listed is kept: a node away is still named by its hostname", () => {
        const link = new_link();
        list_agents(link, [line("uuid-a", "web-01")]);
        list_agents(link, [line("uuid-b", "web-02")]);
        expect(agent_link_answer_is_of_node(link, answer({id: "uuid-a"}), "web-01", link)).toBe(true);
        expect(agent_link_answer_is_of_node(link, answer({id: "uuid-b"}), "web-02", link)).toBe(true);
    });

    test("a stamp with no id, or a panel with no node, names no node", () => {
        const link = new_link();
        expect(agent_link_answer_is_of_node(link, answer({host: "web-01"}), "web-01", link)).toBe(false);
        expect(agent_link_answer_is_of_node(link, answer({id: "uuid-a"}), "", link)).toBe(false);
        expect(agent_link_answer_is_of_node(link, answer("uuid-a"), "uuid-a", link)).toBe(false);
    });

    test("no node list read (a user who may not list the agents): the panel's keys decide", () => {
        const link = new_link();
        gobj_send_event(link, "EV_MT_COMMAND_ANSWER", {
            result: -1,
            comment: "No permission to 'list-agents'",
            data: [line("uuid-a", "web-01")],
            __md_iev__: {command_stack: [{command: "list-agents", kw: {}}]}
        }, iev);
        expect(agent_link_answer_is_of_node(link, answer({id: "uuid-a"}), "web-01", link)).toBe(true);
        expect(agent_link_answer_is_of_node(link, answer({id: "uuid-b"}), "uuid-a", link)).toBe(true);
        expect(warnings()).toEqual([]);
        expect(sent).toEqual([]);
    });

    test("the cards of list-agents expand=1 are not the node list", () => {
        const link = new_link();
        list_agents(link, [{id: "uuid-a", yuno_role: "yuneta_agent"}]);
        expect(agent_link_answer_is_of_node(link, answer({id: "uuid-b"}), "web-01", link)).toBe(true);
        list_agents(link, [line("uuid-a", "web-01")]);
        expect(agent_link_answer_is_of_node(link, answer({id: "uuid-b"}), "web-01", link)).toBe(false);
    });

    test("a drop is said once per window, with the count, and the node list is asked once", () => {
        const link = new_link();
        list_agents(link, [line("uuid-a", "web-01"), line("uuid-b", "web-02")]);
        for(let i = 0; i < 5; i++) {
            expect(agent_link_answer_is_of_node(link, answer({id: "uuid-b", host: "web-02"}), "web-01", link))
                .toBe(false);
        }
        const w = warnings();
        expect(w.length).toBe(1);
        expect(w[0]).toMatch(/uuid-b/);
        expect(w[0]).toMatch(/web-01/);
        expect(w[0]).toMatch(/list-yunos/);

        /*  Tagged: no panel takes it as the node list. The link learns
         *  from it: a node that came after the first list.  */
        expect(sent.length).toBe(1);
        expect(sent[0].command).toBe("list-agents");
        expect(sent[0].kw.__md_iev__.console_purpose).toBe("node_uuids");
        expect(agent_link_answer_is_of_node(link, answer({id: "uuid-c"}), "web-03", link)).toBe(false);
        list_agents(link, [line("uuid-c", "web-03")], {console_purpose: "node_uuids"});
        expect(agent_link_answer_is_of_node(link, answer({id: "uuid-c"}), "web-03", link)).toBe(true);
        expect(sent.length).toBe(1);
        expect(errors()).toEqual([]);
    });
});
