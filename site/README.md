# Kelvin Julian — Portfolio

A dark retro-tactile software developer portfolio built with semantic HTML, CSS, vanilla JavaScript, and a lightweight Supabase CMS.

## Run locally

No build step is required. Serve the `site/` folder with any static server:

```bash
python -m http.server 5500 --directory site
```

Then visit `http://localhost:5500` (or `http://localhost:5500/admin/` for the CMS studio).

## Key features & interactions

- Living 28×22 kinetic LED pixel-art hero matrix with configurable default preset (`IDENTITY`, `CRAFT`, `CODE`, `PULSE`)
- Interactive `02 / What I Do` drafting workbench and `03 / Selected Work` 3D cartridge fan deck with case detail modal
- Physics-driven 3D hanging developer ID card (`#about`) and Matter.js gachapon tech-stack capsule machine
- Scroll-driven architectural circuit rail, smooth wheel interpolation, custom marigold cursor, and `prefers-reduced-motion` support
- Dynamic Contact index (Gmail web compose, WhatsApp direct chat, GitHub, Instagram, and per-row clipboard copy)

## About ID card portrait

The default bundled portrait lives at `site/assets/profile/kelvin.jpeg`. When Supabase is configured, active portraits can be uploaded and switched live from `/admin` (**03 // ID Card Photos**), stored in the `portfolio-media` bucket.

## CMS & deployment

The public site gracefully falls back to `site/data/default-content.js` and `site/data/projects.fallback.json` whenever Supabase is unavailable. Configure `site/config.js`, run `supabase/schema.sql` and `supabase/seed.sql` (plus any files in `supabase/migrations/`), and follow [docs/SETUP.md](../docs/SETUP.md) for full setup and Vercel deployment instructions.
