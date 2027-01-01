/***********************************************************************
 *          c_doc_link.js
 *
 *      C_DOC_LINK -- the one connection to the yuno doccenter, and what
 *      this page knows of its documents (named service "doc_link").
 *
 *      The connection. It owns ONE C_IEVENT_CLI, to the service
 *      `doccenter` of the yuno on the page's own origin (conf/deploy.js).
 *      The browser sends the httpOnly cookie of the session with the
 *      WebSocket upgrade: no token goes through JavaScript, so `jwt` is
 *      empty. C_APP starts this service after the login and stops it at
 *      the logout.
 *
 *      What it knows, in two attributes that the views READ and never
 *      write:
 *
 *          sources     [row], the sources this user can read, as
 *                      `list-sources` gives them; null before the first
 *                      answer
 *          lists       {<source>: list}, the answer of `list-documents`
 *                      of each source that a view asked for, with the
 *                      titles of the documents as plain text
 *
 *      It lives in memory and goes with the session: no document and no
 *      title is written in the browser. (The address of the page names
 *      the document that is read, so its PATH stays in the history of the
 *      browser, as with any page.)
 *
 *      What a view asks for, with an event:
 *
 *          EV_LOAD_SOURCE    {source}         the list of its documents
 *          EV_READ_DOCUMENT  {source, path}   one document
 *          EV_REFRESH_SOURCE {source}         read the origin again
 *
 *      Each one has its answer, once: what was asked with no session, or
 *      was lost with the connection, is asked again in the next session.
 *      A session starts with the question of which sources there are
 *      (ST_WAIT_SOURCES), and what is wanted goes after its answer.
 *
 *      What it publishes:
 *
 *          EV_ON_OPEN, EV_ON_CLOSE, EV_ON_OPEN_ERROR, EV_ON_ID_NAK
 *          EV_SOURCES        {}               `sources` changed
 *          EV_DOCUMENTS      {source, error}  its list arrived, or not
 *          EV_DOCUMENT       {source, path, document, error}
 *
 *      The yuno reads an origin when somebody asks it to, and not on a
 *      timer. So the first time in a session that a source is loaded,
 *      this service asks for that read too: who opens the page sees what
 *      there is, and a moment later what changed. The yuno says that it
 *      ended with its event EV_SOURCE_UPDATED, and when something changed
 *      the list is asked for again.
 *
 *      An event of the yuno is taken only from this service's own
 *      transport (from_its_transport()): an answer is routed to a service
 *      by its NAME, and another connection of this page could name this
 *      one.
 *
 *          Copyright (c) 2027, ArtGins.
 *          All Rights Reserved.
 ***********************************************************************/
import {
    SDATA, SDATA_END, data_type_t, event_flag_t,
    gclass_create, log_error, log_warning,
    gobj_read_pointer_attr, gobj_read_attr, gobj_write_attr,
    gobj_subscribe_event,
    gobj_publish_event,
    gobj_yuno,
    gobj_create,
    gobj_start_tree, gobj_stop_tree, gobj_destroy,
    gobj_is_running,
    gobj_command,
    gobj_change_state,
    gobj_short_name,
} from "@yuneta/gobj-js";

import {deploy_info} from "./conf/deploy.js";
import {plain_title} from "./markdown.js";


/***************************************************************
 *              Constants
 ***************************************************************/
const GCLASS_NAME = "C_DOC_LINK";

/*  The role and the service of the yuno  */
const DOCCENTER = "doccenter";


/***************************************************************
 *              Attrs
 ***************************************************************/
const attrs_table = [
SDATA(data_type_t.DTP_POINTER,  "subscriber",  0,  null,  "Subscriber of output events"),
SDATA(data_type_t.DTP_POINTER,  "iev",         0,  null,  "Current C_IEVENT_CLI"),
SDATA(data_type_t.DTP_JSON,     "sources",     0,  null,  "The sources this user can read, null while unknown"),
SDATA(data_type_t.DTP_JSON,     "lists",       0,  "{}",  "The documents of each source that was loaded"),
SDATA_END()
];

