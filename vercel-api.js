import {emptyOrder, menu, processTurn} from './order.js';

const locales = ['en-IN', 'ml-IN', 'mixed'];
const maxTurns = 40;
const maxTokenLength = 100_000;
const sessionLifetime = 60 * 60 * 1000;

function validTurn(turn) {
  return turn && typeof turn.text === 'string' && turn.text.trim() &&
    turn.text.length <= 500 && (turn.locale === undefined || locales.includes(turn.locale));
}

// The simulated cart contains no privileged state. Replay validated turns so
// conversation context works across instances without a database or a secret.
function readSession(token, now) {
  if (!token) return [];
  if (typeof token !== 'string' || token.length > maxTokenLength ||
      !/^[A-Za-z0-9_-]+$/.test(token)) return null;
  try {
    const {updated, turns} = JSON.parse(Buffer.from(token, 'base64url').toString('utf8'));
    if (!Number.isFinite(updated) || updated > now || now - updated > sessionLifetime ||
        !Array.isArray(turns) || turns.length > maxTurns || !turns.every(validTurn)) return null;
    return turns;
  } catch {
    return null;
  }
}

export default function handler(req, res) {
  const send = (status, body) => {
    res.writeHead(status, {'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store'});
    res.end(JSON.stringify(body));
  };
  const url = new URL(req.url, 'http://localhost');
  const endpoint = req.query?.endpoint ?? url.searchParams.get('endpoint');
  const path = url.pathname === '/vercel-api.js' ? `/api/${endpoint}` : url.pathname;
  if (req.method === 'GET' && path === '/api/menu') return send(200, {items: menu});
  if (req.method !== 'POST' || path !== '/api/order') return send(404, {error: 'Route not found.'});
  if (!/^application\/json(?:\s*;|$)/i.test(req.headers['content-type'] ?? '')) {
    return send(415, {error: 'Use Content-Type: application/json.'});
  }
  let input;
  try {
    input = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
  } catch {
    return send(400, {error: 'Invalid JSON.'});
  }
  if (!validTurn(input) || (input.session_id !== undefined && typeof input.session_id !== 'string')) {
    return send(400, {error: 'Provide 1–500 characters of text and an optional supported locale and session ID.'});
  }
  const now = Date.now();
  const turns = readSession(input.session_id, now);
  if (!turns) return send(404, {error: 'Order session expired. Start a new order.'});
  if (turns.length === maxTurns) return send(409, {error: 'This order reached 40 turns. Start a new order.'});
  const state = turns.reduce((previous, turn) => processTurn(turn.text, previous, turn.locale).state, emptyOrder());
  const {text, locale} = input;
  const {order, message, language} = processTurn(text, state, locale);
  const session_id = Buffer.from(JSON.stringify({updated: now, turns: [...turns, {text, locale}]})).toString('base64url');
  return send(200, {session_id, order, message, language});
}
