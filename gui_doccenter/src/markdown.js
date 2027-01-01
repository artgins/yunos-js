/***********************************************************************
 *          markdown.js
 *
 *      A markdown document as the html that the reader shows, with the
 *      index of its headings. Pure: text in, text out.
 *
 *      A document is DATA, written by somebody else, and it is shown in a
 *      page that holds a session. So:
 *
 *        - html inside the document is not html here: it is shown as the
 *          text it is (`html: false` of markdown-it);
 *        - a link is a link only where resolve_link() of doc_routes.js
 *          says so: another site (in a tab of its own, with no referrer),
 *          or a document of the same source. The rest is text that says
 *          it cannot be opened;
 *        - nothing is fetched from anywhere by opening a document. An
 *          image of another site is a link to it: loading it would tell
 *          that site who reads, and when. An image of the source is its
 *          text, because the yuno serves text only. The policy of the
 *          page (CSP) says the same.
 *
 *      The html carries no text of the application, only classes and keys
 *      (data-i18n-*) that the view translates.
 *
 *      A heading keeps its anchor in `data-anchor`, not in `id`: an id
 *      taken from a document could be one that the page uses.
 *
 *          Copyright (c) 2027, ArtGins.
 *          All Rights Reserved.
 ***********************************************************************/
import markdownit from "markdown-it";

/*  The keys that the html carries, for validate-locales  */
export const MARKDOWN_I18N_KEYS = ["link not served", "image not shown"];

const md = markdownit({html: false, linkify: true, breaks: false});
/*  "dev.md" is a file here, not a site of Moldova, and a@b is not
 *  always a mail address: only what has its scheme becomes a link.  */
md.linkify.set({fuzzyLink: false, fuzzyEmail: false});

const default_link_open = (tokens, idx, options, env, self) => self.renderToken(tokens, idx, options);


/***************************************************************
 *  A piece of code or an image inside a link is not a second link. The
 *  rules see one token at a time, so it is said before them.
 ***************************************************************/
md.core.ruler.push("doccenter_in_link", (state) => {
    for(const token of state.tokens) {
        let in_link = false;
        for(const child of token.children || []) {
            if(child.type === "link_open") {
                in_link = true;
            } else if(child.type === "link_close") {
                in_link = false;
            } else if(in_link && (child.type === "code_inline" || child.type === "image")) {
                child.meta = {in_link: true};
            }
        }
    }
});

function is_in_link(token)
{
    return !!(token.meta && token.meta.in_link);
}


/***************************************************************
 *              The rules
 ***************************************************************/

/***************************************************************
 *  A link: `env.link_of(href)` says what it is --
 *      {kind: "external", href}
 *      {kind: "inside", href}      a route of this application
 *      {kind: "none"}              cannot be opened: a <span> that says it
 *      {kind: "text"}              nothing here is a link: only its text
 *  The closing tag must be the one of the opening: links do not nest in
 *  markdown, so one place to remember is enough.
 ***************************************************************/
md.renderer.rules.link_open = function(tokens, idx, options, env, self)
{
    const token = tokens[idx];
    const link = env.link_of(token.attrGet("href") || "");
    env.link_tag = "a";
    if(link.kind === "external") {
        token.attrSet("href", link.href);
        token.attrSet("class", "MD_LINK_OUT");
        token.attrSet("target", "_blank");
        token.attrSet("rel", "noopener noreferrer");
        /*  Never the title that the document writes: it could name
         *  another site.  */
        token.attrSet("title", link.href);
        return default_link_open(tokens, idx, options, env, self);
    }
    if(link.kind === "inside") {
        token.attrSet("href", link.href);
        token.attrSet("class", "MD_LINK_IN");
        return default_link_open(tokens, idx, options, env, self);
    }
    env.link_tag = "span";
    return link.kind === "text" ? "<span>" :
        `<span class="MD_LINK_NONE" data-i18n-title="link not served">`;
};

md.renderer.rules.link_close = function(tokens, idx, options, env)
{
    return `</${env.link_tag}>`;
};

/***************************************************************
 *  A piece of code that is the path of a document is a link to it:
 *  that is how the documents name each other.
 ***************************************************************/
md.renderer.rules.code_inline = function(tokens, idx, options, env)
{
    const code = tokens[idx].content;
    const html = `<code>${md.utils.escapeHtml(code)}</code>`;
    const href = is_in_link(tokens[idx]) ? "" : env.code_link_of(code);
    return href ? `<a class="MD_LINK_IN" href="${md.utils.escapeHtml(href)}">${html}</a>` : html;
};

/***************************************************************
 *  An image: see the head of this file. One written in the document
 *  itself (`data:`) is shown, it is already here.
 ***************************************************************/
