/***********************************************************************
 *          c_agent_users.wiring.test.js
 *
 *      The Users tab (C_AGENT_USERS) driven through its FSM, with the
 *      link, the shell and the table replaced by doubles: what it SENDS
 *      for each action, in which order, and what it does with each kind
 *      of answer -- the control center's dispatch ack, a refused
 *      dispatch, the yuno's answer, a late one, none at all.
 *
 *          Copyright (c) 2026, ArtGins.
 *          All Rights Reserved.
 ***********************************************************************/
import {describe, test, expect, beforeAll, beforeEach, vi} from "vitest";
import {install_dom_double} from "../test/dom_double.js";
import {NODE_STACKS, with_node_stack} from "../test/node_stacks.js";

install_dom_double();

/*  The toolbar of the view is a yui_toolbar() (one row that scrolls
 *  sideways), which watches its width with a ResizeObserver: the
 *  document double has none.  */
if(typeof globalThis.ResizeObserver === "undefined") {
    globalThis.ResizeObserver = class {
        observe() {
        }
        unobserve() {
        }
        disconnect() {
        }
    };
}

/*  What the confirm dialogs answer, and what they were asked.  */
const confirm = {answer: true, asked: []};
const modals = [];
vi.mock("@yuneta/gobj-ui/src/shell_modals.js", () => ({
    yui_shell_show_modal: (shell, $content, opts) => {
        const modal = {$content, opts, closed: false};
        modals.push(modal);
        return {close() {
            modal.closed = true;
        }};
    },
    yui_shell_confirm_yesno: (shell, $msg, opts) => {
        confirm.asked.push({kind: "yesno", opts});
        return Promise.resolve(confirm.answer);
    },
    yui_shell_confirm_danger: (shell, $msg, opts) => {
        confirm.asked.push({kind: "danger", opts});
        return Promise.resolve(confirm.answer);
    },
}));

const test_shell = {shell: null};
const navigated = [];
vi.mock("@yuneta/gobj-ui/src/c_yui_shell.js", () => ({
    yui_shell_of: () => test_shell.shell,
    yui_shell_navigate: (shell, route) => {
        navigated.push(route);
    },
}));

vi.mock("@yuneta/gobj-ui/src/yui_tabulator_i18n.js", () => ({
    yui_tabulator_lang: () => ({}),
    yui_tabulator_relocalize: () => {},
    /*  read by yui_table_standard.js, the standard table  */
    yui_tabulator_name_filters: () => {},
}));

vi.mock("@yuneta/gobj-ui/src/yui_inputs.js", () => ({
    attach_clear: () => {},
}));

vi.mock("tabulator-tables", () => ({
    TabulatorFull: class {
        constructor(el, options) {
            this.options = options;
            this.data = [];
            this.handlers = {};
        }
        on(ev, fn) {
            this.handlers[ev] = fn;
            if(ev === "tableBuilt") {
                fn();
            }
        }
        setData(d) {
            this.data = d;
        }
        setFilter() {}
        clearFilter() {}
        setColumns() {}
        redraw() {}
        destroy() {}
    }
}));

const {
    SDATA, SDATA_END, data_type_t, event_flag_t,
    gclass_create,
    gobj_start_up, gobj_create_yuno, gobj_create, gobj_create_service,
    gobj_start, gobj_send_event, gobj_publish_event, gobj_current_state, gobj_change_state,
    gobj_read_attr, gobj_write_attr,
    register_c_timer,
    set_log_callback,
} = await import("@yuneta/gobj-js");
const {register_c_agent_users} = await import("./c_agent_users.js");
const {register_c_agent_link} = await import("./c_agent_link.js");
const {en} = await import("./locales/en.js");
const {es} = await import("./locales/es.js");

const NODE = "node_1";
const YUNO = "1996";

const logged = [];
const sent = [];

function iev_command_parser(gobj, command, kw, src)
{
    sent.push({command, kw});
    return null;
}

let yuno = null;
let host = null;
let link = null;
let iev = null;
let n_views = 0;

