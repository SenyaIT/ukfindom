import { NextResponse } from 'next/server';
import nodemailer from 'nodemailer';

export const runtime = 'nodejs';

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function clean(value: unknown) {
  return typeof value === 'string' ? value.trim() : '';
}

function escapeHtml(value: string) {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}

export async function POST(request: Request) {
  try {
    const body = await request.json();

    const name = clean(body.name);
    const phone = clean(body.phone);
    const email = clean(body.email);
    const message = clean(body.message);
    const consent = body.consent === true;

    if (!name || !phone || !email || !message || !consent) {
      return NextResponse.json(
        { error: 'Пожалуйста, заполните все обязательные поля.' },
        { status: 400 }
      );
    }

    if (!emailPattern.test(email)) {
      return NextResponse.json(
        { error: 'Укажите корректный адрес электронной почты.' },
        { status: 400 }
      );
    }

    if (name.length > 150 || phone.length > 80 || email.length > 254 || message.length > 10000) {
      return NextResponse.json(
        { error: 'Одно из полей содержит слишком много символов.' },
        { status: 400 }
      );
    }

    const host = process.env.SMTP_HOST;
    const port = Number(process.env.SMTP_PORT || '587');
    const user = process.env.SMTP_USER;
    const password = process.env.SMTP_PASSWORD;
    const mailFrom = process.env.MAIL_FROM || user;
    const mailTo = process.env.MAIL_TO;

    if (!host || !user || !password || !mailFrom || !mailTo || !Number.isFinite(port)) {
      console.error('Mail environment variables are not configured.');
      return NextResponse.json(
        { error: 'Отправка писем временно недоступна.' },
        { status: 500 }
      );
    }

    const transporter = nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      auth: {
        user,
        pass: password,
      },
    });

    const safeName = escapeHtml(name);
    const safePhone = escapeHtml(phone);
    const safeEmail = escapeHtml(email);
    const safeMessage = escapeHtml(message).replaceAll('\n', '<br>');

    await transporter.sendMail({
      from: `Сайт Финдом <${mailFrom}>`,
      to: mailTo,
      replyTo: email,
      subject: `Новое обращение с сайта — ${name}`,
      text: [
        'Новое обращение с сайта ukfindom.ru',
        '',
        `Имя: ${name}`,
        `Телефон: ${phone}`,
        `Email: ${email}`,
        '',
        'Обращение:',
        message,
      ].join('\n'),
      html: `
        <h2>Новое обращение с сайта ukfindom.ru</h2>
        <p><strong>Имя:</strong> ${safeName}</p>
        <p><strong>Телефон:</strong> ${safePhone}</p>
        <p><strong>Email:</strong> ${safeEmail}</p>
        <p><strong>Обращение:</strong></p>
        <p>${safeMessage}</p>
      `,
    });

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error('Appeal mail error:', error);
    return NextResponse.json(
      { error: 'Не удалось отправить обращение. Попробуйте ещё раз.' },
      { status: 500 }
    );
  }
}