md.renderer.rules.image = function(tokens, idx, options, env, self)
{
    const token = tokens[idx];
    const src = token.attrGet("src") || "";
    const text = self.renderInlineAsText(token.children || [], options, env);
    const alt = md.utils.escapeHtml(text);
    if(/^data:image\/(png|gif|jpeg|webp);/i.test(src)) {
        return `<img class="MD_IMAGE" src="${md.utils.escapeHtml(src)}" alt="${alt}">`;
    }
    const shown = `<span class="MD_IMAGE_NONE" data-i18n-title="image not shown">${alt || "…"}</span>`;
    const link = is_in_link(token) ? {kind: "none"} : env.link_of(src);
    if(link.kind === "external") {
        return `<a class="MD_LINK_OUT" href="${md.utils.escapeHtml(link.href)}" target="_blank" ` +
            `rel="noopener noreferrer" title="${md.utils.escapeHtml(link.href)}">${shown}</a>`;
    }
    return shown;
};

/***************************************************************
 *  A table scrolls inside its own box: the page never does sideways.
 ***************************************************************/
md.renderer.rules.table_open = () => `<div class="MD_TABLE"><table>\n`;
md.renderer.rules.table_close = () => `</table></div>\n`;


/***************************************************************
 *              The tokens
 ***************************************************************/

/***************************************************************
 *  The text of a line of markdown, with no marks: a title, a heading
 *  of the index.
 ***************************************************************/
function text_of_inline(children)
{
    return (children || []).map((token) => {
        if(token.type === "text" || token.type === "code_inline") {
            return token.content;
        }
        if(token.type === "softbreak" || token.type === "hardbreak") {
            return " ";
        }
        if(token.type === "image") {
            return text_of_inline(token.children);
        }
        return "";
    }).join("");
}

/***************************************************************
 *  The anchor that GitHub gives to a heading: "¿Qué hace?" is
 *  "qué-hace". The second one of the same text gets a "-1".
 ***************************************************************/
function anchor_of(text, taken)
{
    const base = text.trim().toLowerCase()
        .replace(/[^\p{L}\p{M}\p{N}\p{Pc}\- ]/gu, "")
        .replace(/ /g, "-");
    let anchor = base;
    for(let n = 1; taken.has(anchor); n++) {
        anchor = `${base}-${n}`;
    }
    taken.add(anchor);
    return anchor;
}

/***************************************************************
 *  The headings get their anchor, and come back as the index:
 *  [{level, text, anchor}].
 ***************************************************************/
function mark_headings(tokens)
{
    const headings = [];
    const taken = new Set();
    tokens.forEach((token, idx) => {
        if(token.type !== "heading_open") {
            return;
        }
        const text = text_of_inline(tokens[idx + 1].children).trim();
        const anchor = anchor_of(text, taken);
        token.attrSet("data-anchor", anchor);
        headings.push({level: Number(token.tag.slice(1)), text: text, anchor: anchor});
    });
    return headings;
}

/***************************************************************
 *  "- [ ] one" and "- [x] two": the box of a list of tasks.
 ***************************************************************/
function mark_tasks(tokens)
{
    for(let idx = 2; idx < tokens.length; idx++) {
        const first = tokens[idx].type === "inline" && (tokens[idx].children || [])[0];
        if(!first || first.type !== "text" || tokens[idx - 1].type !== "paragraph_open" ||
                tokens[idx - 2].type !== "list_item_open") {
            continue;
        }
        const box = /^\[([ xX])\]\s/.exec(first.content);
        if(box) {
            first.content = (box[1] === " " ? "☐ " : "☑ ") + first.content.slice(box[0].length);
            tokens[idx - 2].attrJoin("class", "MD_TASK");
        }
    }
}

/***************************************************************
 *              Public
 ***************************************************************/

/***************************************************************
 *  The block of data between two lines "---" at the top of a document:
 *  {data, body}, data "" when there is none.
 ***************************************************************/
function split_front_matter(text)
{
    const found = /^---[ \t]*\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n|$)/.exec(text);
    return found ? {data: found[1], body: text.slice(found[0].length)} : {data: "", body: text};
}

/***************************************************************
 *  {html, headings} of a markdown text.
 *
 *  links: {
 *      link_of(href)       -> {kind: "external"|"inside", href} or {kind: "none"}
 *      code_link_of(code)  -> the href of the document that `code` is the
 *                             path of, "" when it is none
 *  }
 ***************************************************************/
function render_markdown(text, links)
{
    const {data, body} = split_front_matter(String(text || ""));
    const env = {
        link_of:      links.link_of,
        code_link_of: links.code_link_of,
        link_tag:     "a"
    };
    const tokens = md.parse(body, env);
    const headings = mark_headings(tokens);
    mark_tasks(tokens);
    const head = data ? `<pre class="MD_DATA"><code>${md.utils.escapeHtml(data)}</code></pre>\n` : "";
    return {
        html:     head + md.renderer.render(tokens, md.options, env),
        headings: headings
    };
}

/***************************************************************
 *  A few lines of markdown that are inside a control of their own (a
 *  card that opens the document): nothing in them is a link.
 ***************************************************************/
function render_excerpt(text)
{
    return render_markdown(text, {
        link_of:      () => ({kind: "text"}),
        code_link_of: () => ""
    }).html;
}

/***************************************************************
 *  A title written in markdown, as plain text.
 ***************************************************************/
function plain_title(text)
{
    const tokens = md.parseInline(String(text || ""), {});
    return text_of_inline(tokens[0] ? tokens[0].children : []).trim();
}

export {
    render_markdown,
    render_excerpt,
    plain_title,
    split_front_matter,
};
