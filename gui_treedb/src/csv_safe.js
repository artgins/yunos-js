/***********************************************************************
 *          csv_safe.js
 *
 *      A table as CSV that a spreadsheet opens as DATA.
 *
 *      A spreadsheet reads a cell that starts with `=`, `+`, `-` or `@`
 *      as a FORMULA, whatever the quotes of the CSV around it: the
 *      quotes delimit the field, they do not make it text. So a value
 *      somebody else wrote -- a field of a record, a name in a treedb,
 *      what a device reported -- written into a CSV as it is, runs in
 *      the spreadsheet of whoever opens the export: `=HYPERLINK(...)`
 *      sends a row to another host with one click, and `=cmd|...` (DDE)
 *      asks to run a program. Tabulator's own "csv" downloader quotes
 *      every cell and neutralises none.
 *
 *      The rule (OWASP, "CSV Injection"): a text that starts with one
 *      of `= + - @`, a tab, a carriage return or a line feed gets a
 *      single quote in front, and every cell is quoted with its quotes
 *      doubled. Leading blanks are looked through, because some
 *      importers drop them. With one exception OWASP's rule does not
 *      make, and that this one needs: a text that is a PLAIN NUMBER
 *      ("-5", "+3.2", "-1e3") is left alone. A spreadsheet reads it as
 *      the number it is, which is harmless, and the quote would turn
 *      every negative value of an export into a text that no longer
 *      sums and that goes back into a database with a quote in it.
 *      A value that is a number in the table (not a text) is never
 *      touched.
 *
 *      The price, which is why it is ONE helper and said here: the
 *      quote is part of the cell. A spreadsheet shows `'=a+b` and
 *      `'-pending`, and a program that reads the CSV back gets them
 *      with the quote; nothing takes it off. A CSV is for a
 *      spreadsheet. What has to come back byte for byte is the JSON
 *      of the record (the record dialog of a row).
 *
 *      This file is the twin of gobj-ui's `src/yui_csv.js` (7.33.1),
 *      the same rule and the same code, kept here while the range of
 *      this yuno is below that version: the export of a card cannot
 *      wait for a publication. When `@yuneta/gobj-ui` reaches
 *      ^7.33.1, c_tranger_view.js imports the library's and this file
 *      and its test go.
 *
 *          Copyright (c) 2026, ArtGins.
 *          All Rights Reserved.
 ***********************************************************************/
import {log_warning} from "@yuneta/gobj-js";

/*  What a spreadsheet takes for the start of a formula, behind any blanks  */
const FORMULA_START = /^\s*[=+\-@\t\r\n]/;
/*  A JSON-like number with an optional sign: no formula can be written with it  */
const PLAIN_NUMBER = /^\s*[+-]?(\d+(\.\d*)?|\.\d+)([eE][+-]?\d+)?\s*$/;

/************************************************************
 *  The text of one cell, neutralised (not yet quoted).
 *
 *  null/undefined are "", an object or an array is its JSON (as
 *  Tabulator's downloader writes them), a number or a boolean
 *  its own text.
 ************************************************************/
function csv_safe_text(value)
{
    if(value === null || value === undefined) {
        return "";
    }
    if(typeof value === "number" || typeof value === "boolean" || typeof value === "bigint") {
        return String(value);
    }

    let text;
    if(typeof value === "object") {
        try {
            text = JSON.stringify(value);
        } catch(e) {
            log_warning(`csv_safe_text(): value is not serializable: ${e}`);
            text = "";
        }
        if(typeof text !== "string") {
            text = "";
        }
    } else {
        text = String(value);
    }

    if(FORMULA_START.test(text) && !PLAIN_NUMBER.test(text)) {
        return "'" + text;
    }
    return text;
}

/************************************************************
 *  One CSV field: neutralised, quoted, its quotes doubled.
 ************************************************************/
function csv_field(value)
{
    return '"' + csv_safe_text(value).split('"').join('""') + '"';
}

/************************************************************
 *  A Tabulator DOWNLOADER, in place of its built-in "csv":
 *
 *      tabulator.download(yui_csv_downloader, "nodes.csv");
 *
 *  Same file as the built-in one (the visible columns of the
 *  rows the table holds, every cell quoted, `delimiter` and
 *  `bom` of the options), with every cell AND every column
 *  title through csv_field(). A title is data too: the columns
 *  of a record view are the keys of the record.
 *
 *  Like the built-in one it writes no group header and no
 *  calculation row, and says so.
 ************************************************************/
function yui_csv_downloader(list, options, set_file_contents)
{
    let delimiter = (options && options.delimiter)? options.delimiter : ",";
    let lines = [];
    let headers = [];
    let skipped = 0;

    for(let row of list) {
        if(row.type === "header") {
            row.columns.forEach((col, i) => {
                if(col && col.depth === 1) {
                    headers[i] = csv_field(col.value);
                }
            });
        } else if(row.type === "row") {
            let item = [];
            for(let col of row.columns) {
                if(col) {
                    item.push(csv_field(col.value));
                }
            }
            lines.push(item.join(delimiter));
        } else {
            skipped++;
        }
    }
    if(skipped) {
        log_warning(`yui_csv_downloader(): ${skipped} group or calculation rows are not in the CSV`);
    }

    if(headers.length) {
        lines.unshift(headers.join(delimiter));
    }

    let contents = lines.join("\n");
    if(options && options.bom) {
        contents = "﻿" + contents;
    }

    set_file_contents(contents, "text/csv");
}

export {
    csv_safe_text,
    csv_field,
    yui_csv_downloader,
};
