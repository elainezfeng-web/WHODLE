/* ============================================================
   Vercel endpoint: POST /api/chat
   ============================================================

   The browser talks only to this endpoint. It never sees the AI
   key or the keygen token: job-bot.js asks minddo-key.js for a key
   on the server, uses it once, and returns a short, sanitized reply.

   Request body: { mode, recap, question, history }
   Response:     { reply, crisis, sources } or { error }
   ============================================================ */

'use strict';

const { chat, BotError } = require('../server/job-bot');
const { sendKeyError } = require('../server/minddo-key');

module.exports = async (req, res) => {
    if (req.method !== 'POST') {
        res.setHeader('Allow', 'POST');
        return res.status(405).json({ error: 'Use POST.' });
    }

    try {
        let body = req.body;
        if (typeof body === 'string') {
            try { body = JSON.parse(body); }
            catch { return res.status(400).json({ error: 'The request body was not valid JSON.' }); }
        }
        if (!body || typeof body !== 'object') {
            return res.status(400).json({ error: 'The request body was empty.' });
        }

        const result = await chat(body);
        return res.status(200).json(result);
    } catch (err) {
        if (err instanceof BotError) {
            // err.fix is for the server log only; the browser gets err.message.
            console.error('[job-bot] ' + (err.fix || err.message));
            return res.status(502).json({ error: err.message });
        }
        if (err && err.name === 'KeygenError') {
            // sendKeyError logs the fix and sends only the safe message.
            return sendKeyError(res, err);
        }
        console.error('[job-bot] unexpected failure: ' + (err && err.message ? err.message : 'unknown'));
        return res.status(500).json({ error: 'Job Bot had a problem. Try again in a minute.' });
    }
};

// Allow the AI call enough time on Vercel. The key fetch plus OpenAI call
// can take longer than the default function limit on a slow connection.
module.exports.config = { maxDuration: 30 };
