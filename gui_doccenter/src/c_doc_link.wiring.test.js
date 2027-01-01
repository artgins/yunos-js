/***********************************************************************
 *          c_doc_link.wiring.test.js
 *
 *      The one connection to the yuno: what it asks for and when, what it
 *      keeps of the answers, and what it forgets.
 *
 *      Driven through the real C_DOC_LINK; the transport is a double that
 *      keeps the commands it is given.
 *
 *          Copyright (c) 2027, ArtGins.
 *          All Rights Reserved.
 ***********************************************************************/
import {describe, test, expect, beforeAll, beforeEach, afterEach} from "vitest";
import {
    SDATA, SDATA_END, data_type_t, event_flag_t,
    gclass_create,
    gobj_start_up, gobj_create_yuno, gobj_create, gobj_create_service,
    gobj_start, gobj_stop, gobj_stop_tree, gobj_destroy,
    gobj_send_event, gobj_publish_event, gobj_subscribe_event,
    gobj_read_attr, gobj_read_pointer_attr, gobj_current_state,
    set_log_callback,
} from "@yuneta/gobj-js";
import {register_c_doc_link} from "./c_doc_link.js";

const OUTPUT = ["EV_ON_OPEN", "EV_ON_CLOSE", "EV_ON_OPEN_ERROR", "EV_ON_ID_NAK",
    "EV_SOURCES", "EV_DOCUMENTS", "EV_DOCUMENT"];

const logged = [];
let commands = [];      /*  {command, params} given to the transport  */
let heard = [];         /*  {event, kw} published by the link  */
let yuno = null;
let link = null;

beforeAll(() => {
    gobj_start_up(null, null, null, null, null, null, null);
    set_log_callback((level, msg) => {
        logged.push({level: String(level), msg: String(msg)});
    });
    register_c_doc_link();
    gclass_create("C_TEST_YUNO", [], [["ST_IDLE", []]], {}, 0, [SDATA_END()], {}, 0, 0, 0, 0);
    gclass_create("C_TEST_VIEW", OUTPUT.map((event) => [event, 0]),
        [["ST_IDLE", OUTPUT.map((event) => [event, (gobj, ev, kw) => {
            heard.push({event: ev, kw: kw});
            return 0;
        }, null])]], {}, 0, [SDATA_END()], {}, 0, 0, 0, 0);

    const publish = (out) => (gobj, event, kw) => gobj_publish_event(gobj, out, kw);
    gclass_create(
        "C_IEVENT_CLI",
        [
            ["EV_ON_OPEN", event_flag_t.EVF_OUTPUT_EVENT],
            ["EV_ON_CLOSE", event_flag_t.EVF_OUTPUT_EVENT],
            ["EV_ON_OPEN_ERROR", event_flag_t.EVF_OUTPUT_EVENT],
            ["EV_ON_ID_NAK", event_flag_t.EVF_OUTPUT_EVENT],
            ["EV_SOURCE_UPDATED", event_flag_t.EVF_OUTPUT_EVENT],
            ["EV_FAKE_OPEN", 0],
            ["EV_FAKE_CLOSE", 0],
        ],
        [["ST_IDLE", [
            ["EV_FAKE_OPEN", publish("EV_ON_OPEN"), null],
            ["EV_FAKE_CLOSE", publish("EV_ON_CLOSE"), null],
        ]]],
        {
            mt_create: (gobj) => {
                gobj_subscribe_event(gobj, null, {}, gobj_read_pointer_attr(gobj, "subscriber"));
            },
            mt_command_parser: (gobj, command, kw) => {
                commands.push({command: command, params: kw.__md_command__});
                return null;
            },
        },
        0,
        [
            SDATA(data_type_t.DTP_STRING, "url", 0, "", ""),
            SDATA(data_type_t.DTP_STRING, "remote_yuno_role", 0, "", ""),
            SDATA(data_type_t.DTP_STRING, "remote_yuno_service", 0, "", ""),
            SDATA(data_type_t.DTP_STRING, "remote_yuno_name", 0, "", ""),
            SDATA(data_type_t.DTP_STRING, "jwt", 0, "", ""),
            SDATA(data_type_t.DTP_POINTER, "subscriber", 0, null, ""),
            SDATA_END()
        ],
        {}, 0, 0, 0, 0
    );

    yuno = gobj_create_yuno("link_yuno", "C_TEST_YUNO", {});
    gobj_start(yuno);
});

