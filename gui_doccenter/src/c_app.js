/***********************************************************************
 *          c_app.js
 *
 *      C_APP -- the root of the application (the default service):
 *        1. Owns the login through the auth BFF (C_LOGIN) and the link to
 *           the yuno doccenter (C_DOC_LINK).
 *        2. Shows the login screen when there is no session.
 *        3. Builds the shell (C_YUI_SHELL) at the first EV_ON_OPEN, so a
 *           view that asks for something when it starts finds the session
 *           open. Takes it down when the session ends.
 *        4. Owns what the shell publishes that is not of a view: theme,
 *           language, the entries of the account menu.
 *
 *      The link is started only after the login, so it never insists
 *      against the yuno without a cookie, and stopped with the session.
 *      It is a child of the YUNO: gobj_start_tree() of this service does
 *      not start it.
 *
 *      The yuno closes when its cookie is not good (EV_ON_ID_NAK). After a
 *      night asleep that is only an access token that expired: one silent
 *      refresh is tried, with the shell on the screen; a second refusal
 *      ends the session.
 *
 *      What was read goes with the session: the shell, what the link knew
 *      and the log of the developer window. A session that the user ended,
 *      with a logout or with a login over it, ends also in the other tabs
 *      of this browser (CHANNEL). A logout takes the path of the document
 *      out of the address bar; when the session ends by itself the address
 *      stays, for the same user to go on after the next login.
 *
 *      The developer tools are off until the reader turns them on in the
 *      Preferences page (developer_tools.js): with them off there is no
 *      entry in the account menu, no window and no trace.
 *
 *      The flow is the one of gui_agent, where each of its cases was met.
 *
 *          Copyright (c) 2026-2027, ArtGins.
 *          All Rights Reserved.
 ***********************************************************************/
import {
    SDATA, SDATA_END, data_type_t,
    gclass_create, log_error, log_info, log_warning,
    gobj_short_name,
    gobj_read_attr, gobj_write_str_attr,
    gobj_create_service, gobj_create_pure_child,
    gobj_subscribe_event, gobj_send_event, gobj_post_event,
    gobj_find_service, gobj_yuno,
    gobj_start, gobj_start_tree, gobj_stop, gobj_stop_tree, gobj_destroy, gobj_is_running,
    refresh_language,
} from "@yuneta/gobj-js";

import {t} from "i18next";

import {
    yui_shell_set_avatar_provider,
    yui_shell_refresh_avatars,
    yui_shell_set_translator,
    yui_shell_set_toolbar_item_icon,
    yui_shell_set_connection_state,
    yui_shell_language_changed,
    yui_shell_register_event_handler,
    yui_shell_set_dropdown_entry_shown,
} from "@yuneta/gobj-ui/src/c_yui_shell.js";
import {yui_install_ask_once} from "@yuneta/gobj-ui/src/yui_install.js";
import {yui_shell_show_modal} from "@yuneta/gobj-ui/src/shell_modals.js";
import {yui_shell_show_route_map} from "@yuneta/gobj-ui/src/shell_route_map.js";
import {yui_preferences_setup} from "@yuneta/gobj-ui/src/yui_preferences.js";
import {
    setup_dev,
    apply_dev_traces,
    dev_window_was_open,
    close_dev_window,
    stop_dev,
    clear_developer_log,
} from "@yuneta/gobj-ui/src/yui_dev.js";

import {switch_locale, current_locale} from "./locales/locales.js";
import {current_theme, apply_theme, toggle_theme} from "./theme.js";
import {
    developer_tools_are_on, keep_developer_tools, build_developer_tools_box,
} from "./developer_tools.js";
import {build_about} from "./about.js";
import {mount_login} from "./login.js";
import {AUTH_ERROR_I18N_KEYS, login_is_logged_in, login_holds_session} from "./c_login.js";


/***************************************************************
 *              Constants
 ***************************************************************/
