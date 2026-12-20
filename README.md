# ukfindom.ru — reconstructed latest version

## Run
```bash
npm install
npm run dev
```
Open http://localhost:3000

Admin: http://localhost:3000/manage
- Set your own login and strong password using the environment variables documented below.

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

## Журнал событий раскрытия информации

В `/manage` доступна вкладка «Журнал событий»: размещение, изменение названия/даты, прекращение доступа. В журнале сохраняются прежние и новые значения, идентификаторы документа и события, время начала и подтверждения операции (UTC, в интерфейсе — Москва). Excel (.xlsx) включает все записи, независимо от фильтра интерфейса.

Записи хранятся в том же приватном Yandex Object Storage в отдельном префиксе `disclosure-audit/v1/`, а не в файловой системе сайта. Удаление документа из `documents/` не удаляет его историю. Приложение не предоставляет API для редактирования или удаления журнала. Уникальные ID и отдельные объекты позволяют сохранять параллельные события без перезаписи общей таблицы.

**Перед вводом в эксплуатацию:**

- Убедитесь, что правила жизненного цикла бакета не удаляют объекты префикса `disclosure-audit/v1/` ранее пяти лет (проще всего исключить этот префикс из правил удаления). Само приложение не удаляет журнал по сроку. Настройте резервное копирование и ограничьте прямой доступ к бакету. Если необходима аппаратная/облачная неизменяемость, отдельно настройте поддерживаемую Yandex Cloud политику хранения аудита так, чтобы не блокировать удаление обычных документов.
- Выдайте сервисному аккаунту права на запись, чтение и перечисление объектов журнала. Не разрешайте публичный доступ к истории.
- Используйте сильные `MANAGE_LOGIN` и `MANAGE_PASSWORD`; желательно добавить `MANAGE_SESSION_SECRET` (случайная строка минимум 32 байта), общий для всех экземпляров приложения. Для production нужен HTTPS.
- После обновления нужно войти заново: вместо локального флага сессия теперь проверяется сервером (подписанная HttpOnly cookie на 8 часов).
- Проверьте в тестовом бакете полный цикл: разместить документ, изменить название и дату, удалить документ, открыть журнал, скачать Excel; проверить отсутствие доступа к журналу и изменению документов без авторизации.

Запись намерения производится до операции с документом, завершение — после её успешного подтверждения хранилищем. Между двумя операциями S3 нет общей транзакции: при сбое или прерывании процесса запись остаётся с пометкой «Требует проверки», не считается успешной и требует сверки с фактическим состоянием документа. Операции, выполненные напрямую в облаке вне API сайта, не фиксируются этим журналом; прежнюю историю до внедрения восстановить автоматически нельзя. Контролируйте прямой доступ и не изменяйте документы в обход сайта.

Проверки: `npm test`, `npx tsc --noEmit`, `npm run build`.
