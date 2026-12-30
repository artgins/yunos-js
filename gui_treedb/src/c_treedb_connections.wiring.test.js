// @vitest-environment jsdom
/***********************************************************************
 *          c_treedb_connections.wiring.test.js
 *
 *      The Connections page (C_TREEDB_CONNECTIONS) driven through its
 *      FSM, with the real C_TREEDB_CONFIG and C_TREEDB_LINKS; the table
 *      and the shell are doubles.
 *
 *      - The status column has a filter, like every column of data (the
 *        table rule of gobj-ui's README). The status is not in the row:
 *        the formatter asks the links for it, so the filter searches the
 *        words the cell shows, each from its start ("connected" is inside
 *        "disconnected"). A status that changes asks the filter again, or
 *        a row that no longer says the term stays on screen, and repaints
 *        its own row only. Up to gui_treedb 1.5.2 the column had no
 *        filter. The link events of one turn ask the filter ONCE (an
 *        event the view posts to itself): a backend that goes down
 *        closes all its links at once.
 *      - "K to browse" over the table changes language: its word carries
 *        its key. Up to gui_treedb 1.5.2 it was one text, and it stayed
 *        in the language it was drawn in until the next reload.
 *      - What the browser answers late (the clipboard, a file) after the
 *        page was left does nothing, and a dialog of the page closes with
 *        it. Up to gui_treedb 1.6.9 the answer was sent to a view that was
 *        gone, and an OK of the paste box too.
 *
 *          Copyright (c) 2026, ArtGins.
 *          All Rights Reserved.
 ***********************************************************************/
import {describe, test, expect, beforeAll, beforeEach, afterEach, vi} from "vitest";

globalThis.ResizeObserver = class {
    observe() {
    }
    unobserve() {
    }
    disconnect() {
    }
};

const tables = vi.hoisted(() => []);
const modals = vi.hoisted(() => []);
vi.mock("tabulator-tables", () => {
    class FakeTabulator {
        constructor(el, options) {
            this.element = el;
            this.options = options;
            this.data = [];
            this.header_filters = {};
            this.filter_refreshes = 0;
            this.reformats = 0;
            this.reformatted = [];
            tables.push(this);
        }
        on(ev, fn) {
            if(ev === "tableBuilt") {
                fn();
            }
        }
        setData(d) {
            this.data = d;
            return Promise.resolve();
        }
        replaceData(d) {
            this.data = d;
            return Promise.resolve();
        }
        getData() {
            return this.data;
        }
        getRows() {
            return this.data.map((d) => this.getRow(d.id));
        }
        getRow(id) {
            return {
                reformat: () => {
                    this.reformats++;
                    this.reformatted.push(id);
                },
            };
        }
        getHeaderFilterValue(field) {
            return this.header_filters[field] || "";
        }
        refreshFilter() {
            this.filter_refreshes++;
        }
        setColumns(columns) {
            this.options.columns = columns;
        }
        setFilter() {
        }
        clearFilter() {
        }
        destroy() {
        }
    }
    return {TabulatorFull: FakeTabulator, Tabulator: FakeTabulator};
});

/*  What reads Tabulator's own DOM: nothing of it here.  */
vi.mock("@yuneta/gobj-ui/src/yui_tabulator_i18n.js", () => ({
    yui_tabulator_lang: () => ({}),
    yui_tabulator_relocalize: () => {},
    yui_tabulator_name_filters: () => {},
}));
vi.mock("@yuneta/gobj-ui/src/yui_table_filter_clear.js", () => ({
    yui_table_filter_clear: () => {},
}));
vi.mock("@yuneta/gobj-ui/src/yui_inputs.js", () => ({
    attach_clear: () => {},
}));
vi.mock("@yuneta/gobj-ui/src/shell_modals.js", () => ({
    yui_shell_confirm_yesno: () => {},
    yui_shell_confirm_danger: () => {},
    yui_shell_show_modal: (shell, $content, opts) => {
        const modal = {
            opts: opts,
            open: true,
            close() {
                modal.open = false;
                opts.on_close();
            }
        };
        modals.push(modal);
        return modal;
    },
}));

