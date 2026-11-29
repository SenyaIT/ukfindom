'use client';

import { FormEvent, useState } from 'react';
import { PageHero } from '@/components/page-hero';

type Status = 'idle' | 'sending' | 'success' | 'error';

export default function AppealsPage() {
  const [status, setStatus] = useState<Status>('idle');
  const [errorMessage, setErrorMessage] = useState('');

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatus('sending');
    setErrorMessage('');

    const form = event.currentTarget;
    const formData = new FormData(form);

    const payload = {
      name: String(formData.get('name') ?? '').trim(),
      phone: String(formData.get('phone') ?? '').trim(),
      email: String(formData.get('email') ?? '').trim(),
      message: String(formData.get('message') ?? '').trim(),
      consent: formData.get('consent') === 'on',
    };

    try {
      const response = await fetch('/api/appeals', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await response.json().catch(() => null);

      if (!response.ok) {
        throw new Error(data?.error || 'Не удалось отправить обращение. Попробуйте ещё раз.');
      }

      form.reset();
      setStatus('success');
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : 'Не удалось отправить обращение. Попробуйте ещё раз.'
      );
      setStatus('error');
    }
  }

  return (
    <>
      <PageHero title="Обращения граждан" />
      <section className="content-section appeal-section appeal-form-only">
      <div className="container-site narrow-content">
          <form className="appeal-form" onSubmit={handleSubmit}>
            <label>
              <span>Ваше имя*</span>
              <input name="name" required autoComplete="name" disabled={status === 'sending'} />
            </label>
            <label>
              <span>Телефон*</span>
              <input name="phone" type="tel" required autoComplete="tel" disabled={status === 'sending'} />
            </label>
            <label>
              <span>Email*</span>
              <input name="email" type="email" required autoComplete="email" disabled={status === 'sending'} />
            </label>
            <label>
              <span>Текст обращения*</span>
              <textarea name="message" required rows={6} disabled={status === 'sending'} />
            </label>
            <label className="appeal-consent">
              <input name="consent" required type="checkbox" disabled={status === 'sending'} />
              <span>
                Я согласен на передачу и обработку своих персональных данных в соответствии с политикой обработки персональных данных.
              </span>
            </label>
            <button type="submit" disabled={status === 'sending'}>
              {status === 'sending' ? 'Отправка...' : 'Отправить'}
            </button>

            {status === 'success' && (
              <p className="appeal-notice" role="status">
                Ваше обращение успешно отправлено.
              </p>
            )}
            {status === 'error' && (
              <p className="appeal-notice appeal-error" role="alert">
                {errorMessage}
              </p>
            )}
          </form>
      </div>
      </section>
    </>
  );
}
