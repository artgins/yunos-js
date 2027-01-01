// @vitest-environment jsdom
/***********************************************************************
 *          c_doc_reader.wiring.test.js
 *
 *      The reader: what each route puts on the screen, what it asks the
 *      yuno for, and what a change of the source does to what is read.
 *
 *      Driven through the real C_DOC_READER; the link and the shell are
 *      doubles (test/view_doubles.js). Where a document is scrolled to
 *      needs a layout, which jsdom has not: scripts/e2e.mjs looks at it.
 *
 *          Copyright (c) 2027, ArtGins.
 *          All Rights Reserved.
 ***********************************************************************/
import {describe, test, expect, beforeAll, beforeEach, afterEach, vi} from "vitest";
import {gobj_current_state, gobj_publish_event, gobj_write_attr} from "@yuneta/gobj-js";
import {en} from "./locales/en.js";
import {es} from "./locales/es.js";
import {
    world, start_world, open_view, close_view,
    sources_are, list_is, route_is, language_is,
    $one, texts, errors,
} from "../test/view_doubles.js";

vi.mock("@yuneta/gobj-ui/src/c_yui_shell.js", () => ({
    yui_shell_of:       () => world.shell,
    yui_shell_navigate: (shell, route, options) => world.navigate(route, options)
}));

/*  The dialog of the shell: its content goes to the page  */
const dialogs = [];
vi.mock("@yuneta/gobj-ui/src/shell_modals.js", () => ({
    yui_shell_show_modal: (shell, $content, options) => {
        document.body.appendChild($content);
        const dialog = {
            open: true,
            close() {
                dialog.open = false;
                $content.remove();
                options.on_close();
            }
        };
        dialogs.push(dialog);
        return dialog;
    }
}));

const {register_c_doc_reader} = await import("./c_doc_reader.js");

const TEAM = {source: "team", title: "The team", read_at: 1000, reading: false, result: "", comment: ""};
const OTHER = {source: "other", title: "", read_at: 0, reading: false, result: "", comment: ""};

const DOCUMENTS = [
    {path: "README.md",         title: "The team",  changed_at: 5, size: 10},
    {path: "states/dev.md",     title: "Dev",       changed_at: 6, size: 11},
    {path: "states/deploy.md",  title: "Deploy",    changed_at: 7, size: 12},
    {path: "notes.txt",         title: "",          changed_at: 8, size: 13},
];
const SKIPPED = [
    {path: "big.md", cause: "too-big"}, {path: "b?d.md", cause: "bad-name"}, {path: "no.md", cause: "not-readable"},
    {path: "x.bin", cause: "one of a newer yuno"}
];
const SKIPPED_KEYS = ["skipped too big", "skipped bad name", "skipped not readable", "skipped"];

beforeAll(() => start_world(register_c_doc_reader));
beforeEach(async () => {
    await open_view("C_DOC_READER");
    dialogs.length = 0;
    window.location.hash = "";
});
afterEach(() => {
    close_view();
    expect(errors()).toEqual([]);
});

/*  The reader with the documents of "team" known, at `route`  */
function reader_at(route)
{
    sources_are([TEAM, OTHER]);
    list_is("team", {documents: DOCUMENTS, skipped: SKIPPED});
    route_is(route);
}

function document_is(path, content)
{
    const doc = DOCUMENTS.find((known) => known.path === path);
    gobj_publish_event(world.link, "EV_DOCUMENT", {
        source: "team", path: path, error: "", document: {source: "team", ...doc, content: content}
    });
}

function view_of_phone()
{
    return $one(".READER_PAGE").dataset.view;
}


describe("the address of the reader", () => {

    test("with no source, it is completed with the first one, in no entry of the history", async () => {
        sources_are([TEAM, OTHER]);
        route_is("/documents");
        expect(world.routes).toEqual([]);           /*  the shell is still publishing the route  */
        await vi.waitFor(() => expect(world.routes).toEqual([["/documents/team", {replace: true}]]));
    });

    test("opened again from another view, it is the document that was being read", async () => {
        reader_at("/documents/team/states/dev.md");
        document_is("states/dev.md", "# Dev");
        route_is("/home");
        route_is("/documents");
        await vi.waitFor(() => expect(world.routes)
            .toEqual([["/documents/team/states/dev.md", {replace: true}]]));
    });

    test("opened again from a document, it is the list", async () => {
        reader_at("/documents/team/states/dev.md");
        document_is("states/dev.md", "# Dev");
        route_is("/documents");
        await vi.waitFor(() => expect(world.routes).toEqual([["/documents/team", {replace: true}]]));
    });
});

