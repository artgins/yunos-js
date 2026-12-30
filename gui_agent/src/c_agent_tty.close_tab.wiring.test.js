// @vitest-environment jsdom
/***********************************************************************
 *          c_agent_tty.close_tab.wiring.test.js
 *
 *      `exit` in a Terminal tab: the shell of the node ends, the node
 *      says it (EV_TTY_CLOSE), and the tab closes. The tab closes because
 *      its node leaves the selection of the workspace (C_AGENT_CONFIG,
 *      the real one): the app rebuilds the tabs on that, and the shell
 *      destroys the view of the tab that went. The app is a double here,
 *      and does what the two do.
 *
 *      Up to gui_agent 1.9.5 the view posted the removal to ITSELF, so it
 *      was destroyed inside its own action, and gobj-js logs an ERROR for
 *      that ("Destroying a gobj while one of its actions is still
 *      running").
 *
 *          Copyright (c) 2026, ArtGins.
 *          All Rights Reserved.
 ***********************************************************************/
import {describe, test, expect, beforeAll, beforeEach, vi} from "vitest";

globalThis.ResizeObserver = class {
    observe() {
    }
    unobserve() {
    }
    disconnect() {
    }
};
globalThis.IntersectionObserver = globalThis.ResizeObserver;

vi.mock("@xterm/xterm/css/xterm.css", () => ({}));
vi.mock("@xterm/xterm", () => ({
    Terminal: class {
        constructor() {
            this.options = {};
            this.cols = 80;
            this.rows = 24;
        }
        loadAddon() {
        }
        open() {
        }
        onData() {
        }
        write() {
        }
        writeln() {
        }
        focus() {
        }
        dispose() {
        }
    }
}));
vi.mock("@xterm/addon-fit", () => ({
    FitAddon: class {
        fit() {
        }
    }
}));
vi.mock("./tty_touch_scroll.js", () => ({install_touch_scroll: () => () => {}}));
vi.mock("@xterm/addon-serialize", () => ({SerializeAddon: class {}}));
vi.mock("./c_agent_link.js", () => ({
    agent_link_command: () => 0,
    agent_link_is_connected: () => false,
    agent_link_answer_is_of_node: () => true,
}));

const {
    SDATA_END, event_flag_t,
    gclass_create,
    gobj_start_up, gobj_create_yuno, gobj_create, gobj_create_service,
    db_load_persistent_attrs, db_save_persistent_attrs,
    db_remove_persistent_attrs, db_list_persistent_attrs,
    gobj_start, gobj_stop, gobj_destroy, gobj_is_destroying, gobj_publish_event,
    gobj_subscribe_event, gobj_write_str_attr,
    set_log_callback,
    register_c_timer,
} = await import("@yuneta/gobj-js");
const {
    register_c_agent_config,
    agent_config_get_selected_nodes,
    agent_config_set_selected_nodes,
} = await import("./c_agent_config.js");
const {register_c_agent_tty} = await import("./c_agent_tty.js");

const logged = [];
let app = null;
let link = null;
let config = null;
let view = null;

function ac_selected_nodes_changed(gobj, event, kw, src)
{
    if(view && !kw.selected_nodes.some((n) => n.id === "node-a")) {
        let gone = view;
        view = null;
        gobj_stop(gone);
        gobj_destroy(gone);
    }
    return 0;
}

const errors = () => logged.filter((l) => l.level === "error").map((l) => l.msg);
const next_turn = () => new Promise((resolve) => setTimeout(resolve, 20));

beforeAll(async () => {
    const i18next = (await import("i18next")).default;
    await i18next.init({lng: "en", resources: {}});
    gobj_start_up(null,
        db_load_persistent_attrs, db_save_persistent_attrs,
        db_remove_persistent_attrs, db_list_persistent_attrs,
        null, null
    );
    set_log_callback((level, msg) => {
        logged.push({level: String(level), msg: String(msg)});
    });
    register_c_timer();
    register_c_agent_config();
    register_c_agent_tty();

    gclass_create("C_TEST_HOST", [], [["ST_IDLE", []]], {}, 0, [SDATA_END()], {}, 0, 0, 0, 0);
    gclass_create("C_TEST_APP",
        [["EV_SELECTED_NODES_CHANGED", 0]],
        [["ST_IDLE", [["EV_SELECTED_NODES_CHANGED", ac_selected_nodes_changed, null]]]],
        {}, 0, [SDATA_END()], {}, 0, 0, 0, 0
    );
    gclass_create("C_TEST_LINK", [
        ["EV_ON_OPEN",           event_flag_t.EVF_OUTPUT_EVENT],
        ["EV_ON_CLOSE",          event_flag_t.EVF_OUTPUT_EVENT],
        ["EV_TTY_OPEN",          event_flag_t.EVF_OUTPUT_EVENT],
        ["EV_TTY_DATA",          event_flag_t.EVF_OUTPUT_EVENT],
        ["EV_TTY_CLOSE",         event_flag_t.EVF_OUTPUT_EVENT],
        ["EV_MT_COMMAND_ANSWER", event_flag_t.EVF_OUTPUT_EVENT]
    ], [["ST_IDLE", []]], {}, 0, [SDATA_END()], {}, 0, 0, 0, 0);

    const yuno = gobj_create_yuno("tty_yuno", "C_TEST_HOST", {});
    gobj_start(yuno);
    app = gobj_create("app", "C_TEST_APP", {}, yuno);
    link = gobj_create_service("agent_link", "C_TEST_LINK", {}, yuno);
    config = gobj_create_service("agent_config", "C_AGENT_CONFIG", {}, yuno);
    gobj_start(config);
    gobj_subscribe_event(config, "EV_SELECTED_NODES_CHANGED", {}, app);
});

beforeEach(async () => {
    agent_config_set_selected_nodes(config, "terminal", [
        {id: "node-a", host: "node-a"},
        {id: "node-b", host: "node-b"}
    ]);
    view = gobj_create("tty_a", "C_AGENT_TTY", {node: "node-a", workspace: "terminal"}, app);
    gobj_start(view);
    await next_turn();          /*  its boot  */
    gobj_write_str_attr(view, "console_name", "con-a");
    logged.length = 0;
});

describe("the shell of a Terminal tab ends", () => {

    test("its node leaves the workspace, and its view goes with no error", async () => {
        const tab = view;
        gobj_publish_event(link, "EV_TTY_CLOSE", {data: {name: "con-a"}});
        expect(gobj_is_destroying(tab)).toBe(false);    /*  not inside the event of the link  */
        await next_turn();
        expect(agent_config_get_selected_nodes(config, "terminal").map((n) => n.id)).toEqual(["node-b"]);
        expect(view).toBe(null);
        expect(gobj_is_destroying(tab)).toBe(true);
        expect(errors()).toEqual([]);
    });

    test("the console of another tab closes nothing here", async () => {
        gobj_publish_event(link, "EV_TTY_CLOSE", {data: {name: "con-b"}});
        await next_turn();
        expect(agent_config_get_selected_nodes(config, "terminal").length).toBe(2);
        expect(view).not.toBe(null);
        expect(errors()).toEqual([]);
        gobj_stop(view);
        gobj_destroy(view);
        view = null;
    });
});
