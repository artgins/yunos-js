#!/usr/bin/env node
/***********************************************************************
 *          scripts/qa.mjs
 *
 *      QA driver for the Agent Console, against a deployed plane.
 *
 *      Logs in with the real form, waits for the declarative shell to
 *      mount, walks the routes it was asked for, and writes a full-page
 *      screenshot plus every console message and failed request.
 *
 *      It exists so a change can be self-verified without asking a human
 *      to open a browser. It answers one question — does this build load,
 *      sign in, and mount its shell against a live control center — which
 *      a `curl` of the static files cannot answer.
 *
 *      CREDENTIALS NEVER LIVE IN THE REPO. The user (not a secret) is
 *      `QA_USER` in the environment, else `QA_USER=` in
 *      `~/.yuneta/.qa-creds`; the environment wins. The password is
 *      `QA_PASS` in the environment, for CI, or the one the OS keyring
 *      (libsecret / `secret-tool`) holds for that user. Nothing in clear
 *      text on disk. `QA_PASS` is taken only with `QA_USER` in the
 *      environment too: a password from one place is never paired with a
 *      user from another.
 *
 *      Playwright is not a dependency of this yuno. It is borrowed from
 *      another checkout that already carries it (QA_PW), so a QA run adds
 *      nothing to what this SPA ships.
 *
 *      THE IDS OF THE INSTALLATION NEVER LIVE IN THE REPO EITHER: the
 *      node, yuno, treedb and role each check opens are the ones
 *      of the control center it runs against. They come from the
 *      environment or from `~/.yuneta/.qa-creds`, as KEY=value lines:
 *      QA_PW, QA_SCHEMA_NODE, QA_SCHEMA_YUNO, QA_SCHEMA_TREEDB,
 *      QA_SCHEMA_TOPICS (two topics of that treedb, comma separated),
 *      QA_ROLES_ROLE, QA_FILES_NODE, and QA_ROLES_NODE, QA_ROLES_YUNO,
 *      which have defaults. A list with no item that is not
 *      empty ("," or " , ") is not set. A check whose setting is not set
 *      fails before the browser is launched, naming it: nothing is opened
 *      and nobody signs in.
 *
 *      Usage:
 *
 *          node scripts/qa.mjs                         # the .com plane
 *          node scripts/qa.mjs --url https://artgins.yunetacontrol.ovh
 *          node scripts/qa.mjs --no-login              # login screen only
 *          node scripts/qa.mjs --check schemaback      # the schema editor's ← = browser Back
 *          node scripts/qa.mjs --check roles           # the roles of a store: what each grants, its sheet
 *          node scripts/qa.mjs --check tablecols       # every column of the admin tables shown (also at 390x844)
 *          node scripts/qa.mjs --check roleswrite      # a role created, edited and deleted (leaves none)
 *          node scripts/qa.mjs --check noderecord      # the nodes table: host/uuid links, a node's card in a dialog
 *          node scripts/qa.mjs --url https://artgins.yunetacontrol.ovh --check files
 *                                                      # Files: a directory, a file shown, Up, F5 (QA_FILES_NODE)
 *
 *      A BUILD NOT DEPLOYED YET is checked against the same live plane with
 *      --dist: every GET of the plane's origin that names a file of that
 *      directory is answered from it (index.html for "/"), the rest goes
 *      to the plane -- the deploy is an rsync of dist/, so this is what
 *      the deploy would serve. --viewport sets the window (default
 *      1440x900):
 *
 *          node scripts/qa.mjs --dist dist --viewport 1920x1080 --check tablecols
 *          node scripts/qa.mjs --dist dist --viewport 390x844 --check tablecols
 *
 *      Routes are hash routes of the shell, given without the '#':
 *
 *          node scripts/qa.mjs --route /commands/nodes --route /preferences
 *          node scripts/qa.mjs --route /terminal/nodes --route /schemas/nodes
 *
 *      The workspaces are /commands, /terminal, /schemas and /users (and
 *      /files on the .ovh plane); each has a picker at /<ws>/nodes and its
 *      per-node tabs at /<ws>/node/<id>. Preferences is /preferences.
 *
 *      Output (one directory per run):
 *
 *          /tmp/agent-qa-out/<host>-<stamp>/…
 *
 *          Copyright (c) 2026, ArtGins.
 *          All Rights Reserved.
 ***********************************************************************/
import {existsSync, mkdirSync, readFileSync, statSync, writeFileSync} from "node:fs";
import {homedir} from "node:os";
import {join, normalize, resolve, sep} from "node:path";
import {execFileSync} from "node:child_process";

const DEFAULTS = {
    URL:     "https://artgins.yunetacontrol.com",
    TIMEOUT: 30000,
    OUT:     "/tmp/agent-qa-out",
};

/*
 *  The DOM contract of the login screen (src/login.js). A change there
 *  breaks this driver LOUDLY, which is the point: a silent pass against
 *  a screen that no longer exists is worse than a failure.
 */
const SEL = {
    form:     ".ylogin-fields",
    user:     "input[name=username]",
    password: "input[name=password]",
    submit:   ".ylogin-cta",
    error:    "[data-role=error]",
    /*  C_YUI_SHELL tags its root with its own gclass name.  */
    shell:    ".C_YUI_SHELL",
    loading:  "#loading-message",
};


                    /***************************
                     *      Arguments
                     ***************************/


function parse_args(argv) {
    const out = {url: process.env.QA_URL || DEFAULTS.URL, routes: [], login: true, checks: [],
                 dist: "", viewport: {width: 1440, height: 900}};
    for(let i = 0; i < argv.length; i++) {
        const a = argv[i];
        if(a === "--url") {
            out.url = argv[++i];
        } else if(a === "--route") {
            out.routes.push(argv[++i]);
        } else if(a === "--check") {
            out.checks.push(argv[++i]);
        } else if(a === "--dist") {
            out.dist = resolve(argv[++i] || "");
            if(!existsSync(join(out.dist, "index.html"))) {
                throw new Error(`--dist ${out.dist}: no index.html there (npm run build first)`);
            }
        } else if(a === "--viewport") {
            const m = /^(\d+)x(\d+)$/.exec(argv[++i] || "");
            if(!m) {
                throw new Error("--viewport is WIDTHxHEIGHT, e.g. 390x844");
            }
            out.viewport = {width: parseInt(m[1], 10), height: parseInt(m[2], 10)};
        } else if(a === "--no-login") {
            out.login = false;
        } else if(a === "--help" || a === "-h") {
            out.help = true;
        } else {
            throw new Error(`unknown argument: ${a}`);
        }
    }
    out.url = out.url.replace(/\/+$/, "");
    return out;
}


                    /***************************
                     *      Credentials
                     ***************************/


