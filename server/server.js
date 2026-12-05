/* ============================================================
   Local server for WHO.DLE
   ============================================================

   Run it from the project folder:

       node server/server.js

   Then open http://localhost:8000/

   What it does:
   - Serves the plain HTML/CSS/JS files in this folder.
   - Handles POST /api/chat by calling server/job-bot.js.
   - Keeps the AI key on the server. The browser only sees replies.

   No npm packages. Node 18 or newer.
   ============================================================ */

'use strict';

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { chat, BotError } = require('./job-bot');
const { sendKeyError } = require('./minddo-key');

const PORT = Number(process.env.PORT) || 8000;
const ROOT = path.resolve(__dirname, '..');
const MAX_BODY_BYTES = 20_000;

// Hidden folders plus server-only code must never be served as files.
const BLOCKED_SEGMENTS = new Set([
    '.git', '.env', '.vercel', 'node_modules', 'api', 'server'
]);

const MIME = {
    '.html': 'text/html; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.js': 'text/javascript; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.svg': 'image/svg+xml',
    '.ico': 'image/x-icon',
    '.txt': 'text/plain; charset=utf-8',
    '.md': 'text/plain; charset=utf-8'
};

function sendJson(res, status, payload) {
    const body = JSON.stringify(payload);
    res.writeHead(status, {
        'Content-Type': 'application/json; charset=utf-8',
        'Content-Length': Buffer.byteLength(body),
        'Cache-Control': 'no-store'
    });
    res.end(body);
}

function readJsonBody(req) {
    return new Promise((resolve, reject) => {
        let size = 0;
        const chunks = [];
        req.on('data', (chunk) => {
            size += chunk.length;
            if (size > MAX_BODY_BYTES) {
                reject(new Error('Request body too large.'));
                req.destroy();
                return;
            }
            chunks.push(chunk);
        });
        req.on('end', () => {
            const raw = Buffer.concat(chunks).toString('utf8');
            if (!raw.trim()) return resolve({});
            try { resolve(JSON.parse(raw)); }
            catch { reject(new Error('The request body was not valid JSON.')); }
        });
        req.on('error', reject);
    });
}

async function handleChat(req, res) {
    let body;
    try {
        body = await readJsonBody(req);
    } catch (err) {
        return sendJson(res, 400, { error: err.message });
    }

    try {
        const result = await chat(body);
        return sendJson(res, 200, result);
    } catch (err) {
        if (err instanceof BotError) {
            console.error('[job-bot] ' + (err.fix || err.message));
            return sendJson(res, 502, { error: err.message });
        }
        if (err && err.name === 'KeygenError') {
            let status = 502;
            const fake = {
                status(code) { status = code; return this; },
                json(payload) { sendJson(res, status, payload); return this; }
            };
            return sendKeyError(fake, err);
        }
        console.error('[job-bot] unexpected failure: ' + (err && err.message ? err.message : 'unknown'));
        return sendJson(res, 500, { error: 'Job Bot had a problem. Try again in a minute.' });
    }
}

function serveFile(req, res, pathname) {
    let decoded;
    try { decoded = decodeURIComponent(pathname); }
    catch { return sendJson(res, 400, { error: 'Bad path.' }); }

    if (decoded === '/') decoded = '/index.html';

    const segments = decoded.split('/').filter(Boolean);
    if (segments.some((part) => part.startsWith('.') || BLOCKED_SEGMENTS.has(part.toLowerCase()))) {
        return sendJson(res, 404, { error: 'Not found.' });
    }

    const filePath = path.resolve(ROOT, '.' + decoded);
    if (filePath !== ROOT && !filePath.startsWith(ROOT + path.sep)) {
        return sendJson(res, 403, { error: 'Forbidden.' });
    }

    fs.stat(filePath, (err, stat) => {
        if (err || !stat.isFile()) {
            return sendJson(res, 404, { error: 'Not found.' });
        }
        const type = MIME[path.extname(filePath).toLowerCase()] || 'application/octet-stream';
        res.writeHead(200, {
            'Content-Type': type,
            'Content-Length': stat.size,
            'Cache-Control': 'no-cache'
        });
        if (req.method === 'HEAD') return res.end();
        fs.createReadStream(filePath).pipe(res);
    });
}

const server = http.createServer((req, res) => {
    const url = new URL(req.url || '/', 'http://localhost');
    const pathname = url.pathname;

    if (pathname === '/api/chat') {
        if (req.method !== 'POST') {
            res.setHeader('Allow', 'POST');
            return sendJson(res, 405, { error: 'Use POST.' });
        }
        return handleChat(req, res);
    }

    if (pathname === '/api/health') {
        return sendJson(res, 200, { ok: true });
    }

    if (req.method !== 'GET' && req.method !== 'HEAD') {
        res.setHeader('Allow', 'GET, HEAD');
        return sendJson(res, 405, { error: 'Use GET or HEAD.' });
    }

    return serveFile(req, res, pathname);
});

server.listen(PORT, () => {
    console.log('');
    console.log('  WHO.DLE is running.');
    console.log('  Open http://localhost:' + PORT + '/');
    console.log('  Press Ctrl+C to stop.');
    console.log('');
});

server.on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
        console.error('Port ' + PORT + ' is already in use. Set PORT to another number and try again.');
    } else {
        console.error('Server error: ' + err.message);
    }
    process.exitCode = 1;
});
