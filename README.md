# Otherlife

> Somewhere, another version of you exists.

Otherlife is an AI-powered entertainment platform that gives people a fictional alternate version of their life. They pick a universe and answer a few questions, then get a cinematic character dossier they can share. A paid upgrade unlocks the full biography, a portrait, a timeline and more.

This repository is the **commercially testable MVP**:
- landing page
- four universes
- a profile form that takes under 60 seconds
- a free AI identity
- Stripe-paid premium dossier and portrait
- share cards
- email-based result recovery
- admin dashboard
- privacy controls

Every paid integration has a **free mock**, so you can develop and test without spending money.

---

## Quick start

```bash
cp .env.example .env.local      # works as-is: everything is mocked
npm install
npm run dev                     # http://localhost:3000
npm test                        # 39 tests, no network or paid APIs
```

In mock mode the whole journey works locally:
- landing → universe → profile → generation → free dossier
- "Unlock" → mock checkout → premium dossier with a placeholder SVG portrait → share card PNG

Recovery links appear on screen in dev, and the admin dashboard is at `/admin`. Set `ADMIN_PASSWORD` first; it uses HTTP basic auth with any username.

| Command | Purpose |
|---|---|
| `npm run dev` | Dev server (memory store persisted to `.data/db.json`) |
| `npm test` / `npm run test:watch` | Vitest suite |
| `npm run typecheck` / `npm run lint` | Static checks |
| `npm run build && npm start` | Production build |

---

## Architecture

```
Browser (Next.js App Router, React, Tailwind)  ──►  Route handlers (/api/*)  ──►  Service layer (src/lib/services)
                                                                                     │
               ┌──────────────────────────────┬──────────────────────────────┬───────┴──────────────┐
         Repository                     NarrativeProvider               ImageProvider          PaymentProvider
   memory  │  supabase               mock │ anthropic (Claude)        mock │ fal.ai            mock │ stripe
```

- **Providers are swappable by env var**: `DATA_STORE`, `AI_PROVIDER` (or per tier, `AI_PROVIDER_FREE` / `AI_PROVIDER_PREMIUM`), `IMAGE_PROVIDER`, `PAYMENTS_PROVIDER`. Each one is a small interface in `src/lib/{store,ai,images,payments}`, so adding OpenAI, Replicate or Paddle means writing one class.
- **The server is the only trusted actor.**
  - The browser never sees a raw database row. `toLifeView()` decides what each viewer may see.
  - Premium content is served only when `premium_status = ready` and the viewer is the owner.
  - `ready` is reached only after a verified payment.
- **Identity without friction.**
  - The first generation creates an anonymous user and sets a signed, http-only cookie (`ol_uid`).
  - Adding an email sends a magic link that ties the lives to that address so they can be recovered on any device.
  - It merges lives only when the link was requested from the same browser, which blocks login-CSRF.
  - Supabase Auth can replace this later if you add passwords or social login.
- **Cost control.**
  - The free tier makes one short structured call at `effort: low`.
  - Premium narrative and portrait generation run only after payment.
  - Defences in front of the free tier:
    - a daily USD budget (`AI_DAILY_BUDGET_USD`) on free generations; past it, and whenever the AI call fails, free lives come from the template engine instead, so visitors always get a result
    - a per-user daily cap
    - per-IP rate limits
    - a honeypot field
    - optional Cloudflare Turnstile
  - Every generation is logged with tokens and estimated cost in `generation_logs`.
- **Interactive simulation (phase three)** is already scaffolded:
  - `life_events` table
  - `alternate_lives.current_state`
  - an `initialScenario` in every premium dossier
  - the `/life/[id]/play` route

### Key files

| Path | What |
|---|---|
| `src/lib/universes.ts` | Universe catalogue: world rules, narrative and image style, mock pools |
| `src/lib/schemas.ts` | Zod schemas for user input, AI structured output and stricter app-level validation |
| `src/lib/ai/prompts.ts` | System prompt and prompt builders (user data is fenced as data) |
| `src/lib/ai/anthropic.ts` | Claude provider (structured outputs, refusal handling, server-side fallbacks) |
| `src/lib/services/lives.ts` | Free generation, premium generation, view model |
| `src/lib/payments/fulfill.ts` | Idempotent payment fulfilment |
| `src/lib/store/*` | Repository interface, memory and Supabase implementations |
| `supabase/migrations/0001_initial.sql` | Schema, RLS, atomic SQL helpers, storage buckets |
| `src/proxy.ts` | Basic auth for `/admin` |

### Pages

