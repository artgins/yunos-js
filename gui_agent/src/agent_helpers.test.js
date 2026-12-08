/***********************************************************************
 *          agent_helpers.test.js
 *
 *      Unit tests of the data-in/data-out half of this console
 *      (src/agent_helpers.js). What is worth pinning here is the EDGE
 *      cases, because the happy path is exercised every time anyone
 *      opens the app — and because most of these functions exist to
 *      survive input this app does not control: free text from an
 *      agent, a history written by an older build, whatever the
 *      operator types.
 *
 *      What is NOT here: views, FSMs, transports. Those need a running
 *      yuno, a shell and a backend, which is `scripts/qa.mjs`'s job.
 ***********************************************************************/
import { describe, test, expect } from "vitest";
import app_config from "./app_config.json";
import {
    cc_may,
    viewer_shell_config,
    agent22_shell_config,
    session_shell_config,
    AGENT_YUNO_ID,
    is_agent_yuno,
    cmd2agent_service,
    version_tuple,
    version_gte,
    version_cmp,
    node_id,
    parse_agent_line,
    answered_command,
    esc,
    fmt_value,
    split_args,
    apply_shortkey,
    normalize_history,
    cert_host_of_config,
    agent_endpoint_of_config,
    agent_endpoint_of_cert,
    word_start_filter,
} from "./agent_helpers.js";


describe("versions", () => {
    test("a dotted version becomes numbers", () => {
        expect(version_tuple("7.12.0")).toEqual([7, 12, 0]);
    });

    test("junk and missing components count as 0 instead of NaN", () => {
        expect(version_tuple("7.x.1")).toEqual([7, 0, 1]);
        expect(version_tuple("")).toEqual([0]);
        expect(version_tuple(null)).toEqual([0]);
        expect(version_tuple(undefined)).toEqual([0]);
    });

    test("a yuno's version carries the SDK after a '-'", () => {
        expect(version_tuple("1.9.1-7.27.11")).toEqual([1, 9, 1, 7, 27, 11]);
        expect(version_cmp("1.9.1-8.0.0", "1.9.1-7.27.11")).toBeGreaterThan(0);
        expect(version_cmp("1.9.1-7.27.11", "1.9.1.0")).toBeGreaterThan(0);
    });

    test("7.10.0 is NEWER than 7.9.0 — the whole reason this is not a string sort", () => {
        expect(version_cmp("7.10.0", "7.9.0")).toBeGreaterThan(0);
        expect(version_gte("7.10.0", "7.9.0")).toBe(true);
        /*  What a plain string comparison would have said:  */
        expect("7.10.0" > "7.9.0").toBe(false);
    });

    test("equal versions compare equal, with or without the trailing zero", () => {
        expect(version_cmp("7.7.0", "7.7.0")).toBe(0);
        expect(version_cmp("7.7", "7.7.0")).toBe(0);
        expect(version_gte("7.7", "7.7.0")).toBe(true);
    });

    test("the 7.7.0 gate of Commands / Statistics / Schemas", () => {
        expect(version_gte("7.7.0", "7.7.0")).toBe(true);
        expect(version_gte("7.12.0", "7.7.0")).toBe(true);
        expect(version_gte("7.6.9", "7.7.0")).toBe(false);
        expect(version_gte("", "7.7.0")).toBe(false);
    });

    test("an empty minimum accepts every version — that is Terminal's list", () => {
        expect(version_gte("1.0.0", "")).toBe(true);
        expect(version_gte("", "")).toBe(true);
        expect(version_gte(undefined, "")).toBe(true);
    });

    test("cmp sorts a real list the way the column should", () => {
        const sorted = ["7.9.0", "7.12.0", "7.10.0", "7.9.11"].sort(version_cmp);
        expect(sorted).toEqual(["7.9.0", "7.9.11", "7.10.0", "7.12.0"]);
    });
});