beforeAll(() => {
    gobj_start_up(null, null, null, null, null, null, null);
    set_log_callback((level, msg) => {
        logged.push({level: String(level), msg: String(msg)});
    });
    register_c_timer();
    register_c_agent_users();
    register_c_agent_link();

    gclass_create("C_TEST_HOST", [], [["ST_IDLE", []]], {}, 0, [SDATA_END()], {}, 0, 0, 0, 0);
    gclass_create("C_TEST_SHELL", [["EV_LANGUAGE_CHANGED", event_flag_t.EVF_OUTPUT_EVENT],
                                   ["EV_ROUTE_CHANGED", event_flag_t.EVF_OUTPUT_EVENT]],
        [["ST_IDLE", []]], {}, 0, [SDATA_END()], {}, 0, 0, 0, 0);
    gclass_create("C_TEST_IEV", [], [["ST_SESSION", []], ["ST_DISCONNECTED", []]],
        {mt_command_parser: iev_command_parser}, 0, [SDATA_END()], {}, 0, 0, 0, 0);
    gclass_create(
        "C_TEST_LINK",
        [
            ["EV_ON_OPEN",           event_flag_t.EVF_OUTPUT_EVENT],
            ["EV_ON_CLOSE",          event_flag_t.EVF_OUTPUT_EVENT],
            ["EV_MT_COMMAND_ANSWER", event_flag_t.EVF_OUTPUT_EVENT]
        ],
        [["ST_IDLE", []]],
        {}, 0,
        [SDATA(data_type_t.DTP_POINTER, "iev", 0, null, "session"), SDATA_END()],
        {}, 0, 0, 0, 0
    );

    yuno = gobj_create_yuno("users_yuno", "C_TEST_HOST", {});
    gobj_start(yuno);
    iev = gobj_create_service("iev", "C_TEST_IEV", {}, yuno);
    gobj_change_state(iev, "ST_SESSION");
    link = gobj_create_service("agent_link", "C_TEST_LINK", {iev: iev}, yuno);
    test_shell.shell = gobj_create_service("shell", "C_TEST_SHELL", {}, yuno);
    host = gobj_create("host", "C_TEST_HOST", {}, yuno);
});

beforeEach(() => {
    logged.length = 0;
    sent.length = 0;
    modals.length = 0;
    confirm.answer = true;
    confirm.asked.length = 0;
    navigated.length = 0;
    gobj_change_state(iev, "ST_SESSION");
});

function errors()
{
    return logged.filter((l) => l.level === "error").map((l) => l.msg);
}

function warnings()
{
    return logged.filter((l) => l.level === "warning").map((l) => l.msg);
}

/*  A new tab, started with the session up: its load is in flight.  */
function new_view()
{
    const v = gobj_create(`users_${++n_views}`, "C_AGENT_USERS",
        {node: NODE, yuno_id: YUNO, yuno_label: "controlcenter^artgins.com"}, host);
    gobj_start(v);
    return v;
}

/*  The inner command of a request: `command="users"` in its cmd2agent.  */
function inner(req)
{
    const m = /command="([^"]+)"/.exec(req.kw.cmd2agent);
    return m ? m[1] : "";
}

function service_of(req)
{
    const m = /service="([^"]+)"/.exec(req.kw.cmd2agent);
    return m ? m[1] : "";
}

/*  An answer to `req`, the way the link re-publishes it: the request's
 *  own __md_iev__ echoed, with the frame of the hop that answers.  */
function answer(view, req, {result = 0, data = null, comment = "", outer = "command-yuno"} = {})
{
    gobj_send_event(view, "EV_MT_COMMAND_ANSWER", {
        result: result,
        comment: comment,
        data: data,
        __md_iev__: Object.assign({}, req.kw.__md_iev__, {
            command_stack: [{command: outer, kw: {}}]
        })
    }, link);
}

/*  The dispatch ack of the control center, then the yuno's answer.  */
function reply(view, req, opts)
{
    answer(view, req, {outer: "command-agent", comment: "Command sent to 1 nodes"});
    answer(view, req, opts);
}

