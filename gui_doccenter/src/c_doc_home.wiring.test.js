// @vitest-environment jsdom
/***********************************************************************
 *          c_doc_home.wiring.test.js
 *
 *      The home page: which source it shows, the order of its cards, and
 *      what it says when there is nothing to show.
 *
 *      Driven through the real C_DOC_HOME; the link and the shell are
 *      doubles (test/view_doubles.js).
 *
 *          Copyright (c) 2027, ArtGins.
 *          All Rights Reserved.
 ***********************************************************************/
import {describe, test, expect, beforeAll, beforeEach, afterEach, vi} from "vitest";
import {gobj_current_state, gobj_publish_event} from "@yuneta/gobj-js";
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

const {register_c_doc_home} = await import("./c_doc_home.js");

const TEAM = {source: "team", title: "The team", read_at: 1000, reading: false, result: "", comment: ""};
const OTHER = {source: "other", title: "", read_at: 0, reading: false, result: "", comment: ""};

function card(path, changed_at)
{
    return {path: path, title: `T ${path}`, changed_at: changed_at, opening: "some *words*"};
}

beforeAll(() => start_world(register_c_doc_home));
beforeEach(() => open_view("C_DOC_HOME"));
afterEach(() => {
    close_view();
    expect(errors()).toEqual([]);
});


describe("with nothing to show", () => {

    test("it waits while the sources are not known", () => {
        route_is("/home");
        expect($one(".HOME_WAIT")).not.toBe(null);
        expect(texts(".NOTICE")).toEqual([]);
        expect(world.asked).toEqual([]);
    });

    test("a user who can read nothing is told so", () => {
        route_is("/home");
        sources_are([]);
        expect(texts(".NOTICE")).toEqual([en.translation["you can read nothing yet"]]);
        expect($one(".HOME_WAIT")).toBe(null);
        expect($one(".SOURCE_BAR").classList.contains("is-hidden")).toBe(true);
    });

    test("a route to a source that is not there says it, and offers the ones that are", () => {
        route_is("/home/gone");
        sources_are([TEAM, OTHER]);
        expect(texts(".NOTICE")).toEqual([en.translation["source not there"]]);
        expect(texts(".HOME_TO_SOURCE")).toEqual(["The team", "other"]);
        expect(world.asked).toEqual([]);
    });

    test("documents that could not be read are said, and the page does not go on waiting", () => {
        route_is("/home");
        sources_are([TEAM]);
        expect(world.asked).toEqual(["EV_LOAD_SOURCE team"]);
        gobj_publish_event(world.link, "EV_DOCUMENTS", {source: "team", error: "x"});
        expect(texts(".NOTICE")).toEqual([en.translation["the documents could not be read"]]);
        expect($one(".HOME_WAIT")).toBe(null);
    });

    test("a source with no document in its home offers its list", () => {
        route_is("/home");
        sources_are([TEAM]);
        list_is("team", {home: [{title: "States", documents: []}]});
        expect($one(".HOME_TO_DOCUMENTS").getAttribute("href")).toBe("#/documents/team");
        expect(texts(".HOME_SECTION")).toEqual([]);
    });
});

describe("the cards", () => {

    beforeEach(() => {
        route_is("/home");
        sources_are([TEAM, OTHER]);
    });

    test("the last one that changed goes first; at the same time, by their path", () => {
        list_is("team", {home: [{title: "States", documents: [
            card("r/10.md", 50), card("old.md", 1), card("new.md", 90), card("r/9.md", 50)
        ]}]});
        expect(gobj_current_state(world.view)).toBe("ST_SHOWN");
        expect(texts(".HOME_SECTION_TITLE")).toEqual(["States"]);
        expect(texts(".HOME_CARD_TITLE")).toEqual(["T new.md", "T r/9.md", "T r/10.md", "T old.md"]);
        expect($one(".HOME_CARD").getAttribute("href")).toBe("#/documents/team/new.md");
        expect($one(".HOME_CARD_TEXT em").textContent).toBe("words");
    });

    test("with many, the first twelve and a button for the rest", () => {
        const documents = Array.from({length: 15}, (unused, i) => card(`${i}.md`, i + 1));
        list_is("team", {home: [{title: "Rounds", documents: documents}]});
        expect(texts(".HOME_CARD_TITLE").length).toBe(12);
        expect(texts(".HOME_COUNT")).toEqual(["15"]);
        $one(".HOME_SHOW_ALL").click();
        expect(texts(".HOME_CARD_TITLE").length).toBe(15);
        expect($one(".HOME_SHOW_ALL")).toBe(null);

        /*  Still whole when the list comes again  */
        list_is("team", {home: [{title: "Rounds", documents: documents}]});
        expect(texts(".HOME_CARD_TITLE").length).toBe(15);
    });

    test("the title of a document is data, and no markup", () => {
        list_is("team", {home: [{title: "<b>S</b>", documents: [
            {path: "a.md", title: "<img src=x>", changed_at: 1, opening: "<script>x</script>"}
        ]}]});
        expect(texts(".HOME_SECTION_TITLE")).toEqual(["<b>S</b>"]);
        expect(document.querySelectorAll(".HOME_BODY img, .HOME_BODY script, .HOME_BODY b").length).toBe(0);
    });

    test("a change of language writes the page again in it", async () => {
        list_is("team", {home: [
            {title: "States", documents: [card("a.md", 1767225600)]}, {title: "Requests", documents: []}
        ]});
        expect(texts(".HOME_SECTION_EMPTY")).toEqual([en.translation["nothing here now"]]);
        const date = texts(".HOME_CARD_DATE")[0];
        await language_is("es");
        expect(texts(".HOME_SECTION_EMPTY")).toEqual([es.translation["nothing here now"]]);
        expect(texts(".HOME_CARD_DATE")[0]).not.toBe(date);
    });
});

describe("the source on the page", () => {

    test("the select goes to the route of the other one, and the route shows it", () => {
        route_is("/home");
        sources_are([TEAM, OTHER]);
        const $select = $one(".SOURCE_SELECT");
        expect($select.value).toBe("team");
        $select.value = "other";
        $select.dispatchEvent(new Event("change"));
        expect(world.routes).toEqual([["/home/other", {}]]);

        route_is("/home/other");
        expect(world.asked).toEqual(["EV_LOAD_SOURCE team", "EV_LOAD_SOURCE other"]);
        $one(".SOURCE_REFRESH").click();
        expect(world.asked.at(-1)).toBe("EV_REFRESH_SOURCE other");
    });

    test("one that the user can not read any more leaves the page", () => {
        route_is("/home/team");
        sources_are([TEAM, OTHER]);
        list_is("team", {home: [{title: "States", documents: [card("a.md", 1)]}]});
        expect(texts(".HOME_CARD_TITLE")).toEqual(["T a.md"]);
        sources_are([OTHER]);
        expect(texts(".HOME_CARD_TITLE")).toEqual([]);
        expect(texts(".NOTICE")).toEqual([en.translation["source not there"]]);
    });

    test("a route of another view changes nothing", () => {
        route_is("/home");
        sources_are([TEAM, OTHER]);
        world.asked = [];
        route_is("/documents/other");
        expect($one(".SOURCE_SELECT").value).toBe("team");
        expect(world.asked).toEqual([]);
    });
});
