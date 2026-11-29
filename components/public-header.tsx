'use client';

import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { BriefcaseBusiness, Mail, MapPin, Menu, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { company } from '@/lib/site-data';

const nav = [
  ['/disclosure', 'Раскрытие информации'],
  ['/funds', 'ПИФы'],
  ['/appeals', 'Обращения граждан'],
  ['/contacts', 'Контакты'],
] as const;

export function PublicHeader() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  return (
    <header className="site-header">
      <div className="topbar">
        <div className="container-site topbar-inner">
          <div className="topbar-left">
            <a href={`mailto:${company.email}`}><Mail size={14}/>{company.email}</a>
            <span><MapPin size={14}/>{company.shortAddress}</span>
          </div>
          <a
            className="topbar-vacancies"
            href="https://perm.hh.ru/search/vacancy?employer_id=5459166&from=employerPage&hhtmFrom=employer"
            target="_blank"
            rel="noreferrer"
          >
            <BriefcaseBusiness size={14}/>Вакансии
          </a>
        </div>
      </div>

      <div className="mainbar">
        <div className="container-site mainbar-inner">
          <Link href="/" className="brand brand-logo-only" onClick={() => setOpen(false)} aria-label="Финдом — главная">
            <Image
              src="/images/findom-logo.png"
              alt="Финдом — управляющая компания"
              width={260}
              height={87}
              className="brand-wordmark"
              priority
            />
          </Link>

          <nav className="desktop-nav" aria-label="Основная навигация">
            {nav.map(([href, label]) => (
              <Link key={href} href={href} className={pathname === href ? 'active' : ''}>{label}</Link>
            ))}
          </nav>

          <button
            className="menu-button"
            aria-label={open ? 'Закрыть меню' : 'Открыть меню'}
            aria-expanded={open}
            onClick={() => setOpen(v => !v)}
          >
            {open ? <X size={24}/> : <Menu size={24}/>}
          </button>
        </div>
      </div>

      {open && (
        <nav className="mobile-nav" aria-label="Мобильная навигация">
          <div className="container-site mobile-nav-inner">
            {nav.map(([href, label]) => (
              <Link key={href} href={href} className={pathname === href ? 'active' : ''}>{label}</Link>
            ))}
            <div className="mobile-nav-contact">
              <a href={`mailto:${company.email}`}>{company.email}</a>
              <span>{company.shortAddress}</span>
              <a
                href="https://perm.hh.ru/search/vacancy?employer_id=5459166&from=employerPage&hhtmFrom=employer"
                target="_blank"
                rel="noreferrer"
              >
                Вакансии
              </a>
            </div>
          </div>
        </nav>
      )}
    </header>
  );
}
