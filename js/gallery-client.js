/*
 *  Shared gallery client for the quiz (index.html) and the gallery page
 *  (gallery.html). Talks to Supabase: card images go in the `cards` storage
 *  bucket, one row per card in the `gallery` table.
 *  Load after the supabase-js script and js/gallery-config.js.
 */

'use strict';

const Gallery = (() => {
  const cfg = window.GALLERY_CONFIG || {};
  const BUCKET = 'cards';
  const TABLE = 'gallery';

  // supabase-js wants the bare project URL; the dashboard also shows an API
  // URL ending in /rest/v1, which would double every request path.
  const url = (cfg.url || '').trim().replace(/\/(rest|storage|auth|realtime)\/v1\/?.*$/, '').replace(/\/+$/, '');
  const configured = /^https:\/\//.test(url) && !/YOUR-PROJECT/.test(url)
    && Boolean(cfg.anonKey) && !/^PASTE/.test(cfg.anonKey);
  const sb = configured && window.supabase
    ? window.supabase.createClient(url, cfg.anonKey)
    : null;

  // crypto.randomUUID needs https or localhost; fall back for file://
  function uuid() {
    if (crypto.randomUUID) return crypto.randomUUID();
    const b = crypto.getRandomValues(new Uint8Array(16));
    b[6] = (b[6] & 0x0f) | 0x40;
    b[8] = (b[8] & 0x3f) | 0x80;
    const h = [...b].map((x) => x.toString(16).padStart(2, '0')).join('');
    return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
  }

  // Upload the JPG, then add its row. Returns nothing: with moderation on, the
  // row isn't readable back until it's approved.
  async function add(blob, { name, card }) {
    const path = `${uuid()}.jpg`;
    const up = await sb.storage.from(BUCKET).upload(path, blob, {
      contentType: 'image/jpeg',
      cacheControl: '31536000',
      upsert: false
    });
    if (up.error) throw up.error;
    const row = await sb.from(TABLE).insert({ name, card_type: card, image_path: path });
    if (row.error) throw row.error;
  }

  // Newest first. Row-level security only returns approved cards.
  async function list(from, to) {
    const { data, error, count } = await sb.from(TABLE)
      .select('id, created_at, name, card_type, image_path', { count: 'exact' })
      .eq('approved', true)
      .order('created_at', { ascending: false })
      .range(from, to);
    if (error) throw error;
    return { cards: data, count };
  }

  // New cards (or cards you approve) arrive here while the page is open.
  function subscribe(onCard) {
    const handle = (payload) => { if (payload.new?.approved) onCard(payload.new); };
    return sb.channel('gallery-live')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: TABLE }, handle)
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: TABLE }, handle)
      .subscribe();
  }

  const imageUrl = (path) => sb.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;

  return { enabled: Boolean(sb), moderated: cfg.moderated !== false, add, list, subscribe, imageUrl };
})();
