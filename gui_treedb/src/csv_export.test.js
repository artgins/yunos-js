/***********************************************************************
 *          csv_export.test.js
 *
 *      The CSV a card exports: every view of this yuno downloads with
 *      gobj-ui's yui_csv_downloader (yui_csv.js, tested there with a real
 *      Tabulator), never with Tabulator's own "csv", whose cells reach a
 *      spreadsheet as formulas.
 *
 *          Copyright (c) 2026, ArtGins.
 *          All Rights Reserved.
 ***********************************************************************/
import {describe, test, expect} from "vitest";
import fs from "fs";
import path from "path";

describe("the views that export", () => {
    test("no view of this yuno downloads with Tabulator's own csv", () => {
        const dir = path.dirname(new URL(import.meta.url).pathname);
        let found = [];
        for(let name of fs.readdirSync(dir)) {
            if(!name.endsWith(".js") || name.endsWith(".test.js")) {
                continue;
            }
            let source = fs.readFileSync(path.join(dir, name), "utf8");
            if(/\.download(ToTab)?\(\s*["'`]/.test(source)) {
                found.push(name);
            }
        }
        expect(found).toEqual([]);
    });

    test("the cards export with gobj-ui's yui_csv_downloader", () => {
        const dir = path.dirname(new URL(import.meta.url).pathname);
        let source = fs.readFileSync(path.join(dir, "c_tranger_view.js"), "utf8");
        expect(source).toMatch(/import \{yui_csv_downloader\} from "@yuneta\/gobj-ui\/src\/yui_csv\.js";/);
        expect(source).toMatch(/\.download\(yui_csv_downloader,/);
    });
});