function read_creds_file() {
    const f = join(homedir(), ".yuneta", ".qa-creds");
    const out = {};
    if(!existsSync(f)) {
        return out;
    }
    for(const line of readFileSync(f, "utf8").split("\n")) {
        const s = line.trim();
        if(!s || s.startsWith("#")) {
            continue;
        }
        const i = s.indexOf("=");
        if(i > 0) {
            out[s.slice(0, i).trim()] = s.slice(i + 1).trim();
        }
    }
    return out;
}

/*
 *  The list settings, and how many items each must hold to be set.
 */
const LIST_SETTINGS = {
    QA_SCHEMA_TOPICS: 2,
};

/*
 *  A setting as given: from the environment, else from
 *  ~/.yuneta/.qa-creds; "" when it is in neither.
 */
function qa_setting_raw(name) {
    return process.env[name] || read_creds_file()[name] || "";
}

/*
 *  A list setting ("a,b,c"), its items trimmed, empty ones dropped.
 */
function qa_setting_list(name) {
    return qa_setting_raw(name).split(",").map((x) => x.trim()).filter((x) => x);
}

/*
 *  Is it set? A list is set when it holds as many items that are not
 *  empty as LIST_SETTINGS asks: "," is no list.
 */
function qa_setting_is_set(name) {
    if(name in LIST_SETTINGS) {
        return qa_setting_list(name).length >= LIST_SETTINGS[name];
    }
    return !!qa_setting_raw(name);
}

/*
 *  An id of the installation: as given, else the default given. With
 *  none, a text that matches nothing on the page and names the setting,
 *  so the check that needs it fails saying what to set.
 */
function qa_setting(name, default_value) {
    const v = qa_setting_raw(name) || default_value;
    if(v) {
        return v;
    }
    return `<${name} not set: set it in the environment or in ~/.yuneta/.qa-creds>`;
}

/*
 *  The user and the password, from one place: both from the environment
 *  (QA_USER, QA_PASS), or the user from the environment or the file and
 *  its password from the keyring, which is looked up by that user.
 */
function get_credentials() {
    const env_user = process.env.QA_USER || "";
    const env_pass = process.env.QA_PASS || "";
    if(env_pass && !env_user) {
        throw new Error(
            "QA_PASS is set without QA_USER: set both in the environment"
        );
    }
    const user = env_user || read_creds_file().QA_USER || "";
    if(!user) {
        throw new Error(
            "no user: set QA_USER, or QA_USER= in ~/.yuneta/.qa-creds"
        );
    }
    let pass = env_pass;
    if(!pass) {
        /*  The keyring is the only place the password is allowed to live.  */
        try {
            pass = execFileSync(
                "secret-tool",
                ["lookup", "service", "yunetacontrol", "user", user],
                {encoding: "utf8"}
            ).replace(/\n$/, "");
        } catch(e) {
            throw new Error(
                `no password for ${user}: not in QA_PASS, and the keyring ` +
                `lookup failed (secret-tool lookup service yunetacontrol user ${user})`
            );
        }
    }
    if(!pass) {
        throw new Error(`the keyring holds an empty password for ${user}`);
    }
    return {user, pass};
}

/*
 *  The browser's own user agent, with the mark "Playwright" at the end.
 *  The daily report of a node (webstats) counts a user agent with that
 *  mark as a program, not as a visitor: a headless Firefox sends the user
 *  agent of a Firefox, and every QA run was a visitor of the plane. The
 *  string of the browser stays whole, so the app sees the browser it runs
 *  in.
 */
async function marked_user_agent(browser) {
    const probe = await browser.newContext();
    try {
        const page = await probe.newPage();
        const ua = await page.evaluate(() => navigator.userAgent);
        return `${ua} Playwright`;
    } finally {
        await probe.close();
    }
}


                    /***************************
                     *      Checks
                     ***************************/


/*
 *  --check schemaback: the schema editor's «←» lands where browser Back
 *  lands (gobj-ui 7.26.5).  It used to go UP a level -- columns, topics,
 *  treedbs -- whatever came before, so after two topics Back returned to
 *  the first and the arrow to the treedb.
 *
 *  Only navigation: nothing is written.  The yuno is SELECTED in the
 *  picker to get its tab, and unselected again at the end when it was not
 *  selected before -- a check leaves the app as it found it.
 */
const SCHEMA_NODE = qa_setting("QA_SCHEMA_NODE");
const SCHEMA_YUNO = qa_setting("QA_SCHEMA_YUNO");
const SCHEMA_TREEDB = qa_setting("QA_SCHEMA_TREEDB");
const SCHEMA_TOPICS = qa_setting_list("QA_SCHEMA_TOPICS");

