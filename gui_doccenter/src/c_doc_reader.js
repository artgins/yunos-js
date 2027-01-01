/***********************************************************************
 *          c_doc_reader.js
 *          C_DOC_READER GClass.
 *
 *          The reader: the tree of the documents of a source, the
 *          document that is read, and the index of its headings.
 *
 *          Mounted by the shell at /documents, and never destroyed while
 *          there is a session (keep_alive): the tree keeps its filter and
 *          its directories, and a document the place where it was read.
 *          What is on the screen is the tail of the route
 *          (doc_routes.js), so each document has an address:
 *
 *              (nothing)             the document that was read last, when
 *                                    the reader comes from another view;
 *                                    else the list of the source
 *              <source>              its documents
 *              <source>/<path>       a document, or a directory
 *              ...:<anchor>          at one of its headings
 *
 *          A directory shows its README.md, or what is in it when it has
 *          none. On a phone one pane is seen at a time (data-view), the
 *          list or the document, and the route of the source alone is the
 *          list.
 *
 *          States:
 *              ST_WAIT_LIST        the documents of the source are not here
 *              ST_WAIT_DOCUMENT    a document was asked for
 *              ST_SHOWN            what the route says is on the screen
 *
 *          What was on the screen stays while the next one comes, and the
 *          mark of waiting is seen only when it takes long (app.css).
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
    gobj_post_event,
    gobj_change_state,
    createElement2,
    refresh_language,
    html_markup,
} from "@yuneta/gobj-js";

import {t} from "i18next";

import {yui_shell_of, yui_shell_navigate} from "@yuneta/gobj-ui/src/c_yui_shell.js";
import {yui_shell_show_modal} from "@yuneta/gobj-ui/src/shell_modals.js";
import {yui_toolbar_icon} from "@yuneta/gobj-ui/src/yui_toolbar_icon.js";
import {attach_clear} from "@yuneta/gobj-ui/src/yui_inputs.js";
import {text_node} from "@yuneta/gobj-ui/src/yui_text.js";

import {DOCUMENTS_ROUTE, document_route, parse_document_tail} from "./doc_routes.js";
import {
    label_of, name_of, path_kinds, readme_of,
    build_tree, find_directory, filter_documents, tree_rows, ancestors_of,
} from "./doc_tree.js";
import {links_of} from "./doc_links.js";
import {render_markdown} from "./markdown.js";
import {build_source_bar, update_source_bar, moment_text} from "./source_bar.js";

/***************************************************************
 *              Constants
 ***************************************************************/
const GCLASS_NAME = "C_DOC_READER";

/*  A source with more documents than this starts with its directories
 *  closed  */
const OPEN_TREE_MAX = 60;

/*  The rows of the tree that are drawn: with more, the filter finds  */
const ROWS_MAX = 500;

/*  The levels of the index, from the highest one of the document  */
const INDEX_LEVELS = 3;

/*  Why a file of the source is not served: the `cause` of the yuno  */
const SKIPPED = {
    "too-big":      "skipped too big",
    "not-text":     "skipped not text",
    "bad-name":     "skipped bad name",
    "not-readable": "skipped not readable"
};
export const SKIPPED_I18N_KEYS = [
    "skipped too big", "skipped not text", "skipped bad name", "skipped not readable", "skipped"
];

export const TREE_I18N_KEYS = ["no document matches", "there are no documents"];

export const NOTICE_I18N_KEYS = [
    "you can read nothing yet", "source not there", "document not there",
    "the documents could not be read", "the document could not be read",
    ...SKIPPED_I18N_KEYS
];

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
    on_screen:  false,      /*  this view is the one of the shell  */
    where:      null,       /*  {source, path, anchor} of the route  */
    route:      "",         /*  ...as a route  */
    filter:     "",
    folded:     null,       /*  Map: source -> Set of its closed directories  */
    unfold:     false,      /*  the way to the document of the route is still to open in the tree  */
    reading:    null,       /*  {source, path} of the document asked for  */
    shown:      null,       /*  {source, path, changed_at, size, headings} of the document on the screen  */
    scroll_to:  0,          /*  where to go when it is: a number, "anchor", or "keep"  */
    scroll_top: 0,          /*  where the document is now: it reads 0 when the view is hidden  */
    scrolls:    null,       /*  Map: route -> where it was left  */
    index:      null,       /*  the dialog of the index, when it is open  */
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

    priv.where = parse_document_tail("");
    priv.folded = new Map();
    priv.scrolls = new Map();
    priv.shell = yui_shell_of(gobj);
    priv.link = gobj_find_service("doc_link", true);

    build_ui(gobj);

    gobj_subscribe_event(priv.shell, "EV_ROUTE_CHANGED", {}, gobj);
    gobj_subscribe_event(priv.shell, "EV_LANGUAGE_CHANGED", {}, gobj);
    gobj_subscribe_event(priv.link, "EV_SOURCES", {}, gobj);
    gobj_subscribe_event(priv.link, "EV_DOCUMENTS", {}, gobj);
    gobj_subscribe_event(priv.link, "EV_DOCUMENT", {}, gobj);
}

