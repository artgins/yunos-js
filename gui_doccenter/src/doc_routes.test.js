/***********************************************************************
 *          doc_routes.test.js
 *
 *          Copyright (c) 2027, ArtGins.
 *          All Rights Reserved.
 ***********************************************************************/
import {describe, test, expect} from "vitest";
import {
    home_route, parse_home_tail,
    document_route, parse_document_tail,
    directory_of,
    resolve_link,
} from "./doc_routes.js";

function tail_of(route, base)
{
    expect(route.startsWith(base)).toBe(true);
    return route.slice(base.length).replace(/^\//, "");
}

describe("the routes", () => {

    test("of the home page", () => {
        expect(home_route("")).toBe("/home");
        expect(home_route("team")).toBe("/home/team");
        expect(parse_home_tail("")).toBe("");
        expect(parse_home_tail("team")).toBe("team");
    });

    test.each([
        ["team", "", ""],
        ["team", "README.md", ""],
        ["team", "states/dev.md", "what-it-does"],
        ["team", "a b/ñandú #1?.md", "qué-hace"],
        ["team", "odd/a:b.md", "x:y"],
        ["team", "100%/50%.md", "100%"],
    ])("a document: %s %s %s comes back as it went", (source, path, anchor) => {
        const route = document_route(source, path, anchor);
        expect(route).not.toMatch(/[ #?]/);
        expect(parse_document_tail(tail_of(route, "/documents")))
            .toEqual({source: source, path: path, anchor: anchor});
    });

    test("a tail typed by hand, with a '%' that encodes nothing, is read as it is", () => {
        expect(parse_document_tail("team/100%/x.md")).toEqual(
            {source: "team", path: "100%/x.md", anchor: ""});
        expect(parse_document_tail("")).toEqual({source: "", path: "", anchor: ""});
        expect(parse_document_tail("team//a.md/")).toEqual({source: "team", path: "a.md", anchor: ""});
    });
});

describe("the links of a document", () => {

    test.each([
        ["dev.md",                 "states/README.md", "states/dev.md",  ""],
        ["./dev.md#now",           "states/README.md", "states/dev.md",  "now"],
        ["../requests/one.md",     "states/dev.md",    "requests/one.md", ""],
        ["states/",                "README.md",        "states",         ""],
        ["/states/dev.md",         "a/b/c.md",         "states/dev.md",  ""],
        ["..",                     "states/dev.md",    "",               ""],
        ["a%20b.md",               "README.md",        "a b.md",         ""],
        ["se%C3%B1al.md#qu%C3%A9", "README.md",        "señal.md",       "qué"],
        ["dev.md?plain=1#L10",     "README.md",        "dev.md",         "L10"],
    ])("%s from %s", (href, from, path, anchor) => {
        expect(resolve_link(href, from)).toEqual({kind: "path", path: path, anchor: anchor});
    });

    test("to a heading of the same document", () => {
        expect(resolve_link("#now", "a.md")).toEqual({kind: "anchor", anchor: "now"});
    });

    test("to another site", () => {
        expect(resolve_link("https://yuneta.io/x?a=1#b", "a.md"))
            .toEqual({kind: "external", href: "https://yuneta.io/x?a=1#b"});
        expect(resolve_link("//yuneta.io", "a.md"))
            .toEqual({kind: "external", href: "https://yuneta.io"});
        expect(resolve_link("mailto:a@b.c", "a.md"))
            .toEqual({kind: "external", href: "mailto:a@b.c"});
    });

    test.each([
        "", "#", "javascript:alert(1)", "JavaScript:alert(1)", "file:///etc/passwd",
        "data:text/html,x", "vbscript:x", "../../out.md", "a%2F..%2Fb.md"
    ])("nowhere: '%s'", (href) => {
        expect(resolve_link(href, "states/dev.md")).toEqual({kind: "none"});
    });

    test("directory_of()", () => {
        expect(directory_of("a/b/c.md")).toBe("a/b");
        expect(directory_of("c.md")).toBe("");
    });
});
