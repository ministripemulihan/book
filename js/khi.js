// =====================================================================
// js/khi.js  (BARU book230) -- KATA-KATA HARI INI: kartu di halaman depan + halaman baca.
//
//  * Sumber: Google Sheet + Apps Script BARU (apps-script/KataHariIniCode.gs); URL-nya di CONFIG.KHI_APPS_SCRIPT_URL.
//    URL kosong = fitur tidak aktif (kartu tidak muncul).
//  * Kartu muncul di bawah "Pilih kitab di sebelah kiri, atau cari ayat / kata di atas." TANPA judul "Kata-kata Hari Ini" -- hanya nama
//    kategori terpilih (mis. "Firman Tuhan Hari Ini", dari kolom nama_tampil), kutipan pendek (dipotong rapi "…" kalau tidak muat),
//    dan tombol kecil: [📖 Baca] (masuk halaman baca) dan [⇄] (ganti kategori).
//  * Pilihan kategori disimpan di PENGATURAN PENGGUNA (setSetting "khiCategory": ikut tersinkron antar-perangkat). Kosong = bawaan
//    dari sheet (Pengaturan → kategori_awal, mis. FTH = "Firman Tuhan Hari Ini"). "none" = kartu disembunyikan.
//  * MODE per kategori (kolom "mode" di tab Kategori):
//      urut         : tiap perangkat mulai dari no 1 pada hari pertama, lalu tiap hari ganti ke no berikutnya (berputar bila habis)
//      hari_ke      : hari ke-N dalam tahun (4 Des = 339) -> item ke-N (berputar bila baris kurang dari N)
//      tanggal      : sesuai TANGGAL persis (kolom tanggal, atau kolom bulan + no = tanggal ke-N); bila hari ini tidak ada -> tanggal terdekat sebelumnya
//      acak_harian  : diacak tetapi tetap sama sepanjang satu hari   |   acak_bebas : acak tiap aplikasi dibuka
//  * OFFLINE: seluruh isi sheet disimpan di IndexedDB ("book_khi_v1"). Saat online, aplikasi mengecek "versi_data" (kecil) tiap dibuka
//    (maks. 1x/3 jam) dan mengunduh ulang HANYA bila versinya berubah -> FKKP bulan berikutnya masuk sendiri begitu diunggah.
//  * Halaman baca memakai ukuran & jenis huruf yang SAMA dengan Alkitab/Kidung (tombol A-/A+ di header & tombol Aa di sini).
//  * Teks dari sheet selalu dipasang lewat textContent (tidak pernah innerHTML).
// =====================================================================
(function () {
  "use strict";
  if (window.KHI) return;

  const DB_NAME = "book_khi_v1", STORE = "kv", KEY = "data", LS_STATE = "khi_state_v1";
  const CHECK_EVERY_MS = 3 * 3600 * 1000;
  const cfg = () => (typeof CONFIG !== "undefined" ? CONFIG : (window.CONFIG || {})); // CONFIG = const global (bukan properti window)
  const url = () => cfg().KHI_APPS_SCRIPT_URL || "";
  const enabled = () => /^https?:\/\//i.test(url());
  const el = (id) => document.getElementById(id);
  const pad = (n) => String(n).padStart(2, "0");

  let data = null;          // { versi, fetchedAt, pengaturan, kategori, data }
  const mem = { random: {}, reader: null };

  // ------------------------------------------------------------ penyimpanan
  function idb() {
    return new Promise((resolve, reject) => {
      if (typeof indexedDB === "undefined") return reject(new Error("no idb"));
      const r = indexedDB.open(DB_NAME, 1);
      r.onupgradeneeded = () => r.result.createObjectStore(STORE);
      r.onsuccess = () => resolve(r.result);
      r.onerror = () => reject(r.error);
    });
  }
  async function loadStored() {
    try {
      const db = await idb();
      return await new Promise((res) => { const q = db.transaction(STORE).objectStore(STORE).get(KEY); q.onsuccess = () => res(q.result || null); q.onerror = () => res(null); });
    } catch (e) { try { return JSON.parse(localStorage.getItem("khi_data_fallback") || "null"); } catch (e2) { return null; } }
  }
  async function saveStored(obj) {
    try {
      const db = await idb();
      await new Promise((res, rej) => { const tx = db.transaction(STORE, "readwrite"); tx.objectStore(STORE).put(obj, KEY); tx.oncomplete = res; tx.onerror = () => rej(tx.error); });
    } catch (e) { try { localStorage.setItem("khi_data_fallback", JSON.stringify(obj)); } catch (e2) { /* penuh -- abaikan */ } }
  }
  function state() { try { return JSON.parse(localStorage.getItem(LS_STATE) || "{}") || {}; } catch (e) { return {}; } }
  function saveState(s) { try { localStorage.setItem(LS_STATE, JSON.stringify(s)); } catch (e) { /* abaikan */ } }

  // ------------------------------------------------------------ tanggal & acak
  const iso = (d) => d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
  function utcDay(isoStr) { const [y, m, d] = isoStr.split("-").map(Number); return Date.UTC(y, m - 1, d) / 86400000; }
  const daysBetween = (a, b) => Math.round(utcDay(b) - utcDay(a));
  function dayOfYear(isoStr) { const y = isoStr.slice(0, 4); return daysBetween(y + "-01-01", isoStr) + 1; }
  function hashStr(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  const mod = (a, n) => ((a % n) + n) % n;
  function effDate(it) {
    if (it.tanggal) return it.tanggal;
    if (it.bulan && it.no != null) return it.bulan + "-" + pad(Math.max(1, Math.min(31, Math.round(it.no))));
    return "";
  }

  // ------------------------------------------------------------ memilih item
  function categories() { return data && Array.isArray(data.kategori) ? data.kategori.filter((k) => (data.data[k.kode] || []).length) : []; }
  function catByCode(c) { return categories().find((k) => k.kode === c) || null; }
  function listFor(cat) {
    const items = (data.data[cat.kode] || []).slice();
    if (cat.mode === "tanggal") items.sort((a, b) => (effDate(a) || "9999").localeCompare(effDate(b) || "9999"));
    return items;
  }
  // -> { cat, list, idx } untuk tanggal today (ISO). overrideIdx = navigasi manual di halaman baca.
  function pick(cat, today) {
    const list = listFor(cat), n = list.length;
    if (!n) return null;
    let idx = 0;
    if (cat.mode === "hari_ke") {
      const N = dayOfYear(today), byNo = list.findIndex((it) => it.no === N);
      idx = byNo >= 0 ? byNo : mod(N - 1, n);
    } else if (cat.mode === "tanggal") {
      let i = list.findIndex((it) => effDate(it) === today);
      if (i < 0) { let best = -1; list.forEach((it, k) => { const d = effDate(it); if (d && d <= today) best = k; }); i = best; }
      idx = i >= 0 ? i : 0;
    } else if (cat.mode === "acak_harian") {
      idx = hashStr(cat.kode + "|" + today) % n;
    } else if (cat.mode === "acak_bebas") {
      if (mem.random[cat.kode] == null) mem.random[cat.kode] = Math.floor(Math.random() * n);
      idx = mem.random[cat.kode] % n;
    } else { // urut -- mulai dari no 1 pada hari pertama di perangkat ini
      const st = state(); st.start = st.start || {};
      if (!st.start[cat.kode]) { st.start[cat.kode] = today; saveState(st); }
      idx = mod(daysBetween(st.start[cat.kode], today), n);
    }
    return { cat, list, idx };
  }

  // ------------------------------------------------------------ pilihan kategori (Pengaturan pengguna)
  function userCode() {
    try { if (typeof getSetting === "function") return getSetting(typeof currentUser !== "undefined" ? currentUser : null, "khiCategory") || ""; } catch (e) { /* abaikan */ }
    return "";
  }
  function chosenCat() {
    const u = userCode();
    if (u === "none") return null;
    return catByCode(u) || catByCode((data.pengaturan || {}).kategori_awal) || categories()[0] || null;
  }
  function setUserCode(code) {
    try { if (typeof setSetting === "function") setSetting(typeof currentUser !== "undefined" ? currentUser : null, "khiCategory", code); } catch (e) { /* abaikan */ }
  }

  // ------------------------------------------------------------ kartu halaman depan
  function emptyShowingDefault() {
    const es = el("emptyState"); if (!es || es.hidden) return false;
    const p = es.querySelector("p"); return !!p && /^Pilih kitab/.test(p.textContent || "");
  }
  function mk(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function hostCard() {
    let c = el("khiCard");
    if (!c) { c = mk("div", "khi-card"); c.id = "khiCard"; c.hidden = true; const es = el("emptyState"); if (es) es.appendChild(c); }
    return c;
  }
  function renderCard() {
    const card = hostCard();
    if (!data || !enabled() || !emptyShowingDefault()) { card.hidden = true; return; }
    const cat = chosenCat(); if (!cat) { card.hidden = true; return; }
    const pk = pick(cat, iso(new Date())); if (!pk) { card.hidden = true; return; }
    const it = pk.list[pk.idx];
    card.textContent = "";
    const cap = mk("div", "khi-cap"); cap.appendChild(mk("span", "khi-ico", cat.ikon || "📅")); cap.appendChild(mk("span", "", cat.nama));
    const body = mk("div", "khi-text");
    if (it.judul) body.appendChild(mk("div", "khi-title", it.judul));
    body.appendChild(mk("div", "khi-quote", it.kutipan || firstChars(it.isi, 200)));
    const ref = [it.referensi, it.sumber].filter(Boolean).join(" · ");
    card.appendChild(cap); card.appendChild(body);
    if (ref) card.appendChild(mk("div", "khi-ref", ref));
    const act = mk("div", "khi-actions");
    const read = mk("button", "khi-btn", "📖 Baca"); read.type = "button"; read.title = "Baca selengkapnya";
    const sw = mk("button", "khi-btn khi-btn-ghost", "⇄"); sw.type = "button"; sw.title = "Ganti jenis kata-kata yang tampil";
    read.addEventListener("click", () => openReader(cat.kode, pk.idx));
    body.addEventListener("click", () => openReader(cat.kode, pk.idx));
    sw.addEventListener("click", openPicker);
    act.appendChild(read); act.appendChild(sw); card.appendChild(act);
    card.hidden = false;
  }
  function firstChars(s, n) { s = String(s || "").replace(/\s+/g, " ").trim(); return s.length > n ? s.slice(0, n - 1) + "…" : s; }

  // ------------------------------------------------------------ halaman baca
  function panel() {
    let p = el("khiPanel");
    if (!p) {
      p = mk("div", "notes-panel khi-panel"); p.id = "khiPanel"; p.hidden = true;
      const anchor = el("notesPanel");
      if (anchor && anchor.parentNode) anchor.parentNode.insertBefore(p, anchor.nextSibling); else document.body.appendChild(p);
    }
    return p;
  }
  const MONTHS = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
  const DAYS = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
  function longDate(isoStr) { const [y, m, d] = isoStr.split("-").map(Number); return DAYS[new Date(y, m - 1, d).getDay()] + ", " + d + " " + MONTHS[m - 1] + " " + y; }

  function openReader(code, idx) {
    const cat = catByCode(code); if (!cat) return;
    const list = listFor(cat);
    mem.reader = { code, idx: Math.max(0, Math.min(list.length - 1, idx == null ? 0 : idx)), today: pick(cat, iso(new Date())).idx };
    if (typeof hideAllPanels === "function") hideAllPanels();
    const es = el("emptyState"); if (es) es.hidden = true;
    renderReader();
    const p = panel(); p.hidden = false;
    try { p.scrollIntoView({ block: "start" }); window.scrollTo(0, 0); } catch (e) { /* abaikan */ }
  }
  function closeReader() {
    mem.reader = null;
    const p = panel(); p.hidden = true;
    if (typeof showEmptyState === "function") showEmptyState(); else { const es = el("emptyState"); if (es) es.hidden = false; }
    renderCard();
  }
  function renderReader() {
    const r = mem.reader; if (!r) return;
    const cat = catByCode(r.code); if (!cat) return;
    const list = listFor(cat), it = list[r.idx]; if (!it) return;
    const p = panel(); p.textContent = "";
    // bar atas
    const bar = mk("div", "khi-bar");
    const back = mk("button", "khi-btn khi-btn-ghost", "← Kembali"); back.type = "button"; back.addEventListener("click", closeReader);
    const ttl = mk("div", "khi-bar-title", (cat.ikon ? cat.ikon + " " : "") + cat.nama);
    const fm = mk("button", "khi-btn khi-btn-ghost", "A-"); fm.type = "button"; fm.title = "Perkecil huruf";
    const fp = mk("button", "khi-btn khi-btn-ghost", "A+"); fp.type = "button"; fp.title = "Perbesar huruf";
    const ff = mk("button", "khi-btn khi-btn-ghost", "Aa"); ff.type = "button"; ff.title = "Ganti jenis huruf";
    fm.addEventListener("click", () => bump(-1)); fp.addEventListener("click", () => bump(1));
    ff.addEventListener("click", cycleFont);
    [back, ttl, fm, fp, ff].forEach((x) => bar.appendChild(x));
    p.appendChild(bar);
    // isi
    const art = mk("article", "khi-article");
    const d = effDate(it) || (cat.mode === "tanggal" ? "" : "");
    if (cat.mode === "tanggal" && d) art.appendChild(mk("div", "khi-date", longDate(d)));
    else if (r.idx === r.today) art.appendChild(mk("div", "khi-date", longDate(iso(new Date()))));
    if (it.judul) art.appendChild(mk("h2", "khi-h", it.judul));
    if (it.referensi) art.appendChild(mk("div", "khi-refline", it.referensi));
    const full = it.isi || it.kutipan;
    String(full).split(/\n{2,}/).forEach((para) => { const t = para.trim(); if (t) art.appendChild(mk("p", "khi-p", t)); });
    if (it.isi && it.kutipan && !String(it.isi).includes(it.kutipan.slice(0, 40))) { /* kutipan hanya tampil di kartu */ }
    if (it.sumber) art.appendChild(mk("div", "khi-source", "— " + it.sumber));
    p.appendChild(art);
    // navigasi
    const nav = mk("div", "khi-nav");
    const pv = mk("button", "khi-btn", "‹ Sebelumnya"); pv.type = "button";
    const nx = mk("button", "khi-btn", "Berikutnya ›"); nx.type = "button";
    const pos = mk("span", "khi-pos", (r.idx + 1) + " / " + list.length);
    pv.addEventListener("click", () => go(-1)); nx.addEventListener("click", () => go(1));
    nav.appendChild(pv); nav.appendChild(pos); nav.appendChild(nx);
    if (r.idx !== r.today) { const td = mk("button", "khi-btn khi-btn-ghost", "Hari ini"); td.type = "button"; td.addEventListener("click", () => { r.idx = r.today; renderReader(); }); nav.appendChild(td); }
    p.appendChild(nav);
  }
  function go(delta) {
    const r = mem.reader; if (!r) return; const cat = catByCode(r.code); if (!cat) return;
    const n = listFor(cat).length; r.idx = mod(r.idx + delta, n); renderReader();
    try { window.scrollTo(0, 0); } catch (e) { /* abaikan */ }
  }
  function bump(dir) {
    try {
      if (typeof applyFontSize === "function" && typeof CONFIG !== "undefined") {
        const cur = parseInt(localStorage.getItem(CONFIG.FONT_SIZE_STORAGE_KEY), 10) || CONFIG.FONT_SIZE_DEFAULT;
        applyFontSize(cur + dir * CONFIG.FONT_SIZE_STEP);
      }
    } catch (e) { /* abaikan */ }
  }
  function cycleFont() {
    try {
      if (typeof FONT_FAMILIES === "undefined" || typeof applyFontFamily !== "function") return;
      const cur = localStorage.getItem(FONT_FAMILY_STORAGE_KEY) || "default";
      const i = FONT_FAMILIES.findIndex((f) => f.id === cur);
      applyFontFamily(FONT_FAMILIES[(i + 1) % FONT_FAMILIES.length].id);
    } catch (e) { /* abaikan */ }
  }

  // ------------------------------------------------------------ dialog pilih kategori
  function openPicker() {
    if (!data) return;
    const old = el("khiPickerOverlay"); if (old) old.remove();
    const ov = mk("div", "simple-dialog-overlay"); ov.id = "khiPickerOverlay";
    const box = mk("div", "simple-dialog-box"); box.style.maxWidth = "420px";
    box.appendChild(mk("h3", "", "Tampilkan di halaman depan"));
    const cur = chosenCat(), curCode = userCode() === "none" ? "none" : (cur && cur.kode);
    const close = () => ov.remove();
    const rows = categories().map((c) => ({ code: c.kode, label: (c.ikon ? c.ikon + " " : "") + c.nama }));
    rows.push({ code: "none", label: "🚫 Jangan tampilkan" });
    rows.forEach((r) => {
      const lab = mk("label", ""); lab.style.cssText = "display:flex;gap:10px;align-items:center;padding:8px 2px;cursor:pointer";
      const rb = document.createElement("input"); rb.type = "radio"; rb.name = "khiCat"; rb.value = r.code; rb.checked = r.code === curCode;
      rb.addEventListener("change", () => { setUserCode(r.code); renderCard(); close(); });
      lab.appendChild(rb); lab.appendChild(mk("span", "", r.label)); box.appendChild(lab);
    });
    const info = mk("div", "simple-dialog-hint"); info.style.marginTop = "10px";
    const when = data.fetchedAt ? new Date(data.fetchedAt).toLocaleString() : "-";
    info.textContent = "Data tersimpan di perangkat (bisa dibaca offline). Versi: " + data.versi + " · diperbarui " + when + ".";
    box.appendChild(info);
    const act = mk("div", "simple-dialog-actions");
    const rf = mk("button", "chip-btn small", "🔄 Perbarui sekarang"); rf.type = "button";
    rf.addEventListener("click", async () => { rf.disabled = true; rf.textContent = "⏳ Memeriksa…"; const r = await refresh(true); rf.disabled = false; rf.textContent = r === "updated" ? "✅ Diperbarui" : r === "same" ? "✅ Sudah terbaru" : "⚠️ Tidak bisa terhubung"; });
    const cl = mk("button", "chip-btn small", "Tutup"); cl.type = "button"; cl.addEventListener("click", close);
    act.appendChild(rf); act.appendChild(cl); box.appendChild(act);
    ov.appendChild(box); ov.addEventListener("mousedown", (e) => { if (e.target === ov) close(); });
    document.body.appendChild(ov);
  }

  // ------------------------------------------------------------ sinkron
  async function getJson(params) {
    const ctl = typeof AbortController !== "undefined" ? new AbortController() : null;
    const t = ctl ? setTimeout(() => ctl.abort(), 25000) : null;
    try {
      const u = url() + (url().indexOf("?") >= 0 ? "&" : "?") + new URLSearchParams(Object.assign({}, params, { _: Date.now() })).toString();
      const res = await fetch(u, { method: "GET", cache: "no-store", signal: ctl ? ctl.signal : undefined });
      if (!res.ok) throw new Error("HTTP " + res.status);
      const j = await res.json();
      if (!j || j.ok === false) throw new Error((j && j.error) || "respons tidak valid");
      return j;
    } finally { if (t) clearTimeout(t); }
  }
  let refreshing = null;
  // -> "updated" | "same" | "offline" | "disabled"
  function refresh(force) {
    if (!enabled()) return Promise.resolve("disabled");
    if (refreshing) return refreshing;
    refreshing = (async () => {
      try {
        if (typeof navigator !== "undefined" && navigator.onLine === false) return "offline";
        const st = state();
        if (!force && data && st.lastCheck && Date.now() - st.lastCheck < CHECK_EVERY_MS) return "same";
        let remoteVer = null;
        try { remoteVer = String((await getJson({ action: "version" })).versi); } catch (e) { return "offline"; }
        st.lastCheck = Date.now(); saveState(st);
        if (data && String(data.versi) === remoteVer) return "same";
        const all = await getJson({ action: "all" });
        data = { versi: String(all.versi), fetchedAt: new Date().toISOString(), pengaturan: all.pengaturan || {}, kategori: all.kategori || [], data: all.data || {} };
        await saveStored(data);
        renderCard();
        if (mem.reader) renderReader();
        return "updated";
      } catch (e) { return "offline"; }
      finally { refreshing = null; }
    })();
    return refreshing;
  }

  // ------------------------------------------------------------ mulai
  let started = false;
  async function init() {
    if (started) return; started = true;
    const es = el("emptyState");
    if (es && typeof MutationObserver !== "undefined") {
      // hanya memantau atribut hidden milik #emptyState & isi <p> pesannya (BUKAN kartu sendiri -> tidak berputar-putar)
      const mo = new MutationObserver(() => renderCard());
      mo.observe(es, { attributes: true, attributeFilter: ["hidden"] });
      const pp = es.querySelector("p"); if (pp) mo.observe(pp, { childList: true, characterData: true });
    }
    if (!enabled()) return;
    data = await loadStored();
    renderCard();
    refresh(false);
    window.addEventListener("online", () => refresh(false));
    document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") refresh(false); });
  }
  const boot = () => setTimeout(init, 1200);
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();

  window.KHI = { init, refresh, renderCard, openReader, closeReader, openPicker, pick, effDate, dayOfYear, categories, _setData(d) { data = d; }, _getData() { return data; }, _resetStarted() { started = false; } };
})();
