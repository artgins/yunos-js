// @vitest-environment jsdom
/***********************************************************************
 *          tranger_view_live_batch.wiring.test.js
 *
 *      A Live card of C_TRANGER_VIEW writes the records of one turn
 *      together.
 *
 *      Each EV_TRANGER_RECORD_ADDED used to be an addData() of its own
 *      on the card's Tabulator (a redraw), then a getRows() (a list of
 *      every row of the table) and a delete per row over the cap (a
 *      redraw each). A feed that brings fifty records in a turn redrew
 *      the table a hundred times.
 *
 *      Pinned here, on the real view and a REAL Tabulator in jsdom:
 *        - the records of one turn are ONE addData, asked with an event
 *          the view posts to itself (EV_FLUSH_LIVE);
 *        - the newest record is on top, as before, also inside a turn;
 *        - the table is trimmed to the card's live_max from the bottom,
 *          with the redraw blocked;
 *        - a feed of one record per turn is written when it starts and
 *          then at most once each LIVE_FLUSH_MS, not once per record;
 *        - a card cleared with rows not written yet does not write them;
 *        - a card paused in the same turn holds the rows instead of
 *          writing them, in order, and writes them on resume;
 *        - a card closed in the same turn takes the flush quietly, and a
 *          view stopped with rows not written yet writes nothing.
 *
 *          Copyright (c) 2026, ArtGins.
 *          All Rights Reserved.
 ***********************************************************************/
import {describe, test, expect, beforeAll, beforeEach} from "vitest";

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
    SDATA_END, event_flag_t,
    gclass_create,
    gobj_start_up, gobj_create_yuno, gobj_create, gobj_create_service,
    gobj_start, gobj_stop, gobj_send_event, gobj_change_state, gobj_current_state,
    gobj_posted_events_size,
    set_log_callback, register_c_timer,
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
    /*  A transport in session: it records what it is asked, and declares
     *  the event of a realtime feed so that a Live card can subscribe.  */
    gclass_create(
        "C_TEST_TRANSPORT",
        [["EV_TRANGER_RECORD_ADDED", event_flag_t.EVF_OUTPUT_EVENT | event_flag_t.EVF_NO_WARN_SUBS]],
        [["ST_SESSION", []]],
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
    yuno = gobj_create_yuno("live_batch_yuno", "C_TEST_HOST", {});
    gobj_start(yuno);
});

beforeEach(() => {
    logged.length = 0;
    commands.length = 0;
});

function errors()
{
    return logged.filter((l) => l.level === "error").map((l) => l.msg);
}

const turn = (ms = 0) => new Promise((resolve) => setTimeout(resolve, ms));

/*  The rows a card kept are written: the first ones by a posted event
 *  (a timer of 0 ms), the next ones when the time between two writes is
 *  over; and Tabulator settles its addData in promises.  */
async function settled(g)
{
    for(let i = 0; i < 200 && (i === 0 || gobj_posted_events_size() || g.card.flush_posted); i++) {
        await turn(i < 5 ? 0 : 5);
    }
    await turn();
}

let seq = 0;

/*  A view on the topic "t1" with a Live card of the key "k" open, its
 *  table built, and what the table is asked counted.  */
