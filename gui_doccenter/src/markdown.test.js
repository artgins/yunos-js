/***********************************************************************
 *          markdown.test.js
 *
 *          A document is data written by somebody else: most of these
 *          cases are about what it can NOT do.
 *
 *          Copyright (c) 2027, ArtGins.
 *          All Rights Reserved.
 ***********************************************************************/
import {describe, test, expect} from "vitest";
import {JSDOM} from "jsdom";
import {render_markdown, render_excerpt, plain_title, split_front_matter} from "./markdown.js";
import {resolve_link, document_route} from "./doc_routes.js";

const SERVED = ["README.md", "states/dev.md", "states/a b.md"];

/*  The links as the reader resolves them, in a document at the root  */
const LINKS = {
    link_of(href) {
        const link = resolve_link(href, "README.md");
        if(link.kind === "external") {
            return link;
        }
        if(link.kind === "anchor") {
            return {kind: "inside", href: "#" + document_route("team", "README.md", link.anchor)};
        }
        if(link.kind === "path" && SERVED.includes(link.path)) {
            return {kind: "inside", href: "#" + document_route("team", link.path, link.anchor)};
        }
        return {kind: "none"};
    },
    code_link_of(code) {
        return SERVED.includes(code) ? "#" + document_route("team", code) : "";
    }
};

function dom_of(text)
{
    const {html, headings} = render_markdown(text, LINKS);
    const document = new JSDOM(`<body>${html}</body>`).window.document;
    return {html: html, headings: headings, body: document.body, $: (sel) => document.body.querySelector(sel)};
}

describe("what a document can not do", () => {

    test("its html is text", () => {
        const {body} = dom_of(`<script>alert(1)</script>\n\n<img src=x onerror=alert(1)> and <b>bold</b>\n`);
        expect(body.querySelectorAll("script, img, b").length).toBe(0);
        expect(body.textContent).toContain("<script>alert(1)</script>");
        expect(body.textContent).toContain("<b>bold</b>");
    });

    test.each([
        "[x](javascript:alert(1))", "[x](JAVASCRIPT:alert(1))", "[x](vbscript:a)",
        "[x](data:text/html;base64,AAAA)", "[x](file:///etc/passwd)", "<javascript:alert(1)>",
        "[x](ftp://a/b)",
    ])("no link with another scheme: %s", (text) => {
        expect(dom_of(text).body.querySelectorAll("a").length).toBe(0);
    });

    test("no attribute gets out of its quotes", () => {
        const {body} = dom_of([
            `[x](https://a.b/"onmouseover="alert(1) "t\\" onclick=\\"a")`,
            `![a" onerror="alert(1)](https://a.b/i.png)`,
            `![a](data:image/png;base64,AA" onerror="alert(1))`,
            "`\"><img src=x onerror=alert(1)>`",
            "```js\"><script>\nx\n```",
        ].join("\n\n"));
        for(const el of body.querySelectorAll("*")) {
            for(const {name} of el.attributes) {
                expect(name.startsWith("on")).toBe(false);
            }
        }
        expect(body.querySelectorAll("script").length).toBe(0);
    });

    test("nothing is loaded from another site: an image there is a link to it", () => {
        const {body, $} = dom_of("![The plan](https://other.site/plan.png)");
        expect(body.querySelectorAll("img").length).toBe(0);
        expect($("a").getAttribute("href")).toBe("https://other.site/plan.png");
        expect($("a").getAttribute("rel")).toBe("noopener noreferrer");
        expect($("a").textContent).toBe("The plan");
    });

    test("an image of the source is its text", () => {
        const {body, $} = dom_of("![The plan](plan.png) ![](other.png)");
        expect(body.querySelectorAll("img, a").length).toBe(0);
        expect($(".MD_IMAGE_NONE").textContent).toBe("The plan");
        expect($(".MD_IMAGE_NONE").getAttribute("data-i18n-title")).toBe("image not shown");
        expect(body.querySelectorAll(".MD_IMAGE_NONE")[1].textContent).toBe("…");
    });

    test("an image inside the document is shown, and a svg is not", () => {
        const {$, body} = dom_of("![dot](data:image/png;base64,iVBORw0KGgo=)");
        expect($("img.MD_IMAGE").getAttribute("alt")).toBe("dot");
        expect(body.querySelectorAll("img").length).toBe(1);
        expect(dom_of("![s](data:image/svg+xml;base64,AAAA)").body.querySelectorAll("img").length).toBe(0);
    });

    test("an anchor is never an id", () => {
        expect(dom_of("# app\n\n## shell\n").body.querySelectorAll("[id]").length).toBe(0);
    });
});