let PRIVATE_DATA = {
    refreshed:       null,  /*  Set: the sources whose origin was asked to be read in this session  */
    wanted_sources:  null,  /*  Set: the sources whose list is waited for  */
    wanted_document: null,  /*  {source, path} of the document waited for, null when none  */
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
    gobj.priv.refreshed = new Set();
    gobj.priv.wanted_sources = new Set();

    /*
     *  SERVICE subscription model
     */
    const subscriber = gobj_read_pointer_attr(gobj, "subscriber");
    if(subscriber) {
        gobj_subscribe_event(gobj, null, {}, subscriber);
    }
}

/***************************************************************
 *          Framework Method: Start
 ***************************************************************/
function mt_start(gobj)
{
    open_link(gobj);
}

/***************************************************************
 *          Framework Method: Stop
 *  The session ends: what it showed goes with it.
 ***************************************************************/
function mt_stop(gobj)
{
    close_link(gobj);
    gobj_change_state(gobj, "ST_DISCONNECTED");
    gobj.priv.wanted_sources.clear();
    gobj.priv.wanted_document = null;
    gobj_write_attr(gobj, "sources", null);
    gobj_write_attr(gobj, "lists", {});
}

/***************************************************************
 *          Framework Method: Destroy
 ***************************************************************/
function mt_destroy(gobj)
{
    close_link(gobj);
}




                    /***************************
                     *      Local Methods
                     ***************************/




/***************************************************************
 *  Tear down the current transport, if any.
 ***************************************************************/
function close_link(gobj)
{
    const iev = gobj_read_attr(gobj, "iev");
    if(iev) {
        gobj_write_attr(gobj, "iev", null);
        if(gobj_is_running(iev)) {
            gobj_stop_tree(iev);
        }
        gobj_destroy(iev);
    }
}

/***************************************************************
 *  (Re)create the transport to the yuno.
 ***************************************************************/
function open_link(gobj)
{
    close_link(gobj);
    gobj_change_state(gobj, "ST_DISCONNECTED");

    const iev = gobj_create("doccenter_iev", "C_IEVENT_CLI", {
        url:                 deploy_info().yuno_url,
        remote_yuno_role:    DOCCENTER,
        remote_yuno_service: DOCCENTER,
        remote_yuno_name:    "",
        jwt:                 "",
        subscriber:          gobj
    }, gobj_yuno());
    gobj_write_attr(gobj, "iev", iev);

    /*  It travels to the yuno, and again at every session  */
    gobj_subscribe_event(iev, "EV_SOURCE_UPDATED", {__service__: DOCCENTER}, gobj);

    gobj_start_tree(iev);
}

/***************************************************************
 *  Did `event` come from this link's own transport?
 ***************************************************************/
function from_its_transport(gobj, event, src)
{
    if(src && src === gobj_read_attr(gobj, "iev")) {
        return true;
    }
    log_warning(`${gobj_short_name(gobj)}: ${event} from '${src ? gobj_short_name(src) : "?"}', ` +
        `not from this link's transport: dropped`);
    return false;
}

/***************************************************************
 *  A command to the yuno. Its parameters come back with the answer
 *  (asked_of()), so that an error is known to be of what.
 ***************************************************************/
function ask(gobj, command, params)
{
    gobj_command(
        gobj_read_attr(gobj, "iev"),
        command,
        {...params, __md_command__: {...params}},
        gobj
    );
}

/***************************************************************
 *  Ask for the documents of a source, or for one document.
 ***************************************************************/
function ask_documents(gobj, source)
{
    gobj.priv.wanted_sources.add(source);
    ask(gobj, "list-documents", {source: source});
}

function ask_document(gobj, source, path)
{
    gobj.priv.wanted_document = {source: source, path: path};
    ask(gobj, "get-document", {source: source, document: path});
}

/***************************************************************
 *  {command, params} of the request that `kw` answers.
 ***************************************************************/
