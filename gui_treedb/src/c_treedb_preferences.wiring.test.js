// @vitest-environment jsdom
/***********************************************************************
 *          c_treedb_preferences.wiring.test.js
 *
 *      The live buffer of the Preferences page (C_TREEDB_PREFERENCES):
 *      a value typed in its box crosses the page's machine. The DOM
 *      callback sends EV_SET_LIVE_MAX to the page, and the action stores
 *      it in C_TREEDB_CONFIG (which clamps it) and shows in the box what
 *      was stored. Up to gui_treedb 1.5.2 the callback did the work
 *      itself, so the `machine` trace of the page never saw it.
 *
 *      The real C_TREEDB_CONFIG, in jsdom, with the persistence of the
 *      app (localStorage).
 *
 *          Copyright (c) 2026, ArtGins.
 *          All Rights Reserved.
 ***********************************************************************/
import {describe, test, expect, beforeAll, beforeEach} from "vitest";

const {default: i18next} = await import("i18next");
const {
    SDATA_END, gclass_create,
    gobj_start_up, gobj_create_yuno, gobj_create_service, gobj_create,
    gobj_start, gobj_stop, gobj_destroy, gobj_read_attr, gobj_set_gobj_trace,
    db_load_persistent_attrs, db_save_persistent_attrs,
    db_remove_persistent_attrs, db_list_persistent_attrs,
    set_log_callback,
    register_c_timer,
} = await import("@yuneta/gobj-js");
const {
    register_c_treedb_config,
    treedb_config_get_live_max,
    LIVE_MAX_MIN,
    LIVE_MAX_MAX,
} = await import("./c_treedb_config.js");
const {register_c_treedb_preferences} = await import("./c_treedb_preferences.js");
const {yui_preferences_setup} = await import("@yuneta/gobj-ui/src/yui_preferences.js");

const logged = [];
let config = null;
let host = null;
let n_pages = 0;

beforeAll(async () => {
    await i18next.init({lng: "en", resources: {}});
    gobj_start_up(null, db_load_persistent_attrs, db_save_persistent_attrs,
        db_remove_persistent_attrs, db_list_persistent_attrs, null, null);
    set_log_callback((level, msg) => {
        logged.push({level: String(level), msg: String(msg)});
    });
    register_c_timer();
    register_c_treedb_config();
    register_c_treedb_preferences();

    gclass_create("C_TEST_HOST", [], [["ST_IDLE", []]], {}, 0, [SDATA_END()], {}, 0, 0, 0, 0);
    const yuno = gobj_create_yuno("preferences_yuno", "C_TEST_HOST", {});
    gobj_start(yuno);
    config = gobj_create_service("treedb_config", "C_TREEDB_CONFIG", {}, yuno);
    gobj_start(config);
    yui_preferences_setup({
        current_theme:    () => "light",
        set_theme:        () => {},
        languages:        [{value: "en", text: "English"}],
        current_language: () => "en",
        set_language:     () => {},
    });
    host = gobj_create("host", "C_TEST_HOST", {}, yuno);
});

beforeEach(() => {
    logged.length = 0;
});

function errors()
{
    return logged.filter((l) => l.level === "error").map((l) => l.msg);
}

/*  A page, its live box, and what its machine saw while `fn` typed.  */
function type_live_max(value)
{
    const page = gobj_create(`preferences_${++n_pages}`, "C_TREEDB_PREFERENCES", {}, host);
    gobj_start(page);
    const $input = gobj_read_attr(page, "$container").querySelector(".PREFERENCES_LIVE_MAX");
    expect($input).not.toBe(null);

    gobj_set_gobj_trace(page, "machine", true);
    $input.value = value;
    $input.dispatchEvent(new Event("change"));
    gobj_set_gobj_trace(page, "machine", false);

    const seen = logged.filter((l) => l.msg.includes("EV_SET_LIVE_MAX") &&
                                      l.msg.includes(`preferences_${n_pages}`));
    gobj_stop(page);
    gobj_destroy(page);
    return {$input, seen};
}

describe("the live buffer", () => {

    test("a value typed crosses the page's machine and is stored", () => {
        const {$input, seen} = type_live_max("500");
        expect(seen.length).toBeGreaterThan(0);
        expect(treedb_config_get_live_max(config)).toBe(500);
        expect($input.value).toBe("500");
        expect(errors()).toEqual([]);
    });

    test("the box shows what was stored: the value is clamped", () => {
        let {$input} = type_live_max("1000000");
        expect(treedb_config_get_live_max(config)).toBe(LIVE_MAX_MAX);
        expect($input.value).toBe(String(LIVE_MAX_MAX));

        ({$input} = type_live_max("1"));
        expect(treedb_config_get_live_max(config)).toBe(LIVE_MAX_MIN);
        expect($input.value).toBe(String(LIVE_MAX_MIN));
        expect(errors()).toEqual([]);
    });
});