const test_shell = vi.hoisted(() => ({shell: null}));
vi.mock("@yuneta/gobj-ui/src/c_yui_shell.js", () => ({
    yui_shell_of: () => test_shell.shell,
}));

const {default: i18next} = await import("i18next");
const {en} = await import("./locales/en.js");
const {es} = await import("./locales/es.js");

const {
    SDATA_END, event_flag_t,
    gclass_create,
    gobj_start_up, gobj_create_yuno, gobj_create_service, gobj_create,
    db_load_persistent_attrs, db_save_persistent_attrs,
    db_remove_persistent_attrs, db_list_persistent_attrs,
    gobj_start, gobj_stop, gobj_destroy, gobj_send_event, gobj_publish_event,
    gobj_read_attr, gobj_find_service,
    set_log_callback,
    register_c_timer,
} = await import("@yuneta/gobj-js");
const {register_c_treedb_config} = await import("./c_treedb_config.js");
const {register_c_treedb_links} = await import("./c_treedb_links.js");
const {register_c_treedb_connections} = await import("./c_treedb_connections.js");

const logged = [];
let yuno = null;
let host = null;
let view = null;
let n_views = 0;

const CONNECTIONS = [
    {id: "c1", label: "north", url: "wss://north:1600", remote_yuno_role: "r",
     remote_yuno_service: "s", enabled: false, browse: true},
    {id: "c2", label: "south", url: "wss://south:1600", remote_yuno_role: "r",
     remote_yuno_service: "s", enabled: true},
];

beforeAll(async () => {
    await i18next.init({lng: "en", keySeparator: false, nsSeparator: false, resources: {en, es}});
    /*  The persistence of the app (localStorage): C_TREEDB_CONFIG keeps
     *  the connections there.  */
    gobj_start_up(null, db_load_persistent_attrs, db_save_persistent_attrs,
        db_remove_persistent_attrs, db_list_persistent_attrs, null, null);
    set_log_callback((level, msg) => {
        logged.push({level: String(level), msg: String(msg)});
    });
    register_c_timer();
    register_c_treedb_config();
    register_c_treedb_links();
    register_c_treedb_connections();

    gclass_create("C_TEST_HOST", [], [["ST_IDLE", []]], {}, 0, [SDATA_END()], {}, 0, 0, 0, 0);
    gclass_create("C_TEST_SHELL", [["EV_LANGUAGE_CHANGED", event_flag_t.EVF_OUTPUT_EVENT]],
        [["ST_IDLE", []]], {}, 0, [SDATA_END()], {}, 0, 0, 0, 0);

    yuno = gobj_create_yuno("connections_yuno", "C_TEST_HOST", {});
    gobj_start(yuno);
    const config = gobj_create_service("treedb_config", "C_TREEDB_CONFIG", {}, yuno);
    gobj_start(config);
    const links = gobj_create_service("treedb_links", "C_TREEDB_LINKS", {}, yuno);
    gobj_start(links);
    test_shell.shell = gobj_create_service("shell", "C_TEST_SHELL", {}, yuno);
    gobj_start(test_shell.shell);
    host = gobj_create("host", "C_TEST_HOST", {}, yuno);
});

beforeEach(async () => {
    logged.length = 0;
    tables.length = 0;
    modals.length = 0;
    await i18next.changeLanguage("en");
    const config = gobj_find_service("treedb_config", true);
    gobj_send_event(config, "EV_SET_CONNECTIONS", {connections: CONNECTIONS}, host);
    view = gobj_create(`connections_${++n_views}`, "C_TREEDB_CONNECTIONS", {}, host);
    gobj_start(view);
    /*  The first load is a promise of the table (setData).  */
    await new Promise((resolve) => {
        setTimeout(resolve, 0);
    });
});

function leave_the_page()
{
    if(view) {
        gobj_stop(view);
        gobj_destroy(view);
        view = null;
    }
}

afterEach(leave_the_page);

function table()
{
    return gobj_read_attr(view, "tabulator");
}

function column(field)
{
    return table().options.columns.find((c) => c.field === field);
}

function row(conn_id)
{
    return table().data.find((r) => r.conn_id === conn_id);
}

/*  A posted event is delivered on the next turn of the loop.  */
function next_turn()
{
    return new Promise((resolve) => {
        setTimeout(resolve, 0);
    });
}