describe("parse_agent_line", () => {
    const LINE = "UUID:8f3c-1 (yuneta_agent, 7.12.0),  HOSTNAME:'dev-laptop-01'";

    test("pulls uuid, role, version and host out of the agent's free text", () => {
        expect(parse_agent_line(LINE)).toEqual({
            uuid:    "8f3c-1",
            role:    "yuneta_agent",
            version: "7.12.0",
            host:    "dev-laptop-01",
        });
    });

    test("a field that is not there comes back EMPTY, never undefined", () => {
        /*  These values land in Tabulator cells, where `undefined` renders
         *  as the word "undefined".  */
        const r = parse_agent_line("UUID:only-this");
        expect(r).toEqual({uuid: "only-this", role: "", version: "", host: ""});
        for(const v of Object.values(r)) {
            expect(typeof v).toBe("string");
        }
    });

    test("garbage in, empty strings out — no throw", () => {
        expect(parse_agent_line("")).toEqual({uuid: "", role: "", version: "", host: ""});
        expect(parse_agent_line(null).uuid).toBe("");
        expect(parse_agent_line(undefined).host).toBe("");
    });

    test("an empty HOSTNAME:'' is an empty host, and node_id falls back to the uuid", () => {
        const r = parse_agent_line("UUID:u-1 (agent, 7.12.0) HOSTNAME:''");
        expect(r.host).toBe("");
        expect(node_id(r)).toBe("u-1");
    });
});


describe("answered_command", () => {
    const with_stack = (stack) => ({result: 0, __md_iev__: {command_stack: stack}});

    test("the command of the top frame of the stack", () => {
        expect(answered_command(with_stack([{command: "list-agents", kw: {}},
                                            {command: "command-agent", kw: {}}])))
            .toBe("list-agents");
    });

    /*  A node writes the stack that the control center relays: every
     *  shape of it reads as no command, with no throw.  */
    test("a stack of any other shape is no command", () => {
        expect(answered_command({result: 0})).toBe("");
        expect(answered_command({result: 0, __md_iev__: "text"})).toBe("");
        expect(answered_command({result: 0, __md_iev__: {}})).toBe("");
        for(const stack of [null, "command-agent", 7, true, {command: "list-agents"},
                            [], [null], ["list-agents"], [{}], [{command: 7}],
                            [{command: {}}], [{command: null}]]) {
            expect(answered_command(with_stack(stack))).toBe("");
        }
        expect(answered_command(null)).toBe("");
        expect(answered_command(undefined)).toBe("");
    });
});

describe("node_id", () => {
    test("prefers the host", () => {
        expect(node_id({host: "nitro", uuid: "u-1"})).toBe("nitro");
    });

    test("falls back to the uuid, and to an empty string", () => {
        expect(node_id({host: "", uuid: "u-1"})).toBe("u-1");
        expect(node_id({})).toBe("");
        expect(node_id(null)).toBe("");
        expect(node_id(undefined)).toBe("");
    });
});


describe("esc", () => {
    test("escapes what a formatter would otherwise inject as markup", () => {
        expect(esc('<img src=x onerror="alert(1)">'))
            .toBe("&lt;img src=x onerror=&quot;alert(1)&quot;&gt;");
    });

    test("& first, so an escape is not double-escaped into &amp;lt;", () => {
        expect(esc("a & b")).toBe("a &amp; b");
        expect(esc("&lt;")).toBe("&amp;lt;");
    });

    test("null and undefined render as nothing, not as their names", () => {
        expect(esc(null)).toBe("");
        expect(esc(undefined)).toBe("");
        expect(esc(0)).toBe("0");
        expect(esc(false)).toBe("false");
    });
});


