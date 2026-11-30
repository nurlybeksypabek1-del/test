# Запуск JUDGEsim: GitHub → Supabase → Vercel → домен

Нужны 4 бесплатных аккаунта: GitHub, Supabase, Vercel, Anthropic. Домен покупается отдельно.

## 1. GitHub

1. github.com → New repository → имя `judgesim` → **Private**. Если репозиторий публичный, по аккаунту видно, кто разработчик.
2. В папке проекта на компьютере:
   ```bash
   git init
   git add .
   git commit -m "JUDGEsim 1.0"
   git branch -M main
   git remote add origin https://github.com/ТВОЙ_ЛОГИН/judgesim.git
   git push -u origin main
   ```
   В архиве git уже настроен, первый коммит готов: достаточно `git remote add …` и `git push`.

## 2. Supabase (база, аккаунты, файлы)

1. supabase.com → New project. Регион — ближайший к пользователям (например, Frankfurt).
2. SQL Editor → New query → вставить весь `supabase/migrations/0001_init.sql` → Run.
3. Ещё один запрос → `supabase/seed.sql` → Run. Это примерные эксперты, их можно не добавлять.
4. Project Settings → API: скопировать **Project URL** и **anon / publishable key**.
5. Authentication → URL Configuration:
   - Site URL: `https://твой-домен.com` (пока домена нет — адрес от Vercel);
   - Redirect URLs: `https://твой-домен.com/auth/callback` и `http://localhost:3000/auth/callback`.
6. До запуска: Authentication → Emails → SMTP. Встроенная почта Supabase отправляет всего несколько писем в час. Подойдёт Resend или любой SMTP.

## 3. Ключ ИИ

console.anthropic.com → API Keys → Create key → пополнить баланс. Ключ **никогда** не кладётся в код и в GitHub, только в переменные Vercel.

## 4. Vercel (хостинг)

1. vercel.com → Add New → Project → Import репозитория `judgesim`.
2. Environment Variables — добавить всё из `.env.example`:
   - `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` — из шага 2;
   - `ANTHROPIC_API_KEY` — из шага 3;
   - `NEXT_PUBLIC_SITE_URL` — адрес сайта;
   - контакты: `NEXT_PUBLIC_CONTACT_EMAIL`, `NEXT_PUBLIC_EXPERTS_EMAIL`, `NEXT_PUBLIC_PRIVACY_EMAIL`, `NEXT_PUBLIC_TELEGRAM_URL` и т.д. Пустые не показываются на сайте.
3. Deploy. Через пару минут сайт откроется на `judgesim-xxx.vercel.app`.

## 5. Домен

1. Купить домен: у любого регистратора или прямо в Vercel (Settings → Domains → Buy).
2. Vercel → проект → Settings → Domains → добавить `твой-домен.com` и `www.твой-домен.com`.
3. Если домен куплен не в Vercel: у регистратора создать DNS-записи, которые покажет Vercel (обычно A-запись для корня и CNAME для www). Включить WHOIS privacy, чтобы не светить имя владельца.
4. Поменять `NEXT_PUBLIC_SITE_URL` в Vercel и Site URL в Supabase на новый домен → Redeploy. HTTPS Vercel включит сам.

## 6. Сделать себя админом

Зарегистрироваться на сайте, затем в Supabase → SQL Editor:
```sql
update public.profiles set role = 'admin'
where id = (select id from auth.users where email = 'твоя@почта.com');
```
После этого открыть `/admin`.

## 7. Подключить эксперта или судью

1. Эксперт регистрируется на сайте.
2. `/admin` → Experts → профиль → заполнить био и контакты, на которые эксперт дал согласие (email, сайт, LinkedIn, Telegram, Instagram) → **Link account** с его email → галочка **Published**.
3. Вопросы команд эксперт видит на `/expert`.

## Важно

- `NEXT_PUBLIC_*` переменные вшиваются в сайт при сборке: поменял — нажми Redeploy.
- Каждый сезон обновляй `src/lib/criteria.ts` по новому Competition Manual.
- Тексты Privacy и Terms перед запуском лучше показать юристу.