/***************************************************************
 *          Framework Method: Start
 ***************************************************************/
function mt_start(gobj)
{
}

/***************************************************************
 *          Framework Method: Stop
 ***************************************************************/
function mt_stop(gobj)
{
    close_index(gobj);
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
 *  The element of this view with the logical class `name`.
 ***************************************************************/
function $of(gobj, name)
{
    return gobj_read_attr(gobj, "$container").querySelector(`.${name}`);
}

/***************************************************************
 *  The page, empty.
 ***************************************************************/
function build_ui(gobj)
{
    const $container = createElement2(
        ["div", {class: `${GCLASS_NAME} READER_PAGE`, "data-view": "list"}, [
            ["div", {class: "READER_LIST"}, [
                build_source_bar(gobj),
                ["div", {class: "READER_FILTER_BOX control"}, [
                    ["input", {
                        class:                   "READER_FILTER input",
                        type:                    "text",
                        autocomplete:            "off",
                        spellcheck:              "false",
                        placeholder:             t("filter documents"),
                        "data-i18n-placeholder": "filter documents",
                        title:                   t("filter documents"),
                        "data-i18n-title":       "filter documents",
                        "aria-label":            t("filter documents"),
                        "data-i18n-aria-label":  "filter documents"
                    }, [], {
                        input: (ev) => {
                            gobj_send_event(gobj, "EV_FILTER", {text: ev.target.value}, gobj);
                        }
                    }]
                ]],
                ["nav", {
                    class:                  "READER_TREE",
                    "aria-label":           t("documents"),
                    "data-i18n-aria-label": "documents"
                }, []],
                ["details", {class: "READER_SKIPPED is-hidden"}, []]
            ]],
            ["div", {class: "READER_DOCUMENT", "aria-busy": "false"}, [
                ["div", {class: "READER_HEAD"}, [
                    ["a", {
                        class:                  "READER_TO_LIST button",
                        href:                   `#${DOCUMENTS_ROUTE}`,
                        title:                  t("back to the list"),
                        "data-i18n-title":      "back to the list",
                        "aria-label":           t("back to the list"),
                        "data-i18n-aria-label": "back to the list"
                    }, [["span", {class: "icon"}, [yui_toolbar_icon("yi-arrow-left")]]]],
                    ["button", {
                        class:                  "READER_OPEN_INDEX button",
                        type:                   "button",
                        title:                  t("index of the document"),
                        "data-i18n-title":      "index of the document",
                        "aria-label":           t("index of the document"),
                        "data-i18n-aria-label": "index of the document"
                    }, [["span", {class: "icon"}, [yui_toolbar_icon("yi-list")]]], {
                        click: () => {
                            gobj_send_event(gobj, "EV_OPEN_INDEX", {}, gobj);
                        }
                    }],
                    ["span", {class: "READER_PATH"}, ""],
                    ["span", {class: "READER_DATE"}, ""]
                ]],
                ["progress", {class: "READER_WAIT WAIT_MARK progress is-small"}],
                ["div", {class: "READER_SCROLL", tabindex: "0"}, [
                    ["article", {class: "READER_TEXT DOC_TEXT content"}, []]
                ], {
                    /*  Not an action: where the document is, which can not
                     *  be read when the view is hidden.  */
                    scroll: (ev) => {
                        if(ev.target.clientHeight > 0) {
                            gobj.priv.scroll_top = ev.target.scrollTop;
                        }
                    }
                }]
            ]],
            ["nav", {
                class:                  "READER_INDEX",
                "aria-label":           t("index of the document"),
                "data-i18n-aria-label": "index of the document"
            }, []]
        ], {
            click: (ev) => {
                follow_link(gobj, ev);
            }
        }]
    );
    attach_clear($container.querySelector(".READER_FILTER_BOX"), $container.querySelector(".READER_FILTER"));
    gobj_write_attr(gobj, "$container", $container);
}

/***************************************************************
 *  A click on a link to the address that the page already has changes
 *  nothing in the browser, and the reader scrolled away from it since:
 *  it is an action of this view. So is every link of the index in its
 *  dialog, which has to be closed first.
 ***************************************************************/
function follow_link(gobj, ev)
{
    const $link = ev.target.closest("a[href^='#']");
    if($link && !ev.ctrlKey && !ev.metaKey && !ev.shiftKey &&
            ($link.hash === window.location.hash || $link.closest(".READER_INDEX_LIST_IN_DIALOG"))) {
        ev.preventDefault();
        gobj_send_event(gobj, "EV_FOLLOW_LINK", {hash: $link.hash}, gobj);
    }
}

/***************************************************************
 *              The list of documents
 ***************************************************************/

/***************************************************************
 *  The list of the source of the route, null while it is not here.
 ***************************************************************/
function list_of(gobj)
{
    return gobj_read_attr(gobj.priv.link, "lists")[gobj.priv.where.source] || null;
}

/***************************************************************
 *  The closed directories of a source.
 ***************************************************************/
function folded_of(gobj, source, list)
{
    const {folded} = gobj.priv;
    if(!folded.has(source)) {
        const closed = new Set();
        if(list.documents.length > OPEN_TREE_MAX) {
            for(const [path, kind] of path_kinds(list.documents)) {
                if(kind === "directory") {
                    closed.add(path);
                }
            }
        }
        folded.set(source, closed);
    }
    return folded.get(source);
}

/***************************************************************
 *  One row of the tree. With a filter every directory is open, and
 *  closing one is not offered.
 ***************************************************************/
function row_spec(gobj, row, current, filtered)
{
    const style = `--depth: ${row.depth}`;
    if(row.kind === "document") {
        return ["a", {
            class:       "TREE_ROW TREE_DOCUMENT",
            style:       style,
            href:        `#${document_route(gobj.priv.where.source, row.path)}`,
            title:       row.path,
            "data-path": row.path,
            ...(row.path === current ? {"aria-current": "page"} : {})
        }, [text_node(row.label)]];
    }
    return [filtered ? "div" : "button", {
        class:       "TREE_ROW TREE_DIRECTORY",
        style:       style,
        title:       row.path,
        "data-path": row.path,
        ...(filtered ? {} : {type: "button", "aria-expanded": String(row.open)})
    }, [
        ["span", {class: "TREE_MARK icon"}, [["i", {class: row.open ? "yi-chevron-down" : "yi-chevron-right"}]]],
        ["span", {class: "TREE_NAME"}, [text_node(row.label)]],
        ["span", {class: "TREE_COUNT"}, String(row.count)]
    ], filtered ? {} : {
        click: () => {
            gobj_send_event(gobj, "EV_TOGGLE_DIRECTORY", {path: row.path}, gobj);
        }
    }];
}

/***************************************************************
 *  The rows, with the focus where it was.
 ***************************************************************/
function draw_tree(gobj)
{
    const {where, filter, shown, reading} = gobj.priv;
    const $tree = $of(gobj, "READER_TREE");
    const list = list_of(gobj);
    if(!list) {
        $tree.replaceChildren();
        return;
    }

    const filtered = filter.trim() !== "";
    const documents = filter_documents(list.documents, filter);
    const rows = tree_rows(build_tree(documents), folded_of(gobj, where.source, list), filtered);
    const read = reading || shown;
    const current = read && read.source === where.source ? read.path : "";

    const specs = rows.slice(0, ROWS_MAX).map((row) => row_spec(gobj, row, current, filtered));
    if(rows.length > ROWS_MAX) {
        specs.push(["p", {class: "TREE_MORE NOTICE", i18n: "write in the filter to see the others"},
            "write in the filter to see the others"]);
    }
    if(rows.length === 0) {
        const key = filtered ? "no document matches" : "there are no documents";
        specs.push(["p", {class: "TREE_EMPTY NOTICE",
            i18n: /* i18n: TREE_I18N_KEYS */ key}, key]);
    }

    const focused = $tree.contains(document.activeElement) ? document.activeElement.dataset.path : null;
    $tree.replaceChildren(...specs.map((spec) => createElement2(spec, t)));
    if(focused !== null) {
        const $row = [...$tree.children].find(($el) => $el.dataset.path === focused);
        if($row) {
            $row.focus({preventScroll: true});
        }
    }
}

/***************************************************************
 *  The row of the document that is read, inside what is seen.
 ***************************************************************/
function show_current_row(gobj)
{
    const $tree = $of(gobj, "READER_TREE");
    const $row = $tree.querySelector("[aria-current]");
    if($row) {
        const tree = $tree.getBoundingClientRect();
        const row = $row.getBoundingClientRect();
        if(row.top < tree.top || row.bottom > tree.bottom) {
            $tree.scrollTop += row.top - tree.top - tree.height / 3;
        }
    }
}

/***************************************************************
 *  The files of the source that the yuno does not serve, and why.
 ***************************************************************/
function draw_skipped(gobj)
{
    const $skipped = $of(gobj, "READER_SKIPPED");
    const list = list_of(gobj);
    const skipped = list ? list.skipped : [];
    $skipped.classList.toggle("is-hidden", skipped.length === 0);
    $skipped.replaceChildren(
        createElement2(["summary", {class: "SKIPPED_TITLE"}, [
            ["span", {i18n: "files not shown"}, "files not shown"],
            ["span", {class: "TREE_COUNT"}, String(skipped.length)]
        ]], t),
        createElement2(["ul", {class: "SKIPPED_LIST"}, skipped.map((file) => {
            const cause = SKIPPED[file.cause] || "skipped";
            return ["li", {}, [
                ["span", {class: "SKIPPED_PATH"}, [text_node(file.path)]],
                ["span", {class: "SKIPPED_CAUSE", i18n: /* i18n: SKIPPED_I18N_KEYS */ cause}, cause]
            ]];
        })], t)
    );
}

function draw_bar(gobj)
{
    const {link, where} = gobj.priv;
    update_source_bar($of(gobj, "SOURCE_BAR"), gobj_read_attr(link, "sources") || [], where.source);
}

/***************************************************************
 *  Everything of the left pane.
 ***************************************************************/
function draw_list(gobj)
{
    draw_bar(gobj);
    draw_tree(gobj);
    draw_skipped(gobj);
}

/***************************************************************
 *              The document
 ***************************************************************/

/***************************************************************
 *  The line over the document: what it is and when it changed.
 ***************************************************************/
function draw_head(gobj)
{
    const {where, shown} = gobj.priv;
    const source = where.source;
    $of(gobj, "READER_TO_LIST").setAttribute("href",
        `#${source ? document_route(source) : DOCUMENTS_ROUTE}`);
    $of(gobj, "READER_OPEN_INDEX").disabled = index_of(gobj).length === 0;
    const path = shown ? shown.path : where.path;
    const $path = $of(gobj, "READER_PATH");
    $path.textContent = path;
    $path.setAttribute("title", path);
    $of(gobj, "READER_DATE").textContent = shown ? moment_text(shown.changed_at) : "";
    $of(gobj, "READER_SCROLL").setAttribute("aria-label", path || source);
}

/***************************************************************
 *  The headings of the document that the index has: its three highest
 *  levels. One alone is its title, and no index.
 ***************************************************************/
function index_of(gobj)
{
    const headings = gobj.priv.shown ? gobj.priv.shown.headings : [];
    const top = Math.min(...headings.map((heading) => heading.level));
    const index = headings
        .filter((heading) => heading.level < top + INDEX_LEVELS)
        .map((heading) => ({...heading, depth: heading.level - top}));
    return index.length > 1 ? index : [];
}

function index_specs(gobj)
{
    const {shown} = gobj.priv;
    return index_of(gobj).map((heading) => ["a", {
        class: "INDEX_ROW",
        style: `--depth: ${heading.depth}`,
        title: heading.text,
        href:  `#${document_route(shown.source, shown.path, heading.anchor)}`
    }, [text_node(heading.text)]]);
}

function close_index(gobj)
{
    const {index} = gobj.priv;
    if(index) {
        gobj.priv.index = null;
        index.close();
    }
}

/***************************************************************
 *  Put `children` in the document pane, and all that hangs from it.
 *  `shown` is null when it is not a document.
 ***************************************************************/
function set_document(gobj, shown, children)
{
    const priv = gobj.priv;
    priv.reading = null;
    priv.shown = shown;
    close_index(gobj);
    const $text = $of(gobj, "READER_TEXT");
    $text.replaceChildren(...children);
    refresh_language($text, t);
    $of(gobj, "READER_INDEX").replaceChildren(...index_specs(gobj).map((spec) => createElement2(spec)));
    $of(gobj, "READER_DOCUMENT").setAttribute("aria-busy", "false");
    draw_head(gobj);
    gobj_change_state(gobj, "ST_SHOWN");
}

/***************************************************************
 *  A document of the yuno, as it is read. What is not markdown is text
 *  with its lines as they are.
 ***************************************************************/
function show_document(gobj, doc)
{
    const list = gobj_read_attr(gobj.priv.link, "lists")[doc.source];
    const shown = {
        source:     doc.source,
        path:       doc.path,
        changed_at: doc.changed_at,
        size:       doc.size,
        headings:   []
    };
    if(/\.(md|markdown)$/i.test(doc.path)) {
        const {html, headings} = render_markdown(doc.content,
            links_of(doc.source, doc.path, path_kinds(list ? list.documents : [])));
        shown.headings = headings;
        set_document(gobj, shown, [createElement2(["div", {class: "DOC_MARKDOWN"}, html_markup(html)])]);
    } else {
        const $plain = createElement2(["pre", {class: "DOC_PLAIN"}]);
        $plain.textContent = doc.content;   // createElement2() trims a text
        set_document(gobj, shown, [$plain]);
    }
    go_to_place(gobj);
}

/***************************************************************
 *  What is in a directory with no README.md.
 ***************************************************************/
function show_directory(gobj, source, node)
{
    const entries = [
        ...node.directories.map((child) => ({path: child.path, label: `${child.name}/`})),
        ...node.documents.map((doc) => ({path: doc.path, label: label_of(doc)}))
    ];
    set_document(gobj, null, [
        createElement2(["h1", {class: "DIRECTORY_NAME"}, [text_node(name_of(node.path) || source)]]),
        createElement2(["ul", {class: "DIRECTORY_ENTRIES"}, entries.map((entry) => ["li", {}, [
            ["a", {class: "MD_LINK_IN", title: entry.path, href: `#${document_route(source, entry.path)}`},
                [text_node(entry.label)]]
        ]])])
    ]);
    set_scroll(gobj, 0);
}

/***************************************************************
 *  A line in the place of the document: why there is none.
 ***************************************************************/
function show_notice(gobj, key)
{
    set_document(gobj, null, [
        createElement2(["p", {class: "READER_NOTICE NOTICE", i18n: /* i18n: NOTICE_I18N_KEYS */ key}, key], t)
    ]);
    set_scroll(gobj, 0);
}

/***************************************************************
 *  Something is asked for. What is on the screen stays, unless it was
 *  not being seen (a phone that comes from the list).
 ***************************************************************/
function wait(gobj, state)
{
    gobj_change_state(gobj, state);
    $of(gobj, "READER_DOCUMENT").setAttribute("aria-busy", "true");
}

function set_scroll(gobj, top)
{
    const $scroll = $of(gobj, "READER_SCROLL");
    $scroll.scrollTop = top;
    gobj.priv.scroll_top = top;
}

/***************************************************************
 *  The document is on the screen: go to the place of it that was asked
 *  for, or stay.
 ***************************************************************/
function go_to_place(gobj)
{
    const {scroll_to, scroll_top, where} = gobj.priv;
    if(scroll_to === "anchor") {
        go_to_anchor(gobj, where.anchor);
    } else {
        set_scroll(gobj, scroll_to === "keep" ? scroll_top : scroll_to);
    }
    gobj.priv.scroll_to = "keep";
}

/***************************************************************
 *  A heading, at the top of the pane. An anchor that is not in the
 *  document is its beginning.
 ***************************************************************/
function go_to_anchor(gobj, anchor)
{
    const $scroll = $of(gobj, "READER_SCROLL");
    const wanted = anchor.toLowerCase();
    const $heading = [...$scroll.querySelectorAll("[data-anchor]")]
        .find(($el) => $el.dataset.anchor.toLowerCase() === wanted);
    set_scroll(gobj, $heading ?
        $scroll.scrollTop + $heading.getBoundingClientRect().top - $scroll.getBoundingClientRect().top : 0);
    /*  The browser limits it to what the document has below  */
    gobj.priv.scroll_top = $scroll.scrollTop;
}

/***************************************************************
 *              The position
 ***************************************************************/

/***************************************************************
 *  The address of the page is not complete: complete it, with no entry
 *  in the history. Not now: the shell is still publishing the route.
 ***************************************************************/
function go_to_route(gobj, route)
{
    gobj_post_event(gobj, "EV_GO_TO_ROUTE", {route: route}, gobj);
}

/***************************************************************
 *  Show what the route says, with what is known now. It asks for what is
 *  missing, and it is called again when that arrives or changes.
 ***************************************************************/
function place(gobj)
{
    const priv = gobj.priv;
    const {where, link} = priv;
    const sources = gobj_read_attr(link, "sources");

    /*  With no list, what there is to see is in the pane of the document:
     *  that it is coming, or why there is none.  */
    gobj_read_attr(gobj, "$container").dataset.view = where.path === "" && list_of(gobj) ? "list" : "document";

    if(sources === null) {
        draw_list(gobj);
        wait(gobj, "ST_WAIT_LIST");
        return;
    }
    if(sources.length === 0) {
        draw_list(gobj);
        show_notice(gobj, "you can read nothing yet");
        return;
    }
    if(where.source === "") {
        if(priv.on_screen) {
            go_to_route(gobj, document_route(sources[0].source));
        }
        return;
    }
    if(!sources.some((row) => row.source === where.source)) {
        draw_list(gobj);
        show_notice(gobj, "source not there");
        return;
    }
    const list = list_of(gobj);
    if(!list) {
        draw_list(gobj);
        wait(gobj, "ST_WAIT_LIST");
        gobj_send_event(link, "EV_LOAD_SOURCE", {source: where.source}, gobj);
        return;
    }

    if(priv.unfold) {
        priv.unfold = false;
        const closed = folded_of(gobj, where.source, list);
        for(const path of [...ancestors_of(where.path), where.path]) {
            closed.delete(path);
        }
    }

    let doc = list.documents.find((known) => known.path === where.path) || null;
    if(!doc) {
        const node = find_directory(build_tree(list.documents), where.path);
        if(!node) {
            const file = list.skipped.find((known) => known.path === where.path);
            show_notice(gobj, file ? (SKIPPED[file.cause] || "skipped") : "document not there");
            draw_list(gobj);
            return;
        }
        doc = readme_of(node);
        if(!doc) {
            show_directory(gobj, where.source, node);
            draw_list(gobj);
            return;
        }
    }

    const {shown} = priv;
    if(shown && shown.source === where.source && shown.path === doc.path &&
            shown.changed_at === doc.changed_at && shown.size === doc.size) {
        priv.reading = null;
        $of(gobj, "READER_DOCUMENT").setAttribute("aria-busy", "false");
        gobj_change_state(gobj, "ST_SHOWN");
        go_to_place(gobj);
    } else {
        priv.reading = {source: where.source, path: doc.path};
        wait(gobj, "ST_WAIT_DOCUMENT");
        gobj_send_event(link, "EV_READ_DOCUMENT", {source: where.source, path: doc.path}, gobj);
    }
    draw_list(gobj);
}




                    /***************************
                     *      Actions
                     ***************************/




/***************************************************************
 *  {base, subpath, from_history}: the shell went somewhere.
 ***************************************************************/
function ac_route_changed(gobj, event, kw, src)
{
    const priv = gobj.priv;
    const was_on_screen = priv.on_screen;
    if(was_on_screen && priv.route) {
        priv.scrolls.set(priv.route, priv.scroll_top);
    }
    priv.on_screen = kw.base === DOCUMENTS_ROUTE;
    if(!priv.on_screen) {
        return 0;
    }

    const where = parse_document_tail(kw.subpath);
    if(where.source === "" && priv.route !== "") {
        go_to_route(gobj, was_on_screen ? document_route(priv.where.source) : priv.route);
        return 0;
    }

    const route = where.source === "" ? "" : document_route(where.source, where.path, where.anchor);
    if(kw.from_history && priv.scrolls.has(route)) {
        priv.scroll_to = priv.scrolls.get(route);
    } else if(route === priv.route) {
        priv.scroll_to = "keep";
    } else {
        priv.scroll_to = where.anchor !== "" ? "anchor" : 0;
    }
    /*  The last document stays while the next one comes, but not in the
     *  place of one of another source, nor when it was not being seen: a
     *  phone that comes from the list.  */
    const {shown} = priv;
    if(shown && (shown.source !== where.source ||
            (shown.path !== where.path && $of(gobj, "READER_SCROLL").clientHeight === 0))) {
        set_document(gobj, null, []);
    }
    priv.where = where;
    priv.route = route;
    priv.unfold = true;
    close_index(gobj);
    place(gobj);
    show_current_row(gobj);
    return 0;
}

/***************************************************************
 *  {route}: see go_to_route().
 ***************************************************************/
function ac_go_to_route(gobj, event, kw, src)
{
    if(gobj.priv.on_screen) {
        yui_shell_navigate(gobj.priv.shell, kw.route, {replace: true});
    }
    return 0;
}

/***************************************************************
 *  The state of the sources changed, or which ones there are.
 ***************************************************************/
function ac_sources(gobj, event, kw, src)
{
    const {where, link} = gobj.priv;
    const sources = gobj_read_attr(link, "sources");
    if(list_of(gobj) && sources.some((row) => row.source === where.source)) {
        draw_bar(gobj);
    } else {
        place(gobj);
    }
    return 0;
}

/***************************************************************
 *  {source, error}: the documents of a source, new or again. With an
 *  error the link has no list of it any more, and nothing of it stays
 *  on the screen.
 ***************************************************************/
function ac_documents(gobj, event, kw, src)
{
    if(kw.source !== gobj.priv.where.source) {
        return 0;
    }
    if(kw.error) {
        gobj_read_attr(gobj, "$container").dataset.view = "document";
        draw_list(gobj);
        show_notice(gobj, "the documents could not be read");
        return 0;
    }
    const first = gobj.priv.shown === null;
    place(gobj);
    if(first) {
        show_current_row(gobj);
    }
    return 0;
}

/***************************************************************
 *  {source, path, document, error}: it can be one that the reader left
 *  before it came.
 ***************************************************************/
function ac_document(gobj, event, kw, src)
{
    const {reading} = gobj.priv;
    if(!reading || reading.source !== kw.source || reading.path !== kw.path) {
        return 0;
    }
    if(kw.document) {
        show_document(gobj, kw.document);
    } else {
        show_notice(gobj, "the document could not be read");
    }
    return 0;
}

/***************************************************************
 *  The dates, and the keys of what is drawn.
 ***************************************************************/
function ac_language_changed(gobj, event, kw, src)
{
    draw_bar(gobj);
    draw_head(gobj);
    refresh_language(gobj_read_attr(gobj, "$container"), t);
    return 0;
}

/***************************************************************
 *  {source}: the select of the bar.
 ***************************************************************/
function ac_select_source(gobj, event, kw, src)
{
    yui_shell_navigate(gobj.priv.shell, document_route(kw.source));
    return 0;
}

/***************************************************************
 *  The button of the bar.
 ***************************************************************/
function ac_refresh(gobj, event, kw, src)
{
    gobj_send_event(gobj.priv.link, "EV_REFRESH_SOURCE", {source: gobj.priv.where.source}, gobj);
    return 0;
}

/***************************************************************
 *  {text}
 ***************************************************************/
function ac_filter(gobj, event, kw, src)
{
    gobj.priv.filter = kw.text;
    draw_tree(gobj);
    return 0;
}

/***************************************************************
 *  {path}: open it, or close it.
 ***************************************************************/
function ac_toggle_directory(gobj, event, kw, src)
{
    const closed = folded_of(gobj, gobj.priv.where.source, list_of(gobj));
    if(!closed.delete(kw.path)) {
        closed.add(kw.path);
    }
    draw_tree(gobj);
    return 0;
}

/***************************************************************
 *  {hash}: see follow_link().
 ***************************************************************/
function ac_follow_link(gobj, event, kw, src)
{
    close_index(gobj);
    if(kw.hash === window.location.hash) {
        gobj.priv.scroll_to = gobj.priv.where.anchor ? "anchor" : 0;
        go_to_place(gobj);
    } else {
        yui_shell_navigate(gobj.priv.shell, kw.hash.slice(1));
    }
    return 0;
}

/***************************************************************
 *  The index in a dialog, where there is no place for its pane.
 ***************************************************************/
function ac_open_index(gobj, event, kw, src)
{
    const $list = createElement2(
        ["nav", {class: "READER_INDEX_LIST_IN_DIALOG"}, index_specs(gobj), {
            click: (ev) => {
                follow_link(gobj, ev);
            }
        }]
    );
    gobj.priv.index = yui_shell_show_modal(gobj.priv.shell, $list, {
        dialog:        true,
        logical_class: "READER_INDEX_DIALOG",
        title:         "index of the document",
        t:             t,
        on_close:      () => {
            gobj.priv.index = null;
        }
    });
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
        ["ST_WAIT_LIST", [
            ["EV_ROUTE_CHANGED",        ac_route_changed,       null],
            ["EV_GO_TO_ROUTE",          ac_go_to_route,         null],
            ["EV_SOURCES",              ac_sources,             null],
            ["EV_DOCUMENTS",            ac_documents,           null],
            ["EV_DOCUMENT",             ac_document,            null],
            ["EV_LANGUAGE_CHANGED",     ac_language_changed,    null],
            ["EV_SELECT_SOURCE",        ac_select_source,       null],
            ["EV_REFRESH",              ac_refresh,             null],
            ["EV_FILTER",               ac_filter,              null],
            ["EV_FOLLOW_LINK",          ac_follow_link,         null],
            ["EV_OPEN_INDEX",           ac_open_index,          null]
        ]],
        ["ST_WAIT_DOCUMENT", [
            ["EV_ROUTE_CHANGED",        ac_route_changed,       null],
            ["EV_GO_TO_ROUTE",          ac_go_to_route,         null],
            ["EV_SOURCES",              ac_sources,             null],
            ["EV_DOCUMENTS",            ac_documents,           null],
            ["EV_DOCUMENT",             ac_document,            null],
            ["EV_LANGUAGE_CHANGED",     ac_language_changed,    null],
            ["EV_SELECT_SOURCE",        ac_select_source,       null],
            ["EV_REFRESH",              ac_refresh,             null],
            ["EV_FILTER",               ac_filter,              null],
            ["EV_TOGGLE_DIRECTORY",     ac_toggle_directory,    null],
            ["EV_FOLLOW_LINK",          ac_follow_link,         null],
            ["EV_OPEN_INDEX",           ac_open_index,          null]
        ]],
        ["ST_SHOWN", [
            ["EV_ROUTE_CHANGED",        ac_route_changed,       null],
            ["EV_GO_TO_ROUTE",          ac_go_to_route,         null],
            ["EV_SOURCES",              ac_sources,             null],
            ["EV_DOCUMENTS",            ac_documents,           null],
            ["EV_DOCUMENT",             ac_document,            null],
            ["EV_LANGUAGE_CHANGED",     ac_language_changed,    null],
            ["EV_SELECT_SOURCE",        ac_select_source,       null],
            ["EV_REFRESH",              ac_refresh,             null],
            ["EV_FILTER",               ac_filter,              null],
            ["EV_TOGGLE_DIRECTORY",     ac_toggle_directory,    null],
            ["EV_FOLLOW_LINK",          ac_follow_link,         null],
            ["EV_OPEN_INDEX",           ac_open_index,          null]
        ]]
    ];

    /*---------------------------------------------*
     *          Events
     *---------------------------------------------*/
    const event_types = [
        ["EV_ROUTE_CHANGED",        0],
        ["EV_GO_TO_ROUTE",          0],
        ["EV_SOURCES",              0],
        ["EV_DOCUMENTS",            0],
        ["EV_DOCUMENT",             0],
        ["EV_LANGUAGE_CHANGED",     0],
        ["EV_SELECT_SOURCE",        0],
        ["EV_REFRESH",              0],
        ["EV_FILTER",               0],
        ["EV_TOGGLE_DIRECTORY",     0],
        ["EV_FOLLOW_LINK",          0],
        ["EV_OPEN_INDEX",           0]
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
function register_c_doc_reader()
{
    return create_gclass(GCLASS_NAME);
}

export {register_c_doc_reader};
