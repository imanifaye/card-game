# Gallery setup

The gallery stores shared cards in a free Supabase project. GitHub Pages keeps
hosting the site; the browser talks to Supabase directly. Takes about 15 minutes.

## 1. Create the project
1. Sign up at [supabase.com](https://supabase.com) and click **New project**.
2. Pick any name and region, set a database password (save it somewhere), and create it.
   Wait a minute or two for it to finish setting up.

## 2. Create the table, bucket and rules
1. In the left sidebar open **SQL Editor → New query**.
2. Paste in everything from [`tools/gallery-setup.sql`](tools/gallery-setup.sql) and click **Run**.
   It should say "Success. No rows returned."

By default new cards wait for your approval. To have them appear instantly,
also run the commented-out lines at the bottom of that file.

## 3. Connect the site
1. Open **Project Settings → API** (in some dashboards: **Project Settings → Data API** and **API Keys**).
2. Copy the **Project URL** (just `https://<id>.supabase.co`, not the one ending
   in `/rest/v1`) and the **anon / public** key (newer projects call it the
   **publishable** key, starting `sb_publishable_`).
3. Paste them into [`js/gallery-config.js`](js/gallery-config.js), replacing the placeholders.
   If you skipped moderation in step 2, also set `moderated: false`.

The anon key is safe to commit to GitHub: it can only do what the rules from
step 2 allow. **Never** paste the `service_role` key into the site.

## 4. Try it
1. Push to GitHub Pages (or open the site from your local server).
2. Make a card, tick the consent box, click **Add to gallery**.
3. In Supabase open **Table Editor → gallery**. Your card is there with
   `approved` = false. Tick it to `true` and save; it appears on `gallery.html`
   right away, even in tabs that are already open.

## Day to day
- **Approve a card:** Table Editor → gallery → set `approved` to true.
- **Remove a card:** delete its row in Table Editor, then delete the matching
  file (the row's `image_path`) in **Storage → cards**.
- **Takedown requests:** search the table by `name` to find the card.

## Good to know
- Images of cards that aren't approved yet are stored with random names and
  aren't listed anywhere, but anyone who had the exact link could open one.
- There's no rate limit, so one person could add many cards. With moderation on,
  they just won't show up. The free plan has 1 GB of storage. A card
  without a photo comes to about 55 KB; with a photo, expect somewhat more, so
  room for several thousand cards.
- Free Supabase projects pause after a week with no activity. If the gallery
  stops loading, log in and click **Restore project**.