const SERVICES = [
    {service: "__yuno__", gclass: "C_YUNO"},
    {service: "authz", gclass: "C_AUTHZ"},
    {service: "treedb_authzs", gclass: "C_NODE"},
    {service: "controlcenter", gclass: "C_CONTROLCENTER"}
];
const USERS = [
    {id: "yuneta", roles: [{id: "root", topic_name: "roles", hook_name: "users"}],
     disabled: false, time: 1789920406, __sessions: {}, __md_treedb__: {immutable: true}},
    {id: "operator@example.com", roles: ["roles^root^users"], disabled: false,
     time: 1790000000, __sessions: {a: {}}}
];
const ROLES = [
    {id: "root", description: "Super-Owner of system", service: "*", realm_id: "*"},
    {id: "controlcenter", description: "Controlcenter", service: "controlcenter",
     permission: "*", users: ["users^yuneta_agent@artgins.com"]}
];
/*  What the controlcenter declares (`authzs` of the service)  */
const AUTHZS = [
    {id: "command-agent", description: "Command an agent", parameters: []},
    {id: "read-scenarios", description: "Read scenarios", parameters: [{id: "scenario_id"}]},
    {id: "run-scenarios", description: "Run scenarios", parameters: [{id: "scenario_id"}]}
];

/*  Take a new tab to READY, the store read and this yuno its master.  */
function ready_view(master = true)
{
    const v = new_view();
    expect(sent.map(inner)).toEqual(["services"]);
    reply(v, sent[0], {data: SERVICES});
    const [users, roles, info] = sent.slice(1);
    reply(v, users, {data: USERS});
    reply(v, roles, {data: ROLES});
    reply(v, info, {data: {master: master}});
    /*  then what the services of the roles declare: one, controlcenter  */
    expect(sent.slice(4).map((r) => [service_of(r), inner(r)])).toEqual([["controlcenter", "authzs"]]);
    reply(v, sent[4], {data: AUTHZS});
    expect(gobj_current_state(v)).toBe("ST_READY");
    sent.length = 0;
    return v;
}

