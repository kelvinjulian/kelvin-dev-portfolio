-- ============================================================================
-- Migration: Add WhatsApp contact channel & Hero default kinetic pixel preset
-- Safe to run multiple times (idempotent).
-- ============================================================================

-- 1. Add whatsapp_number column to public.settings
alter table public.settings
  add column if not exists whatsapp_number text not null default '';

-- 2. Seed default_kinetic_preset inside site_content.content (JSONB) for Hero
-- Valid values: 'identity' | 'craft' | 'code' | 'pulse'
update public.site_content
set content = content || '{"default_kinetic_preset": "identity"}'::jsonb
where section_key = 'hero'
  and not (content ? 'default_kinetic_preset');
