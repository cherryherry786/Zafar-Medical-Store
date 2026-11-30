# Zafar Medical Store

Online pharmacy web application and **Zafar Assistant** AI support chatbot with English (LTR) + Urdu (RTL) storefront, dual ordering (website checkout & WhatsApp), prescription upload & pharmacist review, and a complete Admin panel.

## Features
- **25 Storefront, Account & Admin Screens** matching the Pharmacy Green (`#12805C`) design system.
- **Bilingual EN / اردو** switcher with automatic RTL layout mirroring (`Noto Nastaliq Urdu`) on customer screens (Admin stays English/LTR).
- **Dual Ordering**: Website checkout (`cod`, `jazzcash`, `easypaisa`, `bank_transfer`) and pre-filled WhatsApp orders (`wa.me`).
- **Prescription Flow**: Direct upload or checkout prescription attachments with pharmacist review queue and order approval gate.
- **Zafar Assistant Chatbot**: Production Cloudflare Worker (`/worker/*` + `wrangler.jsonc`) powered by Workers AI + AI Gateway, deterministic emergency/dosage safety layers, optional Turnstile session gating, and read-only Supabase view queries.

## Environment Variables & Deployment (02_TRD.md Section 13)

Deployment targets a **Cloudflare Worker with static assets** deployed from GitHub with **Workers Builds**:
- **Build command**: `npm run build`
- **Deploy command**: `npx wrangler deploy`

> **Note on `server.ts`**: `server.ts` is strictly the **AI Studio preview server** (it uses `@google/genai` with Gemini for `/api/chat` inside the AI Studio container) and is **not deployed** to Cloudflare.

### 1. Build Variables (Workers Builds)
Set in Cloudflare Workers Builds build settings (and `.env` locally if needed):
- `VITE_SUPABASE_URL` — Supabase project URL.
- `VITE_SUPABASE_ANON_KEY` — Supabase public anon key.
- `VITE_SITE_URL` — Canonical site URL (used for auth redirects and SEO links).
- `VITE_TURNSTILE_SITE_KEY` — Optional Cloudflare Turnstile public site key.
- `NODE_VERSION` — Node.js version for Workers Builds (e.g. `22`).

> In production builds (`npm run build`), demo mode is disabled. If `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` are omitted from a production build, the app displays **"This store is not configured yet"** and never loads `src/dev/*`.

### 2. Worker Runtime Vars (`wrangler.jsonc` `vars`)
Non-secret runtime variables defined in `wrangler.jsonc`:
- `SUPABASE_URL` — Supabase project URL.
- `AI_GATEWAY_ID` — Cloudflare AI Gateway ID (default `zafar-medical-chat`).
- `CHAT_MODEL` — Primary Workers AI model (default `@cf/zai-org/glm-4.7-flash`).
- `CHAT_MODEL_FALLBACK` — Fallback Workers AI model (default `@cf/google/gemma-4-26b-a4b-it`).
- `AI_COLLECT_LOGS` — `"true"` or `"false"` for AI Gateway request logging (default `"false"`).
- `PHARMACIST_WHATSAPP` — Pharmacist WhatsApp number override for handoff links (optional).

### 3. Worker Runtime Secrets
Set via `npx wrangler secret put <NAME>` (and in `.dev.vars` for local `wrangler dev`; copy `.dev.vars.example`):
- `SUPABASE_ANON_KEY` — Supabase public anon key used by the Worker for read-only view queries (`v_chat_products`, `v_chat_categories`, `v_chat_store_info`).
- `TURNSTILE_SECRET_KEY` — Cloudflare Turnstile secret key (optional; enables `/api/chat/session` challenge).
- `CHAT_SESSION_SECRET` — Random 32+ character HMAC secret used to sign 30-minute Turnstile chat session tokens.

## Local Development

### AI Studio Preview Server (`server.ts`)
```bash
npm install
npm run dev
```
Runs `server.ts` on `http://localhost:3000`, serving Vite middlewares and the local Gemini-backed `/api/chat` preview endpoint. When `import.meta.env.DEV` is true and `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY` are not set, a development-only `localStorage` dataset (`src/dev/sampleData.ts`) is loaded dynamically (`usman@example.com` and `admin@zafar.pk`).

### Local Cloudflare Worker Development
- Copy `.dev.vars.example` to `.dev.vars` and fill in your values.
- Terminal 1: `npx wrangler dev` (runs the Worker on `http://localhost:8787`).
- Terminal 2: `npm run dev` (or build with `npm run build` and test directly against `http://localhost:8787`).

## Testing & Verification
```bash
npx --yes tsx --test src/lib/storeLogic.test.ts
npm run typecheck
npm run build
```

Verify a deployed or local Worker with:
```bash
./scripts/smoke-test.sh https://your-worker.workers.dev
```

## Admin Catalog & Database Views

- **Read-only Views**: Storefront queries use `v_shop_products`, chatbot Worker queries use `v_chat_products` / `v_chat_categories` / `v_chat_store_info`, and Admin inventory/dashboard queries use `v_admin_products` (exposing `category_name_en`, `primary_image_url`, `is_low_stock`, and `is_near_expiry`).
- **Product Images**: Products support zero or more images stored in the `product-images` bucket under `{product_id}/...` using client-generated UUIDs. Uploads are validated client-side for JPEG, PNG, or WebP up to 5 MB.
- **Slugs & Order Limits**: New products derive URL slugs from the name (falling back to `product-<6 chars>` for non-Latin names and `-2`, `-3`, ... on slug collisions), while edits preserve the existing slug. `max_qty_per_order` defaults to `20` and is capped at `100`.