describe("reading a users store", () => {

    test("services first, then users, roles and treedb-info, each ack dropped", () => {
        const v = new_view();
        expect(gobj_current_state(v)).toBe("ST_LOADING");
        expect(sent.length).toBe(1);
        expect(sent[0].command).toBe("command-agent");
        expect(sent[0].kw.agent_id).toBe(NODE);
        expect(sent[0].kw.cmd2agent).toBe('command-yuno id="1996" service="__yuno__" command="services"');

        answer(v, sent[0], {outer: "command-agent", comment: "Command sent to 1 nodes"});
        expect(sent.length).toBe(1);        /*  an ack is not the answer  */

        answer(v, sent[0], {data: SERVICES});
        expect(sent.slice(1).map((r) => [service_of(r), inner(r)])).toEqual([
            ["authz", "users"], ["authz", "roles"], ["treedb_authzs", "treedb-info"]
        ]);
        reply(v, sent[1], {data: USERS});
        reply(v, sent[2], {data: ROLES});
        expect(gobj_current_state(v)).toBe("ST_LOADING");
        reply(v, sent[3], {data: {master: true}});
        expect(gobj_current_state(v)).toBe("ST_LOADING");
        reply(v, sent[4], {data: AUTHZS});

        expect(gobj_current_state(v)).toBe("ST_READY");
        expect(v.priv.authzs.controlcenter.map((a) => a.id))
            .toEqual(["command-agent", "read-scenarios", "run-scenarios"]);
        expect(v.priv.users.map((u) => u.id)).toEqual(["yuneta", "operator@example.com"]);
        expect(v.priv.users[0].immutable).toBe(true);
        expect(v.priv.roles.map((r) => r.id)).toEqual(["controlcenter", "root"]);
        expect(v.priv.master).toBe(true);
        expect(gobj_read_attr(v, "tabulator").data.length).toBe(2);
        /*  When it was created: the clock of 24 hours, whatever the language  */
        const col = gobj_read_attr(v, "tabulator").options.columns.find((c) => c.field === "time");
        const when = col.formatter({getValue: () => 1790000000});
        expect(when).toMatch(/\b\d{2}:\d{2}:\d{2}\b/);
        expect(when).not.toMatch(/AM|PM/i);
        expect(errors()).toEqual([]);
    });

    test("a yuno with no users store says so and asks nothing more", () => {
        const v = new_view();
        reply(v, sent[0], {data: [{service: "authz", gclass: "C_AUTHZ"}]});
        expect(sent.length).toBe(1);
        expect(gobj_current_state(v)).toBe("ST_NO_USERS");
        expect(errors()).toEqual([]);
    });

    test("an agent too old for treedb-info leaves the master unknown, not a failure", () => {
        const v = new_view();
        reply(v, sent[0], {data: SERVICES});
        reply(v, sent[1], {data: USERS});
        reply(v, sent[2], {data: ROLES});
        reply(v, sent[3], {result: -1, comment: "command not available"});
        /*  A service that does not say what it declares is not a failure
         *  either: the role sheet does not check it  */
        reply(v, sent[4], {result: -1, comment: "command not available"});
        expect(gobj_current_state(v)).toBe("ST_READY");
        expect(v.priv.authzs.controlcenter).toBe(undefined);
        expect(v.priv.master).toBe(null);
        expect(v.priv.message).toBe(null);
    });

    test("a refused dispatch is the answer: the read fails and says why", () => {
        const v = new_view();
        answer(v, sent[0], {outer: "command-agent", result: -1, comment: "Agent not found"});
        expect(gobj_current_state(v)).toBe("ST_NO_USERS");
        expect(v.priv.message).toEqual({kind: "error", key: "users not read", text: "Agent not found"});
    });

    test("a read never answered is settled by its deadline, and a late answer is dropped", () => {
        const v = new_view();
        const first = sent[0];
        gobj_send_event(v, "EV_TIMEOUT", {}, v);
        expect(warnings().length).toBe(1);
        expect(warnings()[0]).toMatch(/not answered by node 'node_1' in 30 s/);
        expect(gobj_current_state(v)).toBe("ST_NO_USERS");

        answer(v, first, {data: SERVICES});
        expect(warnings()[1]).toMatch(/answer of a batch that is over/);
        expect(gobj_current_state(v)).toBe("ST_NO_USERS");
    });

    test("mounted on the workspace's home route, with no yuno, it asks nothing", () => {
        /*  An empty agent_id would reach the FIRST agent of the control center.  */
        const v = gobj_create(`users_${++n_views}`, "C_AGENT_USERS", {node: "", yuno_id: ""}, host);
        gobj_start(v);
        expect(sent).toEqual([]);
        expect(gobj_current_state(v)).toBe("ST_IDLE");
        expect(errors()).toEqual([]);
    });

    test("the answers of another yuno's tab are not ours", () => {
        const v = new_view();
        const other = JSON.parse(JSON.stringify(sent[0]));
        other.kw.__md_iev__.console_yuno = "1997";
        answer(v, other, {data: SERVICES});
        expect(sent.length).toBe(1);
        expect(gobj_current_state(v)).toBe("ST_LOADING");
    });
});