beforeEach(() => {
    link = gobj_create_service("doc_link", "C_DOC_LINK", {}, yuno);
    const view = gobj_create("view", "C_TEST_VIEW", {}, yuno);
    gobj_start(view);
    gobj_subscribe_event(link, null, {}, view);
    gobj_start(link);
    logged.length = 0;
    commands = [];
    heard = [];
    return () => {
        gobj_destroy(view);
    };
});

afterEach(() => {
    gobj_stop_tree(link);
    gobj_destroy(link);
    expect(logged.filter((l) => l.level === "error")).toEqual([]);
});


/***************************************************************
 *  The yuno, as this page sees it
 ***************************************************************/
function transport()
{
    return gobj_read_attr(link, "iev");
}

function open()
{
    gobj_send_event(transport(), "EV_FAKE_OPEN", {username: "ana"}, yuno);
}

function close()
{
    gobj_send_event(transport(), "EV_FAKE_CLOSE", {}, yuno);
}

function answer(command, params, data, comment)
{
    gobj_send_event(link, "EV_MT_COMMAND_ANSWER", {
        result:     comment ? -1 : 0,
        comment:    comment || "",
        data:       data,
        __md_iev__: {command_stack: [{command: command, kw: params}]}
    }, transport());
}

function row(source, more)
{
    return {source: source, title: `The ${source}`, reading: false, documents: 0, ...more};
}

function documents(source, paths)
{
    return {
        ...row(source),
        documents: paths.map((path) => ({path: path, title: `**${path}**`, changed_at: 1, size: 1})),
        home:      [],
        skipped:   []
    };
}

/*  What was asked since the last time, as "command source [document]"  */
function asked()
{
    return commands.splice(0).map(({command, params}) =>
        [command, params.source, params.document].filter(Boolean).join(" "));
}

function events_heard()
{
    return heard.splice(0).map(({event}) => event);
}

/*  A session with the sources `sources`, with nothing asked  */
function session(...sources)
{
    open();
    answer("list-sources", {}, sources.map((source) => row(source)));
    commands = [];
    heard = [];
}


describe("the start of a session", () => {

    test("asks which sources there are, and nothing before the answer", () => {
        gobj_send_event(link, "EV_LOAD_SOURCE", {source: "team"}, yuno);
        gobj_send_event(link, "EV_READ_DOCUMENT", {source: "team", path: "a.md"}, yuno);
        expect(asked()).toEqual([]);

        open();
        expect(gobj_current_state(link)).toBe("ST_WAIT_SOURCES");
        gobj_send_event(link, "EV_LOAD_SOURCE", {source: "team"}, yuno);
        expect(asked()).toEqual(["list-sources"]);
        expect(gobj_read_attr(link, "sources")).toBe(null);

        answer("list-sources", {}, [row("team")]);
        expect(gobj_current_state(link)).toBe("ST_SESSION");
        expect(asked()).toEqual(["list-documents team", "get-document team a.md"]);
        expect(gobj_read_attr(link, "sources").map((r) => r.source)).toEqual(["team"]);
    });

    test("a user who may not even ask has no source: it is not an error of the page", () => {
        open();
        answer("list-sources", {}, null, "No permission");
        expect(gobj_read_attr(link, "sources")).toEqual([]);
        expect(events_heard()).toEqual(["EV_ON_OPEN", "EV_SOURCES"]);
        expect(logged.some((l) => l.level === "warning" && l.msg.includes("No permission"))).toBe(true);
    });

    test("what the yuno says before that answer changes nothing", () => {
        open();
        commands = [];
        gobj_send_event(link, "EV_SOURCE_UPDATED", {...row("team"), changed: true}, transport());
        expect(asked()).toEqual([]);
        expect(gobj_read_attr(link, "sources")).toBe(null);
    });
});

