-- Add category column to dua_posts for Dua Brotherhood category badges
ALTER TABLE dua_posts
  ADD COLUMN IF NOT EXISTS category TEXT NOT NULL DEFAULT 'genel';