describe("writing users", () => {

    test("create: the user alone, then one link per role, then the store is read again", () => {
        const v = ready_view();
        gobj_send_event(v, "EV_CREATE_USER",
            {username: " new@artgins.com ", roles: ["root", "controlcenter"], disabled: true}, v);
        expect(gobj_current_state(v)).toBe("ST_WRITING");
        expect(sent.length).toBe(1);
        expect(inner(sent[0])).toBe("create-user");
        expect(sent[0].kw.username).toBe("new@artgins.com");
        expect(sent[0].kw.disabled).toBe(true);
        expect(sent[0].kw.role).toBe(undefined);    /*  a role here would be the only one  */

        reply(v, sent[0], {comment: "controlcenter^artgins.com: User created: new@artgins.com"});
        const links = sent.slice(1);
        expect(links.map((r) => [service_of(r), inner(r), r.kw.parent_ref, r.kw.child_ref])).toEqual([
            ["treedb_authzs", "link-nodes", "roles^root^users", "users^new@artgins.com"],
            ["treedb_authzs", "link-nodes", "roles^controlcenter^users", "users^new@artgins.com"]
        ]);
        reply(v, links[0]);
        reply(v, links[1]);

        /*  Read again, without asking which service keeps the users.  */
        expect(gobj_current_state(v)).toBe("ST_LOADING");
        expect(sent.slice(3).map(inner)).toEqual(["users", "roles", "treedb-info"]);
        expect(v.priv.message).toEqual(
            {kind: "ok", text: "controlcenter^artgins.com: User created: new@artgins.com"});
        expect(errors()).toEqual([]);
    });

    test("create: a refused user stops there, no role is linked", () => {
        const v = ready_view();
        gobj_send_event(v, "EV_CREATE_USER", {username: "x@y", roles: ["root"], disabled: false}, v);
        reply(v, sent[0], {result: -1, comment: "READ-ONLY replica, the users store cannot be written here"});
        expect(sent.slice(1).map(inner)).toEqual(["users", "roles", "treedb-info"]);
        expect(v.priv.message.kind).toBe("error");
        expect(v.priv.message.key).toBe("users write failed");
        expect(v.priv.message.text).toMatch(/READ-ONLY replica/);
    });

    test("create: a bad or existing username sends nothing", () => {
        const v = ready_view();
        gobj_send_event(v, "EV_CREATE_USER", {username: "jane doe", roles: [], disabled: false}, v);
        gobj_send_event(v, "EV_CREATE_USER", {username: "yuneta", roles: [], disabled: false}, v);
        expect(sent).toEqual([]);
        expect(gobj_current_state(v)).toBe("ST_READY");
    });

    test("roles: what was taken is unlinked and what was given is linked", () => {
        const v = ready_view();
        gobj_send_event(v, "EV_SET_ROLES", {username: "operator@example.com", roles: ["controlcenter"]}, v);
        expect(sent.map((r) => [inner(r), r.kw.parent_ref])).toEqual([
            ["unlink-nodes", "roles^root^users"],
            ["link-nodes", "roles^controlcenter^users"]
        ]);
    });

    test("disable: asked first, then disable-user", async () => {
        const v = ready_view();
        gobj_send_event(v, "EV_DISABLE_USER", {username: "operator@example.com"}, v);
        expect(sent).toEqual([]);
        expect(confirm.asked.map((a) => a.kind)).toEqual(["yesno"]);
        await Promise.resolve();
        await Promise.resolve();
        expect(sent.map(inner)).toEqual(["disable-user"]);
        expect(sent[0].kw.username).toBe("operator@example.com");
    });

    test("delete: asked in red, and forced when the user holds roles", async () => {
        const v = ready_view();
        gobj_send_event(v, "EV_DELETE_USER", {username: "operator@example.com"}, v);
        expect(confirm.asked.map((a) => a.kind)).toEqual(["danger"]);
        await Promise.resolve();
        await Promise.resolve();
        expect(sent.map(inner)).toEqual(["delete-user"]);
        expect(sent[0].kw).toMatchObject({username: "operator@example.com", force: true});
    });

    test("delete: a cancelled dialog sends nothing", async () => {
        const v = ready_view();
        confirm.answer = false;
        gobj_send_event(v, "EV_DELETE_USER", {username: "operator@example.com"}, v);
        await Promise.resolve();
        await Promise.resolve();
        expect(sent).toEqual([]);
    });

    test("a write asked for while another is in flight is not sent, and says so", () => {
        const v = ready_view();
        gobj_send_event(v, "EV_ENABLE_USER", {username: "operator@example.com"}, v);
        expect(sent.length).toBe(1);
        gobj_send_event(v, "EV_DELETE_CONFIRMED", {username: "operator@example.com", force: true}, v);
        expect(sent.length).toBe(1);
        expect(v.priv.message).toEqual({kind: "error", key: "users write not sent"});
        expect(errors()).toEqual([]);
    });

    test("the session dropping ends the write and says it was not answered", () => {
        const v = ready_view();
        gobj_send_event(v, "EV_ENABLE_USER", {username: "operator@example.com"}, v);
        gobj_change_state(iev, "ST_DISCONNECTED");
        gobj_send_event(v, "EV_ON_CLOSE", {}, link);
        expect(gobj_current_state(v)).toBe("ST_IDLE");
        expect(v.priv.message).toEqual({kind: "error", key: "users write not answered"});
        expect(v.priv.batch).toBe(null);
    });

    test("a row opens its sheet, read-only while the store is being read", () => {
        const v = ready_view();
        gobj_send_event(v, "EV_OPEN_USER", {username: "operator@example.com"}, v);
        expect(modals.length).toBe(1);
        expect(modals[0].opts.title_prefix).toBe("operator@example.com");
        gobj_send_event(v, "EV_REFRESH", {}, v);
        expect(modals[0].closed).toBe(false);   /*  a refresh does not close it  */
        gobj_send_event(v, "EV_OPEN_USER", {username: "yuneta"}, v);
        expect(modals[0].closed).toBe(true);
        expect(modals.length).toBe(2);
        expect(errors()).toEqual([]);
    });
});