describe("fmt_value", () => {
    test("integers get '.' thousands grouping", () => {
        expect(fmt_value(1)).toBe("1");
        expect(fmt_value(999)).toBe("999");
        expect(fmt_value(1000)).toBe("1.000");
        expect(fmt_value(1234567)).toBe("1.234.567");
    });

    test("the sign stays outside the grouping", () => {
        expect(fmt_value(-1234567)).toBe("-1.234.567");
        expect(fmt_value(-999)).toBe("-999");
        expect(fmt_value(0)).toBe("0");
    });

    test("non-integers pass through as they came — no rounding surprises", () => {
        expect(fmt_value(1234.5)).toBe("1234.5");
        expect(fmt_value("/yuneta/store/devices")).toBe("/yuneta/store/devices");
        expect(fmt_value(true)).toBe("true");
    });

    test("an absent counter is blank, not '0' and not 'null'", () => {
        expect(fmt_value(null)).toBe("");
        expect(fmt_value(undefined)).toBe("");
    });
});


describe("split_args", () => {
    test("splits on whitespace", () => {
        expect(split_args("list-yunos id=3")).toEqual(["list-yunos", "id=3"]);
        expect(split_args("  spaced   out\ttabbed ")).toEqual(["spaced", "out", "tabbed"]);
    });

    test("quotes hold a value together, and are removed", () => {
        expect(split_args('add-shortkey key=e command="search text"'))
            .toEqual(["add-shortkey", "key=e", "command=search text"]);
        expect(split_args("error 'two words'")).toEqual(["error", "two words"]);
    });

    test("EMPTY quotes are a token — `error \"\"` passes an empty argument", () => {
        expect(split_args('error ""')).toEqual(["error", ""]);
        expect(split_args("''")).toEqual([""]);
    });

    test("a quote can open mid-token, which is how command=\"a b\" works", () => {
        expect(split_args('cmd2agent="stats-yuno id=1"'))
            .toEqual(["cmd2agent=stats-yuno id=1"]);
    });

    test("the other quote character survives inside a quoted run", () => {
        expect(split_args(`say "it's fine"`)).toEqual(["say", "it's fine"]);
    });

    test("nothing in, nothing out", () => {
        expect(split_args("")).toEqual([]);
        expect(split_args("   ")).toEqual([]);
        expect(split_args(null)).toEqual([]);
    });
});


describe("apply_shortkey", () => {
    const KEYS = {
        s:     "stats-yuno yuno_role=logcenter",
        r:     "run-yuno id=$1",
        two:   "command-yuno id=$1 service=$2 command=$3",
        error: 'command-yuno yuno_role=logcenter service=logs command=search text="$1"',
    };

    test("a first-token hit expands to its template", () => {
        expect(apply_shortkey(KEYS, "s")).toBe("stats-yuno yuno_role=logcenter");
    });

    test("positional args land in $1 $2 $3", () => {
        expect(apply_shortkey(KEYS, "two 7701 __yuno__ services"))
            .toBe("command-yuno id=7701 service=__yuno__ command=services");
    });

    test("a quoted argument reaches $1 whole", () => {
        expect(apply_shortkey(KEYS, 'error "disk full"'))
            .toBe('command-yuno yuno_role=logcenter service=logs command=search text="disk full"');
    });

    test("$1 does NOT eat the 1 of $10 — the reason substitution runs high to low", () => {
        /*  The values must NOT look like "a" + N: with a1…a11, replacing $1
         *  first turns "$10" into "a10", which is accidentally the right
         *  answer, and the test passes against the broken order. A mutation
         *  run caught exactly that here.  */
        const keys = {t: "[$1][$2][$10][$11]"};
        const args = ["ONE", "TWO", "x3", "x4", "x5", "x6", "x7", "x8", "x9",
                      "TEN", "ELEVEN"];
        expect(apply_shortkey(keys, "t " + args.join(" ")))
            .toBe("[ONE][TWO][TEN][ELEVEN]");
    });

    test("a $N with no argument for it is left in place, not blanked", () => {
        /*  Better a visible "$2" the operator can see and fix than a
         *  silently truncated command.  */
        expect(apply_shortkey(KEYS, "two 7701")).toBe("command-yuno id=7701 service=$2 command=$3");
    });

    test("extra arguments beyond the template's $N are dropped", () => {
        expect(apply_shortkey(KEYS, "r 7 and more")).toBe("run-yuno id=7");
    });

    test("no match returns the command UNTOUCHED — never swallow what was typed", () => {
        expect(apply_shortkey(KEYS, "list-yunos")).toBe("list-yunos");
        expect(apply_shortkey(KEYS, "")).toBe("");
        expect(apply_shortkey({}, "s")).toBe("s");
        expect(apply_shortkey(null, "s")).toBe("s");
        expect(apply_shortkey(undefined, "s")).toBe("s");
    });

    test("only the FIRST token is a key: the same word later is just an argument", () => {
        expect(apply_shortkey(KEYS, "r s")).toBe("run-yuno id=s");
    });

    test("an inherited property is not a shortkey", () => {
        /*  hasOwnProperty, not `in`: "toString" must not expand.  */
        expect(apply_shortkey(KEYS, "toString")).toBe("toString");
        expect(apply_shortkey(KEYS, "constructor")).toBe("constructor");
    });
});