async function check_schemaback(page, args, step, out_dir)
{
    const hash = () => page.evaluate(() => decodeURIComponent(window.location.hash));
    const yuno_box = () => page.locator(".tabulator-row", {hasText: SCHEMA_YUNO})
        .locator("input.STATNODES_SEL").first();

    await page.evaluate(() => { window.location.hash = "#/schemas/nodes"; });
    await page.waitForSelector(".tabulator-row", {timeout: DEFAULTS.TIMEOUT});
    const $node = page.locator(".tabulator-row", {hasText: SCHEMA_NODE}).first();
    await $node.locator(".tabulator-data-tree-control").first().click().catch(() => {});
    await page.waitForTimeout(800);
    if(!await yuno_box().count()) {
        step("check schemaback", false, `no '${SCHEMA_YUNO}' under '${SCHEMA_NODE}' in the picker`);
        return false;
    }
    const was_selected = await yuno_box().isChecked();
    if(!was_selected) {
        await yuno_box().click();
        await page.waitForTimeout(1500);
    }

    let ok = false;
    try {
        /*  The yuno's tab: the nav link whose route is under /schemas/node/.  */
        const tab = await page.evaluate((yuno) => {
            const as = [...document.querySelectorAll("a[href^='#/schemas/node/']")];
            const a = as.find((x) => (x.textContent || "").includes(yuno));
            return a? a.getAttribute("href"): null;
        }, SCHEMA_YUNO);
        if(!tab) {
            step("check schemaback", false, `no tab for '${SCHEMA_YUNO}' after selecting it`);
            return false;
        }
        const base = `${tab.slice(1)}/treedb_system_schema/edit`;
        const at = async (topic) => {
            await page.evaluate((h) => { window.location.hash = h; },
                `#${base}/${SCHEMA_TREEDB}/${topic}`);
            await page.waitForTimeout(2500);
            console.log(`    after ${topic}: ${await hash()}`);
        };
        /*  The first visit mounts the editor; the moves are made on a
         *  mounted one.  */
        await at(SCHEMA_TOPICS[0]);
        await at(SCHEMA_TOPICS[0]);
        await at(SCHEMA_TOPICS[1]);
        await page.waitForSelector(".SCHEMA_BACK", {timeout: DEFAULTS.TIMEOUT});
        await page.screenshot({path: join(out_dir, "schemaback-before.png"), fullPage: true});
        await page.click(".SCHEMA_BACK");
        await page.waitForTimeout(2000);
        const by_arrow = await hash();
        const want = decodeURIComponent(`#${base}/${SCHEMA_TREEDB}/${SCHEMA_TOPICS[0]}`);
        ok = by_arrow === want;
        step("check schemaback: the arrow lands where Back would", ok,
            ok? by_arrow: `${by_arrow}, expected ${want}`);

        /*  And a reload ON that position keeps it: the url is the
         *  position, and F5 or a shared link must land there.  */
        await page.goto(`${args.url}/${want}`, {waitUntil: "load"});
        await page.waitForSelector(".C_YUI_SHELL", {timeout: DEFAULTS.TIMEOUT});
        await page.waitForTimeout(5000);
        const by_reload = await hash();
        const kept = by_reload === want;
        step("check schemaback: a reload keeps the position", kept,
            kept? by_reload: `${by_reload}, expected ${want}`);
        ok = ok && kept;
    } finally {
        if(!was_selected) {
            await page.evaluate(() => { window.location.hash = "#/schemas/nodes"; });
            await page.waitForTimeout(1500);
            const $n = page.locator(".tabulator-row", {hasText: SCHEMA_NODE}).first();
            if(!await yuno_box().count()) {
                await $n.locator(".tabulator-data-tree-control").first().click().catch(() => {});
                await page.waitForTimeout(800);
            }
            if(await yuno_box().count() && await yuno_box().isChecked()) {
                await yuno_box().click();
                await page.waitForTimeout(800);
            }
            const left = await yuno_box().isChecked().catch(() => null);
            step("check schemaback: the picker is left as it was", left === false,
                left === false? "": `still selected (${left})`);
            ok = ok && left === false;
        }
    }
    return ok;
}

/*
 *  --check roles: the Roles view of a users store (ROLES_NODE /
 *  ROLES_YUNO, the control center, on deploycenter since 2026-11-22): a route of its own
 *  (`<tab>/roles`, kept by a reload), every role with what it grants and
 *  for what, and a role's sheet saying what its service declares. Read
 *  only: nothing is saved.
 */
const ROLES_NODE = qa_setting("QA_ROLES_NODE", "deploycenter");
const ROLES_YUNO = qa_setting("QA_ROLES_YUNO", "controlcenter");
const ROLES_ROLE = qa_setting("QA_ROLES_ROLE");

async function check_roles(page, args, step, out_dir)
{
    const yuno_box = () => page.locator(".tabulator-row", {hasText: ROLES_YUNO})
        .locator("input.STATNODES_SEL").first();
    await page.evaluate(() => { window.location.hash = "#/users/nodes"; });
    await page.waitForSelector(".tabulator-row", {timeout: DEFAULTS.TIMEOUT});
    const $node = page.locator(".tabulator-row", {hasText: ROLES_NODE}).first();
    await $node.locator(".tabulator-data-tree-control").first().click().catch(() => {});
    await page.waitForTimeout(800);
    if(!await yuno_box().count()) {
        step("check roles", false, `no '${ROLES_YUNO}' under '${ROLES_NODE}' in the picker`);
        return false;
    }
    if(!await yuno_box().isChecked()) {
        await yuno_box().click();
        await page.waitForTimeout(1500);
    }
    const tab = await page.evaluate((yuno) => {
        const as = [...document.querySelectorAll("a[href^='#/users/node/']")];
        const a = as.find((x) => (x.textContent || "").includes(yuno));
        return a? a.getAttribute("href"): null;
    }, ROLES_YUNO);
    if(!tab) {
        step("check roles", false, `no tab for '${ROLES_YUNO}' after selecting it`);
        return false;
    }
    await page.evaluate((h) => { window.location.hash = h; }, `${tab}/roles`);
    const $row = page.locator(".USERS_ROLES_TABLE .tabulator-row", {hasText: ROLES_ROLE}).first();
    try {
        await $row.waitFor({timeout: DEFAULTS.TIMEOUT});
    } catch(e) {
        step("check roles", false, `no role '${ROLES_ROLE}' in the roles view`);
        return false;
    }
    const grants = await $row.locator(".USERS_ROLE_GRANT").allInnerTexts();
    const shown = grants.length > 0 && grants.every((g) => g.trim() !== "");
    step(`check roles: '${ROLES_ROLE}' says what it grants and for what`, shown, grants.join(" | "));

    /*  The control center declares no key to scope its permissions on
     *  (7.34.38: its scenario_id went with the scenarios): the sheet says
     *  what it declares, and the global `__execute_command__` its command  */
    await $row.click();
    let sheet_ok = false;
    try {
        await page.locator(".USERS_ROLE_SHEET").waitFor({timeout: DEFAULTS.TIMEOUT});
        const declared = await page.locator(".USERS_ROLE_DECLARED").textContent();
        sheet_ok = (declared || "").trim() !== "";
    } catch(e) {
        sheet_ok = false;
    }
    await page.screenshot({path: join(out_dir, "check_roles_sheet.png"), fullPage: true});
    step("check roles: its sheet says what the service declares", sheet_ok, "");
    await page.keyboard.press("Escape");
    await page.waitForTimeout(500);

    await page.reload();
    await page.waitForTimeout(4000);
    const kept = await page.locator(".USERS_ROLES_TABLE .tabulator-row", {hasText: ROLES_ROLE}).count();
    await page.screenshot({path: join(out_dir, "check_roles_reload.png"), fullPage: true});
    step("check roles: a reload keeps the roles view", kept > 0,
        await page.evaluate(() => decodeURIComponent(window.location.hash)));
    return shown && sheet_ok && kept > 0;
}

/*
 *  --check tablecols: every column of an admin table is shown, at any
 *  width. Where the columns do not fit, the table scrolls sideways; it
 *  never hides a column (no responsiveLayout "hide"). And each cell is
 *  as tall as its row, also where one cell wraps. Looks at the users
 *  and the roles of a users store (ROLES_NODE / ROLES_YUNO) and at the
 *  picker of nodes (a tree). Run it at
 *  --viewport 390x844 too. Read only.
 */
