/* ============================================================
   Server-only diagnostic: is the AI key working?
   ============================================================

   GET/POST /api/key-test

   Add ?models=1 to also list the model IDs the key can access.

   Calls getKey(), then checks the key against OpenAI's /v1/models
   endpoint. Returns ONLY status flags and model IDs - never the key
   or token. If OpenAI rejects the key, refreshes once via
   invalidateKey() and retries, then stops (no loop).

   Safe to leave deployed; delete this file when you're done testing.
   ============================================================ */

'use strict';

const { getKey, invalidateKey, sendKeyError } = require('../server/minddo-key');

async function checkOpenAI(key) {
    try {
        const response = await fetch('https://api.openai.com/v1/models', {
            headers: { Authorization: `Bearer ${key}` },
            signal: AbortSignal.timeout ? AbortSignal.timeout(10_000) : undefined
        });
        // Read only the model ids; never log the body or the key.
        let models = [];
        if (response.ok) {
            try {
                const body = await response.json();
                models = Array.isArray(body.data)
                    ? body.data.map((m) => m && m.id).filter(Boolean)
                    : [];
            } catch { /* no usable body - keep the status */ }
        } else {
            await response.arrayBuffer();
        }
        return { status: response.status, models };
    } catch {
        return { status: 0, models: [] }; // network failure
    }
}

module.exports = async (req, res) => {
    if (req.method !== 'GET' && req.method !== 'POST') {
        res.setHeader('Allow', 'GET, POST');
        return res.status(405).json({ error: 'Use GET or POST.' });
    }

    try {
        let key = await getKey();
        let check = await checkOpenAI(key);

        if (check.status === 401) {
            // OpenAI says the key is stale/invalid. One refresh, no retry loop.
            invalidateKey();
            key = await getKey();
            check = await checkOpenAI(key);
        }

        if (check.status === 0) {
            return res.status(502).json({
                ok: false,
                error: 'The AI provider could not be reached.',
                providerStatus: 0
            });
        }

        if (check.status !== 200) {
            return res.status(502).json({
                ok: false,
                error: 'The AI key was rejected by the AI provider.',
                providerStatus: check.status
            });
        }

        // Status (and optionally model ids). No key, no token, no raw body.
        const payload = {
            ok: true,
            keygen: 'ok',
            openai: 'ok',
            providerStatus: 200
        };
        if (req.query && req.query.models === '1') {
            payload.modelCount = check.models.length;
            payload.models = check.models;
        }
        return res.status(200).json(payload);
    } catch (err) {
        // error.message -> visitor, error.fix -> server log. No retry.
        sendKeyError(res, err);
    }
};
