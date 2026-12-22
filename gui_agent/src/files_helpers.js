/***********************************************************************
 *          files_helpers.js
 *
 *      Pure helpers of the Files workspace (C_AGENT_FILES): the path of
 *      the node and the subpath of the url, the crumbs of a path, the
 *      text of a mode and of a size, and whether some bytes are text.
 *      No DOM and no gobj: the tests run them as they are.
 *
 *          Copyright (c) 2026, ArtGins.
 *          All Rights Reserved.
 ***********************************************************************/

/*  The first bytes of a file that the view shows, and the most a
 *  download takes (the browser holds the whole file before it saves it).  */
const FILES_VIEW_MAX = 1048576;             // 1 MiB
const FILES_DOWNLOAD_MAX = 536870912;       // 512 MiB

/***************************************************************
 *  The segments of an absolute path, without empty ones:
 *  "/etc//nginx/" -> ["etc", "nginx"]
 ***************************************************************/
function path_segments(path)
{
    return String(path || "").split("/").filter((s) => s.length > 0);
}

/***************************************************************
 *  The absolute path that a subpath of the url names. Each segment
 *  of the url is encoded (a name of a file can hold anything but
 *  "/"), and the root is the empty subpath:
 *      ""                    -> "/"
 *      "etc/nginx"           -> "/etc/nginx"
 *      "srv/with%20space"    -> "/srv/with space"
 *  A segment that does not decode is kept as it is.
 ***************************************************************/
function path_from_subpath(subpath)
{
    let parts = path_segments(subpath).map((s) => {
        try {
            return decodeURIComponent(s);
        } catch(e) {
            return s;
        }
    });
    return "/" + parts.join("/");
}

/***************************************************************
 *  The subpath of the url of an absolute path, the inverse of
 *  path_from_subpath(): "/" -> "", "/srv/with space" ->
 *  "srv/with%20space".
 ***************************************************************/
function subpath_from_path(path)
{
    return path_segments(path).map((s) => encodeURIComponent(s)).join("/");
}

/***************************************************************
 *  The directory that holds `path`: "/etc/nginx" -> "/etc",
 *  "/etc" -> "/", "/" -> "/".
 ***************************************************************/
function parent_path(path)
{
    let parts = path_segments(path);
    parts.pop();
    return "/" + parts.join("/");
}

/***************************************************************
 *  `name` inside the directory `dir`: ("/", "etc") -> "/etc",
 *  ("/etc", "hosts") -> "/etc/hosts".
 ***************************************************************/
function join_path(dir, name)
{
    let parts = path_segments(dir);
    parts.push(String(name));
    return "/" + parts.join("/");
}

/***************************************************************
 *  The crumbs of a path, the root first, each with the path it
 *  goes to: "/etc/nginx" ->
 *      [{name: "/", path: "/"}, {name: "etc", path: "/etc"},
 *       {name: "nginx", path: "/etc/nginx"}]
 ***************************************************************/
function path_crumbs(path)
{
    let crumbs = [{name: "/", path: "/"}];
    let acc = [];
    for(let s of path_segments(path)) {
        acc.push(s);
        crumbs.push({name: s, path: "/" + acc.join("/")});
    }
    return crumbs;
}

/***************************************************************
 *  The mode of an entry as `ls -l` writes it, from its type and
 *  its octal mode ("0644"): ("file", "0644") -> "-rw-r--r--",
 *  ("directory", "1777") -> "drwxrwxrwt". "" when the mode is not
 *  given (an entry that could not be stat'ed).
 ***************************************************************/
const TYPE_CHAR = {
    "directory":    "d",
    "file":         "-",
    "link":         "l",
    "fifo":         "p",
    "socket":       "s",
    "char-device":  "c",
    "block-device": "b"
};

function mode_text(type, mode)
{
    if(typeof mode !== "string" || !/^[0-7]{3,4}$/.test(mode)) {
        return "";
    }
    let m = parseInt(mode, 8);
    let rwx = "";
    for(let shift of [6, 3, 0]) {
        let bits = (m >> shift) & 7;
        rwx += (bits & 4) ? "r" : "-";
        rwx += (bits & 2) ? "w" : "-";
        rwx += (bits & 1) ? "x" : "-";
    }
    let chars = rwx.split("");
    if(m & 0o4000) {
        chars[2] = chars[2] === "x" ? "s" : "S";
    }
    if(m & 0o2000) {
        chars[5] = chars[5] === "x" ? "s" : "S";
    }
    if(m & 0o1000) {
        chars[8] = chars[8] === "x" ? "t" : "T";
    }
    return (TYPE_CHAR[type] || "?") + chars.join("");
}