async function check_tablecols(page, args, step, out_dir)
{
    let ok = true;
    const look = async (name, selector, shot) => {
        try {
            await page.locator(`${selector} .tabulator-header:visible`).first().waitFor({timeout: DEFAULTS.TIMEOUT});
            await page.waitForTimeout(1000);
        } catch(e) {
            await page.screenshot({path: join(out_dir, shot), fullPage: true});
            step(`check tablecols: ${name}`, false, "the table is not shown");
            ok = false;
            return;
        }
        const r = await page.evaluate((sel) => {
            const $t = [...document.querySelectorAll(sel)].find(($x) => $x.offsetParent !== null);
            if(!$t) {
                return {columns: 0, hidden: [], uneven: [], scrolls: false};
            }
            const cols = [...$t.querySelectorAll(".tabulator-header .tabulator-col[tabulator-field]")];
            const hidden = cols.filter(($c) => getComputedStyle($c).display === "none")
                .map(($c) => $c.getAttribute("tabulator-field"));
            const $h = $t.querySelector(".tabulator-tableholder");
            /*  Each cell as tall as its row: the lines between the cells
             *  of a row meet  */
            const uneven = [];
            for(const $r of $t.querySelectorAll(".tabulator-tableholder .tabulator-row")) {
                const rh = $r.getBoundingClientRect().height;
                for(const $c of $r.querySelectorAll(":scope > .tabulator-cell")) {
                    const ch = $c.getBoundingClientRect().height;
                    if(Math.abs(ch - rh) > 1.5) {
                        uneven.push(`${$c.getAttribute("tabulator-field")} ${Math.round(ch)}/${Math.round(rh)}`);
                    }
                }
            }
            return {
                columns: cols.length,
                hidden,
                uneven,
                scrolls: !!$h && $h.scrollWidth > $h.clientWidth
            };
        }, selector);
        await page.screenshot({path: join(out_dir, shot), fullPage: true});
        const good = r.columns > 0 && r.hidden.length === 0;
        step(`check tablecols: ${name} shows every column`, good,
            r.hidden.length ? `hidden: ${r.hidden.join(", ")}` :
                `${r.columns} columns${r.scrolls ? ", the table scrolls sideways" : ""}`);
        const even = r.uneven.length === 0;
        step(`check tablecols: ${name}, each cell as tall as its row`, even,
            even ? "" : `${r.uneven.length} cells, the first: ${r.uneven.slice(0, 3).join(", ")} (cell/row px)`);
        ok = ok && even;
        ok = ok && good;
    };

    await page.evaluate(() => { window.location.hash = "#/users/nodes"; });
    await page.waitForSelector(".STATNODES_TABLE .tabulator-row", {timeout: DEFAULTS.TIMEOUT});
    const $tree = page.locator(".STATNODES_TABLE .tabulator-row", {hasText: ROLES_NODE}).first()
        .locator(".tabulator-data-tree-control").first();
    await $tree.click().catch(() => {});
    await look("the picker of nodes", ".STATNODES_TABLE", "tablecols_picker.png");
    await $tree.click().catch(() => {});     /*  folded again, as open_roles_tab() finds it  */

    await open_roles_tab(page);
    await look("the roles", ".USERS_ROLES_TABLE", "tablecols_roles.png");
    const tab = await page.evaluate(() =>
        window.location.hash.replace(/\/roles$/, ""));
    await page.evaluate((h) => { window.location.hash = h; }, tab);
    await look("the users", ".USERS_TABLE", "tablecols_users.png");
    return ok;
}

/*
 *  --check roleswrite: a role written from its sheet reaches the store.
 *  Creates `qa-tmp-<time>` (`__execute_command__` scoped on a command that
 *  does not exist: it lets nobody do anything, and nobody holds it), edits
 *  its description, then deletes it -- the store is left as it was found.
 *  Up to 7.34.37 it was read-scenarios on a scenario that does not exist.
 */
async function open_roles_tab(page)
{
    const yuno_box = () => page.locator(".tabulator-row", {hasText: ROLES_YUNO})
        .locator("input.STATNODES_SEL").first();
    await page.evaluate(() => { window.location.hash = "#/users/nodes"; });
    await page.waitForSelector(".tabulator-row", {timeout: DEFAULTS.TIMEOUT});
    const $node = page.locator(".tabulator-row", {hasText: ROLES_NODE}).first();
    await $node.locator(".tabulator-data-tree-control").first().click().catch(() => {});
    await page.waitForTimeout(800);
    if(!await yuno_box().isChecked()) {
        await yuno_box().click();
        await page.waitForTimeout(1500);
    }
    const tab = await page.evaluate((yuno) => {
        const as = [...document.querySelectorAll("a[href^='#/users/node/']")];
        const a = as.find((x) => (x.textContent || "").includes(yuno));
        return a? a.getAttribute("href"): null;
    }, ROLES_YUNO);
    await page.evaluate((h) => { window.location.hash = h; }, `${tab}/roles`);
    await page.locator(".USERS_ROLES_TABLE .tabulator-row").first().waitFor({timeout: DEFAULTS.TIMEOUT});
}

async function check_roleswrite(page, args, step, out_dir)
{
    const id = `qa-tmp-${Date.now()}`;
    const row = () => page.locator(".USERS_ROLES_TABLE .tabulator-row", {hasText: id});
    await open_roles_tab(page);

    await page.locator(".USERS_NEW").click();
    await page.locator(".USERS_ROLE_SHEET").waitFor({timeout: DEFAULTS.TIMEOUT});
    await page.fill(".USERS_ROLE_SHEET .USERS_ROLE_ID_INPUT", id);
    await page.fill(".USERS_ROLE_SHEET .USERS_ROLE_DESCRIPTION", "QA temporary role");
    await page.fill(".USERS_ROLE_SHEET .USERS_ROLE_SERVICE", "controlcenter");
    await page.fill(".USERS_ROLE_SHEET .USERS_ROLE_PERMISSION", "__execute_command__");
    await page.fill(".USERS_ROLE_SHEET .USERS_ROLE_SCOPE", "command=qa-no-such-command");
    await page.locator(".USERS_ROLE_SHEET .USERS_ROLE_SAVE").click();
    let created = false;
    try {
        await row().first().waitFor({timeout: DEFAULTS.TIMEOUT});
        created = /command=qa-no-such-command/.test(await row().first().innerText());
    } catch(e) {
        created = false;
    }
    step("check roleswrite: a new role reaches the store", created, id);
    if(!created) {
        await page.screenshot({path: join(out_dir, "check_roleswrite.png"), fullPage: true});
        return false;
    }

    await row().first().click();
    await page.locator(".USERS_ROLE_SHEET").waitFor({timeout: DEFAULTS.TIMEOUT});
    await page.fill(".USERS_ROLE_SHEET .USERS_ROLE_DESCRIPTION", "QA temporary role, edited");
    await page.locator(".USERS_ROLE_SHEET .USERS_ROLE_SAVE").click();
    let edited = false;
    try {
        await page.locator(".USERS_ROLES_TABLE .tabulator-row", {hasText: "edited"}).first()
            .waitFor({timeout: DEFAULTS.TIMEOUT});
        edited = true;
    } catch(e) {
        edited = false;
    }
    step("check roleswrite: an edited role is saved", edited, "");

    await row().first().click();
    await page.locator(".USERS_ROLE_SHEET").waitFor({timeout: DEFAULTS.TIMEOUT});
    await page.locator(".USERS_ROLE_SHEET .USERS_ROLE_DELETE").click();
    await page.locator(".USERS_CONFIRM_DELETE_ROLE_DIALOG button.is-danger").click()
        .catch(async () => {
            await page.getByRole("button", {name: /delete role|borrar rol/i}).last().click();
        });
    let gone = false;
    for(let i = 0; i < 20 && !gone; i++) {
        await page.waitForTimeout(500);
        gone = (await row().count()) === 0;
    }
    await page.screenshot({path: join(out_dir, "check_roleswrite.png"), fullPage: true});
    step("check roleswrite: the role is deleted again", gone, gone? "" : `${id} is still there: delete it`);
    return created && edited && gone;
}

