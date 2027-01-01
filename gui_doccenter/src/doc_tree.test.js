/***********************************************************************
 *          doc_tree.test.js
 *
 *          Copyright (c) 2027, ArtGins.
 *          All Rights Reserved.
 ***********************************************************************/
import {describe, test, expect} from "vitest";
import {
    build_tree, find_directory, tree_rows, filter_documents, path_kinds, readme_of, ancestors_of,
    label_of,
} from "./doc_tree.js";

const DOCS = [
    {path: "reviews/rounds/10.md", title: "Round 10"},
    {path: "README.md",            title: "The team"},
    {path: "reviews/rounds/9.md",  title: "Round 9"},
    {path: "about.md",             title: ""},
    {path: "reviews/README.md",    title: "How to review"},
    {path: "reviews/a-note.md",    title: "Una revisión"},
    {path: "states/dev.md",        title: "Dev"},
];

function seen(rows)
{
    return rows.map((row) => `${"  ".repeat(row.depth)}${row.label}` +
        (row.kind === "directory" ? `/ ${row.count}${row.open ? "" : " +"}` : ""));
}

describe("the tree", () => {

    test("README.md first, then the directories, then the others; numbers by their value", () => {
        expect(seen(tree_rows(build_tree(DOCS), new Set(), false))).toEqual([
            "The team",
            "reviews/ 4",
            "  How to review",
            "  rounds/ 2",
            "    Round 9",
            "    Round 10",
            "  Una revisión",
            "states/ 1",
            "  Dev",
            "about.md",
        ]);
    });

    test("a closed directory hides what is below it, and a filter opens them all", () => {
        const tree = build_tree(DOCS);
        const folded = new Set(["reviews"]);
        expect(seen(tree_rows(tree, folded, false))).toEqual([
            "The team",
            "reviews/ 4 +",
            "states/ 1",
            "  Dev",
            "about.md",
        ]);
        expect(tree_rows(tree, folded, true).every((row) => row.kind === "document" || row.open)).toBe(true);
    });

    test("no document: no row", () => {
        expect(tree_rows(build_tree([]), new Set(), false)).toEqual([]);
    });

    test("the node of a directory", () => {
        const tree = build_tree(DOCS);
        expect(find_directory(tree, "").count).toBe(DOCS.length);
        expect(find_directory(tree, "reviews/rounds").documents.map((d) => d.path))
            .toEqual(["reviews/rounds/9.md", "reviews/rounds/10.md"]);
        expect(find_directory(tree, "nothing")).toBe(null);
    });
});

describe("the filter", () => {

    test("every word, in the title or in the path, with no case and no accents", () => {
        const paths = (filter) => filter_documents(DOCS, filter).map((d) => d.path);
        expect(paths("REVISION")).toEqual(["reviews/a-note.md"]);
        expect(paths("round 9")).toEqual(["reviews/rounds/9.md"]);
        expect(paths("9 rounds")).toEqual(["reviews/rounds/9.md"]);
        expect(paths("zzz")).toEqual([]);
        expect(paths("   ")).toEqual(DOCS.map((d) => d.path));
    });
});

test("what a path is", () => {
    const kinds = path_kinds(DOCS);
    expect(kinds.get("reviews/README.md")).toBe("document");
    expect(kinds.get("reviews")).toBe("directory");
    expect(kinds.get("reviews/rounds")).toBe("directory");
    expect(kinds.get("")).toBe("directory");
    expect(kinds.get("review")).toBe(undefined);
    expect(kinds.get("secret.txt")).toBe(undefined);
});

test("the README.md of a directory", () => {
    const tree = build_tree(DOCS);
    expect(readme_of(find_directory(tree, "reviews")).path).toBe("reviews/README.md");
    expect(readme_of(find_directory(tree, "states"))).toBe(null);
});

test("the directories a path is in, and the label of a document", () => {
    expect(ancestors_of("a/b/c.md")).toEqual(["a", "a/b"]);
    expect(ancestors_of("c.md")).toEqual([]);
    expect(label_of({path: "x/about.md", title: ""})).toBe("about.md");
});
