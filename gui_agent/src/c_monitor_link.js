/***********************************************************************
 *          c_monitor_link.js
 *
 *      C_MONITOR_LINK — a DIRECT link to one yuneta_agent (named service
 *      "monitor_link"), for the Monitor workspace.
 *
 *      Every other workspace reaches the nodes through the control center
 *      (C_AGENT_LINK). The Monitor talks to the agent of the node under
 *      test itself, on its public port (wss://<node>:1993): one hop, no
 *      control center in the middle of a measurement.
 *
 *      THE TOKEN. The console's session is the BFF's httpOnly cookie, and
 *      a cookie scoped to this host never reaches another one. So the
 *      link asks the BFF for the access_token (POST /auth/token, the
 *      opt-in endpoint behind `expose_access_token` + origin pinning,
 *      YUNO_AUTH.md) and puts it in the identity card. The token is short
 *      lived, and C_IEVENT_CLI re-reads its `jwt` attr at every card it
 *      sends, so the link keeps that attr fresh:
 *        - each time the login refreshes the cookies (EV_LOGIN_REFRESHED
 *          of "agent_login"), and
 *        - once after an identity NAK, which is what an expired token
 *          looks like; C_IEVENT_CLI retries by itself with the new one.
 *      A second NAK in a row is a real refusal (the user is not in that
 *      agent's authz): the link gives up and says so (EV_LINK_FAILED).
 *      Only the answer of the last token asked for is taken: each
 *      request carries a number, and EV_CONNECT, EV_DISCONNECT and every
 *      new request move it, so a token of a link dropped before it came
 *      (the session ended, another link was asked for) never opens the
 *      next link, and a renewal answered late never replaces a newer one.
 *
 *      States: ST_IDLE (no link) -> ST_FETCHING (asking for the token)
 *      -> ST_LINKED (a C_IEVENT_CLI exists; it may be in session or
 *      retrying). EV_DISCONNECT returns to ST_IDLE from anywhere, and so
 *      does a failure (no token, identity refused twice). A new
 *      EV_CONNECT from ST_LINKED closes the session it had, and that
 *      close arrives in ST_FETCHING. A link refused twice stops hearing
 *      the login and the transport at once and is dropped on the next
 *      turn (EV_DROP_LINK, naming its transport), so the drop can land in
 *      any state, after a new EV_CONNECT: it then drops nothing, the new
 *      link keeps its own transport.
 *
 *      Input:  EV_CONNECT {url}, EV_DISCONNECT, EV_SEND_COMMAND {command,
 *              kw}, EV_SEND_STATS {stats, kw}.
 *      Output: EV_ON_OPEN, EV_ON_CLOSE, EV_ON_OPEN_ERROR, EV_LINK_FAILED
 *              {error_code, comment}, EV_MT_COMMAND_ANSWER,
 *              EV_MT_STATS_ANSWER, EV_YUNO_STATS. The last three are also
 *              PUBLIC: the agent addresses them to this service by name
 *              (EV_YUNO_STATS is what it pushes for a `watch-yuno-stats`).
 *
 *      ONLY ITS OWN TRANSPORT. Public is also how the transport of
 *      ANOTHER link reaches this service: a node of the control center
 *      addresses "monitor_link" by name, and its answer would be taken as
 *      the direct agent's. Every event that comes from a transport is
 *      taken only from this link's C_IEVENT_CLI (its `iev`); one of
 *      another sender is dropped, with one WARNING per window and the
 *      count. The three public events are defined in every state, so
 *      one that arrives with no link is that drop too, not an "Event NOT
 *      DEFINED in state" ERROR for each frame.
 *
 *          Copyright (c) 2026, ArtGins.
 *          All Rights Reserved.
 ***********************************************************************/
import {
    SDATA,
    SDATA_END,
    data_type_t,
    event_flag_t,
    gclass_create,
    log_error,
    log_info,
    log_warning,
    gobj_read_pointer_attr,
    gobj_read_str_attr,
    gobj_write_attr,
    gobj_write_str_attr,
    gobj_read_attr,
    gobj_subscribe_event,
    gobj_unsubscribe_event,
    gobj_publish_event,
    gobj_send_event,
    gobj_post_event,
    gobj_change_state,
    gobj_find_service,
    gobj_yuno,
    gobj_create,
    gobj_start_tree,
    gobj_stop_tree,
    gobj_destroy,
    gobj_is_running,
    gobj_command,
    gobj_stats,
    gobj_short_name,
    gobj_name,
} from "@yuneta/gobj-js";

