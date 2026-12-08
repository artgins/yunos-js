/***********************************************************************
 *          files_helpers.test.js
 *
 *      The pure helpers of the Files workspace: the path of the node
 *      and the subpath of the url, crumbs, modes, sizes, text or binary,
 *      and the rows of a directory.
 *
 *          Copyright (c) 2026, ArtGins.
 *          All Rights Reserved.
 ***********************************************************************/
import {describe, test, expect} from "vitest";
import {
    path_from_subpath,
    subpath_from_path,
    parent_path,
    join_path,
    path_crumbs,
    mode_text,
    size_text,
    bytes_as_text,
    base64_to_bytes,
    entry_rows,
} from "./files_helpers.js";

describe("the path of the node and the subpath of the url", () => {
    test("the root is the empty subpath", () => {
        expect(path_from_subpath("")).toBe("/");
        expect(subpath_from_path("/")).toBe("");
    });
    test("each segment is encoded, and comes back", () => {
        for(let p of ["/etc/nginx", "/srv/with space/a%b", "/año/ü#?&"]) {
            expect(path_from_subpath(subpath_from_path(p))).toBe(p);
        }
        expect(subpath_from_path("/srv/with space")).toBe("srv/with%20space");
    });
    test("a segment that does not decode is kept", () => {
        expect(path_from_subpath("a/%E0%A4%A")).toBe("/a/%E0%A4%A");
    });
    test("parent, join and crumbs", () => {
        expect(parent_path("/etc/nginx")).toBe("/etc");
        expect(parent_path("/etc")).toBe("/");
        expect(parent_path("/")).toBe("/");
        expect(join_path("/", "etc")).toBe("/etc");
        expect(join_path("/etc", "hosts")).toBe("/etc/hosts");
        expect(path_crumbs("/etc/nginx")).toEqual([
            {name: "/", path: "/"}, {name: "etc", path: "/etc"}, {name: "nginx", path: "/etc/nginx"}
        ]);
    });
});

describe("mode and size as a person reads them", () => {
    test("the mode as ls writes it", () => {
        expect(mode_text("file", "0644")).toBe("-rw-r--r--");
        expect(mode_text("directory", "0755")).toBe("drwxr-xr-x");
        expect(mode_text("directory", "1777")).toBe("drwxrwxrwt");
        expect(mode_text("file", "4755")).toBe("-rwsr-xr-x");
        expect(mode_text("link", "0777")).toBe("lrwxrwxrwx");
        expect(mode_text("unknown", undefined)).toBe("");
    });
    test("sizes with a fixed point", () => {
        expect(size_text(0)).toBe("0 B");
        expect(size_text(1023)).toBe("1023 B");
        expect(size_text(4096)).toBe("4.0 KiB");
        expect(size_text(9437307)).toBe("9.0 MiB");
        expect(size_text(null)).toBe("");
    });
});

describe("bytes as text", () => {
    const enc = (s) => new TextEncoder().encode(s);
    test("UTF-8 with no NUL is text", () => {
        expect(bytes_as_text(enc("hola ñ\n"), true)).toEqual({text: "hola ñ\n", binary: false});
    });
    test("a NUL, or bytes that are not UTF-8, is binary", () => {
        expect(bytes_as_text(new Uint8Array([104, 0, 105]), true).binary).toBe(true);
        expect(bytes_as_text(new Uint8Array([0xff, 0xfe, 0x41]), true).binary).toBe(true);
    });
    test("a chunk that cuts a character in two is still text", () => {
        let b = enc("abc ñ");
        let cut = b.subarray(0, b.length - 1);     // "ñ" is 2 bytes: one is left
        expect(bytes_as_text(cut, false)).toEqual({text: "abc ", binary: false});
        expect(bytes_as_text(cut, true).binary).toBe(true);
    });
    test("base64 to bytes", () => {
        expect(Array.from(base64_to_bytes("aGVsbG8K"))).toEqual(Array.from(enc("hello\n")));
        expect(base64_to_bytes("").length).toBe(0);
    });
});

describe("the rows of a directory", () => {
    const entries = [
        {name: "b.txt", type: "file", size: 6, mtime: 1, mode: "0644", owner: "yuneta", group: "yuneta"},
        {name: "zdir", type: "directory", size: 4096, mtime: 2, mode: "0755", owner: "root", group: "root"},
        {name: "a-link", type: "link", target: "zdir", target_type: "directory", mode: "0777",
         uid: 0, gid: 0, owner: "", group: ""},
        {name: "gone", type: "unknown", error: "No such file or directory"},
        {name: "bad?name", type: "file", name_not_utf8: true, mode: "0600"},
        "not an entry",
    ];
    const rows = entry_rows(entries, "/srv");
    test("directories first (a link to one with them), then by name", () => {
        expect(rows.map((r) => r.name)).toEqual(["a-link", "zdir", "b.txt", "bad?name", "gone"]);
    });
    test("each row says what it is and where it is", () => {
        let r = rows.find((x) => x.name === "b.txt");
        expect(r).toMatchObject({path: "/srv/b.txt", type: "file", is_dir: false, size: 6,
                                 mode: "-rw-r--r--", owner: "yuneta", group: "yuneta"});
        let l = rows.find((x) => x.name === "a-link");
        expect(l).toMatchObject({is_dir: true, target: "zdir", owner: "0", group: "0"});
        expect(rows.find((x) => x.name === "gone")).toMatchObject({error: "No such file or directory",
                                                                   size: null, mode: ""});
        expect(rows.find((x) => x.name === "bad?name").name_not_utf8).toBe(true);
    });
});
