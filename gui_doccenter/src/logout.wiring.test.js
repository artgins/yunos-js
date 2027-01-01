/***********************************************************************
 *          logout.wiring.test.js
 *
 *      What a logout leaves, and where: the real C_APP and C_LOGIN, with
 *      a BFF that answers at once. The link and the shell are doubles.
 *
 *        - The user logs out: the log of the developer window is cleared,
 *          the address bar has no document, and the other tabs are told.
 *        - Another tab says it: the same here, with no call to the BFF
 *          and with nothing said back (two tabs would never stop).
 *        - The session ends by itself: the address stays, for the same
 *          user to go on after the next login, and no tab is told.
 *
 *          Copyright (c) 2027, ArtGins.
 *          All Rights Reserved.
 ***********************************************************************/
import {describe, test, expect, beforeAll, beforeEach, afterEach, vi} from "vitest";
import {install_dom_double} from "../test/dom_double.js";

install_dom_double();

const screens = [];
vi.mock("./login.js", () => ({
    mount_login: () => {
        const screen = {error: () => ""};
        screens.push(screen);
        return {
            set_error: (text) => {
                screen.error = text;
            },
            set_busy: () => {},
            unmount: () => {}
        };
    }
}));

let logs_cleared = 0;
vi.mock("@yuneta/gobj-ui/src/yui_dev.js", () => ({
    setup_dev:           () => {},
    apply_dev_traces:    () => {},
    dev_window_was_open: () => false,
    clear_developer_log: () => {
        logs_cleared++;
    }
}));

/*  The channel of the tabs: what this one says, and what it hears  */
const channels = [];
vi.stubGlobal("BroadcastChannel", class {
    constructor(name) {
        this.name = name;
        this.said = [];
        channels.push(this);
    }
    postMessage(data) {
        this.said.push(data);
    }
    close() {}
});

const asked = [];
let refresh_ok = true;
vi.stubGlobal("fetch", (url) => {
    const segment = String(url).split("/").pop();
    asked.push(segment);
    const ok = segment !== "refresh" || refresh_ok;
    return Promise.resolve({
        ok:      ok,
        status:  ok ? 200 : 401,
        headers: new Headers(),
        json:    () => Promise.resolve(ok ? {success: true, username: "ana@x", expires_in: 300} :
            {success: false, error_code: "invalid_grant", error: "x"})
    });
});

const {
    SDATA, SDATA_END, data_type_t, event_flag_t,
    gclass_create,
    gobj_start_up, gobj_create_yuno, gobj_create, gobj_create_service,
    gobj_find_service, gobj_current_state,
    gobj_start, gobj_send_event, gobj_is_running,
    register_c_timer,
    set_log_callback,
} = await import("@yuneta/gobj-js");
const {default: i18next} = await import("i18next");
const {en} = await import("./locales/en.js");
const {register_c_login} = await import("./c_login.js");
const {register_c_app} = await import("./c_app.js");
const config = (await import("./app_config.json")).default;

const DOCUMENT = "#/documents/team/states/dev.md";
const errors = [];
let yuno = null;
let app = null;

beforeAll(async () => {
    vi.useFakeTimers();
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
    gclass_create("C_TEST_SHELL", [], [["ST_IDLE", []]], {}, 0, [SDATA_END()], {}, 0, 0, 0, 0);
    gclass_create("C_DOC_LINK",
        ["EV_ON_OPEN", "EV_ON_CLOSE", "EV_ON_OPEN_ERROR", "EV_ON_ID_NAK"]
            .map((event) => [event, event_flag_t.EVF_OUTPUT_EVENT]),
        [["ST_IDLE", []]], {}, 0,
        [SDATA(data_type_t.DTP_POINTER, "subscriber", 0, null, ""), SDATA_END()], {}, 0, 0, 0, 0);

    yuno = gobj_create_yuno("logout_yuno", "C_TEST_YUNO", {});
    gobj_start(yuno);
    app = gobj_create_service("app", "C_APP", {config: config}, yuno);
    gobj_start(app);
});

/*  Ana reads a document  */
beforeEach(async () => {
    refresh_ok = true;
    await vi.advanceTimersByTimeAsync(10);
    const login = gobj_find_service("login", true);
    if(gobj_current_state(login) === "ST_LOGOUT") {
        gobj_send_event(login, "EV_DO_LOGIN", {username: "ana", password: "x"}, app);
        await vi.advanceTimersByTimeAsync(10);
    }
    expect(gobj_current_state(login)).toBe("ST_LOGIN");
    app.priv.shell = gobj_create("shell", "C_TEST_SHELL", {}, yuno);
    gobj_start(app.priv.shell);
    window.location.hash = DOCUMENT;
    asked.length = 0;
    channels[0].said = [];
    logs_cleared = 0;
});

afterEach(() => {
    expect(errors).toEqual([]);
});

const session_is_gone = () => app.priv.shell === null && !gobj_is_running(gobj_find_service("doc_link", true)) &&
    gobj_current_state(gobj_find_service("login", true)) === "ST_LOGOUT";

describe("the end of a session", () => {

    test("the user logs out: nothing of what was read stays, and the other tabs are told", async () => {
        gobj_send_event(app, "EV_LOGOUT", {}, app);
        await vi.advanceTimersByTimeAsync(10);
        expect(session_is_gone()).toBe(true);
        expect(asked).toEqual(["logout"]);
        expect(logs_cleared).toBe(1);
        expect(window.location.hash).toBe("#/home");
        expect(channels.length).toBe(1);
        expect(channels[0].said).toEqual(["logout"]);
    });

    test("the user logged out in another tab: the same here, and nobody else is told", async () => {
        channels[0].onmessage({data: "logout"});
        expect(session_is_gone()).toBe(true);           /*  at once, with no server  */
        expect(logs_cleared).toBe(1);
        expect(window.location.hash).toBe("#/home");
        expect(screens.at(-1).error()).toBe(en.translation["logged out in another tab"]);
        await vi.advanceTimersByTimeAsync(3600 * 1000);
        expect(asked).toEqual([]);
        expect(channels[0].said).toEqual([]);

        /*  And again, with no session here: nothing to end  */
        logs_cleared = 0;
        channels[0].onmessage({data: "logout"});
        expect(logs_cleared).toBe(0);
    });

    test("the session ends by itself: the address stays, and no tab is told", async () => {
        refresh_ok = false;
        await vi.advanceTimersByTimeAsync(300 * 1000);
        expect(session_is_gone()).toBe(true);
        expect(asked).toEqual(["refresh"]);
        expect(logs_cleared).toBe(1);
        expect(window.location.hash).toBe(DOCUMENT);
        expect(channels[0].said).toEqual([]);
    });
});