const GCLASS_NAME = "C_APP";

/*  What the shell publishes and this service does  */
const SHELL_EVENTS = [
    "EV_TOGGLE_THEME", "EV_TOGGLE_LANGUAGE", "EV_LOGOUT",
    "EV_OPEN_DEVTOOLS", "EV_OPEN_SITEMAP", "EV_OPEN_ABOUT"
];

/*  Where the tabs of this browser tell each other that the user logged out  */
const CHANNEL = "doccenter-session";

const LINK_EVENTS = ["EV_ON_OPEN", "EV_ON_CLOSE", "EV_ON_OPEN_ERROR", "EV_ON_ID_NAK"];


/***************************************************************
 *              Attrs
 ***************************************************************/
const attrs_table = [
SDATA(data_type_t.DTP_POINTER,  "subscriber",  0,  null,  "Subscriber of output events"),
SDATA(data_type_t.DTP_JSON,     "config",      0,  null,  "Shell config (app_config.json)"),
SDATA(data_type_t.DTP_BOOLEAN,  "use_hash",    0,  true,  "Pass-through to C_YUI_SHELL"),
SDATA(data_type_t.DTP_STRING,   "username",    0,  "",    "Authenticated username"),
SDATA_END()
];

let PRIVATE_DATA = {
    shell:          null,
    login_ui:       null,
    link:           null,
    about_modal:    null,
    nak_recovering: false,  /*  a NAK is being recovered via silent refresh  */
    user_left:      false,  /*  the logout in flight is the one of the account menu  */
    channel:        null,   /*  BroadcastChannel  */
};

let __gclass__ = null;




                    /******************************
                     *      Framework Methods
                     ******************************/




/***************************************************************
 *          Framework Method: Create
 ***************************************************************/
function mt_create(gobj)
{
    const priv = gobj.priv;

    yui_preferences_setup({
        current_theme:    current_theme,
        set_theme:        (theme) => {
            apply_theme(theme);
            update_theme_icon(gobj);
        },
        languages:        [{value: "en", text: "English"}, {value: "es", text: "Español"}],
        current_language: current_locale,
        set_language:     switch_locale,
        sections:         () => [build_developer_tools_box(gobj)],
    });

    /*  Before the link starts: its first message is traced too  */
    apply_developer_tools(gobj);

    gobj_create_service("login", "C_LOGIN", {subscriber: gobj}, gobj);

    priv.link = gobj_create_service("doc_link", "C_DOC_LINK", {}, gobj_yuno());
    for(const event of LINK_EVENTS) {
        gobj_subscribe_event(priv.link, event, {}, gobj);
    }

    priv.channel = new BroadcastChannel(CHANNEL);
    priv.channel.onmessage = (message) => {
        gobj_send_event(gobj, "EV_LOGOUT_IN_ANOTHER_TAB", message.data, gobj);
    };
}

/***************************************************************
 *          Framework Method: Start
 *  C_LOGIN tries to restore the session: EV_LOGIN_ACCEPTED or
 *  EV_RESTORE_FAILED.
 ***************************************************************/
function mt_start(gobj)
{
    gobj_start_tree(gobj);
}

/***************************************************************
 *          Framework Method: Stop
 ***************************************************************/
function mt_stop(gobj)
{
}

/***************************************************************
 *          Framework Method: Destroy
 ***************************************************************/
function mt_destroy(gobj)
{
    gobj.priv.channel.close();
}




                    /***************************
                     *      Local Methods
                     ***************************/




/***************************************************************
 *  "ana.perez@x" -> "AP"
 ***************************************************************/
function compute_initials(gobj)
{
    const local = gobj_read_attr(gobj, "username").split("@")[0];
    const parts = local.split(/[._\-\s]+/).filter(Boolean);
    const initials = parts.slice(0, 2).map((part) => part[0]).join("");
    return (initials.length > 1 ? initials : local.slice(0, 2)).toUpperCase();
}

