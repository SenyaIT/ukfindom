import { PageHero } from '@/components/page-hero';
import { company, paymentDetails } from '@/lib/site-data';

const mainRows = [
  ['Полное фирменное наименование', company.legalName],
  ['Сокращённое наименование', company.shortLegalName],
  ['Предшествующие наименования', company.previousNames],
  ['Номер и дата выдачи лицензии УК', company.license],
  ['ОГРН', company.ogrn],
  ['Место нахождения (адрес)', company.address],
  ['Номер телефона', company.phone],
  ['Адрес сайта', company.website],
  ['Эл.почта', company.email],
] as const;

const recipientRows = [
  ['Наименование', paymentDetails.recipient.name],
  ['ИНН', paymentDetails.recipient.inn],
  ['КПП', paymentDetails.recipient.kpp],
  ['ОГРН', paymentDetails.recipient.ogrn],
  ['Расчётный счёт', paymentDetails.recipient.account],
] as const;

const bankRows = [
  ['Наименование', paymentDetails.bank.name],
  ['БИК', paymentDetails.bank.bik],
  ['Корсчёт', paymentDetails.bank.correspondentAccount],
  ['ИНН', paymentDetails.bank.inn],
  ['КПП', paymentDetails.bank.kpp],
  ['Дата открытия', paymentDetails.bank.openedAt],
] as const;

export default function ContactsPage() {
  return (
    <>
      <PageHero title="Контакты" />
      <section className="content-section contacts-company-section">
        <div className="container-site contacts-company-wrap">
          <p className="contacts-kicker">Реквизиты управляющей компании</p>

          <div className="contacts-detail-table" aria-label="Реквизиты управляющей компании">
            {mainRows.map(([label, value]) => (
              <div key={label} className="contacts-detail-row">
                <span>{label}</span>
                {label === 'Номер телефона' ? (
                  <a href={`tel:${company.phone.replace(/[^+\d]/g, '')}`}>{value}</a>
                ) : label === 'Эл.почта' ? (
                  <a href={`mailto:${company.email}`}>{value}</a>
                ) : label === 'Адрес сайта' ? (
                  <a href={company.website} target="_blank" rel="noreferrer">{value}</a>
                ) : (
                  <strong>{value}</strong>
                )}
              </div>
            ))}
          </div>

          <div className="contacts-payment-block">
            <div className="contacts-payment-title">{paymentDetails.title}</div>
            <div className="contacts-payment-grid">
              <div className="contacts-payment-card">
                <h2>{paymentDetails.recipient.title}</h2>
                <div className="contacts-mini-table">
                  {recipientRows.map(([label, value]) => (
                    <div key={label} className="contacts-mini-row">
                      <span>{label}</span>
                      <strong>{value}</strong>
                    </div>
                  ))}
                </div>
              </div>

              <div className="contacts-payment-card">
                <h2>{paymentDetails.bank.title}</h2>
                <div className="contacts-mini-table">
                  {bankRows.map(([label, value]) => (
                    <div key={label} className="contacts-mini-row">
                      <span>{label}</span>
                      <strong>{value}</strong>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
