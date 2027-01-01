/***********************************************************************
 *          deploy.js
 *
 *      Where the page finds its backend: on its OWN origin, always.
 *
 *          https://<host>/          this page (static files)
 *          https://<host>/auth/...  the auth BFF (C_AUTH_BFF)
 *          wss://<host>/ws          the yuno doccenter
 *
 *      So one build serves any deployment, with nothing of it in the
 *      code: no name, no port. The web server in front sends each path to
 *      its yuno (the doc page of doccenter has the vhost), the cookie of
 *      the session is of one host, and the policy of the page (CSP) lets
 *      it talk to its own origin and to nobody else.
 *
 *      In development (`npm run dev`) the same paths are proxied by Vite:
 *      see vite.config.js.
 *
 *          Copyright (c) 2027, ArtGins.
 *          All Rights Reserved.
 ***********************************************************************/


/***************************************************************
 *  {host, yuno_url, bff_url} of this page.
 ***************************************************************/
function deploy_info()
{
    const where = (typeof window !== "undefined" && window.location && window.location.host) ?
        window.location : {protocol: "http:", host: "localhost", hostname: "localhost"};
    const secure = where.protocol === "https:";

    return {
        host:     where.hostname,
        yuno_url: `${secure ? "wss" : "ws"}://${where.host}/ws`,
        bff_url:  `${where.protocol}//${where.host}`
    };
}

export {deploy_info};
