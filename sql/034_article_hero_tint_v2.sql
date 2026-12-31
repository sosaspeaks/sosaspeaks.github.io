-- 034_article_hero_tint_v2.sql
-- Adds optional secondary tint hex and tint style ('wash' = T1, 'immersion' = T2)
-- to public.articles for expanded dual-tint theming across background, navbar,
-- collectible logo glow, footer, and Sosa Study chrome.
-- Safe to run multiple times (idempotent).

ALTER TABLE public.articles
  ADD COLUMN IF NOT EXISTS hero_tint_color_secondary TEXT,
  ADD COLUMN IF NOT EXISTS hero_tint_style TEXT DEFAULT 'wash';

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'articles_hero_tint_style_check'
      AND conrelid = 'public.articles'::regclass
  ) THEN
    ALTER TABLE public.articles
      ADD CONSTRAINT articles_hero_tint_style_check
      CHECK (hero_tint_style IS NULL OR hero_tint_style IN ('wash', 'immersion'));
  END IF;
END $$;

COMMENT ON COLUMN public.articles.hero_tint_color_secondary IS
  'Optional secondary hex accent color (e.g. #d97706) paired with hero_tint_color for dual-tint article theming.';

COMMENT ON COLUMN public.articles.hero_tint_style IS
  'Visual intensity preset for hero color tinting: wash (T1 atmospheric wash) or immersion (T2 full dual-palette Aero immersion).';