describe("normalize_history", () => {
    const NOW = 1_700_000_000_000;

    test("the deduped format passes through, keeping counts", () => {
        const out = normalize_history([
            {cmd: "top", count: 3, last: NOW},
            {cmd: "list-yunos", count: 1, last: NOW - 1},
        ], NOW);
        expect(out).toEqual([
            {cmd: "top", count: 3, last: NOW},
            {cmd: "list-yunos", count: 1, last: NOW - 1},
        ]);
    });

    test("the LEGACY plain-string format collapses, and counts the repetitions", () => {
        const out = normalize_history(["top", "stats", "top", "top"], NOW);
        expect(out.map((e) => e.cmd)).toEqual(["top", "stats"]);
        expect(out.find((e) => e.cmd === "top").count).toBe(3);
        expect(out.find((e) => e.cmd === "stats").count).toBe(1);
    });

    test("order is preserved, newest first, via a descending synthetic stamp", () => {
        const out = normalize_history(["a", "b", "c"], NOW);
        expect(out.map((e) => e.cmd)).toEqual(["a", "b", "c"]);
        expect(out[0].last).toBeGreaterThan(out[1].last);
        expect(out[1].last).toBeGreaterThan(out[2].last);
    });

    test("a mixed store (an older build's strings next to new entries) merges", () => {
        const out = normalize_history(["top", {cmd: "top", count: 2, last: NOW}], NOW);
        expect(out).toHaveLength(1);
        expect(out[0].count).toBe(3);
    });

    test("junk entries are dropped instead of becoming a row that cannot be run", () => {
        expect(normalize_history([null, undefined, "", 42, {}, {cmd: ""}, {cmd: 7}], NOW))
            .toEqual([]);
    });

    test("anything that is not a list is an empty history", () => {
        expect(normalize_history(null)).toEqual([]);
        expect(normalize_history(undefined)).toEqual([]);
        expect(normalize_history("top")).toEqual([]);
        expect(normalize_history({cmd: "top"})).toEqual([]);
    });

    test("a bad count or last falls back instead of poisoning the sort", () => {
        const out = normalize_history([{cmd: "top", count: 0, last: -1}], NOW);
        expect(out[0].count).toBe(1);
        expect(out[0].last).toBe(NOW);
    });

    test("the Frequent order the popover offers", () => {
        const out = normalize_history(["a", "b", "b", "c", "c", "c"], NOW);
        const by_freq = out.slice().sort((x, y) => (y.count - x.count) || (y.last - x.last));
        expect(by_freq.map((e) => e.cmd)).toEqual(["c", "b", "a"]);
    });
});


describe("cmd2agent_service", () => {
    test("addresses a managed yuno through command-yuno", () => {
        expect(cmd2agent_service("7302", "treedb_authzs", "topics")).toBe(
            'command-yuno id="7302" service="treedb_authzs" command="topics"'
        );
    });

    test("addresses the agent itself through its own command-agent", () => {
        expect(cmd2agent_service(AGENT_YUNO_ID, "treedb_yuneta_agent", "topics")).toBe(
            'command-agent service="treedb_yuneta_agent" command="topics"'
        );
    });

    test("tells the agent sentinel from a real yuno id", () => {
        expect(is_agent_yuno(AGENT_YUNO_ID)).toBe(true);
        expect(is_agent_yuno("7302")).toBe(false);
        expect(is_agent_yuno("")).toBe(false);
        expect(is_agent_yuno(undefined)).toBe(false);
    });
});