/*
 *  --check noderecord: the table of the nodes of Commands. Host and uuid
 *  are link-coloured (they open the node), role is not; a real click on
 *  the host of the first row opens its tab, and a click on its version
 *  shows its card in a dialog: its hostname, its os, no __md_iev__. The
 *  answer of the card (a tagged `list-agents expand=1`) turns no tab red:
 *  C_APP must not take it for the list of live nodes. The tab opened is
 *  closed again. Read only on the control center.
 */
async function check_noderecord(page, args, step, out_dir)
{
    await page.evaluate(() => {
        window.location.hash = "#/commands/nodes";
    });
    const $host = page.locator(".NODES_TABLE .tabulator-row .NODES_HOST:visible").first();
    try {
        await $host.waitFor({timeout: DEFAULTS.TIMEOUT});
    } catch(e) {
        step("check noderecord", false, "no row in the table of the nodes");
        return false;
    }
    let ok = true;
    let detail = "";
    const host = (await $host.textContent()).trim();
    const colors = await page.evaluate(() => {
        const color = (sel) => {
            const $e = document.querySelector(sel);
            return $e ? getComputedStyle($e).color : "";
        };
        return {
            host: color(".NODES_TABLE .NODES_HOST.has-text-link"),
            uuid: color(".NODES_TABLE .NODES_UUID.has-text-link"),
            role: color(".NODES_TABLE .tabulator-cell[tabulator-field='role'] .NODES_RECORD_OPENER")
        };
    });
    if(!colors.host || !colors.uuid || !colors.role || colors.host === colors.role) {
        ok = false;
    }
    detail += `host color '${colors.host}', uuid '${colors.uuid}', role '${colors.role}'`;

    const click_center = async ($el) => {
        const box = await $el.boundingBox();
        await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    };
    const tabs = () => page.evaluate(() => ({
        on: document.querySelectorAll(".yui-nav-connected").length,
        off: document.querySelectorAll(".yui-nav-disconnected").length
    }));

    await click_center($host);
    await page.waitForTimeout(1500);
    const before = await tabs();
    if(before.on < 1) {
        ok = false;
        detail += `; the click on '${host}' opened no tab`;
    }
    await page.evaluate(() => {
        window.location.hash = "#/commands/nodes";
    });
    await page.waitForTimeout(800);

    const $row = page.locator(".NODES_TABLE .tabulator-row", {
        has: page.locator(".NODES_HOST", {hasText: host})
    }).first();
    await click_center($row.locator(".tabulator-cell[tabulator-field='version'] .NODES_RECORD_OPENER"));
    const $json = page.locator(".NODES_RECORD_JSON:visible").first();
    let record = null;
    try {
        await $json.waitFor({timeout: DEFAULTS.TIMEOUT});
        record = JSON.parse(await $json.textContent());
    } catch(e) {
        ok = false;
        detail += `; no record dialog (${e.message.split("\n")[0]})`;
    }
    await page.screenshot({path: join(out_dir, "check_noderecord.png"), fullPage: true});
    if(record) {
        const one = Array.isArray(record) ? record[0] : record;
        if(one.yuno_name !== host || !one.os || "__md_iev__" in one) {
            ok = false;
        }
        detail += `; record of '${one.yuno_name}', os '${one.os && one.os.pretty_name}', ` +
            `${Object.keys(one).length} keys, __md_iev__ ${"__md_iev__" in one ? "SHOWN" : "left out"}`;
    }
    await page.waitForTimeout(1000);
    const after = await tabs();
    if(after.off !== before.off || after.on !== before.on) {
        ok = false;
    }
    detail += `; tabs green/red before ${before.on}/${before.off}, after ${after.on}/${after.off}`;

    await page.keyboard.press("Escape");
    await page.waitForTimeout(500);
    const still = await page.locator(".NODES_RECORD_JSON:visible").count();
    if(still !== 0) {
        ok = false;
        detail += "; Escape did not close the dialog";
    }
    await click_center($row.locator(".NODES_HOST"));
    await page.waitForTimeout(800);
    step("check noderecord: host/uuid are links, a node's card in a dialog, no tab turned red", ok, detail);
    return ok;
}

/*
 *  --check files: the Files workspace of the agent22 plane (only there;
 *  run it with --url of the .ovh plane), on QA_FILES_NODE, an agent22 of
 *  7.34.4 or later. Read only: nothing is written on the node.
 *
 *  The node's tab is opened from the picker (a click on its host). Then:
 *  the root lists QA_FILES_DIR's first segment; the route of
 *  QA_FILES_DIR (default /yuneta/agent) lists it and the path box says
 *  it; every column is shown, with the size and the date of a row (a
 *  phone scrolls the table sideways to them); a click on QA_FILES_FILE
 *  (default yuneta_agent22.json) shows its
 *  text in a dialog; QA_FILES_DOWNLOAD (default yuneta_agent22, some 35
 *  MiB: five chunks through the control center) is downloaded, and the
 *  file saved is the size the table says; Up, clicked right after a
 *  download starts, goes to the parent, in the route too (a listing
 *  refused busy is asked again); and a reload of a directory's route
 *  keeps it.
 */
