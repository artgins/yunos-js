/***********************************************************************
 *          c_agent_monitor.js
 *
 *      C_AGENT_MONITOR — the live view of the Scenarios workspace: the
 *      yunos of one scenario, live. Two ways to show them (`view.mode`
 *      of the scenario, switchable here):
 *        - GRAPH: the yunos in the order the messages flow (left to
 *          right), each card with its cpu %, its messages per second in
 *          and out, its queue when it has one and what the agent says of
 *          it (playing, paused, stopped...), its resident memory and the
 *          free space of the FULLEST filesystem it writes to (warning
 *          under 20 %, danger under 10 %); the memory still available on
 *          each node is in the status line, once per node. Beside it the
 *          CHARTS, messages per second, messages in queue (when a yuno
 *          has a queue), cpu, memory and disk free, over a window of
 *          history, in a grid of columns of at least 22rem -- under it where
 *          they do not fit beside it (app.css, .MONITOR_LIVE). The
 *          series of each chart (which yuno each line is, its value
 *          under the cursor, a click hides or shows it) are folded
 *          behind a toggle (EV_TOGGLE_SERIES), so the plot keeps its
 *          height.
 *          Each link carries the rate of the yuno it leaves, written
 *          where it leaves the card (beside it), not halfway along.
 *          A click on a card FOCUSES it (EV_FOCUS_YUNO): the card, the
 *          cards linked to it and the links between them are
 *          highlighted; a click on it again, or on the empty canvas,
 *          or Escape, clears it.
 *        - CARDS: every counter of every yuno, one card each -- what the
 *          Statistics workspace was before it became a kind of scenario.
 *
 *      What it watches is a SCENARIO (monitor_helpers.js): where the
 *      yunos are, the yunos, the links between them and the commands of
 *      its actions. The one watched is kept in C_AGENT_CONFIG
 *      (`monitor_scenario`) with where it came from (`monitor_source`):
 *        - "saved": one the CONTROL CENTER keeps, opened from the list
 *          (C_SCENARIOS) or saved from here (`save-scenario`);
 *        - "selection": the yunos ticked in the tree tab, as cards
 *          (C_AGENT_CONFIG turns the ticks into it);
 *        - "local": written here and kept in this browser only -- a
 *          control center older than 7.25.14 keeps none.
 *      This view follows that setting (EV_MONITOR_SCENARIO_CHANGED):
 *      the list, the tree and its own editor all change the scenario by
 *      writing it there, and the view adopts whatever is written.
 *
 *      TRANSPORT, one of two, chosen by the scenario:
 *        - `agent_url`: the agent of the node under test DIRECTLY
 *          (C_MONITOR_LINK, wss://<node>:1993): one hop, one node.
 *        - `node`: through the CONTROL CENTER, on the console's own link
 *          (C_AGENT_LINK), each command wrapped in `command-agent
 *          agent_id=<node>` -- so one scenario can span several nodes, and
 *          no token has to leave the BFF. That link is SHARED with the
 *          other workspaces: the view subscribes to it only while it
 *          connects or monitors, lets through only the answers it tagged,
 *          and skips the control center's dispatch acks (a frame whose
 *          command is `command-agent`), acting on one only when the
 *          dispatch itself failed.
 *      Each reading is a `list-yunos` per node plus, per yuno, two
 *      `stats-yuno`: `service=__yuno__` for its cpu (computed by the yuno
 *      itself every second) and its own service for its message counters.
 *      Every parameter travels IN the command line (monitor_helpers.js
 *      says why), and every request is tagged in __md_iev__
 *      (monitor_kind, monitor_yuno = the yuno's key, monitor_node), which
 *      the agent and the control center echo, so each answer finds its
 *      card.
 *
 *      LINKS PROPOSED. While monitoring, the scenario editor can ask every
 *      yuno for its `view-config` and propose the `links` from what they
 *      listen on and connect to (derive_links). It rewrites the links of
 *      the text being edited and nothing else: the operator reads them
 *      and saves, or not.
 *
 *      A scenario the control center keeps is watched BY NAME:
 *      `watch-scenario scenario_id= node= [keys=] period=` (SDK 7.27.14),
 *      and the control center builds the agent's watch from the scenario
 *      it keeps -- so a user who may read that scenario (and nothing
 *      else: a role scoped by `parameters` in C_AUTHZ) sees it live
 *      without `command-agent`. A control center that does not know the
 *      command answers so, and the view asks the agents itself, through
 *      `command-agent`, from then on.
 *
 *      ROUTE. `/scenarios/live/<id>` is the saved scenario <id>: a link
 *      that can be sent. A route naming one that is not shown asks the
 *      control center for it (`scenarios scenario_id=`), and the bare
 *      route is given the id of the one shown (replace), so the address
 *      bar can always be copied. One of this browser or of the ticked
 *      yunos has no id: its route is the bare one.
 *
 *      PERMISSIONS. What the control center said the user may do
 *      (`my-permissions`, C_AGENT_CONFIG) decides what is offered: the
 *      actions need `run-scenarios` on the scenario, edit/delete
 *      `write-scenarios`, and "read once" and the gobj tree of a card,
 *      commands to the agents, `command-agent`. A control that would
 *      only be refused is not shown.
 *
 *      PUSHED, OR POLLED -- per node. The view asks each agent for a
 *      `watch-yuno-stats` (its yunos, the period) and the agent SENDS the
 *      readings as EV_YUNO_STATS -- state, cpu and service stats of each
 *      yuno -- every `monitor_refresh` seconds, until the session ends,
 *      the view asks it to stop (a hidden tab does) or the watch is not
 *      renewed within its ttl (the view renews it every ttl/3: behind a
 *      control center the agent never sees the browser leave). Through
 *      the control center the events come back relayed by it. The watch
 *      says the view takes them (`__relays__: ["EV_YUNO_STATS"]`, on both
 *      paths: SDK 7.25.21 refuses a watch without it, and its control
 *      center passes it on only when the client wrote it). An agent
 *      that does not know the command (older than 7.25.13), or a control
 *      center that does not relay the event, answers the watch with an
 *      error and the view POLLS that node: per tick a `list-yunos` and
 *      two `stats-yuno` per yuno, the DELIBERATE exception to the
 *      no-polling rule approved for this view on 2026-09-29. Either way a
 *      periodic C_TIMER closes each period into a row of the history
 *      (and sends the requests of the polled nodes); it runs only in
 *      ST_MONITORING and while this tab is the visible one. Each pushed
 *      event names its node by the `monitor_node` the watch was tagged
 *      with, which the agent keeps in the route it sends along.
 *
 *      PAUSED, OR LIVE -- per yuno. Each card of the cards mode has two
 *      buttons: pause/resume its readings, and read it once. A paused
 *      yuno is left out of its node's watch (the watch is asked again
 *      without it; one per requester, the next replaces it, and a node
 *      with no live yuno left is asked to stop) and out of the polling,
 *      and its card keeps its last figures with a "readings paused" tag
 *      -- the card of the cards mode and the node of the graph mode alike.
 *      A reading of it still pushed by the watch before is dropped. "Read
 *      once" asks the agent for that yuno only (`list-yunos id=<id>` and
 *      its two `stats-yuno`), whatever its state: three requests and three
 *      answers in the Developer window, and nothing else of this yuno.
 *      What is paused is kept by the yuno (node, id, service) for the
 *      session, and survives a change of the scenario that still holds
 *      it (a tick in the tree); it is not saved.
 *
 *      GOBJ TREE. A third button of each card opens the gobj tree of
 *      that yuno in a window (C_AGENT_YUNO_TREE, a child of this view,
 *      one per card): its gobjs, what each is doing, and its trace
 *      levels, which can be turned on and off per gobj or per gclass.
 *      It sends its commands through THIS view's transport: it
 *      publishes each line (EV_YUNO_TREE_REQUEST), this view sends it
 *      tagged `monitor_kind: "ytree"` and hands the answer back
 *      (EV_YUNO_TREE_ANSWER) -- to the node of the tree's OWN yuno,
 *      never to whatever yuno the scenario holds under that key now.
 *      Outside a session a request is answered with an error at once.
 *      A tree whose yuno leaves the scenario is closed with it, and so
 *      is one whose key now names another yuno (another node, id or
 *      service, or another agent or control center): its commands
 *      would reach the wrong yuno, and a trace set there is saved.
 *      An answer reaches a tree only from the node of the tree's own
 *      yuno: the node that the answer names is the one whose stamp was
 *      checked, and a node names itself and any key it likes.
 *
 *      RATES. A yuno's own `rxMsgsec`/`txMsgsec` is used when its service
 *      reports one (an application service -- its gates, the
 *      control center -- computes it on its own timer; one that comes from
 *      a C_IOGATE/C_CHANNEL below is computed by the reading, see
 *      monitor_helpers.js); otherwise the rate comes from the `rxMsgs`/`txMsgs`
 *      counters and a monotonic clock. The chart plots, per yuno, the
 *      direction the scenario names as its throughput (`rate`).
 *
 *      ACTIONS. A scenario that declares actions gets their controls:
 *      start, pause, resume, stop, report -- each a list of steps, a
 *      command to one yuno of the scenario -- and restart (stop, every
 *      yuno asked to zero its counters with `stats-yuno stats=__reset__`
 *      -- only a service that honours the reset does it -- the history
 *      cleared, start). Each asks for confirmation first and shows the
 *      commands it will send; stop and restart in red. Only in
 *      ST_MONITORING: a control confirmed after the link went down is
 *      refused, not queued. A scenario the control center keeps is RUN
 *      by the control center (`run-scenario`): the steps one after the
 *      other, and the run written with the answer of every step, which
 *      the Runs button lists. Any other one is run from here, every step
 *      sent at once. What a `report` answers is shown in a dialog.
 *      A control is one at a time: its buttons are off while it runs,
 *      every request of it carries its number (`monitor_seq`) and its
 *      phase, and an answer of another one is dropped. A restart goes
 *      in PHASES, each waiting for every answer of the one before: stop,
 *      the counters to zero, start -- a phase that fails ends it there.
 *      A control run from here that is not answered in time, or whose
 *      link drops, is said so instead of staying "running".
 *
 *      SWITCHES. A yuno that carries a `switch` (monitor_helpers.js) has
 *      an on/off switch on its graph card (`role="switch"`), shown ON
 *      while its throughput (`rate`) is not zero -- what the yuno does,
 *      not what was last asked. A click turns it the other way at once,
 *      with no confirmation (EV_SWITCH_YUNO): a control like the others
 *      (one at a time, on the control center as `run-scenario action=on|off
 *      scenario_yuno=<key>`, or its steps sent from here for a scenario
 *      run from here), that changes neither the state of the scenario nor
 *      its max_run. On is offered only while the scenario runs; off always.
 *      A user who may not run the scenario sees the switch, disabled: it
 *      still says whether the yuno is on.
 *      A node is shown by its `view.node_labels` name, if any -- on the
 *      cards, in the status line, in the series of the charts and in the
 *      commands a confirmation lists -- with the full name in its title.
 *
 *      CHARTS HELD. A scenario that can start or stop has a state, what
 *      its actions left: running (start, resume, restart), paused or
 *      stopped. The control center's runs say it (`scenario-runs`, the
 *      newest that is not a report; none = never started = stopped),
 *      asked on entering a session and when the tab shows again; a
 *      control ended here says it at once. One that failed with no step
 *      done changed nothing; one that failed half way: not known.
 *      While it is stopped or paused the charts take no rows -- the
 *      cards stay live -- so the last run stays on screen instead of
 *      scrolling away under zeros and cpu noise; the next row after a
 *      hold opens a gap. A scenario with no start/stop, or whose state
 *      is not known, always takes rows. A run from another console is
 *      seen at once: every run that ends in the control center publishes
 *      EV_SCENARIO_RUN_ENDED, and the state is read again (no polling).
 *      A scenario with a `max_run` is stopped by the control center itself
 *      that many seconds after its start; while it runs the status line
 *      says when (`stop_at` of `scenarios`). A stop that the control
 *      center gave up (`stop_given_up`, after its tries did nothing) is
 *      said there too: the scenario goes on running, and nobody will
 *      stop it but a user (or a save, which tries the stop again).
 *
 *      CONTROLS FIT THE STATE. A control button is enabled only when it
 *      can do something (control_refused_by() of monitor_helpers.js):
 *      start a stopped scenario, pause a running one, resume a paused
 *      one, stop one that runs or is paused; restart and report in any
 *      state. All of them are off out of session, while a control of
 *      this view runs, and while the state of the scenario is being read
 *      (the runs asked, not answered yet). A state not known (a failed
 *      run, a scenario run from here before any control) refuses
 *      nothing. A disabled button's title says why
 *      (`monitor control refused ${reason}`); its aria-label still says
 *      what it does. The state is the one the control center reports:
 *      its runs, read again on every EV_SCENARIO_RUN_ENDED. A run in
 *      flight of ANOTHER console (or the stop of a max_run) is answered
 *      by `scenarios` as `run_in_flight` (SDK 7.28.4+), read with
 *      `stop_at`: while it is there every control is off ("in_flight"),
 *      and the end of that run reads it again. A run that starts while
 *      the view is open is not told until it ends: a control sent
 *      meanwhile is refused by the control center ("a run is in flight,
 *      one at a time"), as before.
 *
 *      GENERATIONS. Every request carries the generation of the scenario
 *      shown (`monitor_gen`, bumped when another one is adopted): a
 *      reading asked for the one before, or pushed by its watch, is
 *      dropped instead of landing on a card of the same key.
 *
 *      States:
 *          ST_DISCONNECTED  no link (no scenario, or the user left).
 *          ST_CONNECTING    the link is being made, or is retrying.
 *          ST_MONITORING    in session: readings on the clock.
 *
 *          Copyright (c) 2026, ArtGins.
 *          All Rights Reserved.
 ***********************************************************************/
import {
    SDATA,
    SDATA_END,
    data_type_t,
    gclass_create,
    log_error,
    log_warning,
    gobj_parent,
    gobj_name,
    gobj_short_name,
    gobj_read_attr,
    gobj_read_pointer_attr,
    gobj_write_attr,
    gobj_subscribe_event,
    gobj_unsubscribe_event,
    gobj_send_event,
    gobj_create_pure_child,
    gobj_create,
    gobj_start,
    gobj_post_event,
    clean_name,
    gobj_find_service,
    gobj_current_state,
    gobj_change_state,
    gobj_destroy,
    gobj_is_running,
    gobj_stop,
    set_timeout_periodic,
    clear_timeout,
    createElement2,
    refresh_language,
    msg_iev_write_key,
    msg_iev_read_key,
} from "@yuneta/gobj-js";

import i18next, {t} from "i18next";

import {yui_shell_of, yui_shell_navigate} from "@yuneta/gobj-ui/src/c_yui_shell.js";
import {fmt_date_time, date_time_format} from "@yuneta/gobj-ui/src/yui_date_text.js";
import {
    yui_shell_confirm_yesno,
    yui_shell_confirm_danger,
    yui_shell_show_modal,
} from "@yuneta/gobj-ui/src/shell_modals.js";

import {
    agent_link_command,
    agent_link_is_connected,
    agent_link_answer_is_of_node,
    agent_link_answer_is_cc_own,
} from "./c_agent_link.js";
import {
    agent_config_get_monitor,
    agent_config_set_monitor,
    MONITOR_REFRESH_CHOICES,
    MONITOR_WINDOW_CHOICES,
    agent_config_may,
} from "./c_agent_config.js";
import {esc, fmt_value, answered_command} from "./agent_helpers.js";
import {
    SCENARIO_TEMPLATE,
    scenario_controls,
    run_state_of_action,
    run_state_of_runs,
    control_refused_by,
    some_step_done,
    charts_follow,
    action_steps,
    switch_steps,
    switch_is_on,
    node_label,
    series_label,
    scenario_document,
    cc_lacks_command,
    lines,
    scenario_nodes,
    derive_links,
    parse_scenario,
    validate_scenario,
    layout_graph,
    only_emitters,
    queue_elsewhere,
    queue_in_stats,
    pick_rate,
    prune_history,
    cpu_level,
    chart_x_window,
    resources_of,
    free_level,
    fmt_mem_kb,
    yuno_run_state,
    fmt_rate,
} from "./monitor_helpers.js";

/***************************************************************
 *              Constants
 ***************************************************************/
const GCLASS_NAME = "C_AGENT_MONITOR";

const CARD_W = 208;
/*  A card with every row (cpu, mem, disk, in, out, queue); each row it
 *  does not show takes CARD_ROW_H off: no input for a yuno that only
 *  emits, no queue for a service that reports none (most gates and
 *  stores).  */
const CARD_H = 196;
const CARD_ROW_H = 24;
/*  The line of a card that names its node is taller with a switch  */
const SWITCH_ROW_EXTRA = 10;
/*  How far an edge's rate sits from the card it leaves  */
const EDGE_LABEL_GAP = 6;
const CHART_H = 220;
const SVG_NS = "http://www.w3.org/2000/svg";

/*  A time of today, in the app's language and on a clock of 24 hours
 *  (gobj-ui's rule, yui_date_text.js): `hourCycle`, never `hour12`.  */