/***************************************************************
 *  The login screen.
 ***************************************************************/
function show_login_screen(gobj)
{
    const priv = gobj.priv;
    if(priv.login_ui) {
        return;
    }
    priv.login_ui = mount_login({
        on_submit: function(credentials) {
            gobj_send_event(gobj_find_service("login", true), "EV_DO_LOGIN", credentials, gobj);
        }
    });
}

function hide_login_screen(gobj)
{
    const priv = gobj.priv;
    if(priv.login_ui) {
        priv.login_ui.unmount();
        priv.login_ui = null;
    }
}

/***************************************************************
 *  True while the login service holds a session: not during a logout.
 ***************************************************************/
function session_is_alive()
{
    return login_is_logged_in(gobj_find_service("login", true));
}

/***************************************************************
 *  What the choice of the reader changes. With the tools off, a trace
 *  that was on before would go on with no window to turn it off.
 ***************************************************************/
function apply_developer_tools(gobj)
{
    const {shell} = gobj.priv;
    const on = developer_tools_are_on();
    if(on) {
        apply_dev_traces();
    } else {
        stop_dev();
    }
    if(shell) {
        yui_shell_set_dropdown_entry_shown(shell, "user", "developer", on);
    }
}

/***************************************************************
 *  The shell, once per session. Subscribed only to what this service
 *  does: the views subscribe to the rest.
 ***************************************************************/
function build_shell(gobj)
{
    const priv = gobj.priv;

    const shell = gobj_create_pure_child("shell", "C_YUI_SHELL", {
        config:     gobj_read_attr(gobj, "config"),
        use_hash:   gobj_read_attr(gobj, "use_hash")
    }, gobj);
    priv.shell = shell;
    for(const event of SHELL_EVENTS) {
        gobj_subscribe_event(shell, event, {}, gobj);
        yui_shell_register_event_handler(shell, event, GCLASS_NAME);
    }
    /*  Before the views start: what they draw goes through t() already,
     *  what the shell draws does not until it has the translator.  */
    yui_shell_set_translator(shell, t);
    yui_shell_set_avatar_provider(shell, () => compute_initials(gobj));
    gobj_start_tree(shell);

    refresh_language(document.body, t);
    update_theme_icon(gobj);

    /*  The developer window, if it was open  */
    yui_shell_set_dropdown_entry_shown(shell, "user", "developer", developer_tools_are_on());
    if(dev_window_was_open() && !gobj_find_service("Developer-Window", false)) {
        setup_dev(gobj, true);
    }
}

function destroy_shell(gobj)
{
    const priv = gobj.priv;
    if(priv.shell) {
        if(gobj_is_running(priv.shell)) {
            gobj_stop_tree(priv.shell);
        }
        gobj_destroy(priv.shell);
        priv.shell = null;
        priv.about_modal = null;
    }
}

/***************************************************************
 *  Sun when light, moon when dark.
 ***************************************************************/
function update_theme_icon(gobj)
{
    const {shell} = gobj.priv;
    if(shell) {
        yui_shell_set_toolbar_item_icon(shell, "theme", current_theme() === "light" ? "yi-sun" : "yi-moon");
    }
}

/***************************************************************
 *  The session ended: what was on the screen goes, the link, and what
 *  a trace of the developer window kept.
 ***************************************************************/
function close_session(gobj)
{
    const {link} = gobj.priv;
    destroy_shell(gobj);
    if(gobj_is_running(link)) {
        gobj_stop(link);
    }
    clear_developer_log();
    show_login_screen(gobj);
}

/***************************************************************
 *  The address bar goes to the first page: it has the path of the last
 *  document. With no shell nobody hears it.
 ***************************************************************/
function forget_address(gobj)
{
    const {default_route} = gobj_read_attr(gobj, "config").shell.stages.main;
    window.history.replaceState(null, "", `#${default_route}`);
}