const FILES_NODE = qa_setting("QA_FILES_NODE");
const FILES_DIR = qa_setting("QA_FILES_DIR", "/yuneta/agent");
const FILES_FILE = qa_setting("QA_FILES_FILE", "yuneta_agent22.json");
const FILES_DOWNLOAD = qa_setting("QA_FILES_DOWNLOAD", "yuneta_agent22");

/*  size_text() of files_helpers.js: the size the table shows  */
function files_size_text(bytes)
{
    if(bytes < 1024) {
        return `${bytes} B`;
    }
    const units = ["KiB", "MiB", "GiB", "TiB"];
    let v = bytes;
    let u = -1;
    while(v >= 1024 && u < units.length - 1) {
        v /= 1024;
        u++;
    }
    return `${v.toFixed(1)} ${units[u]}`;
}

async function check_files(page, args, step, out_dir)
{
    const hash = () => page.evaluate(() => decodeURIComponent(window.location.hash));
    const go = async (h) => {
        await page.evaluate((x) => { window.location.hash = x; }, h);
        await page.waitForTimeout(2500);
    };
    const names = () => page.evaluate(() =>
        [...document.querySelectorAll(".FILES_TABLE .tabulator-row .FILES_NAME")].map((e) => e.textContent));
    const path_box = () => page.evaluate(() => {
        const $i = document.querySelector(".FILES_PATH");
        return $i ? $i.value : null;
    });

    await go("#/files/nodes");
    const $host = page.locator(".NODES_TABLE .tabulator-row .NODES_HOST:visible", {hasText: FILES_NODE}).first();
    try {
        await $host.waitFor({timeout: DEFAULTS.TIMEOUT});
    } catch(e) {
        step("check files", false, `no '${FILES_NODE}' in the picker of Files (an agent22 of 7.34.4 or later)`);
        return false;
    }
    await $host.click();
    await page.waitForTimeout(1500);
    const tab = await page.evaluate((node) => {
        const as = [...document.querySelectorAll("a[href^='#/files/node/']")];
        const a = as.find((x) => (x.getAttribute("href") || "").includes(encodeURIComponent(node)));
        return a ? a.getAttribute("href") : null;
    }, FILES_NODE);
    if(!tab) {
        step("check files", false, `no tab for '${FILES_NODE}' after a click on it`);
        return false;
    }

    let ok = true;
    const first = FILES_DIR.split("/").filter((x) => x)[0] || "";
    await go(tab);
    await page.waitForSelector(".FILES_TABLE .tabulator-row", {timeout: DEFAULTS.TIMEOUT});
    let at_root = await names();
    let root_ok = (await path_box()) === "/" && at_root.includes(first);
    step("check files: the root lists the disk", root_ok,
        `path '${await path_box()}', ${at_root.length} entries${root_ok ? "" : `, no '${first}'`}`);
    ok = ok && root_ok;
    await page.screenshot({path: join(out_dir, "files-root.png"), fullPage: true});

    const dir_route = `${tab}${FILES_DIR.split("/").map((x) => encodeURIComponent(x)).join("/")}`;
    await go(dir_route);
    const rows_of = () => page.evaluate(() => {
        return document.querySelectorAll(".FILES_TABLE .tabulator-row").length;
    });
    let dir_ok = (await path_box()) === FILES_DIR && (await rows_of()) > 0;
    step(`check files: the route of ${FILES_DIR} lists it`, dir_ok,
        `path '${await path_box()}', ${await rows_of()} rows on the page`);
    ok = ok && dir_ok;
    await page.screenshot({path: join(out_dir, "files-dir.png"), fullPage: true});

    /*  Every column is shown at any width, with the size and the date of
     *  the first row; where the columns do not fit the table scrolls
     *  sideways, and the date is reached by scrolling  */
    const cols = await page.evaluate(() => {
        const fields = ["name", "size", "mtime", "mode", "owner", "group"];
        const $t = document.querySelector(".FILES_TABLE");
        const hidden = fields.filter((f) => {
            const $c = $t.querySelector(`.tabulator-col[tabulator-field='${f}']`);
            return !$c || getComputedStyle($c).display === "none";
        });
        const $row = $t.querySelector(".tabulator-row");
        const cell = (f) => {
            const $c = $row && $row.querySelector(`.tabulator-cell[tabulator-field='${f}']`);
            return $c ? $c.textContent.trim() : "";
        };
        const $h = $t.querySelector(".tabulator-tableholder");
        const $d = $t.querySelector(".tabulator-col[tabulator-field='mtime']");
        let date_reached = true;
        if($h.scrollWidth > $h.clientWidth && $d) {
            $h.scrollLeft = $d.offsetLeft;
            const hb = $h.getBoundingClientRect();
            const $dc = $row && $row.querySelector(".tabulator-cell[tabulator-field='mtime']");
            const db = $dc ? $dc.getBoundingClientRect() : null;
            date_reached = !!db && db.left >= hb.left - 1 && db.left < hb.right;
            $h.scrollLeft = 0;
        }
        return {hidden, size: cell("size"), mtime: cell("mtime"),
                scrolls: $h.scrollWidth > $h.clientWidth, date_reached};
    });
    let cols_ok = cols.hidden.length === 0 && cols.size !== "" && cols.mtime !== "" && cols.date_reached;
    step("check files: every column is shown, the size and the date too", cols_ok,
        cols.hidden.length ? `hidden: ${cols.hidden.join(", ")}` :
            `first row: '${cols.size}', '${cols.mtime}'` +
            `${cols.scrolls ? `, the table scrolls sideways${cols.date_reached ? "" : " but the date is not reached"}` : ""}`);
    ok = ok && cols_ok;

    /*  Found as a person finds it: the filter of the column of names
     *  (the directory can hold more than one page)  */
    /*  typed key by key: Tabulator filters on the keys, not on a fill  */
    await page.locator(".FILES_TABLE .tabulator-col[tabulator-field='name'] input").pressSequentially(FILES_FILE);
    await page.waitForTimeout(1200);
    await page.locator(".FILES_TABLE .tabulator-row .FILES_NAME", {hasText: FILES_FILE}).first().click();
    let view_ok = false;
    try {
        await page.waitForSelector(".FILES_VIEW_DIALOG .FILES_VIEW_TEXT", {timeout: DEFAULTS.TIMEOUT});
        const text = await page.locator(".FILES_VIEW_DIALOG .FILES_VIEW_TEXT").textContent();
        view_ok = text.length > 0;
        step(`check files: ${FILES_FILE} is shown as text`, view_ok, `${text.length} characters`);
    } catch(e) {
        step(`check files: ${FILES_FILE} is shown as text`, false, "no dialog with its text");
    }
    ok = ok && view_ok;
    await page.screenshot({path: join(out_dir, "files-view.png"), fullPage: true});
    await page.keyboard.press("Escape");
    await page.waitForTimeout(800);

    const $filter = page.locator(".FILES_TABLE .tabulator-col[tabulator-field='name'] input");
    await $filter.fill("");
    await $filter.pressSequentially(FILES_DOWNLOAD);
    await page.waitForTimeout(1200);
    const $row = page.locator(".FILES_TABLE .tabulator-row").filter({
        has: page.locator(".FILES_NAME", {hasText: new RegExp(`^${FILES_DOWNLOAD.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`)})
    }).first();
    let dl_ok = false;
    try {
        const shown = (await $row.locator(".tabulator-cell[tabulator-field='size']").textContent()).trim();
        const [download] = await Promise.all([
            page.waitForEvent("download", {timeout: 180000}),
            $row.locator(".FILES_DOWNLOAD").click()
        ]);
        const saved = join(out_dir, "files-download.bin");
        await download.saveAs(saved);
        const bytes = statSync(saved).size;
        dl_ok = bytes > 0 && files_size_text(bytes) === shown;
        step(`check files: ${FILES_DOWNLOAD} is downloaded whole`, dl_ok,
            `${bytes} bytes saved (${files_size_text(bytes)}), the table says ${shown}`);
    } catch(e) {
        step(`check files: ${FILES_DOWNLOAD} is downloaded whole`, false, String(e).split("\n")[0]);
    }
    ok = ok && dl_ok;

    /*  Up right after a download starts: the listing goes behind a chunk
     *  that the link may still hold. agent22 (7.34.5+) refuses it busy and
     *  the view asks again, so the parent is listed, never "cannot list"  */
    const before = args.problems.length;
    await $row.locator(".FILES_DOWNLOAD").click();
    await page.waitForTimeout(600);
    await $filter.fill("");
    await $filter.press("Backspace");
    await page.click(".FILES_UP");
    const parent = FILES_DIR.split("/").slice(0, -1).join("/") || "/";
    const child = FILES_DIR.split("/").filter((x) => x).pop() || "";
    const message_key = () => page.evaluate(() => {
        const $m = document.querySelector(".FILES_MESSAGE_TEXT");
        return $m ? ($m.getAttribute("data-i18n") || $m.getAttribute("i18n") || $m.textContent) : "";
    });
    let listed = false;
    for(let i = 0; i < 20 && !listed; i++) {
        await page.waitForTimeout(500);
        listed = (await path_box()) === parent && (await names()).includes(child);
    }
    const msg = await message_key();
    /*  The view says the drop with one WARNING, the one this step causes:
     *  it is not a problem of the page  */
    const said = args.problems.slice(before);
    const drop = said.findIndex((x) => /the download of '.*' was dropped/.test(x));
    if(drop >= 0) {
        args.problems.splice(before + drop, 1);
    }
    let up_ok = listed && msg !== "cannot list the directory" &&
        (await hash()).endsWith(parent === "/" ? tab.slice(1) : parent);
    step("check files: Up during a download goes to the parent, in the route too", up_ok,
        `path '${await path_box()}', route '${await hash()}'${drop >= 0 ? ", a download dropped" : ""}` +
        `${msg ? `, message '${msg}'` : ""}`);
    ok = ok && up_ok;

    await page.goto(`${args.url}/${dir_route}`, {waitUntil: "load"});
    await page.waitForSelector(".C_YUI_SHELL", {timeout: DEFAULTS.TIMEOUT});
    await page.waitForTimeout(5000);
    let kept = (await path_box()) === FILES_DIR && (await rows_of()) > 0;
    step("check files: a reload keeps the directory", kept, `path '${await path_box()}'`);
    ok = ok && kept;
    return ok;
}