function asked_of(kw)
{
    const md = kw.__md_iev__;
    const stack = md && Array.isArray(md.command_stack) ? md.command_stack : [];
    const top = stack[0] || {};
    return {command: top.command || "", params: top.kw || {}};
}

/***************************************************************
 *  Is this the document that is waited for?
 ***************************************************************/
function is_wanted(gobj, source, path)
{
    const {wanted_document} = gobj.priv;
    return !!wanted_document && wanted_document.source === source && wanted_document.path === path;
}

/***************************************************************
 *  The row of a source, null when this user has none of that name.
 ***************************************************************/
function source_row(gobj, source)
{
    const sources = gobj_read_attr(gobj, "sources") || [];
    return sources.find((row) => row.source === source) || null;
}

/***************************************************************
 *  A row of a source took the place of the one known. false: there was
 *  none.
 ***************************************************************/
function update_source_row(gobj, row)
{
    const sources = gobj_read_attr(gobj, "sources") || [];
    const at = sources.findIndex((known) => known.source === row.source);
    if(at < 0) {
        return false;
    }
    gobj_write_attr(gobj, "sources", sources.map((known, i) => i === at ? {...known, ...row} : known));
    return true;
}

/***************************************************************
 *  The sources this user can read: the lists of the ones that are not
 *  there any more go, and the others are asked for again, with what was
 *  wanted. Asked before it is published: a view asks for what it misses
 *  when it hears it, and that is asked once.
 ***************************************************************/
function sources_answered(gobj, rows)
{
    gobj_write_attr(gobj, "sources", rows);
    const lists = {};
    for(const [source, list] of Object.entries(gobj_read_attr(gobj, "lists"))) {
        if(source_row(gobj, source)) {
            lists[source] = list;
        }
    }
    gobj_write_attr(gobj, "lists", lists);
    const {wanted_sources, wanted_document} = gobj.priv;
    for(const source of new Set([...Object.keys(lists), ...wanted_sources])) {
        ask_documents(gobj, source);
    }
    if(wanted_document) {
        ask_document(gobj, wanted_document.source, wanted_document.path);
    }
    gobj_publish_event(gobj, "EV_SOURCES", {});
}

/***************************************************************
 *  The documents of a source arrived.
 ***************************************************************/
function documents_answered(gobj, source, data)
{
    const {documents, home, skipped, ...row} = data;
    const list = {
        documents: documents.map((doc) => ({...doc, title: plain_title(doc.title)})),
        home:      home,
        skipped:   skipped
    };
    gobj_write_attr(gobj, "lists", {...gobj_read_attr(gobj, "lists"), [source]: list});
    if(update_source_row(gobj, {...row, documents: documents.length})) {
        gobj_publish_event(gobj, "EV_SOURCES", {});
    }
    gobj_publish_event(gobj, "EV_DOCUMENTS", {source: source, error: ""});

    const {refreshed} = gobj.priv;
    if(!refreshed.has(source)) {
        refreshed.add(source);
        ask(gobj, "refresh-source", {source: source});
    }
}


/***************************************************************
 *  The documents of a source did not arrive: the list that was known
 *  goes, because this user may have lost the permission to read it.
 ***************************************************************/
function documents_refused(gobj, source, error)
{
    const {[source]: gone, ...lists} = gobj_read_attr(gobj, "lists");
    gobj_write_attr(gobj, "lists", lists);
    gobj_publish_event(gobj, "EV_DOCUMENTS", {source: source, error: error});
}




                    /***************************
                     *      Actions
                     ***************************/




/***************************************************************
 *  In session: what can this user read?
 ***************************************************************/
function ac_on_open(gobj, event, kw, src)
{
    if(!from_its_transport(gobj, event, src)) {
        return 0;
    }
    gobj_change_state(gobj, "ST_WAIT_SOURCES");
    gobj.priv.refreshed.clear();
    ask(gobj, "list-sources", {});
    gobj_publish_event(gobj, event, kw);
    return 0;
}

/***************************************************************
 *  What is known stays on the screen: the transport tries again.
 ***************************************************************/