describe("the roles of the store", () => {

    const FORM = {id: "op", description: "Runs s1", realm_id: "*", service: "controlcenter",
        permission: "run-scenarios", deny: false, scope_text: "scenario_id=s1", disabled: false,
        entries: [{permission: "read-scenarios", deny: false, scope_text: ""}]};

    test("the roles view is a route: the buttons move it, the route shows it", () => {
        const v = gobj_create(`users_${++n_views}`, "C_AGENT_USERS",
            {node: NODE, yuno_id: YUNO, yuno_label: "cc", base_route: "/users/node/x"}, host);
        gobj_start(v);
        gobj_send_event(v, "EV_SHOW_VIEW", {view: "roles"}, v);
        expect(navigated).toEqual(["/users/node/x/roles"]);
        expect(v.priv.view).toBe("users");      /*  the route decides  */
        gobj_publish_event(test_shell.shell, "EV_ROUTE_CHANGED",
            {route: "/users/node/x/roles", base: "/users/node/x", subpath: "roles"});
        expect(v.priv.view).toBe("roles");
        expect(v.priv.$roleswrap.style.display).not.toBe("none");
        gobj_publish_event(test_shell.shell, "EV_ROUTE_CHANGED",
            {route: "/users/node/y/roles", base: "/users/node/y", subpath: "roles"});
        expect(v.priv.view).toBe("roles");      /*  another tab's route  */
        gobj_publish_event(test_shell.shell, "EV_ROUTE_CHANGED",
            {route: "/users/node/x", base: "/users/node/x", subpath: ""});
        expect(v.priv.view).toBe("users");
        expect(errors()).toEqual([]);
    });

    test("a role is saved with every column the sheet edits, and the store read again", () => {
        const v = ready_view();
        gobj_send_event(v, "EV_OPEN_ROLE", {role_id: "controlcenter"}, v);
        expect(modals.length).toBe(1);
        gobj_send_event(v, "EV_SAVE_ROLE", {is_new: false, form: Object.assign({}, FORM, {id: "controlcenter"})}, v);
        expect(sent.map((r) => [service_of(r), inner(r)])).toEqual([["treedb_authzs", "update-node"]]);
        expect(sent[0].kw.topic_name).toBe("roles");
        expect(sent[0].kw.record).toEqual({
            id: "controlcenter", description: "Runs s1", disabled: false, realm_id: "*",
            service: "controlcenter", permission: "run-scenarios", deny: false,
            permissions: [{permission: "read-scenarios", deny: false}],
            parameters: {scenario_id: ["s1"]}
        });
        reply(v, sent[0], {comment: "Node update!"});
        expect(gobj_current_state(v)).toBe("ST_LOADING");
        expect(errors()).toEqual([]);
    });

    test("a new role is created; one that names a key its permission does not declare is not sent", () => {
        const v = ready_view();
        gobj_send_event(v, "EV_NEW_ROLE", {}, v);
        expect(modals[0].opts.title).toBe("new role");
        gobj_send_event(v, "EV_SAVE_ROLE", {is_new: true,
            form: Object.assign({}, FORM, {permission: "command-agent"})}, v);
        expect(sent).toEqual([]);
        expect(v.priv.role_sheet.$error.textContent).toMatch(/command-agent: scenario_id/);
        gobj_send_event(v, "EV_SAVE_ROLE", {is_new: true, form: Object.assign({}, FORM, {id: "root"})}, v);
        expect(sent).toEqual([]);   /*  exists already  */
        gobj_send_event(v, "EV_SAVE_ROLE", {is_new: true, form: FORM}, v);
        expect(sent.map(inner)).toEqual(["create-node"]);
        expect(sent[0].kw.record.id).toBe("op");
        expect(errors()).toEqual([]);
    });

    test("a permission with its own EMPTY scope keeps it: unscoped, not the role's", () => {
        /*  `parameters: {}` in an entry is a scope of its own that restricts
         *  nothing; an entry WITHOUT `parameters` takes the role's (c_authz).
         *  It is how a scoped role grants a permission that does not declare
         *  the role's key. Up to gui_agent 1.1.6 the sheet painted both as ""
         *  and read the first as the second: the save was refused ("scope
         *  key not declared"), or wrote the role's narrower scope.  */
        ROLES.push({id: "op", description: "Runs s1", service: "controlcenter", realm_id: "*",
            permission: "run-scenarios", parameters: {scenario_id: ["s1"]},
            permissions: [
                {permission: "command-agent", deny: false, parameters: {}},
                {permission: "read-scenarios", deny: false}
            ]});
        try {
            const v = ready_view();
            gobj_send_event(v, "EV_OPEN_ROLE", {role_id: "op"}, v);
            const $c = modals[0].$content;
            const $rows = $c.querySelectorAll(".USERS_ROLE_ENTRY");
            expect($rows.length).toBe(2);
            expect($rows[0].querySelector(".USERS_ROLE_ENTRY_OWN").checked).toBe(true);
            expect($rows[1].querySelector(".USERS_ROLE_ENTRY_OWN").checked).toBe(false);
            /*  The box and the text beside it do two things, so they have
             *  two names (both were "own scope").  */
            const $own = $rows[0].querySelector(".USERS_ROLE_ENTRY_OWN");
            const $scope = $rows[0].querySelector(".USERS_ROLE_ENTRY_SCOPE");
            expect($own.getAttribute("data-i18n-aria-label")).toBe("give own scope");
            expect($own.getAttribute("data-i18n-title")).toBe("give own scope");
            expect($scope.getAttribute("data-i18n-aria-label")).toBe("own scope of the permission");
            expect($scope.getAttribute("data-i18n-title")).toBe("own scope of the permission");
            /*  WCAG label-in-name: a control wrapped in a <label> is named
             *  with a text that holds the one a sighted user reads beside
             *  it, in every language (in Spanish "Ámbito
             *  propio" was named "Dar a este permiso su propio ámbito...",
             *  and "Rol deshabilitado" was named "Deshabilitado").  */
            let pairs = 0;
            for(const $label of $c.querySelectorAll("label")) {
                const $control = $label.querySelector("input");
                const $text = $label.querySelector("[data-i18n]");
                if(!$control || !$text) {
                    continue;
                }
                const name_key = $control.getAttribute("data-i18n-aria-label");
                const label_key = $text.getAttribute("data-i18n");
                for(const loc of [en, es]) {
                    const name = loc.translation[name_key].toLowerCase();
                    const label = loc.translation[label_key].toLowerCase();
                    expect(`${name_key}: ${name}`).toContain(label);
                }
                pairs++;
            }
            expect(pairs).toBeGreaterThan(4);
            $c.querySelector(".USERS_ROLE_SAVE").click();
            expect(sent.map(inner)).toEqual(["update-node"]);
            expect(sent[0].kw.record.permissions).toEqual([
                {permission: "command-agent", deny: false, parameters: {}},
                {permission: "read-scenarios", deny: false}
            ]);
            expect(errors()).toEqual([]);
        } finally {
            ROLES.pop();
        }
    });

    test("delete: asked in red; a role with users is not deleted", async () => {
        const v = ready_view();
        gobj_send_event(v, "EV_DELETE_ROLE", {role_id: "controlcenter"}, v);
        expect(confirm.asked).toEqual([]);
        expect(errors().length).toBe(1);
        logged.length = 0;
        gobj_send_event(v, "EV_DELETE_ROLE", {role_id: "root"}, v);
        expect(confirm.asked.map((a) => a.kind)).toEqual(["danger"]);
        await Promise.resolve();
        await Promise.resolve();
        expect(sent.map(inner)).toEqual(["delete-node"]);
        expect(sent[0].kw).toMatchObject({topic_name: "roles", record: {id: "root"}});
        expect(errors()).toEqual([]);
    });
});

