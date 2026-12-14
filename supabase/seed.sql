-- ============================================================================
-- Kelvin.dev Portfolio v3 — Pre-Seed Default CMS Content & Dummy Records
-- Run after supabase/schema.sql. Safe to re-run (uses ON CONFLICT DO NOTHING).
-- ============================================================================

-- 1. Singleton Settings
insert into public.settings (
  id, available_for_projects, availability_text, email, whatsapp_number, location,
  github_url, linkedin_url, instagram_url, resume_url
)
values (
  1,
  true,
  'Available for projects',
  'kelvinjulian.dev@gmail.com',
  '',
  'Bandung, Indonesia',
  'https://github.com/kelvinjulian',
  '',
  '',
  ''
)
on conflict (id) do nothing;

-- 2. All Editable Site Content Sections (site_content)
insert into public.site_content (section_key, content)
values
  ('global', '{
    "title": "Kelvin Julian - Digital Products, Thoughtfully Built",
    "meta_description": "Kelvin Julian - software developer building useful digital products, web platforms and mobile applications.",
    "brand_wordmark": "KELVIN.DEV",
    "availability_badge": "AVAILABLE FOR PROJECTS",
    "city_tz_label": "BDG • WIB"
  }'::jsonb),

  ('hero', '{
    "eyebrow": "SOFTWARE DEVELOPER / INDONESIA",
    "headline_lines": ["I build", "digital products", "people actually", "use."],
    "subheadline": "From web platforms to mobile apps and systems that help businesses run better and grow faster.",
    "cta_text": "EXPLORE WORK",
    "telemetry_based_in": "BANDUNG, INDONESIA",
    "telemetry_what_i_do": "WEB · MOBILE · DIGITAL SYSTEMS",
    "telemetry_lets_build": "SOMETHING MEANINGFUL",
    "default_kinetic_preset": "identity",
    "mode_labels": ["01 // IDENTITY", "02 // CRAFT", "03 // CODE", "04 // PULSE"]
  }'::jsonb),

  ('services', '{
    "eyebrow": "02 / WHAT I DO",
    "headline": "Good software should make life simpler.",
    "subcopy": "Thoughtful web, mobile, and internal systems engineered for clarity, speed, and everyday usability.",
    "cta_text": "Start a conversation",
    "items": [
      { "index": "01 //", "theme": "amber", "accent": "#E59838", "title": "Web development", "description": "Fast, responsive platforms and web apps built to convert.", "stack": "Next.js • React • TypeScript" },
      { "index": "02 //", "theme": "emerald", "accent": "#4ADE80", "title": "Mobile applications", "description": "Fluid, offline-ready mobile apps for everyday tasks.", "stack": "Flutter • React Native • Swift" },
      { "index": "03 //", "theme": "cyan", "accent": "#38BDF8", "title": "Business systems", "description": "Custom dashboards, APIs, and scalable data pipelines.", "stack": "Node.js • PostgreSQL • Supabase" },
      { "index": "04 //", "theme": "coral", "accent": "#FB7185", "title": "Interface implementation", "description": "Motion-crafted UI engineering with tactile feedback.", "stack": "Motion • Canvas • Design Systems" }
    ]
  }'::jsonb),

  ('ribbon', '{
    "row_top": ["DESIGN", "DEVELOP", "SHIP", "ARCHITECTURE", "PERFORMANCE", "CRAFT"],
    "row_bottom": ["WEB PLATFORMS", "MOBILE APPS", "DIGITAL SYSTEMS", "CLEAN INTERFACES"]
  }'::jsonb),

  ('work_section', '{
    "eyebrow": "03 / SELECTED WORK",
    "headline": "Selected work.",
    "hint": "CLICK SIDE CARTRIDGE OR USE ← / → KEYS",
    "cta_text": "HAVE A PROJECT IN MIND?"
  }'::jsonb),

  ('about', '{
    "eyebrow": "04 / ABOUT",
    "headline": "Engineering clarity over unnecessary complexity.",
    "bio_lead": "I am Kelvin Julian, a software developer based in Bandung, Indonesia focused on building reliable web platforms, mobile applications, and practical internal systems.",
    "bio_body": "My approach centers on clean architecture, maintainable codebases, and interfaces that feel fast and effortless to use every day.",
    "card_name": "KELVIN JULIAN",
    "card_role": "Software Developer",
    "card_location": "Bandung, ID",
    "card_back_code": "K / DEV",
    "card_flip_hint": "Drag or click ↗"
  }'::jsonb),

  ('stack_section', '{
    "eyebrow": "05 / CORE STACK",
    "headline": "Tools chosen for durability.",
    "subcopy": "A focused set of battle-tested technologies I reach for to ship fast, maintainable products."
  }'::jsonb),

  ('contact', '{
    "eyebrow": "06 / CONTACT",
    "headline": "Let''s build something useful together.",
    "subcopy": "Have a product, platform, or idea in mind? Send a message or reach out directly.",
    "copyright": "© 2026 KELVIN JULIAN · SOFTWARE DEVELOPER"
  }'::jsonb)
on conflict (section_key) do nothing;

-- 3. Pre-Seed Existing Dummy Projects
insert into public.projects (
  slug, title, summary, description, category, year, role, tags,
  is_published, is_featured, sort_order
)
values
  (
    'arga-tani-mandiri',
    'Arga Tani Mandiri',
    'A digital home for an agricultural brand - connecting company identity, educational content, and product discovery in one clear experience.',
    'A digital home for an agricultural brand - connecting company identity, educational content, and product discovery in one clear experience.',
    'Company profile',
    2026,
    'Full-Stack Developer',
    array['Next.js','TypeScript','Tailwind CSS','SEO'],
    true,
    true,
    0
  ),
  (
    'aquatic-meet',
    'Aquatic Meet',
    'A competition management experience for swimming events - bringing schedules, participants, live races, and results into one place.',
    'A competition management experience for swimming events - bringing schedules, participants, live races, and results into one place.',
    'Event platform',
    2026,
    'Full-Stack Developer',
    array['Next.js','PostgreSQL','Prisma','Tailwind CSS'],
    true,
    true,
    1
  ),
  (
    'luarsekolah-lms',
    'Luarsekolah LMS',
    'A learning management platform designed to make course delivery, assignments, and student progress easier to manage.',
    'A learning management platform designed to make course delivery, assignments, and student progress easier to manage.',
    'Learning platform',
    2025,
    'Mobile Developer',
    array['Flutter','Firebase','GetX','REST API'],
    true,
    true,
    2
  ),
  (
    'myfinance',
    'MyFinance',
    'A mobile-first personal finance tool focused on local-first data, simple tracking, and a calm everyday workflow.',
    'A mobile-first personal finance tool focused on local-first data, simple tracking, and a calm everyday workflow.',
    'Finance PWA',
    2025,
    'Product Engineer',
    array['PWA','IndexedDB','Google OAuth','Next.js'],
    true,
    true,
    3
  )
on conflict (slug) do nothing;

-- 4. Pre-Seed Default About ID Card Photo
insert into public.about_photos (image_url, storage_path, caption, is_active, sort_order)
select './assets/profile/kelvin.jpeg', '', 'Default Kelvin Julian portrait', true, 0
where not exists (select 1 from public.about_photos);
