/***********************************************************************
 *          c_doc_home.js
 *          C_DOC_HOME GClass.
 *
 *          The home page of a source: the sections that the
 *          configuration of the yuno puts first (`home`), each one with a
 *          card for each of its documents -- its title, when it changed
 *          and how it starts. The last one that changed goes first, and a
 *          card opens its document.
 *
 *          Mounted by the shell at /home; the tail of the route is the
 *          source. With none it is the one that was on the screen, or the
 *          first that this user can read.
 *
 *          It reads the attributes of C_DOC_LINK and asks it for what is
 *          missing; the page is drawn again when it says that something
 *          arrived.
 *
 *          Copyright (c) 2027, ArtGins.
 *          All Rights Reserved.
 ***********************************************************************/
import {
    SDATA,
    SDATA_END,
    data_type_t,
    gclass_create,
    log_error,
    gobj_parent,
    gobj_find_service,
    gobj_read_attr,
    gobj_write_attr,
    gobj_read_pointer_attr,
    gobj_subscribe_event,
    gobj_send_event,
    gobj_change_state,
    createElement2,
    refresh_language,
    html_markup,
} from "@yuneta/gobj-js";

import {t} from "i18next";

import {yui_shell_of, yui_shell_navigate} from "@yuneta/gobj-ui/src/c_yui_shell.js";
import {text_node} from "@yuneta/gobj-ui/src/yui_text.js";

import {HOME_ROUTE, home_route, parse_home_tail, document_route} from "./doc_routes.js";
import {label_of} from "./doc_tree.js";
import {plain_title, render_excerpt} from "./markdown.js";
import {build_source_bar, update_source_bar, moment_text, source_title} from "./source_bar.js";

/***************************************************************
 *              Constants
 ***************************************************************/
const GCLASS_NAME = "C_DOC_HOME";

const names = new Intl.Collator(undefined, {numeric: true});

/*  The cards of a section before "show all"  */
const CARDS_MAX = 12;

/***************************************************************
 *              Data
 ***************************************************************/
const attrs_table = [
SDATA(data_type_t.DTP_POINTER,  "subscriber",   0,  null,   "Subscriber of output events"),
SDATA(data_type_t.DTP_POINTER,  "$container",   0,  null,   "Root HTMLElement (shell view contract)"),
SDATA_END()
];

let PRIVATE_DATA = {
    shell:      null,
    link:       null,
    asked:      "",         /*  the source that the route names, "" when it names none  */
    source:     "",         /*  on the screen, "" while there is none  */
    show_all:   null,       /*  Set: the sections shown whole, by their place  */
};

let __gclass__ = null;




                    /******************************
                     *      Framework Methods
                     ******************************/




/***************************************************************
 *          Framework Method: Create
 ***************************************************************/
function mt_create(gobj)
{
    const priv = gobj.priv;

    /*
     *  CHILD subscription model
     */
    let subscriber = gobj_read_pointer_attr(gobj, "subscriber");
    if(!subscriber) {
        subscriber = gobj_parent(gobj);
    }
    gobj_subscribe_event(gobj, null, {}, subscriber);

    priv.show_all = new Set();
    priv.shell = yui_shell_of(gobj);
    priv.link = gobj_find_service("doc_link", true);

    gobj_write_attr(gobj, "$container", createElement2(
        ["div", {class: `${GCLASS_NAME} HOME_PAGE`}, [
            build_source_bar(gobj),
            ["div", {class: "HOME_BODY"}, []]
        ]]
    ));

    gobj_subscribe_event(priv.shell, "EV_ROUTE_CHANGED", {}, gobj);
    gobj_subscribe_event(priv.shell, "EV_LANGUAGE_CHANGED", {}, gobj);
    gobj_subscribe_event(priv.link, "EV_SOURCES", {}, gobj);
    gobj_subscribe_event(priv.link, "EV_DOCUMENTS", {}, gobj);
}

/***************************************************************
 *          Framework Method: Start
 ***************************************************************/
function mt_start(gobj)
{
    draw(gobj);
}

/***************************************************************
 *          Framework Method: Stop
 ***************************************************************/
function mt_stop(gobj)
{
}

/***************************************************************
 *          Framework Method: Destroy
 ***************************************************************/
function mt_destroy(gobj)
{
    gobj_read_attr(gobj, "$container").remove();
}




                    /***************************
                     *      Local Methods
                     ***************************/




/***************************************************************
 *  The source on the screen: the one that the route names, if this user
 *  can read it; with no name, the one that was there, or the first. Its
 *  list is asked for when it is not here.
 ***************************************************************/
function choose_source(gobj)
{
    const priv = gobj.priv;
    const sources = gobj_read_attr(priv.link, "sources") || [];
    const wanted = priv.asked || priv.source;
    const chosen = sources.find((row) => row.source === wanted) || (priv.asked ? null : sources[0]);
    const source = chosen ? chosen.source : "";

    if(source !== priv.source) {
        priv.source = source;
        priv.show_all.clear();
    }
    if(source === "") {
        gobj_change_state(gobj, "ST_NO_SOURCE");
    } else if(gobj_read_attr(priv.link, "lists")[source]) {
        gobj_change_state(gobj, "ST_SHOWN");
    } else {
        gobj_change_state(gobj, "ST_WAIT_DOCUMENTS");
        gobj_send_event(priv.link, "EV_LOAD_SOURCE", {source: source}, gobj);
    }
}

