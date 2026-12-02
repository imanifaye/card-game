-- Gallery setup for Design School is a Game.
-- Paste all of this into Supabase → SQL Editor → New query, then Run.
-- Safe to read top to bottom: it creates one table, one storage bucket and
-- the rules for what anonymous visitors may do with them.

-- ───────── The table: one row per shared card ─────────
create table if not exists public.gallery (
  id          uuid primary key default gen_random_uuid(),
  created_at  timestamptz not null default now(),
  name        text not null check (char_length(name) between 1 and 22),
  card_type   text not null check (card_type in (
                'all-nighter', 'pixel-pusher', 'silent-crit',
                'unsaved-file', 'lonely-runt', 'misaligned-print')),
  image_path  text not null check (image_path ~ '^[0-9a-f-]{36}\.jpg$'),
  approved    boolean not null default false
);

alter table public.gallery enable row level security;

-- Newer Supabase projects don't expose new tables to visitors automatically.
-- These let visitors reach the table at all; the policies below then limit
-- them to adding cards and reading approved ones.
grant select, insert on public.gallery to anon;

-- Visitors can add a card, but can't mark it approved themselves
create policy "anyone can add a card"
  on public.gallery for insert to anon
  with check (approved = false);

-- Visitors only ever see approved cards. No update or delete rules,
-- so nobody but you (in the dashboard) can change or remove rows.
create policy "anyone can see approved cards"
  on public.gallery for select to anon
  using (approved = true);

-- Live updates for the gallery page
alter publication supabase_realtime add table public.gallery;

-- ───────── The bucket: card JPGs, max 2 MB each ─────────
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('cards', 'cards', true, 2097152, array['image/jpeg'])
on conflict (id) do nothing;

-- Visitors can upload new JPGs with a random name; they can't overwrite,
-- list or delete files.
create policy "anyone can upload a card image"
  on storage.objects for insert to anon
  with check (bucket_id = 'cards' and name ~ '^[0-9a-f-]{36}\.jpg$');


-- ───────── Optional: skip moderation ─────────
-- To let cards appear instantly instead of waiting for approval, run these
-- two statements as well, and set `moderated: false` in js/gallery-config.js.
--
-- alter table public.gallery alter column approved set default true;
-- drop policy "anyone can add a card" on public.gallery;
-- create policy "anyone can add a card"
--   on public.gallery for insert to anon
--   with check (approved = true);
