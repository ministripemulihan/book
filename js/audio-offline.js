// =====================================================================
// js/audio-offline.js  (BARU book225) -- SIMPAN AUDIO (MP3) BACAAN ALKITAB UNTUK OFFLINE.
//  * Tombol "💾 Simpan offline" muncul di bawah pemutar MP3 (layar baca pasal, Rencana Baca, Kumpulan Ayat) + "💾 Simpan semua audio pasal ini (N)".
//  * Disimpan di Cache API "book-vp-audio-v1" (TIDAK dihapus saat versi aplikasi naik; lihat sw.js KEEP_CACHE_AUDIO). Saat ada salinan,
//    pemutar otomatis memakai salinan itu (tanpa internet, tanpa memakai kuota data).
//  * BATAS KUOTA: total maksimal CONFIG.AUDIO_OFFLINE_MAX_MB (bawaan 400 MB) DAN tidak melebihi ~85% sisa jatah penyimpanan browser;
//    kalau tidak muat, penyimpanan ditolak dengan penjelasan (tidak ada yang dihapus diam-diam).
//  * Kelola: menu ⋮ -> "🎧 Audio Tersimpan Offline" (daftar, hapus satu / hapus semua, total terpakai).
//  * KETERBATASAN (browser, bukan bug): hanya link MP3 LANGSUNG yang servernya mengizinkan CORS. Link Google Drive (diputar lewat iframe) dan
//    YouTube/SoundCloud TIDAK bisa disimpan. Jawaban saat gagal menjelaskan hal ini. Solusi: taruh MP3 di hosting yang membuka CORS
//    (mis. situs aplikasi ini sendiri, GitHub Pages, Cloudflare R2/Bunny) lalu isi link langsungnya di kolom Link MP3 Sheet.
// =====================================================================
(function () {
  "use strict";
  if (window.AudioOffline) return;
  const CACHE = "book-vp-audio-v1";
  const IDX_KEY = "book_audio_offline_idx_v1";
  const maxBytes = () => (Number((typeof CONFIG !== "undefined" ? CONFIG : (window.CONFIG || {})).AUDIO_OFFLINE_MAX_MB) || 400) * 1024 * 1024; // CONFIG = const global (bukan properti window)
  const canCache = () => typeof caches !== "undefined" && typeof Response !== "undefined";

  function idx() { try { const o = JSON.parse(localStorage.getItem(IDX_KEY) || "{}"); return o && typeof o === "object" ? o : {}; } catch (e) { return {}; } }
  function saveIdx(o) { try { localStorage.setItem(IDX_KEY, JSON.stringify(o)); } catch (e) { /* abaikan */ } }
  function totalBytes() { return Object.keys(idx()).reduce((a, k) => a + (idx()[k].size || 0), 0); }
  function fmt(b) { return b >= 1048576 ? (b / 1048576).toFixed(1) + " MB" : Math.max(1, Math.round(b / 1024)) + " KB"; }

  // Link yang MUNGKIN bisa disimpan: http(s), bukan Google Drive / YouTube / SoundCloud.
  function isSavable(url) {
    if (!url || !/^https?:\/\//i.test(url)) return false;
    try { if (typeof isDriveUrl === "function" && isDriveUrl(url)) return false; } catch (e) { /* lanjut */ }
    return !/(^|\.)(drive\.google\.com|docs\.google\.com|youtube\.com|youtu\.be|youtube-nocookie\.com|soundcloud\.com)$/i.test(new URL(url).hostname);
  }
  async function has(url) {
    if (!canCache() || !url) return false;
    try { const c = await caches.open(CACHE); return !!(await c.match(url)); } catch (e) { return false; }
  }
  const blobUrls = new Map();
  async function objectUrlFor(url) {
    if (!canCache()) return "";
    try {
      const c = await caches.open(CACHE); const r = await c.match(url); if (!r) return "";
      if (blobUrls.has(url)) return blobUrls.get(url);
      const u = URL.createObjectURL(await r.blob()); blobUrls.set(url, u); return u;
    } catch (e) { return ""; }
  }
  // Kalau ada salinan tersimpan -> pakai (src diganti SEBELUM sempat berjalan lama dari jaringan).
  async function useCached(audioEl, url) {
    try {
      if (!(await has(url))) return false;
      const u = await objectUrlFor(url); if (!u) return false;
      const wasPlaying = !audioEl.paused, t = audioEl.currentTime || 0;
      audioEl.src = u;
      if (t > 0.5) { try { audioEl.currentTime = t; } catch (e) { /* abaikan */ } }
      if (wasPlaying || audioEl.autoplay) audioEl.play().catch(() => {});
      audioEl.dataset.offlineCopy = "1";
      return true;
    } catch (e) { return false; }
  }

  // Pemeriksaan kuota -> { ok, reason }
  async function quotaCheck(extra) {
    const total = totalBytes();
    if (total + extra > maxBytes()) return { ok: false, reason: "Batas penyimpanan audio " + fmt(maxBytes()) + " akan terlampaui (terpakai " + fmt(total) + ", file ini " + fmt(extra) + "). Hapus beberapa audio lama di menu ⋮ → 🎧 Audio Tersimpan Offline." };
    try {
      if (navigator.storage && navigator.storage.estimate) {
        const e = await navigator.storage.estimate();
        if (e && e.quota) { const free = e.quota * 0.85 - (e.usage || 0); if (extra > free) return { ok: false, reason: "Sisa penyimpanan perangkat tidak cukup (butuh " + fmt(extra) + ", tersedia sekitar " + fmt(Math.max(0, free)) + "). Kosongkan ruang HP/komputer lalu coba lagi." }; }
      }
    } catch (e) { /* tanpa estimasi: lanjut, batas total tetap berlaku */ }
    return { ok: true };
  }

  // Simpan 1 audio. opts: { title, onProgress(fraction|null) }. Mengembalikan { ok, reason?, size? }.
  async function save(url, opts) {
    opts = opts || {};
    if (!canCache()) return { ok: false, reason: "Browser ini tidak mendukung penyimpanan offline (Cache API)." };
    if (!isSavable(url)) return { ok: false, reason: "Link ini tidak bisa disimpan dari browser: Google Drive/YouTube/SoundCloud hanya bisa diputar online. Pakai link MP3 langsung dari hosting yang mengizinkan CORS." };
    if (await has(url)) return { ok: true, size: (idx()[url] || {}).size || 0, already: true };
    let resp;
    try { resp = await fetch(url, { mode: "cors", credentials: "omit" }); }
    catch (e) { return { ok: false, reason: (typeof navigator !== "undefined" && navigator.onLine === false) ? "Sedang offline -- sambungkan internet dulu untuk menyimpan." : "Gagal mengunduh. Kemungkinan server MP3 ini tidak mengizinkan penyimpanan dari browser (CORS) atau link-nya tidak aktif. Link Google Drive tidak bisa disimpan." }; }
    if (!resp.ok) return { ok: false, reason: "Server menjawab " + resp.status + " -- link tidak bisa diunduh." };
    const len = Number(resp.headers.get("Content-Length")) || 0;
    if (len) { const q = await quotaCheck(len); if (!q.ok) { try { resp.body && resp.body.cancel(); } catch (e) { /* abaikan */ } return q; } }
    const chunks = []; let got = 0;
    try {
      if (resp.body && resp.body.getReader) {
        const rd = resp.body.getReader();
        for (;;) {
          const { done, value } = await rd.read(); if (done) break;
          chunks.push(value); got += value.byteLength;
          if (!len && got > maxBytes()) { try { rd.cancel(); } catch (e) { /* abaikan */ } return { ok: false, reason: "File lebih besar dari batas penyimpanan audio (" + fmt(maxBytes()) + ")." }; }
          if (opts.onProgress) opts.onProgress(len ? got / len : null);
        }
      } else { const b = await resp.arrayBuffer(); chunks.push(new Uint8Array(b)); got = b.byteLength; }
    } catch (e) { return { ok: false, reason: "Unduhan terputus di tengah jalan -- coba lagi saat sinyal lebih baik." }; }
    if (!len) { const q = await quotaCheck(got); if (!q.ok) return q; }
    const blob = new Blob(chunks, { type: resp.headers.get("Content-Type") || "audio/mpeg" });
    try {
      const c = await caches.open(CACHE);
      await c.put(url, new Response(blob, { status: 200, headers: { "Content-Type": blob.type, "Content-Length": String(blob.size) } }));
    } catch (e) { return { ok: false, reason: "Penyimpanan penuh / ditolak browser (" + ((e && e.name) || "error") + ")." }; }
    const o = idx(); o[url] = { size: blob.size, savedAt: new Date().toISOString(), title: opts.title || "" }; saveIdx(o);
    try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) { /* abaikan */ }
    return { ok: true, size: blob.size };
  }
  async function remove(url) {
    try { const c = await caches.open(CACHE); await c.delete(url); } catch (e) { /* abaikan */ }
    const o = idx(); delete o[url]; saveIdx(o);
    if (blobUrls.has(url)) { try { URL.revokeObjectURL(blobUrls.get(url)); } catch (e) { /* abaikan */ } blobUrls.delete(url); }
  }
  async function removeAll() { for (const u of Object.keys(idx())) await remove(u); try { await caches.delete(CACHE); } catch (e) { /* abaikan */ } saveIdx({}); }
  function list() { const o = idx(); return Object.keys(o).map((u) => Object.assign({ url: u }, o[u])).sort((a, b) => String(b.savedAt).localeCompare(String(a.savedAt))); }

  // ---------- tombol ----------
  function mkBtn(cls) { const b = document.createElement("button"); b.type = "button"; b.className = "chip-btn small audio-offline-btn " + (cls || ""); return b; }
  // Tombol untuk SATU audio. Dipasang di bawah pemutar.
  function buildButton(url, title, audioEl) {
    const wrap = document.createElement("span"); wrap.className = "audio-offline-wrap";
    if (!isSavable(url)) return wrap; // Drive/YouTube/SoundCloud: tidak ada tombol (tidak mungkin)
    const b = mkBtn(); const msg = document.createElement("span"); msg.className = "audio-offline-msg";
    wrap.appendChild(b); wrap.appendChild(msg);
    async function paint() {
      const saved = await has(url);
      b.textContent = saved ? "✅ Tersimpan offline (ketuk = hapus)" : "💾 Simpan offline";
      b.title = saved ? "Audio ini sudah ada di perangkat & diputar tanpa internet. Ketuk untuk menghapus salinannya." : "Simpan audio ini di perangkat supaya bisa diputar tanpa internet (batas total " + fmt(maxBytes()) + ").";
    }
    b.addEventListener("click", async () => {
      msg.textContent = "";
      if (await has(url)) { await remove(url); await paint(); msg.textContent = "Salinan dihapus."; return; }
      b.disabled = true; b.textContent = "⏳ Menyimpan…";
      const r = await save(url, { title, onProgress: (f) => { b.textContent = f == null ? "⏳ Menyimpan…" : "⏳ " + Math.round(f * 100) + "%"; } });
      b.disabled = false; await paint();
      msg.textContent = r.ok ? "Tersimpan (" + fmt(r.size || 0) + ")." : r.reason;
      if (r.ok && audioEl) useCached(audioEl, url);
    });
    paint();
    return wrap;
  }
  // Tombol "Simpan semua audio pasal ini (N)". urls = daftar link MP3.
  function buildBulkButton(urls, label) {
    const list_ = Array.from(new Set((urls || []).filter(isSavable)));
    const wrap = document.createElement("div"); wrap.className = "audio-offline-bulk";
    if (!list_.length) return wrap;
    const b = mkBtn("audio-offline-bulk-btn"); const msg = document.createElement("span"); msg.className = "audio-offline-msg";
    wrap.appendChild(b); wrap.appendChild(msg);
    async function paint() {
      let n = 0; for (const u of list_) if (await has(u)) n++;
      b.textContent = n === list_.length ? "✅ Semua audio " + (label || "pasal ini") + " tersimpan (" + n + ")" : "💾 Simpan semua audio " + (label || "pasal ini") + " (" + (list_.length - n) + " belum)";
    }
    b.addEventListener("click", async () => {
      b.disabled = true; msg.textContent = ""; let done = 0, fail = "";
      for (let i = 0; i < list_.length; i++) {
        b.textContent = "⏳ " + (i + 1) + "/" + list_.length + "…";
        const r = await save(list_[i], { title: label || "" });
        if (r.ok) done++; else { fail = r.reason; break; }
      }
      b.disabled = false; await paint();
      msg.textContent = fail ? done + " tersimpan, lalu berhenti: " + fail : "Selesai: " + done + " audio tersimpan.";
    });
    paint();
    return wrap;
  }

  // ---------- dialog kelola (menu ⋮ -> 🎧 Audio Tersimpan Offline) ----------
  function openManager() {
    if (document.getElementById("audioOfflineOverlay")) return;
    const ov = document.createElement("div"); ov.id = "audioOfflineOverlay";
    ov.style.cssText = "position:fixed;inset:0;z-index:1300;background:#000a;display:flex;align-items:center;justify-content:center;padding:12px";
    const box = document.createElement("div");
    box.style.cssText = "width:min(560px,100%);max-height:85vh;overflow:auto;background:var(--bg,#fffaf0);color:var(--ink,#3b2a14);border-radius:14px;padding:14px 16px;box-shadow:0 10px 40px #0008;font:14px/1.4 system-ui,sans-serif";
    ov.appendChild(box); document.body.appendChild(ov);
    function close() { ov.remove(); }
    ov.addEventListener("mousedown", (e) => { if (e.target === ov) close(); });
    function render() {
      box.innerHTML = "";
      const h = document.createElement("div"); h.style.cssText = "display:flex;align-items:center;gap:8px;margin-bottom:8px";
      h.innerHTML = '<strong style="flex:1;font-size:16px">🎧 Audio Tersimpan Offline</strong>';
      const x = mkBtn(); x.textContent = "✕"; x.addEventListener("click", close); h.appendChild(x); box.appendChild(h);
      const items = list();
      const info = document.createElement("div"); info.style.cssText = "margin-bottom:8px;opacity:.85";
      info.textContent = items.length + " audio · terpakai " + fmt(totalBytes()) + " dari batas " + fmt(maxBytes()) + ". Audio ini diputar tanpa internet & tidak ikut terhapus saat aplikasi diperbarui.";
      box.appendChild(info);
      if (!items.length) { const e = document.createElement("div"); e.textContent = "Belum ada. Buka bacaan suara (🎵 MP3) lalu ketuk “💾 Simpan offline”."; box.appendChild(e); }
      items.forEach((it) => {
        const row = document.createElement("div"); row.style.cssText = "display:flex;align-items:center;gap:8px;padding:6px 0;border-bottom:1px dashed #d9c590";
        const t = document.createElement("div"); t.style.cssText = "flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap";
        let nm = it.title; if (!nm) { try { nm = decodeURIComponent(new URL(it.url).pathname.split("/").pop() || it.url); } catch (e) { nm = it.url; } }
        t.textContent = nm + " (" + fmt(it.size || 0) + ")"; t.title = it.url;
        const d = mkBtn(); d.textContent = "🗑"; d.title = "Hapus salinan ini";
        d.addEventListener("click", async () => { await remove(it.url); render(); });
        row.appendChild(t); row.appendChild(d); box.appendChild(row);
      });
      if (items.length) {
        const all = mkBtn(); all.style.marginTop = "10px"; all.textContent = "🗑 Hapus semua audio tersimpan";
        all.addEventListener("click", async () => { if (confirm("Hapus SEMUA audio yang tersimpan offline di perangkat ini?")) { await removeAll(); render(); } });
        box.appendChild(all);
      }
    }
    render();
  }
  function wireMenu() {
    const b = document.getElementById("audioOfflineBtn");
    if (!b || b.dataset.wired) return;
    b.dataset.wired = "1";
    b.addEventListener("click", () => { const mm = document.getElementById("moreMenu"); if (mm) mm.hidden = true; openManager(); });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", wireMenu); else wireMenu();

  window.AudioOffline = { isSavable, has, save, remove, removeAll, list, totalBytes, useCached, buildButton, buildBulkButton, openManager, maxBytes, _fmt: fmt };
})();
