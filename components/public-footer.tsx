import Image from 'next/image';
import Link from 'next/link';
import { company } from '@/lib/site-data';

export function PublicFooter() {
  const phoneHref = `tel:${company.phone.replace(/[^+\d]/g, '')}`;

  return (
    <footer className="site-footer">
      <div className="footer-main">
        <div className="container-site footer-compact">
          <div className="footer-brand">
            <Link href="/" className="brand brand-logo-only" aria-label="Финдом — главная">
              <Image
                src="/images/findom-logo.png"
                alt="Финдом — управляющая компания"
                width={260}
                height={87}
                className="brand-wordmark footer-wordmark"
              />
            </Link>
          </div>

          <nav className="footer-nav" aria-label="Навигация в подвале">
            <Link href="/disclosure">Раскрытие информации</Link>
            <Link href="/funds">ПИФы</Link>
            <Link href="/appeals">Обращения</Link>
            <Link href="/contacts">Контакты</Link>
          </nav>

          <div className="footer-contact">
            <a href={phoneHref}>{company.phone}</a>
            <a href={`mailto:${company.email}`}>{company.email}</a>
          </div>
        </div>
      </div>
      <div className="footer-bottom">
        <div className="container-site">© Финдом, 2025.</div>
      </div>
    </footer>
  );
}