describe("the certificate a scanned yuno serves", () => {
    /*  The shape a real db_history has: no `__ssl_certificate__`
     *  variable anywhere, the certificate written where it is used.  */
    const real = {
        global: {"__top_side__.__json_config_variables__": {__top_url__: "wss://0.0.0.0:1600"}},
        services: [{
            gclass: "C_IOGATE",
            children: [{
                name: "secure_top_server",
                kw: {
                    crypto: {ssl_certificate: "/yuneta/store/certs/app.example.es.crt"},
                    url: "wss://0.0.0.0:1600"
                }
            }]
        }]
    };

    test("is found where it is USED, not only as a config variable", () => {
        expect(cert_host_of_config(real, "1600")).toBe("app.example.es");
    });

    test("the gate wearing the TOP port wins over the other gates", () => {
        const two = {services: [
            {kw: {crypto: {ssl_certificate: "/c/mqtt.example.com.pem"},
                  url: "mqtts://0.0.0.0:4600"}},
            {kw: {crypto: {ssl_certificate: "/c/top.example.com.crt"},
                  url: "wss://0.0.0.0:1600"}}
        ]};
        expect(cert_host_of_config(two, "1600")).toBe("top.example.com");
    });

    test("with no url to match, any certificate beats none", () => {
        const loose = {kw: {crypto: {ssl_certificate: "/c/only.example.com.crt"}}};
        expect(cert_host_of_config(loose, "1600")).toBe("only.example.com");
    });

    test("a wildcard certificate names no host", () => {
        expect(cert_host_of_config(
            {kw: {crypto: {ssl_certificate: "/c/*.example.com.crt"}}}, "")).toBe("");
    });

    test("the key alone is not a certificate", () => {
        expect(cert_host_of_config(
            {kw: {crypto: {ssl_certificate_key: "/c/private/x.example.com.key"}}}, "")).toBe("");
    });

    test("a config with no crypto at all answers nothing, and does not throw", () => {
        expect(cert_host_of_config({a: {b: {c: 1}}}, "1600")).toBe("");
        expect(cert_host_of_config(null, "")).toBe("");
    });
});


describe("agent_endpoint_of_config", () => {
    /*  What `command-agent service=__yuno__ command=view-config` answers:
     *  the variables already expanded, no `__top_url__`.  */
    const agent = {
        environment: {realm_id: "/yuneta_agent.trdb"},
        services: [{
            name: "__input_side__",
            gclass: "C_IOGATE",
            children: [
                {name: "agent_server_port", kw: {url: "ws://127.0.0.1:1991"}},
                {name: "agent_secure_port", kw: {
                    crypto: {ssl_certificate: "/yuneta/agent/certs/yuneta_agent.crt"},
                    url: "wss://0.0.0.0:1993"
                }}
            ]
        }]
    };

    test("the port is the one of its wss gate", () => {
        expect(agent_endpoint_of_config(agent)).toEqual({port: "1993", host: ""});
    });

    test("a certificate naming a host is the host", () => {
        const named = JSON.parse(JSON.stringify(agent));
        named.services[0].children[1].kw.crypto.ssl_certificate = "/c/node.example.com.crt";
        expect(agent_endpoint_of_config(named)).toEqual({port: "1993", host: "node.example.com"});
    });

    test("an agent with no wss gate (yuneta_agent22) exposes nothing", () => {
        expect(agent_endpoint_of_config({services: [{kw: {url: "udp://127.0.0.1:1992"}}]}))
            .toEqual({port: "", host: ""});
        expect(agent_endpoint_of_config(null)).toEqual({port: "", host: ""});
    });
});


