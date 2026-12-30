-- ============================================================================
-- SosaSpins Migration 035 — Lyric Card Studio v2 (Smoked Aero & Studio Options)
-- Run once in Supabase Dashboard -> SQL Editor (idempotent)
-- Adds 'smoked-aero' to public.lyric_cards.card_theme CHECK constraint.
-- Note: Font family, line height, spotlight line indices, and corner metadata
-- toggles persist inside the existing element_sizes JSONB column.
-- ============================================================================

ALTER TABLE public.lyric_cards
  DROP CONSTRAINT IF EXISTS lyric_cards_card_theme_check;

ALTER TABLE public.lyric_cards
  ADD CONSTRAINT lyric_cards_card_theme_check
  CHECK (card_theme IN (
    'cover-blur',
    'smoked-aero',
    'aero-glass',
    'terminal-mono',
    'editorial-paper',
    'jewel-case',
    'dreamcore-sky',
    'midnight-vinyl',
    'prism-mesh',
    'swatch-poster',
    'oscilloscope',
    'cassette-jcard',
    'kinetic-grid',
    'refraction'
  ));
