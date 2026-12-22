// @vitest-environment jsdom
/***********************************************************************
 *          tranger_view_frame_source.wiring.test.js
 *
 *      C_TRANGER_VIEW is a NAMED SERVICE with its command answer and its
 *      record event public, so C_IEVENT_CLI hands it a frame that names
 *      it, whatever transport the frame came by. With two connections,
 *      one backend reached the view of the other: its topics, its keys
 *      and its pages painted there. The view takes what the backend says
 *      from its own transport only (`gobj_remote_yuno`, the `src` of
 *      every frame a C_IEVENT_CLI delivers), and drops the rest with a
 *      WARNING.
 *
 *      Driven through the real C_TRANGER_VIEW, with a double of the
 *      transport whose state is the one the view reads.
 *
 *          Copyright (c) 2026, ArtGins.
 *          All Rights Reserved.
 ***********************************************************************/
import {describe, test, expect, beforeAll} from "vitest";

/*  The view watches the size of its tables; jsdom has no layout.  */
if(!globalThis.ResizeObserver) {
    globalThis.ResizeObserver = class {
        observe() {
        }
        unobserve() {
        }
        disconnect() {
        }
    };
}

const {
    SDATA_END,
    gclass_create,
    gobj_start_up, gobj_create_yuno, gobj_create, gobj_create_service,
    gobj_start, gobj_send_event, gobj_change_state, gobj_current_state,
    set_log_callback,
    register_c_timer,
} = await import("@yuneta/gobj-js");
const {default: i18next} = await import("i18next");
const {register_c_tranger_view} = await import("./c_tranger_view.js");

const logged = [];
const commands = [];
let yuno = null;

beforeAll(async () => {
    await i18next.init({lng: "en", resources: {}});
    gobj_start_up(null, null, null, null, null, null, null);
    set_log_callback((level, msg) => {
        logged.push({level: String(level), msg: String(msg)});
    });
    gclass_create("C_TEST_HOST", [], [["ST_IDLE", []]], {}, 0, [SDATA_END()], {}, 0, 0, 0, 0);
    /*  A transport in session: it records what it is asked.  */
    gclass_create(
        "C_TEST_TRANSPORT", [], [["ST_SESSION", []]],
        {
            mt_command_parser: (gobj, command, kw, src) => {
                commands.push({transport: gobj, command: command, kw: kw});
                return null;
            }
        },
        0, [SDATA_END()], {}, 0, 0, 0, 0
    );
    /*  The host hears what the view publishes (CHILD model).  */
    gclass_create(
        "C_TEST_VIEW_HOST",
        [["EV_TOPIC_SELECTED", 0]],
        [["ST_IDLE", [["EV_TOPIC_SELECTED", () => 0, null]]]],
        {}, 0, [SDATA_END()], {}, 0, 0, 0, 0
    );
    register_c_timer();
    register_c_tranger_view();
    yuno = gobj_create_yuno("frame_source_yuno", "C_TEST_HOST", {});
    gobj_start(yuno);
});

function transport(name)
{
    const g = gobj_create_service(name, "C_TEST_TRANSPORT", {}, yuno);
    gobj_change_state(g, "ST_SESSION");
    return g;
}

function topics_answer(topics)
{
    return {
        result: 0, comment: "", data: topics,
        __md_iev__: {command_stack: [
            {command: "topics", kw: {service: "tranger_db", expanded: 1}}
        ]}
    };
}

function drops()
{
    return logged.filter((l) => l.level === "warning" &&
        l.msg.includes("which is not the transport of this view"));
}

describe("what the backend says comes from the view's transport only", () => {

    test("the topics of another backend are dropped; its own are taken", () => {
        const backend_a = transport("backend_a");
        const backend_b = transport("backend_b");
        const host = gobj_create("view_host", "C_TEST_VIEW_HOST", {}, yuno);
        const view = gobj_create_service("tranger_view_a", "C_TRANGER_VIEW", {
            treedb_name: "tranger_db",
            conn_id: "a",
            gobj_remote_yuno: backend_a
        }, host);
        gobj_start(view);
        expect(gobj_current_state(view)).toBe("ST_LOADING_TOPICS");
        expect(commands.map((c) => c.command)).toEqual(["topics"]);
        expect(commands[0].transport).toBe(backend_a);

        gobj_send_event(view, "EV_MT_COMMAND_ANSWER", topics_answer(["forged"]), backend_b);
        expect(gobj_current_state(view)).toBe("ST_LOADING_TOPICS");
        expect(view.priv.topics).toBe(null);
        expect(drops().length).toBe(1);
        expect(drops()[0].msg).toContain("EV_MT_COMMAND_ANSWER from 'C_TEST_TRANSPORT^backend_b'");

        /*  A record of the other backend: dropped too, counted in the
         *  next warning, not said again now.  */
        gobj_send_event(view, "EV_TRANGER_RECORD_ADDED", {
            topic_name: "t1", key: "k", rt_id: "x", record: {id: 1}
        }, backend_b);
        expect(drops().length).toBe(1);

        gobj_send_event(view, "EV_MT_COMMAND_ANSWER", topics_answer(["t1"]), backend_a);
        expect(view.priv.topics).toEqual(["t1"]);
        expect(gobj_current_state(view)).toBe("ST_TOPIC_SELECTED");
        expect(logged.filter((l) => l.level === "error")).toEqual([]);
    });
});