describe("agent_endpoint_of_cert", () => {
    /*  What `command-agent service=agent_secure_port command=view-cert`
     *  answers (artgins, 2026-09-30).  */
    const artgins = {
        subject: "/CN=agent.artgins.com",
        issuer: "/C=US/O=Let's Encrypt/CN=YE1",
        not_before: 1790750856,
        not_after: 1798526855,
        serial: "0535E69BB16E40FFFA335B77E2EEDEDD7E73",
        days_remaining: 89,
        url: "wss://0.0.0.0:1993"
    };

    test("the host is the loaded certificate's CN, the port the gate's", () => {
        expect(agent_endpoint_of_cert(artgins)).toEqual({port: "1993", host: "agent.artgins.com"});
        expect(agent_endpoint_of_cert([artgins])).toEqual({port: "1993", host: "agent.artgins.com"});
    });

    test("an RFC 2253 subject names it too", () => {
        expect(agent_endpoint_of_cert({subject: "C=ES, CN=agent.node-b.example.es", url: "wss://0.0.0.0:1993"}))
            .toEqual({port: "1993", host: "agent.node-b.example.es"});
    });

    test("a certificate that names no domain gives no host", () => {
        expect(agent_endpoint_of_cert({subject: "/CN=yuneta_agent", url: "wss://0.0.0.0:1993"}))
            .toEqual({port: "1993", host: ""});
        expect(agent_endpoint_of_cert({subject: "/CN=*.artgins.com", url: "wss://0.0.0.0:1993"}))
            .toEqual({port: "1993", host: ""});
        /*  the package's own, self-signed: not a hostname  */
        expect(agent_endpoint_of_cert({subject: "/C=ES/O=ArtGins/CN=yuneta_agent.yuneta.io",
                                       url: "wss://0.0.0.0:1993"}))
            .toEqual({port: "1993", host: ""});
        expect(agent_endpoint_of_cert(null)).toEqual({port: "", host: ""});
    });
});

describe("cc_may", () => {
    test("not known: everything is offered", () => {
        expect(cc_may(null, "command-agent")).toBe(true);
        expect(cc_may(undefined, "run-scenarios", "x")).toBe(true);
    });
    test("true, false, or the scenarios it is granted for", () => {
        const perms = {"command-agent": false, "list-agents": true, "read-scenarios": ["a", "b"]};
        expect(cc_may(perms, "list-agents")).toBe(true);
        expect(cc_may(perms, "command-agent")).toBe(false);
        expect(cc_may(perms, "read-scenarios", "a")).toBe(true);
        expect(cc_may(perms, "read-scenarios", "c")).toBe(false);
        /*  granted for some only: not without one named  */
        expect(cc_may(perms, "read-scenarios")).toBe(false);
        expect(cc_may(perms, "write-scenarios", "a")).toBe(false);
    });
});

describe("viewer_shell_config", () => {
    const c = viewer_shell_config(app_config);
    test("Scenarios only, without the tree of yunos", () => {
        expect(c.menu.primary.items.map((it) => it.id)).toEqual(["scenarios"]);
        expect(c.menu.primary.items[0].submenu.items.map((it) => it.id)).toEqual(["list", "live"]);
        expect(c.shell.stages.main.default_route).toBe("/scenarios/list");
        expect(Object.keys(c.shell.routes)).toEqual(["/preferences"]);
    });
    test("the brand goes to a route of the viewer's shell, not to Commands", () => {
        let brand = c.toolbar.items.find((it) => it.id === "brand");
        expect(brand.action).toEqual({type: "navigate", route: "/scenarios/list"});
        /*  and every other navigate of the toolbar too  */
        let routes = [];
        let walk = (items) => {
            for(let it of items || []) {
                if(it.action && it.action.type === "navigate") {
                    routes.push(it.action.route);
                }
                if(it.action && it.action.items) {
                    walk(it.action.items);
                }
            }
        };
        walk(c.toolbar.items);
        for(let r of routes) {
            expect(["scenarios", "preferences"]).toContain(r.split("/")[1]);
        }
    });
    test("a copy: the app's config is untouched", () => {
        expect(app_config.toolbar.items.find((it) => it.id === "brand").action.route).toBe("/commands/nodes");
        expect(app_config.menu.primary.items.length).toBe(6);
        expect(app_config.shell.stages.main.default_route).toBe("/commands/node");
    });
});

