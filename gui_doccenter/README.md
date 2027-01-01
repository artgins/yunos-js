# gui_doccenter: DocCenter

The page of [`doccenter`](https://doc.yuneta.io/doccenter), the yuno that gives
private documents to the people who can read them. A user logs in, sees the
sources that their role names, and reads the documents in the browser.

It is a SPA of gobj-js, on the declarative shell of gobj-ui v2. It also works as an
installed application on a phone or a computer.

How to put it on a node, with the site of nginx and the configuration of the yuno and of
the login: [The page for the browser](https://doc.yuneta.io/doccenter#doccenter-page).

## Work on it

```bash
npm ci
npm test                    # the unit tests
npm run build               # the locales, the markup, and dist/
npm run e2e                 # the real page, in a browser, against the real yuno
npm run e2e -- --shots /tmp/shots               # the same, with pictures
npm run e2e -- --shots /tmp/shots --repo <clone of a git repository>    # only pictures, with its documents
```

`npm run e2e` needs the SDK built: it runs `doccenter`, the agent and `ycommand` from
their build directories, in namespaces of its own, so it touches nothing of
`/yuneta`. It needs `dist/`, so build first.

To work with a yuno and a BFF that run already:

```bash
DOCCENTER_URL=ws://127.0.0.1:1640 DOCCENTER_BFF_URL=http://127.0.0.1:1840 npm run dev
```

## The pieces

| File | What it is |
|---|---|
| `src/c_app.js` | `C_APP`, the root: the login, the link and the shell, and the life of a session |
| `src/c_login.js`, `src/login.js` | `C_LOGIN`, the session through the BFF, and its form |
| `src/c_doc_link.js` | `C_DOC_LINK`, the one connection to the yuno, and what the page knows: `sources` and `lists` |
| `src/c_doc_home.js` | `C_DOC_HOME`, the home: a card for each document of each section |
| `src/c_doc_reader.js` | `C_DOC_READER`, the reader: the tree, the document and its index |
| `src/source_bar.js` | The line that says which source is on the screen, and how it is |
| `src/doc_routes.js`, `src/doc_links.js`, `src/doc_tree.js` | The routes, the links of a document and the tree. Pure functions |
| `src/markdown.js` | Markdown to HTML, with nothing of the document that can run |
| `src/app_config.json` | The views, the menu and the toolbar |

The routes:

| Route | What it shows |
|---|---|
| `/home`, `/home/<source>` | The home |
| `/documents/<source>` | The list, and the `README.md` beside it |
| `/documents/<source>/<path>` | A document, or a directory |
| `/documents/<source>/<path>:<anchor>` | A heading of a document |

## Rules of this application

- **A document is data, written by somebody else.** Its HTML is text, an image of
  another site is a link, and only `http`, `https` and `mailto` leave the
  application. `src/markdown.test.js` has a case for each one.
- **Nothing of a document stays in the browser.** The documents live in two
  attributes of `C_DOC_LINK`, and they go at the logout. Do not write a title, a path or a text in
  `localStorage`.
- **One origin.** The page finds the login in `/auth/` and the yuno in `/ws` of its
  own host (`src/conf/deploy.js`). There is no name of a server in the code, and its policy
  (CSP) lets it connect to no other host.
- **No token in JavaScript.** The session is a cookie that no script can read, and the
  browser sends it with the websocket.
