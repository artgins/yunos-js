/***********************************************************************
 *          developer_tools.wiring.test.js
 *
 *      The developer tools are a choice of the reader, off at first: the
 *      real C_APP and the real box of the Preferences page. The
 *      developer window and the shell are doubles.
 *
 *          Copyright (c) 2027, ArtGins.
 *          All Rights Reserved.
 ***********************************************************************/
import {test, expect, beforeAll, beforeEach, vi} from "vitest";
import {install_dom_double} from "../test/dom_double.js";

install_dom_double();

const done = [];        /*  what was asked of the developer window  */
vi.mock("@yuneta/gobj-ui/src/yui_dev.js", () => ({
    setup_dev:           () => done.push("open"),
    apply_dev_traces:    () => done.push("traces"),
    dev_window_was_open: () => false,
    close_dev_window:    () => false,
    stop_dev:            () => done.push("stop"),
    clear_developer_log: () => {}
}));
vi.stubGlobal("BroadcastChannel", class {
    postMessage() {}
    close() {}
});
vi.stubGlobal("fetch", () => new Promise(() => {}));

const {
    SDATA, SDATA_END, data_type_t, event_flag_t,
    gclass_create, gobj_start_up, gobj_create_yuno, gobj_create_service,
    gobj_stop_tree, gobj_destroy, gobj_find_service, gobj_is_running,
    kw_get_local_storage_value, register_c_timer, set_log_callback,
} = await import("@yuneta/gobj-js");
const {default: i18next} = await import("i18next");
const {en} = await import("./locales/en.js");
const {register_c_login} = await import("./c_login.js");
const {register_c_app} = await import("./c_app.js");
const {developer_tools_are_on, build_developer_tools_box} = await import("./developer_tools.js");

const errors = [];
let yuno = null;

beforeAll(async () => {
    await i18next.init({lng: "en", resources: {en}});
    gobj_start_up(null, null, null, null, null, null, null);
    set_log_callback((level, msg) => {
        if(String(level) === "error") {
            errors.push(String(msg));
        }
    });
    register_c_timer();
    register_c_login();
    register_c_app();
    gclass_create("C_TEST_YUNO", [], [["ST_IDLE", []]], {}, 0, [SDATA_END()], {}, 0, 0, 0, 0);
    gclass_create("C_DOC_LINK",
        ["EV_ON_OPEN", "EV_ON_CLOSE", "EV_ON_OPEN_ERROR", "EV_ON_ID_NAK"]
            .map((event) => [event, event_flag_t.EVF_OUTPUT_EVENT]),
        [["ST_IDLE", []]], {}, 0,
        [SDATA(data_type_t.DTP_POINTER, "subscriber", 0, null, ""), SDATA_END()], {}, 0, 0, 0, 0);
    yuno = gobj_create_yuno("tools_yuno", "C_TEST_YUNO", {});
});

beforeEach(() => {
    done.length = 0;
    errors.length = 0;
});

function new_app()
{
    return gobj_create_service("app", "C_APP", {config: {}}, yuno);
}

function end_app(app)
{
    for(const gobj of [app, gobj_find_service("doc_link", true)]) {
        if(gobj_is_running(gobj)) {
            gobj_stop_tree(gobj);
        }
        gobj_destroy(gobj);
    }
}

/*  The reader opens the Preferences page and presses the box  */
function press(app, checked)
{
    const $input = build_developer_tools_box(app).querySelector(".DEVELOPER_TOOLS_INPUT");
    expect($input.checked).toBe(!checked);
    $input.checked = checked;
    $input.dispatchEvent({type: "change"});
}

test("off at first: what an earlier visit left on is stopped, and no trace is armed", () => {
    expect(developer_tools_are_on()).toBe(false);
    const app = new_app();
    expect(done).toEqual(["stop"]);
    end_app(app);
});

test("the box turns them on and off, and the next load finds the choice", () => {
    let app = new_app();
    done.length = 0;
    press(app, true);
    expect(done).toEqual(["traces"]);
    expect(kw_get_local_storage_value("developer_tools", null, false)).toBe(true);
    end_app(app);

    done.length = 0;
    app = new_app();
    expect(done).toEqual(["traces"]);
    press(app, false);
    expect(done).toEqual(["traces", "stop"]);
    expect(developer_tools_are_on()).toBe(false);
    end_app(app);
    expect(errors).toEqual([]);
});

test("the box has a name and an explanation", () => {
    const app = new_app();
    const $box = build_developer_tools_box(app);
    const $input = $box.querySelector(".DEVELOPER_TOOLS_INPUT");
    expect($input.getAttribute("aria-label")).toBe("Developer tools");
    expect($input.getAttribute("data-i18n-aria-label")).toBe("developer tools");
    expect($input.getAttribute("aria-describedby"))
        .toBe($box.querySelector(".DEVELOPER_TOOLS_HELP").getAttribute("id"));
    end_app(app);
});