| Route | Purpose |
|---|---|
| `/` | Cinematic landing page, examples, pricing |
| `/universes` | Choose a world (hidden universes come from the admin panel) |
| `/create` | Profile form, with an optional consented photo |
| `/generate` | Immersive loading experience |
| `/life/[id]` | Owner's dossier: free, unlock flow, premium generation, sharing |
| `/share/[id]` | Public share page with OG image (viral entry point) |
| `/checkout` | `?life=&product=` → redirects to Stripe Checkout |
| `/checkout/mock` | Development stand-in for Stripe |
| `/dashboard` | My lives, credits, save-by-email, delete my data |
| `/recover` | Request a magic link |
| `/life/[id]/play` | Phase-three teaser (interactive lives) |
| `/admin` | Stats, revenue, AI costs, universe toggles, recent purchases and generations |

### API contracts

All endpoints return `{ error: { message, code } }` on failure. All POSTs reject cross-origin requests.

| Method & path | Body → Response | Auth |
|---|---|---|
| `POST /api/lives` | `{ universeId, profile: {firstName, ageRange, interests[], personality[], occupation?, ambition?, motivation?}, photo?: dataURL, photoConsent?, turnstileToken? }` → `201 { id }` | creates anonymous user if needed |
| `GET /api/lives/:id` | → `LifeView` | owner |
| `POST /api/lives/:id/premium` | → `LifeView` (runs generation; idempotent; `402` if unpaid) | owner |
| `POST /api/checkout` | `{ lifeId, product: "premium"\|"multiverse", useCredit? }` → `{ url }` | owner |
| `POST /api/checkout/confirm` | `{ sessionId }` → `{ status }` (verifies with Stripe) | owner |
| `POST /api/stripe/webhook` | Stripe event → `{ received }` | Stripe signature |
| `POST /api/account/email` | `{ email }` → `{ ok, message }` (sends magic link) | — |
| `GET /api/account/verify?token=` | sets cookie → redirect `/dashboard` | signed token, 30 min |
| `POST /api/account/delete` | → `{ ok }` | owner |
| `GET /api/card/:id[?format=story][&download=1]` | PNG share card (free content only) | public |
| `GET /api/cron/cleanup` | → `{ deletedPhotos }` | `Bearer CRON_SECRET` |
| `POST /api/admin/universes` | `{ id, active }` | admin basic auth |

### AI response schema

The free identity (`FreeIdentitySchema`) has:
- `characterName`, `characterTitle`, `year`, `location`, `occupation`, `socialPosition`
- `shortBiography`
- `traits[3–6]`
- `motto`
- `pivotalDecision`

The premium dossier (`PremiumDossierSchema`) has:
- `fullBiography[]`, `personality`, `strengths[]`, `flaws[]`, `motivations[]`
- `relationships[{name, role, description}]`
- `timeline[{age, year, title, description}]`
- `definingDecisions[{title, description, consequence}]`
- `internalConflict`, `lifePhilosophy`, `philosophicalReflection`
- `imagePrompt`
- `initialScenario{situation, choices[]}`

Claude is constrained to the loose `*AiSchema` shape through structured outputs. The stricter schema then checks lengths and counts before anything is saved. Invalid output is logged and the user sees a friendly retry message.

---

## Environment variables

See `.env.example`. The important ones are:

| Variable | Default | Notes |
|---|---|---|
| `NEXT_PUBLIC_APP_URL` | `http://localhost:3000` | Used for Stripe redirects and magic links |
| `SESSION_SECRET` | dev fallback | **Required in production** (`openssl rand -base64 48`) |
| `DATA_STORE` | `memory` | `supabase` in production (memory refuses to run in prod) |
| `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` | | Server-only; never expose the service key |
| `AI_PROVIDER` | `mock` | `anthropic` + `ANTHROPIC_API_KEY`; sets both tiers |
| `AI_PROVIDER_FREE` / `AI_PROVIDER_PREMIUM` | inherit `AI_PROVIDER` | Per-tier override. `FREE=mock`, `PREMIUM=anthropic` = AI is only paid for after a sale |
| `ANTHROPIC_MODEL_FREE` | `claude-haiku-5-5` | Model for free identities (about US$0.001 each) |
| `ANTHROPIC_MODEL_PREMIUM` | `claude-opus-5-5` | Model for paid dossiers |
| `IMAGE_PROVIDER` | `mock` | `fal` + `FAL_KEY` (+ optional `FAL_REFERENCE_MODEL` for photo-referenced portraits) |
| `PAYMENTS_PROVIDER` | `mock` | `stripe` + `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` |
| `RESEND_API_KEY`, `EMAIL_FROM` | | Magic-link email; links are shown on screen in dev without it |
| `NEXT_PUBLIC_POSTHOG_KEY` | | Funnel analytics (`track()` no-ops without it) |
| `TURNSTILE_SECRET_KEY` | | Optional bot check on free generation |
| `ADMIN_PASSWORD` | | Enables `/admin` |
| `CRON_SECRET` | | Protects the photo-retention cleanup job |
| `AI_DAILY_BUDGET_USD` | `20` | Hard daily cap on free-tier AI spend |

