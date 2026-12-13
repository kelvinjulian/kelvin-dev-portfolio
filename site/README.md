# Kelvin Julian — Portfolio

A responsive, motion-led software developer portfolio built with semantic HTML, CSS, and vanilla JavaScript.

## Run locally

No build step is required. Open `index.html` in a browser, or serve the folder with a local static server:

```bash
python -m http.server 5500
```

Then visit `http://localhost:5500`.

## Included interactions

- Staggered hero headline reveal
- Scroll progress indicator
- IntersectionObserver section and project reveals
- Gentle floating product mockups and hero parallax
- Magnetic hero call-to-action
- Custom pointer feedback on fine-pointer devices
- Project hover transformations
- Responsive mobile navigation
- Reduced-motion accessibility support

## Before publishing

Replace the illustrative project mockups and descriptions with approved screenshots, links, and verified project details. Update the email, social links, and availability status. The current project screens are CSS-built visual placeholders, not screenshots of production applications.

## About portrait

Add a portrait at `site/assets/profile/avatar.jpg` (relative to the repository root) to display it on the developer ID card. Until then, the card uses its built-in geometric avatar.

## CMS

The public site falls back to `data/projects.fallback.json` until Supabase is configured. Add the Project URL and public anon key to `config.js`; then open `/admin/` to manage projects and contact settings. Run `supabase/schema.sql` in the Supabase SQL Editor and follow [the setup guide](../docs/SETUP.md) before using the CMS. The site remains static and has no build step.
