/***********************************************************************
 *          doc_tree.js
 *
 *      The documents of a source as a tree, and the rows of it that the
 *      reader sees. Pure: a list goes in, plain json comes out.
 *
 *      A document here is {path, title, size, changed_at}, with the title
 *      already as plain text (plain_title() of markdown.js): the yuno
 *      gives it as it is in the document.
 *
 *          Copyright (c) 2027, ArtGins.
 *          All Rights Reserved.
 ***********************************************************************/
import {directory_of} from "./doc_routes.js";

/*  "10.md" after "9.md", and with no difference of case or accent  */
const names = new Intl.Collator(undefined, {numeric: true, sensitivity: "base"});


/***************************************************************
 *  The name of a file or directory: the last part of its path.
 ***************************************************************/
function name_of(path)
{
    return path.slice(path.lastIndexOf("/") + 1);
}

/***************************************************************
 *  What a document is called on the screen: its title, or the name of
 *  its file when it has none.
 ***************************************************************/
function label_of(doc)
{
    return doc.title || name_of(doc.path);
}

/***************************************************************
 *  What is at each path of a source: a Map of "document" or "directory".
 *  A path that is not in it is not served. "" is the root.
 ***************************************************************/
function path_kinds(documents)
{
    const kinds = new Map([["", "directory"]]);
    for(const doc of documents) {
        kinds.set(doc.path, "document");
        for(let dir = directory_of(doc.path); !kinds.has(dir); dir = directory_of(dir)) {
            kinds.set(dir, "directory");
        }
    }
    return kinds;
}

/***************************************************************
 *  The README.md of a directory says what the others are: it comes
 *  before them, and before the directories below.
 ***************************************************************/
function is_readme(doc)
{
    return /^readme\.md$/i.test(name_of(doc.path));
}

function compare_documents(a, b)
{
    return (is_readme(b) - is_readme(a)) || names.compare(name_of(a.path), name_of(b.path));
}

/***************************************************************
 *  {path, name, directories: [...], documents: [...], count}: the
 *  directory `path` with all that is below it, in order. `count` is
 *  every document below.
 ***************************************************************/
function build_tree(documents)
{
    const root = {path: "", name: "", directories: [], documents: [], count: 0};
    const by_path = new Map([["", root]]);

    function directory(path)
    {
        let node = by_path.get(path);
        if(!node) {
            node = {path: path, name: name_of(path), directories: [], documents: [], count: 0};
            by_path.set(path, node);
            directory(directory_of(path)).directories.push(node);
        }
        return node;
    }

    for(const doc of documents) {
        directory(directory_of(doc.path)).documents.push(doc);
    }
    for(const node of by_path.values()) {
        node.directories.sort((a, b) => names.compare(a.name, b.name));
        node.documents.sort(compare_documents);
    }
    (function count(node) {
        node.count = node.documents.length;
        for(const child of node.directories) {
            node.count += count(child);
        }
        return node.count;
    })(root);
    return root;
}

/***************************************************************
 *  The node of a directory of the tree, null when there is none.
 ***************************************************************/
function find_directory(tree, path)
{
    let node = tree;
    for(const name of path === "" ? [] : path.split("/")) {
        node = node.directories.find((child) => child.name === name);
        if(!node) {
            return null;
        }
    }
    return node;
}

/***************************************************************
 *  The README.md of the directory `node`, null when it has none.
 ***************************************************************/
function readme_of(node)
{
    return node.documents.find(is_readme) || null;
}

/***************************************************************
 *  A text with no case and no accents, to search in it.
 ***************************************************************/
function searchable(text)
{
    return String(text || "").normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
}

/***************************************************************
 *  The documents that hold every word of `filter` in their title or
 *  their path. With no word, all of them.
 ***************************************************************/
function filter_documents(documents, filter)
{
    const words = searchable(filter).split(/\s+/).filter((word) => word.length > 0);
    if(words.length === 0) {
        return documents;
    }
    return documents.filter((doc) => {
        const text = searchable(`${doc.title} ${doc.path}`);
        return words.every((word) => text.includes(word));
    });
}

/***************************************************************
 *  The rows of the tree that are seen, from top to bottom:
 *      {kind: "directory", path, label, depth, count, open}
 *      {kind: "document",  path, label, depth}
 *  `folded` is the set of the directories that the reader closed. With
 *  `all_open` (a filter is set) none is.
 ***************************************************************/
function tree_rows(tree, folded, all_open)
{
    const rows = [];
    function push_document(doc, depth)
    {
        rows.push({kind: "document", path: doc.path, label: label_of(doc), depth: depth});
    }
    (function walk(node, depth) {
        for(const doc of node.documents.filter(is_readme)) {
            push_document(doc, depth);
        }
        for(const child of node.directories) {
            const open = all_open || !folded.has(child.path);
            rows.push({
                kind:  "directory",
                path:  child.path,
                label: child.name,
                depth: depth,
                count: child.count,
                open:  open
            });
            if(open) {
                walk(child, depth + 1);
            }
        }
        for(const doc of node.documents.filter((d) => !is_readme(d))) {
            push_document(doc, depth);
        }
    })(tree, 0);
    return rows;
}

/***************************************************************
 *  The directories that `path` is in, the outermost first: "a/b/c.md"
 *  -> ["a", "a/b"].
 ***************************************************************/
function ancestors_of(path)
{
    const out = [];
    for(let dir = directory_of(path); dir !== ""; dir = directory_of(dir)) {
        out.unshift(dir);
    }
    return out;
}

export {
    name_of,
    label_of,
    path_kinds,
    readme_of,
    build_tree,
    find_directory,
    filter_documents,
    tree_rows,
    ancestors_of,
};
