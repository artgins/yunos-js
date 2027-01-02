/***********************************************************************
 *          about.js
 *
 *          What "About" shows: what this is, which version, on which
 *          server and for which user, what it is made with, and where its
 *          documentation, its code and its licenses are.
 *
 *          Copyright (c) 2027, ArtGins.
 *          All Rights Reserved.
 ***********************************************************************/
import {createElement2} from "@yuneta/gobj-js";

import {text_node} from "@yuneta/gobj-ui/src/yui_text.js";

import {deploy_info} from "./conf/deploy.js";
import pkg from "../package.json";


const REPOSITORY = "https://github.com/artgins/yunos-js";

/*  The keys that row() and link() take  */
export const ABOUT_I18N_KEYS = [
    "server", "user", "made with",
    "documentation", "source code", "licenses of its libraries", "free software, mit license"
];


/***************************************************************
 *  A row of the table: a name, and its value, in nodes.
 ***************************************************************/
function row(name_key, ...value)
{
    return ["tr", {class: "ABOUT_ROW"}, [
        ["th", {class: "ABOUT_LABEL", scope: "row",
                i18n: /* i18n: ABOUT_I18N_KEYS */ name_key}, name_key],
        ["td", {class: "ABOUT_VALUE"}, value]
    ]];
}

/***************************************************************
 *  A link that leaves the page.
 ***************************************************************/
function link(text_key, href, logical_class)
{
    return ["a", {class: `${logical_class} ABOUT_LINK`, href: href, target: "_blank",
                  rel: "noopener noreferrer", i18n: /* i18n: ABOUT_I18N_KEYS */ text_key}, text_key];
}

/***************************************************************
 *  A piece of a value that stays in one line. The space after it
 *  is of the style: createElement2 trims the one of a text.
 ***************************************************************/
function piece(text)
{
    return ["span", {class: "ABOUT_PIECE"}, text_node(text)];
}

function build_about(username)
{
    return createElement2(["div", {class: "ABOUT_BOX"}, [
        ["div", {class: "ABOUT_HEAD"}, [
            ["img", {class: "ABOUT_MARK", src: "/doccenter-mark.svg", alt: "", width: "56", height: "56"}],
            ["div", {}, [
                ["p", {class: "ABOUT_NAME"}, "DocCenter"],
                ["p", {class: "ABOUT_VERSION"}, [
                    ["span", {i18n: "version"}, "version"],
                    ["span", {class: "ABOUT_VERSION_NUMBER"}, text_node(pkg.version)]
                ]]
            ]]
        ]],
        ["p", {class: "ABOUT_DESCRIPTION", i18n: "about description"}, "about description"],
        ["table", {class: "ABOUT_TABLE"}, [
            ["tbody", {}, [
                row("server", text_node(deploy_info().host)),
                row("user", text_node(username)),
                row("made with", piece("Yuneta:"),
                    piece(`gobj-js ${__GOBJ_JS_VERSION__},`), piece(`gobj-ui ${__GOBJ_UI_VERSION__}`))
            ]]
        ]],
        ["p", {class: "ABOUT_LINKS"}, [
            link("documentation", "https://doc.yuneta.io/doccenter", "ABOUT_DOC"),
            link("source code", `${REPOSITORY}/tree/main/gui_doccenter`, "ABOUT_SOURCE"),
            link("licenses of its libraries", "/licenses.txt", "ABOUT_LICENSES")
        ]],
        ["p", {class: "ABOUT_RIGHTS"}, [
            ["span", {}, "© 2026-2027 ArtGins"],
            link("free software, mit license", `${REPOSITORY}/blob/main/LICENSE`, "ABOUT_LICENSE")
        ]]
    ]]);
}

export {build_about};
