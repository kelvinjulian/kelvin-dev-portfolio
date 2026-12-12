# Portfolio CMS setup

The website remains static HTML, CSS, and JavaScript. Supabase Free supplies the database, login, and image storage. GitHub Actions makes one small daily public read request. No backend server or paid product is required. Keep the Supabase organization on the Free plan and do not add a payment method or upgrade. Free quotas and provider signup rules can change; stop if a setup screen asks for a card or an upgrade.

The browser uses the pinned Supabase JS 2.57.4 package from jsDelivr. The public anon key belongs in `site/config.js`; row-level security limits what it can read and write. Never put an elevated database credential in site files or GitHub.

## 1. Create a Supabase Free project

1. Open [Supabase](https://supabase.com/dashboard) and sign in or create an account.
2. Choose **New project** and create or select an organization on **Free**.
3. Enter a project name, a strong database password, and a region near your visitors. Store the database password in your password manager; the website does not use it.
4. Create the project. Do not enable a paid add-on or change the organization to a paid plan.
5. In **Project Settings → API**, copy **Project URL** and the public **anon** key (called a publishable key in some dashboard versions). Do not copy any elevated secret key.
6. Paste them into `site/config.js`:

   ```js
   window.SUPABASE_URL = 'https://YOUR-PROJECT-REF.supabase.co';
   window.SUPABASE_ANON_KEY = 'YOUR-PUBLIC-ANON-KEY';
   ```

   The public key is intended to ship in the browser. Keep the SQL policies below enabled.

## 2. Create the database, policies, and image bucket

1. In the Supabase dashboard, open **SQL Editor → New query**.
2. Open `supabase/schema.sql` in this repository, copy the whole file, paste it into the SQL editor, and click **Run**.
3. Confirm `projects`, `settings`, and `admin_users` appear under **Table Editor**. The script seeds the single settings row, enables row-level security, and creates the public `project-images` bucket with a 5 MB image-only limit and admin-only write policies.
4. If SQL cannot create the bucket, open **Storage → New bucket** and create `project-images`; set it to **Public**, set the file limit to **5 MB**, and allow `image/webp`, `image/png`, `image/jpeg`, and `image/gif`. Then rerun the full idempotent `supabase/schema.sql` so it adds the bucket policies. If SQL cannot add policies either, open **Storage → Policies → New policy** for `objects` and add four policies: public/authenticated `SELECT` with `bucket_id = 'project-images'`; authenticated `INSERT` with check `bucket_id = 'project-images' AND public.is_portfolio_admin()`; authenticated `UPDATE` with both `USING` and `WITH CHECK` set to that condition; and authenticated `DELETE` with that condition in `USING`. Do not allow public writes.

Review the table policies in **Authentication → Policies** after running SQL. Anonymous visitors should only read published projects and the settings row. The admin membership table must have no anonymous read access.

## 3. Create your one admin login

1. Open **Authentication → Users → Add user**.
2. Enter the email and a strong password you will use at `/admin/`, then create the user.
3. In **Authentication → Sign In / Providers** (some dashboard layouts show **Authentication → Settings**), turn **Allow new users to sign up** off. Supabase's [Auth configuration guide](https://supabase.com/docs/guides/auth/general-configuration) describes this setting. This CMS intentionally has no sign-up page.
4. Copy the user's UUID from **Authentication → Users**.
5. In **SQL Editor**, replace the UUID below and run:

   ```sql
   insert into public.admin_users (user_id)
   values ('PASTE-AUTH-USER-UUID-HERE')
   on conflict (user_id) do nothing;
   ```

6. The schema seeds the four current fallback projects and the current site contact defaults on a new database. Review them in **Table Editor** and replace the email, social links, availability text, project dates/details, and other placeholders with verified values.
7. Open `/admin/` on your site, sign in, and confirm that the projects and site settings panels load. A user who signs in without this row sees a clear non-admin message and cannot edit anything.

## 4. Add GitHub keep-alive secrets

1. In the GitHub repository, open **Settings → Secrets and variables → Actions**.
2. Under **Repository secrets**, choose **New repository secret**.
3. Add `SUPABASE_URL` with the Project URL.
4. Add `SUPABASE_ANON_KEY` with the same public anon key used by the site.
5. Open **Actions**, select **Supabase Free project keep-alive**, and click **Run workflow** once. Confirm it succeeds.
6. Keep this repository public to use standard GitHub-hosted runners without an Actions usage charge. If it is private, GitHub Actions consumption depends on the account's included quota and billing configuration; do not enable paid overages.

The workflow runs daily at 06:17 UTC and can also be started manually. It reads one row through the public REST endpoint. GitHub disables scheduled workflows in inactive public repositories after 60 days without repository activity ([GitHub's workflow guide](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/disable-and-enable-workflows)). If that happens, manually re-enable or run the workflow after making repository activity. As a free external alternative, [cron-job.org](https://cron-job.org/) can make the same daily GET request with `apikey` and `Authorization: Bearer` headers; it is optional and is not part of this site's runtime.

GitHub documents standard runner usage as free and unlimited on public repositories ([runner pricing](https://docs.github.com/en/actions/how-tos/write-workflows/choose-where-workflows-run/choose-the-runner-for-a-job)). Private repository usage instead depends on the account's included quota and billing configuration.

## 5. Publish the static site

Choose one static host and publish the contents of `site/`. No build command is needed. These are optional hosting choices; keep the hosting account on its free tier and do not add a payment method.

- **Cloudflare Pages:** create a Pages project connected to this repository; set the root directory to `site`, leave the build command blank, and set the output directory to `.`.
- **Netlify:** import the repository; set the base directory to `site`, leave the build command blank, and use `.` as the publish directory.
- **GitHub Pages:** use a Pages deployment workflow that uploads `site/` as the Pages artifact, then select **Settings → Pages → GitHub Actions** as the source. On a free GitHub account, Pages for a repository site requires a public repository.

After deployment, the admin page is at `https://YOUR-SITE/admin/`. Keep `site/config.js` configured with the same Supabase URL and public anon key before publishing.

## Verify it works

- [ ] Open the public site with `site/config.js` empty. The existing four projects and static contact details should load from `site/data/projects.fallback.json`.
- [ ] Configure the project and key; publish a project in the admin. Confirm it appears on the public site and an unpublished project does not.
- [ ] Reload the public site and confirm it can show its last successful project response immediately, then refresh from Supabase.
- [ ] Change the availability label, email, location, and social links in **Site settings**. Confirm the public header, footer, and contact email update.
- [ ] In `/admin/`, create, edit, reorder, publish/unpublish, and delete a test project. Confirm each change on the public site.
- [ ] Upload a cover and gallery image. Confirm the admin shows WebP size and that public image URLs load.
- [ ] Click **Export JSON** and verify the downloaded file contains all projects and settings.
- [ ] Try signing in with a second Auth user that is not in `admin_users`. The page must show the non-admin message and no editor.
- [ ] Review project and Storage policies. Anonymous requests must not change data or read unpublished projects.
- [ ] Test at 390px and desktop width, and test with reduced motion enabled.

## If the Free project is paused

Supabase can pause Free projects after roughly a week with too little database activity ([current pausing guide](https://supabase.com/docs/guides/platform/free-project-pausing)). The keep-alive workflow reduces that risk, but it cannot prevent every pause and can be disabled after a long period without repository activity.

1. Open **Supabase Dashboard → your project**.
2. Click **Resume project** and wait for the status to return to healthy/active.
3. Open the public site again. When Supabase is unavailable, visitors continue to see the bundled fallback projects; after the API recovers, the site refreshes from Supabase.
4. If the site uses GitHub's scheduled workflow, visit **Actions** and manually run it. If scheduled runs were disabled, re-enable them or use the optional cron-job.org request above.

## Free-tier limits to plan around

The image bucket is capped at 5 MB per image and browser uploads are resized to at most 1600px and WebP quality around 0.82 first. Supabase Free also has finite database, storage, bandwidth, and active-project quotas and can pause inactive projects. The CMS export is a useful content backup; it does not back up the Supabase database itself. Check the current [Supabase Free plan](https://supabase.com/pricing) and [GitHub Actions billing rules](https://docs.github.com/en/actions/concepts/billing-and-usage) before relying on provider limits.