describe("the links", () => {

    test("to another document, with its anchor", () => {
        expect(dom_of("[dev](states/dev.md#now)").$("a.MD_LINK_IN").getAttribute("href"))
            .toBe("#/documents/team/states/dev.md:now");
        expect(dom_of("[x](<states/a b.md>)").$("a.MD_LINK_IN").getAttribute("href"))
            .toBe("#/documents/team/states/a%20b.md");
    });

    test("to another site: a tab of its own, and its address in the title", () => {
        const $a = dom_of("[site](https://yuneta.io)").$("a.MD_LINK_OUT");
        expect($a.getAttribute("target")).toBe("_blank");
        expect($a.getAttribute("rel")).toBe("noopener noreferrer");
        expect($a.getAttribute("title")).toBe("https://yuneta.io");
        expect(dom_of(`[x](https://b.example "https://a.example")`).$("a.MD_LINK_OUT").getAttribute("title"))
            .toBe("https://b.example");     /*  not the one that the document says  */
        expect(dom_of("see https://yuneta.io/x now").$("a.MD_LINK_OUT").getAttribute("href"))
            .toBe("https://yuneta.io/x");
    });

    test("to what is not served: text that says it", () => {
        const {body, $} = dom_of("[code](src/main.c)");
        expect(body.querySelectorAll("a").length).toBe(0);
        expect($(".MD_LINK_NONE").textContent).toBe("code");
        expect($(".MD_LINK_NONE").getAttribute("data-i18n-title")).toBe("link not served");
    });

    test("the name of a file is not a site, and the path of a document in code is a link", () => {
        const {body} = dom_of("see dev.md, `states/dev.md` and `main.c`, by a@b.com");
        const links = [...body.querySelectorAll("a")];
        expect(links.map((a) => a.textContent)).toEqual(["states/dev.md"]);
        expect(links[0].querySelector("code")).toBeTruthy();
    });

    test("no link inside a link", () => {
        const {body, $} = dom_of("[`states/dev.md` ![i](https://a.b/i.png)](https://yuneta.io)");
        expect(body.querySelectorAll("a").length).toBe(1);
        expect($("a").getAttribute("href")).toBe("https://yuneta.io");
    });
});

describe("the headings", () => {

    test("the anchors of GitHub, one for each heading", () => {
        const {headings, body} = dom_of(
            "# ¿Qué hace? `x_y`\n\n## Uso\n\ntext\n\n## Uso\n\n### A, b & *c* [d](x.md)\n");
        expect(headings).toEqual([
            {level: 1, text: "¿Qué hace? x_y",  anchor: "qué-hace-x_y"},
            {level: 2, text: "Uso",             anchor: "uso"},
            {level: 2, text: "Uso",             anchor: "uso-1"},
            {level: 3, text: "A, b & c d",      anchor: "a-b--c-d"},
        ]);
        expect([...body.querySelectorAll("[data-anchor]")].map((h) => h.getAttribute("data-anchor")))
            .toEqual(headings.map((h) => h.anchor));
    });
});

describe("the blocks", () => {

    test("a table is inside a box that scrolls", () => {
        const {$} = dom_of("|a|b|\n|-|-|\n|1|2|\n");
        expect($(".MD_TABLE > table td").textContent).toBe("1");
    });

    test("a list of tasks", () => {
        const {body} = dom_of("- [ ] one\n- [x] two `c`\n- three [ ] no\n\n1. [X] four\n");
        expect([...body.querySelectorAll("li")].map((li) => [li.textContent.trim(), li.className]))
            .toEqual([["☐ one", "MD_TASK"], ["☑ two c", "MD_TASK"], ["three [ ] no", ""], ["☑ four", "MD_TASK"]]);
    });

    test("the data at the top of a document is shown apart", () => {
        const {$, headings} = dom_of("---\ntitle: <x>\nn: 1\n---\n# Hi\n");
        expect($("pre.MD_DATA").textContent).toBe("title: <x>\nn: 1");
        expect(headings.length).toBe(1);
        expect(split_front_matter("# a\n---\nb\n---\n")).toEqual({data: "", body: "# a\n---\nb\n---\n"});
        expect(split_front_matter("---\r\na: 1\r\n---\r\nb")).toEqual({data: "a: 1", body: "b"});
    });
});

test("an excerpt has no links at all", () => {
    const html = render_excerpt("See [dev](states/dev.md), `states/dev.md` and https://yuneta.io ![i](https://a/b)");
    const body = new JSDOM(`<body>${html}</body>`).window.document.body;
    expect(body.querySelectorAll("a, img").length).toBe(0);
    expect(body.textContent.trim()).toBe("See dev, states/dev.md and https://yuneta.io i");
    expect(body.querySelectorAll(".MD_LINK_NONE").length).toBe(0);
});

test("a title is plain text", () => {
    expect(plain_title("The `dev` **state** of [x](y.md)")).toBe("The dev state of x");
    expect(plain_title("")).toBe("");
    expect(plain_title("a <b> & c")).toBe("a <b> & c");
});