describe("the documents of a source", () => {

    test("asked once by two views; their titles are kept as plain text", () => {
        session("team");
        gobj_send_event(link, "EV_LOAD_SOURCE", {source: "team"}, yuno);
        gobj_send_event(link, "EV_LOAD_SOURCE", {source: "team"}, yuno);
        expect(asked()).toEqual(["list-documents team"]);

        answer("list-documents", {source: "team"}, documents("team", ["a.md"]));
        expect(gobj_read_attr(link, "lists").team.documents[0].title).toBe("a.md");
        expect(gobj_read_attr(link, "sources")[0].documents).toBe(1);
        expect(events_heard()).toEqual(["EV_SOURCES", "EV_DOCUMENTS"]);
    });

    test("the first list of a session asks for a read of the origin, the next ones do not", () => {
        session("team");
        gobj_send_event(link, "EV_LOAD_SOURCE", {source: "team"}, yuno);
        answer("list-documents", {source: "team"}, documents("team", []));
        expect(asked()).toEqual(["list-documents team", "refresh-source team"]);

        gobj_send_event(link, "EV_LOAD_SOURCE", {source: "team"}, yuno);
        answer("list-documents", {source: "team"}, documents("team", []));
        expect(asked()).toEqual(["list-documents team"]);
    });

    test("a list that could not be read is said, and can be asked again", () => {
        session("team");
        gobj_send_event(link, "EV_LOAD_SOURCE", {source: "team"}, yuno);
        answer("list-documents", {source: "team"}, null, "Source not found");
        expect(heard).toEqual([expect.objectContaining({event: "EV_DOCUMENTS"})]);
        expect(heard[0].kw.error).toBe("Source not found");
        commands = [];
        gobj_send_event(link, "EV_LOAD_SOURCE", {source: "team"}, yuno);
        expect(asked()).toEqual(["list-documents team"]);
    });

    test("a list that is refused takes the one that was known, and no other", () => {
        session("team", "manual");
        for(const source of ["team", "manual"]) {
            gobj_send_event(link, "EV_LOAD_SOURCE", {source: source}, yuno);
            answer("list-documents", {source: source}, documents(source, ["a.md"]));
        }
        gobj_send_event(link, "EV_LOAD_SOURCE", {source: "team"}, yuno);
        answer("list-documents", {source: "team"}, null, "Source not found");
        expect(Object.keys(gobj_read_attr(link, "lists"))).toEqual(["manual"]);
    });
});

describe("one document", () => {

    test("the answer of one that was left is not published", () => {
        session("team");
        gobj_send_event(link, "EV_READ_DOCUMENT", {source: "team", path: "a.md"}, yuno);
        gobj_send_event(link, "EV_READ_DOCUMENT", {source: "team", path: "b.md"}, yuno);
        answer("get-document", {source: "team", document: "a.md"}, {path: "a.md", content: "A"});
        expect(events_heard()).toEqual([]);
        answer("get-document", {source: "team", document: "b.md"}, {path: "b.md", content: "B"});
        expect(heard.length).toBe(1);
        expect(heard[0].kw).toMatchObject({source: "team", path: "b.md", error: "", document: {content: "B"}});
    });

    test("one that is not there is published with its error", () => {
        session("team");
        gobj_send_event(link, "EV_READ_DOCUMENT", {source: "team", path: "a.md"}, yuno);
        answer("get-document", {source: "team", document: "a.md"}, null, "Document not found");
        expect(heard[0].kw).toMatchObject({path: "a.md", document: null, error: "Document not found"});
    });
});