import {post_bff} from "./c_agent_login.js";

/***************************************************************
 *              Constants
 ***************************************************************/
const GCLASS_NAME = "C_MONITOR_LINK";

/*  The events of another sender are said once per window, with how
 *  many, not once per frame: a watch pushes several a second.  */
const DROPS_WINDOW_MS = 60 * 1000;

/***************************************************************
 *              Data
 ***************************************************************/
const attrs_table = [
SDATA(data_type_t.DTP_POINTER,  "subscriber",   0,  null,   "Subscriber of output events"),
SDATA(data_type_t.DTP_STRING,   "url",          0,  "",     "Url of the agent (wss://<node>:1993)"),
SDATA(data_type_t.DTP_POINTER,  "iev",          0,  null,   "Current C_IEVENT_CLI"),
SDATA_END()
];

let PRIVATE_DATA = {
    token:      "",     /*  last access_token from the BFF  */
    fetch_seq:  0,      /*  the number of the token request whose answer is awaited  */
    nak_retry:  false,  /*  a NAK already asked for a fresh token  */
    seq:        0,      /*  name of the next transport  */
    login_watched: false, /*  subscribed to the login's cookie refreshes  */
    drops:      0,      /*  events of another sender dropped since the last warning  */
    drops_at:   -Infinity, /*  performance.now() of that warning  */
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
}

/***************************************************************
 *          Framework Method: Stop
 ***************************************************************/