## Database

1. Create a Supabase project.
2. Run `supabase/migrations/0001_initial.sql`, then `0002_service_role_grants.sql`, then `0003_profile_questions.sql`, either in the SQL editor or with `supabase db push`. They create:
   - tables: `users`, `user_profiles`, `universes`, `alternate_lives`, `life_events`, `purchases`, `generation_logs`
   - RLS on every table, with **no** anon policies, so only the server's service role can touch data
   - atomic RPCs: `consume_credit`, `add_credits`, `merge_users`, `sum_generation_cost`
   - storage buckets: `photos` (private) and `portraits` (public, with unguessable paths)
3. Set `DATA_STORE=supabase` and the two Supabase variables.

## Stripe

1. Use test keys first. Prices are defined in `src/lib/payments/products.ts`: Premium is A$9.99 and the Multiverse Pack is A$19.99 (five unlocks). Checkout sends them inline, so you don't need to create products in the dashboard.
2. Run the webhook locally with `stripe listen --forward-to localhost:3000/api/stripe/webhook` and put the printed `whsec_…` into `STRIPE_WEBHOOK_SECRET`.
3. In production, add an endpoint for these events:
   - `checkout.session.completed`
   - `checkout.session.async_payment_succeeded`
   - `checkout.session.async_payment_failed`
   - `checkout.session.expired`
4. Fulfilment is idempotent. A unique `provider_session_id` plus a pending→paid compare-and-set means duplicate webhooks and the success-page confirmation can't grant access twice. The amount and currency are re-checked against the stored purchase.

## Testing

`npm test` runs four suites, with no network and no paid APIs:
- **schemas**: input sanitisation, photo consent, and AI output validation for every universe
- **lives**: free and premium generation, payment authorisation, concurrency (one generation per life), failure and retry, photo deletion, owner isolation, budget cap, moderation
- **payments**: idempotent fulfilment under concurrency, amount mismatch, atomic credits, Stripe webhook signature verification (forged, missing, valid, replayed, unpaid)
- **security**: signed cookies and tokens, rate limiting, prompt fencing, injection screening, magic-link merge and login-CSRF protection

## Deployment (Vercel + Supabase + Cloudflare)

1. Push to GitHub and import into Vercel.
2. Set the environment variables above: `DATA_STORE=supabase`, `AI_PROVIDER=anthropic`, `IMAGE_PROVIDER=fal`, `PAYMENTS_PROVIDER=stripe`, and a strong `SESSION_SECRET`.
3. `vercel.json` schedules the daily photo-cleanup cron. Set `CRON_SECRET`; Vercel sends it automatically.
4. Premium generation can take 30–120 s with real models. The route sets `maxDuration = 300`, so use a plan that allows it.
5. Put Cloudflare in front for DDoS protection and bot management. The in-memory rate limiter is per instance; for multi-region scale, move it to Upstash Redis or Cloudflare rate-limiting rules.
6. Before launch:
   - review `/privacy` and `/terms` with a lawyer (they are templates)
   - switch Stripe to live keys
   - verify your Resend sending domain

---

## Business roadmap

**Phase 1 — MVP (this repo).** Validate that people pay for personalised alternate lives.

**Phase 2 — Commercial validation (2–4 weeks).**
- Post 3–5 short-form videos a day using the hooks in the brief ("I asked AI who I'd have been in Ancient Rome…"). Each video should end on the share card.
- Watch the funnel in PostHog:
  - `universe_selected` → `questionnaire_completed` → `life_generated` → `checkout_started` → `premium_ready` → `share_clicked`
- Watch unit economics in `/admin`:
  - AI cost per free user vs revenue per visitor
- A/B test price (A$4.99 / 9.99 / 14.99) and the free-tier model and effort level.
- Add universes by appending to `src/lib/universes.ts`; no migration is needed.

**Phase 3 — Interactive lives.** Use the existing `life_events` table and `current_state`:
- the AI proposes consequences and state changes
- deterministic code validates them and applies them
- end with a legacy report

**Phase 4 — Ecosystem.**
- voice narration (ElevenLabs)
- video trailers
- creator universes
- couples and friends packs
- gifting
- native apps if demand is there

Otherlife is entertainment. Its output is fiction, not prediction, assessment or science.
