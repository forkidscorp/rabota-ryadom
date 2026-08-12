# Работа рядом — MVP HR-воронки

Полноценное web-приложение для сценария `источник → лендинг → анкета → Lead → qualification → серверный redirect → Pampadu → conversion`. Публичная анкета размещается на GitHub Pages, а защищённая серверная часть хранит заявки и формирует партнёрские ссылки.

## Стек

- Next.js 16 (App Router), React 19, TypeScript
- Tailwind CSS
- Cloudflare D1 (SQLite) для постоянного хранения в production
- Zod для входных данных
- Vitest (unit + integration), Playwright (E2E)

Правила qualification, маршрутизация офферов и URL builder отделены от слоя хранения, поэтому их можно повторно использовать при будущем переходе на PostgreSQL.

## Локальный запуск

Требуется Node.js 20+.

```bash
npm install
cp .env.example .env
npm run dev
```

Откройте [http://localhost:3000](http://localhost:3000). Админ-панель: [http://localhost:3000/admin](http://localhost:3000/admin).

Локальная D1-база и default Offer инициализируются при первом обращении. Для изменения схемы выполните `npm run db:generate` и сохраните новую миграцию из `drizzle/`.

## Переменные окружения

| Переменная | Назначение |
|---|---|
| `APP_BASE_URL` | Публичный origin приложения, локально `http://localhost:3000` |
| `PUBLIC_SITE_ORIGIN` | Origin публичной анкеты на GitHub Pages, без пути репозитория |
| `ADMIN_PASSWORD` | Пароль входа в `/admin`; не попадает во frontend |
| `SESSION_SECRET` | Длинная случайная строка для подписи HTTP-only cookie |
| `APP_ENCRYPTION_KEY` | Длинный случайный ключ для AES-шифрования телефона и HMAC дедупликации |
| `PAMPADU_POSTBACK_SECRET` | Secret, которым защищён Pampadu postback |
| `LEGAL_NAME`, `LEGAL_INN`, `LEGAL_EMAIL`, `LEGAL_PHONE` | Реальные реквизиты оператора для `/privacy` и `/consent` |
| `DEFAULT_OFFER_PAMPADU_URL` | Base tracking URL, который seed запишет в default Offer |

В production обязательны HTTPS, сильные уникальные значения `ADMIN_PASSWORD`, `SESSION_SECRET`, `APP_ENCRYPTION_KEY`, `PAMPADU_POSTBACK_SECRET` и заполненные юридические реквизиты. Не меняйте `APP_ENCRYPTION_KEY` после появления лидов без процедуры ротации — старые телефоны перестанут расшифровываться и изменится dedup hash.

## Оффер и Pampadu

Есть два способа задать ссылку:

1. до seed — указать `DEFAULT_OFFER_PAMPADU_URL`;
2. после запуска — открыть `/admin/offers`, развернуть оффер и вставить `Pampadu Base URL`.

URL может уже содержать query parameters — они сохраняются. При каждом переходе сервер добавляет:

- `sub1` — source;
- `sub2` — внешний ID вакансии;
- `sub3` — город;
- `sub4` — UUID лида;
- `sub5` — транспорт.

Имя и телефон не передаются. `sub4` используется для обратного сопоставления conversion с Lead.

### Postback

Endpoint принимает `GET` и `POST`:

```text
https://your-domain.ru/api/postback/pampadu
```

Передайте secret query-параметром `secret` либо заголовком `x-postback-secret`. Поддерживаются параметры `lead_id`, `status`, `conversion_id`, `offer_id`, `offer_name`, `payout`; любые дополнительные параметры сохраняются в `rawPayload`. В `lead_id` настройте возврат того значения, которое Pampadu получил в `sub4`.

Точные названия макросов задаются в кабинете Pampadu: приложение намеренно не предполагает их названия. Статусы нормализуются в `pending`, `check`, `approved`, `declined`, `unknown`. Повтор одного conversion обновляет существующую запись и не создаёт дубль.

Пример проверки:

```text
GET /api/postback/pampadu?secret=YOUR_SECRET&lead_id=LEAD_UUID&conversion_id=conv-42&status=approved&payout=2500
```

## Ссылка для HH

```text
https://forkidscorp.github.io/rabota-ryadom/?source=hh&vacancy=133648891&city=novosibirsk&utm_campaign=driver_1
```

Поддерживаются `source`, `vacancy`, `city`, `utm_source`, `utm_medium`, `utm_campaign`, `utm_content`, `utm_term`. Без `source` сохраняется `direct`. Город можно передать slug из `src/config/cities.ts` или его русским названием.

## Админ-панель

1. Заполните `ADMIN_PASSWORD` и `SESSION_SECRET`.
2. Откройте `/admin` и введите пароль.
3. На главной доступны KPI, воронка, срезы по vacancy/source, фильтры и поиск лидов.
4. В карточке лида видны acquisition, timeline, conversions и payout.
5. В `/admin/offers` создаются и редактируются офферы, включая режим `automatic`/`manual`.

В manual mode администратор задаёт `manualRedirectUrl` в карточке лида. Страница кандидата `/status/[publicId]` проверяет готовность каждые 5 секунд и показывает CTA только после настройки. Внешняя ссылка всё равно не отдается frontend — CTA ведёт через `/go/[publicId]`.

## Команды проверки

```bash
npm run lint
npm test
npm run build
npx playwright install chromium  # один раз
npm run test:e2e
npm run test:e2e:pages
```

E2E использует локальную D1-среду и не открывает внешний Pampadu URL — тест проверяет внутренний `/go/[UUID]` и статус созданного Lead.

## Основные директории

- `db/schema.ts`, `drizzle/` — D1-схема и production-миграции
- `src/app/apply` — landing и анкета
- `src/app/go/[publicId]` — tracking redirect
- `src/app/api/postback/pampadu` — conversion postback
- `src/app/admin` — защищённая аналитика, лиды и офферы
- `src/services` — qualification, offer routing, lead creation, URL builder, postback
- `github-pages` — публичная статическая анкета и юридические страницы
- `tests`, `e2e`, `e2e-pages` — unit/integration и Playwright

## Ограничения MVP

Rate limit хранится в памяти одного Worker; при высоком трафике его следует заменить на распределённый managed rate limiter. Перед production юрист должен проверить тексты политики/согласия и реальные реквизиты оператора.
