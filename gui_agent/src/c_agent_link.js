/***********************************************************************
 *          c_agent_link.js
 *
 *      C_AGENT_LINK — the single shared connection to the ACTIVE agent
 *      (named service "agent_link").
 *
 *      Owns ONE C_IEVENT_CLI and is the only thing that connects to the
 *      agent, so multiple panels (console now, more later) never open
 *      duplicate channels from the same yuno identity. It manages the
 *      link lifecycle — (re)creating the C_IEVENT_CLI when the active
 *      agent or the login token changes — and RE-PUBLISHES the link's
 *      events to its own subscribers, so consumers subscribe to this
 *      stable service instead of to the volatile transport gobj.
 *
 *      Consumers:
 *          - subscribe to "agent_link" for EV_ON_OPEN / EV_ON_CLOSE /
 *            EV_ON_OPEN_ERROR / EV_ON_ID_NAK / EV_MT_COMMAND_ANSWER /
 *            EV_MT_STATS_ANSWER / EV_PERMISSIONS_CHANGED /
 *            EV_SCENARIO_RUN_ENDED;
 *          - EV_PERMISSIONS_CHANGED is the control center's own (SDK
 *            7.27.16): what a user may do changed in its users store. The
 *            transport subscribes to it on the service `controlcenter`
 *            (the subscription travels to the control center, and is sent
 *            again at every session) and this link re-publishes it;
 *          - send via agent_link_command() / agent_link_stats().
 *
 *      The identity-card session always targets the agent's default
 *      service; per-command targeting (e.g. a treedb) is done with
 *      kw.service by the caller.
 *
 *      WHICH NODE ANSWERED. Each panel takes an answer as its own by keys
 *      that come back from the agent (console_node, monitor_node, a seq),
 *      so a node that the client asked something could name another node
 *      in them and paint in that node's panel. The control center (SDK
 *      7.33.0+) writes `__md_iev__.cc_answered_by` = {id, host} in every
 *      answer and stream of an agent that it relays, over whatever the
 *      agent wrote: `id` is the node uuid of the agent's session, `host`
 *      only what the agent says of itself. And the first answer of a
 *      request that it sends to an agent (command-agent, stats-agent,
 *      info-machine, watch-scenario: "Command sent to 1 nodes") says in
 *      its `data` where the request went: {agent_id, id, host}, the
 *      agent_id as the panel gave it and the uuid of the node that the
 *      control center reached by it. That answer is the control center's
 *      own (it has no stamp) and comes before anything the node sends.
 *      This link keeps, for each agent_id, the uuid of the last such
 *      answer, and a panel asks agent_link_answer_is_of_node() before it
 *      takes an answer: the stamp must be the uuid that its node name
 *      was sent to. An answer of another node is dropped, with one
 *      WARNING per minute. An answer with no stamp (a control center
 *      before 7.33.0, or the control center's own answer) is taken as
 *      before. What this link knows goes with its session: it starts
 *      empty at each open of the transport, and is dropped when the link
 *      closes (a logout).
 *
 *      THE CONTROL CENTER'S OWN ANSWERS. An answer with no stamp is the
 *      control center's own: everything it relays of an agent carries
 *      one. A panel that waits for an answer of the control center itself
 *      (list-agents, scenarios, my-permissions, the dispatch answer) asks
 *      agent_link_answer_is_cc_own(): a node that the client asked
 *      something could answer with the keys of that request (a
 *      `console_purpose`, a `monitor_kind`), and the panel would take its
 *      data as the list of the scenarios, or as the permissions of the
 *      user. With a control center before 7.33.0 nothing is stamped, and
 *      every answer is taken, as before.
 *
 *      ONLY ITS OWN TRANSPORT. The answer events are public, because the
 *      transport routes an inter-yuno answer to a service by its name.
 *      So the transport of ANOTHER link -- the Monitor's direct link to
 *      an agent (C_MONITOR_LINK) -- delivers here whatever a node of it
 *      addresses to "agent_link": an unstamped dispatch answer would
 *      teach this link a node, an unstamped answer would pass as the
 *      control center's own. Every event that comes from the transport
 *      is taken only from this link's C_IEVENT_CLI (its `iev`); one of
 *      another sender is dropped, with one WARNING per window and the
 *      count. EV_REOPEN is the app's, not the transport's.
 *
 *          Copyright (c) 2026, ArtGins.
 *          All Rights Reserved.
 ***********************************************************************/
