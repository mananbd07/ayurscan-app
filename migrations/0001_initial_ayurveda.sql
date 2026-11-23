-- AyurScan Database Schema - Initial Migration
-- Cloudflare D1 (SQLite)

-- 1. Users Table
CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    prakriti_primary TEXT NOT NULL DEFAULT 'balanced' CHECK(prakriti_primary IN ('vata', 'pitta', 'kapha', 'balanced')),
    prakriti_secondary TEXT CHECK(prakriti_secondary IN ('vata', 'pitta', 'kapha') OR prakriti_secondary IS NULL),
    vata_score INTEGER NOT NULL DEFAULT 33,
    pitta_score INTEGER NOT NULL DEFAULT 33,
    kapha_score INTEGER NOT NULL DEFAULT 34,
    daily_calorie_target INTEGER NOT NULL DEFAULT 2000,
    city TEXT NOT NULL DEFAULT 'Jaipur',
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- 2. User Sessions Table
CREATE TABLE IF NOT EXISTS user_sessions (
    token_hash TEXT PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    expires_at TEXT NOT NULL
);

-- 3. Foods Table (Curated Indian ICMR-NIN + Ayurvedic Dravyaguna)
CREATE TABLE IF NOT EXISTS foods (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    hindi_name TEXT NOT NULL,
    slug TEXT NOT NULL UNIQUE,
    aliases_json TEXT NOT NULL DEFAULT '[]',
    category TEXT NOT NULL CHECK(category IN ('roti_bread', 'dal_legume', 'sabzi', 'rice_biryani', 'breakfast', 'snack_chaat', 'dairy_drink', 'sweet', 'fruit', 'protein')),
    default_unit TEXT NOT NULL,
    serving_grams INTEGER NOT NULL,
    calories_kcal REAL NOT NULL,
    protein_g REAL NOT NULL,
    carbs_g REAL NOT NULL,
    fat_g REAL NOT NULL,
    fiber_g REAL NOT NULL DEFAULT 0,
    virya TEXT NOT NULL CHECK(virya IN ('ushna', 'sheeta', 'neutral')),
    virya_intensity INTEGER NOT NULL DEFAULT 1 CHECK(virya_intensity BETWEEN 1 AND 3),
    rasa_json TEXT NOT NULL DEFAULT '[]',
    guna_json TEXT NOT NULL DEFAULT '[]',
    vata_effect INTEGER NOT NULL DEFAULT 0 CHECK(vata_effect BETWEEN -2 AND 2),
    pitta_effect INTEGER NOT NULL DEFAULT 0 CHECK(pitta_effect BETWEEN -2 AND 2),
    kapha_effect INTEGER NOT NULL DEFAULT 0 CHECK(kapha_effect BETWEEN -2 AND 2),
    anupana_tip TEXT NOT NULL,
    best_time TEXT NOT NULL DEFAULT 'anytime' CHECK(best_time IN ('morning', 'afternoon', 'evening', 'anytime')),
    avoid_at_night INTEGER NOT NULL DEFAULT 0,
    food_tags_json TEXT NOT NULL DEFAULT '[]'
);

-- 4. Viruddha Ahara Rules Table
CREATE TABLE IF NOT EXISTS incompatible_rules (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    rule_code TEXT NOT NULL UNIQUE,
    tag_a TEXT NOT NULL,
    tag_b TEXT NOT NULL,
    severity TEXT NOT NULL CHECK(severity IN ('warning', 'caution')),
    title TEXT NOT NULL,
    explanation TEXT NOT NULL,
    remedy TEXT NOT NULL
);

-- 5. Meal Logs Table
CREATE TABLE IF NOT EXISTS meal_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    guest_session_id TEXT,
    image_key TEXT,
    meal_type TEXT NOT NULL DEFAULT 'lunch' CHECK(meal_type IN ('breakfast', 'lunch', 'snack', 'dinner')),
    cooking_style TEXT NOT NULL DEFAULT 'home' CHECK(cooking_style IN ('home', 'restaurant_ghee')),
    total_calories REAL NOT NULL DEFAULT 0,
    total_protein_g REAL NOT NULL DEFAULT 0,
    total_carbs_g REAL NOT NULL DEFAULT 0,
    total_fat_g REAL NOT NULL DEFAULT 0,
    net_virya_score REAL NOT NULL DEFAULT 0,
    net_vata_delta REAL NOT NULL DEFAULT 0,
    net_pitta_delta REAL NOT NULL DEFAULT 0,
    net_kapha_delta REAL NOT NULL DEFAULT 0,
    viruddha_alerts_json TEXT NOT NULL DEFAULT '[]',
    ai_summary TEXT,
    logged_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- 6. Meal Items Table
CREATE TABLE IF NOT EXISTS meal_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    meal_log_id INTEGER NOT NULL REFERENCES meal_logs(id) ON DELETE CASCADE,
    food_id INTEGER REFERENCES foods(id) ON DELETE SET NULL,
    detected_name TEXT NOT NULL,
    unit_label TEXT NOT NULL,
    quantity REAL NOT NULL DEFAULT 1,
    calories_kcal REAL NOT NULL,
    virya TEXT NOT NULL,
    vata_effect INTEGER NOT NULL DEFAULT 0,
    pitta_effect INTEGER NOT NULL DEFAULT 0,
    kapha_effect INTEGER NOT NULL DEFAULT 0
);

-- 7. Avatar State Table
CREATE TABLE IF NOT EXISTS avatar_state (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER UNIQUE REFERENCES users(id) ON DELETE CASCADE,
    guest_session_id TEXT UNIQUE,
    short_term_mood TEXT NOT NULL DEFAULT 'balanced' CHECK(short_term_mood IN ('radiant', 'balanced', 'warm_agitated', 'sluggish_heavy', 'dry_restless')),
    thermal_aura TEXT NOT NULL DEFAULT 'balanced' CHECK(thermal_aura IN ('cool', 'balanced', 'warm', 'hot')),
    heat_load_48h REAL NOT NULL DEFAULT 0,
    ojas_score INTEGER NOT NULL DEFAULT 72 CHECK(ojas_score BETWEEN 0 AND 100),
    long_term_physique_index REAL NOT NULL DEFAULT 0,
    healthy_streak_days INTEGER NOT NULL DEFAULT 0,
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Indexes for fast lookup & query performance
CREATE INDEX IF NOT EXISTS idx_foods_slug ON foods(slug);
CREATE INDEX IF NOT EXISTS idx_foods_category ON foods(category);
CREATE INDEX IF NOT EXISTS idx_foods_virya ON foods(virya);
CREATE INDEX IF NOT EXISTS idx_meal_logs_user_logged ON meal_logs(user_id, logged_at);
CREATE INDEX IF NOT EXISTS idx_meal_logs_guest_logged ON meal_logs(guest_session_id, logged_at);
CREATE INDEX IF NOT EXISTS idx_user_sessions_expires ON user_sessions(expires_at);