/***************************************************************
 *  What a denial says, in the language of the reader: t(error_code), or
 *  a generic text for a code that no locale knows (a newer BFF). The
 *  text of the BFF is in English and is in the log.
 ***************************************************************/
function denial_message(denial)
{
    const code = denial.error_code;
    if(AUTH_ERROR_I18N_KEYS.includes(code)) {
        return t(/* i18n: AUTH_ERROR_I18N_KEYS */ code);
    }
    return t("auth_unknown_error");
}

/***************************************************************
 *  {ended_on_server, cookies_cleared, error_code} of a logout that the
 *  server did not end, as a function that says it: nobody takes a shared
 *  browser for logged out. The session may be open only at the identity
 *  server (the BFF cleared the cookies), or a reload of the page may open
 *  it again. Null when the server ended it.
 ***************************************************************/
function logout_warning(logout)
{
    if(logout.ended_on_server) {
        return null;
    }
    const cause = {error_code: logout.error_code};
    const cookies_cleared = logout.cookies_cleared;
    return () => {
        const what_is_left = cookies_cleared ?
            t("logout not ended at the identity server") :
            t("logout not ended on the server");
        return `${what_is_left} (${denial_message(cause)})`;
    };
}




                    /***************************
                     *      Actions
                     ***************************/




/***************************************************************
 *  A session, new or restored: connect. The shell is built when the
 *  yuno accepts it.
 ***************************************************************/
function ac_login_accepted(gobj, event, kw, src)
{
    const {link} = gobj.priv;
    gobj.priv.user_left = false;
    if(kw.username) {
        gobj_write_str_attr(gobj, "username", kw.username);
    }
    hide_login_screen(gobj);
    if(!gobj_is_running(link)) {
        gobj_start(link);
    }
    return 0;
}

/***************************************************************
 *  In session with the yuno. Its answer to the identity carries the
 *  name of the user; the refresh that restores a session after an F5
 *  does not.
 ***************************************************************/
function ac_on_open(gobj, event, kw, src)
{
    const priv = gobj.priv;
    priv.nak_recovering = false;
    if(kw.username) {
        gobj_write_str_attr(gobj, "username", kw.username);
    }
    /*  A first open that failed brought the form back: it goes now,
     *  unless a login handed in there is replacing the session.  */
    if(session_is_alive()) {
        hide_login_screen(gobj);
    }
    if(!priv.shell) {
        build_shell(gobj);
    }
    yui_shell_refresh_avatars(priv.shell);
    yui_shell_set_connection_state(priv.shell, true);

    /*  Offer the install, once per browser  */
    yui_install_ask_once(priv.shell, {
        t:         t,
        message:   "install this app",
        yes_label: "install",
        no_label:  "not now"
    });

    /*  A new version of the yuno often comes with one of this page  */
    gobj_send_event(gobj_find_service("__update_watch__", true), "EV_CHECK_BUILD", {}, gobj);
    return 0;
}

/***************************************************************
 *  The connection fell: what is read stays on the screen, and the
 *  transport tries again.
 ***************************************************************/
function ac_on_close(gobj, event, kw, src)
{
    const {shell} = gobj.priv;
    if(shell) {
        yui_shell_set_connection_state(shell, false);
    }
    return 0;
}

/***************************************************************
 *  The yuno does not answer. The session is not over: the transport
 *  goes on trying. With no shell yet there would be a blank page, so
 *  the form comes back and says it. A login handed in there replaces
 *  the session: while its logout is in flight the form is its own.
 ***************************************************************/
function ac_on_open_error(gobj, event, kw, src)
{
    const priv = gobj.priv;
    if(priv.shell) {
        yui_shell_set_connection_state(priv.shell, false);
        return 0;
    }
    if(!session_is_alive()) {
        return 0;
    }
    show_login_screen(gobj);
    priv.login_ui.set_busy(false);
    /*  A function and not a text: the form runs it again when the
     *  language changes.  */
    priv.login_ui.set_error(() => `${t("cannot connect")} — ${t("reconnecting")}`);
    return 0;
}

