-- Migration 0002: Food Scanner, Personalization, and Meal Items Index
-- Adds scan_mode, personal_alignment_score, ritu_season, notes to meal_logs

ALTER TABLE meal_logs ADD COLUMN scan_mode TEXT NOT NULL DEFAULT 'plate';
ALTER TABLE meal_logs ADD COLUMN personal_alignment_score INTEGER NOT NULL DEFAULT 75;
ALTER TABLE meal_logs ADD COLUMN ritu_season TEXT NOT NULL DEFAULT 'hemanta';
ALTER TABLE meal_logs ADD COLUMN notes TEXT NOT NULL DEFAULT '';

CREATE INDEX IF NOT EXISTS idx_meal_items_meal_log ON meal_items(meal_log_id);