const CHECKS = {
    schemaback: check_schemaback,
    roles: check_roles,
    roleswrite: check_roleswrite,
    noderecord: check_noderecord,
    files: check_files,
    tablecols: check_tablecols,
};

/*
 *  The settings each check cannot run without (those with a default are
 *  not listed). A check missing one fails before the browser is launched,
 *  with a message that names it -- not with "no row" or "no card" for an
 *  id that was never given.
 */
const CHECK_SETTINGS = {
    schemaback: ["QA_SCHEMA_NODE", "QA_SCHEMA_YUNO", "QA_SCHEMA_TREEDB", "QA_SCHEMA_TOPICS"],
    roles: ["QA_ROLES_ROLE"],
    roleswrite: [],
    files: ["QA_FILES_NODE"],
};

/*
 *  The checks asked for that cannot run: a name that is no check, or a
 *  setting that is not set. Asked before the browser is launched, so a
 *  run that cannot do what it was asked opens nothing and signs nobody
 *  in.
 */
function checks_not_runnable(names) {
    const out = [];
    for(const name of names) {
        if(!CHECKS[name]) {
            out.push(`check ${name} — no such check`);
            continue;
        }
        const unset = (CHECK_SETTINGS[name] || []).filter((n) => !qa_setting_is_set(n));
        if(unset.length) {
            const said = unset.map((n) => (LIST_SETTINGS[n] > 1)? `${n} (${LIST_SETTINGS[n]} items)` : n);
            out.push(`check ${name} — ${said.join(", ")} not set: ` +
                "set it in the environment or in ~/.yuneta/.qa-creds");
        }
    }
    return out;
}


                    /***************************
                     *      Run
                     ***************************/