/***************************************************************
 *  The yuno refused the identity: see the head of this file.
 ***************************************************************/
function ac_on_id_nak(gobj, event, kw, src)
{
    const priv = gobj.priv;

    /*  A logout is in flight: it ends the link when it settles, and the
     *  login takes no refresh then.  */
    if(!session_is_alive()) {
        log_info(`${gobj_short_name(gobj)}: identity refused with no session to refresh: ` +
            `${kw.comment || "?"}`);
        return 0;
    }

    if(!priv.nak_recovering) {
        priv.nak_recovering = true;
        gobj_send_event(gobj_find_service("login", true), "EV_DO_REFRESH", {}, gobj);
        return 0;
    }

    /*  The session ends on the next turn: this runs inside the
     *  transport's own publication, and ending it destroys the transport.
     *  What the yuno said is in one language, and goes to the log.  */
    priv.nak_recovering = false;
    log_warning(`${gobj_short_name(gobj)}: identity refused again after a token refresh: ` +
        `${kw.comment || "?"}`);
    gobj_post_event(gobj, "EV_SESSION_REFUSED", {
        error_code: "authentication required",
        error:      kw.comment || ""
    }, gobj);
    return 0;
}

/***************************************************************
 *  {error_code, error}: the second half of ac_on_id_nak().
 ***************************************************************/
function ac_session_refused(gobj, event, kw, src)
{
    gobj_send_event(gobj_find_service("login", true), "EV_DO_LOGOUT", {}, gobj);
    return ac_login_denied(gobj, event, kw, src);
}

/***************************************************************
 *  {error_code, error}: no session, or not any more.
 ***************************************************************/
function ac_login_denied(gobj, event, kw, src)
{
    const priv = gobj.priv;
    priv.nak_recovering = false;
    close_session(gobj);
    const denial = {error_code: kw.error_code || ""};
    priv.login_ui.set_busy(false);
    priv.login_ui.set_error(() => `${t("login failed")}: ${denial_message(denial)}`);
    return 0;
}

/***************************************************************
 *  No session to restore when the page loads: the form, with no error.
 ***************************************************************/
function ac_restore_failed(gobj, event, kw, src)
{
    show_login_screen(gobj);
    return 0;
}

/***************************************************************
 *  {error_code, error, retry_ms}: a refresh failed for a reason that
 *  may pass. The session goes on: the login service tries again.
 ***************************************************************/
function ac_refresh_failed(gobj, event, kw, src)
{
    log_warning(`${gobj_short_name(gobj)}: token refresh failed: ` +
        `${kw.error_code || "?"} (${kw.error || "?"}) — ` +
        `retrying in ${Math.round((kw.retry_ms || 0) / 1000)}s, session kept`);
    return 0;
}

/***************************************************************
 *  The cookie is fresh: if the yuno had refused the old one, connect
 *  again. nak_recovering stays until EV_ON_OPEN, so a second refusal
 *  ends the session instead of going round.
 ***************************************************************/
function ac_login_refreshed(gobj, event, kw, src)
{
    const priv = gobj.priv;
    if(priv.nak_recovering) {
        gobj_send_event(priv.link, "EV_REOPEN", {}, gobj);
    }
    return 0;
}

/***************************************************************
 *  "Sign out" of the account menu.
 ***************************************************************/
function ac_logout(gobj, event, kw, src)
{
    gobj.priv.user_left = true;
    gobj_send_event(gobj_find_service("login", true), "EV_DO_LOGOUT", {}, gobj);
    return 0;
}

/***************************************************************
 *  {ended_on_server, cookies_cleared, login_follows, error_code, error}
 *
 *  The other tabs are told when the user ended the session: with "Sign
 *  out", or with a login over it, whose cookies take the place of its
 *  own. Not when it ended by itself: each tab finds it out.
 *  The form is given back, unless the login that waited for this logout
 *  goes out next: that one answers it.
 ***************************************************************/
