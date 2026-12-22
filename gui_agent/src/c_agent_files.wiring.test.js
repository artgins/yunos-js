/***********************************************************************
 *          c_agent_files.wiring.test.js
 *
 *      The files of a node (C_AGENT_FILES) driven through its FSM: the
 *      route that lists a directory, the read of a file chunk by chunk,
 *      and the link that comes and goes. The link, the shell and the
 *      table are doubles. What is asserted is what the view SENDS, what
 *      each answer of the node does, and that no answer leaves the view
 *      in a state that waits for nothing.
 *
 *          Copyright (c) 2026, ArtGins.
 *          All Rights Reserved.
 ***********************************************************************/
import {describe, test, expect, beforeAll, beforeEach, vi} from "vitest";
import {install_dom_double} from "../test/dom_double.js";

install_dom_double();

/*  yui_toolbar() watches its width with a ResizeObserver: the document
 *  double has none.  */
if(typeof globalThis.ResizeObserver === "undefined") {
    globalThis.ResizeObserver = class {
        observe() {
        }
        unobserve() {
        }
        disconnect() {
        }
    };
}

const modals = [];
vi.mock("@yuneta/gobj-ui/src/shell_modals.js", () => ({
    yui_shell_show_modal: (shell, $content, opts) => {
        modals.push({$content, opts});
        return {close() {
        }};
    },
}));

const test_shell = {shell: null, routes: []};
vi.mock("@yuneta/gobj-ui/src/c_yui_shell.js", () => ({
    yui_shell_of: () => test_shell.shell,
    yui_shell_navigate: (shell, route) => {
        test_shell.routes.push(route);
    },
}));

vi.mock("@yuneta/gobj-ui/src/yui_tabulator_i18n.js", () => ({
    yui_tabulator_lang: () => ({}),
    yui_tabulator_relocalize: () => {},
    /*  read by yui_table_standard.js, the standard table  */
    yui_tabulator_name_filters: () => {},
}));

vi.mock("tabulator-tables", () => ({
    TabulatorFull: class {
        constructor(el, options) {
            this.options = options;
            this.data = [];
            this.handlers = {};
        }
        on(ev, fn) {
            this.handlers[ev] = fn;
            if(ev === "tableBuilt") {
                fn();
            }
        }
        setData(d) {
            this.data = d;
        }
        setColumns(columns) {
            this.options.columns = columns;
        }
        destroy() {}
    }
}));

const {
    SDATA, SDATA_END, data_type_t, event_flag_t,
    gclass_create,
    gobj_start_up, gobj_create_yuno, gobj_create, gobj_create_service,
    gobj_start, gobj_stop, gobj_destroy, gobj_send_event, gobj_publish_event, gobj_change_state,
    gobj_current_state, gobj_read_attr,
    set_log_callback,
    register_c_timer,
} = await import("@yuneta/gobj-js");
const {register_c_agent_files} = await import("./c_agent_files.js");
const {FILES_DOWNLOAD_MAX} = await import("./files_helpers.js");

const BASE = "/files/node/node-a";
const CHUNK = 8388608;
const logged = [];
const sent = [];

let host = null;
let link = null;
let iev = null;
let view = null;
let n_views = 0;

beforeAll(async () => {
    /*  No resources: t() answers each key, which is what is asserted.  */
    const i18next = (await import("i18next")).default;
    await i18next.init({lng: "en", resources: {}});
    gobj_start_up(null, null, null, null, null, null, null);
    set_log_callback((level, msg) => {
        logged.push({level: String(level), msg: String(msg)});
    });
    register_c_timer();
    register_c_agent_files();

    gclass_create("C_TEST_HOST", [], [["ST_IDLE", []]], {}, 0, [SDATA_END()], {}, 0, 0, 0, 0);
    gclass_create("C_TEST_SHELL", [
        ["EV_LANGUAGE_CHANGED", event_flag_t.EVF_OUTPUT_EVENT],
        ["EV_ROUTE_CHANGED",    event_flag_t.EVF_OUTPUT_EVENT]
    ], [["ST_IDLE", []]], {}, 0, [SDATA_END()], {}, 0, 0, 0, 0);
    gclass_create("C_TEST_IEV", [], [["ST_SESSION", []], ["ST_DISCONNECTED", []]],
        {mt_command_parser: (gobj, command, kw) => {
            sent.push(kw);
            return null;
        }}, 0, [SDATA_END()], {}, 0, 0, 0, 0);
    gclass_create("C_TEST_LINK", [
        ["EV_ON_OPEN",           event_flag_t.EVF_OUTPUT_EVENT],
        ["EV_ON_CLOSE",          event_flag_t.EVF_OUTPUT_EVENT],
        ["EV_MT_COMMAND_ANSWER", event_flag_t.EVF_OUTPUT_EVENT]
    ], [["ST_IDLE", []]], {}, 0,
        [SDATA(data_type_t.DTP_POINTER, "iev", 0, null, "session"), SDATA_END()], {}, 0, 0, 0, 0);

    const yuno = gobj_create_yuno("files_yuno", "C_TEST_HOST", {});
    gobj_start(yuno);
    iev = gobj_create_service("iev", "C_TEST_IEV", {}, yuno);
    link = gobj_create_service("agent_link", "C_TEST_LINK", {iev: iev}, yuno);
    test_shell.shell = gobj_create_service("shell", "C_TEST_SHELL", {}, yuno);
    host = gobj_create("host", "C_TEST_HOST", {}, yuno);
});

