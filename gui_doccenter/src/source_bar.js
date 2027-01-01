/***********************************************************************
 *          source_bar.js
 *
 *      The line that says WHICH source is on the screen and HOW it is:
 *      the button that reads its origin again, the source (a select when
 *      there are several), and its state. The home page and the reader
 *      carry it.
 *
 *      It is built once and then updated in place: its state changes
 *      while somebody uses it, and a control that is drawn again loses
 *      the focus. What has a width that changes, the state, goes last.
 *
 *      It sends to its view:
 *          EV_REFRESH          {}
 *          EV_SELECT_SOURCE    {source}
 *
 *          Copyright (c) 2027, ArtGins.
 *          All Rights Reserved.
 ***********************************************************************/
import {createElement2, gobj_send_event} from "@yuneta/gobj-js";

import i18next, {t} from "i18next";

import {text_node} from "@yuneta/gobj-ui/src/yui_text.js";
import {yui_toolbar_icon} from "@yuneta/gobj-ui/src/yui_toolbar_icon.js";
import {date_time_format} from "@yuneta/gobj-ui/src/yui_date_text.js";

/*  Why a read failed: the `result` that the yuno gives  */
const CAUSES = {
    "bad-config":          "cause bad config",
    "no-memory-directory": "cause no memory directory",
    "no-git":              "cause no git",
    "no-branch":           "cause no branch",
    "fetch-failed":        "cause fetch failed",
    "git-failed":          "cause git failed",
    "too-big":             "cause source too big",
    "timeout":             "cause timeout",
    "job-error":           "cause job error",
    "directory-failed":    "cause directory failed",
    "store-failed":        "cause store failed"
};

export const SOURCE_BAR_I18N_KEYS = [
    "cause bad config", "cause no memory directory", "cause no git", "cause no branch",
    "cause fetch failed", "cause git failed", "cause source too big", "cause timeout",
    "cause job error", "cause directory failed", "cause store failed", "cause unknown"
];


/*  The day and the minute: the second of a change says nothing here  */
const MOMENT_OPTIONS = {
    day: "numeric", month: "short", year: "numeric",
    hour: "2-digit", minute: "2-digit",
    hourCycle: "h23"
};


/***************************************************************
 *  A moment of the yuno (epoch seconds) as text, "" for none.
 ***************************************************************/
function moment_text(seconds)
{
    if(!(seconds > 0)) {
        return "";
    }
    return date_time_format(i18next.language, MOMENT_OPTIONS).format(new Date(seconds * 1000));
}

/***************************************************************
 *  What a source is called.
 ***************************************************************/
function source_title(row)
{
    return row.title || row.source;
}

/***************************************************************
 *  The bar of the view `gobj`, empty: update_source_bar() fills it.
 ***************************************************************/
function build_source_bar(gobj)
{
    return createElement2(["div", {class: "SOURCE_BAR"}, [
        ["button", {
            class:                  "SOURCE_REFRESH button",
            type:                   "button",
            title:                  t("look for changes"),
            "data-i18n-title":      "look for changes",
            "aria-label":           t("look for changes"),
            "data-i18n-aria-label": "look for changes"
        }, [
            ["span", {class: "icon"}, [yui_toolbar_icon("yi-arrows-rotate")]]
        ], {
            click: () => {
                gobj_send_event(gobj, "EV_REFRESH", {}, gobj);
            }
        }],
        ["div", {class: "SOURCE_SELECT_BOX select"}, [
            ["select", {
                class:                  "SOURCE_SELECT",
                title:                  t("source"),
                "data-i18n-title":      "source",
                "aria-label":           t("source"),
                "data-i18n-aria-label": "source"
            }, [], {
                change: (ev) => {
                    gobj_send_event(gobj, "EV_SELECT_SOURCE", {source: ev.target.value}, gobj);
                }
            }]
        ]],
        ["h1", {class: "SOURCE_TITLE"}, ""],
        ["p", {class: "SOURCE_STATE", role: "status"}, []]
    ]]);
}

/***************************************************************
 *  The state of a source, in words: when it was read, or why not.
 ***************************************************************/
function state_spec(row)
{
    const read_at = moment_text(row.read_at);
    const when = [
        ["span", {class: "SOURCE_READ_AT", i18n: read_at ? "read on" : "not read yet"},
            read_at ? "read on" : "not read yet"],
        ["span", {class: "SOURCE_READ_TIME"}, read_at]
    ];
    if(!row.result) {
        return when;
    }
    const cause = CAUSES[row.result] || "cause unknown";
    return [
        ["span", {class: "SOURCE_FAILED icon has-text-danger"}, [["i", {class: "yi-triangle-exclamation"}]]],
        ["span", {class: "SOURCE_CAUSE", i18n: /* i18n: SOURCE_BAR_I18N_KEYS */ cause}, cause],
        ...when,
        ["span", {class: "SOURCE_DETAIL"}, row.comment || ""]
    ];
}

/***************************************************************
 *  Write the state of `source` in its bar.
 ***************************************************************/
function update_source_bar($bar, sources, source)
{
    const row = sources.find((known) => known.source === source) || null;
    const several = sources.length > 1;

    $bar.classList.toggle("is-hidden", !row);
    if(!row) {
        return;
    }

    const $refresh = $bar.querySelector(".SOURCE_REFRESH");
    $refresh.classList.toggle("is-loading", !!row.reading);

    $bar.querySelector(".SOURCE_SELECT_BOX").classList.toggle("is-hidden", !several);
    const $title = $bar.querySelector(".SOURCE_TITLE");
    $title.classList.toggle("is-hidden", several);
    $title.textContent = source_title(row);

    const $select = $bar.querySelector(".SOURCE_SELECT");
    const options = JSON.stringify(sources.map((known) => [known.source, source_title(known)]));
    if($select.dataset.options !== options) {
        $select.dataset.options = options;
        $select.replaceChildren(...sources.map((known) => createElement2(
            ["option", {value: known.source}, [text_node(source_title(known))]])));
    }
    $select.value = source;

    const $state = $bar.querySelector(".SOURCE_STATE");
    $state.replaceChildren(...state_spec(row).map((spec) => createElement2(spec, t)));
}

export {build_source_bar, update_source_bar, moment_text, source_title};