describe("what a route shows", () => {

    test("a source: its list, and its README.md beside it", () => {
        reader_at("/documents/team");
        expect(view_of_phone()).toBe("list");
        expect(world.asked).toEqual(["EV_READ_DOCUMENT team README.md"]);
        expect(gobj_current_state(world.view)).toBe("ST_WAIT_DOCUMENT");
        document_is("README.md", "# Hello\n\nsome *words*");
        expect(gobj_current_state(world.view)).toBe("ST_SHOWN");
        expect($one(".READER_TEXT h1").textContent).toBe("Hello");
        expect(texts(".READER_PATH")).toEqual(["README.md"]);
        expect($one("[aria-current]").dataset.path).toBe("README.md");
    });

    test("a document: the one of the route, and no other that comes late", () => {
        reader_at("/documents/team/states/dev.md");
        expect(view_of_phone()).toBe("document");
        route_is("/documents/team/states/deploy.md");
        document_is("states/dev.md", "# Dev");
        expect(texts(".READER_TEXT")).toEqual([""]);
        document_is("states/deploy.md", "# Deploy");
        expect(texts(".READER_TEXT h1")).toEqual(["Deploy"]);
    });

    test("a text that is not markdown, with its lines and its blanks", () => {
        reader_at("/documents/team/notes.txt");
        document_is("notes.txt", "  # one\n\n<b>two</b>\n");
        expect($one(".DOC_PLAIN").textContent).toBe("  # one\n\n<b>two</b>\n");
        expect($one(".READER_TEXT b")).toBe(null);
    });

    test("a directory with no README.md: what is in it", () => {
        reader_at("/documents/team/states");
        expect(texts(".DIRECTORY_NAME")).toEqual(["states"]);
        expect([...document.querySelectorAll(".DIRECTORY_ENTRIES a")].map(($a) => $a.getAttribute("href")))
            .toEqual(["#/documents/team/states/deploy.md", "#/documents/team/states/dev.md"]);
        expect(world.asked).toEqual([]);
    });

    test.for([
        ["a path that is not there",    "/documents/team/gone.md",  "document not there"],
        ["a file that is too big",      "/documents/team/big.md",   "skipped too big"],
        ["a file with another cause",   "/documents/team/x.bin",    "skipped"],
        ["a source that is not there",  "/documents/gone/a.md",     "source not there"],
    ])("%s: why there is nothing", ([, route, key]) => {
        reader_at(route);
        expect(texts(".READER_NOTICE")).toEqual([en.translation[key]]);
        expect(gobj_current_state(world.view)).toBe("ST_SHOWN");
        expect(view_of_phone()).toBe("document");
    });

    test("a document that could not be read says it", () => {
        reader_at("/documents/team/states/dev.md");
        gobj_publish_event(world.link, "EV_DOCUMENT",
            {source: "team", path: "states/dev.md", document: null, error: "x"});
        expect(texts(".READER_NOTICE")).toEqual([en.translation["the document could not be read"]]);
    });

    test("a user who can read nothing is told so, also on a phone", () => {
        route_is("/documents");
        sources_are([]);
        expect(texts(".READER_NOTICE")).toEqual([en.translation["you can read nothing yet"]]);
        expect(view_of_phone()).toBe("document");
        expect(world.routes).toEqual([]);
    });

    test("documents that could not be read are said", () => {
        sources_are([TEAM]);
        route_is("/documents/team");
        expect(world.asked).toEqual(["EV_LOAD_SOURCE team"]);
        gobj_publish_event(world.link, "EV_DOCUMENTS", {source: "team", error: "x"});
        expect(texts(".READER_NOTICE")).toEqual([en.translation["the documents could not be read"]]);
    });

    test("documents that are refused now leave the screen, the list and the one that is read", () => {
        reader_at("/documents/team/states/dev.md");
        document_is("states/dev.md", "# Dev");
        expect(texts(".READER_TEXT h1")).toEqual(["Dev"]);
        world.asked = [];
        gobj_write_attr(world.link, "lists", {});       /*  as the link leaves it  */
        gobj_publish_event(world.link, "EV_DOCUMENTS", {source: "team", error: "x"});
        expect(texts(".READER_NOTICE")).toEqual([en.translation["the documents could not be read"]]);
        expect(texts(".READER_TEXT h1, .TREE_DOCUMENT, .SKIPPED_PATH")).toEqual([]);
        expect(view_of_phone()).toBe("document");
        expect(world.asked).toEqual([]);                /*  and it does not ask again by itself  */
    });
});