/***************************************************************
 *  One document: the whole card is a link to it.
 ***************************************************************/
function card_spec(gobj, doc)
{
    const label = label_of({path: doc.path, title: plain_title(doc.title)});
    return ["a", {
        class:        "HOME_CARD box",
        href:         `#${document_route(gobj.priv.source, doc.path)}`,
        title:        doc.path,
        "aria-label": label
    }, [
        ["span", {class: "HOME_CARD_TITLE"}, [text_node(label)]],
        ["span", {class: "HOME_CARD_DATE"}, moment_text(doc.changed_at)],
        ["div", {class: "HOME_CARD_TEXT DOC_TEXT content"}, html_markup(render_excerpt(doc.opening))]
    ]];
}

/***************************************************************
 *  One section of the home page.
 ***************************************************************/
function section_spec(gobj, section, at)
{
    const docs = [...section.documents].sort((a, b) =>
        (b.changed_at - a.changed_at) || names.compare(a.path, b.path));
    const all = docs.length <= CARDS_MAX || gobj.priv.show_all.has(at);
    const shown = all ? docs : docs.slice(0, CARDS_MAX);

    return ["section", {class: "HOME_SECTION"}, [
        ...(section.title ? [["h2", {class: "HOME_SECTION_TITLE"}, [text_node(section.title)]]] : []),
        ...(docs.length === 0 ? [["p", {class: "HOME_SECTION_EMPTY", i18n: "nothing here now"},
            "nothing here now"]] : []),
        ["div", {class: "HOME_CARDS"}, shown.map((doc) => card_spec(gobj, doc))],
        ...(all ? [] : [["button", {
            class:                  "HOME_SHOW_ALL button",
            type:                   "button",
            title:                  t("show all documents"),
            "data-i18n-title":      "show all documents",
            "aria-label":           t("show all documents"),
            "data-i18n-aria-label": "show all documents"
        }, [
            ["span", {i18n: "show all documents"}, "show all documents"],
            ["span", {class: "HOME_COUNT"}, String(docs.length)]
        ], {
            click: () => {
                gobj_send_event(gobj, "EV_SHOW_ALL", {section: at}, gobj);
            }
        }]])
    ]];
}

/***************************************************************
 *  What goes below the bar.
 ***************************************************************/
function body_specs(gobj)
{
    const {link, source} = gobj.priv;

    if(source === "") {
        const sources = gobj_read_attr(link, "sources");
        if(sources === null) {
            return [["progress", {class: "HOME_WAIT WAIT_MARK progress is-small"}]];
        }
        if(sources.length === 0) {
            return [["p", {class: "HOME_NOTHING NOTICE", i18n: "you can read nothing yet"},
                "you can read nothing yet"]];
        }
        return [
            ["p", {class: "HOME_NO_SOURCE NOTICE", i18n: "source not there"}, "source not there"],
            ...sources.map((row) => ["a", {class: "HOME_TO_SOURCE button", href: `#${home_route(row.source)}`},
                [text_node(source_title(row))]])
        ];
    }
    const list = gobj_read_attr(link, "lists")[source];
    if(!list) {
        return [["progress", {class: "HOME_WAIT WAIT_MARK progress is-small"}]];
    }
    if(list.home.every((section) => section.documents.length === 0)) {
        return [["a", {class: "HOME_TO_DOCUMENTS button", href: `#${document_route(source)}`,
                       i18n: "see the documents"}, "see the documents"]];
    }
    return list.home.map((section, at) => section_spec(gobj, section, at));
}

/***************************************************************
 *  The bar, in place.
 ***************************************************************/
function draw_bar(gobj)
{
    const {link, source} = gobj.priv;
    const $container = gobj_read_attr(gobj, "$container");
    update_source_bar($container.querySelector(".SOURCE_BAR"), gobj_read_attr(link, "sources") || [], source);
}

/***************************************************************
 *  The whole page.
 ***************************************************************/
function draw(gobj)
{
    draw_bar(gobj);
    const $body = gobj_read_attr(gobj, "$container").querySelector(".HOME_BODY");
    $body.replaceChildren(...body_specs(gobj).map((spec) => createElement2(spec, t)));
    refresh_language($body, t);
}




                    /***************************
                     *      Actions
                     ***************************/




/***************************************************************
 *  {base, subpath}: the shell went somewhere.
 ***************************************************************/
function ac_route_changed(gobj, event, kw, src)
{
    if(kw.base !== HOME_ROUTE) {
        return 0;
    }
    const before = gobj.priv.source;
    gobj.priv.asked = parse_home_tail(kw.subpath);
    choose_source(gobj);
    if(gobj.priv.source !== before || before === "") {
        draw(gobj);
    }
    return 0;
}

/***************************************************************
 *  The sources changed: their state, or which ones there are.
 ***************************************************************/