beforeEach(() => {
    if(view) {
        gobj_stop(view);
        gobj_destroy(view);
    }
    gobj_change_state(iev, "ST_SESSION");
    logged.length = 0;
    sent.length = 0;
    modals.length = 0;
    test_shell.routes.length = 0;
    view = gobj_create(`files_${++n_views}`, "C_AGENT_FILES", {node: "node-a", base_route: BASE}, host);
    gobj_start(view);
});

function link_down()
{
    gobj_change_state(iev, "ST_DISCONNECTED");
    gobj_publish_event(link, "EV_ON_CLOSE", {});
}

function link_up()
{
    gobj_change_state(iev, "ST_SESSION");
    gobj_publish_event(link, "EV_ON_OPEN", {});
}

function route(subpath)
{
    gobj_publish_event(test_shell.shell, "EV_ROUTE_CHANGED", {base: BASE, subpath: subpath});
}

/*  The answer of the node to the last request sent, as the link
 *  re-publishes it.  */
function answer(data, result = 0, comment = "")
{
    const kw = sent[sent.length - 1];
    gobj_publish_event(link, "EV_MT_COMMAND_ANSWER", {
        result: result, comment: comment, data: data,
        __md_iev__: Object.assign({}, kw.__md_iev__, {command_stack: [{command: kw.cmd2agent, kw: {}}]})
    });
}

const ENTRIES = [
    {name: "etc", type: "directory", size: 4096, mtime: 1766188800, mode: "0755"},
    {name: "a \"b\"<i>.txt", type: "file", size: 5, mtime: 1766188800, mode: "0644"},
    {name: "log", type: "link", target: "/var/log", target_type: "directory", mode: "0777"},
    {name: "ctl", type: "fifo", size: 0, mtime: 1766188800, mode: "0600"},
    {name: "caf?", type: "file", size: 1, mtime: 1766188800, mode: "0644", name_not_utf8: true}
];

function list_root()
{
    route("");
    answer({path: "/", entries: ENTRIES, total: ENTRIES.length});
    sent.length = 0;
}

const b64 = (text) => btoa(text);

/*  A chunk of a file, as read-file-chunk of the node answers it  */
function chunk(offset, text, more)
{
    return Object.assign({path: "/f", offset: offset, length: text.length, size: 1000, mtime: 1,
        eof: false, content64: b64(text)}, more || {});
}

const message = () => gobj_read_attr(view, "$container").querySelector(".FILES_MESSAGE").textContent;
const state = () => gobj_current_state(view);
const errors = () => logged.filter((l) => l.level === "error").map((l) => l.msg);
const download = (path) => gobj_send_event(view, "EV_DOWNLOAD_FILE", {path: path}, view);

describe("the link that comes and goes", () => {

    test("a tab lists what its route says, once", () => {
        expect(sent).toEqual([]);
        link_up();              /*  its route comes later, and lists the directory  */
        expect(sent).toEqual([]);
        route("etc/nginx");
        expect(sent.map((kw) => [kw.agent_id, kw.cmd2agent, kw.path]))
            .toEqual([["node-a", "list-directory", "/etc/nginx"]]);
        answer({path: "/etc/nginx", entries: [], total: 0});
        expect(state()).toBe("ST_IDLE");
        route("etc/nginx");
        expect(sent.length).toBe(1);
        expect(errors()).toEqual([]);
    });

    test("a tab opened with the link down lists its directory when the link is up", () => {
        link_down();
        route("etc");
        expect(sent).toEqual([]);
        expect(message()).toBe("not connected");
        link_up();
        expect(sent.map((kw) => kw.path)).toEqual(["/etc"]);
        answer({path: "/etc", entries: [], total: 0});
        expect(message()).toBe("");
        expect(state()).toBe("ST_IDLE");
    });

    test("a link that falls during the first listing: the listing again when it is up", () => {
        route("etc");
        expect(state()).toBe("ST_LISTING");
        link_down();
        expect(state()).toBe("ST_IDLE");
        link_up();
        expect(sent.map((kw) => kw.path)).toEqual(["/etc", "/etc"]);
    });
});