async function main() {
    const args = parse_args(process.argv.slice(2));
    if(args.help) {
        console.log(readFileSync(new URL(import.meta.url)).toString()
            .split("Usage:")[1].split("*/")[0].replace(/^\s*\*/gm, ""));
        return 0;
    }

    const not_runnable = checks_not_runnable(args.checks);
    if(not_runnable.length) {
        console.log(`\nQA: ${args.url}  (nothing opened)\n`);
        for(const line of not_runnable) {
            console.log(`  FAIL  ${line}`);
        }
        console.log("");
        return 1;
    }

    const pw_path = qa_setting("QA_PW");
    if(!existsSync(pw_path)) {
        throw new Error(
            `playwright not found at ${pw_path}. Set QA_PW to a checkout that has it.`
        );
    }
    /*  playwright is CommonJS, so an ESM import hands it over on `default`
     *  in some node versions and flattened in others. Accept both.  */
    const pw_mod = await import(pw_path + "/index.js");
    const pw = pw_mod.default?.chromium ? pw_mod.default : pw_mod;

    /*  firefox by default because it is the engine this machine has
     *  downloaded, and QA_BROWSER=chromium needs `npx playwright install`
     *  first. Note firefox reports navigator.language as the literal
     *  string "undefined" under Playwright, so anything reading it must
     *  go through a guard — gobj-ui's safe_locale() does.  */
    const want = process.env.QA_BROWSER || "firefox";
    const engine = pw[want];
    if(!engine) {
        throw new Error(`playwright at ${pw_path} exports no ${want}`);
    }

    const host = new URL(args.url).host;
    const stamp = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
    const out_dir = join(process.env.QA_OUT || DEFAULTS.OUT, `${host}-${stamp}`);
    mkdirSync(out_dir, {recursive: true});

    const browser = await engine.launch();
    const context = await browser.newContext({
        viewport: args.viewport,
        userAgent: await marked_user_agent(browser),
    });
    if(args.dist) {
        /*  The plane's files from the local build: what a deploy (an
         *  rsync of dist/) would serve. Anything else -- the BFF, the
         *  websockets -- is the plane's.  */
        const origin = new URL(args.url).origin;
        await context.route((u) => u.origin === origin, async (route) => {
            const req = route.request();
            let rel = decodeURIComponent(new URL(req.url()).pathname);
            if(rel === "/") {
                rel = "/index.html";
            }
            const f = join(args.dist, normalize(rel));
            if(req.method() === "GET" && f.startsWith(args.dist + sep) &&
                    existsSync(f) && statSync(f).isFile()) {
                await route.fulfill({path: f});
            } else {
                await route.fallback();
            }
        });
    }
    const page = await context.newPage();

    /*
     *  Everything the page says, kept whole. A QA run that only reports
     *  "it loaded" hides the errors that a user would meet later.
     */
    const console_lines = [];
    const problems = [];
    page.on("console", (m) => {
        const line = `[${m.type()}] ${m.text()}`;
        console_lines.push(line);
        if(m.type() === "error" || m.type() === "warning") {
            problems.push(line);
        }
    });
    page.on("pageerror", (e) => {
        const line = `[pageerror] ${e.message}`;
        console_lines.push(line);
        problems.push(line);
    });
    page.on("requestfailed", (r) => {
        const line = `[requestfailed] ${r.url()} — ${r.failure()?.errorText}`;
        console_lines.push(line);
        problems.push(line);
    });

    const steps = [];
    const step = (name, ok, detail) => {
        steps.push({name, ok, detail: detail || ""});
        console.log(`  ${ok ? "OK  " : "FAIL"}  ${name}${detail ? " — " + detail : ""}`);
    };

    let failed = false;
    try {
        console.log(`\nQA: ${args.url}  (${want}, ${args.viewport.width}x${args.viewport.height}` +
            `${args.dist ? `, files from ${args.dist}` : ""})\n`);

        const resp = await page.goto(args.url, {
            waitUntil: "domcontentloaded", timeout: DEFAULTS.TIMEOUT,
        });
        step("page loads", resp.ok(), `HTTP ${resp.status()}`);
        failed ||= !resp.ok();

        /*  The bundle replaces the static loading card. If it is still
         *  there, the module graph never ran.  */
        await page.waitForSelector(SEL.form, {timeout: DEFAULTS.TIMEOUT});
        step("bundle boots and paints the login form", true);

        const subtitle = await page.locator(".ylogin-subtitle").first().textContent();
        step("plane identified by hostname", !!subtitle, subtitle?.trim());

        if(args.login) {
            const {user, pass} = get_credentials();
            await page.fill(SEL.user, user);
            await page.fill(SEL.password, pass);
            await page.click(SEL.submit);

            /*  Either the shell mounts, or the form shows why it did not.  */
            const shell = page.waitForSelector(SEL.shell, {timeout: DEFAULTS.TIMEOUT})
                .then(() => "shell");
            const denied = page.waitForSelector(`${SEL.error}:not([hidden])`,
                {timeout: DEFAULTS.TIMEOUT}).then(() => "denied");
            const who = await Promise.race([shell, denied]).catch(() => "timeout");

            if(who === "shell") {
                step(`sign in as ${user}`, true);
            } else if(who === "denied") {
                const msg = await page.locator(SEL.error).first().textContent();
                step(`sign in as ${user}`, false, msg?.trim());
                failed = true;
            } else {
                step(`sign in as ${user}`, false, "neither shell nor error appeared");
                failed = true;
            }

            if(who === "shell") {
                /*  A mounted shell is not a connected one.  */
                await page.waitForTimeout(2500);
                const connected = await page.evaluate(() =>
                    !!document.querySelector(".C_YUI_SHELL")?.textContent);
                step("shell renders content", connected);
                failed ||= !connected;

                args.problems = problems;
                for(const name of args.checks) {
                    const ok = await CHECKS[name](page, args, step, out_dir);
                    failed ||= !ok;
                }

                for(const route of args.routes) {
                    await page.goto(`${args.url}/#${route}`, {waitUntil: "load"});
                    await page.waitForTimeout(1500);
                    const has = await page.evaluate(() =>
                        !!document.querySelector(".C_YUI_SHELL"));
                    step(`route ${route}`, has);
                    failed ||= !has;
                    await page.screenshot({
                        path: join(out_dir, `route${route.replace(/\W+/g, "_")}.png`),
                        fullPage: true,
                    });
                }
            }
        }

        await page.screenshot({path: join(out_dir, "final.png"), fullPage: true});

        /*  A message of concern fails the run: a page that loads and
         *  logs an ERROR is not a clean deploy, and printing the count
         *  without failing let one through.  */
        step("console has nothing of concern", problems.length === 0,
            problems.length ? `${problems.length}, the first: ${problems[0]}` : "");
        failed ||= problems.length > 0;
    } catch(e) {
        step("run", false, e.message);
        failed = true;
        await page.screenshot({path: join(out_dir, "failure.png"), fullPage: true})
            .catch(() => {});
    } finally {
        writeFileSync(join(out_dir, "console.log"), console_lines.join("\n") + "\n");
        writeFileSync(join(out_dir, "result.json"),
            JSON.stringify({url: args.url, steps, problems}, null, 4) + "\n");
        await browser.close();
    }

    console.log(`\n  console messages: ${console_lines.length}, of concern: ${problems.length}`);
    for(const p of problems.slice(0, 15)) {
        console.log(`    ${p}`);
    }
    if(problems.length > 15) {
        console.log(`    … ${problems.length - 15} more, see console.log`);
    }
    console.log(`\n  output: ${out_dir}\n`);

    return failed ? 1 : 0;
}

main().then((c) => process.exit(c)).catch((e) => {
    console.error(`\nQA driver error: ${e.message}\n`);
    process.exit(2);
});
