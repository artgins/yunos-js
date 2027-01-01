/***********************************************************************
 *          doc_links.test.js
 *
 *          Copyright (c) 2027, ArtGins.
 *          All Rights Reserved.
 ***********************************************************************/
import {describe, test, expect} from "vitest";
import {links_of} from "./doc_links.js";
import {path_kinds} from "./doc_tree.js";

const KINDS = path_kinds([
    {path: "README.md"}, {path: "states/dev.md"}, {path: "states/deploy.md"}, {path: "reviews/r 1.md"}
]);

describe("a link", () => {
    const {link_of} = links_of("team", "states/dev.md", KINDS);

    test("to a document or a directory of the source is a route", () => {
        expect(link_of("deploy.md")).toEqual({kind: "inside", href: "#/documents/team/states/deploy.md"});
        expect(link_of("../README.md#the-team"))
            .toEqual({kind: "inside", href: "#/documents/team/README.md:the-team"});
        expect(link_of("../reviews/")).toEqual({kind: "inside", href: "#/documents/team/reviews"});
        expect(link_of("../reviews/r%201.md"))
            .toEqual({kind: "inside", href: "#/documents/team/reviews/r%201.md"});
        expect(link_of("..")).toEqual({kind: "inside", href: "#/documents/team"});
    });

    test("to a heading of the same document", () => {
        expect(link_of("#today")).toEqual({kind: "inside", href: "#/documents/team/states/dev.md:today"});
    });

    test("to another site leaves as it is", () => {
        expect(link_of("https://example.com/x")).toEqual({kind: "external", href: "https://example.com/x"});
    });

    test("to what the source does not serve opens nothing", () => {
        expect(link_of("../secret.bin").kind).toBe("none");
        expect(link_of("../../out.md").kind).toBe("none");
        expect(link_of("javascript:alert(1)").kind).toBe("none");
    });
});

describe("a piece of code", () => {
    const {code_link_of} = links_of("team", "states/dev.md", KINDS);

    test("that is the path of a document, from its directory or from the root", () => {
        expect(code_link_of("deploy.md")).toBe("#/documents/team/states/deploy.md");
        expect(code_link_of("states/deploy.md")).toBe("#/documents/team/states/deploy.md");
        expect(code_link_of("reviews/")).toBe("#/documents/team/reviews");
    });

    test("that is not, or is the document itself, is only code", () => {
        for(const code of ["dev.md", "states/dev.md", "reviews", "README.md", "ls -la", "/", "",
                "x/y.md", "a:b", "javascript:x/states/"]) {
            expect(code_link_of(code), code).toBe("");
        }
    });
});
