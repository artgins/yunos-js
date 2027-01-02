#!/usr/bin/env node
/***********************************************************************
 *          scripts/e2e.mjs
 *
 *      The page of dist/ in a real browser, with the real yuno doccenter
 *      behind it and a git repository as its source.
 *
 *      Everything runs in namespaces of its own (network, files, users),
 *      on a /yuneta that is an empty directory: no port, no store and no
 *      key of this machine is touched. The agent makes the key of the
 *      store there, as it does on a node. What is not real is who signs
 *      in: the server of this script answers /auth/* in the place of the
 *      auth_bff and of the identity provider, with tokens of a key of its
 *      own. The token goes in an httpOnly cookie and the yuno checks it,
 *      as in a deployment.
 *
 *      Usage, after `yunetas build` and `npm run build`:
 *
 *          npm run e2e
 *          npm run e2e -- --shots /tmp/shots        # and pictures of the page
 *          npm run e2e -- --repo <clone> --shots /tmp/shots
 *                                                   # only pictures, with the
 *                                                   # documents of that clone
 *
 *          Copyright (c) 2027, ArtGins.
 *          All Rights Reserved.
 ***********************************************************************/
import {execFileSync, spawn, spawnSync} from "node:child_process";
import {generateKeyPairSync, sign} from "node:crypto";
import {
    appendFileSync, copyFileSync, existsSync, mkdirSync, mkdtempSync, openSync, readFileSync, rmSync,
    statSync, writeFileSync,
} from "node:fs";
import {createServer} from "node:http";
import {connect} from "node:net";
import {tmpdir} from "node:os";
import {dirname, extname, join, resolve} from "node:path";
import {fileURLToPath} from "node:url";

const HERE = dirname(dirname(fileURLToPath(import.meta.url)));
const SDK = resolve(HERE, "../../..");
const WORK = process.env.DOCCENTER_E2E_WORK || "";

function option(name)
{
    const at = process.argv.indexOf(name);
    return at < 0 ? "" : resolve(process.argv[at + 1]);
}
const SHOTS = option("--shots");
const CLONE = option("--repo");

const ORIGIN = "http://localhost:8080";
const REPO = "/yuneta/repos/team.git";
const TREE = "/yuneta/tree";

/***************************************************************
 *      Outside: make the sandbox, and run this script in it
 ***************************************************************/