function ac_sources(gobj, event, kw, src)
{
    const before = gobj.priv.source;
    choose_source(gobj);
    if(gobj.priv.source !== before || before === "") {
        draw(gobj);
    } else {
        draw_bar(gobj);
    }
    return 0;
}

/***************************************************************
 *  {source, error}: the documents of a source arrived. When they did
 *  not, the source is not there any more for this user: EV_SOURCES says
 *  it in the next session, and the mark of waiting would stay until
 *  then, so the page goes back to what it has.
 ***************************************************************/
function ac_documents(gobj, event, kw, src)
{
    if(kw.source !== gobj.priv.source) {
        return 0;
    }
    if(kw.error) {
        const $body = gobj_read_attr(gobj, "$container").querySelector(".HOME_BODY");
        $body.replaceChildren(createElement2(
            ["p", {class: "HOME_FAILED NOTICE", i18n: "the documents could not be read"},
                "the documents could not be read"], t));
        return 0;
    }
    gobj_change_state(gobj, "ST_SHOWN");
    draw(gobj);
    return 0;
}

/***************************************************************
 *  The dates are text, and the cards carry translated words.
 ***************************************************************/
function ac_language_changed(gobj, event, kw, src)
{
    draw(gobj);
    return 0;
}

/***************************************************************
 *  {source}: the select of the bar.
 ***************************************************************/
function ac_select_source(gobj, event, kw, src)
{
    yui_shell_navigate(gobj.priv.shell, home_route(kw.source));
    return 0;
}

/***************************************************************
 *  The button of the bar.
 ***************************************************************/
function ac_refresh(gobj, event, kw, src)
{
    gobj_send_event(gobj.priv.link, "EV_REFRESH_SOURCE", {source: gobj.priv.source}, gobj);
    return 0;
}

/***************************************************************
 *  {section}: every document of a section.
 ***************************************************************/
function ac_show_all(gobj, event, kw, src)
{
    gobj.priv.show_all.add(kw.section);
    draw(gobj);
    return 0;
}

/***************************************************************
 *              FSM
 ***************************************************************/
/*---------------------------------------------*
 *          Global methods table
 *---------------------------------------------*/
const gmt = {
    mt_create:  mt_create,
    mt_start:   mt_start,
    mt_stop:    mt_stop,
    mt_destroy: mt_destroy
};

/***************************************************************
 *          Create the GClass
 ***************************************************************/
function create_gclass(gclass_name)
{
    if(__gclass__) {
        log_error(`GClass ALREADY created: ${gclass_name}`);
        return -1;
    }

    /*---------------------------------------------*
     *          States
     *---------------------------------------------*/
    const states = [
        /*  The sources are not known, or this user can read none  */
        ["ST_NO_SOURCE", [
            ["EV_ROUTE_CHANGED",        ac_route_changed,       null],
            ["EV_SOURCES",              ac_sources,             null],
            ["EV_DOCUMENTS",            ac_documents,           null],
            ["EV_LANGUAGE_CHANGED",     ac_language_changed,    null]
        ]],
        ["ST_WAIT_DOCUMENTS", [
            ["EV_ROUTE_CHANGED",        ac_route_changed,       null],
            ["EV_SOURCES",              ac_sources,             null],
            ["EV_DOCUMENTS",            ac_documents,           null],
            ["EV_LANGUAGE_CHANGED",     ac_language_changed,    null],
            ["EV_SELECT_SOURCE",        ac_select_source,       null],
            ["EV_REFRESH",              ac_refresh,             null]
        ]],
        ["ST_SHOWN", [
            ["EV_ROUTE_CHANGED",        ac_route_changed,       null],
            ["EV_SOURCES",              ac_sources,             null],
            ["EV_DOCUMENTS",            ac_documents,           null],
            ["EV_LANGUAGE_CHANGED",     ac_language_changed,    null],
            ["EV_SELECT_SOURCE",        ac_select_source,       null],
            ["EV_REFRESH",              ac_refresh,             null],
            ["EV_SHOW_ALL",             ac_show_all,            null]
        ]]
    ];

    /*---------------------------------------------*
     *          Events
     *---------------------------------------------*/
    const event_types = [
        ["EV_ROUTE_CHANGED",        0],
        ["EV_SOURCES",              0],
        ["EV_DOCUMENTS",            0],
        ["EV_LANGUAGE_CHANGED",     0],
        ["EV_SELECT_SOURCE",        0],
        ["EV_REFRESH",              0],
        ["EV_SHOW_ALL",             0]
    ];

    __gclass__ = gclass_create(
        gclass_name,
        event_types,
        states,
        gmt,
        0,  // lmt,
        attrs_table,
        PRIVATE_DATA,
        0,  // authz_table,
        0,  // command_table,
        0,  // s_user_trace_level
        0   // gclass_flag
    );

    if(!__gclass__) {
        return -1;
    }

    return 0;
}

/***************************************************************
 *          Register GClass
 ***************************************************************/
function register_c_doc_home()
{
    return create_gclass(GCLASS_NAME);
}

export {register_c_doc_home};