function errors()
{
    return logged.filter((l) => l.level === "error").map((l) => l.msg);
}

describe("the status column", () => {

    test("has a filter, which searches the words the cell shows", () => {
        const status = column("_status");
        expect(status.headerFilter).toBe("input");
        expect(typeof status.headerFilterFunc).toBe("function");
        expect(status.minWidth).toBeGreaterThanOrEqual(150);

        /*  c1 is not enabled: "Disconnected"; c2 is enabled, no link up:
         *  "Connecting…".  */
        expect(status.formatter({getData: () => row("c1")})).toContain("Disconnected");
        expect(status.headerFilterFunc("disconn", undefined, row("c1"))).toBe(true);
        expect(status.headerFilterFunc("disconn", undefined, row("c2"))).toBe(false);
        expect(status.headerFilterFunc("CONNECTING", undefined, row("c2"))).toBe(true);
        expect(status.headerFilterFunc("", undefined, row("c1"))).toBe(true);
        expect(errors()).toEqual([]);
    });

    test("searches the words in the language of the page", async () => {
        await i18next.changeLanguage("es");
        gobj_publish_event(test_shell.shell, "EV_LANGUAGE_CHANGED", {});
        const status = column("_status");
        expect(status.headerFilterFunc("desconec", undefined, row("c1"))).toBe(true);
        expect(status.headerFilterFunc("disconn", undefined, row("c1"))).toBe(false);
    });

    /*  "Connected" is inside "Disconnected", and "Conectado" inside
     *  "Desconectado": a search of a part of the text could not isolate the
     *  connected ones. The term is searched from the start of a word.  */
    test("isolates the connected ones, in both languages", async () => {
        const status = column("_status");
        const text = (d) => status.formatter({getData: () => d});
        expect(text(row("c1"))).toContain("Disconnected");
        expect(status.headerFilterFunc("connected", undefined, row("c1"))).toBe(false);
        expect(status.headerFilterFunc("Connecting", undefined, row("c2"))).toBe(true);
        expect(status.headerFilterFunc("connected", undefined, row("c2"))).toBe(false);
        expect(status.headerFilterFunc("conn", undefined, row("c2"))).toBe(true);
        expect(status.headerFilterFunc("necting", undefined, row("c2"))).toBe(false);
        expect(status.headerFilterFunc("  ", undefined, row("c1"))).toBe(true);

        await i18next.changeLanguage("es");
        gobj_publish_event(test_shell.shell, "EV_LANGUAGE_CHANGED", {});
        const es_status = column("_status");
        expect(es_status.headerFilterFunc("conectado", undefined, row("c1"))).toBe(false);
        expect(es_status.headerFilterFunc("desconectado", undefined, row("c1"))).toBe(true);
        expect(es_status.headerFilterFunc("conectando", undefined, row("c2"))).toBe(true);
        expect(es_status.headerFilterFunc("conectado", undefined, row("c2"))).toBe(false);
    });

    test("a link going up or down repaints its row, and asks the filter again when it filters", async () => {
        const links = gobj_find_service("treedb_links", true);
        gobj_send_event(view, "EV_ON_OPEN", {conn_id: "c2"}, links);
        await next_turn();
        expect(table().filter_refreshes).toBe(0);
        expect(table().reformatted).toEqual(["c2"]);

        table().header_filters._status = "conn";
        gobj_send_event(view, "EV_ON_CLOSE", {conn_id: "c2"}, links);
        expect(table().reformatted).toEqual(["c2", "c2"]);
        await next_turn();
        expect(table().filter_refreshes).toBe(1);
        expect(errors()).toEqual([]);
    });

    /*  N link events in one turn (a backend that goes down closes every
     *  link at once) cost ONE pass of the filter, not N: each pass asks
     *  the status of every row. Up to gui_treedb 1.5.2 it was N.  */
    test("a burst of link events asks the filter once", async () => {
        const links = gobj_find_service("treedb_links", true);
        table().header_filters._status = "conn";
        for(let i = 0; i < 5; i++) {
            gobj_send_event(view, "EV_ON_CLOSE", {conn_id: "c1"}, links);
            gobj_send_event(view, "EV_ON_OPEN", {conn_id: "c2"}, links);
        }
        expect(table().reformats).toBe(10);
        await next_turn();
        expect(table().filter_refreshes).toBe(1);

        /*  A later burst is a later pass.  */
        gobj_send_event(view, "EV_ON_CLOSE", {conn_id: "c2"}, links);
        await next_turn();
        expect(table().filter_refreshes).toBe(2);
        expect(errors()).toEqual([]);
    });

    test("a pass asked for while the filter is cleared does nothing", async () => {
        const links = gobj_find_service("treedb_links", true);
        table().header_filters._status = "conn";
        gobj_send_event(view, "EV_ON_CLOSE", {conn_id: "c1"}, links);
        table().header_filters._status = "";
        await next_turn();
        expect(table().filter_refreshes).toBe(0);
        expect(errors()).toEqual([]);
    });
});

