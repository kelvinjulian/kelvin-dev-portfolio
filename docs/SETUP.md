# Portfolio CMS Setup

The website is built with static HTML, CSS, and vanilla JavaScript — no build step required. Supabase Free supplies the PostgreSQL database, authentication, and image storage, while a lightweight GitHub Actions workflow performs a scheduled read-only ping to reduce inactivity pausing.

The browser loads the pinned Supabase JS `2.57.4` package from jsDelivr. The public project URL and publishable/anon key belong in `site/config.js`; Row-Level Security (RLS) policies in `supabase/schema.sql` restrict public access to read-only queries on published content. Never place a `service_role` or elevated secret key in `site/` or GitHub.

## 1. Create a Supabase Free project

1. Open [Supabase](https://supabase.com/dashboard) and sign in.
2. Choose **New project** under a **Free** organization, pick a region near your visitors, and store your database password securely.
3. In **Project Settings → API**, copy your **Project URL** and **Publishable / anon** key.
4. Add them to `site/config.js`:

   ```js
   window.SUPABASE_URL = "https://YOUR-PROJECT-REF.supabase.co";
   window.SUPABASE_ANON_KEY = "YOUR-PUBLISHABLE-OR-ANON-KEY";
   ```

## 2. Initialize the database, seed data, and storage bucket

1. Open **SQL Editor → New query** in the Supabase dashboard.
2. Run [`supabase/schema.sql`](../supabase/schema.sql) (idempotent). This creates the tables (`admin_users`, `site_content`, `projects`, `about_photos`, `settings`, `contact_messages`), enables RLS policies, and creates the public `portfolio-media` storage bucket (5 MB limit, image-only, admin-only writes).
3. Run [`supabase/seed.sql`](../supabase/seed.sql) to pre-seed default site copy, fallback projects, and initial settings (`ON CONFLICT DO NOTHING`).
4. If upgrading an existing database created earlier, run any applicable migration files in `supabase/migrations/` (for example, [`supabase/migrations/20261214_whatsapp_and_hero_preset.sql`](../supabase/migrations/20261214_whatsapp_and_hero_preset.sql)).
5. If SQL cannot create the storage bucket automatically, open **Storage → New bucket**, create `portfolio-media` (Public, 5 MB file size limit, MIME types `image/webp`, `image/png`, `image/jpeg`, `image/gif`), and re-run `supabase/schema.sql` to attach the admin write policies.

## 3. Create your admin login

1. Open **Authentication → Users → Add user** and create your admin email and password for `/admin`.
2. In **Authentication → Sign In / Providers**, disable **Allow new users to sign up** so only invited/created accounts exist.
3. Copy your user's UUID from **Authentication → Users**, then run in **SQL Editor**:

   ```sql
   insert into public.admin_users (user_id)
   values ('PASTE-AUTH-USER-UUID-HERE')
   on conflict (user_id) do nothing;
   ```

4. Visit `/admin` on your site and sign in to manage:
   - **01 // Site Texts** (`site_content`, including Hero Kinetic Pixel-Art default preset)
   - **02 // Projects** (`projects` CRUD, ordering, WebP cover & gallery uploads)
   - **03 // ID Card Photos** (`about_photos` portrait uploads to `portfolio-media`)
   - **04 // Settings & Inbox** (`settings` availability, email, WhatsApp, GitHub, Instagram, plus `contact_messages` inbox)

## 4. Supabase keep-alive workflow (GitHub Actions)

The repository includes [`.github/workflows/supabase-keepalive.yml`](../.github/workflows/supabase-keepalive.yml) (**Supabase Keep-Alive**):

- **Schedule**: Runs every 3 days at `02:00 UTC` (`0 2 */3 * *`) and supports manual runs via `workflow_dispatch`.
- **Credentials**: Optionally add `SUPABASE_URL` and `SUPABASE_ANON_KEY` under **Settings → Secrets and variables → Actions**; if unset, the workflow automatically reads them from `site/config.js`.
- **Request**: Performs a read-only `GET /rest/v1/settings?select=*&limit=1` using the `apikey` header (with `Authorization: Bearer` attached only for legacy `eyJ...` JWT keys) and fails the job on any non-2xx HTTP status.

Note: GitHub disables scheduled workflows in repositories with no activity for 60 days. You can re-enable or trigger **Run workflow** manually in the **Actions** tab at any time.

## 5. Deploy the static site

The repository includes [`vercel.json`](../vercel.json) preconfigured with `"outputDirectory": "site"`, clean URLs, and `/admin` rewrites:

- **Vercel (recommended)**: Import the repository; `vercel.json` automatically serves `site/` and routes `/admin` to `/admin/index.html`.
- **Cloudflare Pages / Netlify**: Set the publish/root directory to `site` with no build command.

## If the Free project is paused

If Supabase pauses the project after extended inactivity:

1. Open **Supabase Dashboard → your project** and click **Resume project**.
2. While paused, visitors still see the bundled fallback data (`site/data/default-content.js` and `site/data/projects.fallback.json`).
3. Once healthy, the live site automatically refreshes from Supabase and you can run **Supabase Keep-Alive** manually in GitHub Actions.