function outside()
{
    const needed = {
        doccenter:    join(SDK, "yunos/c/doccenter/build/doccenter"),
        yuneta_agent: join(SDK, "yunos/c/yuno_agent/build/yuneta_agent"),
        ycommand:     join(SDK, "utils/c/ycommand/build/ycommand")
    };
    for(const path of [...Object.values(needed), join(HERE, "dist/index.html")]) {
        if(!existsSync(path)) {
            console.error(`e2e: no ${path}: run 'yunetas build' and 'npm run build' first`);
            process.exit(2);
        }
    }
    const work = mkdtempSync(join(tmpdir(), "doccenter_e2e_"));
    for(const dir of ["node", "real"]) {
        mkdirSync(join(work, dir));
    }
    for(const [name, path] of Object.entries(needed)) {
        copyFileSync(path, join(work, name));
    }
    writeFileSync(join(work, "passwd"), "yuneta:x:0:0:yuneta:/yuneta:/bin/bash\n");
    writeFileSync(join(work, "group"), "yuneta:x:0:yuneta\n");

    /*  The browser and this script are read from the real /yuneta, that
     *  the sandbox has at <work>/real  */
    const script = fileURLToPath(import.meta.url).replace(/^\/yuneta\//, `${work}/real/`);
    const args = process.argv.slice(2).map((arg) => arg.replace(/^\/yuneta\//, `${work}/real/`));
    const ended = spawnSync("unshare", ["-rmn", "--pid", "--fork", "--mount-proc", "bash", "-c", `
        set -e
        ip link set lo up
        mount --bind /yuneta '${work}/real'
        mount --bind '${work}/passwd' /etc/passwd
        mount --bind '${work}/group' /etc/group
        mount --bind '${work}/node' /yuneta
        mkdir -p /yuneta/agent/certs /yuneta/realms/agent /yuneta/store /yuneta/bin /yuneta/repos
        ulimit -c 0
        cd '${work}'
        exec "$@"
    `, "sandbox", process.execPath, script, ...args], {
        stdio: "inherit",
        env:   {...process.env, DOCCENTER_E2E_WORK: work}
    });
    rmSync(work, {recursive: true, force: true});
    process.exit(ended.status === null ? 1 : ended.status);
}

/***************************************************************
 *      Inside: what the checks use
 ***************************************************************/
let failures = 0;

function check(what, ok, detail)
{
    console.log(`${ok ? "ok    " : "FAIL  "}${what}`);
    if(!ok) {
        failures++;
        if(detail !== undefined) {
            console.log(`      ${JSON.stringify(detail)}`);
        }
    }
}

function sleep(ms)
{
    return new Promise((done) => {
        setTimeout(done, ms);
    });
}

/***************************************************************
 *      The repository
 ***************************************************************/
let day = 1;

function git(...args)
{
    const date = `2026-12-${String(day).padStart(2, "0")}T10:00:00Z`;
    return execFileSync("git", ["-C", TREE, "-c", "user.name=x", "-c", "user.email=x@x", ...args], {
        env: {
            PATH: process.env.PATH, GIT_CONFIG_NOSYSTEM: "1", GIT_CONFIG_GLOBAL: "/dev/null", HOME: "/",
            GIT_AUTHOR_DATE: date, GIT_COMMITTER_DATE: date
        },
        encoding: "utf8",
        stdio: ["ignore", "pipe", "ignore"]
    }).trim();
}

function write(path, content)
{
    const full = join(TREE, path);
    mkdirSync(dirname(full), {recursive: true});
    writeFileSync(full, content);
}

function push(message)
{
    day++;
    git("add", "-A");
    git("commit", "-q", "-m", message);
    git("push", "-q", REPO, "HEAD:main");
}

const LINES = (what, n) => Array.from({length: n}, (_, i) => `Line ${i + 1} of ${what}.\n`).join("\n");

const README = `# The repository of the team

Each session writes its state in [the directory of states](states/), and \`states/dev.md\` is one.
See [the second part of deploy](states/deploy.md#second-part), [another site](https://example.com/),
[a file that is not served](tool.bin) and <b onclick="alert(1)">html of the document</b>.

| Session | Work | What it can change |
|---|---|---|
| Dev | The kernel | Everything |
| Travel | Reads | Nothing |

- [ ] one to do
- [x] one done

\`\`\`c
int main(void) { return 0; }
\`\`\`

## Tasks

${LINES("tasks", 40)}

## Reviews

${LINES("reviews", 40)}
`;

function make_repository()
{
    execFileSync("git", ["init", "-q", "--bare", "-b", "main", REPO]);
    execFileSync("git", ["-C", REPO, "config", "uploadpack.allowFilter", "true"]);
    mkdirSync(TREE);
    git("init", "-q", "-b", "main");
    write("README.md", README);
    write("tool.bin", "\0\x01binary");
    write("notes/binary.md", Buffer.from("# x\0y"));
    write("notes/plain.txt", "one   two\n  three <b>four</b>\n");
    write("notes/deep/er/a note.md", "# A note with accents: ñandú\n\nIt is here.\n");
    write("big.md", "# The big one\n\n" + "A line of the big document, with `code` and **bold** in it.\n\n".repeat(60000));
    write("states/deploy.md", `# State of deploy\n\n${LINES("deploy", 40)}\n\n## Second part\n\nHere.\n\n` +
        LINES("the second part", 40));
    push("first");
    for(let i = 1; i <= 15; i++) {
        write(`requests/${i}.md`, `# Request ${i}\n\nDo the work **${i}**, with [a link](../README.md).\n`);
        push(`request ${i}`);
    }
    write("states/dev.md", `# State of \`dev\`\n\n${LINES("dev", 60)}`);
    push("dev");

    mkdirSync("/yuneta/manual");
    writeFileSync("/yuneta/manual/start.md", "# Start here\n\nThe manual.\n");
}

/***************************************************************
 *      The programs
 ***************************************************************/
function run(name, ...configs)
{
    const fd = openSync(join(WORK, `${name}.log`), "a");
    const child = spawn(join(WORK, name), [`--config-file=${JSON.stringify(configs)}`], {
        stdio: ["ignore", fd, fd],
        cwd:   "/yuneta/agent"
    });
    child.ended = new Promise((done) => {
        child.on("exit", done);
    });
    return child;
}

/*  doccenter, when it listens  */
async function run_doccenter()
{
    const child = run("doccenter", join(WORK, "doccenter.json"));
    for(let i = 0; i < 100; i++) {
        const listens = await new Promise((done) => {
            const socket = connect(1640, "127.0.0.1", () => {
                socket.destroy();
                done(true);
            });
            socket.on("error", () => done(false));
        });
        if(listens) {
            return child;
        }
        await sleep(50);
    }
    throw new Error("doccenter does not listen");
}

async function stop(child)
{
    child.kill("SIGINT");
    await Promise.race([child.ended, sleep(15000).then(() => child.kill("SIGKILL"))]);
}

async function make_key()
{
    const config = join(SDK, "tests/c/c_doccenter/agent.json");
    const agent = run("yuneta_agent", config);
    for(let i = 0; i < 50 && !existsSync("/yuneta/agent/keys/doccenter.keys"); i++) {
        await sleep(200);
        spawnSync(join(WORK, "ycommand"), ["-c", "create-store-key name=doccenter"], {timeout: 5000});
    }
    await stop(agent);
    check("the agent makes the key of the store", existsSync("/yuneta/agent/keys/doccenter.keys"));
}

/*  Who signs in: the name given in the form is the user  */
const ISSUER = "https://auth.example.com/realms/e2e";
const {publicKey, privateKey} = generateKeyPairSync("rsa", {modulusLength: 2048});
const USERS = {
    ana: ["roles^reader-team^users", "roles^reader-manual^users"],
    eve: ["roles^reader-nothing^users"]
};
const mail_of = (user) => `${user}@example.com`;

function token_of(user)
{
    const part = (json) => Buffer.from(JSON.stringify(json)).toString("base64url");
    const now = Math.floor(Date.now() / 1000);
    const text = `${part({alg: "RS256", typ: "JWT", kid: ISSUER})}.${part({
        iss: ISSUER, sub: user, azp: "doccenter", iat: now, exp: now + 300,
        email: mail_of(user), email_verified: true, preferred_username: mail_of(user)
    })}`;
    return `${text}.${sign("sha256", Buffer.from(text), privateKey).toString("base64url")}`;
}

function make_configuration()
{
    const config = JSON.parse(readFileSync(join(SDK, "tests/c/c_doccenter/doccenter.json"), "utf8"));
    config.global["doccenter.sources"] = [
        {
            id: "team", title: "The team", type: "git", url: `file://${REPO}`,
            include: ["*.md", "*.txt"],
            home: [
                {title: "States", include: ["/states/*.md", "/estado/*.md"], exclude: ["README.md"]},
                {title: "Requests", include: ["/requests/*.md", "/peticiones/*.md"], exclude: ["README.md"]}
            ]
        },
        ...(CLONE ? [] : [{id: "manual", type: "directory", directory: "/yuneta/manual"}])
    ];
    config.global["Authz.jwks"] = [
        {...publicKey.export({format: "jwk"}), kid: ISSUER, iss: ISSUER, use: "sig", alg: "RS256"}
    ];
    config.global["Authz.initial_load"].users.push(
        ...Object.entries(USERS).map(([user, roles]) => ({id: mail_of(user), roles: roles})));
    writeFileSync(join(WORK, "doccenter.json"), JSON.stringify(config));
}

/***************************************************************
 *      The server: dist/, a login that is not real, and /ws
 ***************************************************************/
const TYPES = {
    ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml",
    ".png": "image/png", ".ico": "image/x-icon", ".json": "application/json",
    ".webmanifest": "application/manifest+json", ".txt": "text/plain"
};

async function answer_auth(req, res, path)
{
    let body = "";
    for await (const chunk of req) {
        body += chunk;
    }
    const held = /refresh_token=(\w+)/.exec(req.headers.cookie || "");
    const user = path === "/auth/login" ? JSON.parse(body).username : (held ? held[1] : "");
    const ok = user !== "" || path === "/auth/logout";
    const ended = path === "/auth/logout" || !ok;
    res.writeHead(ok ? 200 : 401, {
        "Content-Type": "application/json",
        "Set-Cookie":   [
            `access_token=${ended ? "" : token_of(user)}; Path=/; HttpOnly`,
            `refresh_token=${ended ? "" : user}; Path=/auth/; HttpOnly`
        ]
    });
    res.end(JSON.stringify(ok ?
        {success: true, username: ended ? "" : mail_of(user), expires_in: 300, refresh_expires_in: 1800} :
        {success: false, error_code: "missing_refresh_token", error: "no session"}));
}

function serve()
{
    const server = createServer((req, res) => {
        const path = new URL(req.url, ORIGIN).pathname;
        if(path.startsWith("/auth/")) {
            answer_auth(req, res, path);
            return;
        }
        const file = join(HERE, "dist", path === "/" ? "index.html" : path);
        if(!file.startsWith(join(HERE, "dist/")) || !existsSync(file) || !statSync(file).isFile()) {
            res.writeHead(404);
            res.end();
            return;
        }
        res.writeHead(200, {"Content-Type": TYPES[extname(file)] || "application/octet-stream"});
        res.end(readFileSync(file));
    });
    server.on("upgrade", (req, socket, head) => {
        const yuno = connect(1640, "127.0.0.1", () => {
            yuno.write(`GET / HTTP/1.1\r\n${Object.entries(req.headers)
                .map(([name, value]) => `${name}: ${value}`).join("\r\n")}\r\n\r\n`);
            yuno.write(head);
            yuno.pipe(socket);
            socket.pipe(yuno);
        });
        yuno.on("error", () => socket.destroy());
        socket.on("error", () => yuno.destroy());
        yuno.on("close", () => socket.destroy());
        socket.on("close", () => yuno.destroy());
    });
    return new Promise((done) => {
        server.listen(8080, "127.0.0.1", () => done(server));
    });
}

/***************************************************************
 *      The browser
 ***************************************************************/
const said = [];        // errors and warnings of the page

async function open_page(browser, options)
{
    const context = await browser.newContext({locale: "en-US", ...options});
    const page = await context.newPage();
    page.setDefaultTimeout(8000);
    page.on("console", (msg) => {
        if(["error", "warning"].includes(msg.type())) {
            said.push(`${msg.type()}: ${msg.text()}`);
        }
    });
    page.on("pageerror", (error) => {
        said.push(`exception: ${error.message}`);
    });
    await page.goto(ORIGIN);
    return page;
}

async function sign_in(page, user)
{
    await page.fill("input[autocomplete='username']", user);
    await page.fill("input[autocomplete='current-password']", "x");
    await page.keyboard.press("Enter");
    await page.waitForSelector(".HOME_PAGE");
}

const hash_of = (page) => page.evaluate(() => window.location.hash);
const text_of = (page, sel) => page.locator(sel).first().innerText();
const scroll_of = (page) => page.evaluate(() => Math.round(document.querySelector(".READER_SCROLL").scrollTop));
const shown = (page, text) => page.waitForFunction(
    (wanted) => {
        const $h1 = document.querySelector(".READER_TEXT h1");
        return $h1 && $h1.textContent === wanted;
    }, text, {timeout: 10000});

async function set_scroll(page, top)
{
    await page.evaluate((y) => {
        document.querySelector(".READER_SCROLL").scrollTop = y;
    }, top);
    await sleep(100);
}

/*  How far from the top of the pane a heading is  */
const heading_at = (page, anchor) => page.evaluate((wanted) => {
    const $scroll = document.querySelector(".READER_SCROLL");
    return Math.round($scroll.querySelector(`[data-anchor="${wanted}"]`).getBoundingClientRect().top -
        $scroll.getBoundingClientRect().top);
}, anchor);

/*  The controls with no name, and what goes out of the window  */
const faults_of = (page) => page.evaluate(() => {
    const seen = ($el) => $el.getClientRects().length > 0 &&
        $el.checkVisibility({visibilityProperty: true});
    const faults = [];
    for(const $el of document.querySelectorAll("button, input, select, a[href]")) {
        const name = $el.getAttribute("aria-label") || $el.textContent.trim();
        if(seen($el) && name === "") {
            faults.push(`no name: ${$el.outerHTML.slice(0, 120)}`);
        }
        if(seen($el) && !$el.matches("a") && !($el.title && $el.getAttribute("aria-label")) &&
                $el.closest(".READER_PAGE, .HOME_PAGE") && !$el.matches(".TREE_DIRECTORY")) {
            faults.push(`no title or aria-label: ${$el.outerHTML.slice(0, 120)}`);
        }
    }
    if(document.documentElement.scrollWidth > window.innerWidth) {
        faults.push(`the page is ${document.documentElement.scrollWidth} wide in ${window.innerWidth}`);
    }
    for(const $el of document.querySelectorAll(".READER_SCROLL, .HOME_PAGE, .READER_TREE")) {
        if(seen($el) && $el.scrollWidth > $el.clientWidth + 1) {
            faults.push(`${$el.className} scrolls sideways: ${$el.scrollWidth} in ${$el.clientWidth}`);
        }
    }
    return faults;
});

async function shot(page, name)
{
    if(SHOTS) {
        mkdirSync(SHOTS, {recursive: true});
        await page.screenshot({path: join(SHOTS, `${name}.png`)});
    }
}

/***************************************************************
 *      The checks
 ***************************************************************/
async function desktop(browser)
{
    const page = await open_page(browser, {viewport: {width: 1440, height: 900}});
    await page.waitForSelector(".ydoc-login");
    await shot(page, "desktop-login");
    await sign_in(page, "ana");
    await page.evaluate(() => localStorage.setItem("locale", JSON.stringify("en")));
    await page.reload();
    await page.waitForSelector(".HOME_CARD");

    /*---------------- the home page ----------------*/
    const titles = await page.locator(".HOME_SECTION_TITLE").allInnerTexts();
    check("the home page has its two sections", titles.join() === "States,Requests", titles);
    const requests = page.locator(".HOME_SECTION").nth(1);
    const cards = await requests.locator(".HOME_CARD_TITLE").allInnerTexts();
    check("the last request goes first, and twelve are seen",
        cards.length === 12 && cards[0] === "Request 15" && cards[11] === "Request 4", cards);
    check("a card shows how its document starts, as it is read",
        await requests.locator(".HOME_CARD").first().locator("strong").innerText() === "15" &&
        await requests.locator(".HOME_CARD_TEXT a").count() === 0);
    await requests.locator(".HOME_SHOW_ALL").click();
    check("and all of them, on request", await requests.locator(".HOME_CARD").count() === 15);
    await shot(page, "desktop-home");
    check("the home page: every control has its name", (await faults_of(page)).length === 0, await faults_of(page));

    /*---------------- a document ----------------*/
    await page.locator(".HOME_CARD", {hasText: "State of dev"}).click();
    await shown(page, "State of dev");
    check("a card opens its document, which has an address",
        await hash_of(page) === "#/documents/team/states/dev.md");
    check("its row is the one of the tree",
        await text_of(page, ".READER_TREE [aria-current]") === "State of dev");
    await set_scroll(page, 700);
    await page.locator(".TREE_DOCUMENT", {hasText: "The repository of the team"}).click();
    await shown(page, "The repository of the team");
    check("another document starts at its top", await scroll_of(page) === 0);
    await shot(page, "desktop-document");
    check("the html of a document is text",
        (await text_of(page, ".READER_TEXT")).includes(`<b onclick="alert(1)">html of the document</b>`));
    check("a path in code is a link", await page.locator(".READER_TEXT a", {hasText: "states/dev.md"}).count() === 1);
    check("a file that is not served is no link", await page.locator(".READER_TEXT .MD_LINK_NONE").count() === 1);
    check("another site opens in a page of its own",
        await page.locator(".READER_TEXT a[target=_blank][rel='noopener noreferrer']").count() === 1);
    check("the page of a document: every control has its name", (await faults_of(page)).length === 0,
        await faults_of(page));
    await page.goBack();
    await shown(page, "State of dev");
    check("Back goes to where it was read", Math.abs(await scroll_of(page) - 700) < 3, await scroll_of(page));
    await page.goForward();
    await shown(page, "The repository of the team");

    /*---------------- its headings ----------------*/
    await page.locator(".READER_TEXT a", {hasText: "the second part of deploy"}).click();
    await shown(page, "State of deploy");
    check("a link to a heading of another document goes to it", Math.abs(await heading_at(page, "second-part")) < 3,
        await heading_at(page, "second-part"));
    await page.goBack();
    await shown(page, "The repository of the team");
    await page.locator(".READER_OPEN_INDEX").click();
    await page.waitForSelector(".READER_INDEX_DIALOG");
    await shot(page, "desktop-index");
    await page.locator(".READER_INDEX_DIALOG .INDEX_ROW", {hasText: "Reviews"}).click();
    await page.waitForFunction(() => window.location.hash.endsWith(":reviews"));
    await sleep(200);
    check("the index goes to a heading, and its dialog closes",
        Math.abs(await heading_at(page, "reviews")) < 3 && await page.locator(".READER_INDEX_DIALOG").count() === 0,
        await heading_at(page, "reviews"));
    await set_scroll(page, 0);
    await page.locator(".READER_OPEN_INDEX").click();
    await page.locator(".READER_INDEX_DIALOG .INDEX_ROW", {hasText: "Reviews"}).click();
    await sleep(300);
    check("and again, with the same address", Math.abs(await heading_at(page, "reviews")) < 3,
        await heading_at(page, "reviews"));

    /*---------------- to another view, and back ----------------*/
    await set_scroll(page, 333);
    await page.locator(".yui-zone-left a", {hasText: "Home"}).click();
    await page.waitForSelector(".HOME_CARD");
    await page.locator(".yui-zone-left a", {hasText: "Documents"}).click();
    await shown(page, "The repository of the team");
    await sleep(200);
    check("Documents goes back to what was read, where it was", Math.abs(await scroll_of(page) - 333) < 3,
        [await hash_of(page), await scroll_of(page)]);
    await page.goBack();
    await page.waitForSelector(".HOME_CARD");
    check("with no step of its own in the history", await hash_of(page) === "#/home", await hash_of(page));
    await page.goForward();
    await page.locator(".yui-zone-left a", {hasText: "Documents"}).click();
    await page.waitForFunction(() => window.location.hash === "#/documents/team");
    check("and again, to the list of the source", await text_of(page, ".READER_PATH") === "README.md");

    /*---------------- the tree ----------------*/
    await page.fill(".READER_FILTER", "NANDU");
    check("the filter finds with no accents", (await page.locator(".TREE_DOCUMENT").allInnerTexts())
        .join() === "A note with accents: ñandú");
    await page.locator(".TREE_DOCUMENT").click();
    await shown(page, "A note with accents: ñandú");
    await page.fill(".READER_FILTER", "");
    await page.locator(".TREE_DIRECTORY", {hasText: "requests"}).click();
    check("a directory closes, and keeps the focus", await page.locator(".TREE_DOCUMENT", {hasText: "Request"}).count() === 0 &&
        await page.evaluate(() => document.activeElement.dataset.path) === "requests");
    await page.locator(".READER_SKIPPED summary").click();
    check("what is not served is said, and why",
        /notes\/binary\.md\s+This file is not text/.test(await text_of(page, ".SKIPPED_LIST")),
        await text_of(page, ".SKIPPED_LIST"));
    await page.locator(".READER_SKIPPED summary").click();
    await page.locator(".TREE_DOCUMENT", {hasText: "plain.txt"}).click();
    await page.waitForSelector(".DOC_PLAIN");
    check("a text is shown with its lines as they are",
        await page.locator(".DOC_PLAIN").textContent() === "one   two\n  three <b>four</b>\n");
    for(const [path, key] of [["nothing.md", "moved or deleted"], ["notes/binary.md", "not text"]]) {
        await page.goto(`${ORIGIN}/#/documents/team/${path}`);
        await page.waitForSelector(".READER_NOTICE");
        check(`${path} says why there is nothing`, (await text_of(page, ".READER_NOTICE")).includes(key));
    }
    await page.goto(`${ORIGIN}/#/documents/team/notes`);
    await page.waitForSelector(".DIRECTORY_ENTRIES");
    check("a directory with no README.md shows what it has",
        (await page.locator(".DIRECTORY_ENTRIES a").allInnerTexts()).join() === "deep/,plain.txt",
        await page.locator(".DIRECTORY_ENTRIES a").allInnerTexts());

    /*---------------- a big one ----------------*/
    const start = Date.now();
    await page.goto(`${ORIGIN}/#/documents/team/big.md`);
    await shown(page, "The big one");
    const ms = Date.now() - start;
    check(`a document of ${Math.round(statSync(join(TREE, "big.md")).size / 1e5) / 10} MB, in ${ms} ms`, ms < 8000);

    /*---------------- a change in the repository ----------------*/
    await page.goto(`${ORIGIN}/#/documents/team/states/dev.md`);
    await shown(page, "State of dev");
    await set_scroll(page, 500);
    write("states/dev.md", `# State of \`dev\`, new\n\n${LINES("dev", 60)}`);
    write("states/travel.md", "# State of travel\n");
    push("change");
    await page.locator(".READER_LIST .SOURCE_REFRESH").click();
    await shown(page, "State of dev, new");
    check("a change is seen on request, and the reader stays where it was",
        Math.abs(await scroll_of(page) - 500) < 3 &&
        await page.locator(".TREE_DOCUMENT", {hasText: "State of travel"}).count() === 1, await scroll_of(page));

    /*---------------- another source ----------------*/
    await page.locator(".READER_LIST .SOURCE_SELECT").selectOption("manual");
    await shown(page, "manual");
    check("the other source", await hash_of(page) === "#/documents/manual" &&
        (await page.locator(".TREE_DOCUMENT").allInnerTexts()).join() === "Start here");

    /*---------------- a new session of the page ----------------*/
    await page.goto(`${ORIGIN}/#/documents/team/states/deploy.md:second-part`);
    await shown(page, "State of deploy");
    await page.reload();
    await shown(page, "State of deploy");
    check("the page reloaded is at the same place", Math.abs(await heading_at(page, "second-part")) < 3);
    await set_scroll(page, 250);
    return page;
}

/*  The yuno goes away and comes back: what is read stays  */
async function reconnection(page, doccenter)
{
    await stop(doccenter);
    await page.locator(".TREE_DOCUMENT", {hasText: "Request 7"}).click();
    await sleep(500);
    check("with no connection, what was read stays", await text_of(page, ".READER_TEXT h1") === "State of deploy");
    const again = await run_doccenter();
    await shown(page, "Request 7").catch(() => {});
    check("and what was asked for comes with the connection", await text_of(page, ".READER_TEXT h1") === "Request 7");
    said.splice(0, said.length, ...said.filter((line) => !/websocket|ws:|closed|connect/i.test(line)));
    return again;
}

/*  Each text in the two languages and the two themes  */
async function texts(page)
{
    const {yui_low_contrast} = await import(join(HERE, "node_modules/@yuneta/gobj-ui/src/yui_page_checks.js"));
    const readers = [
        ".READER_TEXT p", ".READER_TEXT h1", ".READER_TEXT .MD_LINK_IN", ".READER_TEXT .MD_LINK_NONE",
        ".READER_TEXT code", ".READER_TEXT td", ".TREE_ROW", ".TREE_COUNT", ".READER_PATH", ".READER_DATE",
        ".SOURCE_TITLE, .SOURCE_SELECT", ".SOURCE_STATE", ".SKIPPED_TITLE"
    ];
    await page.goto(`${ORIGIN}/#/documents/team/README.md`);
    await shown(page, "The repository of the team");
    for(const sel of readers) {
        const low = await yui_low_contrast(page, sel);
        check(`${sel} reads in both themes`, low.length === 0, low);
    }
    await page.goto(`${ORIGIN}/#/home/team`);
    await page.waitForSelector(".HOME_CARD");
    for(const sel of [".HOME_CARD_TITLE", ".HOME_CARD_DATE", ".HOME_CARD_TEXT p", ".HOME_SECTION_TITLE",
            ".HOME_SHOW_ALL"]) {
        const low = await yui_low_contrast(page, sel);
        check(`${sel} reads in both themes`, low.length === 0, low);
    }

    const names = () => page.evaluate(() => [...document.querySelectorAll(
        ".HOME_PAGE [data-i18n], .READER_PAGE [data-i18n], .HOME_PAGE [data-i18n-title], .READER_PAGE [data-i18n-title]")]
        .map(($el) => $el.dataset.i18nTitle ? $el.title : $el.textContent));
    const english = await names();
    await page.locator("[data-toolbar-item='lang'], [aria-label='Toggle language']").first().click();
    await sleep(300);
    const spanish = await names();
    const same = english.filter((text, i) => text !== "" && text === spanish[i]);
    check("every text changes with the language", english.length > 10 && english.length === spanish.length &&
        same.length === 0, same);
    await shot(page, "desktop-home-es");
}

/*  "About", and the developer tools that the reader turns on  */
async function account_menu(page)
{
    const {yui_low_contrast} = await import(join(HERE, "node_modules/@yuneta/gobj-ui/src/yui_page_checks.js"));
    const entries = async () => {
        await page.locator(".yui-avatar").click();
        const found = await page.locator("[data-dropdown-item-id]").evaluateAll(
            (rows) => rows.map(($row) => $row.dataset.dropdownItemId));
        await page.locator(".yui-avatar").click();
        return found.join();
    };
    const OFF = "preferences,sitemap,about,logout";
    const ON = "preferences,developer,sitemap,about,logout";

    check("the developer tools are off at first", await entries() === OFF, await entries());

    await open_about(page);
    const about = await text_of(page, ".ABOUT_BOX");
    const {version} = JSON.parse(readFileSync(join(HERE, "package.json"), "utf8"));
    check("'about' says the version, the server, the user and the libraries",
        about.includes(version) && about.includes("localhost") && about.includes("ana@example.com") &&
        /gobj-js \d+\.\d+\.\d+,\s*gobj-ui \d+\.\d+\.\d+/.test(about), about);
    for(const sel of [".ABOUT_VERSION", ".ABOUT_LABEL", ".ABOUT_VALUE", ".ABOUT_LINK", ".ABOUT_RIGHTS"]) {
        const low = await yui_low_contrast(page, sel);
        check(`${sel} reads in both themes`, low.length === 0, low);
    }
    await shot(page, "desktop-about");
    await page.keyboard.press("Escape");
    await page.waitForSelector(".ABOUT_BOX", {state: "detached"});

    await developer_tools(page, true);
    await shot(page, "desktop-preferences");
    const low = await yui_low_contrast(page, ".DEVELOPER_TOOLS_HELP");
    check(".DEVELOPER_TOOLS_HELP reads in both themes", low.length === 0, low);
    check("the box adds 'developer' to the account menu", await entries() === ON, await entries());
    await open_developer(page);
    await page.locator("[data-trace='traffic']").click();
    const kept = () => page.evaluate(() => JSON.stringify({...localStorage}));
    check("the browser keeps the trace", /ievents/.test(await kept()), await kept());

    await developer_tools(page, false);
    check("without the box there is no entry, no window and no trace", await entries() === OFF &&
        await page.locator("#developer-traffic-logger").count() === 0 && !/ievents/.test(await kept()),
        [await entries(), await kept()]);
    await developer_tools(page, true);
    await page.reload();
    await page.waitForSelector(".DEVELOPER_TOOLS_INPUT");
    check("the choice stays after a reload, and the window that was closed stays closed",
        await page.locator(".DEVELOPER_TOOLS_INPUT").isChecked() && await entries() === ON &&
        await page.locator("#developer-traffic-logger").count() === 0);
    await developer_tools(page, false);
}

async function open_about(page)
{
    await page.locator(".yui-avatar").click();
    await page.locator("[data-dropdown-item-id='about']").click();
    await page.waitForSelector(".ABOUT_BOX");
}

async function developer_tools(page, on)
{
    await page.goto(`${ORIGIN}/#/preferences`);
    await page.locator(".DEVELOPER_TOOLS_INPUT").setChecked(on);
}

/*  What stays in the browser, and what the logout leaves  */
async function the_end(page)
{
    const kept = await page.evaluate(() => JSON.stringify([{...localStorage}, {...sessionStorage}]));
    check("the browser keeps no title and no text", !/Request|State of|Line \d/.test(kept), kept);

    /*  The same session in two tabs, with the traffic of the developer
     *  window on: every document that is read is in its log  */
    await developer_tools(page, true);
    await open_developer(page);
    await page.locator("[data-trace='traffic']").click();
    const other = await page.context().newPage();
    other.setDefaultTimeout(8000);
    for(const tab of [page, other]) {
        await tab.goto(`${ORIGIN}/#/documents/team/states/deploy.md`);
        await shown(tab, "State of deploy");
    }
    check("the traffic trace keeps what is read", await developer_log_has(page, "State of deploy") &&
        await developer_log_has(other, "State of deploy"));

    await page.locator(".yui-avatar").click();
    await page.locator("text=Cerrar sesión").click();
    await page.waitForSelector(".ydoc-login");
    check("the logout leaves no document on the page",
        await page.locator(".READER_PAGE, .HOME_PAGE").count() === 0);
    check("nor its path in the address bar", await hash_of(page) === "#/home", await hash_of(page));
    check("nor its text in the log of the developer window", !await developer_log_has(page, "State of deploy"));
    await other.waitForSelector(".ydoc-login");
    check("and it is a logout in the other tab too, which says it",
        await other.locator(".READER_PAGE").count() === 0 && await hash_of(other) === "#/home" &&
        !await developer_log_has(other, "State of deploy") &&
        /otra pestaña/.test(await other.locator("body").innerText()),
        await other.locator("body").innerText());

    /*  The next user of the same tab  */
    await sign_in(page, "eve");
    await page.waitForSelector(".HOME_NOTHING");
    check("the next user of the tab finds nothing of the one before",
        !/State of|Request/.test(await page.locator("body").innerText()));
}

async function open_developer(page)
{
    await page.locator(".yui-avatar").click();
    await page.locator("[data-dropdown-item-id='developer']").click();
    await page.waitForSelector("#developer-traffic-logger");
}

const developer_log_has = (page, text) => page.evaluate(
    (wanted) => document.getElementById("developer-traffic-logger").textContent.includes(wanted), text);

async function phone(browser)
{
    const page = await open_page(browser, {
        viewport: {width: 360, height: 740}, hasTouch: true, isMobile: true, deviceScaleFactor: 2
    });
    await sign_in(page, "ana");
    await shot(page, "phone-home");
    check("phone, the home page fits", (await faults_of(page)).length === 0, await faults_of(page));
    await open_about(page);
    await shot(page, "phone-about");
    check("phone, 'about' fits", (await faults_of(page)).length === 0, await faults_of(page));
    await page.keyboard.press("Escape");
    await page.waitForSelector(".ABOUT_BOX", {state: "detached"});
    await page.goto(`${ORIGIN}/#/preferences`);
    await page.waitForSelector(".DEVELOPER_TOOLS_INPUT");
    await shot(page, "phone-preferences");
    check("phone, the preferences fit", (await faults_of(page)).length === 0, await faults_of(page));
    await page.goto(`${ORIGIN}/#/home`);
    await page.waitForSelector(".HOME_CARD");
    await page.locator(".yui-zone-bottom a").nth(1).tap();
    await page.waitForSelector(".TREE_DOCUMENT");
    await shot(page, "phone-list");
    check("phone, the list alone", await page.locator(".READER_TREE").isVisible() &&
        !await page.locator(".READER_SCROLL").isVisible());
    check("phone, the list fits", (await faults_of(page)).length === 0, await faults_of(page));
    await page.locator(".TREE_DOCUMENT").first().tap();
    await shown(page, "The repository of the team");
    await shot(page, "phone-document");
    check("phone, the document alone", !await page.locator(".READER_TREE").isVisible() &&
        await page.locator(".READER_SCROLL").isVisible());
    check("phone, the document fits", (await faults_of(page)).length === 0, await faults_of(page));
    await page.locator(".READER_OPEN_INDEX").tap();
    await page.waitForSelector(".READER_INDEX_DIALOG");
    await shot(page, "phone-index");
    await page.locator(".READER_INDEX_DIALOG .INDEX_ROW", {hasText: "Reviews"}).tap();
    await sleep(300);
    check("phone, the index goes to a heading", Math.abs(await heading_at(page, "reviews")) < 3,
        await heading_at(page, "reviews"));
    await page.locator(".READER_TO_LIST").tap();
    await page.waitForSelector(".READER_TREE", {state: "visible"});
    check("phone, back to the list", await hash_of(page) === "#/documents/team");
    await page.context().close();
}

/*  Somebody with a session and no permission  */
async function no_permission(browser)
{
    const page = await open_page(browser, {viewport: {width: 1000, height: 700}});
    await sign_in(page, "eve");
    await page.waitForSelector(".HOME_NOTHING");
    check("a user with no permission is told so", await page.locator(".HOME_CARD").count() === 0);
    for(const route of ["/documents", "/documents/team/states/dev.md"]) {
        await page.goto(`${ORIGIN}/#${route}`);
        await page.waitForSelector(".READER_NOTICE");
        check(`and in ${route} too`, !/State of/.test(await page.locator("body").innerText()));
    }
    await page.context().close();
}

/*  Only pictures, of the documents of a clone  */
async function pictures(browser)
{
    for(const [name, options] of [
        ["desktop", {viewport: {width: 1440, height: 900}}],
        ["wide", {viewport: {width: 1920, height: 1080}}],
        ["dark", {viewport: {width: 1280, height: 800}}],
        ["phone", {viewport: {width: 390, height: 844}, isMobile: true, hasTouch: true, deviceScaleFactor: 2}]
    ]) {
        const page = await open_page(browser, options);
        if(name === "dark") {
            await page.evaluate(() => localStorage.setItem("theme", JSON.stringify("dark")));
            await page.reload();
        }
        await sign_in(page, "ana");
        await shot(page, `${name}-1-home`);
        await page.goto(`${ORIGIN}/#/documents/team`);
        await page.waitForSelector(".TREE_ROW");
        await sleep(800);
        await shot(page, `${name}-2-source`);
        await page.goto(`${ORIGIN}/#/documents/team/README.md`);
        await sleep(800);
        await shot(page, `${name}-3-readme`);
        await page.goto(`${ORIGIN}/#/home`);
        await page.waitForSelector(".HOME_CARD");
        await page.locator(".HOME_CARD").first().click();
        await sleep(800);
        await shot(page, `${name}-4-document`);
        check(`${name}: nothing to say of it`, (await faults_of(page)).length === 0, await faults_of(page));
        await page.context().close();
    }
}

/***************************************************************
 *      main
 ***************************************************************/
async function inside()
{
    const {chromium} = await import("playwright");
    if(CLONE) {
        execFileSync("git", ["clone", "-q", "--bare", CLONE, REPO], {
            env: {...process.env, GIT_CONFIG_COUNT: "1", GIT_CONFIG_KEY_0: "safe.directory", GIT_CONFIG_VALUE_0: "*"}
        });
        execFileSync("git", ["-C", REPO, "config", "uploadpack.allowFilter", "true"]);
    } else {
        make_repository();
    }
    await make_key();
    make_configuration();
    let doccenter = await run_doccenter();
    const server = await serve();
    const browser = await chromium.launch({args: ["--no-sandbox"]});
    try {
        if(CLONE) {
            await pictures(browser);
        } else {
            const [page] = await Promise.all([desktop(browser), phone(browser), no_permission(browser)]);
            doccenter = await reconnection(page, doccenter);
            await texts(page);
            await account_menu(page);
            await the_end(page);
        }
    } catch(error) {
        check("the steps end", false, String(error.stack || error).split("\n").slice(0, 12));
        for(const context of browser.contexts()) {
            for(const page of context.pages()) {
                await shot(page, "failed");
            }
        }
    }
    await browser.close();
    server.close();
    server.closeAllConnections();
    await stop(doccenter);
    const bad = said.filter((line) => !/401/.test(line));
    check("the page logs no error and no warning", bad.length === 0, [...new Set(bad)].slice(0, 20));
    if(failures > 0) {
        appendFileSync(2, readFileSync(join(WORK, "doccenter.log"), "utf8").split("\n")
            .filter((line) => /ERROR|CRITICAL|WARNING/.test(line)).slice(-20).join("\n"));
    }
    console.log(failures ? `\n${failures} FAILED` : "\nTEST PASSED");
    process.exit(failures ? 1 : 0);
}

if(WORK) {
    await inside();
} else {
    outside();
}