function ac_logout_done(gobj, event, kw, src)
{
    const priv = gobj.priv;
    gobj_write_str_attr(gobj, "username", "");
    close_session(gobj);
    if(priv.user_left || kw.login_follows) {
        priv.channel.postMessage({
            ended_on_server: kw.ended_on_server,
            cookies_cleared: kw.cookies_cleared,
            error_code:      kw.error_code
        });
    }
    if(priv.user_left) {
        priv.user_left = false;
        forget_address(gobj);
    }
    if(!kw.login_follows) {
        priv.login_ui.set_busy(false);
    }
    const warning = logout_warning(kw);
    if(warning) {
        priv.login_ui.set_error(warning);
    }
    return 0;
}

/***************************************************************
 *  {ended_on_server, cookies_cleared, error_code}
 *
 *  The user ended the session in another tab: it was the same one here,
 *  also while this tab was still asking for it. With no session here
 *  there is nothing to end but the path of the last document, and a
 *  login in flight is a new session.
 ***************************************************************/
function ac_logout_in_another_tab(gobj, event, kw, src)
{
    const priv = gobj.priv;
    const login = gobj_find_service("login", true);
    if(!login_holds_session(login)) {
        forget_address(gobj);
        return 0;
    }
    gobj_send_event(login, "EV_SESSION_ENDED_ELSEWHERE", {}, gobj);
    priv.nak_recovering = false;
    gobj_write_str_attr(gobj, "username", "");
    close_session(gobj);
    forget_address(gobj);
    priv.login_ui.set_busy(false);
    priv.login_ui.set_error(logout_warning(kw) || (() => t("logged out in another tab")));
    return 0;
}

/***************************************************************
 *  The toolbar: theme and language.
 ***************************************************************/
function ac_toggle_theme(gobj, event, kw, src)
{
    toggle_theme();
    update_theme_icon(gobj);
    return 0;
}

function ac_toggle_language(gobj, event, kw, src)
{
    switch_locale(current_locale() === "es" ? "en" : "es");
    /*  The shell translates the document and tells the views  */
    yui_shell_language_changed(gobj.priv.shell);
    return 0;
}

/***************************************************************
 *  {on}: the box of the Preferences page.
 ***************************************************************/
function ac_set_developer_tools(gobj, event, kw, src)
{
    keep_developer_tools(kw.on);
    apply_developer_tools(gobj);
    return 0;
}

/***************************************************************
 *  The developer window: opens, or closes when it is open.
 ***************************************************************/
function ac_open_devtools(gobj, event, kw, src)
{
    if(!close_dev_window()) {
        setup_dev(gobj, true);
    }
    return 0;
}

/***************************************************************
 *  The site map: every place of the application, as a tree.
 ***************************************************************/
function ac_open_sitemap(gobj, event, kw, src)
{
    yui_shell_show_route_map(gobj.priv.shell, {t: t});
    return 0;
}

/***************************************************************
 *  "About" (about.js): opens, or closes when it is open.
 ***************************************************************/
function ac_open_about(gobj, event, kw, src)
{
    const priv = gobj.priv;
    if(priv.about_modal) {
        priv.about_modal.close();
        return 0;
    }
    priv.about_modal = yui_shell_show_modal(priv.shell, build_about(gobj_read_attr(gobj, "username")), {
        dialog:        true,
        logical_class: "ABOUT",
        title:         "about",
        t:             t,
        on_close:      function() {
            priv.about_modal = null;
        }
    });
    return 0;
}




                    /***************************
                     *              FSM
                     ***************************/




/*---------------------------------------------*
 *          Global methods table
 *---------------------------------------------*/