describe("a download is as big as the node said", () => {

    test("chunk by chunk, saved whole", async () => {
        const saved = [];
        const create = URL.createObjectURL;
        URL.createObjectURL = (blob) => {
            saved.push(blob);
            return "blob:x";
        };
        try {
            list_root();
            download("/f");
            expect(sent.map((kw) => [kw.offset, kw.length])).toEqual([[0, CHUNK]]);
            answer(chunk(0, "hello ", {size: 11}));
            expect(message()).toContain("6 B / 11 B");
            expect(sent[1].offset).toBe(6);
            answer(chunk(6, "w\u00ffrld", {size: 11, eof: true}));
        } finally {
            URL.createObjectURL = create;
        }
        expect(state()).toBe("ST_IDLE");
        expect(message()).toContain("downloaded");
        expect(saved.length).toBe(1);
        const bytes = new Uint8Array(await saved[0].arrayBuffer());
        expect(Array.from(bytes)).toEqual(Array.from("hello w\u00ffrld").map((c) => c.charCodeAt(0)));
        expect(errors()).toEqual([]);
    });

    test("a node that never ends the file is stopped at the size it said", () => {
        list_root();
        download("/f");
        answer(chunk(0, "12345", {size: 8}));
        expect(state()).toBe("ST_READING");
        answer(chunk(5, "12345", {size: 8}));
        expect(state()).toBe("ST_IDLE");
        expect(sent.length).toBe(2);
        expect(message()).toContain("cannot read the file");
        expect(errors().length).toBe(1);
    });

    test("a node that says no size, or one too big, is not read", () => {
        list_root();
        for(const size of [undefined, null, "8", NaN, -1]) {
            sent.length = 0;
            logged.length = 0;
            download("/f");
            answer(chunk(0, "12345", {size: size}));
            expect(state()).toBe("ST_IDLE");
            expect(sent.length).toBe(1);
            expect(message()).toContain("cannot read the file");
            expect(errors().length).toBe(1);
        }
        logged.length = 0;
        download("/f");
        answer(chunk(0, "12345", {size: FILES_DOWNLOAD_MAX + 1}));
        expect(state()).toBe("ST_IDLE");
        expect(message()).toContain("file too big to download here");
        expect(errors()).toEqual([]);
    });

    test("a chunk bigger than the one asked is refused, in a view too", () => {
        list_root();
        gobj_send_event(view, "EV_OPEN_ENTRY", {path: `/${ENTRIES[1].name}`}, view);
        const text = "x".repeat(sent[0].length + 1);
        answer(chunk(0, text, {size: text.length, eof: true}));
        expect(state()).toBe("ST_IDLE");
        expect(modals.length).toBe(0);
        expect(errors().length).toBe(1);
    });
});

describe("a chunk that is not base64", () => {

    test("says so and ends the read", () => {
        list_root();
        for(const content64 of ["%%%", "abcde", "\u00f1", {a: 1}]) {
            logged.length = 0;
            download("/f");
            answer(chunk(0, "12345", {content64: content64}));
            expect(state()).toBe("ST_IDLE");
            expect(message()).toContain("cannot read the file");
            expect(errors().length).toBe(1);
        }
        /*  and the view goes on  */
        download("/f");
        expect(state()).toBe("ST_READING");
    });
});

describe("an entry is opened from the keyboard", () => {

    function name_html(r)
    {
        const column = gobj_read_attr(view, "tabulator").options.columns.find((c) => c.field === "name");
        return column.formatter({getRow: () => ({getData: () => r})});
    }

    test("the name of what can be opened is a button that says what it does", () => {
        list_root();
        const rows = gobj_read_attr(view, "tabulator").data;
        const html_of = (name) => name_html(rows.find((r) => r.name === name));

        expect(html_of("etc")).toMatch(/<button type="button" class="FILES_NAME FILES_OPENER[^"]*" title="open the directory" data-i18n-title="open the directory" aria-label="etc, open the directory">etc<\/button>/);
        expect(html_of("log")).toContain('aria-label="log, open the directory"');
        expect(html_of(ENTRIES[1].name)).toContain(
            'title="show the file" data-i18n-title="show the file" ' +
            'aria-label="a &quot;b&quot;&lt;i&gt;.txt, show the file">a &quot;b&quot;&lt;i&gt;.txt</button>');
        /*  What cannot be opened offers nothing  */
        for(const name of ["ctl", "caf?"]) {
            expect(html_of(name)).not.toContain("<button");
            expect(html_of(name)).toContain(name);
        }
    });

    test("one click, of the pointer or of the keyboard, is one event", () => {
        list_root();
        const table = gobj_read_attr(view, "tabulator");
        const row = {getData: () => table.data.find((r) => r.name === "etc")};
        /*  The click of the button reaches the row, as any other  */
        table.handlers.rowClick({target: {closest: () => null}}, row);
        expect(test_shell.routes).toEqual([`${BASE}/etc`]);
    });
});
