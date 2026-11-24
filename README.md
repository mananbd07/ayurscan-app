# AyurScan — Holistic Ayurvedic Food & Body Guide

AyurScan is a mobile-first Progressive Web App (PWA) and Capacitor-ready mobile application that provides instant nutritional and Ayurvedic *Dravyaguna* analysis of Indian meals.

Powered by **Cloudflare Workers**, **Hono**, **Cloudflare D1**, **Cloudflare R2**, **Google Gemini Vision AI**, and **React + Vite + Tailwind CSS**.

---

## 🌿 Core Capabilities

1. **63+ Curated Indian Foods Engine:** Realistic ICMR-NIN nutrition combined with traditional Ayurvedic *Virya* (thermal nature), *Dosha* (Vata/Pitta/Kapha) impacts, and practical kitchen *Anupana* balancing remedies.
2. **Deterministic Viruddha Ahara Clash Detection:** Prevents toxic food clashes (*Ama*) based on Charaka Samhita rules (e.g. Curd at Night, Milk with Citrus/Fish/Salt, Banana with Dairy, Cold Drinks with Fried Food).
3. **Hybrid Indian Food Vision AI:** Live AI meal scanner using Google Gemini Flash, with a smart offline/demo fallback mode when no API key is configured.
4. **Hinglish & English Voice Meal Logger:** Speech-to-text parser matching Indian dish names and quantity words (*ek*, *do*, *teen*, *aadha*, *dedh*) with auto-detection of extra ghee/butter.
5. **Parametric 60-FPS SVG Animated AI Avatar:** State-machine avatar reflecting 48-hour thermal heat accumulation (*Ushna* vs *Sheeta* aura), *Ojas* vitality score (0–100), and rolling 14–30 day body physique shifts.
6. **Seasonal (*Ritucharya*) Context:** Automatic calculation of the 6 Indian seasons (*Shishira*, *Vasanta*, *Grishma*, *Varsha*, *Sharad*, *Hemanta*) with real-time weather integration.
7. **Installable PWA & Capacitor Native Wrapper:** Install directly to homescreen as a standalone PWA or build native Android/iOS packages with zero UI changes.

---

## 🏗️ Architecture

```text
E:\Big_Project\Ayurveda App\
├── src/
│   ├── index.ts              # Root Hono app (all API routes registered directly on app)
│   ├── types.ts              # Shared Cloudflare bindings & domain types
│   ├── lib/
│   │   ├── ayurveda.ts       # Deterministic nutrition, Virya, Doshas & Viruddha Ahara
│   │   ├── vision.ts         # Hybrid Gemini Flash Vision & D1 food matcher
│   │   ├── auth.ts           # Web Crypto PBKDF2-SHA256 & 30-day session cookies
│   │   ├── avatar.ts         # Dual-window avatar state machine & Ojas calculator
│   │   ├── ritu.ts           # Indian 6-season Ritucharya & weather engine
│   │   └── voice.ts          # Hinglish & English quantity/dish parser
│   └── handlers/
│       ├── foods.ts          # /api/health, /api/foods, /api/analyze-plate-rules
│       ├── scanner.ts        # /api/scan-food, /api/meals
│       ├── auth.ts           # /api/auth/signup, /api/auth/login, /api/profile/prakriti
│       └── dashboard.ts      # /api/voice-log, /api/dashboard/today
├── client/                   # Mobile-first React + Vite + Tailwind + PWA frontend
│   └── src/                  # App shell, TopHeader, BottomNav, AyurAvatar, FoodScanner, etc.
├── migrations/               # D1 SQL migrations (0001 schema, 0002 personalization)
├── seed.sql                  # 63 Indian foods + 8 Viruddha Ahara rules
└── capacitor.config.ts       # Capacitor native packaging configuration
```

---

## 🚀 Quick Local Setup

### 1. Install Dependencies
```bash
npm install
npm --prefix client install
```

### 2. Apply Local D1 Database Migrations & Seed
```bash
npx wrangler d1 migrations apply ayurscan-db --local
npx wrangler d1 execute ayurscan-db --local --file=./seed.sql
```

### 3. Build & Run Dev Server
```bash
npm run build
npm run dev
```
Open **`http://localhost:8787`** in your browser.

---

## 🔑 Activating Live Gemini Vision AI (2 Minutes)

By default, the app runs in **Smart Demo Fallback Mode** with zero crashes. To enable live photo recognition:

1. Copy `.dev.vars.example` to `.dev.vars`:
   ```bash
   cp .dev.vars.example .dev.vars
   ```
2. Add your Gemini API key:
   ```text
   GEMINI_API_KEY=AIzaSy...
   ```
3. For live Cloudflare production deployment, set the secret:
   ```bash
   npx wrangler secret put GEMINI_API_KEY
   ```

---

## 📱 Mobile App Packaging (Capacitor)

The frontend is compiled into `dist/client` and can be wrapped with Capacitor for Google Play Store and Apple App Store:

```bash
# 1. Build the web app
npm run build

# 2. Add Android platform
npx cap add android

# 3. Sync web assets
npx cap sync

# 4. Open in Android Studio
npx cap open android
```

---

## ☁️ Live Cloudflare Production Deployment

```bash
# 1. Create remote D1 database
npx wrangler d1 create ayurscan-db
# (Paste database_id into wrangler.toml)

# 2. Create remote R2 image bucket
npx wrangler r2 bucket create ayurscan-images

# 3. Apply remote migrations and seed data
npx wrangler d1 migrations apply ayurscan-db --remote
npx wrangler d1 execute ayurscan-db --remote --file=./seed.sql

# 4. Deploy Worker + Static Assets
npx wrangler deploy
```
