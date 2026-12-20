import { NextRequest, NextResponse } from 'next/server';
import { createSession, isAdmin, isSameOrigin, SESSION_COOKIE, SESSION_SECONDS } from '@/lib/manage-auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const cookie = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'strict' as const,
  path: '/',
};

export async function GET(req: NextRequest) {
  return NextResponse.json({ ok: isAdmin(req) }, { headers: { 'Cache-Control': 'no-store' } });
}

export async function POST(req: NextRequest) {
  if (!isSameOrigin(req)) return NextResponse.json({ error: 'Запрос запрещён' }, { status: 403 });
  const { login, password } = await req.json().catch(() => ({}));
  const expectedLogin = process.env.MANAGE_LOGIN;
  const expectedPassword = process.env.MANAGE_PASSWORD;

  if (!expectedLogin || !expectedPassword) {
    return NextResponse.json({ error: 'Административный доступ не настроен' }, { status: 503 });
  }
  if (login === expectedLogin && password === expectedPassword) {
    const response = NextResponse.json({ ok: true });
    response.cookies.set(SESSION_COOKIE, createSession(), { ...cookie, maxAge: SESSION_SECONDS });
    return response;
  }
  return NextResponse.json({ error: 'Неверный логин или пароль' }, { status: 401 });
}

export async function DELETE(req: NextRequest) {
  if (!isSameOrigin(req)) return NextResponse.json({ error: 'Запрос запрещён' }, { status: 403 });
  const response = NextResponse.json({ ok: true });
  response.cookies.set(SESSION_COOKIE, '', { ...cookie, maxAge: 0 });
  return response;
}
