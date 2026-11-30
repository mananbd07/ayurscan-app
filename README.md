# AyurScan — Hybrid AI Indian Food Scanner & Ayurvedic Body Guide

[![CI](https://github.com/mananbd07/ayurscan-app/actions/workflows/ci.yml/badge.svg)](https://github.com/mananbd07/ayurscan-app/actions/workflows/ci.yml)

**Live Production Storefront / App:** [https://mananbidawatka.xyz/ayurscan/](https://mananbidawatka.xyz/ayurscan/)

AyurScan is a full-stack serverless Progressive Web App (PWA) and Capacitor Android application built on **Cloudflare Workers**, **Hono**, **Cloudflare D1**, **Cloudflare R2**, **Google Gemini Vision**, and **React + Vite + Tailwind CSS**.

---

## Why It Exists

Generic Western calorie trackers consistently break down on real Indian meals (*thalis*):

- **Indian Portion Units:** Meals are served in *katoris*, *rotis*, *parathas*, and glasses rather than USDA-style gram weights or standardized barcodes.
- **Cooking-Style Variance:** Restaurant or *dhaba* preparations (`restaurant_ghee`) carry substantially higher lipid load, calories, and heating density than home-cooked equivalents (`home`).
- **Thermal & Digestive Context:** Traditional Indian nutrition (*Dravyaguna*) evaluates thermal potency (*Virya*: *Ushna* heating vs *Sheeta* cooling), *Dosha* impacts (*Vata*, *Pitta*, *Kapha*), seasonal context (*Ritucharya*), and food incompatibilities (*Viruddha Ahara*) alongside macros.

---

## Architecture

```text
+----------------------------------+
|  React 18 PWA + Workbox          |
|  Capacitor 8 Android Wrapper     |
+----------------+-----------------+
                 | HTTPS / CORS (credentials + SameSite=None on mobile)
                 v
+----------------------------------+
|  Cloudflare Workers Edge         |
|  - Subpath Proxy (/ayurscan/*)   |
|  - Hono Root API (/api/*)        |
+---+------------+-------------+---+
    |            |             |
    v            v             v
+--------+  +---------+  +--------------------+
| D1 SQL |  | R2      |  | Gemini 3.5 Flash   |
| 169    |  | Meal    |  | Vision + Hinglish  |
| Foods  |  | Photos  |  | Fallback           |
| 8 Rules|  | Bucket  |  | (with Smart Demo)  |
+--------+  +---------+  +--------------------+
```

---

## Core Engineering Highlights

- **Hybrid Vision + Deterministic Engine:** Gemini 3.5 Flash identifies dishes or packaged food labels into strict JSON (`src/lib/vision.ts`), then resolves items via multi-stage matching (exact/slug/Hindi -> alias -> longest word-boundary phrase -> token overlap) against a deterministic **169-food D1 catalog** and *Dravyaguna* rules engine (`src/lib/ayurveda.ts`) to prevent LLM nutritional hallucinations.
- **Dual-Window Avatar State Machine:** Separates short-term **48-hour** thermal/mood responses (*Virya* `heat_load_48h`, `thermal_aura`, `short_term_mood`, and `[0, 100]` clamped *Ojas*) from rolling **14–30 day** vitality and physique trends (`long_term_physique_index` clamped to `[-10, +10]` and `healthy_streak_days` in `src/lib/avatar.ts`).
- **Hinglish NLP Meal Parser:** Phrase-length-prioritized Hindi/English quantity (`ek`, `do`, `teen`, `chaar`, `aadha`, `dedh`, `dhai`) and cooking-style parser (`src/lib/voice.ts`) that strips extra-butter/ghee modifiers *after* cooking-style detection so `"do aloo paratha makkhan ke saath"` resolves to `Aloo Paratha` (qty `2`) rather than mis-routing to `Ghee Paratha`.
- **Edge Subpath Proxy & PWA Cache Isolation:** Custom Worker subpath prefix rewriting (`/ayurscan/*` -> root asset/API dispatch in `src/index.ts`) paired with Workbox cache versioning (`ayurscan-pwa-v10`) and `navigateFallbackDenylist` so the app runs cleanly under `/ayurscan/` with zero impact on the root portfolio domain.
- **Security & Testing:** Web Crypto **PBKDF2-SHA256** (`100,000` iterations, 16-byte random salt, constant-time hex comparison) with SHA-256 hashed session tokens (`src/lib/auth.ts`), Capacitor cross-origin `SameSite=None; Secure` session cookies, automated unit test suite (`npm test` using `node:test` + `tsx`), and GitHub Actions CI (`.github/workflows/ci.yml`).

---

## Quick Start & Local Development

### 1. Install Dependencies
```bash
npm install
npm --prefix client install
```

### 2. Configure Local Secrets & D1 Database
Copy `.dev.vars.example` to `.dev.vars` (gitignored) and optionally add your Gemini API key (without one, Vision and Voice run cleanly in Smart Demo Fallback mode):
```bash
cp .dev.vars.example .dev.vars
```
Apply D1 migrations and seed the curated food catalog locally:
```bash
npx wrangler d1 migrations apply ayurscan-db --local
npx wrangler d1 execute ayurscan-db --local --file=./seed.sql
```

### 3. Typecheck, Test & Build
```bash
npm run typecheck
npm test
npm run build
```

### 4. Run Local Cloudflare Worker Dev Server
```bash
npx wrangler dev
```
Open `http://localhost:8787` (or `http://localhost:8787/ayurscan/`) in your browser.

### 5. Capacitor Android Packaging
```bash
npm run cap:sync
npm run cap:android
```

---

## Disclaimer & License

*Disclaimer: AyurScan provides traditional Ayurvedic dietary awareness (Virya, Dosha balance, Ritucharya, and Viruddha Ahara) and estimated nutritional data for informational and educational purposes only. It is not medical advice, diagnosis, or treatment.*

© 2026 Manan Bidawatka — All Rights Reserved (Public portfolio source for technical evaluation).