const gmt = {
    mt_create:  mt_create,
    mt_start:   mt_start,
    mt_stop:    mt_stop,
    mt_destroy: mt_destroy
};

/***************************************************************
 *          Create the GClass
 ***************************************************************/
function create_gclass(gclass_name)
{
    if(__gclass__) {
        log_error(`GClass ALREADY created: ${gclass_name}`);
        return -1;
    }

    /*---------------------------------------------*
     *          States
     *---------------------------------------------*/
    const states = [
        ["ST_IDLE", [
            /*  login  */
            ["EV_LOGIN_ACCEPTED",   ac_login_accepted,  null],
            ["EV_LOGIN_REFRESHED",  ac_login_refreshed, null],
            ["EV_REFRESH_FAILED",   ac_refresh_failed,  null],
            ["EV_LOGIN_DENIED",     ac_login_denied,    null],
            ["EV_RESTORE_FAILED",   ac_restore_failed,  null],
            ["EV_LOGOUT_DONE",      ac_logout_done,     null],
            /*  link  */
            ["EV_ON_OPEN",          ac_on_open,         null],
            ["EV_ON_CLOSE",         ac_on_close,        null],
            ["EV_ON_OPEN_ERROR",    ac_on_open_error,   null],
            ["EV_ON_ID_NAK",        ac_on_id_nak,       null],
            ["EV_SESSION_REFUSED",  ac_session_refused, null],
            ["EV_LOGOUT_IN_ANOTHER_TAB", ac_logout_in_another_tab, null],
            /*  shell  */
            ["EV_LOGOUT",           ac_logout,          null],
            ["EV_TOGGLE_THEME",     ac_toggle_theme,    null],
            ["EV_TOGGLE_LANGUAGE",  ac_toggle_language, null],
            ["EV_SET_DEVELOPER_TOOLS", ac_set_developer_tools, null],
            ["EV_OPEN_DEVTOOLS",    ac_open_devtools,   null],
            ["EV_OPEN_SITEMAP",     ac_open_sitemap,    null],
            ["EV_OPEN_ABOUT",       ac_open_about,      null]
        ]]
    ];

    /*---------------------------------------------*
     *          Events
     *---------------------------------------------*/
    const event_types = [
        ["EV_LOGIN_ACCEPTED",   0],
        ["EV_LOGIN_REFRESHED",  0],
        ["EV_REFRESH_FAILED",   0],
        ["EV_LOGIN_DENIED",     0],
        ["EV_RESTORE_FAILED",   0],
        ["EV_LOGOUT_DONE",      0],
        ["EV_ON_OPEN",          0],
        ["EV_ON_CLOSE",         0],
        ["EV_ON_OPEN_ERROR",    0],
        ["EV_ON_ID_NAK",        0],
        ["EV_SESSION_REFUSED",  0],     /*  posted by ac_on_id_nak()  */
        ["EV_LOGOUT_IN_ANOTHER_TAB", 0],    /*  from the channel of the tabs  */
        ["EV_LOGOUT",           0],
        ["EV_TOGGLE_THEME",     0],
        ["EV_TOGGLE_LANGUAGE",  0],
        ["EV_SET_DEVELOPER_TOOLS", 0],  /*  from the Preferences page  */
        ["EV_OPEN_DEVTOOLS",    0],
        ["EV_OPEN_SITEMAP",     0],
        ["EV_OPEN_ABOUT",       0]
    ];

    __gclass__ = gclass_create(
        gclass_name,
        event_types,
        states,
        gmt,
        0,  // lmt
        attrs_table,
        PRIVATE_DATA,
        0,  // authz_table
        0,  // command_table
        0,  // s_user_trace_level
        0   // gclass_flag
    );

    if(!__gclass__) {
        return -1;
    }

    return 0;
}

/***************************************************************
 *          Register GClass
 ***************************************************************/
function register_c_app()
{
    return create_gclass(GCLASS_NAME);
}

export {register_c_app};