describe("agent22_shell_config: the plane of yuneta_agent22", () => {
    const c = agent22_shell_config(app_config);
    test("Commands, Terminal and Files: no Schemas, Users or Scenarios", () => {
        expect(c.menu.primary.items.map((it) => it.id)).toEqual(["commands", "terminal", "files"]);
        expect(c.shell.stages.main.default_route).toBe("/commands/node");
        expect(Object.keys(c.shell.routes).sort())
            .toEqual(["/commands/node", "/files/node", "/preferences", "/terminal/node"]);
    });
    test("each kept workspace keeps its node picker", () => {
        for(let it of c.menu.primary.items) {
            expect(it.submenu.items.map((sub) => sub.id)).toEqual(["picker"]);
        }
    });
    test("every navigate of the toolbar stays in the shell", () => {
        let brand = c.toolbar.items.find((it) => it.id === "brand");
        expect(brand.action).toEqual({type: "navigate", route: "/commands/nodes"});
        let routes = [];
        let walk = (items) => {
            for(let it of items || []) {
                if(it.action && it.action.type === "navigate") {
                    routes.push(it.action.route);
                }
                if(it.action && it.action.items) {
                    walk(it.action.items);
                }
            }
        };
        walk(c.toolbar.items);
        for(let r of routes) {
            expect(["commands", "terminal", "files", "preferences"]).toContain(r.split("/")[1]);
        }
    });
    test("a copy: the app's config is untouched", () => {
        expect(app_config.menu.primary.items.length).toBe(6);
        expect(Object.keys(app_config.shell.routes)).toContain("/users/node");
    });
});

describe("session_shell_config: which shell a session gets", () => {
    const ids = (c) => c.menu.primary.items.map((it) => it.id);
    test("the agents plane: every workspace but Files", () => {
        const c = session_shell_config(app_config, false, "agents");
        expect(ids(c)).toEqual(["commands", "terminal", "schemas", "users", "scenarios"]);
        expect(Object.keys(c.shell.routes)).not.toContain("/files/node");
    });
    test("the agent22 plane: Commands, Terminal and Files", () => {
        expect(ids(session_shell_config(app_config, false, "agent22"))).toEqual(["commands", "terminal", "files"]);
    });
    test("a viewer: Scenarios, on either plane (the agent22 one would leave nothing)", () => {
        expect(ids(session_shell_config(app_config, true, "agents"))).toEqual(["scenarios"]);
        expect(ids(session_shell_config(app_config, true, "agent22"))).toEqual(["scenarios"]);
    });
});

describe("word_start_filter: a column of states", () => {
    const f = word_start_filter((d) => d.text);
    const row = (text) => ({text: text});

    test("a state inside another one is not found in it", () => {
        expect(f("habilitado", undefined, row("Deshabilitado"))).toBe(false);
        expect(f("habilitado", undefined, row("Habilitado Protegido"))).toBe(true);
        expect(f("enabled", undefined, row("Disabled"))).toBe(false);
    });

    test("the start of any word, in any case", () => {
        expect(f("PROT", undefined, row("Habilitado Protegido"))).toBe(true);
        expect(f("tegido", undefined, row("Habilitado Protegido"))).toBe(false);
    });

    test("an empty term passes every row; a text that cannot be read, none", () => {
        expect(f(" ", undefined, row("x"))).toBe(true);
        expect(f(undefined, undefined, row("x"))).toBe(true);
        const broken = word_start_filter(() => {
            throw new Error("no");
        });
        expect(broken("x", undefined, {})).toBe(false);
    });
});