/***************************************************************
 *  A size in bytes, for a person: "512 B", "4.0 KiB", "12.3 MiB".
 *  A FIXED decimal point, never Intl (agent_helpers.js fmt_value
 *  says why). "" for what is not a number.
 ***************************************************************/
function size_text(bytes)
{
    if(typeof bytes !== "number" || !isFinite(bytes) || bytes < 0) {
        return "";
    }
    if(bytes < 1024) {
        return `${bytes} B`;
    }
    let units = ["KiB", "MiB", "GiB", "TiB"];
    let v = bytes;
    let u = -1;
    while(v >= 1024 && u < units.length - 1) {
        v /= 1024;
        u++;
    }
    return `${v.toFixed(1)} ${units[u]}`;
}

/***************************************************************
 *  The bytes of a file as text, when they are text: UTF-8 with no
 *  NUL byte. -> {text, binary}. The last bytes of a chunk can be a
 *  character cut in two (a view shows the first FILES_VIEW_MAX
 *  bytes): up to 3 bytes of the end that do not decode are dropped
 *  when the chunk is not the whole file.
 ***************************************************************/
function bytes_as_text(bytes, whole)
{
    if(!(bytes instanceof Uint8Array)) {
        return {text: "", binary: true};
    }
    if(bytes.indexOf(0) >= 0) {
        return {text: "", binary: true};
    }
    let decoder = new TextDecoder("utf-8", {fatal: true});
    let cuts = whole ? [0] : [0, 1, 2, 3];
    for(let cut of cuts) {
        if(cut > bytes.length) {
            break;
        }
        try {
            return {text: decoder.decode(bytes.subarray(0, bytes.length - cut)), binary: false};
        } catch(e) {
            /*  not UTF-8 there: try the chunk without its last bytes  */
        }
    }
    return {text: "", binary: true};
}

/***************************************************************
 *  base64 -> Uint8Array. A text that is not base64 throws. The
 *  browsers of the last years decode it themselves, without the
 *  string of one character per byte that atob() makes.
 ***************************************************************/
function base64_to_bytes(b64)
{
    if(typeof Uint8Array.fromBase64 === "function") {
        return Uint8Array.fromBase64(String(b64 || ""));
    }
    let s = atob(String(b64 || ""));
    let out = new Uint8Array(s.length);
    for(let i = 0; i < s.length; i++) {
        out[i] = s.charCodeAt(i);
    }
    return out;
}

/***************************************************************
 *  The rows of the table of a directory, from the entries that
 *  list-directory gives: directories first, then by name. A link to
 *  a directory goes with the directories, since it is opened as one.
 ***************************************************************/
function entry_rows(entries, dir)
{
    let rows = [];
    for(let e of (Array.isArray(entries) ? entries : [])) {
        if(!e || typeof e.name !== "string") {
            continue;
        }
        let is_dir = e.type === "directory" ||
            (e.type === "link" && e.target_type === "directory");
        rows.push({
            name:          e.name,
            path:          join_path(dir, e.name),
            type:          typeof e.type === "string" ? e.type : "unknown",
            target:        typeof e.target === "string" ? e.target : "",
            target_type:   typeof e.target_type === "string" ? e.target_type : "",
            is_dir:        is_dir,
            size:          typeof e.size === "number" ? e.size : null,
            mtime:         typeof e.mtime === "number" ? e.mtime : null,
            mode:          mode_text(e.type, e.mode),
            owner:         typeof e.owner === "string" && e.owner ? e.owner :
                               (typeof e.uid === "number" ? String(e.uid) : ""),
            group:         typeof e.group === "string" && e.group ? e.group :
                               (typeof e.gid === "number" ? String(e.gid) : ""),
            error:         typeof e.error === "string" ? e.error : "",
            name_not_utf8: e.name_not_utf8 === true
        });
    }
    rows.sort((a, b) => {
        if(a.is_dir !== b.is_dir) {
            return a.is_dir ? -1 : 1;
        }
        return a.name < b.name ? -1 : (a.name > b.name ? 1 : 0);
    });
    return rows;
}

export {
    FILES_VIEW_MAX,
    FILES_DOWNLOAD_MAX,
    path_from_subpath,
    subpath_from_path,
    parent_path,
    join_path,
    path_crumbs,
    mode_text,
    size_text,
    bytes_as_text,
    base64_to_bytes,
    entry_rows,
};
