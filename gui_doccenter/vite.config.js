/***********************************************************************
 *          vite.config.js
 *
 *          Build config for DocCenter, the SPA of the yuno doccenter.
 *
 *          @yuneta/gobj-js and @yuneta/gobj-ui come from the npm
 *          REGISTRY, not from the kernel/js checkouts — same model as
 *          the applications' gui/. gobj-ui is still imported as source by package
 *          specifier (@yuneta/gobj-ui/src/*.js, exports map "./src/*");
 *          gobj-js publishes only dist/, so it resolves to its bundle.
 *
 *          Consequence: a local edit under yunetas/kernel/js does NOT
 *          reach this app. To pick up library work: commit + bump +
 *          npm publish there, bump the submodule pointer in yunetas,
 *          then raise the range in package.json.
 *
 *          Copyright (c) 2026-2027, ArtGins.
 *          All Rights Reserved.
 ***********************************************************************/
import { defineConfig } from "vite";
import { yunetaHtmlPlugin } from "@yuneta/gobj-ui/vite-plugin-yuneta-html.js";
import { yunetaLicensesPlugin } from "@yuneta/gobj-ui/vite-plugin-yuneta-licenses.js";
import { readFileSync } from "node:fs";

/***********************************************************************
 *  The version of a library in this bundle, for "About": the one that is
 *  installed, not the range of package.json.
 ***********************************************************************/
function version_of(library)
{
    const file = new URL(`./node_modules/${library}/package.json`, import.meta.url);
    return JSON.parse(readFileSync(file, "utf8")).version;
}

/***********************************************************************
 *  In production the web server in front gives the page, /auth/ and /ws
 *  on one origin (src/conf/deploy.js). `npm run dev` does the same with
 *  these proxies: say where your yunos listen, for example
 *
 *      DOCCENTER_URL=ws://127.0.0.1:1640 DOCCENTER_BFF_URL=http://127.0.0.1:1840 npm run dev
 *
 *  The Host of the browser goes to both: the yuno and the BFF compare it
 *  with the Origin.
 ***********************************************************************/
const DEV_YUNO_URL = process.env.DOCCENTER_URL || "ws://127.0.0.1:1640";
const DEV_BFF_URL  = process.env.DOCCENTER_BFF_URL || "http://127.0.0.1:1840";

/***********************************************************************
 *  The chunks of the bundle, by WHO changes them:
 *
 *      vendor      the third-party libraries (i18next, markdown-it, ...):
 *                  they change when a dependency is raised;
 *      yuneta      @yuneta/gobj-js and @yuneta/gobj-ui: they change when
 *                  the library is raised;
 *      index       this app: it changes with every release.
 *
 *  It was ONE file, so every release of the app -- a line of a view --
 *  gave the browser the whole of it to download again. The name of a
 *  chunk carries the hash of its content: a chunk that did not change
 *  keeps its name, and the browser its copy.
 *
 *  The page still loads all of them before the login: this changes what
 *  a returning user downloads after a release, not what a first visit
 *  does. By the LAST node_modules of the path: a copy nested under
 *  @yuneta/gobj-ui is still the third party's.
 ***********************************************************************/
function chunk_of(id)
{
    if(/\.css($|\?)/.test(id)) {
        /*  No stylesheet goes to a chunk: see cssCodeSplit below.  */
        return undefined;
    }
    const at = id.lastIndexOf("/node_modules/");
    if(at < 0) {
        return undefined;
    }
    if(id.startsWith("@yuneta/", at + "/node_modules/".length)) {
        return "yuneta";
    }
    return "vendor";
}

export default defineConfig({
    define: {
        __GOBJ_JS_VERSION__: JSON.stringify(version_of("@yuneta/gobj-js")),
        __GOBJ_UI_VERSION__: JSON.stringify(version_of("@yuneta/gobj-ui"))
    },
    resolve: {
        /*
         *  gobj-ui declares this whole list as peerDependencies and
         *  npm installs its own copies, so a range that drifts from ours gets
         *  a NESTED copy. Every dependency shared between this app and those
         *  packages — and any shared singleton gobj-ui relies on — MUST be
         *  listed here, otherwise each gets its own internal state (__yuno__,
         *  i18next store, etc.) causing hard-to-debug failures: a component
         *  that imports a module-level singleton (i18next's `t`) binds an
         *  uninitialized second copy and renders blank. Seen: i18next split →
         *  col_label's `t()` ran on an UNINITIALIZED instance → every treedb
         *  column header rendered blank (Tabulator's `&nbsp;` placeholder);
         *  @antv/g6 split → "extension drag-canvas has been registered
         *  before" and a broken Graphs view.
         *  Mirror the project template's gui/vite.config.js when adding a
         *  shared lib.
         */
        dedupe: [
            "@yuneta/gobj-js",
            "i18next",
            "@antv/g6",
            "maplibre-gl",
            "tabulator-tables",
            "tom-select",
            "uplot",
            "vanilla-jsoneditor",
        ],
    },
    build: {
        /*  The maps stay in dist/ (to decode a stack sent by the remote
         *  log) but carry no sourceMappingURL and are not deployed.  */
        sourcemap: "hidden",
        chunkSizeWarningLimit: 6000,
        /*  ONE stylesheet, with its rules in the order of the imports,
         *  as before the chunks (chunk_of() assigns no stylesheet to a
         *  chunk). Written by chunk, the rules of gobj-ui would come
         *  after Bulma's and Tabulator's instead of before, and a rule
         *  that wins by its place would stop winning.  */
        cssCodeSplit: false,
        rollupOptions: {
            output: {
                manualChunks: chunk_of
            }
        }
    },
    server: {
        watch: {
            usePolling: true,
            interval: 300
        },
        proxy: {
            "/auth": { target: DEV_BFF_URL,  changeOrigin: false },
            "/ws":   { target: DEV_YUNO_URL, changeOrigin: false, ws: true }
        }
    },
    plugins: [
        yunetaHtmlPlugin({ defaultTitle: "DocCenter" }),
        yunetaLicensesPlugin()
    ],
    test: {
        /*  The wiring tests import gclasses that import gobj-ui SOURCE,
         *  which imports its CSS: vite has to transform the package
         *  (node would refuse the .css), so it is not externalized.  */
        server: {
            deps: {
                inline: [/@yuneta\/gobj-ui/]
            }
        }
    }
});