describe("the count over the table", () => {

    test("says how many are marked to browse, and changes language", async () => {
        const $count = gobj_read_attr(view, "$container").querySelector(".CONNECTIONS_COUNT");
        expect($count.textContent).toBe("1 to browse");

        await i18next.changeLanguage("es");
        gobj_publish_event(test_shell.shell, "EV_LANGUAGE_CHANGED", {});
        expect($count.textContent).toBe("1 a examinar");
        expect(errors()).toEqual([]);
    });
});

describe("the page is left while the browser works", () => {

    const EXPORT = JSON.stringify({connections: [
        {label: "east", url: "wss://east:1600", remote_yuno_role: "r", remote_yuno_service: "s"}
    ]});

    /*  A promise of the browser that the test settles when it wants  */
    function browser_promise()
    {
        let settle = null;
        const promise = new Promise((resolve, reject) => {
            settle = {resolve, reject};
        });
        return Object.assign(settle, {promise});
    }

    function connections()
    {
        return gobj_read_attr(gobj_find_service("treedb_config", true), "connections").length;
    }

    function paste(promise)
    {
        Object.defineProperty(navigator, "clipboard",
            {configurable: true, value: {readText: () => promise}});
        gobj_send_event(view, "EV_PASTE_CONNS", {}, view);
    }

    function pick_file(promise)
    {
        const $file = gobj_read_attr(view, "$container").querySelector("input[type=file]");
        Object.defineProperty($file, "files", {configurable: true, value: [{text: () => promise}]});
        Object.defineProperty($file, "value", {configurable: true, writable: true, value: ""});
        $file.dispatchEvent(new Event("change"));
    }

    test("the clipboard answers with the page there: the connection is added", async () => {
        const clipboard = browser_promise();
        paste(clipboard.promise);
        clipboard.resolve(EXPORT);
        await next_turn();
        expect(connections()).toBe(CONNECTIONS.length + 1);
        expect(errors()).toEqual([]);
    });

    test.each([
        ["the clipboard answers",       paste,      "resolve"],
        ["the clipboard is refused",    paste,      "reject"],
        ["the file is read",            pick_file,  "resolve"],
        ["the file cannot be read",     pick_file,  "reject"],
    ])("%s after the page was left: nothing", async (name, ask, how) => {
        const answer = browser_promise();
        ask(answer.promise);
        leave_the_page();
        answer[how](EXPORT);
        await next_turn();
        expect(connections()).toBe(CONNECTIONS.length);
        expect(modals).toEqual([]);
        expect(errors()).toEqual([]);
    });

    test.each([
        ["EV_CONNECT_MANY", "CONNECTIONS_CONNECT_DIALOG"],
        ["EV_DELETE_MANY",  "CONNECTIONS_DELETE_DIALOG"],
        ["EV_PASTE_CONNS",  "CONNECTIONS_PASTE_DIALOG"],
    ])("the dialog of %s closes with the page", async (event, logical_class) => {
        Object.defineProperty(navigator, "clipboard", {configurable: true, value: null});
        gobj_send_event(view, event, {}, view);
        expect(modals.map((m) => [m.opts.logical_class, m.open])).toEqual([[logical_class, true]]);
        leave_the_page();
        expect(modals[0].open).toBe(false);
        expect(errors()).toEqual([]);
    });
});
