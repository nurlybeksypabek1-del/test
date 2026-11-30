# JUDGEsim

An independent, privacy-focused AI platform that prepares FIRST Tech Challenge teams for judging interviews.

**Practice locally. Learn globally.**

## What it does

| Area | What teams get |
|---|---|
| Portfolio analyzer | Upload the Engineering Portfolio (PDF). The AI reviews it like a judge: scores by area, strengths, gaps, fixes, likely questions, award fit, 15-page check. |
| Judging simulation | Structured interview (5:00 presentation + 5 questions) or pit interview (2 questions). Live speech-to-text, AI judge that adapts questions to the portfolio and to what the team said, questions read aloud, optional camera with opt-in still-frame feedback. |
| Feedback report | Overall practice score, radar by category, pace, filler words, answer length, strengths, fixes, practice questions, full transcript, progress over time. |
| Assistant | Chat coach that knows the team's portfolio review and latest session. |
| Experts | Public expert profiles with optional contact details (email, website, LinkedIn, Telegram, Instagram). Teams send private questions, optionally anonymous, and choose what to attach. Experts answer from their own inbox. |
| Admin | Anonymous totals, expert profile editor, account linking for experts, contact-form inbox. No access to team materials. |
| Contact | Contact page and footer driven by env vars; contact form and "Become an expert" application stored for admins. |

## Privacy model

* Every team table is protected by Postgres row-level security: a team can read only its own rows.
* Experts can read only questions addressed to them. Anonymous questions carry no team name.
* Admins get anonymous totals through a security-definer function and never read team rows.
* Portfolios are in a private storage bucket, one folder per account.
* Video is never recorded. Camera still frames are sent to the AI only when the team opts in, and are not stored.
* Teams can delete their account and all data themselves.

The rules live in `supabase/migrations/0001_init.sql` and were tested against Postgres with several simulated users (team A vs team B, expert, admin, anonymous).

## Stack

* Next.js 15 (App Router, Server Actions), React 19, TypeScript
* Supabase: Auth, Postgres with RLS, Storage
* Anthropic Claude API for the AI judge (`claude-sonnet-5-5`, fast questions on `claude-haiku-5-5`)
* Hosting: Vercel (any Node host works)

## Run locally

```bash
npm install
cp .env.example .env.local   # fill in Supabase URL/key and ANTHROPIC_API_KEY
npm run dev                  # http://localhost:3000
```

Without `ANTHROPIC_API_KEY` the app still works: questions come from a standard bank and reports are estimates from timing and word counts.

## Deploy

1. **Supabase**: create a project → SQL Editor → run `supabase/migrations/0001_init.sql`, then `supabase/seed.sql` (example experts, optional).
   Authentication → URL Configuration: Site URL = your domain, add `https://your-domain.com/auth/callback` and `http://localhost:3000/auth/callback` to Redirect URLs.
   Before launch, set up custom SMTP (Authentication → Emails) so confirmation emails are not rate-limited.
2. **Make yourself admin** (after signing up once on the site):
   ```sql
   update public.profiles set role = 'admin'
   where id = (select id from auth.users where email = 'you@example.com');
   ```
3. **Vercel**: Add New → Project → import the GitHub repo → add every variable from `.env.example` → Deploy.
4. **Domain**: Vercel project → Settings → Domains → add `your-domain.com` and `www.your-domain.com`, then create the DNS records Vercel shows at your registrar. Update `NEXT_PUBLIC_SITE_URL` and the Supabase Site URL to the domain and redeploy.

`NEXT_PUBLIC_*` values are built into the pages: after changing them in Vercel, redeploy.

## Experts

1. The expert signs up on the site with their email.
2. Admin → Experts → open or add the profile → fill in bio, focus and the contacts the expert agreed to publish → **Link account** with their email → tick **Published**.
3. The expert now sees `/expert`, their private inbox.

Seed profiles are marked "Example". Replace or delete them before announcing the platform.

## Each season

Update `src/lib/criteria.ts` (award list, time limits, page limit) from the current FIRST Tech Challenge Competition Manual and Judging Question Bank.

## Project map

```
src/app/(app)/        team area: dashboard, portfolio, simulate, reports, assistant, account
src/app/experts/      public expert list and profiles with contacts and the private question form
src/app/expert/       expert inbox
src/app/admin/        admin panel
src/app/api/          portfolio analysis, judge questions, reports, assistant (streaming)
src/app/actions.ts    server actions (team, questions, contact, admin, account deletion)
src/lib/              Supabase clients, AI client, prompts, criteria, site config
supabase/             database schema with RLS, storage buckets, seed data
```

Not affiliated with or endorsed by FIRST®. FIRST® and FIRST® Tech Challenge are trademarks of FIRST.
