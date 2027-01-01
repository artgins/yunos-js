/***********************************************************************
 *          view_doubles.js
 *
 *      What the views of DocCenter stand on, for their wiring tests: the
 *      link to the yuno (its two attributes, and the events it takes,
 *      which are kept), and the shell (its two events).
 *
 *      A test mocks the two functions of the shell that a view calls:
 *
 *          vi.mock("@yuneta/gobj-ui/src/c_yui_shell.js", () => ({
 *              yui_shell_of:       () => world.shell,
 *              yui_shell_navigate: (shell, route, options) => world.navigate(route, options)
 *          }));
 *
 *          Copyright (c) 2027, ArtGins.
 *          All Rights Reserved.
 ***********************************************************************/
import {
    SDATA, SDATA_END, data_type_t, event_flag_t,
    gclass_create,
    gobj_start_up, gobj_create_yuno, gobj_create, gobj_create_service,
    gobj_start, gobj_stop_tree, gobj_destroy,
    gobj_publish_event, gobj_read_attr, gobj_write_attr,
    set_log_callback, set_strings_are_text,
} from "@yuneta/gobj-js";
import i18next from "i18next";

import {en} from "../src/locales/en.js";
import {es} from "../src/locales/es.js";

const LINK_IN = ["EV_LOAD_SOURCE", "EV_READ_DOCUMENT", "EV_REFRESH_SOURCE"];
const LINK_OUT = ["EV_SOURCES", "EV_DOCUMENTS", "EV_DOCUMENT"];
const SHELL_OUT = ["EV_ROUTE_CHANGED", "EV_LANGUAGE_CHANGED"];

export const world = {
    yuno:   null,
    shell:  null,
    link:   null,
    view:   null,
    asked:  [],     /*  what the view asked the link for, as "EV_X source path"  */
    routes: [],     /*  where the view went: [route, options]  */
    logged: [],

    navigate(route, options) {
        world.routes.push([route, options || {}]);
    }
};

/***************************************************************
 *  Once per test file.
 ***************************************************************/
export async function start_world(register_view)
{
    await i18next.init({lng: "en", keySeparator: false, nsSeparator: false, resources: {en, es}});
    gobj_start_up(null, null, null, null, null, null, null);
    set_strings_are_text(true);
    set_log_callback((level, msg) => {
        world.logged.push({level: String(level), msg: String(msg)});
    });
    register_view();

    const out = event_flag_t.EVF_OUTPUT_EVENT | event_flag_t.EVF_NO_WARN_SUBS;
    gclass_create("C_TEST_YUNO", [], [["ST_IDLE", []]], {}, 0, [SDATA_END()], {}, 0, 0, 0, 0);
    gclass_create("C_TEST_SHELL", SHELL_OUT.map((event) => [event, out]),
        [["ST_IDLE", []]], {}, 0, [SDATA_END()], {}, 0, 0, 0, 0);
    gclass_create("C_TEST_LINK",
        LINK_OUT.map((event) => [event, out]).concat(LINK_IN.map((event) => [event, 0])),
        [["ST_IDLE", LINK_IN.map((event) => [event, (gobj, ev, kw) => {
            world.asked.push([ev, kw.source, kw.path].filter((part) => part !== undefined).join(" "));
            return 0;
        }, null])]], {}, 0, [
            SDATA(data_type_t.DTP_JSON, "sources", 0, null, ""),
            SDATA(data_type_t.DTP_JSON, "lists", 0, "{}", ""),
            SDATA_END()
        ], {}, 0, 0, 0, 0);

    world.yuno = gobj_create_yuno("views_yuno", "C_TEST_YUNO", {});
    gobj_start(world.yuno);
}

/***************************************************************
 *  A view of the gclass `gclass_name`, in the page, with nothing known.
 ***************************************************************/
export async function open_view(gclass_name)
{
    await i18next.changeLanguage("en");
    world.link = gobj_create_service("doc_link", "C_TEST_LINK", {}, world.yuno);
    world.shell = gobj_create("shell", "C_TEST_SHELL", {}, world.yuno);
    world.view = gobj_create("view", gclass_name, {}, world.shell);
    document.body.replaceChildren(gobj_read_attr(world.view, "$container"));
    gobj_start(world.view);
    world.asked = [];
    world.routes = [];
    world.logged = [];
}

export function close_view()
{
    for(const gobj of [world.view, world.shell, world.link]) {
        gobj_stop_tree(gobj);
        gobj_destroy(gobj);
    }
}

/***************************************************************
 *  What the yuno says
 ***************************************************************/
export function sources_are(rows)
{
    gobj_write_attr(world.link, "sources", rows);
    gobj_publish_event(world.link, "EV_SOURCES", {});
}

export function list_is(source, list)
{
    gobj_write_attr(world.link, "lists", {
        ...gobj_read_attr(world.link, "lists"),
        [source]: {documents: [], home: [], skipped: [], ...list}
    });
    gobj_publish_event(world.link, "EV_DOCUMENTS", {source: source, error: ""});
}

/***************************************************************
 *  What the shell says: "/documents/team/a.md"
 ***************************************************************/
export function route_is(route, more)
{
    const [, base, ...tail] = route.split("/");
    gobj_publish_event(world.shell, "EV_ROUTE_CHANGED",
        {route: route, base: `/${base}`, subpath: tail.join("/"), from_history: false, ...more});
}

export async function language_is(language)
{
    await i18next.changeLanguage(language);
    gobj_publish_event(world.shell, "EV_LANGUAGE_CHANGED", {language: language});
}

/***************************************************************
 *  What is on the page
 ***************************************************************/
export function $one(selector)
{
    return document.querySelector(selector);
}

export function texts(selector)
{
    return [...document.querySelectorAll(selector)].map(($el) => $el.textContent);
}

export function errors()
{
    return world.logged.filter((l) => l.level === "error").map((l) => l.msg);
}
