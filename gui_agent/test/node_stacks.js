/***********************************************************************
 *          node_stacks.js
 *
 *      The `command_stack` of an answer as a NODE can write it, for the
 *      wiring tests. The control center relays the `__md_iev__` of an
 *      agent as it is, so a node that the client asked something can
 *      answer with the keys of that request and a stack that is not a
 *      list of frames. Up to gui_agent 1.5.9 the panels read it with
 *      msg_iev_get_stack() + kw_get_str(), which logged an ERROR ("kw
 *      must be list or dict", "path MUST BE a json str") in every panel
 *      subscribed to the link, for every such answer.
 *
 *          const md = with_node_stack(req.kw.__md_iev__, s.stack);
 *
 *          Copyright (c) 2026, ArtGins.
 *          All Rights Reserved.
 ***********************************************************************/

/*  `stack: undefined` takes the stack away.  */
const NODE_STACKS = [
    {what: "no stack",                      stack: undefined},
    {what: "a text",                        stack: "command-agent"},
    {what: "a number",                      stack: 7},
    {what: "an empty list",                 stack: []},
    {what: "a frame that is null",          stack: [null]},
    {what: "a command that is not a text",  stack: [{command: 7, kw: {}}]}
];

/*  A copy of `md` with `stack` as its command_stack.  */
function with_node_stack(md, stack)
{
    const out = JSON.parse(JSON.stringify(md || {}));
    if(stack === undefined) {
        delete out.command_stack;
    } else {
        out.command_stack = stack;
    }
    return out;
}

export {NODE_STACKS, with_node_stack};