/*  Which node answered: the control center (SDK 7.33.0+) stamps every
 *  answer it relays with `cc_answered_by` = {id, host}. The tab's keys
 *  come back from the agent, so until gui_agent 1.5.9 a node that the
 *  client asked something could answer the read of another node's store.  */
describe("an answer stamped by another node", () => {
    test("is not the tab's: the read waits for its node", () => {
        /*  The real link, not started: it learns where the control center
         *  sent the requests of NODE, from its dispatch answer.  */
        const real = gobj_create_service("agent_link_stamps", "C_AGENT_LINK", {}, yuno);
        gobj_write_attr(real, "iev", iev);
        gobj_send_event(real, "EV_MT_COMMAND_ANSWER", {
            result: 0, comment: "Command sent to 1 nodes",
            data: {agent_id: NODE, id: "uuid-1", host: NODE},
            __md_iev__: {command_stack: [{command: "command-agent", kw: {}}]}
        }, iev);

        const v = gobj_create(`users_${++n_views}`, "C_AGENT_USERS",
            {node: NODE, yuno_id: YUNO, yuno_label: "controlcenter^cc"}, host);
        gobj_write_attr(v, "link_svc", real);   /*  its create took the service  */
        gobj_start(v);
        const req = sent.find((r) => inner(r) === "services");
        expect(req).toBeTruthy();

        function stamped(id)
        {
            gobj_send_event(v, "EV_MT_COMMAND_ANSWER", {
                result: 0, comment: "", data: SERVICES,
                __md_iev__: Object.assign({}, req.kw.__md_iev__, {
                    command_stack: [{command: "command-yuno", kw: {}}],
                    cc_answered_by: {id: id, host: NODE}
                })
            }, real);
        }

        const commands = () => sent.filter((r) => r.command === "command-agent");
        const before = commands().length;
        stamped("uuid-9");
        expect(commands().length).toBe(before);
        expect(warnings().filter((w) => w.includes("uuid-9")).length).toBe(1);

        stamped("uuid-1");
        expect(commands().slice(before).map(inner)).toEqual(expect.arrayContaining(["users"]));
        expect(errors()).toEqual([]);
    });
});

