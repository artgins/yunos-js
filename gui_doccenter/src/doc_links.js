/***********************************************************************
 *          doc_links.js
 *
 *      The links of one document, for render_markdown(): which ones open
 *      something, and what. Pure.
 *
 *          Copyright (c) 2027, ArtGins.
 *          All Rights Reserved.
 ***********************************************************************/
import {document_route, resolve_link} from "./doc_routes.js";


/***************************************************************
 *  {link_of, code_link_of} of the document `path` of `source`. `kinds`
 *  is path_kinds() of its documents: a link to what the source does not
 *  serve is no link.
 ***************************************************************/
function links_of(source, path, kinds)
{
    function link_of(href)
    {
        const where = resolve_link(href, path);
        if(where.kind === "anchor") {
            return {kind: "inside", href: `#${document_route(source, path, where.anchor)}`};
        }
        if(where.kind === "path") {
            return kinds.has(where.path) ?
                {kind: "inside", href: `#${document_route(source, where.path, where.anchor)}`} :
                {kind: "none"};
        }
        return where;
    }

    /*  The documents name each other as `dev.md`, from the directory they
     *  are in, or as `states/dev.md`, from the root. A word alone is a
     *  directory only when it is written as one, `states/`.  */
    function code_link_of(code)
    {
        const text = code.trim();
        if(text === "" || /[\s#?]/.test(text)) {
            return "";
        }
        const is_path = text.includes("/");
        for(const href of is_path ? [text, `/${text}`] : [text]) {
            const where = resolve_link(href, path);
            if(where.kind !== "path" || where.path === "" || where.path === path) {
                continue;
            }
            const kind = kinds.get(where.path);
            if(kind === "document" || (kind === "directory" && is_path)) {
                return `#${document_route(source, where.path)}`;
            }
        }
        return "";
    }

    return {link_of: link_of, code_link_of: code_link_of};
}

export {links_of};
