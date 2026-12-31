/***********************************************************************
 *          i18n_keys_seen.test.js
 *
 *      A key of the locales that validate-locales cannot see in the source
 *      is a key it cannot defend: deleted from a locale, the build still
 *      says OK, and the text renders as its raw key in every language
 *      (`english`/`spanish`, the history's sort buttons and
 *      the own scope of a role's permission reached t() through a
 *      parameter of a helper of the app, unmarked).
 *
 *      A key handed to t() through a function of the app is made visible
 *      by declaring the function (`key_functions` of "validate-locales" in
 *      the package.json); one handed through a variable, the way the
 *      gobj-ui README ("Conventions", i18n) says: its module publishes it
 *      (`export const <NAME>_I18N_KEYS = [...]`) and the place that reads it
 *      is marked (`t(/* i18n: <NAME>_I18N_KEYS *\/ key)`).
 *
 *      This test asks the SAME reader the prebuild runs (the
 *      validate-locales of the gobj-ui this app builds with) which keys of
 *      the English locale it finds used, and compares the rest with
 *      UNSEEN below: the names that DATA brings (a column, a topic or a
 *      value of a treedb: `state`, `__icons__`), which no source can show.
 *      The list may only shrink:
 *
 *        - a key that is unseen and not in the list fails: declare its
 *          function, or publish and mark it; never add it here;
 *        - a key of the list that is seen now, or is gone from the locale,
 *          fails too: take it out of the list.
 *
 *          Copyright (c) 2026, ArtGins.
 *          All Rights Reserved.
 ***********************************************************************/
import {describe, test, expect} from "vitest";
import {readFileSync} from "node:fs";
import {createRequire} from "node:module";
import {pathToFileURL} from "node:url";

const APP = new URL("../", import.meta.url);
const GOBJ_UI = pathToFileURL(createRequire(import.meta.url).resolve("@yuneta/gobj-ui/src/c_yui_shell.js"));
const {collect_used_keys, app_key_functions} = await import(new URL("../scripts/validate-locales.mjs", GOBJ_UI).href);
const {en} = await import("./locales/en.js");

const PLURAL_RE = /_(zero|one|two|few|many|other)$/;

const UNSEEN = [
    "__icons__",
    "_xxx",
    "active",
    "agents",
    "email",
    "global",
    "label",
    "login",
    "off",
    "session",
    "settings",
    "state",
    "statistics"
];

/***************************************************************
 *  The keys of the English locale the reader finds no use of
 ***************************************************************/
function unseen_keys()
{
    let pkg = JSON.parse(readFileSync(new URL("package.json", APP), "utf8"));
    let cfg = pkg["validate-locales"] || {};
    let {keys} = collect_used_keys({
        src: [new URL("src/", APP)],
        locales: new URL("src/locales/", APP),
        config: new URL("src/app_config.json", APP),
        attr_keys: cfg.attr_keys || [],
        array_keys: cfg.array_keys || [],
        key_functions: app_key_functions(cfg.key_functions)
    });
    return Object.keys(en.translation)
        .filter((k) => !keys.has(k) && !keys.has(k.replace(PLURAL_RE, "")))
        .sort();
}

describe("validate-locales sees every key of the locales", () => {
    let unseen = unseen_keys();

    test("no key is unseen but the ones listed", () => {
        expect(unseen.filter((k) => !UNSEEN.includes(k))).toEqual([]);
    });

    test("the list holds no key that is seen now or gone", () => {
        expect(UNSEEN.filter((k) => !unseen.includes(k))).toEqual([]);
    });
});