/*  An answer whose command_stack the node wrote in another shape: the
 *  control center relays the agent's __md_iev__ as it is. Up to
 *  gui_agent 1.5.9 the tab logged an ERROR for it ("kw must be list or
 *  dict", "path MUST BE a json str"). It is the yuno's answer, not a
 *  dispatch ack: the read goes on.  */
describe("an answer whose stack the node wrote in another shape", () => {
    test.each(NODE_STACKS)("is the answer of its request, with no ERROR: $what", ({stack}) => {
        const v = new_view();
        const req = sent[0];
        expect(inner(req)).toBe("services");
        logged.length = 0;
        gobj_send_event(v, "EV_MT_COMMAND_ANSWER", {
            result: 0, comment: "", data: SERVICES,
            __md_iev__: with_node_stack(req.kw.__md_iev__, stack)
        }, link);
        expect(sent.slice(1).map(inner)).toEqual(["users", "roles", "treedb-info"]);
        expect(errors()).toEqual([]);
    });
});

/*  Last in the file: it gives i18next the Spanish catalog.  */
describe("the status filter of a table of users", () => {
    /*  The status is searched from the start of each word: "Habilitado" is
     *  inside "Deshabilitado", and a search of any part of the text (up to
     *  gui_agent 1.5.9) could not isolate the enabled users.  */
    test("isolates the enabled users in Spanish", async () => {
        const {default: i18next} = await import("i18next");
        await i18next.init({lng: "es", resources: {en, es}});
        const v = ready_view();
        const status = gobj_read_attr(v, "tabulator").options.columns.find((c) => c.field === "disabled");
        const enabled = {id: "a", disabled: false};
        const disabled = {id: "b", disabled: true, immutable: true};
        expect(status.headerFilterFunc("habilitado", undefined, enabled)).toBe(true);
        expect(status.headerFilterFunc("habilitado", undefined, disabled)).toBe(false);
        expect(status.headerFilterFunc("DESHAB", undefined, disabled)).toBe(true);
        expect(status.headerFilterFunc("proteg", undefined, disabled)).toBe(true);
        expect(status.headerFilterFunc("", undefined, disabled)).toBe(true);
        expect(errors()).toEqual([]);
    });
});
