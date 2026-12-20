import { createHmac, timingSafeEqual } from 'node:crypto';
import type { NextRequest } from 'next/server';

export const SESSION_COOKIE = 'findom-admin-session';
export const SESSION_SECONDS = 8 * 60 * 60;

function credentials() {
  const login = process.env.MANAGE_LOGIN;
  const password = process.env.MANAGE_PASSWORD;
  return login && password ? { login, password } : null;
}

function sign(expires: string) {
  const config = credentials();
  if (!config) return null;
  return createHmac('sha256', process.env.MANAGE_SESSION_SECRET || config.password)
    .update(JSON.stringify([config.login, config.password, expires]))
    .digest('hex');
}

export function createSession() {
  const expires = String(Math.floor(Date.now() / 1000) + SESSION_SECONDS);
  const signature = sign(expires);
  if (!signature) throw new Error('Admin access is not configured');
  return expires + '.' + signature;
}

export function validSession(token?: string) {
  if (!token || !/^\d{10,12}\.[a-f0-9]{64}$/.test(token)) return false;
  const [expires, signature] = token.split('.');
  const now = Math.floor(Date.now() / 1000);
  if (Number(expires) <= now || Number(expires) > now + SESSION_SECONDS) return false;
  const expected = sign(expires);
  return expected !== null && timingSafeEqual(Buffer.from(signature, 'hex'), Buffer.from(expected, 'hex'));
}

export function isAdmin(req: NextRequest) {
  return validSession(req.cookies.get(SESSION_COOKIE)?.value);
}

// SameSite=Strict also prevents session cookies on cross-site requests.
export function isSameOrigin(req: NextRequest) {
  const site = req.headers.get('sec-fetch-site');
  if (site && site !== 'same-origin' && site !== 'none') return false;
  const origin = req.headers.get('origin');
  return !origin || origin === new URL(req.url).origin;
}