describe("the yuno says that it read a source", () => {

    function loaded()
    {
        session("team");
        gobj_send_event(link, "EV_LOAD_SOURCE", {source: "team"}, yuno);
        answer("list-documents", {source: "team"}, documents("team", ["a.md"]));
        commands = [];
        heard = [];
    }

    test("with changes: its list is asked again", () => {
        loaded();
        gobj_send_event(link, "EV_SOURCE_UPDATED", {...row("team"), read_at: 9, changed: true}, transport());
        expect(asked()).toEqual(["list-documents team"]);
        expect(gobj_read_attr(link, "sources")[0].read_at).toBe(9);
        expect(gobj_read_attr(link, "sources")[0]).not.toHaveProperty("changed");
        expect(events_heard()).toEqual(["EV_SOURCES"]);
    });

    test("with no changes: only its state is new", () => {
        loaded();
        gobj_send_event(link, "EV_SOURCE_UPDATED", {...row("team"), read_at: 9, changed: false}, transport());
        expect(asked()).toEqual([]);
        expect(events_heard()).toEqual(["EV_SOURCES"]);
    });

    test("of a source that this page does not know: asks which ones there are", () => {
        loaded();
        gobj_send_event(link, "EV_SOURCE_UPDATED", {...row("other"), changed: true}, transport());
        expect(asked()).toEqual(["list-sources"]);
    });

    test("through another connection of the page: dropped, and said", () => {
        loaded();
        const other = gobj_create("other_iev", "C_IEVENT_CLI", {subscriber: link}, yuno);
        gobj_send_event(link, "EV_SOURCE_UPDATED", {...row("team"), read_at: 9, changed: true}, other);
        expect(asked()).toEqual([]);
        expect(events_heard()).toEqual([]);
        expect(logged.some((l) => l.level === "warning" && /not from this link's transport/.test(l.msg))).toBe(true);
        gobj_destroy(other);
    });
});

describe("a connection that falls", () => {

    test("keeps what is known, and the next session asks again what had no answer", () => {
        session("team", "other");
        gobj_send_event(link, "EV_LOAD_SOURCE", {source: "team"}, yuno);
        answer("list-documents", {source: "team"}, documents("team", ["a.md"]));
        gobj_send_event(link, "EV_READ_DOCUMENT", {source: "team", path: "a.md"}, yuno);
        gobj_send_event(link, "EV_LOAD_SOURCE", {source: "other"}, yuno);
        close();
        expect(gobj_current_state(link)).toBe("ST_DISCONNECTED");
        expect(Object.keys(gobj_read_attr(link, "lists"))).toEqual(["team"]);

        commands = [];
        open();
        answer("list-sources", {}, [row("team"), row("other")]);
        expect(asked()).toEqual(["list-sources", "list-documents team", "list-documents other",
            "get-document team a.md"]);
    });

    test("a source that is not there in the next session goes, with its documents", () => {
        session("team", "other");
        for(const source of ["team", "other"]) {
            gobj_send_event(link, "EV_LOAD_SOURCE", {source: source}, yuno);
            answer("list-documents", {source: source}, documents(source, ["a.md"]));
        }
        close();
        open();
        answer("list-sources", {}, [row("other")]);
        expect(Object.keys(gobj_read_attr(link, "lists"))).toEqual(["other"]);
    });
});

describe("the end of the session", () => {

    test("nothing of what was read stays in the page", () => {
        session("team");
        gobj_send_event(link, "EV_LOAD_SOURCE", {source: "team"}, yuno);
        answer("list-documents", {source: "team"}, documents("team", ["a.md"]));
        gobj_send_event(link, "EV_READ_DOCUMENT", {source: "team", path: "a.md"}, yuno);
        gobj_stop(link);
        expect(gobj_read_attr(link, "sources")).toBe(null);
        expect(gobj_read_attr(link, "lists")).toEqual({});
        expect(transport()).toBe(null);

        /*  The next user is asked for nothing of the one before  */
        commands = [];
        gobj_start(link);
        open();
        answer("list-sources", {}, [row("team")]);
        expect(asked()).toEqual(["list-sources"]);
    });
});