function ac_on_close(gobj, event, kw, src)
{
    if(!from_its_transport(gobj, event, src)) {
        return 0;
    }
    gobj_change_state(gobj, "ST_DISCONNECTED");
    gobj_publish_event(gobj, event, kw);
    return 0;
}

/***************************************************************
 *  The yuno does not answer, or it refused the identity: C_APP acts.
 ***************************************************************/
function ac_bubble(gobj, event, kw, src)
{
    if(!from_its_transport(gobj, event, src)) {
        return 0;
    }
    gobj_publish_event(gobj, event, kw);
    return 0;
}

/***************************************************************
 *  An answer of the yuno.
 ***************************************************************/
function ac_mt_command_answer(gobj, event, kw, src)
{
    if(!from_its_transport(gobj, event, src)) {
        return 0;
    }
    const {command, params} = asked_of(kw);
    const failed = kw.result < 0;
    const error = failed ? (kw.comment || "?") : "";
    if(failed) {
        /*  A document that is not there any more, a source that this user
         *  can not read now: the view that asked says it.  */
        log_warning(`${gobj_short_name(gobj)}: ${command} ${JSON.stringify(params.source || "")}: ${error}`);
    }

    switch(command) {
        case "list-sources":
            /*  It fails only to a user with no permission to ask it: there
             *  is nothing that this user can read.  */
            gobj_change_state(gobj, "ST_SESSION");
            sources_answered(gobj, failed ? [] : kw.data);
            break;

        case "list-documents":
            gobj.priv.wanted_sources.delete(params.source);
            if(!failed) {
                documents_answered(gobj, params.source, kw.data);
            } else {
                documents_refused(gobj, params.source, error);
            }
            break;

        case "get-document":
            if(!is_wanted(gobj, params.source, params.document)) {
                break;  /*  The reader went to another one meanwhile  */
            }
            gobj.priv.wanted_document = null;
            gobj_publish_event(gobj, "EV_DOCUMENT", {
                source:   params.source,
                path:     params.document,
                document: failed ? null : kw.data,
                error:    error
            });
            break;

        case "refresh-source":
            if(!failed && update_source_row(gobj, kw.data)) {
                gobj_publish_event(gobj, "EV_SOURCES", {});
            }
            break;

        default:
            log_error(`${gobj_short_name(gobj)}: answer of a command not asked: '${command}'`);
            break;
    }
    return 0;
}

/***************************************************************
 *  {...row, changed}: the yuno ended reading an origin, of a source
 *  that this user can read.
 ***************************************************************/
function ac_source_updated(gobj, event, kw, src)
{
    if(!from_its_transport(gobj, event, src)) {
        return 0;
    }
    const {changed, __md_iev__, ...row} = kw;
    if(!update_source_row(gobj, row)) {
        /*  A source that this page does not know: new, or its permission is  */
        ask(gobj, "list-sources", {});
        return 0;
    }
    gobj_publish_event(gobj, "EV_SOURCES", {});
    if(changed && gobj_read_attr(gobj, "lists")[row.source]) {
        ask_documents(gobj, row.source);
    }
    return 0;
}

/***************************************************************
 *  {...row, changed}, before the answer to list-sources: that answer
 *  was made after this, so it says the same and more.
 ***************************************************************/
function ac_source_updated_early(gobj, event, kw, src)
{
    from_its_transport(gobj, event, src);
    return 0;
}

/***************************************************************
 *  {source}. Two views can want the same one: it is asked once.
 ***************************************************************/
function ac_load_source(gobj, event, kw, src)
{
    if(!gobj.priv.wanted_sources.has(kw.source)) {
        ask_documents(gobj, kw.source);
    }
    return 0;
}

/***************************************************************
 *  {source, path}
 ***************************************************************/
function ac_read_document(gobj, event, kw, src)
{
    ask_document(gobj, kw.source, kw.path);
    return 0;
}

/***************************************************************
 *  {source}, and {source, path}, with no answer to list-sources yet:
 *  sources_answered() asks for them. A refresh is the same as a load:
 *  every session asks for a read of the sources that it loads
 *  (documents_answered()).
 ***************************************************************/
