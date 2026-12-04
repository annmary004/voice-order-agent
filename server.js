import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {randomUUID} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {emptyOrder, menu, processTurn} from './order.js';

const sessions = new Map();
const locales = ['en-IN', 'ml-IN', 'mixed'];
const lifetime = 60 * 60 * 1000;
const files = {
  '/': ['index.html', 'text/html'],
  '/style.css': ['style.css', 'text/css'],
  '/app.js': ['app.js', 'text/javascript']
};
const send = (res, status, body) => {
  res.writeHead(status, {'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store'});
  res.end(JSON.stringify(body));
};

async function readJSON(req) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size <= 8192) chunks.push(chunk);
  }
  if (size > 8192) throw new Error('Request body exceeds 8 KB.');
  return JSON.parse(Buffer.concat(chunks).toString('utf8'));
}

export function createApp() {
  return createServer(async (req, res) => {
    try {
      const path = new URL(req.url, 'http://localhost').pathname;
      if (req.method === 'GET' && Object.hasOwn(files, path)) {
        const [name, type] = files[path];
        const content = await readFile(new URL(name, import.meta.url));
        res.writeHead(200, {'Content-Type': type + '; charset=utf-8'});
        return res.end(content);
      }
      if (req.method === 'GET' && path === '/api/menu') return send(res, 200, {items: menu});
      if (req.method !== 'POST' || path !== '/api/order') return send(res, 404, {error: 'Route not found.'});
      if (!/^application\/json(?:\s*;|$)/i.test(req.headers['content-type'] ?? '')) {
        return send(res, 415, {error: 'Use Content-Type: application/json.'});
      }
      let input;
      try {
        input = await readJSON(req);
      } catch (error) {
        return send(res, 400, {error: error instanceof SyntaxError ? 'Invalid JSON.' : error.message});
      }
      if (!input || typeof input.text !== 'string' || !input.text.trim() || input.text.length > 500 ||
          (input.locale !== undefined && !locales.includes(input.locale)) ||
          (input.session_id !== undefined && typeof input.session_id !== 'string')) {
        return send(res, 400, {error: 'Provide 1–500 characters of text and an optional supported locale and session ID.'});
      }
      const now = Date.now();
      for (const [id, session] of sessions) {
        if (now - session.updated > lifetime) sessions.delete(id);
      }
      if (input.session_id && !sessions.has(input.session_id)) {
        return send(res, 404, {error: 'Order session expired. Start a new order.'});
      }
      if (!input.session_id && sessions.size >= 1000) {
        return send(res, 503, {error: 'Too many active orders. Try again later.'});
      }
      const id = input.session_id || randomUUID();
      const {state, ...result} = processTurn(input.text, sessions.get(id)?.state ?? emptyOrder(), input.locale);
      sessions.set(id, {state, updated: now});
      return send(res, 200, {session_id: id, ...result});
    } catch (error) {
      console.error(error);
      if (!res.headersSent) send(res, 500, {error: 'Order service unavailable. Please try again.'});
    }
  });
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const port = Number(process.env.PORT || 3000);
  createApp().listen(port, '127.0.0.1', () => console.log(`Voice Order Agent running at http://127.0.0.1:${port}`));
}
