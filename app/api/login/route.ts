import { NextRequest, NextResponse } from 'next/server';

export async function POST(req: NextRequest) {
  const { login, password } = await req.json();

  const expectedLogin = process.env.MANAGE_LOGIN;
  const expectedPassword = process.env.MANAGE_PASSWORD;

  if (!expectedLogin || !expectedPassword) {
    console.error('Missing MANAGE_LOGIN or MANAGE_PASSWORD environment variables');
    return NextResponse.json(
      { error: 'Административный доступ не настроен' },
      { status: 503 }
    );
  }

  if (login === expectedLogin && password === expectedPassword) {
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json(
    { error: 'Неверный логин или пароль' },
    { status: 401 }
  );
}