function mt_stop(gobj)
{
    close_link(gobj);
    watch_login(gobj, false);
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
 *  Ask the BFF for the access_token of this session, with the
 *  deadline of every call to the BFF (post_bff), so a silent BFF
 *  ends in EV_TOKEN_FETCHED with no token too. The answer is an OS
 *  notification, so it only becomes an event, with the number of its
 *  request; the token travels in it as `access_token`, a name the
 *  machine trace masks, and the number as `fetch_seq`, a name it shows
 *  (a name holding "token" is masked as a secret).
 ***************************************************************/
function fetch_token(gobj)
{
    const fetch_seq = ++gobj.priv.fetch_seq;
    post_bff(gobj, "token").then(({ok, status, data, timed_out}) => {
        let token = (ok && data.success && data.access_token) ? data.access_token : "";
        gobj_send_event(gobj, "EV_TOKEN_FETCHED", {
            ok:           !!token,
            access_token: token,
            status:       status,
            timed_out:    timed_out,
            error:        data.error || "",
            fetch_seq:    fetch_seq
        }, gobj);
    });
}

/***************************************************************
 *  True when `kw` answers a token request that is no longer awaited:
 *  a newer request, a connect or a disconnect came after it. Its
 *  action drops it.
 ***************************************************************/
function is_stale_token(gobj, kw)
{
    if(kw && kw.fetch_seq === gobj.priv.fetch_seq) {
        return false;
    }
    log_info(`${gobj_short_name(gobj)}: access_token of an earlier request dropped ` +
        `(request ${kw && kw.fetch_seq}, now ${gobj.priv.fetch_seq})`);
    return true;
}

/***************************************************************
 *  Why a token did not come, as an i18n key for the view.
 ***************************************************************/
function token_error_code(kw)
{
    if(kw.timed_out || kw.status === 0) {
        return "monitor token unreachable";
    }
    if(kw.status === 404) {
        return "monitor token not exposed";
    }
    return "monitor token refused";
}

/***************************************************************
 *  Create and start the transport to the agent.
 ***************************************************************/
function open_link(gobj)
{
    let priv = gobj.priv;
    close_link(gobj);

    let iev = gobj_create("monitor_iev-" + (++priv.seq), "C_IEVENT_CLI", {
        url:                 gobj_read_str_attr(gobj, "url"),
        remote_yuno_role:    "yuneta_agent",
        remote_yuno_service: "agent",
        remote_yuno_name:    "",
        jwt:                 priv.token,
        /*  The agent's own service, not this yuno's required_services
         *  (those are the control center's).  */
        required_services:   ["agent"],
        /*  The subscriber attr: a LOCAL subscription to everything the
         *  transport publishes (a subscription to named events on a
         *  C_IEVENT_CLI would travel to the agent as __subscribing__).  */
        subscriber:          gobj
    }, gobj_yuno());
    gobj_write_attr(gobj, "iev", iev);
    gobj_start_tree(iev);
}

/***************************************************************
 *  Tear down the transport, if any. The drops said of it go with
 *  it: the next one is said at once.
 ***************************************************************/
function close_link(gobj)
{
    gobj.priv.drops = 0;
    gobj.priv.drops_at = -Infinity;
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
 *  Follow the login's cookie refreshes only while a link exists.
 ***************************************************************/
function watch_login(gobj, on)
{
    if(!!gobj.priv.login_watched === !!on) {
        return;
    }
    gobj.priv.login_watched = !!on;
    let login = gobj_find_service("agent_login", false);
    if(!login) {
        log_error(`${gobj_short_name(gobj)}: no agent_login service, the token will not be renewed`);
        return;
    }
    if(on) {
        gobj_subscribe_event(login, "EV_LOGIN_REFRESHED", {}, gobj);
    } else {
        gobj_unsubscribe_event(login, "EV_LOGIN_REFRESHED", {}, gobj);
    }
}

function bubble(gobj, event, kw)
{
    gobj_publish_event(gobj, event, kw || {});
    return 0;
}

/***************************************************************
 *  Did `event` come from this link's own transport? `src` is who
 *  sent it. Another sender -- the transport of another link, that
 *  delivers here what a node addresses to this service by name -- is
 *  dropped by the caller. Said in one WARNING per window, with the
 *  count.
 ***************************************************************/
function from_its_transport(gobj, event, src)
{
    let priv = gobj.priv;
    if(src && src === gobj_read_attr(gobj, "iev")) {
        return true;
    }
    priv.drops++;
    let now = performance.now();
    if(now - priv.drops_at < DROPS_WINDOW_MS) {
        return false;
    }
    log_warning(`${gobj_short_name(gobj)}: ${event} from '${src ? gobj_short_name(src) : "?"}', ` +
        `not from this link's transport: dropped (${priv.drops} since the last warning)`);
    priv.drops_at = now;
    priv.drops = 0;
    return false;
}




                    /***************************
                     *      Actions
                     ***************************/




/***************************************************************
 *  Connect to `url`: first the token, then the transport.
 ***************************************************************/
function ac_connect(gobj, event, kw, src)
{
    let url = (kw && kw.url) || "";
    if(!url) {
        log_error(`${gobj_short_name(gobj)}: EV_CONNECT without url`);
        return -1;
    }
    if(gobj_read_attr(gobj, "iev")) {
        close_link(gobj);
        watch_login(gobj, false);
    }
    gobj_write_str_attr(gobj, "url", url);
    gobj.priv.nak_retry = false;
    gobj.priv.token = "";
    fetch_token(gobj);
    return 0;
}

/***************************************************************
 *  Drop the link, whatever it was doing.
 ***************************************************************/
function ac_disconnect(gobj, event, kw, src)
{
    let had_link = !!gobj_read_attr(gobj, "iev");
    gobj.priv.fetch_seq++;      /*  no token asked for so far is awaited now  */
    gobj.priv.token = "";
    close_link(gobj);
    if(had_link) {
        watch_login(gobj, false);
    }
    return 0;
}

/***************************************************************
 *  {iev_name} -- the deferred half of a link refused twice
 *  (ac_on_id_nak): drop that transport if it is still the link's. A
 *  link asked for before the drop lands (EV_CONNECT) has already closed
 *  it, and is in ST_FETCHING or ST_LINKED with a transport of its own,
 *  which is left alone.
 ***************************************************************/
function ac_drop_link(gobj, event, kw, src)
{
    let iev = gobj_read_attr(gobj, "iev");
    let iev_name = (kw && kw.iev_name) || "";
    if(!iev || gobj_name(iev) !== iev_name) {
        log_info(`${gobj_short_name(gobj)}: the link refused (${iev_name}) was already closed`);
        return 0;
    }
    close_link(gobj);
    watch_login(gobj, false);
    return 0;
}

/***************************************************************
 *  The token for a new link. The state changes here, after
 *  is_stale_token(): a transition in the FSM table would move the
 *  link for an answer to drop.
 ***************************************************************/
function ac_token_for_link(gobj, event, kw, src)
{
    if(is_stale_token(gobj, kw)) {
        return 0;
    }
    if(!kw.ok) {
        let code = token_error_code(kw);
        log_warning(`${gobj_short_name(gobj)}: no access_token from the BFF ` +
            `(status ${kw.status}${kw.error ? ", " + kw.error : ""})`);
        gobj_change_state(gobj, "ST_IDLE");
        return bubble(gobj, "EV_LINK_FAILED", {
            error_code: code,
            comment:    kw.error || `HTTP ${kw.status}`
        });
    }
    gobj.priv.token = kw.access_token;
    gobj_change_state(gobj, "ST_LINKED");
    watch_login(gobj, true);
    open_link(gobj);
    return 0;
}

/***************************************************************
 *  A fresh token for the link that exists: the transport sends it in
 *  its next identity card.
 ***************************************************************/
function ac_token_renewed(gobj, event, kw, src)
{
    if(is_stale_token(gobj, kw)) {
        return 0;
    }
    if(!kw.ok) {
        log_warning(`${gobj_short_name(gobj)}: the access_token could not be renewed ` +
            `(status ${kw.status}${kw.error ? ", " + kw.error : ""})`);
        return 0;
    }
    gobj.priv.token = kw.access_token;
    let iev = gobj_read_attr(gobj, "iev");
    if(iev) {
        gobj_write_str_attr(iev, "jwt", gobj.priv.token);
    }
    return 0;
}

/***************************************************************
 *  The link was dropped while its token was on the way: nothing to
 *  give it to.
 ***************************************************************/
function ac_token_late(gobj, event, kw, src)
{
    log_info(`${gobj_short_name(gobj)}: access_token arrived after the link was dropped`);
    return 0;
}

/***************************************************************
 *  The login rotated the cookies: take the new token.
 ***************************************************************/
function ac_login_refreshed(gobj, event, kw, src)
{
    fetch_token(gobj);
    return 0;
}

function ac_on_open(gobj, event, kw, src)
{
    if(!from_its_transport(gobj, event, src)) {
        return 0;
    }
    gobj.priv.nak_retry = false;
    return bubble(gobj, "EV_ON_OPEN", kw);
}

function ac_on_close(gobj, event, kw, src)
{
    if(!from_its_transport(gobj, event, src)) {
        return 0;
    }
    return bubble(gobj, "EV_ON_CLOSE", kw);
}

function ac_on_open_error(gobj, event, kw, src)
{
    if(!from_its_transport(gobj, event, src)) {
        return 0;
    }
    return bubble(gobj, "EV_ON_OPEN_ERROR", kw);
}

/***************************************************************
 *  The agent refused the identity card. The first time it is taken
 *  for an expired token: ask for a fresh one, the transport retries
 *  on its own. Twice in a row is a refusal of the user: give up.
 ***************************************************************/
function ac_on_id_nak(gobj, event, kw, src)
{
    let priv = gobj.priv;
    if(!from_its_transport(gobj, event, src)) {
        return 0;
    }
    let comment = (kw && kw.comment) || "";
    if(!priv.nak_retry) {
        priv.nak_retry = true;
        log_warning(`${gobj_short_name(gobj)}: identity refused by ` +
            `${gobj_read_str_attr(gobj, "url")} (${comment}), renewing the token`);
        fetch_token(gobj);
        return 0;
    }
    log_warning(`${gobj_short_name(gobj)}: identity refused again by ` +
        `${gobj_read_str_attr(gobj, "url")}: ${comment}`);
    /*  This runs inside the transport's own EV_ON_ID_NAK publish: its
     *  tree is torn down on the next cycle, not from under it. What it
     *  and the login still have to say stops now, because ST_IDLE has no
     *  token to renew and no link to report on: the close of the socket
     *  of a transport that never reached a session is an EV_ON_OPEN_ERROR,
     *  and it can land before the drop.  */
    let iev = gobj_read_attr(gobj, "iev");
    if(iev) {
        gobj_unsubscribe_event(iev, null, {}, gobj);
    }
    gobj_post_event(gobj, "EV_DROP_LINK", {iev_name: iev ? gobj_name(iev) : ""}, gobj);
    watch_login(gobj, false);
    gobj_change_state(gobj, "ST_IDLE");
    return bubble(gobj, "EV_LINK_FAILED", {
        error_code: "monitor identity refused",
        comment:    comment
    });
}

function ac_send_command(gobj, event, kw, src)
{
    let iev = gobj_read_attr(gobj, "iev");
    return gobj_command(iev, kw.command, kw.kw || {}, gobj);
}

function ac_send_stats(gobj, event, kw, src)
{
    let iev = gobj_read_attr(gobj, "iev");
    return gobj_stats(iev, kw.stats || "", kw.kw || {}, gobj);
}

function ac_mt_command_answer(gobj, event, kw, src)
{
    if(!from_its_transport(gobj, event, src)) {
        return 0;
    }
    return bubble(gobj, "EV_MT_COMMAND_ANSWER", kw);
}

function ac_mt_stats_answer(gobj, event, kw, src)
{
    if(!from_its_transport(gobj, event, src)) {
        return 0;
    }
    return bubble(gobj, "EV_MT_STATS_ANSWER", kw);
}

function ac_yuno_stats(gobj, event, kw, src)
{
    if(!from_its_transport(gobj, event, src)) {
        return 0;
    }
    return bubble(gobj, "EV_YUNO_STATS", kw);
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
     *  The state changes BEFORE the action runs. A deliberate
     *  disconnect stops and destroys its transport in the same turn
     *  (close_link()), and C_IEVENT_CLI delivers no close of a
     *  destroyed gobj: what arrives with no link (ST_IDLE,
     *  ST_FETCHING) comes from another sender. So the three public
     *  events are in every state too, and their action drops them
     *  (from_its_transport()).
     *---------------------------------------------*/
    const states = [
        ["ST_IDLE", [
            ["EV_CONNECT",              ac_connect,             "ST_FETCHING"],
            ["EV_DISCONNECT",           ac_disconnect,          null],
            ["EV_TOKEN_FETCHED",        ac_token_late,          null],
            ["EV_DROP_LINK",            ac_drop_link,           null],
            ["EV_ON_CLOSE",             ac_on_close,            null],
            ["EV_MT_COMMAND_ANSWER",    ac_mt_command_answer,   null],
            ["EV_MT_STATS_ANSWER",      ac_mt_stats_answer,     null],
            ["EV_YUNO_STATS",           ac_yuno_stats,          null]
        ]],
        ["ST_FETCHING", [
            ["EV_CONNECT",              ac_connect,             null],
            ["EV_DISCONNECT",           ac_disconnect,          "ST_IDLE"],
            ["EV_TOKEN_FETCHED",        ac_token_for_link,      null],
            ["EV_DROP_LINK",            ac_drop_link,           null],
            ["EV_ON_CLOSE",             ac_on_close,            null],
            ["EV_MT_COMMAND_ANSWER",    ac_mt_command_answer,   null],
            ["EV_MT_STATS_ANSWER",      ac_mt_stats_answer,     null],
            ["EV_YUNO_STATS",           ac_yuno_stats,          null]
        ]],
        ["ST_LINKED", [
            ["EV_CONNECT",              ac_connect,             "ST_FETCHING"],
            ["EV_DISCONNECT",           ac_disconnect,          "ST_IDLE"],
            ["EV_DROP_LINK",            ac_drop_link,           null],
            ["EV_TOKEN_FETCHED",        ac_token_renewed,       null],
            ["EV_LOGIN_REFRESHED",      ac_login_refreshed,     null],
            ["EV_ON_OPEN",              ac_on_open,             null],
            ["EV_ON_CLOSE",             ac_on_close,            null],
            ["EV_ON_OPEN_ERROR",        ac_on_open_error,       null],
            ["EV_ON_ID_NAK",            ac_on_id_nak,           null],
            ["EV_SEND_COMMAND",         ac_send_command,        null],
            ["EV_SEND_STATS",           ac_send_stats,          null],
            ["EV_MT_COMMAND_ANSWER",    ac_mt_command_answer,   null],
            ["EV_MT_STATS_ANSWER",      ac_mt_stats_answer,     null],
            ["EV_YUNO_STATS",           ac_yuno_stats,          null]
        ]]
    ];

    /*---------------------------------------------*
     *          Events
     *---------------------------------------------*/
    const out = event_flag_t.EVF_OUTPUT_EVENT | event_flag_t.EVF_NO_WARN_SUBS;
    const answer = out | event_flag_t.EVF_PUBLIC_EVENT;
    const event_types = [
        ["EV_CONNECT",              0],
        ["EV_DISCONNECT",           0],
        ["EV_DROP_LINK",            0],
        ["EV_TOKEN_FETCHED",        0],
        ["EV_LOGIN_REFRESHED",      0],
        ["EV_SEND_COMMAND",         0],
        ["EV_SEND_STATS",           0],
        ["EV_ON_ID_NAK",            0],
        ["EV_ON_OPEN",              out],
        ["EV_ON_CLOSE",             out],
        ["EV_ON_OPEN_ERROR",        out],
        ["EV_LINK_FAILED",          out],
        ["EV_MT_COMMAND_ANSWER",    answer],
        ["EV_MT_STATS_ANSWER",      answer],
        ["EV_YUNO_STATS",           answer]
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
function register_c_monitor_link()
{
    return create_gclass(GCLASS_NAME);
}

export { register_c_monitor_link };
