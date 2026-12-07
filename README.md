# Comment → DM

Когато някой напише ключова дума под твой пост в Instagram или Facebook, приложението му праща лично съобщение с линк към файл. В TikTok отговаря с публичен коментар, защото TikTok не дава API за лични съобщения.

Работи на Vercel. Правилата, файловете и историята управляваш от админ панел на `/admin`.

## Как работи

1. Meta праща webhook до `/api/webhooks/meta` при всеки нов коментар.
2. Приложението проверява подписа на заявката, връща отговор веднага и обработва коментара след това.
3. Търси активно правило за тази мрежа и този пост. Правило за конкретен пост има предимство пред правило за всички постове.
4. Записва коментара в базата. Ако Meta прати същия коментар втори път, той не се обработва пак.
5. Ако човекът вече е получил файла по същото правило, приложението не го праща отново.
6. Праща лично съобщение (Private Reply) и, ако си го задал, публичен отговор под коментара.

За TikTok GitHub Actions вика `/api/cron/tiktok` на всеки 10 минути. Той чете коментарите под последните 10 видеа и отговаря публично на тези, които съвпадат.

## Настройка

### 1. Vercel

1. Качи папката в GitHub и я импортирай във Vercel.
2. В проекта отвори Storage и добави **Neon** (Postgres). Vercel сам слага `DATABASE_URL`.
3. Добави **Blob** store. Vercel сам слага `BLOB_READ_WRITE_TOKEN`.
4. В Settings → Environment Variables добави останалите променливи от `.env.example`:
   - `ADMIN_PASSWORD`: паролата за панела.
   - `SESSION_SECRET` и `CRON_SECRET`: дълги случайни низове (например от `openssl rand -hex 32`).
   - `META_VERIFY_TOKEN`: произволен низ, който после ще въведеш и в Meta.
5. Deploy. Отвори `https://твоят-домейн/admin`, влез и натисни „Създай таблиците“.

### 2. Meta (Instagram + Facebook)

Изисквания: Instagram профилът е Business или Creator и е свързан с Facebook страница, на която си администратор.

1. На [developers.facebook.com](https://developers.facebook.com) създай приложение от тип **Business**.
2. Добави продуктите **Webhooks**, **Messenger** и **Instagram** (Instagram API with Facebook Login).
3. От App settings → Basic копирай App Secret в `META_APP_SECRET`.
4. Вземи дълготраен Page Access Token с правата `pages_messaging`, `pages_manage_metadata`, `pages_read_engagement`, `pages_manage_engagement`, `instagram_basic`, `instagram_manage_comments`, `instagram_manage_messages`. Най-лесно става през Graph API Explorer: генерираш user token, сменяш го с дълготраен и от `/me/accounts` взимаш токена на страницата. Сложи го в `META_PAGE_ACCESS_TOKEN`, а ID-то на страницата в `META_PAGE_ID`.
5. ID на Instagram профила: `GET /{page-id}?fields=instagram_business_account`. Сложи го в `META_IG_USER_ID`.
6. Webhooks:
   - Callback URL: `https://твоят-домейн/api/webhooks/meta`
   - Verify token: стойността на `META_VERIFY_TOKEN`
   - За обект **Page** абонирай полето `feed`.
   - За обект **Instagram** абонирай полето `comments`.
7. Свържи страницата с приложението:
   `POST /{page-id}/subscribed_apps?subscribed_fields=feed&access_token={page-token}`
8. В Instagram приложението на телефона: Settings → Messages and story replies → Message controls → включи **Allow access to messages** (разрешава на свързани инструменти да пращат съобщения).

Докато приложението е в режим Development, то обработва само коментари от теб и от хората, добавени като тестери в App Roles. Така можеш да го тестваш веднага.

### 3. App Review (задължително за реални хора)

За да работи за всички, поискай в App Review **Advanced Access** за изброените права и мини Business Verification. Meta иска кратко видео как работи приложението и обяснение за какво ползваш всяко право. Обикновено отнема от няколко дни до няколко седмици.

### 4. TikTok (по желание)

Трябва ти бизнес профил в TikTok и достъп до TikTok Business API (Accounts API) с права за видеа и коментари. Сложи `TIKTOK_ACCESS_TOKEN` и `TIKTOK_BUSINESS_ID`. Без тях cron задачата не прави нищо.

Провери в документацията на TikTok имената на полетата в `src/lib/tiktok.ts`, преди да го пуснеш. TikTok често променя този API, а аз не можах да го тествам с реален профил.

Проверката на всеки 10 минути я пуска GitHub Actions (`.github/workflows/tiktok-cron.yml`), а не Vercel. Така остава безплатна: Vercel пуска cron по-често от веднъж на ден само на плана Pro. В GitHub repo-то отвори Settings → Secrets and variables → Actions и добави два секрета:

- `APP_URL`: адресът на приложението, например `https://my-app.vercel.app` (без `/` накрая).
- `CRON_SECRET`: същата стойност като във Vercel.

GitHub понякога пуска задачата с няколко минути закъснение. GitHub таксува всяко пускане като поне 1 минута:

- **Публично repo:** минутите са неограничени, така че 10 минути е наред. Тайните ключове стоят в Secrets, не в кода, затова е безопасно. Ако обаче в repo-то няма промени 60 дни, GitHub спира графика, докато не го пуснеш отново от таба Actions.
- **Частно repo:** имаш 2000 безплатни минути на месец, а на всеки 10 минути излизат около 4300. Смени графика в workflow файла на `*/30 * * * *` (около 1450 минути).

## Правила в панела

- **Ключови думи**: една или повече, разделени със запетая. Главните букви, препинателните знаци и емоджитата нямат значение. „Съдържа“ търси цяла дума: „файл“ хваща „Искам файл!“, но не и „файлове“.
- **ID на пост**: празно означава всички постове. ID на пост в Instagram ще видиш в историята след първия коментар или през Graph API.
- **Лично съобщение**: `{name}` се заменя с името, `{link}` с линка към файла. Ако не сложиш `{link}`, линкът отива в края.
- **Файл**: качваш файл до 4 MB или поставяш линк към по-голям.

## Ограничения на Meta

- Private Reply е едно съобщение на коментар и важи до 7 дни след коментара.
- Пращаш линк, не прикачен файл.
- Ако човекът ти отговори, имаш 24 часа да му пишеш свободно от Inbox.

## Локална разработка

```powershell
npm install
npm test
npm run dev
```

За да тестваш webhook-а локално, ти трябва публичен адрес към твоя компютър, например `ngrok http 3000`.