async function build(live_max)
{
    const n = ++seq;
    const transport = gobj_create_service(`live_backend_${n}`, "C_TEST_TRANSPORT", {}, yuno);
    gobj_change_state(transport, "ST_SESSION");
    const host = gobj_create(`live_view_host_${n}`, "C_TEST_VIEW_HOST", {}, yuno);
    const view = gobj_create_service(`live_view_${n}`, "C_TRANGER_VIEW", {
        treedb_name: "tranger_db",
        conn_id: `c${n}`,
        gobj_remote_yuno: transport
    }, host);
    gobj_start(view);
    gobj_send_event(view, "EV_MT_COMMAND_ANSWER", {
        result: 0, comment: "", data: ["t1"],
        __md_iev__: {command_stack: [{command: "topics", kw: {service: "tranger_db", expanded: 1}}]}
    }, transport);
    expect(gobj_current_state(view)).toBe("ST_TOPIC_SELECTED");

    expect(gobj_send_event(view, "EV_OPEN_CARD", {key: "k", mode: "live"}, view)).toBe(0);
    const card = view.priv.cards.find((c) => c.key === "k" && c.mode === "live");
    expect(card).toBeTruthy();
    for(let i = 0; i < 50 && !card.built; i++) {
        await new Promise((resolve) => setTimeout(resolve, 5));
    }
    expect(card.built).toBe(true);
    expect(card.rt_id).toBeTruthy();
    if(live_max) {
        card.live_max = live_max;
    }

    const table = card.tabulator;
    const count = {addData: [], blocked: 0, restored: 0};
    const addData = table.addData.bind(table);
    table.addData = (rows, pos) => {
        count.addData.push(rows.length);
        return addData(rows, pos);
    };
    const blockRedraw = table.blockRedraw.bind(table);
    table.blockRedraw = () => {
        count.blocked++;
        return blockRedraw();
    };
    const restoreRedraw = table.restoreRedraw.bind(table);
    table.restoreRedraw = () => {
        count.restored++;
        return restoreRedraw();
    };
    return {view, transport, card, table, count};
}

let rowid = 0;

function record_added(g, value)
{
    return gobj_send_event(g.view, "EV_TRANGER_RECORD_ADDED", {
        topic_name: "t1", key: "k", rt_id: g.card.rt_id, rowid: ++rowid,
        record: {value: value, __md_tranger__: {g_rowid: rowid, i_rowid: rowid, t: 1700000000 + rowid}}
    }, g.transport);
}

function values(table)
{
    return table.getData().map((row) => row.value);
}