describe("the source changed while it is read", () => {

    test("the document of the screen is asked again only when it is the one that changed", () => {
        reader_at("/documents/team/states/dev.md");
        document_is("states/dev.md", "# Dev");
        world.asked = [];

        list_is("team", {documents: DOCUMENTS.map((doc) =>
            doc.path === "README.md" ? {...doc, changed_at: 99} : doc), skipped: []});
        expect(world.asked).toEqual([]);
        expect($one(".READER_SKIPPED").classList.contains("is-hidden")).toBe(true);

        list_is("team", {documents: DOCUMENTS.map((doc) =>
            doc.path === "states/dev.md" ? {...doc, changed_at: 99} : doc), skipped: []});
        expect(world.asked).toEqual(["EV_READ_DOCUMENT team states/dev.md"]);
        expect(texts(".READER_TEXT h1")).toEqual(["Dev"]);      /*  it stays until the new one comes  */
    });

    test("a document that is not there any more is said", () => {
        reader_at("/documents/team/states/dev.md");
        document_is("states/dev.md", "# Dev");
        list_is("team", {documents: DOCUMENTS.filter((doc) => doc.path !== "states/dev.md")});
        expect(texts(".READER_NOTICE")).toEqual([en.translation["document not there"]]);
        expect(texts(".READER_TEXT h1")).toEqual([]);
    });
});

describe("the tree", () => {

    function rows()
    {
        return texts(".TREE_DOCUMENT, .TREE_NAME");
    }

    test("a directory opens and closes, and the document that is read opens its own", () => {
        reader_at("/documents/team");
        expect(rows()).toContain("Dev");
        $one(".TREE_DIRECTORY").click();
        expect(rows()).not.toContain("Dev");
        expect($one(".TREE_DIRECTORY").getAttribute("aria-expanded")).toBe("false");
        route_is("/documents/team/states/dev.md");
        expect(rows()).toContain("Dev");
    });

    test("the filter keeps what has its words, with no directory to close", () => {
        reader_at("/documents/team");
        const $filter = $one(".READER_FILTER");
        $filter.value = "depl";
        $filter.dispatchEvent(new Event("input"));
        expect(rows()).toEqual(["states", "Deploy"]);
        expect($one("button.TREE_DIRECTORY")).toBe(null);
        $filter.value = "nothing like this";
        $filter.dispatchEvent(new Event("input"));
        expect(texts(".TREE_EMPTY")).toEqual([en.translation["no document matches"]]);
    });

    test("the files that are not served, with their cause in the language of the page", async () => {
        reader_at("/documents/team");
        expect(texts(".SKIPPED_PATH")).toEqual(SKIPPED.map((file) => file.path));
        expect(texts(".SKIPPED_CAUSE")).toEqual(SKIPPED_KEYS.map((key) => en.translation[key]));
        await language_is("es");
        expect(texts(".SKIPPED_CAUSE")).toEqual(SKIPPED_KEYS.map((key) => es.translation[key]));
    });
});

describe("the index of the document", () => {

    const LONG = "# A\n\n## B\n\n### C\n\n#### D\n\n## E";

    test("has the three highest levels, and one heading alone makes none", () => {
        reader_at("/documents/team/states/dev.md");
        document_is("states/dev.md", LONG);
        expect(texts(".READER_INDEX .INDEX_ROW")).toEqual(["A", "B", "C", "E"]);
        expect($one(".READER_OPEN_INDEX").disabled).toBe(false);

        route_is("/documents/team/states/deploy.md");
        document_is("states/deploy.md", "# Only one");
        expect(texts(".READER_INDEX .INDEX_ROW")).toEqual([]);
        expect($one(".READER_OPEN_INDEX").disabled).toBe(true);
    });

    test("in its dialog, a heading closes it and goes there", () => {
        reader_at("/documents/team/states/dev.md");
        document_is("states/dev.md", LONG);
        $one(".READER_OPEN_INDEX").click();
        expect(dialogs.length).toBe(1);
        document.querySelectorAll(".READER_INDEX_LIST_IN_DIALOG .INDEX_ROW")[1].click();
        expect(dialogs[0].open).toBe(false);
        expect(world.routes).toEqual([["/documents/team/states/dev.md:b", {}]]);
    });

    test("goes when another document comes", () => {
        reader_at("/documents/team/states/dev.md");
        document_is("states/dev.md", LONG);
        $one(".READER_OPEN_INDEX").click();
        route_is("/documents/team/states/deploy.md");
        expect(dialogs[0].open).toBe(false);
    });
});
