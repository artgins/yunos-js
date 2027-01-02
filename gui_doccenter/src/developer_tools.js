/***********************************************************************
 *          developer_tools.js
 *
 *          The developer tools are a choice of the reader, off until the
 *          box of the Preferences page turns them on. Kept in
 *          localStorage, as the theme is.
 *
 *          This only keeps the choice and draws the box: what it changes
 *          (the entry of the account menu, the window, its traces) is an
 *          action of C_APP, EV_SET_DEVELOPER_TOOLS {on}.
 *
 *          Copyright (c) 2027, ArtGins.
 *          All Rights Reserved.
 ***********************************************************************/
import {
    createElement2,
    gobj_send_event,
    kw_get_local_storage_value,
    kw_set_local_storage_value,
} from "@yuneta/gobj-js";

import {t} from "i18next";

import {yui_pref_box} from "@yuneta/gobj-ui/src/yui_preferences.js";


const STORAGE_KEY = "developer_tools";


/***************************************************************
 *  Did the reader turn them on in this browser?
 ***************************************************************/
function developer_tools_are_on()
{
    return kw_get_local_storage_value(STORAGE_KEY, false, false) === true;
}

/***************************************************************
 *  Remember the choice.
 ***************************************************************/
function keep_developer_tools(on)
{
    return kw_set_local_storage_value(STORAGE_KEY, on);
}

/***************************************************************
 *  The box of the Preferences page. `gobj` is C_APP.
 ***************************************************************/
function build_developer_tools_box(gobj)
{
    const $input = createElement2(["input", {
        class: "DEVELOPER_TOOLS_INPUT", type: "checkbox", "aria-describedby": "developer-tools-help",
        title: t("developer tools"), "data-i18n-title": "developer tools",
        "aria-label": t("developer tools"), "data-i18n-aria-label": "developer tools"
    }, [], {
        change: () => {
            gobj_send_event(gobj, "EV_SET_DEVELOPER_TOOLS", {on: $input.checked}, gobj);
        }
    }]);
    $input.checked = developer_tools_are_on();

    return createElement2(yui_pref_box([
        ["label", {class: "DEVELOPER_TOOLS_LABEL checkbox"}, [
            $input,
            ["span", {i18n: "developer tools"}, "developer tools"]
        ]],
        ["p", {class: "DEVELOPER_TOOLS_HELP", id: "developer-tools-help", i18n: "developer tools help"},
            "developer tools help"]
    ], "DEVELOPER_TOOLS"));
}

export {developer_tools_are_on, keep_developer_tools, build_developer_tools_box};
