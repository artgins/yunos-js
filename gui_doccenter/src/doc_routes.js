/***********************************************************************
 *          doc_routes.js
 *
 *      The routes of DocCenter, and the links of a document. Pure.
 *
 *          /home                                 the home page
 *          /home/<source>                        ...of one source
 *          /documents                            the reader, as it was left
 *          /documents/<source>                   the documents of a source
 *          /documents/<source>/<path>            a document, or a directory
 *          /documents/<source>/<path>:<anchor>   a heading of a document
 *
 *      Every part is written with encodeURIComponent(), one segment of
 *      the path at a time: a name can hold any character, and a route is
 *      split at its '/'. It encodes the ':' too, so the first ':' of the
 *      last segment is always the one that comes before the anchor.
 *
 *      A document and a directory have the same form of route, and the
 *      shell takes the '/' off the end of a route: which of the two it is
 *      is a question for the list of documents (path_kinds()).
 *
 *          Copyright (c) 2027, ArtGins.
 *          All Rights Reserved.
 ***********************************************************************/
const HOME_ROUTE = "/home";
const DOCUMENTS_ROUTE = "/documents";

/*  The links that leave the application: nothing else is a link (a
 *  `javascript:`, a `file:`...).  */
const EXTERNAL_SCHEMES = ["http", "https", "mailto"];


/***************************************************************
 *  A part of a route as it was before encodeURIComponent(). A route
 *  typed by hand can hold a '%' that encodes nothing: it stays as it is.
 ***************************************************************/
function decode_part(text)
{
    try {
        return decodeURIComponent(text);
    } catch(e) {
        return text;
    }
}

function encode_path(path)
{
    return path.split("/").map(encodeURIComponent).join("/");
}

/***************************************************************
 *  The route of the home page (of `source`, when given).
 ***************************************************************/
function home_route(source)
{
    return source ? `${HOME_ROUTE}/${encodeURIComponent(source)}` : HOME_ROUTE;
}

/***************************************************************
 *  The source in the tail of a /home route: "" when it names none.
 ***************************************************************/
function parse_home_tail(tail)
{
    return decode_part(String(tail || "").split("/")[0]);
}

/***************************************************************
 *  The route of a document, of a directory (`path` of either), of a
 *  heading of a document (`anchor`), or of a source (no path).
 ***************************************************************/
function document_route(source, path, anchor)
{
    let route = `${DOCUMENTS_ROUTE}/${encodeURIComponent(source)}`;
    if(path) {
        route += `/${encode_path(path)}`;
        if(anchor) {
            route += `:${encodeURIComponent(anchor)}`;
        }
    }
    return route;
}

/***************************************************************
 *  {source, path, anchor} of the tail of a /documents route, as the
 *  shell gives it (`subpath`, still encoded).
 ***************************************************************/
function parse_document_tail(tail)
{
    const parts = String(tail || "").split("/").filter((part) => part.length > 0);
    const where = {source: "", path: "", anchor: ""};
    if(parts.length === 0) {
        return where;
    }
    where.source = decode_part(parts.shift());
    if(parts.length === 0) {
        return where;
    }
    const last = parts.pop();
    const at = last.indexOf(":");
    if(at >= 0) {
        where.anchor = decode_part(last.slice(at + 1));
        parts.push(last.slice(0, at));
    } else {
        parts.push(last);
    }
    where.path = parts.map(decode_part).join("/");
    return where;
}

/***************************************************************
 *  The directory of a path: "" is the root of the source.
 ***************************************************************/
function directory_of(path)
{
    const at = path.lastIndexOf("/");
    return at < 0 ? "" : path.slice(0, at);
}

/***************************************************************
 *  `relative` read from the directory `base`: a path of the source, ""
 *  for its root, or null when it goes out of the source ("../x" from
 *  the root).
 ***************************************************************/
function join_path(base, relative)
{
    const out = base ? base.split("/") : [];
    for(const part of relative.split("/")) {
        if(part === "" || part === ".") {
            continue;
        }
        if(part === "..") {
            if(out.length === 0) {
                return null;
            }
            out.pop();
            continue;
        }
        out.push(part);
    }
    return out.join("/");
}

/***************************************************************
 *  Where a link of the document `from` goes:
 *
 *      {kind: "external", href}        another site, or a mail address
 *      {kind: "anchor", anchor}        a heading of the same document
 *      {kind: "path", path, anchor}    a file or directory of the source,
 *                                      served or not
 *      {kind: "none"}                  nowhere that can be opened
 *
 *  A path that starts with '/' is read from the root of the source, as
 *  GitHub and GitLab do.
 ***************************************************************/
function resolve_link(href, from)
{
    const text = String(href || "").trim();
    if(text === "") {
        return {kind: "none"};
    }
    if(text.startsWith("//")) {
        return {kind: "external", href: `https:${text}`};
    }
    const scheme = /^([a-z][a-z0-9+.-]*):/i.exec(text);
    if(scheme) {
        return EXTERNAL_SCHEMES.includes(scheme[1].toLowerCase()) ?
            {kind: "external", href: text} : {kind: "none"};
    }

    const hash_at = text.indexOf("#");
    const anchor = hash_at < 0 ? "" : decode_part(text.slice(hash_at + 1));
    let file = hash_at < 0 ? text : text.slice(0, hash_at);
    const query_at = file.indexOf("?");
    if(query_at >= 0) {
        file = file.slice(0, query_at);
    }
    if(file === "") {
        return anchor ? {kind: "anchor", anchor: anchor} : {kind: "none"};
    }

    /*  Split first and decode after: a "%2F" is a character of a name.  */
    const decoded = file.split("/").map(decode_part);
    if(decoded.some((part) => part.includes("/"))) {
        return {kind: "none"};
    }
    const path = join_path(file.startsWith("/") ? "" : directory_of(from), decoded.join("/"));
    return path === null ? {kind: "none"} : {kind: "path", path: path, anchor: anchor};
}

export {
    HOME_ROUTE,
    DOCUMENTS_ROUTE,
    home_route,
    parse_home_tail,
    document_route,
    parse_document_tail,
    directory_of,
    resolve_link,
};