function ac_want_source(gobj, event, kw, src)
{
    gobj.priv.wanted_sources.add(kw.source);
    return 0;
}

function ac_want_document(gobj, event, kw, src)
{
    gobj.priv.wanted_document = {source: kw.source, path: kw.path};
    return 0;
}

/***************************************************************
 *  {source}
 ***************************************************************/
function ac_refresh_source(gobj, event, kw, src)
{
    gobj.priv.refreshed.add(kw.source);
    ask(gobj, "refresh-source", {source: kw.source});
    return 0;
}

/***************************************************************
 *  The session has a new cookie: connect with it.
 ***************************************************************/
function ac_reopen(gobj, event, kw, src)
{
    open_link(gobj);
    return 0;
}




                    /***************************
                     *              FSM
                     ***************************/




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
        ["ST_DISCONNECTED", [
            ["EV_ON_OPEN",           ac_on_open,           null],
            ["EV_ON_CLOSE",          ac_on_close,          null],
            ["EV_ON_OPEN_ERROR",     ac_bubble,            null],
            ["EV_ON_ID_NAK",         ac_bubble,            null],
            ["EV_LOAD_SOURCE",       ac_want_source,       null],
            ["EV_READ_DOCUMENT",     ac_want_document,     null],
            ["EV_REFRESH_SOURCE",    ac_want_source,       null],
            ["EV_REOPEN",            ac_reopen,            null]
        ]],
        ["ST_WAIT_SOURCES", [
            ["EV_ON_CLOSE",          ac_on_close,          null],
            ["EV_MT_COMMAND_ANSWER", ac_mt_command_answer, null],
            ["EV_SOURCE_UPDATED",    ac_source_updated_early, null],
            ["EV_LOAD_SOURCE",       ac_want_source,       null],
            ["EV_READ_DOCUMENT",     ac_want_document,     null],
            ["EV_REFRESH_SOURCE",    ac_want_source,       null],
            ["EV_REOPEN",            ac_reopen,            null]
        ]],
        ["ST_SESSION", [
            ["EV_ON_CLOSE",          ac_on_close,          null],
            ["EV_MT_COMMAND_ANSWER", ac_mt_command_answer, null],
            ["EV_SOURCE_UPDATED",    ac_source_updated,    null],
            ["EV_LOAD_SOURCE",       ac_load_source,       null],
            ["EV_READ_DOCUMENT",     ac_read_document,     null],
            ["EV_REFRESH_SOURCE",    ac_refresh_source,    null],
            ["EV_REOPEN",            ac_reopen,            null]
        ]]
    ];

    /*---------------------------------------------*
     *          Events
     *  The answers and the event of the yuno are PUBLIC: they are
     *  addressed to this service by its name.
     *---------------------------------------------*/
    const out = event_flag_t.EVF_OUTPUT_EVENT | event_flag_t.EVF_NO_WARN_SUBS;
    const event_types = [
        ["EV_ON_OPEN",           out],
        ["EV_ON_CLOSE",          out],
        ["EV_ON_OPEN_ERROR",     out],
        ["EV_ON_ID_NAK",         out],
        ["EV_SOURCES",           out],
        ["EV_DOCUMENTS",         out],
        ["EV_DOCUMENT",          out],
        ["EV_MT_COMMAND_ANSWER", event_flag_t.EVF_PUBLIC_EVENT],
        ["EV_SOURCE_UPDATED",    event_flag_t.EVF_PUBLIC_EVENT],
        ["EV_LOAD_SOURCE",       0],
        ["EV_READ_DOCUMENT",     0],
        ["EV_REFRESH_SOURCE",    0],
        ["EV_REOPEN",            0]
    ];

    __gclass__ = gclass_create(
        gclass_name,
        event_types,
        states,
        gmt,
        0,  // lmt
        attrs_table,
        PRIVATE_DATA,
        0,  // authz_table
        0,  // command_table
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
function register_c_doc_link()
{
    return create_gclass(GCLASS_NAME);
}

export {register_c_doc_link};