import {
    SDATA, SDATA_END, data_type_t, event_flag_t,
    gclass_create, log_error,
    gobj_read_pointer_attr, gobj_read_attr, gobj_write_attr,
    gobj_subscribe_event,
    gobj_publish_event,
    gobj_find_service,
    gobj_yuno,
    gobj_create,
    gobj_start_tree, gobj_stop_tree, gobj_destroy,
    gobj_is_running,
    gobj_command, gobj_stats,
    gobj_current_state,
    gobj_short_name,
    log_warning,
    msg_iev_read_key,
} from "@yuneta/gobj-js";

import {deploy_info} from "./conf/deploy.js";


/***************************************************************
 *              Constants
 ***************************************************************/
const GCLASS_NAME = "C_AGENT_LINK";

/*  The answers dropped are said once per window, with how many, not once
 *  per frame: a terminal or a watch can stream several frames a second.  */
const DROPS_WINDOW_MS = 60 * 1000;

/*  The commands of the control center whose first answer says where it
 *  sent the request (SDK 7.33.0+, its `data`).  */
const DISPATCH_COMMANDS = ["command-agent", "stats-agent", "info-machine", "watch-scenario"];

/*  What each link knows of the nodes, by link gobj: a WeakMap and not
 *  priv, so that the helpers work on whatever link a panel was given.
 *      sent_to: agent_id -> the node uuid that the control center sent
 *               the last request of that agent_id to;
 *      drops:   kind of drop -> {n: dropped since the last warning,
 *               at: performance.now() of the last warning}.  */
const __answered_by__ = new WeakMap();


/***************************************************************
 *              Attrs
 ***************************************************************/
const attrs_table = [
SDATA(data_type_t.DTP_POINTER,  "subscriber",  0,  null,  "Subscriber of output events"),
SDATA(data_type_t.DTP_POINTER,  "config_svc",  0,  null,  "C_AGENT_CONFIG service"),
SDATA(data_type_t.DTP_POINTER,  "login_svc",   0,  null,  "C_AGENT_LOGIN service"),
SDATA(data_type_t.DTP_POINTER,  "iev",         0,  null,  "Current C_IEVENT_CLI"),
SDATA(data_type_t.DTP_STRING,   "active_label",0,  "",    "Label of the connected agent"),
SDATA_END()
];

let PRIVATE_DATA = {};
let __gclass__ = null;




                    /******************************
                     *      Framework Methods
                     ******************************/




/***************************************************************
 *          Framework Method: Create
 ***************************************************************/