describe("a Live card writes the records of one turn together", () => {

    test("ten records in a turn: one addData, the newest on top", async () => {
        const g = await build();
        for(let i = 1; i <= 10; i++) {
            expect(record_added(g, i)).toBe(0);
        }
        /*  Kept, and the flush asked: nothing written yet  */
        expect(g.count.addData).toEqual([]);
        expect(g.card.batch.length).toBe(10);
        expect(g.card.flush_posted).toBe(true);

        await settled(g);
        expect(g.count.addData).toEqual([10]);
        expect(values(g.table)).toEqual([10, 9, 8, 7, 6, 5, 4, 3, 2, 1]);
        expect(g.card.batch).toEqual([]);
        expect(g.card.flush_posted).toBe(false);

        /*  The next turn goes on top of the last  */
        record_added(g, 11);
        record_added(g, 12);
        await settled(g);
        expect(g.count.addData).toEqual([10, 2]);
        expect(values(g.table)).toEqual([12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1]);
        expect(errors()).toEqual([]);
    });

    test("the table is trimmed to live_max from the bottom, in one redraw", async () => {
        const g = await build(5);
        for(let i = 1; i <= 4; i++) {
            record_added(g, i);
        }
        await settled(g);
        expect(values(g.table)).toEqual([4, 3, 2, 1]);
        expect(g.count.blocked).toBe(0);

        for(let i = 5; i <= 8; i++) {
            record_added(g, i);
        }
        await settled(g);
        expect(values(g.table)).toEqual([8, 7, 6, 5, 4]);
        expect(g.count.blocked).toBe(1);
        expect(g.count.restored).toBe(1);

        /*  A turn with more records than the table keeps  */
        for(let i = 9; i <= 20; i++) {
            record_added(g, i);
        }
        await settled(g);
        expect(g.count.addData).toEqual([4, 4, 5]);
        expect(values(g.table)).toEqual([20, 19, 18, 17, 16]);
        expect(g.card.$count.textContent).toBe("5 / 5");
        expect(errors()).toEqual([]);
    });

    test("paused in the same turn: the rows are held in order, and written on resume", async () => {
        const g = await build();
        record_added(g, 1);
        record_added(g, 2);
        expect(gobj_send_event(g.view, "EV_TOGGLE_PAUSE", {key: "k", mode: "live"}, g.view)).toBe(0);
        record_added(g, 3);
        await settled(g);
        expect(g.count.addData).toEqual([]);
        expect(g.card.held.map((row) => row.value)).toEqual([1, 2, 3]);
        expect(g.card.$count.textContent).toContain("(+3)");

        gobj_send_event(g.view, "EV_TOGGLE_PAUSE", {key: "k", mode: "live"}, g.view);
        await settled(g);
        expect(g.count.addData).toEqual([3]);
        expect(values(g.table)).toEqual([3, 2, 1]);
        expect(errors()).toEqual([]);
    });

    test("one record per turn: the first at once, then one write for all that came in a while", async () => {
        const g = await build();
        record_added(g, 1);
        await turn();
        await turn();
        expect(g.count.addData).toEqual([1]);

        for(let i = 2; i <= 30; i++) {
            record_added(g, i);
            await turn();
        }
        await settled(g);
        /*  30 turns of 1 ms or more: two or three writes, not thirty  */
        expect(g.count.addData.length).toBeLessThan(5);
        expect(g.count.addData.reduce((a, b) => a + b, 0)).toBe(30);
        expect(values(g.table)).toEqual(Array.from({length: 30}, (x, i) => 30 - i));
        expect(g.card.$count.textContent).toContain("30 / ");

        /*  A record after a quiet time is written at once  */
        await turn(300);
        const before = g.count.addData.length;
        record_added(g, 31);
        await turn();
        await turn();
        expect(g.count.addData.length).toBe(before + 1);
        expect(values(g.table)[0]).toBe(31);
        expect(errors()).toEqual([]);
    });

    test("two cards on the feed: both are written", async () => {
        const g = await build();
        expect(gobj_send_event(g.view, "EV_OPEN_CARD", {key: "", mode: "live"}, g.view)).toBe(0);
        const all = g.view.priv.cards.find((c) => c.key === "" && c.mode === "live");
        for(let i = 0; i < 50 && !all.built; i++) {
            await turn(5);
        }
        for(let i = 1; i <= 6; i++) {
            record_added(g, i);
            record_added({...g, card: all}, i);
            await turn();
        }
        await settled(g);
        await settled({card: all});
        expect(values(g.table)).toEqual([6, 5, 4, 3, 2, 1]);
        expect(values(all.tabulator)).toEqual([6, 5, 4, 3, 2, 1]);
        expect(errors()).toEqual([]);
    });

    test("cleared with rows not written yet: they are not written after", async () => {
        const g = await build();
        record_added(g, 1);
        await settled(g);
        record_added(g, 2);         /*  waits for its time  */
        await turn();
        expect(gobj_send_event(g.view, "EV_CLEAR_CARD", {key: "k", mode: "live"}, g.view)).toBe(0);
        await settled(g);
        expect(values(g.table)).toEqual([]);
        record_added(g, 3);
        await settled(g);
        expect(values(g.table)).toEqual([3]);
        expect(errors()).toEqual([]);
    });

    test("a view stopped with rows not written yet writes nothing", async () => {
        const g = await build();
        record_added(g, 1);
        await settled(g);
        record_added(g, 2);
        await turn();
        gobj_stop(g.view);
        await turn(300);
        expect(g.count.addData).toEqual([1]);
        expect(errors()).toEqual([]);
        expect(logged.filter((l) => l.level === "warning")).toEqual([]);
    });

    test("closed in the same turn: the flush finds no card, and says nothing", async () => {
        const g = await build();
        record_added(g, 1);
        gobj_send_event(g.view, "EV_CLOSE_CARD", {key: "k", mode: "live"}, g.view);
        expect(g.view.priv.cards.length).toBe(0);
        await settled(g);
        expect(g.count.addData).toEqual([]);
        expect(errors()).toEqual([]);
    });
});