const CLOCK_OPTIONS = {hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23"};

/*  The formatters of the clock, by language and time zone: the time of
 *  the last reading is written with every reading, and building an
 *  Intl.DateTimeFormat costs many times what one format() costs. Keyed
 *  as gobj-ui keys those of fmt_date_time(): a formatter keeps the zone
 *  it was built in, so the key carries the zone's offsets in January
 *  and in July.  */
const __clock_formatters__ = new Map();
const JANUARY = new Date(Date.UTC(2026, 0, 1));
const JULY = new Date(Date.UTC(2026, 6, 1));

function clock_formatter(language)
{
    let key = `${language}|${JANUARY.getTimezoneOffset()}|${JULY.getTimezoneOffset()}`;
    let f = __clock_formatters__.get(key);
    if(!f) {
        f = date_time_format(language, CLOCK_OPTIONS);
        __clock_formatters__.set(key, f);
    }
    return f;
}

/*  One shape per meaning: start and resume are two different actions.  */
const CONTROL_ICONS = {
    start:   "yi-play",
    pause:   "yi-pause",
    resume:  "yi-forward-step",
    stop:    "yi-square",
    report:  "yi-circle-info",
    restart: "yi-arrows-rotate"
};

/*  The kinds of the requests this view makes of the control center
 *  itself (not of an agent): answered in any state.  */
const CC_KINDS = ["cc_save", "cc_delete", "cc_runs", "cc_run", "cc_state", "cc_open", "cc_stop_at"];

/*  The route of this view. Its subpath is the id of the saved scenario
 *  shown: `/scenarios/live/<id>` is a link that can be sent.  */
const LIVE_ROUTE = "/scenarios/live";

const DANGEROUS_CONTROLS = ["stop", "restart"];

/*  The keys this view BUILDS from a control's name, `monitor ${control}`:
 *  one per control a scenario can offer (scenario_controls(): the
 *  SCENARIO_ACTIONS of monitor_helpers.js, and restart). A key built at
 *  run time is read by no scan, so it is published here, and every place
 *  that reads one names this list: a control added there needs its key
 *  added here, and monitor_i18n_keys.test.js fails until it is.  */
export const C_AGENT_MONITOR_I18N_KEYS = [
    "monitor start", "monitor pause", "monitor resume", "monitor stop", "monitor report", "monitor restart"
];

/*  And what each control does, in its title and aria-label, `monitor
 *  ${control} help`: the button shows the name, the tooltip says what it
 *  does. The same controls, the same rule.  */
export const C_AGENT_MONITOR_HELP_I18N_KEYS = [
    "monitor start help", "monitor pause help", "monitor resume help",
    "monitor stop help", "monitor report help", "monitor restart help"
];

/*  The name of a switch control in the status line, `monitor ${control}`:
 *  one per SWITCH_ACTIONS of monitor_helpers.js, the same rule.  */
export const C_AGENT_MONITOR_SWITCH_I18N_KEYS = ["monitor on", "monitor off"];

/*  And what a click on a switch does, `monitor switch ${control} help`.  */
export const C_AGENT_MONITOR_SWITCH_HELP_I18N_KEYS = ["monitor switch on help", "monitor switch off help"];

/*  And the question each control asks before it runs, `monitor confirm
 *  ${control}`: the same controls, the same rule.  */
export const C_AGENT_MONITOR_CONFIRM_I18N_KEYS = [
    "monitor confirm start", "monitor confirm pause", "monitor confirm resume",
    "monitor confirm stop", "monitor confirm report", "monitor confirm restart"
];

/*  What the agent says of a yuno, `monitor yuno ${run}`: the state of its
 *  card -- what yuno_run_state() of monitor_helpers.js answers, and
 *  "unknown" until the first answer comes. The same rule: a state added
 *  there needs its key added here, and monitor_i18n_keys.test.js fails
 *  until it is.  */
export const C_AGENT_MONITOR_STATE_I18N_KEYS = [
    "monitor yuno unknown", "monitor yuno playing", "monitor yuno paused",
    "monitor yuno stopped", "monitor yuno disabled", "monitor yuno missing"
];

/*  Why the charts take no rows, `monitor charts held ${run_state}`: one
 *  per state of charts_follow() of monitor_helpers.js that holds them,
 *  the same rule.  */
export const C_AGENT_MONITOR_HELD_I18N_KEYS = [
    "monitor charts held stopped", "monitor charts held paused"
];

/*  Why a control button is disabled, `monitor control refused ${reason}`:
 *  the user may not run it, out of session, a control of this view
 *  running, the state being read, or the state of the scenario that
 *  refuses it (control_refused_by() of monitor_helpers.js), the same rule.  */
export const C_AGENT_MONITOR_REFUSED_I18N_KEYS = [
    "monitor control refused denied",
    "monitor control refused offline", "monitor control refused busy",
    "monitor control refused in_flight",
    "monitor control refused reading", "monitor control refused running",
    "monitor control refused paused", "monitor control refused stopped"
];

/*  The buttons of the toolbar and of the editor, tool_button(): its key
 *  names the button (title, aria-label) and, with a label, says it.  */
export const C_AGENT_MONITOR_TOOL_I18N_KEYS = [
    "cancel", "monitor clear history", "monitor connect", "monitor disconnect",
    "monitor hide disabled", "monitor propose links", "monitor scenario",
    "scenario action answers", "scenario delete", "scenario new", "scenario runs"
];

/*  The errors of the status line, set_error(): its key, translated where
 *  the status is drawn. A link that fails passes on its own error_code
 *  instead (C_MONITOR_LINK's).  */
export const C_AGENT_MONITOR_ERROR_I18N_KEYS = [
    "monitor cannot reach the agent", "monitor no answer", "not connected to an agent",
    "scenario kept in this browser", "scenario not deleted", "scenario not in control center",
    "scenario not opened", "scenario runs not read"
];

/*  Where the scenario watched comes from, `scenario source ${source}`: one
 *  per MONITOR_SOURCES of c_agent_config.js, the same rule.  */
export const C_AGENT_MONITOR_SOURCE_I18N_KEYS = [
    "scenario source local", "scenario source saved", "scenario source selection"
];

/***************************************************************
 *              Data
 ***************************************************************/
const attrs_table = [
SDATA(data_type_t.DTP_POINTER,  "subscriber",   0,  null,       "Subscriber of output events"),
SDATA(data_type_t.DTP_STRING,   "title",        0,  "scenario", "View title (i18n key)"),
SDATA(data_type_t.DTP_POINTER,  "$container",   0,  null,       "Root HTMLElement"),
SDATA(data_type_t.DTP_POINTER,  "link_svc",     0,  null,       "C_MONITOR_LINK service (direct)"),
SDATA(data_type_t.DTP_POINTER,  "cc_link_svc",  0,  null,       "C_AGENT_LINK service (control center)"),
SDATA(data_type_t.DTP_POINTER,  "config_svc",   0,  null,       "C_AGENT_CONFIG service"),
SDATA_END()
];

let PRIVATE_DATA = {
    gobj_timer:     null,
    scenario:       null,   /*  validated scenario, or null  */
    source:         "local", /*  where it comes from: local | saved | selection  */
    view_mode:      "graph", /*  graph | cards: the scenario's, switchable here  */
    hide_disabled:  false,  /*  the yunos disabled on their node are not drawn (a setting of this browser)  */
    hidden_keys:    "",     /*  the keys not drawn when the graph and the cards were built  */
    cc_scenarios:   null,   /*  the control center keeps scenarios: true / false / null (not known)  */
    cc_run:         null,   /*  a run of the control center in flight: {control, phase}  */
    stats_cards:    {},     /*  yuno key -> element refs of its card in cards mode  */
    pending_save:   null,   /*  the scenario a save-scenario in flight writes  */
    model:          {},     /*  yuno key -> live figures (see new_model)  */
    rows:           [],     /*  history rows {tm, "cpu:<key>", "rate:<key>"}  */
    last_tick:      0,      /*  performance.now() of the previous reading  */
    last_update:    0,      /*  Date.now() of the last answer  */
    error:          null,   /*  {key, detail} shown in the status line  */
    visible:        true,
    editing:        false,
    rate_chart:     null,
    cpu_chart:      null,
    queue_chart:    null,
    mem_chart:      null,
    disk_chart:     null,
    cards:          {},     /*  yuno key -> element refs of its card  */
    edge_labels:    [],     /*  [{from, to, $text, $path}]  */
    focus:          "",     /*  yuno key whose card is highlighted with its links  */
    $canvas:        null,   /*  the graph's canvas, its edges and their arrow  */
    $edges:         null,
    marker_id:      "",
    control:        null,   /*  last control: {control, ok, text}  */
    control_buttons: {},    /*  control -> its button  */
    watching:       null,   /*  the link whose events reach this view  */
    push:           {},     /*  node -> the agent pushes: null = asked, not answered yet  */
    watched:        {},     /*  node -> a watch is asked of its agent now  */
    paused:         {},     /*  pause_id(yuno) -> true: its readings are paused  */
    ytrees:         {},     /*  yuno key -> its C_AGENT_YUNO_TREE, while its window is open  */
    watch_renew_ms: 20000,  /*  renew a watch this often (ttl / 3 of the agent's answer)  */
    watch_at:       {},     /*  node -> performance.now() of its last watch (renewed ttl/3 later)  */
    discovery:      null,   /*  {pending: {key: true}, configs: {key: config}, failed: [key]}  */
    generation:     0,      /*  of the scenario shown: tags every request  */
    control_seq:    0,      /*  number of the last control sent  */
    run_state:      null,   /*  running | paused | stopped | null (not known): what its actions left  */
    run_state_asked: false, /*  the runs were asked to learn it, and no control said it since  */
    charts_held:    false,  /*  a period went by without a row: the next one starts a gap  */
    charts_rows:    -1,     /*  how many of `rows` the charts hold, in order (-1: not loaded)  */
    cc_watch:       null,   /*  false: the control center has no watch-scenario (older), ask through command-agent  */
    route_id:       "",     /*  the scenario id in the url of the live tab (its subpath)  */
    on_route:       false,  /*  the shell is on this view's route  */
    has_queue:      {},     /*  yuno key -> its service reports a queue: its card has the row  */
    relayout_posted: false, /*  EV_RELAYOUT is on its way  */
    stop_at:        0,      /*  epoch second the control center stops the scenario (its max_run), 0 = none  */
    stop_given_up:  false,  /*  the control center gave up the max_run stop: it is not tried again  */
    run_in_flight:  null,   /*  {id, action, username, started_at}: a run of it in the control center, not ours  */
    series_ui:      {},     /*  chart (rate | queue | cpu) -> its block, series toggle, count, chevron  */
    series_open:    {},     /*  chart -> its series (the uPlot legend) are shown  */
    node_mem_items: {},     /*  node -> its tag of available memory in the status line  */
};

/*  How long a phase of a control run from here waits for its answers.  */
const CONTROL_PHASE_MS = 30000;

let __gclass__ = null;




                    /******************************
                     *      Framework Methods
                     ******************************/




/***************************************************************
 *          Framework Method: Create
 ***************************************************************/
function mt_create(gobj)
{
    let priv = gobj.priv;

    /*
     *  Create children
     */
    priv.gobj_timer = gobj_create_pure_child(gobj_name(gobj), "C_TIMER", {}, gobj);

    /*
     *  CHILD subscription model
     */
    let subscriber = gobj_read_pointer_attr(gobj, "subscriber");
    if(!subscriber) {
        subscriber = gobj_parent(gobj);
    }
    gobj_subscribe_event(gobj, null, {}, subscriber);

    /*  The two transports. Neither is subscribed here: the one the
     *  scenario uses is, while connecting or monitoring (watch_link).  */
    gobj_write_attr(gobj, "link_svc", gobj_find_service("monitor_link", true));
    gobj_write_attr(gobj, "cc_link_svc", gobj_find_service("agent_link", true));
    let config = gobj_find_service("agent_config", true);
    gobj_write_attr(gobj, "config_svc", config);

    let settings = config ? agent_config_get_monitor(config) : {scenario: null, source: "local"};
    priv.hide_disabled = settings.hide_disabled === true;
    if(settings.scenario) {
        let r = validate_scenario(settings.scenario);
        if(r.ok) {
            priv.scenario = r.scenario;
            priv.source = settings.source;
            priv.view_mode = r.scenario.view.mode;
        } else {
            log_warning(`${gobj_short_name(gobj)}: the saved scenario is not valid ` +
                `(${r.error.key} ${r.error.detail}), ignored`);
        }
    }

    reset_model(gobj);

    let $c = createElement2(
        ["div", {class: `${GCLASS_NAME} MONITOR_VIEW view-card`}, []]
    );
    gobj_write_attr(gobj, "$container", $c);
    build_dom(gobj);
}

/***************************************************************
 *          Framework Method: Start
 ***************************************************************/
function mt_start(gobj)
{
    let priv = gobj.priv;

    gobj_start_charts(gobj);
    render_all(gobj);
    watch_visibility(gobj);

    let shell = yui_shell_of(gobj);
    if(shell) {
        gobj_subscribe_event(shell, "EV_LANGUAGE_CHANGED", {}, gobj);
        gobj_subscribe_event(shell, "EV_ROUTE_CHANGED", {}, gobj);
    }

    /*  What the list, the tree and the editor write is what this view
     *  shows; and the answers of the control center's own commands
     *  (save, delete, runs, run) come on the console's link whatever the
     *  scenario's transport, so that one is listened to always.  */
    let config = gobj_read_attr(gobj, "config_svc");
    if(config) {
        gobj_subscribe_event(config, "EV_MONITOR_SCENARIO_CHANGED", {}, gobj);
        gobj_subscribe_event(config, "EV_CC_PERMISSIONS_CHANGED", {}, gobj);
    }
    let cc_link = gobj_read_attr(gobj, "cc_link_svc");
    if(cc_link) {
        gobj_subscribe_event(cc_link, "EV_MT_COMMAND_ANSWER", {}, gobj);
        /*  A run ended, from here or anywhere: the state is read again  */
        gobj_subscribe_event(cc_link, "EV_SCENARIO_RUN_ENDED", {}, gobj);
    }

    /*  A dashboard shows: with a scenario, connect at once.  */
    if(priv.scenario) {
        gobj_send_event(gobj, "EV_CONNECT", {}, gobj);
    }
}

/***************************************************************
 *          Framework Method: Stop
 ***************************************************************/
function mt_stop(gobj)
{
    let priv = gobj.priv;

    /*  Hosted children are retired HERE: gobj_destroy() destroys the
     *  children before mt_destroy.  */
    for(let key of Object.keys(priv.ytrees)) {
        drop_yuno_tree(gobj, key);
    }
    clear_timeout(priv.gobj_timer);
    if(gobj_current_state(gobj) === "ST_MONITORING" && priv.scenario) {
        send_unwatch(gobj);
    }
    let was_direct = priv.watching && priv.watching.place === "direct";
    watch_link(gobj, null);
    if(was_direct) {
        gobj_send_event(gobj_read_attr(gobj, "link_svc"), "EV_DISCONNECT", {}, gobj);
    }
    if(priv.vis_obs) {
        priv.vis_obs.disconnect();
        priv.vis_obs = null;
    }
    let shell = yui_shell_of(gobj);
    if(shell) {
        gobj_unsubscribe_event(shell, "EV_LANGUAGE_CHANGED", {}, gobj);
        gobj_unsubscribe_event(shell, "EV_ROUTE_CHANGED", {}, gobj);
    }
    let config = gobj_read_attr(gobj, "config_svc");
    if(config) {
        gobj_unsubscribe_event(config, "EV_MONITOR_SCENARIO_CHANGED", {}, gobj);
        gobj_unsubscribe_event(config, "EV_CC_PERMISSIONS_CHANGED", {}, gobj);
    }
    let cc_link = gobj_read_attr(gobj, "cc_link_svc");
    if(cc_link) {
        gobj_unsubscribe_event(cc_link, "EV_MT_COMMAND_ANSWER", {}, gobj);
        gobj_unsubscribe_event(cc_link, "EV_SCENARIO_RUN_ENDED", {}, gobj);
    }
    /*  The charts are hosted children: retire them here, not in
     *  mt_destroy (the framework destroys children first).  */
    destroy_charts(gobj);
}

/***************************************************************
 *          Framework Method: Destroy
 ***************************************************************/
function mt_destroy(gobj)
{
    let $c = gobj_read_attr(gobj, "$container");
    if($c && $c.parentNode) {
        $c.parentNode.removeChild($c);
    }
    gobj_write_attr(gobj, "$container", null);
}




                    /***************************
                     *      Local Methods
                     ***************************/




function clear_node($n)
{
    while($n && $n.firstChild) {
        $n.removeChild($n.firstChild);
    }
}

function show($el, on)
{
    if($el) {
        $el.classList.toggle("is-hidden", !on);
    }
}

/***************************************************************
 *  A control: its visible label hides on a phone, the title and
 *  aria-label name it everywhere.
 ***************************************************************/
function tool_button(cls, icon, key, event, gobj, with_label)
{
    let children = [["span", {class: "icon"}, [["i", {class: icon}]]]];
    if(with_label) {
        children.push(["span", {class: "is-hidden-mobile", i18n: /* i18n: C_AGENT_MONITOR_TOOL_I18N_KEYS */ key},
            t(/* i18n: C_AGENT_MONITOR_TOOL_I18N_KEYS */ key)]);
    }
    return createElement2(
        ["button", {class: `${cls} button`, type: "button",
                    title: t(/* i18n: C_AGENT_MONITOR_TOOL_I18N_KEYS */ key),
                    "data-i18n-title": /* i18n: C_AGENT_MONITOR_TOOL_I18N_KEYS */ key,
                    "aria-label": t(/* i18n: C_AGENT_MONITOR_TOOL_I18N_KEYS */ key),
                    "data-i18n-aria-label": /* i18n: C_AGENT_MONITOR_TOOL_I18N_KEYS */ key},
            children,
            {click: () => gobj_send_event(gobj, event, {}, gobj)}]
    );
}

/***************************************************************
 *  The yunos disabled on their node, not drawn (hide_disabled): a
 *  scenario keeps the yunos of every run of a bench, and the ones
 *  of the run that is not going are disabled. A yuno whose state is
 *  not known yet is drawn.
 ***************************************************************/
function is_hidden(gobj, y)
{
    let priv = gobj.priv;
    let m = priv.model[y.key];
    return priv.hide_disabled && !!m && m.run === "disabled";
}

function shown_yunos(gobj)
{
    let priv = gobj.priv;
    return priv.scenario ? priv.scenario.yunos.filter((y) => !is_hidden(gobj, y)) : [];
}

function hidden_keys(gobj)
{
    let priv = gobj.priv;
    return priv.scenario ? priv.scenario.yunos.filter((y) => is_hidden(gobj, y)).map((y) => y.key).join(",") : "";
}

/*  The states read changed which yunos are hidden: laid out again, once,
 *  on the next turn (not in the middle of a paint)  */
function relayout_if_hidden_changed(gobj)
{
    let priv = gobj.priv;
    if(hidden_keys(gobj) !== priv.hidden_keys && !priv.relayout_posted) {
        priv.relayout_posted = true;
        gobj_post_event(gobj, "EV_RELAYOUT", {}, gobj);
    }
}

/*  The button says whether the disabled yunos are hidden  */
function paint_hide_disabled(gobj)
{
    let priv = gobj.priv;
    if(!priv.$hide_disabled) {
        return;
    }
    priv.$hide_disabled.setAttribute("aria-pressed", priv.hide_disabled ? "true" : "false");
    priv.$hide_disabled.classList.toggle("is-info", priv.hide_disabled);
    priv.$hide_disabled.classList.toggle("is-selected", priv.hide_disabled);
}

function tool_select(cls, key, choices, unit, value, event, gobj)
{
    /*  An option's text is a number and a unit: it cannot carry a key,
     *  so relabel_select() writes it again when the language changes.  */
    let $sel = createElement2(
        ["select", {class: cls, "data-unit": unit,
                    title: t(key), "data-i18n-title": key,
                    "aria-label": t(key), "data-i18n-aria-label": key},
            choices.map((v) => ["option", {value: String(v)}, `${v} ${t(unit)}`]),
            {change: (e) => gobj_send_event(gobj, event,
                {value: parseInt(e.target.value, 10)}, gobj)}]
    );
    $sel.value = String(value);
    return $sel;
}

function relabel_select($sel)
{
    let unit = $sel.getAttribute("data-unit") || "";
    for(let $o of $sel.options) {
        $o.textContent = `${$o.value} ${t(unit)}`;
    }
}

/***************************************************************
 *  The static skeleton: toolbar, status line, scenario editor,
 *  empty notice, graph and, beside it, the chart blocks.
 ***************************************************************/
function build_dom(gobj)
{
    let priv = gobj.priv;
    let $c = gobj_read_attr(gobj, "$container");
    let config = gobj_read_attr(gobj, "config_svc");
    let settings = config ? agent_config_get_monitor(config) : {refresh: 2, window: 15};

    priv.$name = createElement2(["span", {class: "MONITOR_NAME has-text-weight-semibold"}, ""]);
    priv.$source = createElement2(["span", {class: "MONITOR_SOURCE tag"}, ""]);
    priv.$state = createElement2(["span", {class: "MONITOR_STATE tag"}, ""]);
    priv.$connect = tool_button("MONITOR_CONNECT is-primary", "yi-plug", "monitor connect",
        "EV_CONNECT", gobj, true);
    priv.$disconnect = tool_button("MONITOR_DISCONNECT", "yi-plug-slash", "monitor disconnect",
        "EV_DISCONNECT", gobj, true);
    priv.$refresh = tool_select("MONITOR_REFRESH", "monitor refresh",
        MONITOR_REFRESH_CHOICES, "unit seconds short", settings.refresh, "EV_SET_REFRESH", gobj);
    priv.$window = tool_select("MONITOR_WINDOW", "monitor window",
        MONITOR_WINDOW_CHOICES, "unit minutes short", settings.window, "EV_SET_WINDOW", gobj);
    priv.$clear = tool_button("MONITOR_CLEAR", "yi-broom", "monitor clear history",
        "EV_CLEAR_HISTORY", gobj, false);
    priv.$hide_disabled = tool_button("MONITOR_HIDE_DISABLED", "yi-eye-slash", "monitor hide disabled",
        "EV_TOGGLE_HIDE_DISABLED", gobj, false);
    paint_hide_disabled(gobj);
    priv.$edit = tool_button("MONITOR_EDIT", "yi-pen", "monitor scenario",
        "EV_EDIT_SCENARIO", gobj, true);
    priv.$new = tool_button("MONITOR_NEW", "yi-plus", "scenario new",
        "EV_NEW_SCENARIO", gobj, false);
    priv.$runs = tool_button("MONITOR_RUNS", "yi-clock-rotate-left", "scenario runs",
        "EV_SHOW_RUNS", gobj, false);
    priv.$delete = tool_button("MONITOR_DELETE is-danger is-outlined", "yi-trash", "scenario delete",
        "EV_DELETE_SCENARIO", gobj, false);
    /*  An <option> is text: it carries its key, and its value stays
     *  explicit, or a translated option would name a mode that is not.  */
    priv.$mode = createElement2(
        ["select", {class: "MONITOR_MODE",
                    title: t("scenario view"), "data-i18n-title": "scenario view",
                    "aria-label": t("scenario view"), "data-i18n-aria-label": "scenario view"},
            [["option", {value: "graph", i18n: "scenario view graph"}, t("scenario view graph")],
             ["option", {value: "cards", i18n: "scenario view cards"}, t("scenario view cards")]],
            {change: (e) => gobj_send_event(gobj, "EV_SET_VIEW_MODE", {mode: e.target.value}, gobj)}]
    );
    priv.$mode.value = priv.view_mode;

    let $toolbar = createElement2(
        ["div", {class: "MONITOR_TOOLBAR"}, [
            ["div", {class: "MONITOR_TITLE"}, [priv.$name, priv.$source, priv.$state]],
            ["div", {class: "MONITOR_TOOLS"}, [
                priv.$connect,
                priv.$disconnect,
                ["div", {class: "select"}, [priv.$mode]],
                ["div", {class: "select"}, [priv.$refresh]],
                ["div", {class: "select"}, [priv.$window]],
                priv.$hide_disabled,
                priv.$clear,
                priv.$edit,
                priv.$new,
                priv.$runs,
                priv.$delete
            ]]
        ]]
    );

    priv.$url = createElement2(["span", {class: "MONITOR_URL"}, [
        ["span", {class: "MONITOR_URL_VIA"}, ""],
        ["span", {class: "MONITOR_URL_WHERE is-family-monospace"}, ""]
    ]]);
    priv.$updated = createElement2(["span", {class: "MONITOR_UPDATED"}, [
        ["span", {i18n: "monitor updated"}, t("monitor updated")],
        ["span", {class: "MONITOR_UPDATED_TIME is-family-monospace"}, ""]
    ]]);
    priv.$updated_time = priv.$updated.querySelector(".MONITOR_UPDATED_TIME");
    priv.$error = createElement2(["span", {class: "MONITOR_ERROR has-text-danger"}, [
        ["span", {class: "MONITOR_ERROR_TEXT"}, ""],
        ["span", {class: "MONITOR_ERROR_DETAIL is-family-monospace"}, ""]
    ]]);
    /*  When the control center stops it (its max_run), while it runs  */
    priv.$stop_at = createElement2(["span", {class: "MONITOR_STOP_AT tag is-warning is-light"}, [
        ["span", {class: "mr-1", i18n: "monitor stops at"}, t("monitor stops at")],
        ["span", {class: "MONITOR_STOP_AT_TIME is-family-monospace"}, ""]
    ]]);
    /*  ... or that it gave that stop up: the scenario runs on  */
    priv.$stop_given_up = createElement2(["span", {class: "MONITOR_STOP_GIVEN_UP tag is-danger is-light is-hidden"}, [
        ["span", {i18n: "monitor stop given up"}, t("monitor stop given up")]
    ]]);
    /*  The memory still available on each node: one per node, not
     *  once per card (every yuno of a node reports the same figure)  */
    priv.$node_mems = createElement2(["span", {class: "MONITOR_NODE_MEMS"}, []]);
    priv.node_mem_items = {};
    let $status = createElement2(
        ["div", {class: "MONITOR_STATUS is-size-7"},
            [priv.$url, priv.$updated, priv.$stop_at, priv.$stop_given_up, priv.$node_mems, priv.$error]]
    );

    /*  Test controls: filled from the scenario's test block.  */
    priv.$test_buttons = createElement2(["div", {class: "MONITOR_TEST_BUTTONS"}, []]);
    priv.$control_details = tool_button("MONITOR_CONTROL_DETAILS", "yi-circle-info",
        "scenario action answers", "EV_SHOW_OUTPUT", gobj, false);
    priv.$control = createElement2(["span", {class: "MONITOR_CONTROL is-size-7"}, [
        ["span", {class: "MONITOR_CONTROL_NAME has-text-weight-semibold"}, ""],
        ["span", {class: "MONITOR_CONTROL_TEXT is-family-monospace"}, ""],
        priv.$control_details
    ]]);
    priv.$test = createElement2(
        ["div", {class: "MONITOR_TEST"}, [
            ["span", {class: "MONITOR_TEST_LABEL tag is-warning is-light", i18n: "scenario actions"},
                t("scenario actions")],
            priv.$test_buttons,
            priv.$control
        ]]
    );

    /*  Scenario editor.  */
    priv.$text = createElement2(
        ["textarea", {class: "MONITOR_SCENARIO_TEXT textarea is-family-monospace is-size-7",
                      rows: 14, spellcheck: "false",
                      title: t("monitor scenario json"), "data-i18n-title": "monitor scenario json",
                      "aria-label": t("monitor scenario json"),
                      "data-i18n-aria-label": "monitor scenario json"}, ""]
    );
    priv.$edit_error = createElement2(["p", {class: "MONITOR_SCENARIO_ERROR has-text-danger is-size-7"}, [
        ["span", {class: "MONITOR_SCENARIO_ERROR_TEXT"}, ""],
        ["span", {class: "MONITOR_SCENARIO_ERROR_DETAIL is-family-monospace"}, ""]
    ]]);
    let $save = createElement2(
        ["button", {class: "MONITOR_SCENARIO_SAVE button is-primary", type: "button",
                    title: t("save"), "data-i18n-title": "save",
                    "aria-label": t("save"), "data-i18n-aria-label": "save"},
            [["span", {class: "icon"}, [["i", {class: "yi-floppy-disk"}]]],
             ["span", {i18n: "save"}, t("save")]],
            {click: () => gobj_send_event(gobj, "EV_SAVE_SCENARIO",
                {text: priv.$text.value}, gobj)}]
    );
    let $cancel = tool_button("MONITOR_SCENARIO_CANCEL", "yi-xmark", "cancel",
        "EV_CANCEL_EDIT", gobj, true);
    priv.$propose = tool_button("MONITOR_PROPOSE_LINKS", "yi-link", "monitor propose links",
        "EV_PROPOSE_LINKS", gobj, true);
    priv.$propose_status = createElement2(["p", {class: "MONITOR_PROPOSE_STATUS is-size-7"}, [
        ["span", {class: "MONITOR_PROPOSE_TEXT"}, ""],
        ["span", {class: "MONITOR_PROPOSE_DETAIL is-family-monospace"}, ""]
    ]]);
    priv.$editor = createElement2(
        ["div", {class: "MONITOR_EDITOR box"}, [
            ["p", {class: "MONITOR_EDITOR_HELP is-size-7 mb-2", i18n: "monitor scenario help"},
                t("monitor scenario help")],
            priv.$text,
            priv.$edit_error,
            priv.$propose_status,
            ["div", {class: "MONITOR_EDITOR_ACTIONS buttons is-right mt-2"}, [priv.$propose, $cancel, $save]]
        ]]
    );

    priv.$empty = createElement2(
        ["div", {class: "MONITOR_EMPTY notification"}, [
            ["p", {i18n: "scenario none watched"}, t("scenario none watched")]
        ]]
    );

    priv.$graph = createElement2(["div", {class: "MONITOR_GRAPH"}, []]);
    priv.$cards = createElement2(["div", {class: "MONITOR_CARDS"}, []]);

    priv.$rate_box = createElement2(["div", {class: "MONITOR_CHART_BODY"}, []]);
    priv.$queue_box = createElement2(["div", {class: "MONITOR_CHART_BODY"}, []]);
    priv.$cpu_box = createElement2(["div", {class: "MONITOR_CHART_BODY"}, []]);
    priv.$mem_box = createElement2(["div", {class: "MONITOR_CHART_BODY"}, []]);
    priv.$disk_box = createElement2(["div", {class: "MONITOR_CHART_BODY"}, []]);
    let $rate_chart = chart_block(gobj, "rate", "MONITOR_CHART_RATE",
        createElement2(["p", {class: "MONITOR_CHART_TITLE", i18n: "monitor messages per second"},
            t("monitor messages per second")]),
        priv.$rate_box);
    /*  The queues: what a test watches -- one that grows is a load the
     *  receiver does not hold. Shown when a yuno of the scenario has one.  */
    priv.$queue_chart = chart_block(gobj, "queue", "MONITOR_CHART_QUEUE",
        createElement2(["p", {class: "MONITOR_CHART_TITLE", i18n: "monitor messages in queue"},
            t("monitor messages in queue")]),
        priv.$queue_box);
    let $cpu_chart = chart_block(gobj, "cpu", "MONITOR_CHART_CPU",
        createElement2(["p", {class: "MONITOR_CHART_TITLE", i18n: "monitor cpu of one core"},
            t("monitor cpu of one core")]),
        priv.$cpu_box);
    let $mem_chart = chart_block(gobj, "mem", "MONITOR_CHART_MEM",
        createElement2(["p", {class: "MONITOR_CHART_TITLE", i18n: "monitor memory rss"},
            t("monitor memory rss")]),
        priv.$mem_box);
    /*  The fullest filesystem of each yuno: a queue on a ramdisk that
     *  fills while /yuneta has room is what killed the simulators.  */
    let $disk_chart = chart_block(gobj, "disk", "MONITOR_CHART_DISK",
        createElement2(["p", {class: "MONITOR_CHART_TITLE", i18n: "monitor disk free fullest"},
            t("monitor disk free fullest")]),
        priv.$disk_box);
    priv.$held = createElement2(
        ["p", {class: "MONITOR_CHARTS_HELD"}, [
            ["span", {class: "MONITOR_CHARTS_HELD_TEXT tag is-warning"}, ""]
        ]]
    );
    priv.$charts = createElement2(
        ["div", {class: "MONITOR_CHARTS"}, [$rate_chart, priv.$queue_chart, $cpu_chart, $mem_chart, $disk_chart]]
    );
    /*  The graph and, beside it, the charts with the note that they are
     *  held: the charts wrap under the graph where they do not fit
     *  (app.css, .MONITOR_LIVE).  */
    priv.$live = createElement2(
        ["div", {class: "MONITOR_LIVE"}, [
            priv.$graph,
            ["div", {class: "MONITOR_SIDE"}, [priv.$held, priv.$charts]]
        ]]
    );

    $c.appendChild($toolbar);
    $c.appendChild($status);
    $c.appendChild(priv.$test);
    $c.appendChild(priv.$editor);
    $c.appendChild(priv.$empty);
    $c.appendChild(priv.$live);
    $c.appendChild(priv.$cards);
}

/***************************************************************
 *  A chart block: its title, the toggle of its series and the
 *  body the chart is drawn in. The series are uPlot's legend --
 *  which yuno each line is, its value under the cursor, and a
 *  click on one hides or shows its line -- COLLAPSED by default
 *  (EV_TOGGLE_SERIES): with a dozen yunos the legend was higher
 *  than the plot.
 ***************************************************************/
function chart_block(gobj, name, cls, $title, $box)
{
    let priv = gobj.priv;
    let $count = createElement2(["span", {class: "MONITOR_SERIES_COUNT tag is-rounded"}, ""]);
    let $chevron = createElement2(["i", {class: "yi-chevron-down"}]);
    let $toggle = createElement2(
        ["button", {class: "MONITOR_SERIES_TOGGLE button", type: "button", "aria-expanded": "false",
                    title: t("monitor series help"), "data-i18n-title": "monitor series help",
                    "aria-label": t("monitor series help"), "data-i18n-aria-label": "monitor series help"},
            [["span", {class: "MONITOR_SERIES_LABEL", i18n: "monitor series"}, t("monitor series")],
             $count,
             ["span", {class: "icon"}, [$chevron]]],
            {click: () => gobj_send_event(gobj, "EV_TOGGLE_SERIES", {chart: name}, gobj)}]
    );
    let $block = createElement2(
        ["div", {class: `MONITOR_CHART ${cls} box`}, [
            ["div", {class: "MONITOR_CHART_HEAD"}, [$title, $toggle]],
            $box
        ]]
    );
    priv.series_ui[name] = {$block: $block, $toggle: $toggle, $count: $count, $chevron: $chevron};
    priv.series_open[name] = false;
    return $block;
}

/***************************************************************
 *  The toggle says whether the series of its chart are shown.
 ***************************************************************/
function paint_series_toggle(gobj, name)
{
    let priv = gobj.priv;
    let ui = priv.series_ui[name];
    let open = !!priv.series_open[name];
    ui.$block.classList.toggle("MONITOR_CHART--series-open", open);
    ui.$toggle.setAttribute("aria-expanded", open ? "true" : "false");
    ui.$chevron.className = open ? "yi-chevron-up" : "yi-chevron-down";
}

/***************************************************************
 *  The live figures of one yuno.
 ***************************************************************/
function new_model()
{
    return {
        run:        "unknown",  /*  yuno_run_state()  */
        cpu:        null,
        cpu_t:      0,          /*  performance.now() of the answer  */
        rx:         null,
        tx:         null,
        queue:      null,
        queue_t:    0,          /*  performance.now() of the queue's reading  */
        res:        resources_of(null),  /*  memory and disk, read with the cpu  */
        data:       null,       /*  the service stats, whole (cards mode)  */
        app_t:      0,
        prev_rx:    null,
        prev_tx:    null,
        errors:     {cpu: null, app: null, queue: null}  /*  {key} or {text} per reading kind  */
    };
}

function reset_model(gobj)
{
    let priv = gobj.priv;
    priv.model = {};
    priv.rows = [];
    priv.charts_rows = -1;
    priv.last_tick = 0;
    if(priv.scenario) {
        for(let y of priv.scenario.yunos) {
            priv.model[y.key] = new_model();
        }
    }
}

/***************************************************************
 *  The charts: one series per yuno, rebuilt with the scenario.
 ***************************************************************/
function destroy_charts(gobj)
{
    let priv = gobj.priv;
    for(let k of ["rate_chart", "cpu_chart", "queue_chart", "mem_chart", "disk_chart"]) {
        let ch = priv[k];
        if(ch) {
            priv[k] = null;
            if(gobj_is_running(ch)) {
                gobj_stop(ch);
            }
            gobj_destroy(ch);
        }
    }
    clear_node(priv.$rate_box);
    clear_node(priv.$cpu_box);
    clear_node(priv.$queue_box);
    clear_node(priv.$mem_box);
    clear_node(priv.$disk_box);
    priv.charts_rows = -1;
}

function gobj_start_charts(gobj)
{
    let priv = gobj.priv;
    destroy_charts(gobj);
    if(!priv.scenario) {
        return;
    }
    /*  Both charts start at zero: a rate or a cpu drawn from its own
     *  minimum turns a flat line into a cliff.  */
    let from_zero = {y: {range: (u, min, max) => [0, max > 0 ? max * 1.1 : 1]}};
    /*  The time axis is always the window chosen, ending at the last
     *  row (chart_x_window): read when uPlot draws, so a change of the
     *  window or a new row moves it. Left to uPlot, a lone point -- a
     *  fresh session -- spanned 2.7 years.  */
    let x_window = {
        time:   true,
        range:  () => chart_x_window(priv.rows, window_seconds(gobj), Date.now() / 1000)
    };
    let make = (name, $box, prefix, yunos, ui, scales) => {
        priv.series_ui[ui].$count.textContent = String(yunos.length);
        let $host = createElement2(["div", {class: "MONITOR_CHART_HOST"}, []]);
        $box.appendChild($host);
        let chart = gobj_create_pure_child(name, "C_YUI_UPLOT", {
            $container: $host,
            width:      600,
            height:     CHART_H,
            scales:     Object.assign({x: x_window}, scales || from_zero)
        }, gobj);
        for(let y of yunos) {
            gobj_send_event(chart, "EV_ADD_SERIE", {id: prefix + y.key,
                label: series_label(priv.scenario, y)}, gobj);
        }
        return chart;
    };
    priv.rate_chart = make("rate_chart", priv.$rate_box, "rate:", priv.scenario.yunos, "rate");
    priv.cpu_chart = make("cpu_chart", priv.$cpu_box, "cpu:", priv.scenario.yunos, "cpu");
    priv.mem_chart = make("mem_chart", priv.$mem_box, "mem:", priv.scenario.yunos, "mem");
    /*  A percent: the whole of it, so a disk filling is seen falling  */
    priv.disk_chart = make("disk_chart", priv.$disk_box, "disk:", priv.scenario.yunos, "disk",
        {y: {range: [0, 100]}});
    /*  A series per yuno that has a queue: known by its readings  */
    let queued = priv.scenario.yunos.filter((y) => queue_elsewhere(y) || priv.has_queue[y.key]);
    show(priv.$queue_chart, queued.length > 0);
    priv.queue_chart = queued.length ? make("queue_chart", priv.$queue_box, "queue:", queued, "queue") : null;
    load_charts(gobj);
}

/*  The window of history chosen, in seconds  */
function window_seconds(gobj)
{
    let config = gobj_read_attr(gobj, "config_svc");
    return (config ? agent_config_get_monitor(config).window : 15) * 60;
}

/*  Only in the graph mode, where the charts are on screen. The rows are
 *  kept in both modes: switching to the graph loads them (ac_set_view_mode),
 *  so it opens on the whole window of history. Fed in the cards mode they
 *  were redrawn, hidden, every period.  */
function load_charts(gobj)
{
    let priv = gobj.priv;
    if(!priv.rows.length || priv.view_mode !== "graph") {
        return;
    }
    priv.charts_rows = priv.rows.length;
    if(priv.rate_chart) {
        gobj_send_event(priv.rate_chart, "EV_LOAD_DATA", priv.rows, gobj);
    }
    if(priv.cpu_chart) {
        gobj_send_event(priv.cpu_chart, "EV_LOAD_DATA", priv.rows, gobj);
    }
    if(priv.queue_chart) {
        gobj_send_event(priv.queue_chart, "EV_LOAD_DATA", priv.rows, gobj);
    }
    if(priv.mem_chart) {
        gobj_send_event(priv.mem_chart, "EV_LOAD_DATA", priv.rows, gobj);
    }
    if(priv.disk_chart) {
        gobj_send_event(priv.disk_chart, "EV_LOAD_DATA", priv.rows, gobj);
    }
}

/*  The rows of one period, to charts that hold all the rows before
 *  them: `added` rows at the end of the history, `dropped` gone from
 *  its front (the window). The whole history went to every chart each
 *  period (EV_LOAD_DATA), to be turned into columns again; only when
 *  the charts do not hold exactly the rows before (they were not loaded:
 *  the cards mode, new charts, a history cleared) does it go again.  */
function feed_charts(gobj, held_before, added, dropped)
{
    let priv = gobj.priv;
    if(!priv.rows.length || priv.view_mode !== "graph") {
        return;
    }
    if(priv.charts_rows !== held_before || held_before <= 0 || dropped > held_before) {
        load_charts(gobj);
        return;
    }
    let kw = {rows: priv.rows.slice(priv.rows.length - added), drop: dropped};
    let failed = false;
    for(let k of ["rate_chart", "cpu_chart", "queue_chart", "mem_chart", "disk_chart"]) {
        if(priv[k] && gobj_send_event(priv[k], "EV_APPEND_DATA", kw, gobj) < 0) {
            failed = true;      /*  Error already logged by the chart  */
        }
    }
    if(failed) {
        priv.charts_rows = -1;
        load_charts(gobj);
        return;
    }
    priv.charts_rows = priv.rows.length;
}

/***************************************************************
 *  The graph: SVG edges under absolutely placed HTML cards.
 ***************************************************************/
function build_graph(gobj)
{
    let priv = gobj.priv;
    clear_node(priv.$graph);
    priv.cards = {};
    priv.edge_labels = [];
    if(!priv.scenario) {
        return;
    }
    let shown = shown_yunos(gobj);
    priv.hidden_keys = hidden_keys(gobj);
    let ids = shown.map((y) => y.key);
    let links = priv.scenario.links.filter((l) => ids.indexOf(l[0]) >= 0 && ids.indexOf(l[1]) >= 0);
    let emitters = only_emitters(ids, links);
    let heights = {};
    for(let id of ids) {
        let missing = (emitters.indexOf(id) >= 0 ? 1 : 0) + (priv.has_queue[id] ? 0 : 1);
        heights[id] = CARD_H - missing * CARD_ROW_H;
        if(priv.scenario.yunos.find((y) => y.key === id && y.switch)) {
            heights[id] += SWITCH_ROW_EXTRA;
        }
    }
    let g = layout_graph(ids, links, {card_w: CARD_W, card_h: CARD_H, heights: heights});

    let $canvas = createElement2(["div", {class: "MONITOR_GRAPH_CANVAS",
        style: `width:${g.width}px; height:${g.height}px;`}, [], {
            click: (ev) => {
                /*  A switch is its own control, not a focus of its card  */
                if(ev.target.closest(".MONITOR_NODE_SWITCH")) {
                    return;
                }
                let $node = ev.target.closest(".MONITOR_NODE");
                gobj_send_event(gobj, "EV_FOCUS_YUNO", {key: $node ? $node.dataset.key : ""}, gobj);
            },
            keydown: (ev) => {
                if(ev.target.closest(".MONITOR_NODE_SWITCH")) {
                    return;
                }
                let $node = ev.target.closest(".MONITOR_NODE");
                if(ev.key === "Escape") {
                    gobj_send_event(gobj, "EV_FOCUS_YUNO", {key: ""}, gobj);
                } else if($node && (ev.key === "Enter" || ev.key === " ")) {
                    ev.preventDefault();
                    gobj_send_event(gobj, "EV_FOCUS_YUNO", {key: $node.dataset.key}, gobj);
                }
            }
        }]);

    let svg = document.createElementNS(SVG_NS, "svg");
    svg.setAttribute("class", "MONITOR_EDGES");
    svg.setAttribute("width", String(g.width));
    svg.setAttribute("height", String(g.height));
    let marker_id = `monitor-arrow-${gobj_name(gobj)}`.replace(/[^\w-]/g, "_");
    let defs = document.createElementNS(SVG_NS, "defs");
    let marker = document.createElementNS(SVG_NS, "marker");
    marker.setAttribute("id", marker_id);
    marker.setAttribute("viewBox", "0 0 10 10");
    marker.setAttribute("refX", "10");
    marker.setAttribute("refY", "5");
    marker.setAttribute("markerWidth", "8");
    marker.setAttribute("markerHeight", "8");
    marker.setAttribute("orient", "auto-start-reverse");
    let tip = document.createElementNS(SVG_NS, "path");
    tip.setAttribute("d", "M0,0 L10,5 L0,10 z");
    tip.setAttribute("class", "MONITOR_EDGE_TIP");
    marker.appendChild(tip);
    defs.appendChild(marker);
    let marker_on = marker.cloneNode(true);
    marker_on.setAttribute("id", `${marker_id}-on`);
    marker_on.firstChild.setAttribute("class", "MONITOR_EDGE_TIP MONITOR_EDGE_TIP--linked");
    defs.appendChild(marker_on);
    svg.appendChild(defs);
    priv.marker_id = marker_id;

    for(let e of g.edges) {
        let path = document.createElementNS(SVG_NS, "path");
        path.setAttribute("class", "MONITOR_EDGE");
        path.setAttribute("d", e.d);
        path.setAttribute("marker-end", `url(#${marker_id})`);
        svg.appendChild(path);
        /*  The rate at the START of the edge, beside the card it leaves:
         *  in the middle of a bundle of edges nobody could tell whose it was  */
        let text = document.createElementNS(SVG_NS, "text");
        text.setAttribute("class", "MONITOR_EDGE_LABEL");
        text.setAttribute("x", String(e.sx + EDGE_LABEL_GAP));
        text.setAttribute("y", String(e.back ? e.sy + 14 : e.sy - EDGE_LABEL_GAP));
        text.setAttribute("text-anchor", "start");
        svg.appendChild(text);
        priv.edge_labels.push({from: e.from, to: e.to, $text: text, $path: path});
    }
    $canvas.appendChild(svg);

    for(let y of shown) {
        let pos = g.nodes[y.key];
        let $dot = createElement2(["span", {class: "MONITOR_NODE_STATE"}, ""]);
        let $cpu = createElement2(["span", {class: "MONITOR_NODE_CPU_VALUE is-family-monospace"}, ""]);
        let $bar = createElement2(["span", {class: "MONITOR_NODE_CPU_FILL"}, ""]);
        let $rx = createElement2(["span", {class: "MONITOR_NODE_RX_VALUE is-family-monospace"}, ""]);
        let $tx = createElement2(["span", {class: "MONITOR_NODE_TX_VALUE is-family-monospace"}, ""]);
        let $q = createElement2(["span", {class: "MONITOR_NODE_QUEUE_VALUE is-family-monospace"}, ""]);
        let $mem = createElement2(["span", {class: "MONITOR_NODE_MEM_VALUE is-family-monospace"}, ""]);
        let $disk = createElement2(["span", {class: "MONITOR_NODE_DISK_VALUE is-family-monospace"}, ""]);
        let $disk_free = createElement2(["span", {class: "MONITOR_NODE_DISK_FREE", i18n: "monitor free"},
            t("monitor free")]);
        let $disk_row = createElement2(["div", {class: "MONITOR_NODE_ROW MONITOR_NODE_DISK"}, [
            ["span", {class: "MONITOR_NODE_KEY", i18n: "monitor disk"}, t("monitor disk")],
            $disk,
            $disk_free
        ]]);
        let $qrow = createElement2(["div", {class: "MONITOR_NODE_ROW MONITOR_NODE_QUEUE"}, [
            ["span", {class: "MONITOR_NODE_KEY", i18n: "monitor queue"}, t("monitor queue")],
            $q
        ]]);
        let $err = createElement2(["div", {class: "MONITOR_NODE_ERROR has-text-danger"}, ""]);
        let $paused = createElement2(["span", {class: "MONITOR_NODE_PAUSED tag is-warning is-light is-hidden",
            i18n: "monitor readings paused"}, t("monitor readings paused")]);
        let $switch = y.switch ? createElement2(
            ["button", {class: "MONITOR_NODE_SWITCH", type: "button", role: "switch",
                        "aria-checked": "false", disabled: "disabled",
                        title: t("monitor switch"), "data-i18n-title": "monitor switch",
                        "aria-label": t("monitor switch"), "data-i18n-aria-label": "monitor switch"}, [
                ["span", {class: "MONITOR_NODE_SWITCH_THUMB"}, ""]
            ], {click: () => gobj_send_event(gobj, "EV_SWITCH_YUNO", {key: y.key}, gobj)}]
        ) : null;
        let $where = createElement2(
            ["div", {class: "MONITOR_NODE_WHERE" + (y.node || $switch ? "" : " is-hidden")}, [
                ["span", {class: "MONITOR_NODE_WHERE_NAME is-family-monospace", title: y.node || ""},
                    node_label(priv.scenario, y.node)],
                $paused,
                $switch
            ].filter(Boolean)]
        );
        /*  Nothing reaches a yuno that only emits: no input row  */
        let emits_only = emitters.indexOf(y.key) >= 0;
        let $rx_row = emits_only ? null : createElement2(
            ["div", {class: "MONITOR_NODE_ROW MONITOR_NODE_RX"}, [
                ["span", {class: "MONITOR_NODE_KEY", i18n: "monitor in"}, t("monitor in")],
                $rx
            ]]
        );
        let $card = createElement2(
            ["div", {class: "MONITOR_NODE card" + (emits_only ? " MONITOR_NODE_EMITTER" : ""),
                     "data-key": y.key, role: "button", tabindex: "0", "aria-pressed": "false",
                     title: t("monitor focus yuno"), "data-i18n-title": "monitor focus yuno",
                     "aria-label": t("monitor focus yuno"), "data-i18n-aria-label": "monitor focus yuno",
                     style: `left:${pos.x}px; top:${pos.y}px; width:${CARD_W}px; height:${pos.h}px;`}, [
                ["div", {class: "MONITOR_NODE_HEAD"}, [
                    $dot,
                    ["span", {class: "MONITOR_NODE_LABEL has-text-weight-bold"}, y.label],
                    ["span", {class: "MONITOR_NODE_ID is-family-monospace"}, y.id]
                ]],
                $where,
                ["div", {class: "MONITOR_NODE_ROW MONITOR_NODE_CPU"}, [
                    ["span", {class: "MONITOR_NODE_KEY", i18n: "monitor cpu"}, t("monitor cpu")],
                    ["span", {class: "MONITOR_NODE_CPU_BAR"}, [$bar]],
                    $cpu
                ]],
                ["div", {class: "MONITOR_NODE_ROW MONITOR_NODE_MEM",
                         title: t("monitor mem help"), "data-i18n-title": "monitor mem help"}, [
                    ["span", {class: "MONITOR_NODE_KEY", i18n: "monitor mem"}, t("monitor mem")],
                    $mem
                ]],
                $disk_row,
                $rx_row,
                ["div", {class: "MONITOR_NODE_ROW MONITOR_NODE_TX"}, [
                    ["span", {class: "MONITOR_NODE_KEY", i18n: "monitor out"}, t("monitor out")],
                    $tx
                ]],
                $qrow,
                $err
            ].filter(Boolean)]
        );
        $canvas.appendChild($card);
        priv.cards[y.key] = {$card, $dot, $cpu, $bar, $rx, $tx, $q, $qrow, $err, $where, $paused,
                             $mem, $disk, $disk_free, $disk_row, $switch};
    }
    priv.$graph.appendChild($canvas);
    priv.$canvas = $canvas;
    priv.$edges = svg;
    if(priv.focus && !priv.cards[priv.focus]) {
        priv.focus = "";
    }
    apply_focus(gobj);
}

/***************************************************************
 *  The yunos linked to `key`, either way.
 ***************************************************************/
function linked_to(scenario, key)
{
    let out = {};
    for(let [from, to] of (scenario && key ? scenario.links : [])) {
        if(from === key) {
            out[to] = true;
        } else if(to === key) {
            out[from] = true;
        }
    }
    return out;
}

/***************************************************************
 *  The classes of a card for the focus (paint_card rewrites the rest).
 ***************************************************************/
function mark_focus(gobj, id, $card)
{
    let priv = gobj.priv;
    let on = !!priv.focus && priv.focus === id;
    $card.classList.toggle("MONITOR_NODE--focus", on);
    $card.classList.toggle("MONITOR_NODE--linked", !!linked_to(priv.scenario, priv.focus)[id]);
    $card.setAttribute("aria-pressed", on ? "true" : "false");
}

/***************************************************************
 *  Highlight the focused card, the cards linked to it and their
 *  links; a linked edge is drawn last, over the others.
 ***************************************************************/
function apply_focus(gobj)
{
    let priv = gobj.priv;
    if(!priv.$canvas) {
        return;
    }
    priv.$canvas.classList.toggle("MONITOR_GRAPH_CANVAS--focus", !!priv.focus);
    for(let id of Object.keys(priv.cards)) {
        mark_focus(gobj, id, priv.cards[id].$card);
    }
    for(let el of priv.edge_labels) {
        let on = !!priv.focus && (el.from === priv.focus || el.to === priv.focus);
        el.$path.classList.toggle("MONITOR_EDGE--linked", on);
        el.$text.classList.toggle("MONITOR_EDGE_LABEL--linked", on);
        el.$path.setAttribute("marker-end", `url(#${priv.marker_id}${on ? "-on" : ""})`);
        if(on) {
            priv.$edges.appendChild(el.$path);
            priv.$edges.appendChild(el.$text);
        }
    }
}

/***************************************************************
 *  The memory and the disk rows of a card. A yuno older than
 *  7.28.4 sends neither: "–", and no colour (no figure is no alarm).
 *  The disk's title is where it is: a path of the yuno on its
 *  fullest filesystem, and the size of that filesystem.
 ***************************************************************/
function paint_resources(c, res)
{
    c.$mem.textContent = fmt_mem_kb(res.mem_rss_kb);
    let has_disk = typeof res.disk_pct === "number";
    c.$disk.textContent = has_disk ? `${res.disk_pct} %` : "–";
    show(c.$disk_free, has_disk);
    let level = free_level(res.disk_pct);
    c.$disk_row.className = `MONITOR_NODE_ROW MONITOR_NODE_DISK MONITOR_FREE--${level}`;
    let where = [res.disk_path, typeof res.disk_gb === "number" ? `${res.disk_gb} GB` : ""]
        .filter(Boolean).join(" · ");
    if(where) {
        c.$disk_row.setAttribute("title", where);
    } else {
        c.$disk_row.removeAttribute("title");
    }
}

/***************************************************************
 *  The memory still available on each node of the scenario, in the
 *  status line: one tag per node that reported it (every yuno of a
 *  node reports the same figure: the freshest is taken), warning
 *  under 20 %, danger under 10 %.
 ***************************************************************/
function paint_node_mems(gobj)
{
    let priv = gobj.priv;
    let per_node = {};
    let order = [];
    for(let y of (priv.scenario ? priv.scenario.yunos : [])) {
        let m = priv.model[y.key];
        let node = y.node || "";
        if(!m || typeof m.res.node_mem_pct !== "number") {
            continue;
        }
        if(!per_node[node]) {
            order.push(node);
        }
        if(!per_node[node] || m.cpu_t > per_node[node].t) {
            per_node[node] = {t: m.cpu_t, pct: m.res.node_mem_pct, total: m.res.node_mem_total_mb};
        }
    }
    for(let node of Object.keys(priv.node_mem_items)) {
        if(!per_node[node]) {
            let $gone = priv.node_mem_items[node].$item;
            if($gone.parentNode) {
                $gone.parentNode.removeChild($gone);
            }
            delete priv.node_mem_items[node];
        }
    }
    for(let node of order) {
        let it = priv.node_mem_items[node];
        if(!it) {
            let $value = createElement2(["span", {class: "MONITOR_NODE_MEM_PCT is-family-monospace"}, ""]);
            let $total = createElement2(["span", {class: "MONITOR_NODE_MEM_TOTAL is-family-monospace"}, ""]);
            let $item = createElement2(
                ["span", {class: "MONITOR_NODE_MEM tag",
                          title: t("monitor node memory help"), "data-i18n-title": "monitor node memory help"}, [
                    ["span", {class: "MONITOR_NODE_MEM_NAME has-text-weight-semibold",
                              title: node || scenario_host(priv.scenario)},
                        node ? node_label(priv.scenario, node) : scenario_host(priv.scenario)],
                    ["span", {class: "MONITOR_NODE_MEM_KEY", i18n: "monitor node memory"}, t("monitor node memory")],
                    $value,
                    $total
                ]]
            );
            priv.$node_mems.appendChild($item);
            it = priv.node_mem_items[node] = {$item: $item, $value: $value, $total: $total};
        }
        let v = per_node[node];
        it.$value.textContent = `${v.pct} %`;
        it.$total.textContent = typeof v.total === "number" ? `${(v.total / 1024).toFixed(1)} GB` : "";
        let level = free_level(v.pct);
        it.$item.className = "MONITOR_NODE_MEM tag" +
            (level === "critical" ? " is-danger" : (level === "low" ? " is-warning" : ""));
    }
    show(priv.$node_mems, order.length > 0);
}

/*  The host of a direct scenario, for a node with no name.  */
function scenario_host(scenario)
{
    try {
        return new URL(scenario.agent_url).hostname;
    } catch(e) {
        return "";
    }
}

/***************************************************************
 *  Paint one card (and the labels of its outgoing edges) from its
 *  model. Text only: the card is never rebuilt, so nothing flickers.
 ***************************************************************/
function paint_card(gobj, id)
{
    let priv = gobj.priv;
    paint_stats_card(gobj, id);
    let c = priv.cards[id];
    let m = priv.model[id];
    if(!c || !m) {
        return;
    }
    let level = cpu_level(m.cpu);
    c.$card.className = `MONITOR_NODE card MONITOR_NODE--cpu-${level} MONITOR_NODE--${m.run}`;
    mark_focus(gobj, id, c.$card);
    let state_key = `monitor yuno ${m.run}`;
    let state_text = t(/* i18n: C_AGENT_MONITOR_STATE_I18N_KEYS */ state_key);
    c.$dot.className = `MONITOR_NODE_STATE MONITOR_NODE_STATE--${m.run}`;
    c.$dot.setAttribute("title", state_text);
    c.$dot.setAttribute("data-i18n-title", /* i18n: C_AGENT_MONITOR_STATE_I18N_KEYS */ state_key);
    c.$dot.setAttribute("aria-label", state_text);
    c.$dot.setAttribute("data-i18n-aria-label", /* i18n: C_AGENT_MONITOR_STATE_I18N_KEYS */ state_key);
    c.$dot.setAttribute("role", "img");

    /*  A paused yuno keeps its last figures here too: they are not live.  */
    let y = priv.scenario ? priv.scenario.yunos.find((x) => x.key === id) : null;
    let live = !y || is_live(gobj, y);
    show(c.$paused, !live);
    show(c.$where, !!(y && (y.node || y.switch)) || !live);
    paint_switch(gobj, id);

    c.$cpu.textContent = typeof m.cpu === "number" ? `${m.cpu} %` : "–";
    c.$bar.style.width = `${typeof m.cpu === "number" ? Math.max(0, Math.min(100, m.cpu)) : 0}%`;
    c.$rx.textContent = fmt_rate(m.rx);
    c.$tx.textContent = fmt_rate(m.tx);
    paint_resources(c, m.res);
    let has_queue = typeof m.queue === "number";
    show(c.$qrow, has_queue);
    /*  A queue that holds messages is what a test watches  */
    c.$qrow.classList.toggle("MONITOR_NODE_QUEUE--busy", has_queue && m.queue > 0);
    /*  A gate's queue_service always has a queue row, read or not yet  */
    let sized = has_queue || queue_elsewhere(y);
    if(sized !== !!priv.has_queue[id]) {
        /*  The card was sized for the other: laid out again, once, on the
         *  next turn (not in the middle of a paint)  */
        priv.has_queue[id] = sized;
        if(!priv.relayout_posted) {
            priv.relayout_posted = true;
            gobj_post_event(gobj, "EV_RELAYOUT", {}, gobj);
        }
    }
    c.$q.textContent = typeof m.queue === "number" ? String(m.queue) : "";
    let err = m.errors.cpu || m.errors.app || m.errors.queue;
    if(err && err.key) {
        c.$err.setAttribute("data-i18n", err.key);
        c.$err.textContent = t(err.key);
    } else {
        c.$err.removeAttribute("data-i18n");
        c.$err.textContent = (err && err.text) || "";
    }

    for(let el of priv.edge_labels) {
        if(el.from === id || el.to === id) {
            let src = priv.model[el.from];
            let dst = priv.model[el.to];
            let v = (src && typeof src.tx === "number") ? src.tx
                  : (dst && typeof dst.rx === "number") ? dst.rx : null;
            el.$text.textContent = v === null ? "" : `${fmt_rate(v)}/s`;
        }
    }
}

/***************************************************************
 *  The switch of a card: ON while the yuno moves messages; enabled
 *  when the control a click would send (off when on, on when off)
 *  fits now -- its title says what a click does, or why not.
 ***************************************************************/
function switch_control(gobj, y)
{
    return switch_is_on(y, gobj.priv.model[y.key]) ? "off" : "on";
}

function paint_switch(gobj, id)
{
    let priv = gobj.priv;
    let c = priv.cards[id];
    let y = priv.scenario ? priv.scenario.yunos.find((x) => x.key === id) : null;
    if(!c || !c.$switch || !y) {
        return;
    }
    let on = switch_is_on(y, priv.model[id]);
    let control = on ? "off" : "on";
    let busy = !!(priv.control && priv.control.running && priv.control.key === id);
    let why = control_refusal(gobj, control);
    c.$switch.setAttribute("aria-checked", on ? "true" : "false");
    c.$switch.classList.toggle("MONITOR_NODE_SWITCH--on", on);
    c.$switch.classList.toggle("MONITOR_NODE_SWITCH--busy", busy);
    c.$switch.setAttribute("aria-busy", busy ? "true" : "false");
    c.$switch.disabled = !!why;
    if(why) {
        let why_key = `monitor control refused ${why}`;
        c.$switch.setAttribute("data-i18n-title", /* i18n: C_AGENT_MONITOR_REFUSED_I18N_KEYS */ why_key);
        c.$switch.setAttribute("title", t(/* i18n: C_AGENT_MONITOR_REFUSED_I18N_KEYS */ why_key));
    } else {
        let help_key = `monitor switch ${control} help`;
        c.$switch.setAttribute("data-i18n-title", /* i18n: C_AGENT_MONITOR_SWITCH_HELP_I18N_KEYS */ help_key);
        c.$switch.setAttribute("title", t(/* i18n: C_AGENT_MONITOR_SWITCH_HELP_I18N_KEYS */ help_key));
    }
}

function paint_all_cards(gobj)
{
    for(let id of Object.keys(gobj.priv.model)) {
        paint_card(gobj, id);
    }
}

/***************************************************************
 *  The two times of the status line: when the last reading came,
 *  and when the run stops by itself.
 ***************************************************************/
function paint_times(gobj)
{
    let priv = gobj.priv;
    let has = !!priv.scenario;
    show(priv.$updated, priv.last_update > 0);
    priv.$updated_time.textContent = priv.last_update
        ? clock_formatter(i18next.language).format(new Date(priv.last_update)) : "";
    let stops = has && priv.stop_at > 0 && (priv.run_state === "running" || priv.run_state === "paused");
    show(priv.$stop_at, stops);
    if(stops) {
        let when = new Date(priv.stop_at * 1000);
        /*  A stop of another day says the day too  */
        priv.$stop_at.querySelector(".MONITOR_STOP_AT_TIME").textContent =
            (when.toDateString() === new Date().toDateString())
                ? clock_formatter(i18next.language).format(when)
                : fmt_date_time(when, i18next.language);
    }
}

/***************************************************************
 *  What ONE reading changes of the status line: the time of the
 *  last reading and, with a cpu reading (it brings the resources),
 *  the memory of the nodes. The card of the yuno is paint_card()'s.
 *
 *  A reading used to end in render_status(), which writes the whole
 *  status line and the tools and the switch of EVERY card: with N
 *  yunos, two or three readings of each per period, N times N
 *  repaints of things no reading changes. What a reading does not
 *  change is painted where it changes: the state of the session, the
 *  scenario, the permissions, a control, the view mode, the language.
 ***************************************************************/
function paint_reading_status(gobj, kind)
{
    paint_times(gobj);
    if(kind === "cpu") {
        paint_node_mems(gobj);
    }
}

/***************************************************************
 *  Toolbar, status line and what is shown for the current state.
 ***************************************************************/
function render_status(gobj)
{
    let priv = gobj.priv;
    let st = gobj_current_state(gobj);
    let state_key = st === "ST_MONITORING" ? "monitor monitoring"
                  : st === "ST_CONNECTING" ? "monitor connecting" : "monitor disconnected";
    /*  Disconnected is a plain tag: a bare `is-light` is Bulma's colour
     *  LIGHT, near white in both themes, and pale text on it in dark.  */
    let state_cls = st === "ST_MONITORING" ? " is-success"
                  : st === "ST_CONNECTING" ? " is-warning" : "";
    priv.$state.className = `MONITOR_STATE tag${state_cls}`;
    priv.$state.setAttribute("data-i18n", state_key);
    priv.$state.textContent = t(state_key);

    let has = !!priv.scenario;
    if(has) {
        priv.$name.removeAttribute("data-i18n");
        priv.$name.textContent = priv.scenario.id;
        priv.$name.setAttribute("title", priv.scenario.description || priv.scenario.id);
    } else {
        priv.$name.setAttribute("data-i18n", "scenario");
        priv.$name.textContent = t("scenario");
        priv.$name.removeAttribute("title");
    }
    let source_key = `scenario source ${priv.source}`;
    priv.$source.setAttribute("data-i18n", /* i18n: C_AGENT_MONITOR_SOURCE_I18N_KEYS */ source_key);
    priv.$source.textContent = t(/* i18n: C_AGENT_MONITOR_SOURCE_I18N_KEYS */ source_key);
    show(priv.$source, has);
    let saved = has && priv.source === "saved";
    let writes = may(gobj, "write-scenarios");
    show(priv.$runs, saved);
    show(priv.$delete, saved && writes);
    show(priv.$edit, writes);
    show(priv.$new, writes || may(gobj, "command-agent"));
    priv.$mode.value = priv.view_mode;
    let $via = priv.$url.querySelector(".MONITOR_URL_VIA");
    let $where = priv.$url.querySelector(".MONITOR_URL_WHERE");
    if(has && priv.scenario.place === "control_center") {
        $via.setAttribute("data-i18n", "monitor via control center");
        $via.textContent = t("monitor via control center");
        let nodes = scenario_nodes(priv.scenario);
        $where.textContent = nodes.map((n) => node_label(priv.scenario, n)).join(", ");
        $where.setAttribute("title", nodes.join(", "));
    } else {
        $via.removeAttribute("data-i18n");
        $via.textContent = "";
        $where.textContent = has ? priv.scenario.agent_url : "";
        $where.removeAttribute("title");
    }
    priv.$propose.disabled = st !== "ST_MONITORING";

    show(priv.$connect, has && st === "ST_DISCONNECTED");
    show(priv.$disconnect, st !== "ST_DISCONNECTED");
    paint_times(gobj);
    show(priv.$stop_given_up,
        has && priv.stop_given_up && (priv.run_state === "running" || priv.run_state === "paused"));

    let $et = priv.$error.querySelector(".MONITOR_ERROR_TEXT");
    let $ed = priv.$error.querySelector(".MONITOR_ERROR_DETAIL");
    if(priv.error) {
        $et.setAttribute("data-i18n", /* i18n: C_AGENT_MONITOR_ERROR_I18N_KEYS */ priv.error.key);
        $et.textContent = t(/* i18n: C_AGENT_MONITOR_ERROR_I18N_KEYS */ priv.error.key);
        $ed.textContent = priv.error.detail ? ` ${priv.error.detail}` : "";
    } else {
        $et.removeAttribute("data-i18n");
        $et.textContent = "";
        $ed.textContent = "";
    }
    show(priv.$error, !!priv.error);

    render_control(gobj);
    paint_node_mems(gobj);
    for(let key of Object.keys(priv.stats_cards)) {
        paint_card_tools(gobj, key);
    }
    show(priv.$editor, priv.editing);
    show(priv.$empty, !has && !priv.editing);
    let cards = priv.view_mode === "cards";
    show(priv.$live, has && !cards);
    show(priv.$graph, has && !cards);
    show(priv.$charts, has && !cards);
    show(priv.$cards, has && cards);
    let held = has && !cards && !charts_follow(priv.scenario, priv.run_state);
    let $ht = priv.$held.querySelector(".MONITOR_CHARTS_HELD_TEXT");
    if(held) {
        let held_key = `monitor charts held ${priv.run_state}`;
        $ht.setAttribute("data-i18n", /* i18n: C_AGENT_MONITOR_HELD_I18N_KEYS */ held_key);
        $ht.textContent = t(/* i18n: C_AGENT_MONITOR_HELD_I18N_KEYS */ held_key);
    } else {
        $ht.removeAttribute("data-i18n");
        $ht.textContent = "";
    }
    show(priv.$held, held);
}

/***************************************************************
 *  May the user do this here? What the control center said of the
 *  session (`my-permissions`, kept by C_AGENT_CONFIG), for the saved
 *  scenario shown. A control the user may not use is not offered: it
 *  would only be refused.
 ***************************************************************/
function may(gobj, permission)
{
    let priv = gobj.priv;
    let id = (priv.scenario && priv.source === "saved") ? priv.scenario.id : "";
    return agent_config_may(gobj_read_attr(gobj, "config_svc"), permission, id);
}

/*  The controls run by the control center ask `run-scenarios`; run from
 *  here they are commands to the agents.  */
function may_run(gobj)
{
    return run_by_control_center(gobj) ? may(gobj, "run-scenarios") : may(gobj, "command-agent");
}

/***************************************************************
 *  One button per control the scenario's test declares.
 ***************************************************************/
function build_test_controls(gobj)
{
    let priv = gobj.priv;
    clear_node(priv.$test_buttons);
    priv.control_buttons = {};
    if(!may_run(gobj)) {
        return;
    }
    for(let control of scenario_controls(priv.scenario)) {
        /*  The control's key, built from its name: every place that reads
         *  it names the list that publishes it  */
        let key = `monitor ${control}`;
        let label = t(/* i18n: C_AGENT_MONITOR_I18N_KEYS */ key);
        let help_key = `monitor ${control} help`;
        let help = t(/* i18n: C_AGENT_MONITOR_HELP_I18N_KEYS */ help_key);
        let danger = DANGEROUS_CONTROLS.indexOf(control) >= 0;
        let $btn = createElement2(
            ["button", {class: `MONITOR_TEST_${control.toUpperCase()} button` +
                               (danger ? " is-danger is-outlined" : ""),
                        type: "button",
                        title: help, "data-i18n-title": /* i18n: C_AGENT_MONITOR_HELP_I18N_KEYS */ help_key,
                        "aria-label": help, "data-i18n-aria-label": /* i18n: C_AGENT_MONITOR_HELP_I18N_KEYS */ help_key},
                [
                    ["span", {class: "icon"}, [["i", {class: CONTROL_ICONS[control]}]]],
                    ["span", {class: "is-hidden-mobile", i18n: /* i18n: C_AGENT_MONITOR_I18N_KEYS */ key}, label]
                ],
                {click: () => gobj_send_event(gobj, "EV_TEST_CONTROL", {control: control}, gobj)}]
        );
        priv.$test_buttons.appendChild($btn);
        priv.control_buttons[control] = $btn;
    }
}

/***************************************************************
 *  Why a control cannot be used now, or null when it can: the user
 *  may not run it ("denied": the buttons are not even built, but the
 *  switch of a card stays, because it also SHOWS the yuno on or off),
 *  out of session ("offline"), a control of this view running
 *  ("busy"), a run of the scenario in flight in the control center
 *  ("in_flight"), the state being read ("reading"), or the state that
 *  refuses it.
 ***************************************************************/
function control_refusal(gobj, control)
{
    let priv = gobj.priv;
    if(!may_run(gobj)) {
        return "denied";
    }
    if(gobj_current_state(gobj) !== "ST_MONITORING") {
        return "offline";
    }
    if(priv.control && priv.control.running) {
        return "busy";
    }
    if(priv.run_in_flight) {
        return "in_flight";
    }
    if(priv.run_state === null && priv.run_state_asked) {
        return "reading";
    }
    return control_refused_by(control, priv.run_state);
}

function render_control(gobj)
{
    let priv = gobj.priv;
    let c = priv.control;
    /*  A disabled button's title says why; its aria-label says what it
     *  does, enabled or not.  */
    for(let control of Object.keys(priv.control_buttons)) {
        let $btn = priv.control_buttons[control];
        let why = control_refusal(gobj, control);
        $btn.disabled = !!why;
        if(why) {
            let why_key = `monitor control refused ${why}`;
            $btn.setAttribute("data-i18n-title", /* i18n: C_AGENT_MONITOR_REFUSED_I18N_KEYS */ why_key);
            $btn.setAttribute("title", t(/* i18n: C_AGENT_MONITOR_REFUSED_I18N_KEYS */ why_key));
        } else {
            let help_key = `monitor ${control} help`;
            $btn.setAttribute("data-i18n-title", /* i18n: C_AGENT_MONITOR_HELP_I18N_KEYS */ help_key);
            $btn.setAttribute("title", t(/* i18n: C_AGENT_MONITOR_HELP_I18N_KEYS */ help_key));
        }
    }
    for(let id of Object.keys(priv.cards)) {
        paint_switch(gobj, id);
    }
    let $name = priv.$control.querySelector(".MONITOR_CONTROL_NAME");
    let $text = priv.$control.querySelector(".MONITOR_CONTROL_TEXT");
    if(c) {
        let key = `monitor ${c.control}`;
        if(c.key) {
            $name.setAttribute("data-i18n", /* i18n: C_AGENT_MONITOR_SWITCH_I18N_KEYS */ key);
            $name.textContent = t(/* i18n: C_AGENT_MONITOR_SWITCH_I18N_KEYS */ key);
        } else {
            $name.setAttribute("data-i18n", /* i18n: C_AGENT_MONITOR_I18N_KEYS */ key);
            $name.textContent = t(/* i18n: C_AGENT_MONITOR_I18N_KEYS */ key);
        }
        if(c.not_sent) {
            $text.setAttribute("data-i18n", "monitor control not sent");
            $text.textContent = t("monitor control not sent");
        } else if(c.running) {
            $text.setAttribute("data-i18n", "scenario run in flight");
            $text.textContent = t("scenario run in flight");
        } else if(c.text_key) {
            $text.setAttribute("data-i18n", c.text_key);
            $text.textContent = t(c.text_key);
        } else {
            $text.removeAttribute("data-i18n");
            $text.textContent = c.text || "";
        }
    } else {
        $name.removeAttribute("data-i18n");
        $name.textContent = "";
        $text.textContent = "";
    }
    priv.$control.classList.toggle("has-text-danger", !!(c && !c.ok));
    show(priv.$control, !!c);
    show(priv.$control_details, !!(c && c.outputs && c.outputs.length));
    show(priv.$test, Object.keys(priv.control_buttons).length > 0);
}

function render_all(gobj)
{
    build_test_controls(gobj);
    build_graph(gobj);
    build_cards(gobj);
    paint_all_cards(gobj);
    render_status(gobj);
}

function set_error(gobj, key, detail, from_reading)
{
    gobj.priv.error = key ? {key: key, detail: detail || "", reading: !!from_reading} : null;
    render_status(gobj);
}

/***************************************************************
 *  The control center answered that it does not keep `scenario_id`,
 *  and the view shows it as one of its scenarios: deleted there, or
 *  never there (the browser keeps the last scenario opened, and a
 *  control center moved to another machine does not have it). It
 *  stays on the view as what it is now, a copy in this browser, and
 *  the view says so: saving it puts it back in the control center.
 *  FALSE if the scenario shown is not that one.
 ***************************************************************/
function scenario_not_in_control_center(gobj, scenario_id)
{
    let priv = gobj.priv;
    if(!priv.scenario || priv.source !== "saved" || priv.scenario.id !== scenario_id) {
        return false;
    }
    log_warning(`${gobj_short_name(gobj)}: the control center does not keep the scenario ` +
        `'${scenario_id}' shown as one of its own: shown as kept in this browser`);
    let config = gobj_read_attr(gobj, "config_svc");
    if(config) {
        agent_config_set_monitor(config, {scenario: priv.scenario, source: "local"});
    }
    set_error(gobj, "scenario not in control center", scenario_id);
    return true;
}

/*  Does a comment of the control center say it has no such scenario?  */
function says_scenario_not_found(comment)
{
    return /scenario not found/.test(String(comment || ""));
}

/*  A reading answered: an error that only a reading had set is over.  */
function clear_reading_error(gobj)
{
    let e = gobj.priv.error;
    if(e && e.reading) {
        set_error(gobj, null);
    }
}

/***************************************************************
 *  Readings.
 ***************************************************************/
function send_request(gobj, line, kind, key, node, md)
{
    let kw = {};
    msg_iev_write_key(kw, "monitor_kind", kind);
    msg_iev_write_key(kw, "monitor_yuno", key || "");
    msg_iev_write_key(kw, "monitor_node", node || "");
    msg_iev_write_key(kw, "monitor_gen", gobj.priv.generation);
    for(let k of Object.keys(md || {})) {
        msg_iev_write_key(kw, k, md[k]);
    }
    /*  The agent refuses a watch whose requester does not say it takes
     *  the pushes (SDK 7.25.21). Behind a control center the control
     *  center passes the marker on only when the client wrote it.  */
    if(kind === "watch") {
        kw.__relays__ = ["EV_YUNO_STATS"];
    }
    if(gobj.priv.scenario.place === "control_center") {
        kw.agent_id = node;
        kw.cmd2agent = line;
        agent_link_command(gobj_read_attr(gobj, "cc_link_svc"), "command-agent", kw);
    } else {
        gobj_send_event(gobj_read_attr(gobj, "link_svc"), "EV_SEND_COMMAND",
            {command: line, kw: kw}, gobj);
    }
}

/***************************************************************
 *  Subscribe the view to one link's events (null: to none). Only
 *  the transport the scenario uses reaches it, and only while it
 *  connects or monitors: C_AGENT_LINK is shared with every other
 *  workspace.
 ***************************************************************/
const LINK_EVENTS = {
    direct: ["EV_ON_OPEN", "EV_ON_CLOSE", "EV_ON_OPEN_ERROR", "EV_LINK_FAILED",
             "EV_MT_COMMAND_ANSWER", "EV_MT_STATS_ANSWER", "EV_YUNO_STATS"],
    /*  Its EV_MT_COMMAND_ANSWER is listened to always (mt_create).  */
    control_center: ["EV_ON_OPEN", "EV_ON_CLOSE", "EV_ON_OPEN_ERROR",
                     "EV_MT_STATS_ANSWER", "EV_YUNO_STATS"]
};

function watch_link(gobj, place)
{
    let priv = gobj.priv;
    if(priv.watching) {
        for(let ev of LINK_EVENTS[priv.watching.place]) {
            gobj_unsubscribe_event(priv.watching.link, ev, {}, gobj);
        }
        priv.watching = null;
    }
    if(!place) {
        return;
    }
    let link = gobj_read_attr(gobj, place === "control_center" ? "cc_link_svc" : "link_svc");
    if(!link) {
        log_error(`${gobj_short_name(gobj)}: no link service for '${place}'`);
        return;
    }
    for(let ev of LINK_EVENTS[place]) {
        gobj_subscribe_event(link, ev, {}, gobj);
    }
    priv.watching = {place: place, link: link};
}

/***************************************************************
 *  What an answer is: ours or not, and a control-center dispatch
 *  ack or the real thing. Answers {kind, key, node, ack}; kind "" =
 *  not ours (another workspace's, on the shared link). An ack is the
 *  control center's own: a node that answers with the stack of one is
 *  not taken for it (the link says the drop).
 ***************************************************************/
function answer_of(gobj, kw)
{
    let kind = msg_iev_read_key(kw, "monitor_kind") || "";
    let ack = false;
    let command = "";
    if(kind && gobj.priv.scenario && gobj.priv.scenario.place === "control_center") {
        command = answered_command(kw);
        ack = (command === "command-agent" || command === "watch-scenario") &&
            agent_link_answer_is_cc_own(gobj_read_attr(gobj, "cc_link_svc"), kw, gobj);
    }
    return {
        kind: kind,
        command: command,
        key: msg_iev_read_key(kw, "monitor_yuno") || "",
        node: msg_iev_read_key(kw, "monitor_node") || "",
        gen: msg_iev_read_key(kw, "monitor_gen"),
        ack: ack
    };
}

/*  Did the node that the answer names give it? On the control center's
 *  link its stamp says which node did (the link says a drop); a direct
 *  link reaches one agent only.  */
function answer_is_of_its_node(gobj, node, kw, src)
{
    let cc_link = gobj_read_attr(gobj, "cc_link_svc");
    if(!cc_link || src !== cc_link) {
        return true;
    }
    return agent_link_answer_is_of_node(cc_link, kw, node, gobj);
}

/*  Of the scenario shown now, and of a yuno of it on that node?  */
function answer_is_current(gobj, a)
{
    let priv = gobj.priv;
    if(a.gen !== priv.generation || !priv.scenario) {
        return false;
    }
    let y = a.key ? priv.scenario.yunos.find((x) => x.key === a.key) : null;
    return !a.key || (!!y && (y.node || "") === a.node);
}

/***************************************************************
 *  One reading: close the previous one into the history, then ask
 *  again. A figure that did not arrive since the last reading is a
 *  gap in the chart, not the old value drawn again.
 ***************************************************************/
function poll_tick(gobj)
{
    let priv = gobj.priv;
    let now = performance.now();
    let follow = charts_follow(priv.scenario, priv.run_state);
    if(priv.last_tick > 0 && !follow) {
        priv.charts_held = true;
    } else if(priv.last_tick > 0) {
        /*  Fresh = arrived within the last period and a half: a pushed
         *  reading keeps its own phase against this timer.  */
        let fresh_from = now - 1.5 * (now - priv.last_tick);
        let row = {tm: Date.now() / 1000};
        let held_before = priv.rows.length;
        if(priv.charts_held && priv.rows.length) {
            /*  The time the charts were held is a gap, not a line drawn
             *  from the last run to this one.  */
            let gap = {tm: row.tm - 0.001};
            for(let y of priv.scenario.yunos) {
                gap["cpu:" + y.key] = null;
                gap["rate:" + y.key] = null;
                gap["queue:" + y.key] = null;
                gap["mem:" + y.key] = null;
                gap["disk:" + y.key] = null;
            }
            priv.rows.push(gap);
        }
        priv.charts_held = false;
        for(let y of priv.scenario.yunos) {
            let m = priv.model[y.key];
            let fresh_cpu = m.cpu_t > fresh_from;
            let fresh_app = m.app_t > fresh_from;
            let rate = y.rate === "tx" ? m.tx : m.rx;
            row["cpu:" + y.key] = (fresh_cpu && typeof m.cpu === "number") ? m.cpu : null;
            row["rate:" + y.key] = (fresh_app && typeof rate === "number") ? Math.round(rate) : null;
            row["queue:" + y.key] = (m.queue_t > fresh_from && typeof m.queue === "number") ? m.queue : null;
            row["mem:" + y.key] = (fresh_cpu && typeof m.res.mem_rss_kb === "number")
                ? Math.round(m.res.mem_rss_kb / 102.4) / 10 : null;
            row["disk:" + y.key] = (fresh_cpu && typeof m.res.disk_pct === "number") ? m.res.disk_pct : null;
        }
        priv.rows.push(row);
        let added = priv.rows.length - held_before;
        let config = gobj_read_attr(gobj, "config_svc");
        let window_min = config ? agent_config_get_monitor(config).window : 15;
        prune_history(priv.rows, row.tm, window_min * 60);
        feed_charts(gobj, held_before, added, held_before + added - priv.rows.length);
    }
    priv.last_tick = now;

    let c = priv.control;
    if(c && c.running && c.deadline && now > c.deadline) {
        log_warning(`${gobj_short_name(gobj)}: control '${c.control}' (${c.phase}) ` +
            `not answered in time, ${c.pending} answers missing`);
        control_over(gobj, false, "scenario run timed out");
    }

    for(let node of scenario_nodes(priv.scenario)) {
        if(now - (priv.watch_at[node] || 0) > priv.watch_renew_ms) {
            watch_node(gobj, node);
        }
    }
    poll_requests(gobj, null);
}

/***************************************************************
 *  The requests of the nodes that do not push (all of them when
 *  `only_node` is null).
 ***************************************************************/
function poll_requests(gobj, only_node)
{
    let priv = gobj.priv;
    for(let node of scenario_nodes(priv.scenario)) {
        if(priv.push[node] !== false || (only_node !== null && node !== only_node)) {
            continue;
        }
        let live = priv.scenario.yunos.filter((y) => (y.node || "") === node && is_live(gobj, y));
        if(!live.length) {
            continue;
        }
        send_request(gobj, lines.yunos(), "yunos", "", node);
        for(let y of live) {
            send_request(gobj, lines.cpu(y), "cpu", y.key, y.node);
            send_request(gobj, lines.app(y), "app", y.key, y.node);
            if(queue_elsewhere(y)) {
                send_request(gobj, lines.queue(y), "queue", y.key, y.node);
            }
        }
    }
}

/***************************************************************
 *  What a control sends, in order: the one list that says it, or --
 *  for restart -- stop, every yuno's counters to zero, and start.
 *  The same plan is shown in the confirmation and then sent.
 ***************************************************************/
function control_plan(gobj, control)
{
    let priv = gobj.priv;
    let plan = [];
    let add_steps = (a) => {
        for(let st of action_steps(priv.scenario, a)) {
            plan.push({line: st.line, node: st.node, kind: "control", key: st.key});
        }
    };
    if(control === "restart") {
        add_steps("stop");
        for(let y of priv.scenario.yunos) {
            plan.push({line: lines.reset(y), node: y.node || "", kind: "app", key: y.key});
        }
        add_steps("start");
    } else {
        add_steps(control);
    }
    return plan;
}

/***************************************************************
 *  A scenario the control center keeps is RUN by it: the steps one
 *  after the other, and the run written. Any other runs from here.
 ***************************************************************/
function run_by_control_center(gobj)
{
    let priv = gobj.priv;
    return !!priv.scenario && priv.source === "saved" && priv.cc_scenarios !== false &&
           priv.scenario.place === "control_center";
}

/***************************************************************
 *  A request to the control center itself, on the console's link.
 ***************************************************************/
function cc_request(gobj, command, kw, kind, md)
{
    let link = gobj_read_attr(gobj, "cc_link_svc");
    if(!link || !agent_link_is_connected(link)) {
        return -1;
    }
    msg_iev_write_key(kw, "monitor_kind", kind);
    for(let k of Object.keys(md || {})) {
        msg_iev_write_key(kw, k, md[k]);
    }
    return agent_link_command(link, command, kw);
}

/***************************************************************
 *  What the scenario is doing, from the runs the control center
 *  keeps: on entering a session and when the tab shows again (it may
 *  have been run from another console meanwhile). Only for one the
 *  control center runs and that can start or stop.
 ***************************************************************/
function ask_run_state(gobj)
{
    let priv = gobj.priv;
    if(!run_by_control_center(gobj) || charts_follow(priv.scenario, "stopped")) {
        return 0;
    }
    priv.run_state_asked = true;
    if(cc_request(gobj, "scenario-runs", {scenario_id: priv.scenario.id}, "cc_state",
            {monitor_scenario: priv.scenario.id}) < 0) {
        priv.run_state_asked = false;
        log_warning(`${gobj_short_name(gobj)}: the runs of '${priv.scenario.id}' not asked: ` +
            `no link to the control center`);
        return 0;
    }
    /*  and when the control center stops it, if its max_run says so  */
    cc_request(gobj, "scenarios", {scenario_id: priv.scenario.id}, "cc_stop_at",
        {monitor_scenario: priv.scenario.id});
    return 0;
}

/***************************************************************
 *  Ask each agent to push the readings of its yunos, or to stop.
 ***************************************************************/
function refresh_ms(gobj)
{
    let config = gobj_read_attr(gobj, "config_svc");
    return (config ? agent_config_get_monitor(config).refresh : 2) * 1000;
}

function send_watch(gobj)
{
    let priv = gobj.priv;
    for(let node of scenario_nodes(priv.scenario)) {
        watch_node(gobj, node);
    }
}

/*  The watch of one node: its live yunos, or none. The agent keeps one
 *  watch per requester and the next replaces it, so a yuno paused or
 *  resumed is the watch asked again; a node whose yunos are all paused
 *  is asked to stop, once.  */
function watch_node(gobj, node)
{
    let priv = gobj.priv;
    if(priv.push[node] === false) {
        return;
    }
    priv.watch_at[node] = performance.now();
    let all = priv.scenario.yunos.filter((y) => (y.node || "") === node);
    let yunos = all.filter((y) => is_live(gobj, y));
    if(yunos.length) {
        if(cc_builds_watch(gobj)) {
            send_scenario_watch(gobj, node, {
                keys:   yunos.length < all.length ? yunos.map((y) => y.key).join(",") : "",
                period: refresh_ms(gobj)
            });
        } else {
            send_request(gobj, lines.watch(yunos, refresh_ms(gobj)), "watch", "", node);
        }
        priv.watched[node] = true;
    } else if(priv.watched[node]) {
        send_unwatch_node(gobj, node);
        priv.watched[node] = false;
    }
}

/*  A scenario the control center keeps is watched by NAME: the control
 *  center builds the watch from it (`watch-scenario`), so a user who may
 *  only read the scenario sees it live without `command-agent`. One older
 *  than that command is asked with the agent's own line.  */
function cc_builds_watch(gobj)
{
    return run_by_control_center(gobj) && gobj.priv.cc_watch !== false;
}

function send_scenario_watch(gobj, node, params)
{
    let priv = gobj.priv;
    let kw = Object.assign({scenario_id: priv.scenario.id, node: node}, params);
    let kind = params.stop ? "unwatch" : "watch";
    msg_iev_write_key(kw, "monitor_kind", kind);
    msg_iev_write_key(kw, "monitor_yuno", "");
    msg_iev_write_key(kw, "monitor_node", node);
    msg_iev_write_key(kw, "monitor_gen", priv.generation);
    if(kind === "watch") {
        kw.__relays__ = ["EV_YUNO_STATS"];
    }
    agent_link_command(gobj_read_attr(gobj, "cc_link_svc"), "watch-scenario", kw);
}

function send_unwatch_node(gobj, node)
{
    if(cc_builds_watch(gobj)) {
        send_scenario_watch(gobj, node, {stop: true});
    } else {
        send_request(gobj, lines.unwatch(), "unwatch", "", node);
    }
}

/*  Every node that pushes, or may (its watch unanswered yet). Only on
 *  a link in session: a direct link that closes ends the watch at the
 *  agent by itself.  */
function send_unwatch(gobj)
{
    let priv = gobj.priv;
    let watched = priv.watched;
    priv.watched = {};
    if(priv.scenario.place === "control_center" &&
            !agent_link_is_connected(gobj_read_attr(gobj, "cc_link_svc"))) {
        return;
    }
    for(let node of scenario_nodes(priv.scenario)) {
        if(priv.push[node] !== false && watched[node]) {
            send_unwatch_node(gobj, node);
        }
    }
}

/*  What is paused is the yuno, not the card: the same yuno keeps it in
 *  another scenario (a tick more in the tree builds a new one).  */
function pause_id(y)
{
    return `${y.node || ""}|${y.id}|${y.service || ""}`;
}

function is_live(gobj, y)
{
    return !gobj.priv.paused[pause_id(y)];
}

/*  The readings of one yuno, asked once: its state, its cpu, its
 *  counters.  */
function read_yuno(gobj, y)
{
    send_request(gobj, lines.yuno(y), "yunos", y.key, y.node);
    send_request(gobj, lines.cpu(y), "cpu", y.key, y.node);
    send_request(gobj, lines.app(y), "app", y.key, y.node);
    if(queue_elsewhere(y)) {
        send_request(gobj, lines.queue(y), "queue", y.key, y.node);
    }
}

function arm_poll(gobj)
{
    let priv = gobj.priv;
    clear_timeout(priv.gobj_timer);
    if(priv.visible && gobj_current_state(gobj) === "ST_MONITORING") {
        let config = gobj_read_attr(gobj, "config_svc");
        let secs = config ? agent_config_get_monitor(config).refresh : 2;
        set_timeout_periodic(priv.gobj_timer, secs * 1000);
    }
}

/***************************************************************
 *  Poll only what someone is looking at: the shell hides a
 *  keep_alive view by toggling `is-hidden` on its container. The
 *  observer only translates that flip into an event.
 ***************************************************************/
function watch_visibility(gobj)
{
    let priv = gobj.priv;
    let $c = gobj_read_attr(gobj, "$container");
    if(!$c || typeof MutationObserver === "undefined") {
        return;
    }
    priv.vis_obs = new MutationObserver(function() {
        let vis = !$c.classList.contains("is-hidden");
        if(vis !== priv.visible) {
            gobj_send_event(gobj, "EV_VISIBILITY", {visible: vis}, gobj);
        }
    });
    priv.vis_obs.observe($c, {attributes: true, attributeFilter: ["class"]});
}

/***************************************************************
 *  Links proposed: ask every yuno of the saved scenario for its
 *  config; when the last one has answered, derive the links and
 *  write them into the text being edited.
 ***************************************************************/
function discovery_answer(gobj, key, config)
{
    let priv = gobj.priv;
    let d = priv.discovery;
    if(!d || !d.pending[key]) {
        log_warning(`${gobj_short_name(gobj)}: config answer of no proposal (${key})`);
        return 0;
    }
    delete d.pending[key];
    if(config && typeof config === "object") {
        d.configs[key] = config;
    } else {
        d.failed.push(key);
    }
    if(Object.keys(d.pending).length) {
        render_propose(gobj);
        return 0;
    }
    priv.discovery = null;

    let entries = priv.scenario.yunos
        .filter((y) => d.configs[y.key])
        .map((y) => ({key: y.key, node: y.node || "", config: d.configs[y.key]}));
    let links = derive_links(entries);

    let edited;
    try {
        edited = JSON.parse(priv.$text.value);
    } catch(e) {
        set_edit_error(gobj, {key: "scenario invalid json", detail: e.message});
        return 0;
    }
    let keys = (Array.isArray(edited.yunos) ? edited.yunos : [])
        .map((y) => (y && (y.key || y.id)) || "");
    edited.links = links.filter(([a, b]) => keys.indexOf(a) >= 0 && keys.indexOf(b) >= 0);
    priv.$text.value = JSON.stringify(edited, null, 4);
    d.done = {count: edited.links.length, failed: d.failed};
    render_propose(gobj, d.done);
    return 0;
}

function render_propose(gobj, done)
{
    let priv = gobj.priv;
    let $text = priv.$propose_status.querySelector(".MONITOR_PROPOSE_TEXT");
    let $detail = priv.$propose_status.querySelector(".MONITOR_PROPOSE_DETAIL");
    let key = "";
    let detail = "";
    if(priv.discovery) {
        key = "monitor proposing links";
        detail = `${Object.keys(priv.discovery.pending).length}`;
    } else if(done) {
        key = done.failed.length ? "monitor links proposed with gaps" : "monitor links proposed";
        detail = done.failed.length ? `${done.count} · ${done.failed.join(", ")}` : `${done.count}`;
    }
    if(key) {
        $text.setAttribute("data-i18n", key);
        $text.textContent = t(key);
    } else {
        $text.removeAttribute("data-i18n");
        $text.textContent = "";
    }
    $detail.textContent = detail ? ` ${detail}` : "";
    show(priv.$propose_status, !!key);
}

function open_editor(gobj, fresh)
{
    let priv = gobj.priv;
    priv.editing = true;
    let base = (!fresh && priv.scenario) ? scenario_document(priv.scenario) : SCENARIO_TEMPLATE;
    priv.$text.value = JSON.stringify(base, null, 4);
    set_edit_error(gobj, null);
    render_propose(gobj, null);
    render_status(gobj);
}

function set_edit_error(gobj, error)
{
    let priv = gobj.priv;
    let $et = priv.$edit_error.querySelector(".MONITOR_SCENARIO_ERROR_TEXT");
    let $ed = priv.$edit_error.querySelector(".MONITOR_SCENARIO_ERROR_DETAIL");
    if(error) {
        $et.setAttribute("data-i18n", error.key);
        $et.textContent = t(error.key);
        $ed.textContent = error.detail ? ` ${error.detail}` : "";
    } else {
        $et.removeAttribute("data-i18n");
        $et.textContent = "";
        $ed.textContent = "";
    }
}




/***************************************************************
 *  CARDS mode: one card per yuno with every counter of its service
 *  -- what the Statistics workspace showed. Built with the scenario,
 *  painted with each reading.
 ***************************************************************/
function build_cards(gobj)
{
    let priv = gobj.priv;
    clear_node(priv.$cards);
    priv.stats_cards = {};
    if(!priv.scenario) {
        return;
    }
    for(let y of shown_yunos(gobj)) {
        let $state = createElement2(["span", {class: "MONITOR_CARD_STATE tag"}, ""]);
        let $paused = createElement2(["span", {class: "MONITOR_CARD_PAUSED tag is-warning is-light",
            i18n: "monitor readings paused"}, t("monitor readings paused")]);
        let $live = card_button("MONITOR_CARD_LIVE", "EV_TOGGLE_LIVE", y.key, gobj);
        let $once = card_button("MONITOR_CARD_ONCE", "EV_READ_ONCE", y.key, gobj);
        set_card_button($once, "yi-arrows-rotate", "monitor read once");
        let $tree = card_button("MONITOR_CARD_TREE", "EV_OPEN_YUNO_TREE", y.key, gobj);
        set_card_button($tree, "yi-hexagon-nodes", "gobj tree");
        let $cpu = createElement2(["span", {class: "MONITOR_CARD_CPU is-family-monospace"}, ""]);
        let $body = createElement2(["div", {class: "MONITOR_CARD_BODY"}, ""]);
        let $err = createElement2(["p", {class: "MONITOR_CARD_ERROR has-text-danger is-size-7"}, ""]);
        let $card = createElement2(
            ["div", {class: "MONITOR_CARD box"}, [
                ["div", {class: "MONITOR_CARD_HEAD"}, [
                    ["span", {class: "MONITOR_CARD_LABEL has-text-weight-bold"}, y.label],
                    ["span", {class: "MONITOR_CARD_ID is-family-monospace has-text-grey", title: y.node || ""},
                        y.node ? `${node_label(priv.scenario, y.node)} · ${y.id}` : y.id],
                    ["span", {class: "MONITOR_CARD_TOOLS buttons"}, [$live, $once, $tree]]
                ]],
                ["div", {class: "MONITOR_CARD_ROW"}, [
                    $state,
                    ["span", {class: "MONITOR_CARD_KEY", i18n: "monitor cpu"}, t("monitor cpu")],
                    $cpu,
                    $paused
                ]],
                $body,
                $err
            ]]
        );
        priv.$cards.appendChild($card);
        priv.stats_cards[y.key] = {$state, $cpu, $body, $err, $paused, $live, $once, $tree};
    }
}

/*  Whether the card is live, and its two buttons: usable only in
 *  session.  */
function paint_card_tools(gobj, key)
{
    let priv = gobj.priv;
    let c = priv.stats_cards[key];
    let y = priv.scenario ? priv.scenario.yunos.find((x) => x.key === key) : null;
    if(!c || !y) {
        return;
    }
    let live = is_live(gobj, y);
    show(c.$paused, !live);
    if(live) {
        set_card_button(c.$live, "yi-pause", "monitor pause readings");
    } else {
        set_card_button(c.$live, "yi-play", "monitor resume readings");
    }
    let monitoring = gobj_current_state(gobj) === "ST_MONITORING";
    c.$live.disabled = !monitoring;
    c.$once.disabled = !monitoring;
    /*  Both are commands to the yuno's agent  */
    let commands = may(gobj, "command-agent");
    show(c.$once, commands);
    show(c.$tree, commands);
}

/*  A button of a card: an icon, and its name in title and aria-label
 *  (set_card_button), which the live one changes with the state.  */
function card_button(cls, event, key, gobj)
{
    return createElement2(
        ["button", {class: `${cls} button`, type: "button" /* named by set_card_button */},
            [["span", {class: "icon"}, [["i", {}]]]],
            {click: () => gobj_send_event(gobj, event, {key: key}, gobj)}]
    );
}

function set_card_button($b, icon, key)
{
    $b.querySelector("i").className = icon;
    $b.setAttribute("title", t(key));
    $b.setAttribute("data-i18n-title", key);
    $b.setAttribute("aria-label", t(key));
    $b.setAttribute("data-i18n-aria-label", key);
}

function paint_stats_card(gobj, key)
{
    let priv = gobj.priv;
    let c = priv.stats_cards[key];
    let m = priv.model[key];
    if(!c || !m) {
        return;
    }
    let state_key = `monitor yuno ${m.run}`;
    c.$state.setAttribute("data-i18n", /* i18n: C_AGENT_MONITOR_STATE_I18N_KEYS */ state_key);
    c.$state.textContent = t(/* i18n: C_AGENT_MONITOR_STATE_I18N_KEYS */ state_key);
    c.$cpu.textContent = typeof m.cpu === "number" ? `${m.cpu} %` : "–";
    paint_card_tools(gobj, key);

    /*  The table of counters is written when the counters are other
     *  ones (each reading of the service brings a new `data`) or the
     *  language is: a cpu or a queue reading of the yuno changes
     *  neither, and wrote the same table again. And only in the mode
     *  that shows it: in the graph mode it was written, hidden, with
     *  every reading; every card is painted when the mode changes
     *  (ac_set_view_mode), and it is written then.  */
    let data = m.data;
    let language = i18next.language;
    if(priv.view_mode === "cards" &&
            (!c.body_painted || c.body_data !== data || c.body_language !== language)) {
        c.body_painted = true;
        c.body_data = data;
        c.body_language = language;
        if(data && typeof data === "object" && !Array.isArray(data) && Object.keys(data).length) {
            let trs = Object.keys(data).map((k) =>
                `<tr class="MONITOR_CARD_COUNTER"><td class="MONITOR_CARD_COUNTER_NAME">${esc(k)}</td>` +
                `<td class="MONITOR_CARD_COUNTER_VALUE has-text-right is-family-monospace">` +
                `${esc(fmt_value(data[k]))}</td></tr>`).join("");
            c.$body.innerHTML = `<table class="MONITOR_CARD_COUNTERS table is-fullwidth is-narrow is-size-7">` +
                `<tbody>${trs}</tbody></table>`;
        } else {
            c.$body.innerHTML = `<p class="MONITOR_CARD_EMPTY has-text-grey is-size-7">` +
                `${esc(t("no statistics"))}</p>`;
        }
    }
    let err = m.errors.cpu || m.errors.app || m.errors.queue;
    if(err && err.key) {
        c.$err.setAttribute("data-i18n", err.key);
        c.$err.textContent = t(err.key);
    } else {
        c.$err.removeAttribute("data-i18n");
        c.$err.textContent = (err && err.text) || "";
    }
}

/***************************************************************
 *  Show the scenario C_AGENT_CONFIG holds: the list, the tree and
 *  the editor all write it there, and this is the one place it is
 *  taken from. A new place (agent, or the control center) means a
 *  new connection; the same one keeps its session and only the yunos
 *  change.
 ***************************************************************/
function adopt_scenario(gobj)
{
    let priv = gobj.priv;
    let config = gobj_read_attr(gobj, "config_svc");
    let settings = config ? agent_config_get_monitor(config) : {scenario: null, source: "local"};
    let next = null;
    if(settings.scenario) {
        let r = validate_scenario(settings.scenario);
        if(r.ok) {
            next = r.scenario;
        } else {
            log_warning(`${gobj_short_name(gobj)}: the scenario to show is not valid ` +
                `(${r.error.key} ${r.error.detail}), ignored`);
        }
    }
    let st = gobj_current_state(gobj);
    let old_where = priv.scenario ? `${priv.scenario.place}|${priv.scenario.agent_url || ""}` : "";
    if(st === "ST_MONITORING" && priv.scenario) {
        send_unwatch(gobj);
    }
    if(!next || !priv.scenario || next.id !== priv.scenario.id) {
        priv.focus = "";
    }
    priv.scenario = next;
    priv.generation++;
    priv.source = settings.source;
    let paused = {};
    for(let y of (next ? next.yunos : [])) {
        if(priv.paused[pause_id(y)]) {
            paused[pause_id(y)] = true;
        }
    }
    priv.paused = paused;
    /*  A tree is kept only while its key still names ITS yuno, on the
     *  same transport: the same key on another node (the control center
     *  keeps scenarios of many) is another yuno.  */
    let new_where = next ? `${next.place}|${next.agent_url || ""}` : "";
    for(let key of Object.keys(priv.ytrees)) {
        let still = (next && new_where === old_where) ? next.yunos.find((y) => y.key === key) : null;
        let own = gobj_read_attr(priv.ytrees[key], "yuno") || {};
        if(!still || pause_id(still) !== pause_id(own)) {
            drop_yuno_tree(gobj, key);
        }
    }
    priv.view_mode = next ? next.view.mode : "graph";
    priv.control = null;
    priv.run_state = null;
    priv.run_state_asked = false;
    priv.charts_held = false;
    priv.stop_at = 0;
    priv.stop_given_up = false;
    priv.run_in_flight = null;
    priv.has_queue = {};
    /*  A yuno that names its queue's service has one: its card is born
     *  with the row  */
    for(let y of (next ? next.yunos : [])) {
        if(queue_elsewhere(y)) {
            priv.has_queue[y.key] = true;
        }
    }
    priv.editing = false;
    reset_model(gobj);
    gobj_start_charts(gobj);
    render_all(gobj);

    if(!next) {
        if(st !== "ST_DISCONNECTED") {
            gobj_send_event(gobj, "EV_DISCONNECT", {}, gobj);
        }
        return;
    }
    if(st === "ST_DISCONNECTED" || new_where !== old_where) {
        gobj_send_event(gobj, "EV_CONNECT", {}, gobj);
    } else if(st === "ST_MONITORING") {
        priv.push = {};
        for(let node of scenario_nodes(priv.scenario)) {
            priv.push[node] = null;
        }
        ask_run_state(gobj);
        if(priv.visible) {
            send_watch(gobj);
            poll_tick(gobj);
        }
    }
}

/***************************************************************
 *  A document in a dialog, as indented json.
 ***************************************************************/
function show_json_dialog(gobj, logical, title_key, prefix, value)
{
    let shell = yui_shell_of(gobj);
    if(!shell) {
        log_error(`${gobj_short_name(gobj)}: no shell to show '${title_key}'`);
        return;
    }
    let $content = createElement2(
        ["div", {class: `${logical} box`}, [
            ["pre", {class: `${logical}_JSON is-size-7`, style: "white-space:pre-wrap;"},
                JSON.stringify(value, null, 4)]
        ]]
    );
    /*  Its caller builds the key from the control's name  */
    yui_shell_show_modal(shell, $content, {
        dialog: true, wide: true, logical_class: logical,
        title: /* i18n: C_AGENT_MONITOR_I18N_KEYS */ title_key, title_prefix: prefix, t: t
    });
}

/***************************************************************
 *  The runs of the scenario, newest first: when, what, who, how it
 *  went, and the answer of every step.
 ***************************************************************/
function show_runs_dialog(gobj, runs, scenario_id)
{
    let shell = yui_shell_of(gobj);
    if(!shell) {
        log_error(`${gobj_short_name(gobj)}: no shell to show the runs`);
        return;
    }
    let rows = (Array.isArray(runs) ? runs : []).map((r) => {
        let ok = typeof r.result === "number" && r.result >= 0;
        let steps = (Array.isArray(r.steps) ? r.steps : []).map((st) =>
            `${st.yuno || ""}: ${st.command || ""} → ${typeof st.result === "number" ? st.result : "–"}` +
            (st.comment ? ` ${st.comment}` : "")).join("\n");
        return ["tr", {class: "MONITOR_RUN"}, [
            ["td", {class: "MONITOR_RUN_WHEN is-family-monospace"},
                r.started_at ? fmt_date_time(new Date(r.started_at * 1000), i18next.language) : ""],
            ["td", {class: "MONITOR_RUN_ACTION", i18n: /* i18n: C_AGENT_MONITOR_I18N_KEYS */ `monitor ${r.action}`},
                t(/* i18n: C_AGENT_MONITOR_I18N_KEYS */ `monitor ${r.action}`)],
            ["td", {class: "MONITOR_RUN_USER"}, r.username || ""],
            ["td", {class: `MONITOR_RUN_RESULT ${ok ? "has-text-success" : "has-text-danger"}`,
                    i18n: ok ? "scenario run ok" : "scenario run failed"},
                t(ok ? "scenario run ok" : "scenario run failed")],
            ["td", {class: "MONITOR_RUN_STEPS is-family-monospace is-size-7",
                    style: "white-space:pre-wrap;"}, steps]
        ]];
    });
    let $content = createElement2(
        ["div", {class: "MONITOR_RUNS box"}, rows.length ? [
            ["div", {class: "table-container"}, [
                ["table", {class: "MONITOR_RUNS_TABLE table is-fullwidth is-narrow is-size-7"}, [
                    ["thead", {}, [["tr", {}, [
                        ["th", {i18n: "scenario run when"}, t("scenario run when")],
                        ["th", {i18n: "scenario run action"}, t("scenario run action")],
                        ["th", {i18n: "user"}, t("user")],
                        ["th", {i18n: "status"}, t("status")],
                        ["th", {i18n: "scenario run steps"}, t("scenario run steps")]
                    ]]]],
                    ["tbody", {}, rows]
                ]]
            ]]
        ] : [["p", {class: "has-text-grey", i18n: "scenario no runs"}, t("scenario no runs")]]]
    );
    yui_shell_show_modal(shell, $content, {
        dialog: true, wide: true, logical_class: "MONITOR_RUNS_DIALOG",
        title: "scenario runs", title_prefix: scenario_id || "", t: t
    });
}

/***************************************************************
 *  The answer of a request made of the control center itself: save,
 *  delete, runs, or a run of an action. Answered in any state.
 ***************************************************************/
function cc_answer(gobj, a, kw)
{
    let priv = gobj.priv;
    let failed = typeof kw.result === "number" && kw.result < 0;
    let lacks = failed && cc_lacks_command(kw.comment);
    if(lacks) {
        priv.cc_scenarios = false;
    } else if(!failed) {
        priv.cc_scenarios = true;
    }
    let config = gobj_read_attr(gobj, "config_svc");

    if(a.kind === "cc_save") {
        let pending = priv.pending_save;
        priv.pending_save = null;
        if(!pending) {
            log_warning(`${gobj_short_name(gobj)}: answer of a save no longer waited for`);
            return 0;
        }
        if(lacks) {
            /*  This control center keeps no scenario: in the browser, then.  */
            agent_config_set_monitor(config, {scenario: pending, source: "local"});
            set_error(gobj, "scenario kept in this browser", "");
            return 0;
        }
        if(failed) {
            let changed = /since you read it/.test(String(kw.comment || ""));
            set_edit_error(gobj, {key: changed ? "scenario changed since read" : "scenario not saved",
                                  detail: kw.comment || ""});
            return 0;
        }
        let doc = Array.isArray(kw.data) && kw.data[0] ? kw.data[0] : null;
        let r = doc ? validate_scenario(doc) : {ok: false};
        agent_config_set_monitor(config, {scenario: r.ok ? r.scenario : pending, source: "saved"});
        return 0;
    }
    let scenario_id = msg_iev_read_key(kw, "monitor_scenario") || "";
    if(a.kind === "cc_delete") {
        if(failed) {
            set_error(gobj, "scenario not deleted", kw.comment || "");
            return 0;
        }
        /*  Only the one shown is taken off the view: another may have been
         *  opened while the delete was on its way.  */
        if(priv.scenario && priv.source === "saved" && priv.scenario.id === scenario_id) {
            agent_config_set_monitor(config, {scenario: {}, source: "local"});
        }
        return 0;
    }
    if(a.kind === "cc_runs") {
        if(failed) {
            set_error(gobj, "scenario runs not read", kw.comment || "");
            return 0;
        }
        show_runs_dialog(gobj, kw.data, scenario_id);
        return 0;
    }
    if(a.kind === "cc_run") {
        return cc_run_answer(gobj, kw, failed);
    }
    if(a.kind === "cc_open") {
        /*  A link moved on since it was asked: that is the one to show.  */
        if(priv.route_id !== scenario_id) {
            return 0;
        }
        let doc = (!failed && Array.isArray(kw.data) && kw.data[0]) ? kw.data[0] : null;
        let r = doc ? validate_scenario(doc) : null;
        if(!r || !r.ok) {
            log_warning(`${gobj_short_name(gobj)}: scenario '${scenario_id}' of the route not opened: ` +
                `${failed ? (kw.comment || "no comment") : (r ? r.error.key : "no scenario")}`);
            set_error(gobj, "scenario not opened",
                `${scenario_id}: ${failed ? (kw.comment || "") : (r ? t(r.error.key) : "")}`);
            return 0;
        }
        agent_config_set_monitor(config, {scenario: r.scenario, source: "saved"});
        return 0;
    }
    if(a.kind === "cc_stop_at") {
        if(!priv.scenario || priv.scenario.id !== scenario_id) {
            return 0;
        }
        let doc = (!failed && Array.isArray(kw.data) && kw.data[0]) ? kw.data[0] : null;
        priv.stop_at = (doc && typeof doc.stop_at === "number") ? doc.stop_at : 0;
        priv.stop_given_up = !!(doc && doc.stop_given_up === true);
        let rif = doc ? doc.run_in_flight : null;
        priv.run_in_flight = (rif && typeof rif === "object" && !(priv.control && priv.control.running)) ?
            {id: String(rif.id || ""), action: String(rif.action || ""),
             username: String(rif.username || ""), started_at: Number(rif.started_at) || 0} : null;
        render_status(gobj);
        return 0;
    }
    if(a.kind === "cc_state") {
        /*  A control that ended since the question said it better.  */
        if(!priv.run_state_asked || !priv.scenario || priv.scenario.id !== scenario_id) {
            return 0;
        }
        priv.run_state_asked = false;
        if(failed) {
            log_warning(`${gobj_short_name(gobj)}: the runs of '${scenario_id}' not read: ` +
                `${kw.comment || "no comment"}`);
            priv.run_state = null;
        } else {
            priv.run_state = run_state_of_runs(kw.data);
        }
        render_status(gobj);
        return 0;
    }
    log_warning(`${gobj_short_name(gobj)}: control-center answer of no request (${a.kind})`);
    return 0;
}

/***************************************************************
 *  The control center ran an action (or a phase of a restart): the
 *  answer is the run, with every step's.
 ***************************************************************/
function cc_run_answer(gobj, kw, failed)
{
    let run = Array.isArray(kw.data) && kw.data[0] ? kw.data[0] : null;
    let outputs = ((run && Array.isArray(run.steps)) ? run.steps : []).map((st) =>
        ({yuno: st.yuno, line: st.line, result: st.result, comment: st.comment, data: st.data}));
    return control_answered(gobj, kw, failed, outputs);
}

/***************************************************************
 *  A control: its phases, each waiting for all its answers.
 *
 *  c = {control, seq, phase, pending, deadline, running, ok,
 *       text (data, not translated) | text_key, outputs, by_cc,
 *       waiting: [{node, key}] the steps of the phase not answered yet}
 *
 *  A step is answered only by its own pair (node, key): the node that
 *  an answer names is the one whose stamp was checked, and a node
 *  names itself and any key it likes.
 ***************************************************************/
function control_md(c)
{
    return {monitor_control: c.control, monitor_phase: c.phase, monitor_seq: c.seq};
}

/*  Send the requests of the phase `phase` of the control in flight.  */
function control_phase(gobj, phase)
{
    let priv = gobj.priv;
    let c = priv.control;
    c.phase = phase;
    c.deadline = performance.now() + CONTROL_PHASE_MS;
    if(phase === "reset") {
        /*  Only while monitoring: the answers come on the monitor's link.  */
        if(gobj_current_state(gobj) !== "ST_MONITORING") {
            log_warning(`${gobj_short_name(gobj)}: restart stopped before the counters ` +
                `were reset: not monitoring`);
            return control_over(gobj, false, "scenario run interrupted");
        }
        priv.rows = [];
        gobj_start_charts(gobj);
        c.pending = priv.scenario.yunos.length;
        c.waiting = priv.scenario.yunos.map((y) => ({node: y.node || "", key: y.key}));
        for(let y of priv.scenario.yunos) {
            send_request(gobj, lines.reset(y), "reset", y.key, y.node || "", control_md(c));
        }
        if(!c.pending) {
            return control_next(gobj);
        }
        render_status(gobj);
        return 0;
    }
    if(c.by_cc) {
        c.pending = 1;
        c.waiting = [];
        /*  The control center runs the steps one by one, each with its
         *  own deadline: give it the time of all of them.  */
        c.deadline = performance.now() + CONTROL_PHASE_MS * (control_steps(gobj, c, phase).length + 1);
        let md = Object.assign(control_md(c), {monitor_scenario: priv.scenario.id});
        let kw_run = {scenario_id: priv.scenario.id, action: phase};
        if(c.key) {
            kw_run.scenario_yuno = c.key;
        }
        if(cc_request(gobj, "run-scenario", kw_run, "cc_run", md) < 0) {
            c.not_sent = true;
            return control_over(gobj, false, "");
        }
        render_status(gobj);
        return 0;
    }
    let steps = control_steps(gobj, c, phase);
    c.pending = steps.length;
    c.waiting = steps.map((st) => ({node: st.node || "", key: st.key || ""}));
    for(let st of steps) {
        send_request(gobj, st.line, "control", st.key, st.node, control_md(c));
    }
    if(!c.pending) {
        return control_next(gobj);
    }
    render_status(gobj);
    return 0;
}

/*  The steps of a phase: of the scenario's action, or of a switch.  */
function control_steps(gobj, c, phase)
{
    let priv = gobj.priv;
    return c.key ? switch_steps(priv.scenario, c.key, phase) : action_steps(priv.scenario, phase);
}

/*  The phase after the one just answered, or the end.  */
function control_next(gobj)
{
    let c = gobj.priv.control;
    if(c.control === "restart") {
        if(c.phase === "stop") {
            return control_phase(gobj, "reset");
        }
        if(c.phase === "reset") {
            return control_phase(gobj, "start");
        }
    }
    return control_over(gobj, c.ok, "");
}

/*  The control ends: `text_key` says why, when it is not an answer.  */
function control_over(gobj, ok, text_key)
{
    let c = gobj.priv.control;
    c.running = false;
    c.pending = 0;
    c.deadline = 0;
    c.ok = !!ok && c.ok;
    gobj.priv.run_in_flight = null;     /*  one run at a time: the one in flight was this one  */
    if(text_key) {
        c.text_key = text_key;
    }
    /*  A control that failed with no step done changed nothing; a
     *  report and a switch change nothing either.  */
    if(c.control !== "report" && !c.key && (c.ok || some_step_done(c.outputs))) {
        gobj.priv.run_state = c.ok ? run_state_of_action(c.control) : null;
        gobj.priv.run_state_asked = false;
    }
    render_status(gobj);
    return 0;
}

/*  A control in flight lost the link its answers come on.  */
function control_interrupted(gobj)
{
    let c = gobj.priv.control;
    if(c && c.running) {
        log_warning(`${gobj_short_name(gobj)}: control '${c.control}' (${c.phase}) interrupted`);
        control_over(gobj, false, "scenario run interrupted");
    }
}

/***************************************************************
 *  One answer of the control in flight (a step, a reset, a run of
 *  the control center). A reset that fails does not end a restart --
 *  a yuno that is not running has no counters to zero; anything
 *  else that fails ends the control after its phase. `step` is the
 *  pair {node, key} that a step or a reset answers (none: a run of
 *  the control center): only a pair still waited for is taken.
 ***************************************************************/
function control_answered(gobj, kw, failed, outputs, step)
{
    let priv = gobj.priv;
    let c = priv.control;
    let control = msg_iev_read_key(kw, "monitor_control");
    let phase = msg_iev_read_key(kw, "monitor_phase");
    let seq = msg_iev_read_key(kw, "monitor_seq");
    if(!c || !c.running || c.seq !== seq || c.phase !== phase) {
        log_warning(`${gobj_short_name(gobj)}: answer of a control no longer waited for ` +
            `(${control}, ${phase})`);
        return 0;
    }
    if(step) {
        let i = (c.waiting || []).findIndex((w) => w.node === step.node && w.key === step.key);
        if(i < 0) {
            log_warning(`${gobj_short_name(gobj)}: an answer of '${step.node}' for '${step.key}' ` +
                `not awaited by the control '${control}' (${phase}): dropped`);
            return 0;
        }
        c.waiting.splice(i, 1);
    }
    for(let o of outputs) {
        c.outputs.push(o);
    }
    if(failed && phase !== "reset") {
        c.ok = false;
        c.text = kw.comment || "";
        c.text_key = kw.comment ? "" : "monitor no answer";
        log_warning(`${gobj_short_name(gobj)}: control '${control}' (${phase}) failed: ` +
            `${kw.comment || "no comment"}`);
    } else if(!failed && c.ok && phase !== "reset") {
        c.text = kw.comment || "";
        c.text_key = "";
    }
    c.pending--;
    if(c.pending > 0) {
        render_status(gobj);
        return 0;
    }
    if(!c.ok) {
        return control_over(gobj, false, "");
    }
    return control_next(gobj);
}




                    /***************************
                     *      Actions
                     ***************************/




/***************************************************************
 *  Connect to the scenario's agent.
 ***************************************************************/
function ac_connect(gobj, event, kw, src)
{
    let priv = gobj.priv;
    if(!priv.scenario) {
        /*  The state changed before this action: undo it.  */
        log_error(`${gobj_short_name(gobj)}: EV_CONNECT without a scenario`);
        gobj_change_state(gobj, "ST_DISCONNECTED");
        gobj_send_event(gobj, "EV_EDIT_SCENARIO", {}, gobj);
        return -1;
    }
    set_error(gobj, null);
    clear_timeout(priv.gobj_timer);
    priv.last_tick = 0;

    /*  Stop listening BEFORE the direct link drops the session it had:
     *  that close was asked for, it is not a drop.  */
    let was_direct = priv.watching && priv.watching.place === "direct";
    watch_link(gobj, null);
    let mlink = gobj_read_attr(gobj, "link_svc");
    if(priv.scenario.place === "direct") {
        gobj_send_event(mlink, "EV_CONNECT", {url: priv.scenario.agent_url}, gobj);
        watch_link(gobj, "direct");
    } else {
        if(was_direct) {
            gobj_send_event(mlink, "EV_DISCONNECT", {}, gobj);
        }
        watch_link(gobj, "control_center");
        /*  The control center's link is the console's own: when it is
         *  already in session there is nothing to wait for.  */
        if(agent_link_is_connected(gobj_read_attr(gobj, "cc_link_svc"))) {
            gobj_send_event(gobj, "EV_ON_OPEN", {}, gobj);
        }
    }
    render_status(gobj);
    return 0;
}

function ac_disconnect(gobj, event, kw, src)
{
    let priv = gobj.priv;
    clear_timeout(priv.gobj_timer);
    /*  Tell the agents to stop pushing, while the link is still up: behind
     *  a control center they would push until the watch expires.  */
    if(priv.scenario && priv.scenario.place === "control_center" && priv.watching) {
        send_unwatch(gobj);
    }
    /*  A run of the control center still answers on the console's link;
     *  one run from here does not any more.  */
    if(!(priv.control && priv.control.by_cc)) {
        control_interrupted(gobj);
    }
    let was_direct = priv.watching && priv.watching.place === "direct";
    watch_link(gobj, null);
    if(was_direct) {
        gobj_send_event(gobj_read_attr(gobj, "link_svc"), "EV_DISCONNECT", {}, gobj);
    }
    priv.discovery = null;
    render_status(gobj);
    return 0;
}

function ac_on_open(gobj, event, kw, src)
{
    let priv = gobj.priv;
    set_error(gobj, null);
    /*  First ask every agent to push; a node whose watch is refused is
     *  polled from then on.  */
    priv.push = {};
    priv.watched = {};
    for(let node of scenario_nodes(priv.scenario)) {
        priv.push[node] = null;
    }
    ask_run_state(gobj);
    arm_poll(gobj);
    if(priv.visible) {
        send_watch(gobj);
        poll_tick(gobj);
    }
    return 0;
}

/***************************************************************
 *  In session the close is a drop: the link retries on its own.
 ***************************************************************/
function ac_on_close_drop(gobj, event, kw, src)
{
    clear_timeout(gobj.priv.gobj_timer);
    gobj.priv.last_tick = 0;
    gobj.priv.discovery = null;
    control_interrupted(gobj);
    render_status(gobj);
    return 0;
}

function ac_on_open_error(gobj, event, kw, src)
{
    let detail = (kw && kw.url) || "";
    set_error(gobj, "monitor cannot reach the agent", detail);
    return 0;
}

function ac_link_failed(gobj, event, kw, src)
{
    watch_link(gobj, null);
    set_error(gobj, (kw && kw.error_code) || "monitor cannot reach the agent",
        (kw && kw.comment) || "");
    return 0;
}

function ac_timeout_periodic(gobj, event, kw, src)
{
    poll_tick(gobj);
    return 0;
}

/***************************************************************
 *  A stats answer: the cpu or the counters of one yuno.
 ***************************************************************/
function ac_mt_stats_answer(gobj, event, kw, src)
{
    let priv = gobj.priv;
    let a = answer_of(gobj, kw);
    if(!a.kind) {
        return 0;   /*  another workspace's answer, on the shared link  */
    }
    if(!answer_is_of_its_node(gobj, a.node, kw, src)) {
        return 0;
    }
    let id = a.key;
    let kind = a.kind;
    if(kind === "reset") {
        let failed = typeof kw.result === "number" && kw.result < 0;
        return control_answered(gobj, kw, failed,
            [{yuno: id, result: kw.result, comment: kw.comment}],
            {node: a.node, key: a.key});
    }
    if(!answer_is_current(gobj, a)) {
        return 0;   /*  asked for the scenario shown before  */
    }
    let m = priv.model[id];
    if(!m || (kind !== "cpu" && kind !== "app" && kind !== "queue")) {
        log_warning(`${gobj_short_name(gobj)}: stats answer of no reading (${kind}, ${id})`);
        return 0;
    }
    return apply_reading(gobj, id, kind, kw.result, kw.comment, kw.data);
}

/***************************************************************
 *  One reading of one yuno -- asked (polled) or pushed -- into its
 *  model and its card.
 ***************************************************************/
function apply_reading(gobj, id, kind, result, comment, data_)
{
    let priv = gobj.priv;
    let m = priv.model[id];
    let now = performance.now();
    priv.last_update = Date.now();
    if(typeof result === "number" && result < 0) {
        m.errors[kind] = comment ? {text: comment} : {key: "monitor no answer"};
        paint_card(gobj, id);
        render_status(gobj);
        return 0;
    }
    m.errors[kind] = null;
    clear_reading_error(gobj);
    let data = data_ || {};
    let y = priv.scenario ? priv.scenario.yunos.find((x) => x.key === id) : null;
    if(kind === "cpu") {
        m.cpu = typeof data.cpu === "number" ? data.cpu : null;
        m.res = resources_of(data);
        m.cpu_t = now;
    } else if(kind === "queue") {
        /*  Its queue's service: only the queue is taken from it  */
        m.queue = queue_in_stats(data);
        m.queue_t = now;
    } else {
        let rx = pick_rate(data, "rx", m.prev_rx, now);
        let tx = pick_rate(data, "tx", m.prev_tx, now);
        m.rx = rx.rate;
        m.prev_rx = rx.prev;
        m.tx = tx.rate;
        m.prev_tx = tx.prev;
        if(!queue_elsewhere(y)) {
            m.queue = queue_in_stats(data);
            m.queue_t = now;
        }
        m.data = data;
        m.app_t = now;
    }
    paint_card(gobj, id);
    paint_reading_status(gobj, kind);
    return 0;
}

/***************************************************************
 *  A command answer: the list of yunos, or a stats-yuno that could
 *  not be dispatched (a yuno that is not running is "not found").
 ***************************************************************/
function ac_mt_command_answer(gobj, event, kw, src)
{
    let priv = gobj.priv;
    let a = answer_of(gobj, kw);
    let kind = a.kind;
    if(!kind) {
        return 0;   /*  another workspace's answer, on the shared link  */
    }
    if(CC_KINDS.indexOf(kind) >= 0) {
        /*  The control center's own, on its link: a node that the client
         *  asked something can answer with these keys, and its document
         *  would be the scenario watched, connected to its agent_url with
         *  the user's token (the link says the drop).  */
        let cc_link = gobj_read_attr(gobj, "cc_link_svc");
        if(!cc_link || src !== cc_link) {
            log_warning(`${gobj_short_name(gobj)}: an answer of the control center (${kind}) ` +
                `not on its link: dropped`);
            return 0;
        }
        if(!agent_link_answer_is_cc_own(cc_link, kw, gobj)) {
            return 0;
        }
        return cc_answer(gobj, a, kw);
    }
    if(!answer_is_of_its_node(gobj, a.node, kw, src)) {
        return 0;
    }
    let failed_ = typeof kw.result === "number" && kw.result < 0;
    if(kind === "unwatch") {
        if(failed_ && !a.ack) {
            log_warning(`${gobj_short_name(gobj)}: ${a.node || "the agent"} did not stop its watch: ` +
                `${kw.comment || "no comment"}`);
        }
        return 0;
    }
    if(kind === "reset" || kind === "control") {
        /*  A dispatch ack of the control center is not the answer;
         *  a dispatch that failed is.  */
        if(a.ack && !failed_) {
            return 0;
        }
        return control_answered(gobj, kw, failed_,
            [{yuno: a.key, result: kw.result, comment: kw.comment, data: kw.data}],
            {node: a.node, key: a.key});
    }
    if(kind === "ytree") {
        /*  To the gobj tree of that yuno while its window is open, in any
         *  state and across a change of scenario that keeps the yuno: the
         *  tree numbers its requests and drops what it no longer waits for.  */
        let child = priv.ytrees[a.key];
        if(!child || (a.ack && !failed_)) {
            return 0;   /*  closed meanwhile, or the control center's dispatch ack  */
        }
        let own = gobj_read_attr(child, "yuno") || {};
        if(msg_iev_read_key(kw, "ytree_yuno") !== pause_id(own)) {
            return 0;   /*  asked by a tree of another yuno that had this key  */
        }
        if((own.node || "") !== a.node) {
            /*  The node named is the one whose stamp was checked  */
            log_warning(`${gobj_short_name(gobj)}: an answer of '${a.node}' for the gobj tree ` +
                `of '${a.key}' (on '${own.node || ""}'): dropped`);
            return 0;
        }
        gobj_send_event(child, "EV_YUNO_TREE_ANSWER", {
            what:    msg_iev_read_key(kw, "ytree_what") || "",
            gclass:  msg_iev_read_key(kw, "ytree_gclass") || "",
            seq:     msg_iev_read_key(kw, "ytree_seq"),
            result:  kw.result,
            comment: kw.comment || "",
            data:    kw.data
        }, gobj);
        return 0;
    }
    if(gobj_current_state(gobj) !== "ST_MONITORING" || !answer_is_current(gobj, a)) {
        /*  A reading or a control asked before the session ended (or the
         *  scenario changed): its answer has no card to go to any more.  */
        return 0;
    }
    let failed = typeof kw.result === "number" && kw.result < 0;
    if(a.ack && !failed) {
        return 0;   /*  the control center dispatched it; the answer follows  */
    }
    if(kind === "yunos") {
        if(failed) {
            set_error(gobj, "monitor no answer", kw.comment || `list-yunos ${a.node}`, true);
            return 0;
        }
        clear_reading_error(gobj);
        let rows = Array.isArray(kw.data) ? kw.data : [];
        let by_id = {};
        rows.forEach((r) => {
            if(r && r.id !== undefined) {
                by_id[String(r.id)] = r;
            }
        });
        for(let y of priv.scenario.yunos) {
            if((y.node || "") !== a.node) {
                continue;
            }
            /*  A reading of one yuno (read once) says nothing of the
             *  others; a polled one says nothing of a paused yuno.  */
            if(a.key ? y.key !== a.key : !is_live(gobj, y)) {
                continue;
            }
            priv.model[y.key].run = yuno_run_state(by_id[y.id]);
            paint_card(gobj, y.key);
        }
        relayout_if_hidden_changed(gobj);
        return 0;
    }
    if(kind === "config") {
        return discovery_answer(gobj, a.key, failed ? null : kw.data);
    }
    if(kind === "watch") {
        let node = a.node;
        if(failed && a.ack && a.command === "watch-scenario" && cc_lacks_command(kw.comment)) {
            /*  A control center older than watch-scenario: the agent's own
             *  line, through command-agent, from now on. Every node was
             *  asked at once, so the refusal comes once per node: each one
             *  is asked again its own way, not left as "no answer" until
             *  the next renewal.  */
            if(priv.cc_watch !== false) {
                log_warning(`${gobj_short_name(gobj)}: the control center does not build ` +
                    `the watch (${kw.comment || ""}), asking the agents through command-agent`);
                priv.cc_watch = false;
            }
            watch_node(gobj, node);
            return 0;
        }
        if(failed && a.ack && a.command === "watch-scenario" && says_scenario_not_found(kw.comment) &&
                priv.scenario && scenario_not_in_control_center(gobj, priv.scenario.id)) {
            return 0;
        }
        if(failed && a.ack) {
            /*  The control center could not dispatch it (the node's agent
             *  is not connected there): asked again at the next renewal.  */
            set_error(gobj, "monitor no answer", `${node}: ${kw.comment || ""}`, true);
        } else if(failed) {
            if(priv.push[node] !== false) {
                log_warning(`${gobj_short_name(gobj)}: ${node || "the agent"} does not push the stats ` +
                    `(${kw.comment || "no comment"}), polling them`);
                priv.push[node] = false;
                poll_requests(gobj, node);
            }
        } else {
            clear_reading_error(gobj);
            priv.push[node] = true;
            let ttl = kw.data && typeof kw.data.ttl === "number" ? kw.data.ttl : 0;
            if(ttl > 0) {
                priv.watch_renew_ms = Math.max(1000, Math.floor(ttl / 3));
            }
        }
        return 0;
    }
    if(kind === "cpu" || kind === "app" || kind === "queue") {
        let id = a.key;
        let m = priv.model[id];
        if(m && typeof kw.result === "number" && kw.result < 0) {
            m.errors[kind] = kw.comment ? {text: kw.comment} : {key: "monitor no answer"};
            if(kind === "cpu") {
                m.cpu = null;
                m.res = resources_of(null);
            } else if(kind === "queue") {
                m.queue = null;
            } else {
                m.rx = null;
                m.tx = null;
                m.queue = null;
            }
            paint_card(gobj, id);
        }
        return 0;
    }
    log_warning(`${gobj_short_name(gobj)}: command answer of no reading (${kind})`);
    return 0;
}

/***************************************************************
 *  A reading pushed by the agent (watch-yuno-stats): the state, the
 *  cpu or the service stats of one yuno, for every card showing it.
 ***************************************************************/
function ac_yuno_stats(gobj, event, kw, src)
{
    let priv = gobj.priv;
    if(msg_iev_read_key(kw, "monitor_kind") !== "watch") {
        log_warning(`${gobj_short_name(gobj)}: pushed reading of no watch of this view`);
        return 0;
    }
    if(msg_iev_read_key(kw, "monitor_gen") !== priv.generation) {
        return 0;   /*  still pushed by the watch of the scenario shown before  */
    }
    let node = msg_iev_read_key(kw, "monitor_node") || "";
    if(!answer_is_of_its_node(gobj, node, kw, src)) {
        return 0;
    }
    let d = (kw && kw.data) || {};
    let hit = false;
    for(let y of priv.scenario.yunos) {
        if(y.id !== d.yuno_id || (y.node || "") !== node) {
            continue;
        }
        if(!is_live(gobj, y)) {
            hit = true;     /*  pushed by the watch asked before the pause  */
            continue;
        }
        if(d.kind === "state") {
            let m = priv.model[y.key];
            m.run = d.missing ? "missing" : yuno_run_state(d);
            if(d.missing || !d.yuno_running) {
                /*  No cpu and no stats come for a yuno that does not run:
                 *  its last figures are not its figures any more.  */
                m.cpu = null;
                m.res = resources_of(null);
                m.rx = null;
                m.tx = null;
                m.queue = null;
                m.prev_rx = null;
                m.prev_tx = null;
            }
            paint_card(gobj, y.key);
            hit = true;
        } else if(d.kind === "cpu" || (d.kind === "app" && (y.service || "") === (d.service || ""))) {
            /*  The cpu comes once per watched service: the yuno's is the same  */
            if(d.kind === "cpu" && queue_elsewhere(y) && (d.service || "") === y.queue_service) {
                hit = true;
                continue;
            }
            apply_reading(gobj, y.key, d.kind, d.result, d.comment, d.data);
            hit = true;
        } else if(d.kind === "app" && queue_elsewhere(y) && d.service === y.queue_service) {
            apply_reading(gobj, y.key, "queue", d.result, d.comment, d.data);
            hit = true;
        } else if(d.kind === "state" && queue_elsewhere(y)) {
            hit = true;
        }
    }
    if(!hit) {
        log_warning(`${gobj_short_name(gobj)}: pushed reading of no card (${d.yuno_id}, ${d.kind})`);
    }
    return 0;
}

/***************************************************************
 *  Take down the gobj tree of a yuno (stop closes its window).
 ***************************************************************/
function drop_yuno_tree(gobj, key)
{
    let priv = gobj.priv;
    let child = priv.ytrees[key];
    delete priv.ytrees[key];
    if(child) {
        if(gobj_is_running(child)) {
            gobj_stop(child);
        }
        gobj_destroy(child);
    }
}

/***************************************************************
 *  Open the gobj tree of one yuno, or bring it to the front.
 ***************************************************************/
function ac_open_yuno_tree(gobj, event, kw, src)
{
    let priv = gobj.priv;
    let y = priv.scenario ? priv.scenario.yunos.find((x) => x.key === kw.key) : null;
    if(!y) {
        log_error(`${gobj_short_name(gobj)}: gobj tree of no yuno of the scenario: '${kw.key}'`);
        return -1;
    }
    if(priv.ytrees[y.key]) {
        gobj_send_event(priv.ytrees[y.key], "EV_SHOW_VIEW", {}, gobj);
        return 0;
    }
    let child = gobj_create(
        `ytree-${clean_name(y.key)}`,
        "C_AGENT_YUNO_TREE",
        {yuno: {key: y.key, id: y.id, node: y.node || "", service: y.service || "",
                label: y.label || y.id}},
        gobj
    );
    if(!child) {
        log_error(`${gobj_short_name(gobj)}: cannot create the gobj tree of '${y.key}'`);
        return -1;
    }
    priv.ytrees[y.key] = child;
    gobj_start(child);
    return 0;
}

/***************************************************************
 *  A gobj tree's command line, sent on this view's transport to
 *  the node of the tree's OWN yuno: its line names that yuno's id.
 *  Outside a session it is answered at once, with an error.
 ***************************************************************/
function ac_yuno_tree_request(gobj, event, kw, src)
{
    let priv = gobj.priv;
    let child = priv.ytrees[kw.key];
    if(!child || child !== src) {
        log_error(`${gobj_short_name(gobj)}: '${gobj_short_name(src)}' is not the gobj tree of '${kw.key}'`);
        return -1;
    }
    if(!kw.line) {
        log_error(`${gobj_short_name(gobj)}: gobj tree request of no line: '${kw.key}'`);
        return -1;
    }
    let y = gobj_read_attr(child, "yuno") || {};
    if(gobj_current_state(gobj) !== "ST_MONITORING") {
        gobj_send_event(src, "EV_YUNO_TREE_ANSWER", {
            what: kw.what, gclass: kw.gclass, seq: kw.seq,
            result: -1, comment: "", error_key: "monitor disconnected", data: null
        }, gobj);
        return 0;
    }
    send_request(gobj, kw.line, "ytree", kw.key, y.node, {
        ytree_what: kw.what, ytree_gclass: kw.gclass || "", ytree_seq: kw.seq,
        ytree_yuno: pause_id(y)
    });
    return 0;
}

/***************************************************************
 *  The reader closed a gobj tree's window. The child is the
 *  publisher of this event: it is destroyed on the next turn.
 ***************************************************************/
function ac_yuno_tree_closed(gobj, event, kw, src)
{
    gobj_post_event(gobj, "EV_DROP_YUNO_TREE", {key: kw.key}, gobj);
    return 0;
}

function ac_drop_yuno_tree(gobj, event, kw, src)
{
    drop_yuno_tree(gobj, kw.key);
    return 0;
}

/***************************************************************
 *  Pause or resume the readings of one yuno.
 ***************************************************************/
function ac_toggle_live(gobj, event, kw, src)
{
    let priv = gobj.priv;
    let y = priv.scenario ? priv.scenario.yunos.find((x) => x.key === kw.key) : null;
    if(!y) {
        log_error(`${gobj_short_name(gobj)}: pause of no yuno of the scenario: '${kw.key}'`);
        return -1;
    }
    let id = pause_id(y);
    let node = y.node || "";
    if(priv.paused[id]) {
        delete priv.paused[id];
    } else {
        priv.paused[id] = true;
    }
    paint_card(gobj, y.key);
    if(!priv.visible) {
        return 0;   /*  hidden, no watch: the next one is asked as it is  */
    }
    if(priv.push[node] !== false) {
        watch_node(gobj, node);
    } else if(!priv.paused[id]) {
        read_yuno(gobj, y);     /*  polled: no wait for the next tick  */
    }
    return 0;
}

/***************************************************************
 *  One reading of one yuno, live or paused.
 ***************************************************************/
function ac_read_once(gobj, event, kw, src)
{
    let priv = gobj.priv;
    let y = priv.scenario ? priv.scenario.yunos.find((x) => x.key === kw.key) : null;
    if(!y) {
        log_error(`${gobj_short_name(gobj)}: reading of no yuno of the scenario: '${kw.key}'`);
        return -1;
    }
    read_yuno(gobj, y);
    return 0;
}

function ac_visibility(gobj, event, kw, src)
{
    let priv = gobj.priv;
    priv.visible = !!(kw && kw.visible);
    if(gobj_current_state(gobj) !== "ST_MONITORING") {
        return 0;
    }
    if(priv.visible) {
        ask_run_state(gobj);
        arm_poll(gobj);
        send_watch(gobj);
        poll_tick(gobj);
    } else {
        clear_timeout(priv.gobj_timer);
        priv.last_tick = 0;
        send_unwatch(gobj);
    }
    return 0;
}

function ac_set_refresh(gobj, event, kw, src)
{
    let config = gobj_read_attr(gobj, "config_svc");
    if(!config) {
        log_error(`${gobj_short_name(gobj)}: no config service, cannot save the reading interval`);
        return -1;
    }
    agent_config_set_monitor(config, {refresh: kw.value});
    arm_poll(gobj);
    if(gobj_current_state(gobj) === "ST_MONITORING" && gobj.priv.visible) {
        send_watch(gobj);
    }
    return 0;
}

function ac_set_window(gobj, event, kw, src)
{
    let config = gobj_read_attr(gobj, "config_svc");
    if(!config) {
        log_error(`${gobj_short_name(gobj)}: no config service, cannot save the history window`);
        return -1;
    }
    agent_config_set_monitor(config, {window: kw.value});
    let rows = gobj.priv.rows;
    if(rows.length) {
        prune_history(rows, rows[rows.length - 1].tm, kw.value * 60);
        load_charts(gobj);
    }
    return 0;
}

function ac_clear_history(gobj, event, kw, src)
{
    gobj.priv.rows = [];
    gobj_start_charts(gobj);
    return 0;
}

function ac_edit_scenario(gobj, event, kw, src)
{
    open_editor(gobj);
    return 0;
}

function ac_cancel_edit(gobj, event, kw, src)
{
    gobj.priv.editing = false;
    render_status(gobj);
    return 0;
}

/***************************************************************
 *  Save the scenario written in the editor: in the control center
 *  when it keeps scenarios, asked first when it would write a
 *  scenario other than the one watched (one of that name is
 *  replaced); in this browser when it keeps none. Whatever is saved
 *  is written to C_AGENT_CONFIG, and shown from there
 *  (adopt_scenario).
 ***************************************************************/
function ac_save_scenario(gobj, event, kw, src)
{
    let priv = gobj.priv;
    let r = parse_scenario((kw && kw.text) || "");
    if(!r.ok) {
        set_edit_error(gobj, r.error);
        return -1;
    }
    let config = gobj_read_attr(gobj, "config_svc");
    if(!config) {
        log_error(`${gobj_short_name(gobj)}: no config service, cannot save the scenario`);
        return -1;
    }
    if(priv.cc_scenarios === false) {
        agent_config_set_monitor(config, {scenario: r.scenario, source: "local"});
        return 0;
    }
    let same = priv.source === "saved" && priv.scenario && priv.scenario.id === r.scenario.id;
    if(same) {
        /*  The same one, saved over the revision it was read at.  */
        return send_save(gobj, r.scenario, priv.scenario.revision || 0);
    }
    let shell = yui_shell_of(gobj);
    if(!shell) {
        log_error(`${gobj_short_name(gobj)}: no shell to confirm the save`);
        return -1;
    }
    let $msg = createElement2(
        ["div", {class: "MONITOR_CONFIRM_SAVE"}, [
            ["p", {i18n: "scenario confirm save as"}, t("scenario confirm save as")],
            ["p", {class: "has-text-weight-semibold mt-2 is-family-monospace"}, r.scenario.id]
        ]]
    );
    let text = kw.text;
    yui_shell_confirm_yesno(shell, $msg, {
        t: t, logical_class: "MONITOR_CONFIRM_SAVE_DIALOG", yes_label: "save", no_label: "cancel"
    }).then((yes) => {
        if(yes) {
            gobj_send_event(gobj, "EV_SAVE_CONFIRMED", {text: text}, gobj);
        }
    });
    return 0;
}

function ac_save_confirmed(gobj, event, kw, src)
{
    let r = parse_scenario((kw && kw.text) || "");
    if(!r.ok) {
        set_edit_error(gobj, r.error);
        return -1;
    }
    return send_save(gobj, r.scenario, 0);   /*  an overwrite asked for  */
}

function send_save(gobj, scenario, revision)
{
    let priv = gobj.priv;
    priv.pending_save = scenario;
    let kw = {scenario: scenario_document(scenario)};
    if(revision > 0) {
        kw.revision = revision;
    }
    if(cc_request(gobj, "save-scenario", kw, "cc_save") < 0) {
        priv.pending_save = null;
        set_edit_error(gobj, {key: "not connected to an agent", detail: ""});
        return -1;
    }
    set_edit_error(gobj, null);
    return 0;
}

function ac_new_scenario(gobj, event, kw, src)
{
    open_editor(gobj, true);
    return 0;
}

/***************************************************************
 *  Delete the scenario watched from the control center: asked in
 *  red first, its runs go with it.
 ***************************************************************/
function ac_delete_scenario(gobj, event, kw, src)
{
    let priv = gobj.priv;
    let shell = yui_shell_of(gobj);
    if(!priv.scenario || priv.source !== "saved" || !shell) {
        log_error(`${gobj_short_name(gobj)}: EV_DELETE_SCENARIO with no saved scenario shown`);
        return -1;
    }
    let id = priv.scenario.id;
    let $msg = createElement2(
        ["div", {class: "MONITOR_CONFIRM_DELETE"}, [
            ["p", {i18n: "scenario confirm delete"}, t("scenario confirm delete")],
            ["p", {class: "has-text-weight-semibold mt-2 is-family-monospace"}, id]
        ]]
    );
    yui_shell_confirm_danger(shell, $msg, {
        t: t, logical_class: "MONITOR_CONFIRM_DELETE_DIALOG",
        confirm_label: "scenario delete", cancel_label: "cancel"
    }).then((yes) => {
        if(yes) {
            gobj_send_event(gobj, "EV_DELETE_CONFIRMED", {scenario_id: id}, gobj);
        }
    });
    return 0;
}

function ac_delete_confirmed(gobj, event, kw, src)
{
    if(cc_request(gobj, "delete-scenario", {scenario_id: kw.scenario_id}, "cc_delete",
            {monitor_scenario: kw.scenario_id}) < 0) {
        set_error(gobj, "not connected to an agent", "");
    }
    return 0;
}

function ac_show_runs(gobj, event, kw, src)
{
    let priv = gobj.priv;
    if(!priv.scenario || priv.source !== "saved") {
        log_error(`${gobj_short_name(gobj)}: EV_SHOW_RUNS with no saved scenario shown`);
        return -1;
    }
    if(cc_request(gobj, "scenario-runs", {scenario_id: priv.scenario.id}, "cc_runs",
            {monitor_scenario: priv.scenario.id}) < 0) {
        set_error(gobj, "not connected to an agent", "");
    }
    return 0;
}

/***************************************************************
 *  What the last action answered, step by step -- a report is
 *  worth nothing more than this.
 ***************************************************************/
function ac_show_output(gobj, event, kw, src)
{
    let c = gobj.priv.control;
    if(!c || !c.outputs || !c.outputs.length) {
        log_error(`${gobj_short_name(gobj)}: EV_SHOW_OUTPUT with no answer to show`);
        return -1;
    }
    show_json_dialog(gobj, "MONITOR_OUTPUT_DIALOG", `monitor ${c.control}`,
        gobj.priv.scenario ? gobj.priv.scenario.id : "", c.outputs);
    return 0;
}

function ac_toggle_hide_disabled(gobj, event, kw, src)
{
    let priv = gobj.priv;
    priv.hide_disabled = !priv.hide_disabled;
    let config = gobj_read_attr(gobj, "config_svc");
    if(config) {
        agent_config_set_monitor(config, {hide_disabled: priv.hide_disabled});
    }
    paint_hide_disabled(gobj);
    build_graph(gobj);
    build_cards(gobj);
    paint_all_cards(gobj);
    return 0;
}

function ac_set_view_mode(gobj, event, kw, src)
{
    let priv = gobj.priv;
    let mode = kw && kw.mode;
    if(mode !== "graph" && mode !== "cards") {
        log_error(`${gobj_short_name(gobj)}: EV_SET_VIEW_MODE of no mode: '${mode}'`);
        return -1;
    }
    priv.view_mode = mode;
    render_status(gobj);
    paint_all_cards(gobj);
    load_charts(gobj);
    return 0;
}

/***************************************************************
 *  The scenario watched changed in C_AGENT_CONFIG: show it.
 ***************************************************************/
function ac_scenario_changed(gobj, event, kw, src)
{
    adopt_scenario(gobj);
    sync_route(gobj);
    return 0;
}

/***************************************************************
 *  What the user may do changed: the controls it is offered are
 *  built again (the actions, edit and delete, a card's tools).
 ***************************************************************/
function ac_permissions_changed(gobj, event, kw, src)
{
    render_all(gobj);
    return 0;
}

/***************************************************************
 *  A click on a card focuses it (again: clears it); "" clears.
 ***************************************************************/
function ac_focus_yuno(gobj, event, kw, src)
{
    let priv = gobj.priv;
    let key = kw.key || "";
    if(key && !priv.cards[key]) {
        log_warning(`${gobj_short_name(gobj)}: no card '${key}' to focus`);
        key = "";
    }
    priv.focus = (key === priv.focus) ? "" : key;
    apply_focus(gobj);
    return 0;
}

/***************************************************************
 *  The series of a chart (its uPlot legend) shown, or hidden again.
 ***************************************************************/
function ac_toggle_series(gobj, event, kw, src)
{
    let priv = gobj.priv;
    let name = kw.chart || "";
    if(!priv.series_ui[name]) {
        log_error(`${gobj_short_name(gobj)}: no chart '${name}' to show the series of`);
        return -1;
    }
    priv.series_open[name] = !priv.series_open[name];
    paint_series_toggle(gobj, name);
    return 0;
}

/***************************************************************
 *  A card learnt it has (or has not) a queue row: the graph is laid
 *  out again with the cards' new heights.
 ***************************************************************/
function ac_relayout(gobj, event, kw, src)
{
    let priv = gobj.priv;
    priv.relayout_posted = false;
    build_graph(gobj);
    build_cards(gobj);
    paint_all_cards(gobj);
    gobj_start_charts(gobj);    /*  a yuno with a queue has its series  */
    return 0;
}

/***************************************************************
 *  A scenario run ended in the control center -- one of a console,
 *  or its own stop of a max_run: what the scenario shown is doing,
 *  and when it stops, are read again.
 ***************************************************************/
function ac_run_ended(gobj, event, kw, src)
{
    ask_run_state(gobj);
    return 0;
}

/***************************************************************
 *  The shell moved. On this view's route, the subpath is the saved
 *  scenario to show: one that is not the one shown is asked of the
 *  control center (a link sent to somebody, a reload, Back); none is
 *  the one shown, written into the url so it can be copied.
 ***************************************************************/
function ac_route_changed(gobj, event, kw, src)
{
    let priv = gobj.priv;
    if(!kw || kw.base !== LIVE_ROUTE) {
        priv.on_route = false;
        return 0;
    }
    priv.on_route = true;
    let seg = String(kw.subpath || "").split("/")[0];
    let id = "";
    try {
        id = decodeURIComponent(seg);
    } catch(e) {
        log_warning(`${gobj_short_name(gobj)}: a scenario id in the route that is not ` +
            `an encoded name: '${seg}'`);
    }
    priv.route_id = id;
    if(!id) {
        sync_route(gobj);
        return 0;
    }
    if(priv.scenario && priv.source === "saved" && priv.scenario.id === id) {
        return 0;
    }
    if(cc_request(gobj, "scenarios", {scenario_id: id}, "cc_open", {monitor_scenario: id}) < 0) {
        set_error(gobj, "not connected to an agent", "");
    }
    return 0;
}

/*  The url says the scenario shown: its id when the control center
 *  keeps it, none for one of this browser or of the ticked yunos.
 *  Code-decided, so it replaces: Back goes where the user came from.  */
function sync_route(gobj)
{
    let priv = gobj.priv;
    let shell = yui_shell_of(gobj);
    if(!priv.on_route || !shell) {
        return;
    }
    let id = (priv.scenario && priv.source === "saved") ? priv.scenario.id : "";
    if(id === priv.route_id) {
        return;
    }
    priv.route_id = id;
    yui_shell_navigate(shell, id ? `${LIVE_ROUTE}/${encodeURIComponent(id)}` : LIVE_ROUTE,
        {replace: true});
}

/***************************************************************
 *  Propose the links of the scenario being monitored from the
 *  configs of its yunos. A new request forgets the one before it.
 ***************************************************************/
function ac_propose_links(gobj, event, kw, src)
{
    let priv = gobj.priv;
    priv.discovery = {pending: {}, configs: {}, failed: []};
    for(let y of priv.scenario.yunos) {
        priv.discovery.pending[y.key] = true;
    }
    for(let y of priv.scenario.yunos) {
        send_request(gobj, lines.config(y), "config", y.key, y.node);
    }
    render_propose(gobj);
    return 0;
}

/***************************************************************
 *  A control button: ask first, showing what will be sent. The
 *  answer of the dialog is an OS notification: it only becomes an
 *  event.
 ***************************************************************/
function ac_test_control(gobj, event, kw, src)
{
    let priv = gobj.priv;
    let control = (kw && kw.control) || "";
    if(!priv.scenario || scenario_controls(priv.scenario).indexOf(control) < 0) {
        log_error(`${gobj_short_name(gobj)}: EV_TEST_CONTROL of no control of this test: '${control}'`);
        return -1;
    }
    /*  Its button is disabled then: whoever sent it, sent it in the
     *  wrong situation.  */
    let why = control_refusal(gobj, control);
    if(why) {
        log_warning(`${gobj_short_name(gobj)}: EV_TEST_CONTROL '${control}' refused: ${why}`);
        return -1;
    }
    let shell = yui_shell_of(gobj);
    if(!shell) {
        log_error(`${gobj_short_name(gobj)}: no shell to confirm the control '${control}'`);
        return -1;
    }
    let plan_lines = control_plan(gobj, control).map((p) =>
        (p.node ? `[${node_label(priv.scenario, p.node)}] ` : "") + p.line);
    let who = run_by_control_center(gobj) ? "scenario run by the control center" : "scenario run from here";
    let $msg = createElement2(
        ["div", {class: "MONITOR_CONFIRM"}, [
            ["p", {class: "MONITOR_CONFIRM_TEXT",
                   i18n: /* i18n: C_AGENT_MONITOR_CONFIRM_I18N_KEYS */ `monitor confirm ${control}`},
                t(/* i18n: C_AGENT_MONITOR_CONFIRM_I18N_KEYS */ `monitor confirm ${control}`)],
            ["p", {class: "MONITOR_CONFIRM_WHO is-size-7 has-text-grey mt-2", i18n: who}, t(who)],
            ["p", {class: "MONITOR_CONFIRM_LIST_TITLE is-size-7 has-text-weight-semibold mt-3",
                   i18n: "monitor commands that will run"}, t("monitor commands that will run")],
            ["pre", {class: "MONITOR_CONFIRM_COMMANDS is-size-7 has-text-left"}, plan_lines.join("\n")]
        ]]
    );
    /*  The control's own key, built from its name  */
    let label = `monitor ${control}`;
    let asked = DANGEROUS_CONTROLS.indexOf(control) >= 0
        ? yui_shell_confirm_danger(shell, $msg, {
            t: t, logical_class: "MONITOR_CONFIRM_DIALOG",
            confirm_label: /* i18n: C_AGENT_MONITOR_I18N_KEYS */ label
        })
        : yui_shell_confirm_yesno(shell, $msg, {
            t: t, logical_class: "MONITOR_CONFIRM_DIALOG",
            yes_label: /* i18n: C_AGENT_MONITOR_I18N_KEYS */ label, no_label: "cancel"
        });
    asked.then((yes) => {
        if(yes) {
            gobj_send_event(gobj, "EV_TEST_CONFIRMED", {control: control}, gobj);
        }
    });
    return 0;
}

/***************************************************************
 *  Confirmed: send the plan, in order, over the one link.
 ***************************************************************/
function ac_test_confirmed(gobj, event, kw, src)
{
    let priv = gobj.priv;
    let control = kw.control;
    if(priv.control && priv.control.running) {
        log_warning(`${gobj_short_name(gobj)}: control '${control}' confirmed while ` +
            `'${priv.control.control}' runs, not sent`);
        return 0;
    }
    /*  The state may have moved while the dialog was open (a run of
     *  another console ended): what no longer fits is not sent.  */
    let why = control_refusal(gobj, control);
    if(why) {
        log_warning(`${gobj_short_name(gobj)}: control '${control}' confirmed, no longer fits ` +
            `(${why}), not sent`);
        priv.control = {control: control, ok: false, text: "",
                        text_key: `monitor control refused ${why}`, outputs: []};
        render_status(gobj);
        return 0;
    }
    priv.control = {
        control:  control,
        seq:      ++priv.control_seq,
        phase:    "",
        pending:  0,
        deadline: 0,
        running:  true,
        ok:       true,
        text:     "",
        text_key: "",
        outputs:  [],
        by_cc:    run_by_control_center(gobj)
    };
    return control_phase(gobj, control === "restart" ? "stop" : control);
}

/***************************************************************
 *  A click on the switch of a card: the other way round from what
 *  the yuno does now, at once (no confirmation: it is one yuno, and
 *  what a click does is in its title).
 ***************************************************************/
function ac_switch_yuno(gobj, event, kw, src)
{
    let priv = gobj.priv;
    let key = (kw && kw.key) || "";
    let y = priv.scenario ? priv.scenario.yunos.find((x) => x.key === key) : null;
    if(!y || !y.switch) {
        log_error(`${gobj_short_name(gobj)}: EV_SWITCH_YUNO of no switch of this scenario: '${key}'`);
        return -1;
    }
    let control = switch_control(gobj, y);
    /*  Its switch is disabled then: whoever sent it, sent it in the
     *  wrong situation.  */
    let why = control_refusal(gobj, control);
    if(why) {
        log_warning(`${gobj_short_name(gobj)}: EV_SWITCH_YUNO '${control}' of '${key}' refused: ${why}`);
        return -1;
    }
    priv.control = {
        control:  control,
        key:      key,
        seq:      ++priv.control_seq,
        phase:    "",
        pending:  0,
        deadline: 0,
        running:  true,
        ok:       true,
        text:     "",
        text_key: "",
        outputs:  [],
        by_cc:    run_by_control_center(gobj)
    };
    return control_phase(gobj, control);
}

/***************************************************************
 *  The dialog was answered after the link went down: nothing was
 *  sent, and the operator is told so.
 ***************************************************************/
function ac_test_not_sent(gobj, event, kw, src)
{
    log_warning(`${gobj_short_name(gobj)}: control '${kw.control}' confirmed out of session, not sent`);
    gobj.priv.control = {control: kw.control, ok: false, text: "", text_key: "", not_sent: true,
                         outputs: []};
    render_status(gobj);
    return 0;
}

/***************************************************************
 *  The shell switched language: what carries its key is re-read;
 *  the chart legends and the state tooltips are rebuilt.
 ***************************************************************/
function ac_language_changed(gobj, event, kw, src)
{
    let $c = gobj_read_attr(gobj, "$container");
    if($c) {
        refresh_language($c, t);
    }
    relabel_select(gobj.priv.$refresh);
    relabel_select(gobj.priv.$window);
    paint_all_cards(gobj);
    render_status(gobj);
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
     *  EV_ON_CLOSE is a DROP, and exists only while monitoring: the
     *  view stops listening to a link before it leaves it on purpose.
     *---------------------------------------------*/
    const common = [
        ["EV_VISIBILITY",           ac_visibility,          null],
        ["EV_SET_REFRESH",          ac_set_refresh,         null],
        ["EV_SET_WINDOW",           ac_set_window,          null],
        ["EV_CLEAR_HISTORY",        ac_clear_history,       null],
        ["EV_EDIT_SCENARIO",        ac_edit_scenario,       null],
        ["EV_CANCEL_EDIT",          ac_cancel_edit,         null],
        ["EV_SAVE_SCENARIO",        ac_save_scenario,       null],
        ["EV_SAVE_CONFIRMED",       ac_save_confirmed,      null],
        ["EV_NEW_SCENARIO",         ac_new_scenario,        null],
        ["EV_DELETE_SCENARIO",      ac_delete_scenario,     null],
        ["EV_DELETE_CONFIRMED",     ac_delete_confirmed,    null],
        ["EV_SHOW_RUNS",            ac_show_runs,           null],
        ["EV_SHOW_OUTPUT",          ac_show_output,         null],
        ["EV_SET_VIEW_MODE",        ac_set_view_mode,       null],
        ["EV_TOGGLE_HIDE_DISABLED", ac_toggle_hide_disabled, null],
        ["EV_MONITOR_SCENARIO_CHANGED", ac_scenario_changed, null],
        /*  the control center's answers come in any state (cc_answer);
         *  a reading's only matters while monitoring  */
        ["EV_MT_COMMAND_ANSWER",    ac_mt_command_answer,   null],
        ["EV_LANGUAGE_CHANGED",     ac_language_changed,    null],
        ["EV_ROUTE_CHANGED",        ac_route_changed,       null],
        ["EV_CC_PERMISSIONS_CHANGED", ac_permissions_changed, null],
        ["EV_SCENARIO_RUN_ENDED",   ac_run_ended,           null],
        ["EV_RELAYOUT",             ac_relayout,            null],
        ["EV_FOCUS_YUNO",           ac_focus_yuno,          null],
        ["EV_TOGGLE_SERIES",        ac_toggle_series,       null],
        /*  a gobj tree stays open across a drop: its requests are
         *  answered in any state  */
        ["EV_OPEN_YUNO_TREE",       ac_open_yuno_tree,      null],
        ["EV_YUNO_TREE_REQUEST",    ac_yuno_tree_request,   null],
        ["EV_YUNO_TREE_CLOSED",     ac_yuno_tree_closed,    null],
        ["EV_DROP_YUNO_TREE",       ac_drop_yuno_tree,      null]
    ];
    const states = [
        ["ST_DISCONNECTED", [
            ["EV_CONNECT",              ac_connect,             "ST_CONNECTING"],
            ["EV_TEST_CONFIRMED",       ac_test_not_sent,       null],
            ...common
        ]],
        ["ST_CONNECTING", [
            ["EV_CONNECT",              ac_connect,             null],
            ["EV_DISCONNECT",           ac_disconnect,          "ST_DISCONNECTED"],
            ["EV_ON_OPEN",              ac_on_open,             "ST_MONITORING"],
            ["EV_ON_OPEN_ERROR",        ac_on_open_error,       null],
            ["EV_LINK_FAILED",          ac_link_failed,         "ST_DISCONNECTED"],
            ["EV_TEST_CONFIRMED",       ac_test_not_sent,       null],
            ...common
        ]],
        ["ST_MONITORING", [
            ["EV_CONNECT",              ac_connect,             "ST_CONNECTING"],
            ["EV_DISCONNECT",           ac_disconnect,          "ST_DISCONNECTED"],
            ["EV_ON_CLOSE",             ac_on_close_drop,       "ST_CONNECTING"],
            ["EV_MT_STATS_ANSWER",      ac_mt_stats_answer,     null],
            ["EV_TIMEOUT_PERIODIC",     ac_timeout_periodic,    null],
            ["EV_YUNO_STATS",           ac_yuno_stats,          null],
            ["EV_TOGGLE_LIVE",          ac_toggle_live,         null],
            ["EV_READ_ONCE",            ac_read_once,           null],
            ["EV_TEST_CONTROL",         ac_test_control,        null],
            ["EV_TEST_CONFIRMED",       ac_test_confirmed,      null],
            ["EV_SWITCH_YUNO",          ac_switch_yuno,         null],
            ["EV_PROPOSE_LINKS",        ac_propose_links,       null],
            ...common
        ]]
    ];

    /*---------------------------------------------*
     *          Events
     *---------------------------------------------*/
    const event_types = [
        ["EV_CONNECT",              0],
        ["EV_DISCONNECT",           0],
        ["EV_ON_OPEN",              0],
        ["EV_ON_CLOSE",             0],
        ["EV_ON_OPEN_ERROR",        0],
        ["EV_LINK_FAILED",          0],
        ["EV_MT_STATS_ANSWER",      0],
        ["EV_MT_COMMAND_ANSWER",    0],
        ["EV_TIMEOUT_PERIODIC",     0],
        ["EV_VISIBILITY",           0],
        ["EV_SET_REFRESH",          0],
        ["EV_SET_WINDOW",           0],
        ["EV_CLEAR_HISTORY",        0],
        ["EV_EDIT_SCENARIO",        0],
        ["EV_CANCEL_EDIT",          0],
        ["EV_SAVE_SCENARIO",        0],
        ["EV_LANGUAGE_CHANGED",     0],
        ["EV_ROUTE_CHANGED",        0],
        ["EV_CC_PERMISSIONS_CHANGED", 0],
        ["EV_SCENARIO_RUN_ENDED",   0],
        ["EV_RELAYOUT",             0],
        ["EV_FOCUS_YUNO",           0],
        ["EV_TOGGLE_SERIES",        0],
        ["EV_TEST_CONTROL",         0],
        ["EV_TEST_CONFIRMED",       0],
        ["EV_SWITCH_YUNO",          0],
        ["EV_PROPOSE_LINKS",        0],
        ["EV_YUNO_STATS",           0],
        ["EV_SAVE_CONFIRMED",       0],
        ["EV_NEW_SCENARIO",         0],
        ["EV_DELETE_SCENARIO",      0],
        ["EV_DELETE_CONFIRMED",     0],
        ["EV_SHOW_RUNS",            0],
        ["EV_SHOW_OUTPUT",          0],
        ["EV_SET_VIEW_MODE",        0],
        ["EV_TOGGLE_HIDE_DISABLED", 0],
        ["EV_TOGGLE_LIVE",          0],
        ["EV_READ_ONCE",            0],
        ["EV_OPEN_YUNO_TREE",       0],
        ["EV_YUNO_TREE_REQUEST",    0],
        ["EV_YUNO_TREE_CLOSED",     0],
        ["EV_DROP_YUNO_TREE",       0],
        ["EV_MONITOR_SCENARIO_CHANGED", 0]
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
function register_c_agent_monitor()
{
    return create_gclass(GCLASS_NAME);
}

export { register_c_agent_monitor };