function mt_create(gobj)
{
    /*
     *  SERVICE subscription model
     */
    const subscriber = gobj_read_pointer_attr(gobj, "subscriber");
    if(subscriber) {
        gobj_subscribe_event(gobj, null, {}, subscriber);
    }
    /*  C_APP owns the lifecycle: it starts this link after login and
     *  stops it on logout, so the link never connects without a cookie. */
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
 ***************************************************************/
function mt_stop(gobj)
{
    close_link(gobj);
}

/***************************************************************
 *          Framework Method: Destroy
 ***************************************************************/
function mt_destroy(gobj)
{
    close_link(gobj);
}




                    /***************************
                     *      Public functions
                     ***************************/




/***************************************************************
 *  The current transport gobj, or null when there is no agent.
 ***************************************************************/
function agent_link_get_iev(gobj)
{
    return gobj_read_attr(gobj, "iev");
}

/***************************************************************
 *  True while the link is in session.
 ***************************************************************/
function agent_link_is_connected(gobj)
{
    let iev = gobj_read_attr(gobj, "iev");
    return !!(iev && gobj_current_state(iev) === "ST_SESSION");
}

/***************************************************************
 *  Send a control-plane command to the agent (or a service of it
 *  via kw.service). The answer is addressed (inter-yuno) to the
 *  NAME of `src`, so `src` MUST be a named service with the answer
 *  event public — otherwise the reply can't be routed back. Pass a
 *  named service, or omit `src` to default to this link service, which
 *  re-publishes the answer to the view panels.
 ***************************************************************/
function agent_link_command(gobj, command, kw, src)
{
    let iev = gobj_read_attr(gobj, "iev");
    if(!iev) {
        return -1;
    }
    return gobj_command(iev, command, kw || {}, src || gobj);
}

/***************************************************************
 *  Ask the agent (or kw.service) for stats.
 ***************************************************************/
function agent_link_stats(gobj, stats, kw, src)
{
    let iev = gobj_read_attr(gobj, "iev");
    if(!iev) {
        return -1;
    }
    return gobj_stats(iev, stats, kw || {}, src || gobj);
}

/***************************************************************
 *  Did the node addressed by `node` -- the agent_id the panel sends,
 *  a hostname or a uuid -- give this answer (or this frame of a
 *  stream)? `panel` is who asks, for the warning.
 *
 *  true:
 *    - the stamp of the control center is the uuid that it sent the
 *      last request of `node` to (the `data` of its dispatch answer,
 *      which comes before any answer of the node);
 *    - there is no stamp: a control center before 7.33.0 (the panel's
 *      own keys decide, as before), or an answer of the control center
 *      itself (a dispatch answer).
 *  false: another node gave it, or the stamp names no node (no id), or
 *  the panel names none, or no request of `node` was sent in this
 *  session. The caller drops it. Said in one WARNING per window, with
 *  the count.
 ***************************************************************/
function agent_link_answer_is_of_node(gobj, kw, node, panel)
{
    let id = stamped_node(kw);
    if(id === null) {
        return true;
    }
    if(!gobj) {
        log_error(`${panel ? gobj_short_name(panel) : "?"}: no link to tell which node answered`);
        return false;
    }
    let st = answered_by_state(gobj);
    let sent = node ? st.sent_to.get(node) : undefined;
    if(id && sent === id) {
        return true;
    }
    say_drop(gobj, st, "foreign", panel, kw,
        (by) => `an answer of node '${id}' (host '${by.host}', ${by.command || "a stream"}) ` +
            `is not of '${node}'` +
            (sent ? ` (node '${sent}')` : " (no request of it sent in this session)"));
    return false;
}

/***************************************************************
 *  Is this answer the control center's own, not one of an agent that
 *  it relays? `panel` is who asks, for the warning.
 *
 *  true: no stamp (`cc_answered_by`). A control center 7.33.0+
 *  stamps everything that it relays of an agent; one before stamps
 *  nothing, and then every answer is taken, as before.
 *  false: a node gave it, with the keys of a request that the client
 *  sent to it. The caller drops it. Said in one WARNING per window,
 *  with the count.
 ***************************************************************/
function agent_link_answer_is_cc_own(gobj, kw, panel)
{
    if(stamped_node(kw) === null) {
        return true;
    }
    if(!gobj) {
        log_error(`${panel ? gobj_short_name(panel) : "?"}: no link to tell who answered`);
        return false;
    }
    say_drop(gobj, answered_by_state(gobj), "not_own", panel, kw,
        (by) => `an answer of node '${by.id}' (host '${by.host}', ${by.command || "a stream"}) ` +
            `came as an answer of the control center`);
    return false;
}




                    /***************************
                     *      Local Methods
                     ***************************/




/***************************************************************
 *  What this link knows of the nodes (see __answered_by__).
 ***************************************************************/
function answered_by_state(gobj)
{
    let st = __answered_by__.get(gobj);
    if(!st) {
        st = {
            sent_to: new Map(),
            drops:   {}
        };
        __answered_by__.set(gobj, st);
    }
    return st;
}

/***************************************************************
 *  The node uuid that the control center wrote on an answer that it
 *  relays (`cc_answered_by.id`). null: no stamp. "": a stamp that
 *  names no node.
 ***************************************************************/
function stamped_node(kw)
{
    let by = kw ? msg_iev_read_key(kw, "cc_answered_by") : undefined;
    if(by === undefined) {
        return null;
    }
    return (by && typeof by === "object" && typeof by.id === "string") ? by.id : "";
}

/***************************************************************
 *  One answer dropped, of `kind`: said in one WARNING per window,
 *  with how many since the last one. `text(by)` says what, from the
 *  stamp ({id, host}) and the command of the answer.
 ***************************************************************/
function say_drop(gobj, st, kind, panel, kw, text)
{
    let d = st.drops[kind];
    if(!d) {
        d = {n: 0, at: -Infinity};
        st.drops[kind] = d;
    }
    d.n++;
    let now = performance.now();
    if(now - d.at < DROPS_WINDOW_MS) {
        return;
    }
    let stamp = msg_iev_read_key(kw, "cc_answered_by");
    let by = {
        id:      stamped_node(kw) || "",
        host:    (stamp && typeof stamp.host === "string") ? stamp.host : "",
        command: command_of(kw)
    };
    log_warning(`${panel ? gobj_short_name(panel) : gobj_short_name(gobj)}: ${text(by)}: ` +
        `dropped (${d.n} since the last warning)`);
    d.at = now;
    d.n = 0;
}

/***************************************************************
 *  Keep where the control center sent a request: the `data`
 *  {agent_id, id, host} of its dispatch answer (no stamp: an answer
 *  that a node gave carries one, and teaches nothing). The last one of
 *  an agent_id is kept: it is the node that the control center reaches
 *  by that name now.
 ***************************************************************/
function learn_sent_to(gobj, kw)
{
    if(!kw || stamped_node(kw) !== null) {
        return;
    }
    if(typeof kw.result !== "number" || kw.result < 0) {
        return;
    }
    let d = kw.data;
    if(!d || typeof d !== "object" || typeof d.agent_id !== "string" ||
            typeof d.id !== "string" || !d.id) {
        return;     /*  a control center before 7.33.0 says nothing  */
    }
    if(DISPATCH_COMMANDS.indexOf(command_of(kw)) < 0) {
        return;
    }
    answered_by_state(gobj).sent_to.set(d.agent_id, d.id);
}

/***************************************************************
 *  The command on top of the stack of an answer, "" for none. Read
 *  by shape: a stream frame has no stack, and a node writes the
 *  stack of what it answers (a reader that requires a dict would log
 *  an ERROR for each one).
 ***************************************************************/
function command_of(kw)
{
    let stk = msg_iev_read_key(kw, "command_stack");
    let top = Array.isArray(stk) ? stk[0] : null;
    return (top && typeof top === "object" && typeof top.command === "string") ? top.command : "";
}

/***************************************************************
 *  Did `event` come from this link's own transport? `src` is who
 *  sent it. Another sender -- the transport of another link, that
 *  delivers here what a node addresses to this service by name -- is
 *  dropped by the caller. Said in one WARNING per window, with the
 *  count.
 ***************************************************************/
function from_its_transport(gobj, event, kw, src)
{
    if(src && src === gobj_read_attr(gobj, "iev")) {
        return true;
    }
    say_drop(gobj, answered_by_state(gobj), "not_its_transport", null, kw,
        (by) => `${event} from '${src ? gobj_short_name(src) : "?"}', not from this link's transport` +
            (by.command ? ` (${by.command})` : ""));
    return false;
}

/***************************************************************
 *  Tear down the current transport, if any.
 ***************************************************************/
function close_link(gobj)
{
    __answered_by__.delete(gobj);
    let iev = gobj_read_attr(gobj, "iev");
    if(iev) {
        gobj_write_attr(gobj, "iev", null);
        if(gobj_is_running(iev)) {
            gobj_stop_tree(iev);
        }
        gobj_destroy(iev);
    }
}

/***************************************************************
 *  (Re)create the transport to the CONTROL CENTER co-located on
 *  this host (conf/deploy.js). The browser only ever talks to the
 *  control center (trusted cert + BFF cookie, same host); the CC
 *  federates to the remote nodes' agents. Recreating (vs
 *  reconfiguring) is required because C_IEVENT_CLI bakes the
 *  wanted_yuno_* identity-card fields at mt_create.
 *
 *  Auth is the BFF httpOnly cookie the browser sends with the
 *  WebSocket upgrade (same host) — no JWT travels through JS, so
 *  jwt is empty.
 ***************************************************************/
function open_link(gobj)
{
    close_link(gobj);

    let dep = deploy_info();
    gobj_write_attr(gobj, "active_label", dep.cc_url);

    let iev = gobj_create("agent_iev", "C_IEVENT_CLI", {
        url:                 dep.cc_url,
        remote_yuno_role:    "controlcenter",
        remote_yuno_service: "controlcenter",
        remote_yuno_name:    "",
        jwt:                 "",
        subscriber:          gobj
    }, gobj_yuno());
    gobj_write_attr(gobj, "iev", iev);
    gobj_subscribe_event(iev, "EV_PERMISSIONS_CHANGED", {__service__: "controlcenter"}, gobj);
    gobj_subscribe_event(iev, "EV_SCENARIO_RUN_ENDED", {__service__: "controlcenter"}, gobj);

    gobj_start_tree(iev);
}

/***************************************************************
 *  Re-publish an event from the transport to the link's
 *  subscribers (the panels).
 ***************************************************************/
function bubble(gobj, event, kw)
{
    gobj_publish_event(gobj, event, kw || {});
    return 0;
}




                    /***************************
                     *      Actions
                     ***************************/




function ac_on_open(gobj, event, kw, src)
{
    if(!from_its_transport(gobj, event, kw, src)) {
        return 0;
    }
    /*  A new session: nothing of it is answered yet, and what the last
     *  one learned may name other nodes now.  */
    __answered_by__.delete(gobj);
    return bubble(gobj, "EV_ON_OPEN", kw);
}

function ac_on_close(gobj, event, kw, src)
{
    if(!from_its_transport(gobj, event, kw, src)) {
        return 0;
    }
    return bubble(gobj, "EV_ON_CLOSE", kw);
}

function ac_on_open_error(gobj, event, kw, src)
{
    if(!from_its_transport(gobj, event, kw, src)) {
        return 0;
    }
    return bubble(gobj, "EV_ON_OPEN_ERROR", kw);
}

function ac_on_id_nak(gobj, event, kw, src)
{
    if(!from_its_transport(gobj, event, kw, src)) {
        return 0;
    }
    return bubble(gobj, "EV_ON_ID_NAK", kw);
}

function ac_mt_command_answer(gobj, event, kw, src)
{
    if(!from_its_transport(gobj, event, kw, src)) {
        return 0;
    }
    learn_sent_to(gobj, kw);
    return bubble(gobj, "EV_MT_COMMAND_ANSWER", kw);
}

function ac_mt_stats_answer(gobj, event, kw, src)
{
    if(!from_its_transport(gobj, event, kw, src)) {
        return 0;
    }
    return bubble(gobj, "EV_MT_STATS_ANSWER", kw);
}

/***************************************************************
 *  PTY mirror (Terminal workspace). The control center's tty_mirror
 *  forwards a node's console open/data/close to this named service;
 *  re-publish so each C_AGENT_TTY tab (filtering by console name)
 *  renders its own stream. Keystrokes go the other way via the
 *  write-tty command (agent_link_command), not through here.
 ***************************************************************/
function ac_tty_open(gobj, event, kw, src)
{
    if(!from_its_transport(gobj, event, kw, src)) {
        return 0;
    }
    return bubble(gobj, "EV_TTY_OPEN", kw);
}

function ac_tty_close(gobj, event, kw, src)
{
    if(!from_its_transport(gobj, event, kw, src)) {
        return 0;
    }
    return bubble(gobj, "EV_TTY_CLOSE", kw);
}

function ac_tty_data(gobj, event, kw, src)
{
    if(!from_its_transport(gobj, event, kw, src)) {
        return 0;
    }
    return bubble(gobj, "EV_TTY_DATA", kw);
}

/***************************************************************
 *  The readings a node's agent pushes for a watch-yuno-stats (the
 *  Monitor), relayed by the control center like the PTY mirror.
 ***************************************************************/
function ac_yuno_stats(gobj, event, kw, src)
{
    if(!from_its_transport(gobj, event, kw, src)) {
        return 0;
    }
    return bubble(gobj, "EV_YUNO_STATS", kw);
}

function ac_permissions_changed(gobj, event, kw, src)
{
    if(!from_its_transport(gobj, event, kw, src)) {
        return 0;
    }
    return bubble(gobj, "EV_PERMISSIONS_CHANGED", kw);
}

function ac_run_ended(gobj, event, kw, src)
{
    if(!from_its_transport(gobj, event, kw, src)) {
        return 0;
    }
    return bubble(gobj, "EV_SCENARIO_RUN_ENDED", kw);
}

/***************************************************************
 *  Active agent or login changed: re-open the link.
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
        ["ST_IDLE", [
            ["EV_ON_OPEN",           ac_on_open,           null],
            ["EV_ON_CLOSE",          ac_on_close,          null],
            ["EV_ON_OPEN_ERROR",     ac_on_open_error,     null],
            ["EV_ON_ID_NAK",         ac_on_id_nak,         null],
            ["EV_MT_COMMAND_ANSWER", ac_mt_command_answer, null],
            ["EV_MT_STATS_ANSWER",   ac_mt_stats_answer,   null],
            ["EV_TTY_OPEN",          ac_tty_open,          null],
            ["EV_TTY_CLOSE",         ac_tty_close,         null],
            ["EV_TTY_DATA",          ac_tty_data,          null],
            ["EV_YUNO_STATS",        ac_yuno_stats,        null],
            ["EV_PERMISSIONS_CHANGED", ac_permissions_changed, null],
            ["EV_SCENARIO_RUN_ENDED", ac_run_ended,      null],
            ["EV_REOPEN",            ac_reopen,            null]
        ]]
    ];

    /*---------------------------------------------*
     *          Events
     *  The re-published events are output (optional subscribers).
     *  The two answer events are ALSO public: inter-yuno replies from
     *  the agent are addressed to this named service ("agent_link"), so
     *  the iev's on_message can only route them here if they are public.
     *  Public is also how the transport of ANOTHER link reaches them:
     *  every action takes them only from this link's own transport
     *  (from_its_transport()). Output keeps the re-publish to the panels.
     *---------------------------------------------*/
    const out = event_flag_t.EVF_OUTPUT_EVENT | event_flag_t.EVF_NO_WARN_SUBS;
    const answer = out | event_flag_t.EVF_PUBLIC_EVENT;
    const event_types = [
        ["EV_ON_OPEN",           out],
        ["EV_ON_CLOSE",          out],
        ["EV_ON_OPEN_ERROR",     out],
        ["EV_ON_ID_NAK",         out],
        ["EV_MT_COMMAND_ANSWER", answer],
        ["EV_MT_STATS_ANSWER",   answer],
        ["EV_TTY_OPEN",          answer],
        ["EV_TTY_CLOSE",         answer],
        ["EV_TTY_DATA",          answer],
        ["EV_YUNO_STATS",        answer],
        ["EV_PERMISSIONS_CHANGED", answer],
        ["EV_SCENARIO_RUN_ENDED", answer],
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
function register_c_agent_link()
{
    return create_gclass(GCLASS_NAME);
}

export {
    register_c_agent_link,
    agent_link_get_iev,
    agent_link_is_connected,
    agent_link_command,
    agent_link_stats,
    agent_link_answer_is_of_node,
    agent_link_answer_is_cc_own,
};
