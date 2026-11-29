# ukfindom.ru — reconstructed latest version

## Run
```bash
npm install
npm run dev
```
Open http://localhost:3000

Admin: http://localhost:3000/manage
- login: `admin`
- password: `1234`

## Included latest adjustments
- Next.js + TypeScript + Tailwind CSS
- management-company design following the agreed fdom.su structure/style
- two-level header and footer structure
- top header: address, phone, email
- Main, Disclosure, ПИФы, Обращения, Контакты
- three static cards on Main and ПИФы only: Доверительное управление, Депозитарное обслуживание, Брокерское обслуживание
- service cards do not link to separate pages
- recovered finance image on Main
- full approved company and bank requisites on Contacts
- “Руководство” and separate “Управляющая” page removed
- separate `/manage` area
- Appeals form sends email through SMTP

## Yandex Object Storage documents
Uploaded PDF/DOC/DOCX files no longer use `public/uploads` or `data/documents.json`.

`/manage` now:
1. uploads documents directly to Yandex Object Storage;
2. lists documents directly from the bucket;
3. deletes documents from the bucket.

The public “Раскрытие информации” page lists the same bucket objects and downloads them through the server, so the bucket can remain private.

No PostgreSQL/database is required for this version. The entered display title and original file name are saved as S3 object metadata in Yandex Object Storage.

Add these values to `.env.local`:

```env
YC_S3_ENDPOINT=https://storage.yandexcloud.net
YC_S3_REGION=ru-central1
YC_S3_BUCKET=ukfindom-test-documents
YC_S3_ACCESS_KEY=YOUR_STATIC_ACCESS_KEY_ID
YC_S3_SECRET_KEY=YOUR_SECRET_ACCESS_KEY
```

For production, replace only these environment values with the company's Yandex Cloud bucket and service-account keys. No application logic needs to change.

## Email form
The `/appeals` form sends through SMTP. Add the Gmail/company SMTP variables shown in `.env.local.example`.

For Gmail testing use an App Password, not your normal Google password.


## Manage login
Set `MANAGE_LOGIN` and `MANAGE_PASSWORD` in `.env.local` for local development and in Vercel Environment Variables for Preview/Production.
