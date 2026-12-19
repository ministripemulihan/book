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
//  * book236: (a) tombol 📋 Salin di kartu & halaman baca (+ ↗️ Bagikan bila perangkat mendukung); (b) menu ⋮ → "📅 Kata-kata Hari Ini" membuka
//    pilihan jenis + "Perbarui sekarang" -- ini juga cara MENAMPILKAN LAGI kartu yang disembunyikan (plus tautan kecil di halaman depan);
//    (c) administrator: menu ⋮ → "✍️ Kelola Kata-kata Hari Ini" untuk MENAMBAH kata-kata & kategori/tab baru langsung ke Google Sheet
//    (butuh ADMIN_KEY di Apps Script, lihat apps-script/KataHariIniCode.gs).
// =====================================================================
(function () {
  "use strict";
  if (window.KHI) return;

  const DB_NAME = "book_khi_v1", STORE = "kv", KEY = "data", LS_STATE = "khi_state_v1";
  // book237 -- dulu 3 jam (aplikasi tampak "tidak update" setelah Sheet diubah). Sekarang maks 1x/menit tiap dibuka / kembali terlihat / online, plus cek tiap 5 menit
  // selama halaman terbuka. Yang dikirim hanya permintaan "versi" kecil; data penuh diunduh HANYA bila versinya berubah.
  const CHECK_EVERY_MS = 60 * 1000, POLL_EVERY_MS = 5 * 60 * 1000;
  const cfg = () => (typeof CONFIG !== "undefined" ? CONFIG : (window.CONFIG || {})); // CONFIG = const global (bukan properti window)
  const url = () => cfg().KHI_APPS_SCRIPT_URL || "";
  const enabled = () => /^https?:\/\//i.test(url());
  const el = (id) => document.getElementById(id);
  const pad = (n) => String(n).padStart(2, "0");

  let data = null;          // { versi, fetchedAt, pengaturan, kategori, data }
  const mem = { random: {}, reader: null, card: null, cardDir: 0 }; // book242: card = { code, idx } bila kartu depan digeser dari item hari ini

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

  // ------------------------------------------------------------ book250 -- TANDA "TERAKHIR DIBACA" (tersimpan di perangkat, waktu ditampilkan dalam WIB)
  // Dicatat saat sebuah kata-kata dibuka di halaman baca. Yang ditampilkan = waktu pembukaan SEBELUMNYA (sebelum dicatat ulang).
  const LS_READ = "khi_read_v1", READ_MAX = 500;
  function readMap() { try { return JSON.parse(localStorage.getItem(LS_READ) || "{}") || {}; } catch (e) { return {}; } }
  function itemId(cat, it) { const d = effDate(it); return cat.kode + "|" + (d ? d + " " + (it.jam || "") : "") + "|" + hashStr(String(it.judul || "") + "\n" + String(it.isi || it.kutipan || "").slice(0, 120)).toString(36); }
  function lastRead(cat, it) { return +readMap()[itemId(cat, it)] || 0; }
  function markRead(cat, it) {
    try {
      const m = readMap(); m[itemId(cat, it)] = Date.now(); const ks = Object.keys(m);
      if (ks.length > READ_MAX) ks.sort((a, b) => m[a] - m[b]).slice(0, ks.length - READ_MAX).forEach((k) => { delete m[k]; });
      localStorage.setItem(LS_READ, JSON.stringify(m));
    } catch (e) { /* abaikan */ }
  }
  function fmtWib(ts) { const t = new Date(ts + 7 * 3600 * 1000); return t.getUTCDate() + " " + MONTHS[t.getUTCMonth()].slice(0, 3) + " " + t.getUTCFullYear() + " · " + pad(t.getUTCHours()) + ":" + pad(t.getUTCMinutes()) + " WIB"; }
  function fmtAirKey(k) { const [y, m, d] = String(k).slice(0, 10).split("-").map(Number); return d + " " + MONTHS[m - 1].slice(0, 3) + " " + y + " · " + (String(k).slice(11) || "00:00") + " WIB"; }
  function lastReadText(ts) {
    if (!ts) return "🆕 Belum pernah dibaca";
    const t0 = new Date(ts + 7 * 3600 * 1000), d0 = t0.getUTCFullYear() + "-" + pad(t0.getUTCMonth() + 1) + "-" + pad(t0.getUTCDate());
    const df = daysBetween(d0, wibDate()), rel = df <= 0 ? "hari ini" : df === 1 ? "kemarin" : df + " hari lalu";
    return "🕘 Terakhir dibaca: " + fmtWib(ts) + " (" + rel + ")";
  }

  // ------------------------------------------------------------ tanggal & acak
  const iso = (d) => d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
  function utcDay(isoStr) { const [y, m, d] = isoStr.split("-").map(Number); return Date.UTC(y, m - 1, d) / 86400000; }
  const daysBetween = (a, b) => Math.round(utcDay(b) - utcDay(a));
  function dayOfYear(isoStr) { const y = isoStr.slice(0, 4); return daysBetween(y + "-01-01", isoStr) + 1; }
  function hashStr(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  const mod = (a, n) => ((a % n) + n) % n;
  // book244 -- JADWAL TAYANG (kategori bermode "tanggal"): "2026-12-01 10:00" = tampil mulai jam 10:00 WIB; "2026-12-01" = mulai 00:00 WIB. Jam selalu WIB (UTC+7),
  // TIDAK bergantung zona waktu perangkat. Item yang belum waktunya tidak masuk daftar (tidak tampil di kartu, tidak bisa digeser/dibuka).
  function wibNow() { const t = new Date(Date.now() + 7 * 3600 * 1000); return { date: t.getUTCFullYear() + "-" + pad(t.getUTCMonth() + 1) + "-" + pad(t.getUTCDate()), time: pad(t.getUTCHours()) + ":" + pad(t.getUTCMinutes()) }; }
  const wibDate = () => wibNow().date;
  const wibKey = () => { const w = wibNow(); return w.date + " " + w.time; };
  function airKey(it) { const d = effDate(it); return d ? d + " " + (it.tanggal && it.jam ? it.jam : "00:00") : ""; }
  const isShown = (cat, it, nowKey) => cat.mode !== "tanggal" || !airKey(it) || airKey(it) <= nowKey;
  function effDate(it) {
    if (it.tanggal) return it.tanggal;
    if (it.bulan && it.no != null) return it.bulan + "-" + pad(Math.max(1, Math.min(31, Math.round(it.no))));
    return "";
  }

  // ------------------------------------------------------------ memilih item
  function categories() { if (!(data && Array.isArray(data.kategori))) return []; const nk = wibKey(); return data.kategori.filter((k) => (data.data[k.kode] || []).some((it) => isShown(k, it, nk))); }
  function catByCode(c) { return categories().find((k) => k.kode === c) || null; }
  function listFor(cat, nowKey) {
    nowKey = nowKey || wibKey();
    const items = (data.data[cat.kode] || []).filter((it) => isShown(cat, it, nowKey));
    if (cat.mode === "tanggal") items.sort((a, b) => (airKey(a) || "9999").localeCompare(airKey(b) || "9999"));
    return items;
  }
  // -> { cat, list, idx } untuk tanggal today (ISO). overrideIdx = navigasi manual di halaman baca.
  function pick(cat, today) {
    // book244 -- today = tanggal WIB sekarang -> jam sekarang ikut dihitung; tanggal lain (mis. uji/pratinjau) = dianggap sampai akhir hari itu.
    const nowKey = today === wibDate() ? wibKey() : today + " 23:59";
    const list = listFor(cat, nowKey), n = list.length;
    if (!n) return null;
    let idx = 0;
    if (cat.mode === "hari_ke") {
      const N = dayOfYear(today), byNo = list.findIndex((it) => it.no === N);
      idx = byNo >= 0 ? byNo : mod(N - 1, n);
    } else if (cat.mode === "tanggal") {
      let best = -1, bestKey = ""; // yang tayang terbaru (<= sekarang); kembar waktu -> yang pertama
      list.forEach((it, k) => { const a = airKey(it); if (a && a <= nowKey && (best < 0 || a > bestKey)) { best = k; bestKey = a; } });
      idx = best >= 0 ? best : 0;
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
    // book238 -- urutan bawaan untuk TAMU / pengguna pertama kali: pilihan akun -> kategori_awal di Sheet -> "FTH" -> tab "FirmanTuhan" -> kategori pertama.
    // Kategori bermode "urut" selalu mulai dari no 1 pada hari pertama perangkat itu.
    return catByCode(u) || catByCode((data.pengaturan || {}).kategori_awal) || catByCode("FTH")
      || categories().find((k) => /^firmantuhan$/i.test(String(k.tab || "").replace(/\s+/g, ""))) || categories()[0] || null;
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
  // ---- salin ke clipboard (book236) ----
  async function copyText(text) {
    try { if (navigator.clipboard && window.isSecureContext) { await navigator.clipboard.writeText(text); return true; } } catch (e) { /* coba cara lama */ }
    try {
      const ta = document.createElement("textarea"); ta.value = text; ta.setAttribute("readonly", ""); ta.style.cssText = "position:fixed;opacity:0;left:-999px;top:0";
      document.body.appendChild(ta); ta.select(); ta.setSelectionRange(0, text.length);
      const ok = document.execCommand("copy"); ta.remove(); return !!ok;
    } catch (e) { return false; }
  }
  function itemAsText(it, full) {
    const parts = [];
    if (it.judul) parts.push(it.judul);
    parts.push(full ? (it.isi || it.kutipan) : (it.kutipan || firstChars(it.isi, 300)));
    const tail = [it.referensi, it.sumber].filter(Boolean).join(" · ");
    if (tail) parts.push("— " + tail);
    return parts.join("\n\n");
  }
  // ------------------------------------------------------------ book251 -- BOOKMARK PER AKUN (🔖)
  // Tombol 🔖 menyimpan SALINAN LENGKAP kata-kata (bukan hanya penunjuk) ke PENGATURAN AKUN pengguna yang sedang login ("khiBookmarks" di setSetting/getSetting,
  // js/settings.js): tersimpan lokal per username (bisa dibaca OFFLINE) dan ikut tersinkron ke Google Sheet -> muncul juga di perangkat lain bila login dengan akun yang sama.
  // Tiap pengguna punya daftar sendiri. Karena yang disimpan SALINAN, kata-kata itu TETAP TAMPIL walau barisnya sudah dihapus dari Google Sheet pusat;
  // kata-kata yang TIDAK di-bookmark hilang dari aplikasi begitu pusat menghapusnya (refresh() mengganti seluruh data tersimpan).
  // Kunci singkat per entri: id=itemId, k=kode kategori, n=nama kategori, i=ikon, j=judul, q=kutipan, t=isi lengkap, r=referensi, s=sumber, d=tanggal, h=jam, at=waktu simpan (ms).
  const BM_KEY = "khiBookmarks", BM_MAX_CHARS = 30000, BM_ISI_MAX = 6000; // batas total supaya sel pengaturan di Google Sheet (maks 50.000 huruf) tidak penuh
  function bmUser() { try { return typeof currentUser !== "undefined" ? currentUser : null; } catch (e) { return null; } }
  function bmList() { try { if (typeof getSetting === "function") { const v = getSetting(bmUser(), BM_KEY); return Array.isArray(v) ? v : []; } } catch (e) { /* abaikan */ } return []; }
  function bmSave(list) { try { if (typeof setSetting === "function") { setSetting(bmUser(), BM_KEY, list); return true; } } catch (e) { /* abaikan */ } return false; }
  function bmSnap(cat, it) {
    return { id: itemId(cat, it), k: cat.kode, n: cat.nama || cat.kode, i: cat.ikon || "", j: String(it.judul || ""), q: String(it.kutipan || ""), t: String(it.isi || "").slice(0, BM_ISI_MAX),
      r: String(it.referensi || ""), s: String(it.sumber || ""), d: effDate(it) || "", h: String(it.jam || ""), at: Date.now() };
  }
  function bmIsOn(cat, it) { const id = itemId(cat, it); return bmList().some((b) => b && b.id === id); }
  // -> true = sekarang ter-bookmark, false = bookmark dicabut, null = gagal (penuh / tidak bisa menyimpan)
  function bmToggle(cat, it) {
    const id = itemId(cat, it), list = bmList();
    if (list.some((b) => b && b.id === id)) { bmSave(list.filter((b) => b && b.id !== id)); return false; }
    const next = [bmSnap(cat, it)].concat(list); // yang terbaru di atas
    if (JSON.stringify(next).length > BM_MAX_CHARS) { toast("Bookmark penuh — hapus beberapa bookmark lama dulu"); return null; }
    return bmSave(next) ? true : null;
  }
  function bmButton(cat, it, ghost) {
    const b = mk("button", "khi-btn" + (ghost === false ? "" : " khi-btn-ghost") + " khi-bm-btn"); b.type = "button";
    const paint = () => { const on = bmIsOn(cat, it); b.textContent = on ? "🔖 Tersimpan" : "🔖 Simpan"; b.classList.toggle("on", on); b.title = on ? "Sudah di bookmark akun Anda — ketuk untuk mencabut" : "Simpan ke bookmark akun Anda (tetap bisa dibaca walau nanti dihapus dari pusat)"; };
    paint();
    b.addEventListener("click", (ev) => { ev.stopPropagation(); const r = bmToggle(cat, it); if (r === true) toast("🔖 Disimpan di bookmark akun Anda"); else if (r === false) toast("Bookmark dicabut"); paint(); });
    return b;
  }
  function bmLiveIds() { // id semua kata-kata yang MASIH ada di data pusat (termasuk yang belum waktunya tayang); null bila data belum ada
    if (!(data && Array.isArray(data.kategori))) return null;
    const s = new Set(); data.kategori.forEach((c) => (data.data[c.kode] || []).forEach((it) => s.add(itemId(c, it)))); return s;
  }
  function bmAsText(b) { return [b.j, b.t || b.q, (b.r || b.s) ? "— " + [b.r, b.s].filter(Boolean).join(" · ") : ""].filter(Boolean).join("\n\n"); }
  function openBookmarks() {
    const old = el("khiBookmarkOverlay"); if (old) old.remove();
    const ov = mk("div", "simple-dialog-overlay"); ov.id = "khiBookmarkOverlay";
    const box = mk("div", "simple-dialog-box khi-bm-box"); box.style.maxWidth = "560px"; box.style.maxHeight = "86vh"; box.style.overflowY = "auto";
    const close = () => ov.remove();
    ov.addEventListener("click", (ev) => { if (ev.target === ov) close(); });
    const draw = () => {
      box.textContent = "";
      const list = bmList(), live = bmLiveIds();
      box.appendChild(mk("h3", "", "🔖 Bookmark saya (" + list.length + ")"));
      box.appendChild(mk("div", "simple-dialog-hint", "Tersimpan di akun Anda dan di perangkat ini, jadi tetap bisa dibaca tanpa internet — juga bila kata-kata itu sudah dihapus dari Google Sheet pusat."));
      if (!list.length) box.appendChild(mk("p", "khi-bm-empty", "Belum ada. Ketuk “🔖 Simpan” di kartu atau halaman baca."));
      list.forEach((b) => {
        const row = mk("div", "khi-bm-row");
        row.appendChild(mk("div", "khi-bm-cap", (b.i ? b.i + " " : "") + (b.n || b.k) + (b.d ? " · " + b.d + (b.h ? " " + b.h : "") : "")));
        if (b.j) row.appendChild(mk("div", "khi-bm-title", b.j));
        row.appendChild(mk("div", "khi-bm-text", b.t || b.q));
        const tail = [b.r, b.s].filter(Boolean).join(" · "); if (tail) row.appendChild(mk("div", "khi-ref", tail));
        const gone = live ? !live.has(b.id) : false;
        row.appendChild(mk("div", "khi-bm-state" + (gone ? " gone" : ""), live ? (gone ? "📌 Sudah tidak ada di pusat — ini salinan milik Anda" : "✅ Masih ada di pusat") : "📴 Data pusat belum termuat — menampilkan salinan Anda"));
        const act = mk("div", "khi-actions");
        const cp = mk("button", "khi-btn khi-btn-ghost", "📋 Salin"); cp.type = "button"; wireCopy(cp, () => bmAsText(b), "📋 Salin");
        const rm = mk("button", "khi-btn khi-btn-ghost", "🗑️ Hapus"); rm.type = "button"; rm.title = "Hapus dari bookmark saya";
        rm.addEventListener("click", () => { bmSave(bmList().filter((x) => x && x.id !== b.id)); try { renderCard(); } catch (e) { /* abaikan */ } draw(); });
        act.appendChild(cp);
        if (!gone && live) { // masih ada di pusat & sudah tayang -> bisa dibuka di halaman baca
          const c0 = (data.kategori || []).find((c) => c.kode === b.k), cat = c0 && catByCode(c0.kode);
          if (cat) { const lst = listFor(cat), ix = lst.findIndex((it) => itemId(cat, it) === b.id); if (ix >= 0) { const rd = mk("button", "khi-btn", "📖 Baca"); rd.type = "button"; rd.addEventListener("click", () => { close(); openReader(cat.kode, ix); }); act.appendChild(rd); } }
        }
        act.appendChild(rm); row.appendChild(act); box.appendChild(row);
      });
      const cl = mk("button", "khi-btn", "Tutup"); cl.type = "button"; cl.addEventListener("click", close); box.appendChild(cl);
    };
    ov.appendChild(box); document.body.appendChild(ov); draw();
    refresh(false).then((r) => { if (r === "updated" && ov.isConnected) draw(); }, () => {}); // data pusat terbaru -> status "masih ada / sudah tidak ada" ikut diperbarui
  }

  function wireCopy(btn, getText, idleLabel) {
    btn.addEventListener("click", async (ev) => {
      ev.stopPropagation();
      const ok = await copyText(getText());
      const old = idleLabel; btn.textContent = ok ? "✅ Tersalin" : "⚠️ Gagal salin";
      clearTimeout(btn.__t); btn.__t = setTimeout(() => { btn.textContent = old; }, 1600);
    });
  }
  // ---- menu ⋮ (book236) ----
  function adminAllowed() { try { return (typeof isAdministrator === "function" && !!isAdministrator()) || (typeof hasPerm === "function" && hasPerm("khi")); } catch (e) { return false; } } // book238: + izin "khi" (kolom Izin di Sheet Pengguna)
  function syncMenu() {
    const m = el("khiMenuBtn"), a = el("khiAdminBtn");
    if (m) m.hidden = !enabled();
    if (a) a.hidden = !(enabled() && adminAllowed());
  }
  function closeMoreMenu() { const mm = el("moreMenu"); if (mm) mm.hidden = true; }
  function hostShowLink() {
    let b = el("khiShowLink");
    if (!b) { b = mk("button", "khi-showlink", "📅 Tampilkan kata-kata hari ini"); b.id = "khiShowLink"; b.type = "button"; b.hidden = true; b.addEventListener("click", () => { setUserCode(""); renderCard(); }); const es = el("emptyState"); if (es) es.appendChild(b); }
    return b;
  }
  function hostCard() {
    let c = el("khiCard");
    if (!c) { c = mk("div", "khi-card"); c.id = "khiCard"; c.hidden = true; const es = el("emptyState"); if (es) es.appendChild(c); }
    return c;
  }
  function renderCard() {
    const card = hostCard(), link = hostShowLink();
    syncMenu();
    link.hidden = true;
    if (!data || !enabled() || !emptyShowingDefault()) { card.hidden = true; if (sp.key && !mem.reader) stopSpeech(); return; }
    let cat = chosenCat();
    if (!cat) { card.hidden = true; link.hidden = userCode() !== "none"; return; } // disembunyikan pengguna -> tautan kecil untuk menampilkan lagi
    const todayIso = wibDate();
    let pk = pick(cat, todayIso);
    // book242 -- kartu depan bisa digeser (‹ › / panah keyboard / geser sentuh) ke slide sebelum/sesudahnya, juga lintas tab
    if (mem.card) { const c2 = catByCode(mem.card.code), pk2 = c2 ? pick(c2, todayIso) : null; if (pk2) { cat = c2; pk = pk2; } else mem.card = null; }
    if (!pk) { card.hidden = true; return; }
    const shownIdx = (mem.card && mem.card.code === cat.kode) ? mod(mem.card.idx, pk.list.length) : pk.idx;
    const it = pk.list[shownIdx];
    mem.shown = { code: cat.kode, idx: shownIdx }; // book246 -- item yang sedang tampil di kartu depan (untuk ▶️ header)
    if (sp.key && sp.key !== "c|" + cat.kode + ":" + shownIdx) stopSpeech(); // kartu digeser -> bacaan suara berhenti
    card.textContent = "";
    const cap = mk("div", "khi-cap"); cap.appendChild(mk("span", "khi-ico", cat.ikon || "📅")); cap.appendChild(mk("span", "", cat.nama));
    const body = mk("div", "khi-text" + (mem.cardDir > 0 ? " khi-in-r" : mem.cardDir < 0 ? " khi-in-l" : ""));
    mem.cardDir = 0;
    // book252 -- kartu depan punya bacaan suara SENDIRI (singkat: judul + kutipan + referensi); isi panjang hanya dibacakan di halaman baca
    const ccnt = { n: 0 };
    if (it.judul) { const te = mk("div", "khi-title"); fillSentences(te, it.judul, ccnt); body.appendChild(te); }
    { const qe = mk("div", "khi-quote"); fillSentences(qe, it.kutipan || firstChars(it.isi, 200), ccnt); body.appendChild(qe); }
    const ref = [it.referensi, it.sumber].filter(Boolean).join(" · ");
    // book238 -- penanda jenis: ✅ = tersimpan di perangkat, bisa dibaca OFFLINE (memperbarui dari Sheet butuh internet 🌐)
    const tagOff = mk("span", "khi-offtag", "✅"); tagOff.title = "Offline ✅ — kata-kata ini sudah tersimpan di perangkat dan bisa dibaca tanpa internet. Memperbarui dari Google Sheet butuh internet 🌐.";
    tagOff.setAttribute("aria-label", "Bisa dibaca offline"); card.appendChild(tagOff);
    card.appendChild(cap); card.appendChild(body);
    if (ref) { const re = mk("div", "khi-ref"); fillSentences(re, ref, ccnt); card.appendChild(re); }
    card.appendChild(mk("div", "khi-lastread", lastReadText(lastRead(cat, it)))); // book250
    if (typeof navigator !== "undefined" && navigator.onLine === false) card.appendChild(mk("div", "khi-offnote", "📴 Sedang offline — menampilkan data tersimpan"));
    const act = mk("div", "khi-actions");
    const read = mk("button", "khi-btn", "📖 Baca"); read.type = "button"; read.title = "Baca selengkapnya";
    const sw = mk("button", "khi-btn khi-btn-ghost", "⇄"); sw.type = "button"; sw.title = "Ganti jenis kata-kata yang tampil / sembunyikan / perbarui";
    const cp = mk("button", "khi-btn khi-btn-ghost", "📋 Salin"); cp.type = "button"; cp.title = "Salin kata-kata ini (untuk ditempel di WhatsApp, dll.)";
    wireCopy(cp, () => itemAsText(it, false), "📋 Salin");
    read.addEventListener("click", () => openReader(cat.kode, shownIdx));
    body.addEventListener("click", () => openReader(cat.kode, shownIdx));
    sw.addEventListener("click", openPicker);
    const rf = mk("button", "khi-btn khi-btn-ghost", "🔄"); rf.type = "button"; rf.title = "Perbarui dari Google Sheet sekarang";
    rf.addEventListener("click", async (ev) => { ev.stopPropagation(); rf.textContent = "⏳"; const r = await refresh(true); rf.textContent = r === "updated" ? "✅" : r === "same" ? "✔️" : "⚠️"; setTimeout(() => { rf.textContent = "🔄"; }, 1600); });
    act.appendChild(read); act.appendChild(cp); act.appendChild(bmButton(cat, it)); act.appendChild(sw); act.appendChild(rf); card.appendChild(act); // book251 -- 🔖
    { const prow = mk("div", "khi-actions khi-playrow"); mediaButtons(cat, it, shownIdx, "c", true).forEach((x) => prow.appendChild(x)); card.appendChild(prow); mediaSync(cat, it); } // book254 -- 🔊 Suara · 📺 YouTube · 🎧 SoundCloud
    // book242 -- baris kontrol kartu: ‹ posisi › (+ Hari ini) di kiri; A- A+ ↔ (huruf & lebar, BERLAKU juga di halaman baca) di kanan
    const ctl = mk("div", "khi-cardctl");
    const cpv = mk("button", "khi-btn khi-btn-ghost", "‹"); cpv.type = "button"; cpv.title = "Kata-kata sebelumnya (papan ketik: ←)";
    const cnx = mk("button", "khi-btn khi-btn-ghost", "›"); cnx.type = "button"; cnx.title = "Kata-kata berikutnya (papan ketik: →)";
    cpv.addEventListener("click", (ev) => { ev.stopPropagation(); cardGo(-1); }); cnx.addEventListener("click", (ev) => { ev.stopPropagation(); cardGo(1); });
    const cpos = mk("span", "khi-pos", (shownIdx + 1) + " / " + pk.list.length + (mem.card ? "" : " · hari ini"));
    ctl.appendChild(cpv); ctl.appendChild(cpos); ctl.appendChild(cnx);
    if (mem.card) { const td = mk("button", "khi-btn khi-btn-ghost", "Hari ini"); td.type = "button"; td.addEventListener("click", (ev) => { ev.stopPropagation(); mem.card = null; renderCard(); }); ctl.appendChild(td); }
    ctl.appendChild(mk("span", "khi-spacer"));
    ctl.appendChild(sizeBtn_("A-", "Perkecil huruf", () => bump(-1))); ctl.appendChild(sizeBtn_("A+", "Perbesar huruf", () => bump(1))); ctl.appendChild(widthBtn_());
    card.appendChild(ctl);
    wireCardNav();
    card.hidden = false;
    if (sp.key === cardKey()) speechUI(false); // kartu digambar ulang saat dibacakan -> stabilo dipasang lagi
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
    mem.reader = { code, idx: Math.max(0, Math.min(list.length - 1, idx == null ? 0 : idx)), today: (pick(cat, wibDate()) || { idx: 0 }).idx, dir: 0 };
    wireSwipe(); wireFull();
    if (typeof hideAllPanels === "function") hideAllPanels();
    const es = el("emptyState"); if (es) es.hidden = true;
    renderReader();
    const p = panel(); p.hidden = false;
    try { p.scrollIntoView({ block: "start" }); window.scrollTo(0, 0); } catch (e) { /* abaikan */ }
  }
  // ------------------------------------------------------------ BACA SUARA (book245-248) -- tombol ▶️ header + tombol ⏸ mengambang (bisa digeser) + stabilo kuning per KATA + ketuk kalimat
  // Memakai suara/bahasa/kecepatan yang sama dengan Alkitab (ttsSettings + pickVoice() di js/app.js; suara Google bila ada).
  // Halaman baca membungkus tiap KALIMAT (judul, referensi, isi) dalam <span class="khi-s" data-i>; urutan span = urutan yang dibacakan.
  // Kalimat yang sedang dibaca diberi stabilo kuning (.khi-cur). Ketuk kalimat = baca dari situ. Jeda = berhenti di kalimat itu, ▶️ lagi = lanjut dari kalimat yang sama
  // (speechSynthesis.pause() tidak andal di HP). Pindah slide / Kembali / ⏹ = berhenti.
  const sp = { chunks: null, i: 0, playing: false, key: "", seq: 0, hl: false, timer: null, wu: null, wk: -1 };
  // book252 -- LAYAR TETAP MENYALA selama KHI dibacakan (memakai requestWakeLock/releaseWakeLock milik js/app.js, sama seperti Alkitab).
  // Sebelumnya KHI tidak meminta wake lock sama sekali -> layar HP padam sesuai pengaturan HP (mis. 15 detik) dan suara ikut terputus.
  // Dilepas saat jeda / berhenti / selesai, sehingga setelah habis dibaca layar HP boleh padam seperti biasa.
  let wakeOn = false;
  function wakeStart() { if (wakeOn) return; wakeOn = true; try { if (typeof requestWakeLock === "function") requestWakeLock(); } catch (e) { /* abaikan */ } }
  function wakeStop() { if (!wakeOn) return; wakeOn = false; try { if (typeof releaseWakeLock === "function") releaseWakeLock(); } catch (e) { /* abaikan */ } }
  const speechOk = () => typeof SpeechSynthesisUtterance !== "undefined" && typeof window !== "undefined" && "speechSynthesis" in window;
  function sentSegs(t) {
    t = String(t || ""); if (!t.trim()) return [];
    let segs = null; try { segs = typeof TtsSync !== "undefined" ? TtsSync.splitSegments(t) : null; } catch (e) { segs = null; }
    if (!segs || !segs.length) return [{ start: 0, end: t.length }];
    return segs.map((x) => ({ start: x.start, end: x.end })).filter((x) => t.slice(x.start, x.end).trim());
  }
  // isi elemen e dengan teks t; tiap kalimat dibungkus span.khi-s bernomor (cnt.n berjalan)
  function fillSentences(e, t, cnt) {
    t = String(t || ""); let pos = 0;
    sentSegs(t).forEach((g) => {
      if (g.start > pos) e.appendChild(document.createTextNode(t.slice(pos, g.start)));
      const s = mk("span", "khi-s", t.slice(g.start, g.end)); s.dataset.i = String(cnt.n++); e.appendChild(s); pos = g.end;
    });
    if (pos < t.length) e.appendChild(document.createTextNode(t.slice(pos)));
  }
  const scope = () => (mem.reader ? panel() : hostCard()); // book252 -- kartu depan & halaman baca dibacakan terpisah
  const cardKey = () => (mem.shown ? "c|" + mem.shown.code + ":" + mem.shown.idx : "");
  const domChunks = () => Array.from(scope().querySelectorAll(".khi-s")).map((x) => x.textContent.trim());
  // book248 -- stabilo per KATA: kalimat yang dibaca = kuning lembut (.khi-cur), kata yang sedang diucapkan = kuning tegas
  // (CSS Custom Highlight "khi-word", warna sama dengan "tts-word" di Alkitab). Mesin suara yang mengirim onboundary dipakai apa adanya;
  // bila tidak, posisi kata diperkirakan dari panjang kalimat & kecepatan bicara (ttsCal milik Alkitab, ikut belajar).
  const wordHlOk = () => typeof window !== "undefined" && !!window.CSS && !!CSS.highlights && typeof Highlight !== "undefined";
  let userScrollAt = 0, scrollWired = false;
  const userScrolling = () => Date.now() - userScrollAt < 4000; // pembaca sedang menggulir sendiri -> layar tidak merebut
  function wireUserScroll() { if (scrollWired) return; scrollWired = true; ["wheel", "touchmove"].forEach((n) => window.addEventListener(n, () => { userScrollAt = Date.now(); }, { passive: true })); }
  function wordClear() { sp.wu = null; sp.wk = -1; try { if (window.CSS && CSS.highlights) CSS.highlights.delete("khi-word"); } catch (e) { /* abaikan */ } }
  function wordSet(k) {
    const u = sp.wu && sp.wu[k]; if (!u || sp.wk === k) return; sp.wk = k;
    if (!wordHlOk() || !u.makeRange) return;
    try {
      const r = u.makeRange(); CSS.highlights.set("khi-word", new Highlight(r));
      if (userScrolling()) return;
      const b = r.getBoundingClientRect();
      if (b && (b.top < 120 || b.bottom > (window.innerHeight || 700) - 110)) { const n = r.startContainer && r.startContainer.parentElement; if (n) { try { n.scrollIntoView({ block: "center", behavior: "smooth" }); } catch (x) { n.scrollIntoView(); } } }
    } catch (e) { /* abaikan */ }
  }
  function killTick() { if (sp.timer) { clearInterval(sp.timer); sp.timer = null; } }
  const langPre = () => String((typeof ttsSettings !== "undefined" && ttsSettings.lang) || "id-ID").slice(0, 2).toLowerCase();
  const rateNow = () => { const r = Number(typeof ttsSettings !== "undefined" ? ttsSettings.rate : 1); return r > 0 ? r : 1; };
  const msPerChar = () => { try { if (typeof ttsMsPerChar_ === "function") return ttsMsPerChar_(langPre()); } catch (e) { /* pakai bawaan */ } const p = langPre(); return p === "zh" ? 230 : p === "ja" ? 200 : 75; };
  function learnSpeed(real, W, est) { // ikut belajar kecepatan bicara suara ini (dipakai bersama Alkitab)
    try {
      if (typeof ttsCal === "undefined" || !(W > 0) || !(real > 300 && real < est * 3)) return;
      const p = langPre(), sample = real * rateNow() / W;
      ttsCal[p] = ttsCal[p] ? ttsCal[p] * 0.6 + sample * 0.4 : sample * 0.7 + msPerChar() * 0.3;
      if (typeof TTS_CAL_KEY !== "undefined") localStorage.setItem(TTS_CAL_KEY, JSON.stringify(ttsCal));
    } catch (e) { /* abaikan */ }
  }
  function hlApply(scroll) {
    document.querySelectorAll(".khi-cur").forEach((x) => x.classList.remove("khi-cur"));
    const p = scope(); if (!p) return;
    p.classList.toggle("khi-wordmode", wordHlOk() && !!sp.bndSeen);
    p.querySelectorAll(".khi-cur").forEach((x) => x.classList.remove("khi-cur"));
    if (!sp.hl || !sp.key) return;
    const e = p.querySelector('.khi-s[data-i="' + sp.i + '"]'); if (!e) return;
    e.classList.add("khi-cur");
    if (scroll) { const r = e.getBoundingClientRect(); if (r.top < 120 || r.bottom > (window.innerHeight || 700) - 110) { try { e.scrollIntoView({ block: "center", behavior: "smooth" }); } catch (x) { e.scrollIntoView(); } } }
  }
  function floatEl() {
    let f = el("khiFloat");
    if (!f) {
      f = document.createElement("div"); f.id = "khiFloat"; f.className = "tts-float khi-float"; f.hidden = true;
      f.innerHTML = '<button type="button" class="khi-fp" aria-label="Jeda / lanjutkan pembacaan"></button><span class="tts-float-label"></span><button type="button" class="khi-fs" title="Berhenti" aria-label="Berhenti">⏹</button>';
      f.querySelector(".khi-fp").addEventListener("click", (ev) => { ev.stopPropagation(); toggleSpeech(); });
      f.querySelector(".khi-fs").addEventListener("click", (ev) => { ev.stopPropagation(); stopSpeech(); });
      // ketuk "Kalimat N/M" = layar kembali ke kalimat yang sedang dibaca (dan mengikuti lagi)
      const lb = f.querySelector(".tts-float-label"); lb.style.cursor = "pointer";
      lb.addEventListener("click", (ev) => { ev.stopPropagation(); userScrollAt = 0; const c = scope() && scope().querySelector(".khi-cur"); if (c) { try { c.scrollIntoView({ block: "center", behavior: "smooth" }); } catch (x) { c.scrollIntoView(); } } });
      document.body.appendChild(f);
      // book248 -- bisa digeser seperti kontrol baca Alkitab (fungsi & posisi tersimpan yang sama di js/app.js)
      try { if (typeof wireTtsFloatDrag_ === "function") wireTtsFloatDrag_(f); } catch (e) { /* tanpa geser */ }
    }
    return f;
  }
  function speechUI(scroll) {
    const on = sp.playing, b = el("ttsToggle");
    if (b && sp.key) { b.textContent = on ? "⏸" : "▶️"; b.classList.toggle("playing", !!on); b.title = on ? "Jeda pembacaan kata-kata ini" : (sp.hl ? "Lanjutkan pembacaan kata-kata ini" : "Bacakan kata-kata ini (suara)"); }
    const f = floatEl(), active = !!sp.key && sp.hl && (mem.reader ? sp.key.indexOf("c|") !== 0 : sp.key === cardKey());
    dockFloat(); // book250 -- saat layar penuh, tombol jeda ikut masuk ke dalam layar penuh
    try { const pp = el("khiPanel"), bp = pp && pp.querySelector(".khi-bar-play"); if (bp) { bp.textContent = (on && sp.key) ? "⏸" : "▶️"; bp.classList.toggle("playing", !!(on && sp.key)); } } catch (e) { /* abaikan */ }
    f.hidden = !active;
    if (active) { f.querySelector(".khi-fp").textContent = on ? "⏸" : "▶️"; f.querySelector(".tts-float-label").textContent = "Kalimat " + (sp.i + 1) + "/" + (sp.chunks ? sp.chunks.length : 0); }
    hlApply(scroll);
    try { mediaUI(); } catch (e) { /* belum siap */ } // book254 -- tombol 🔊 Suara ikut berubah ⏸
  }
  function speakNext(seq) {
    if (seq !== sp.seq || !sp.playing) return;
    killTick();
    if (sp.i >= sp.chunks.length) { sp.playing = false; sp.i = 0; sp.hl = false; wakeStop(); wordClear(); speechUI(false); return; }
    sp.hl = true; wordClear(); speechUI(!userScrolling());
    const text = sp.chunks[sp.i];
    // unit kata untuk kalimat ini (dibaca dari DOM saat ini, jadi tetap benar setelah huruf diperbesar dsb.)
    let units = [], weights = [], W = 0, lead = 0;
    try {
      const span = scope().querySelector('.khi-s[data-i="' + sp.i + '"]');
      if (span && typeof TtsSync !== "undefined") {
        const raw = span.textContent; lead = raw.length - raw.replace(/^\s+/, "").length;
        const all = TtsSync.domUnits(span, raw), su = TtsSync.segmentUnits(all, raw, { start: 0, end: raw.length });
        units = su.units; weights = su.weights; W = su.total;
      }
    } catch (e) { units = []; }
    sp.wu = units.length ? units : null; sp.wk = -1;
    const est = Math.max(600, W * msPerChar() / rateNow());
    const now = () => (typeof performance !== "undefined" ? performance.now() : Date.now());
    let t0 = now(), bnd = false;
    const S = typeof ttsSettings !== "undefined" ? ttsSettings : { lang: "id-ID", rate: 1 };
    let voice = null; try { voice = typeof pickVoice === "function" ? pickVoice() : null; } catch (e) { voice = null; }
    // book252d -- SINKRON: stabilo kata HANYA bergerak bila mesin suara sendiri mengirim penanda kata (onboundary). Tanpa penanda,
    // stabilo hanya di KALIMAT yang sedang dibaca (tepat, karena pindah kalimat mengikuti selesainya suara) -- tidak lagi "maju sendiri"
    // menurut perkiraan waktu. Kalimat panjang dipecah jadi bagian-bagian pendek (Chrome + suara Google bisa memotong ucapan >~15 detik,
    // sehingga sisa kalimat terlewat padahal stabilo sudah pindah).
    const parts = speechParts(text); let pi = 0;
    const adv = () => {
      if (seq !== sp.seq || !sp.playing) return;
      killTick(); if (units.length && bnd) wordSet(units.length - 1); learnSpeed(now() - t0, W, est);
      sp.i++; speakNext(seq);
    };
    const speakPart = () => {
      if (seq !== sp.seq || !sp.playing) return;
      const part = parts[pi], u = new SpeechSynthesisUtterance(part.text);
      if (voice) u.voice = voice;
      u.lang = S.lang || "id-ID"; u.rate = S.rate || 1;
      if (pi === 0) u.onstart = () => { if (seq === sp.seq && now() - t0 < 0.6 * est + 1200) t0 = now(); };
      u.onboundary = (e) => { // mesin suara memberi tahu kata mana yang sedang diucapkan
        if (seq !== sp.seq || !sp.playing || !units.length || (e && e.name && e.name !== "word")) return;
        bnd = true; if (!sp.bndSeen) { sp.bndSeen = true; hlApply(false); }
        const k = TtsSync.unitAtChar(units, ((e && e.charIndex) || 0) + part.start + lead); if (k >= 0) wordSet(k);
      };
      const done = () => { if (seq !== sp.seq || !sp.playing) return; pi++; if (pi < parts.length) speakPart(); else adv(); };
      u.onend = done;
      u.onerror = (e) => { if (e && (e.error === "interrupted" || e.error === "canceled")) return; done(); };
      window.speechSynthesis.speak(u);
    };
    speakPart();
  }
  // memecah kalimat panjang jadi bagian <= ~170 huruf di koma/titik koma/tanda baca (posisi awal tiap bagian dicatat untuk penanda kata)
  function speechParts(text, max) {
    max = max || 170; text = String(text || "");
    if (text.length <= max) return [{ start: 0, text }];
    const out = []; let pos = 0;
    while (pos < text.length) {
      if (text.length - pos <= max) { out.push({ start: pos, text: text.slice(pos) }); break; }
      const win = text.slice(pos, pos + max); let cut = -1, m; const re = /[,;:)\]–—]\s|[.!?]\s/g;
      while ((m = re.exec(win))) cut = m.index + m[0].length;
      if (cut < max * 0.4) { const sp2 = win.lastIndexOf(" "); cut = sp2 > max * 0.4 ? sp2 + 1 : max; }
      out.push({ start: pos, text: text.slice(pos, pos + cut) }); pos += cut;
    }
    return out.filter((x) => x.text.trim());
  }
  function readerOpen() { return !!mem.reader; }
  // target bacaan: halaman baca bila terbuka; jika tidak, kartu depan yang sedang tampil (saat belum ada pasal Alkitab dibuka)
  // book253 -- PERBAIKAN "tombol ▶️ atas tetap membacakan KHI setelah pindah ke Alkitab": dulu halaman baca dianggap aktif selama mem.reader terisi (padahal
  // hideAllPanels() di js/app.js hanya menyembunyikan panelnya), dan kartu depan dianggap aktif selama card.hidden=false (padahal induknya #emptyState sudah disembunyikan).
  // Sekarang KHI hanya jadi target bila panel/kartunya BENAR-BENAR terlihat.
  function speechTarget() {
    if (mem.reader) { const pn = el("khiPanel"); if (pn && !pn.hidden) return mem.reader; return null; }
    const c = hostCard(); return c && !c.hidden && mem.shown && emptyShowingDefault() ? mem.shown : null;
  }
  const canSpeak = () => !!speechTarget();
  // mulai membaca dari kalimat ke-startIdx (null = lanjut/awal) pada halaman baca yang terbuka
  function begin(startIdx) {
    const t = speechTarget(); if (!t) return;
    if (!speechOk()) { toast("Perangkat/browser ini tidak mendukung pembacaan suara"); return; }
    try { if (typeof ttsPlaying !== "undefined" && ttsPlaying && typeof stopTTS === "function") stopTTS(); } catch (e) { /* abaikan */ }
    mediaStop(); mediaUI(); // book254 -- suara baca dan musik tidak bunyi bersamaan
    // book252 -- kunci beda: kartu depan "c|KODE:n" (versi SINGKAT), halaman baca "KODE:n" (versi PANJANG)
    const key = (mem.reader ? "" : "c|") + t.code + ":" + t.idx;
    if (sp.key !== key || !sp.chunks) { sp.chunks = domChunks(); sp.i = 0; sp.key = key; }
    if (!sp.chunks.length) { toast("Tidak ada teks untuk dibacakan"); return; }
    if (startIdx != null) sp.i = Math.max(0, Math.min(sp.chunks.length - 1, startIdx));
    if (sp.i >= sp.chunks.length) sp.i = 0;
    wireUserScroll(); userScrollAt = 0; // mulai/lanjut dari pembaca = layar boleh mengikuti lagi
    window.speechSynthesis.cancel();
    sp.bndSeen = false; sp.playing = true; sp.seq++; wakeStart(); speakNext(sp.seq);
  }
  function toggleSpeech() {
    const t = speechTarget(); if (!t) return false;
    if (!speechOk()) { toast("Perangkat/browser ini tidak mendukung pembacaan suara"); return true; }
    if (sp.playing) { sp.playing = false; sp.seq++; killTick(); window.speechSynthesis.cancel(); wakeStop(); speechUI(false); return true; }
    begin(null); // book252 -- dari kartu depan TIDAK lagi membuka halaman baca: hanya versi singkat yang dibacakan
    return true;
  }
  function stopSpeech() {
    if (!sp.key && !sp.playing) { wakeStop(); return; }
    wakeStop();
    sp.playing = false; sp.seq++; sp.chunks = null; sp.i = 0; sp.key = ""; sp.hl = false; killTick(); wordClear();
    try { if (speechOk()) window.speechSynthesis.cancel(); } catch (e) { /* abaikan */ }
    try { const f = el("khiFloat"); if (f) f.hidden = true; document.querySelectorAll(".khi-cur").forEach((x) => x.classList.remove("khi-cur")); } catch (e) { /* abaikan */ }
    try { const pp = el("khiPanel"), bp = pp && pp.querySelector(".khi-bar-play"); if (bp) { bp.textContent = "▶️"; bp.classList.remove("playing"); } } catch (e) { /* abaikan */ }
    try { if (typeof updateTTSButton === "function") updateTTSButton(); } catch (e) { const b = el("ttsToggle"); if (b) { b.textContent = "▶️"; b.classList.remove("playing"); } }
  }

  // ------------------------------------------------------------ book254 -- 3 TOMBOL PLAY TERPISAH: 🔊 Suara (Google voice) · 📺 YouTube · 🎧 SoundCloud
  // Aturan: hanya SATU yang bunyi (memulai yang satu = yang lain berhenti/jeda). Tombol YouTube/SoundCloud hanya muncul bila baris itu punya link di kolom
  // "youtube" / "soundcloud" Google Sheet (SoundCloud boleh juga memakai kolom "soundcloud" di tab Kategori sebagai cadangan semua baris kategori itu).
  // Pemutar = widget/IFrame API resmi (tersembunyi) + bilah mini ⏮ ⏯ ⏭ ✕. Pindah slide ke baris dengan link LAIN = musik berhenti (lagu selalu cocok dengan tulisannya).
  // Pindah ke menu lain (Alkitab, Kidung, dll.) = semua berhenti; ▶️ header kembali milik Alkitab.
  const M = {
    sc: { name: "SoundCloud", ico: "🎧", w: null, ready: false, ifr: null, link: "", playing: false, n: 0, total: 0, title: "", loading: null, api: null, want: false },
    yt: { name: "YouTube", ico: "📺", w: null, ready: false, host: null, link: "", playing: false, n: 0, total: 0, title: "", loading: null, api: null, want: false },
    act: "", bar: null,
  };
  function linkOf(kind, cat, it) {
    const own = String((it && (kind === "sc" ? it.soundcloud : it.youtube)) || "").trim();
    if (own) return own;
    return kind === "sc" ? String((cat && cat.soundcloud) || "").trim() : "";
  }
  function ytIds(raw) {
    const t = String(raw || ""); let id = "", list = "";
    const m = /(?:youtu\.be\/|[?&]v=|\/shorts\/|\/embed\/|\/live\/)([A-Za-z0-9_-]{11})/.exec(t); if (m) id = m[1];
    const l = /[?&]list=([A-Za-z0-9_-]+)/.exec(t); if (l) list = l[1];
    return { id, list };
  }
  function loadApi(kind) {
    const m = M[kind];
    if (kind === "sc" ? (window.SC && window.SC.Widget) : (window.YT && window.YT.Player)) return Promise.resolve();
    if (m.api) return m.api;
    m.api = new Promise((res, rej) => {
      const s = document.createElement("script"); s.async = true;
      const to = setTimeout(() => { m.api = null; rej(new Error("timeout")); }, 12000);
      if (kind === "sc") { s.src = "https://w.soundcloud.com/player/api.js"; s.onload = () => { clearTimeout(to); res(); }; }
      else { const prev = window.onYouTubeIframeAPIReady; window.onYouTubeIframeAPIReady = () => { try { prev && prev(); } catch (e) { /* abaikan */ } clearTimeout(to); res(); }; s.src = "https://www.youtube.com/iframe_api"; }
      s.onerror = () => { clearTimeout(to); m.api = null; rej(new Error("gagal")); };
      document.head.appendChild(s);
    });
    return m.api;
  }
  const clip = (t) => { t = String(t || ""); return t.length > 38 ? t.slice(0, 37) + "…" : t; };
  function mediaBar() {
    if (M.bar) return M.bar;
    const b = mk("div", "khi-scbar"); b.id = "khiScBar"; b.hidden = true;
    const prev = mk("button", "khi-scb", "⏮"); prev.type = "button"; prev.title = "Sebelumnya"; prev.addEventListener("click", () => { const m = M[M.act]; try { if (m && m.ready) { if (M.act === "sc") m.w.prev(); else m.w.previousVideo(); } } catch (e) { /* abaikan */ } });
    const pp = mk("button", "khi-scb khi-scpp", "▶️"); pp.type = "button"; pp.title = "Putar / jeda"; pp.addEventListener("click", () => { const k = M.act, t = speechTarget(); if (k && t) mediaToggle(k, t.code, t.idx, mem.reader ? "r" : "c"); });
    const nxt = mk("button", "khi-scb", "⏭"); nxt.type = "button"; nxt.title = "Berikutnya"; nxt.addEventListener("click", () => { const m = M[M.act]; try { if (m && m.ready) { if (M.act === "sc") m.w.next(); else m.w.nextVideo(); } } catch (e) { /* abaikan */ } });
    const lab = mk("span", "khi-sclab", ""); lab.setAttribute("aria-live", "polite");
    const x = mk("button", "khi-scb", "✕"); x.type = "button"; x.title = "Tutup pemutar"; x.addEventListener("click", () => { mediaStop(); M.act = ""; mediaUI(); });
    [prev, pp, nxt, lab, x].forEach((e) => b.appendChild(e));
    document.body.appendChild(b); M.bar = b; return b;
  }
  function mediaUI() {
    const t = speechTarget(), k = M.act, m = k ? M[k] : null, show = !!(t && m && (m.playing || m.loading || m.ready || m.want));
    const b = mediaBar();
    if (b.hidden !== !show) b.hidden = !show; // jangan menulis atribut yang sama: pengamat "hidden" akan terpicu lagi (berputar tanpa henti)
    if (m) {
      const act = !!m.playing;
      try { b.querySelector(".khi-scpp").textContent = act ? "⏸" : "▶️"; b.classList.toggle("playing", act); b.querySelector(".khi-sclab").textContent = m.ico + " " + (m.total > 1 && m.n ? m.n + "/" + m.total + " · " : "") + (clip(m.title) || (m.loading ? "memuat…" : m.name)); } catch (e) { /* abaikan */ }
    }
    document.querySelectorAll(".khi-mbtn").forEach((x) => { try { x._paint && x._paint(); } catch (e) { /* abaikan */ } });
  }
  async function loadMedia(kind, raw) {
    const m = M[kind];
    if (m.w && m.ready && m.link === raw) return true;
    if (m.loading && m.link === raw) return m.loading;
    m.link = raw; m.ready = false; m.w = null; m.playing = false; m.title = ""; m.n = 0; m.total = 0;
    m.loading = (async () => {
      let url = raw;
      if (kind === "sc") { try { if (typeof SCLink !== "undefined") { const r = await SCLink.resolve(raw); if (!r.ok) { toast(SCLink.explain(r.reason)); return false; } url = r.url; } } catch (e) { /* pakai apa adanya */ } }
      try { await loadApi(kind); } catch (e) { toast(m.name + " tidak bisa dimuat (butuh internet)"); return false; }
      if (m.link !== raw) return false;
      if (kind === "sc") {
        if (m.ifr && m.ifr.parentNode) m.ifr.parentNode.removeChild(m.ifr);
        const f = document.createElement("iframe"); f.className = "khi-scframe"; f.title = "SoundCloud"; f.setAttribute("allow", "autoplay");
        f.src = "https://w.soundcloud.com/player/?url=" + encodeURIComponent(url) + "&auto_play=false&hide_related=true&show_comments=false&show_teaser=false&visual=false";
        document.body.appendChild(f); m.ifr = f;
        const w = window.SC.Widget(f); m.w = w;
        const info = () => { try { w.getCurrentSound((s0) => { if (s0 && m.w === w) { m.title = s0.title || ""; mediaUI(); } }); w.getSounds((l) => { if (m.w === w && l) { m.total = l.length; mediaUI(); } }); w.getCurrentSoundIndex((i) => { if (m.w === w && typeof i === "number") { m.n = i + 1; mediaUI(); } }); } catch (e) { /* abaikan */ } };
        const E = window.SC.Widget.Events;
        return await new Promise((res) => {
          // book260 -- dulu waktu habis = gagal DIAM-DIAM (tombol tampak tidak berfungsi). Sekarang diberi tahu + link yang dicoba.
          const to = setTimeout(() => { toast("SoundCloud tidak merespons (15 detik). Cek internet, atau link-nya privat / pemilik melarang disematkan. Link: " + clip(url.replace(/^https?:\/\/(www\.)?/, ""))); res(false); }, 15000);
          w.bind(E.READY, () => { clearTimeout(to); m.ready = true; info(); res(true); });
          w.bind(E.PLAY, () => { m.playing = true; M.act = "sc"; info(); mediaUI(); });
          w.bind(E.PAUSE, () => { m.playing = false; mediaUI(); });
          w.bind(E.FINISH, () => { info(); });
          w.bind(E.ERROR, () => { toast("SoundCloud gagal memutar — link privat / pemilik melarang disematkan?"); });
        });
      }
      const ids = ytIds(raw); if (!ids.id && !ids.list) { toast("Link YouTube tidak dikenali"); return false; }
      if (m.host && m.host.parentNode) m.host.parentNode.removeChild(m.host);
      const h = document.createElement("div"); h.className = "khi-scframe"; const inner = document.createElement("div"); h.appendChild(inner); document.body.appendChild(h); m.host = h;
      return await new Promise((res) => {
        const to = setTimeout(() => res(false), 15000);
        const pv = { playsinline: 1, rel: 0 }; if (ids.list) { pv.list = ids.list; pv.listType = "playlist"; }
        const info = (p) => { try { const d = p.getVideoData && p.getVideoData(); if (d && d.title) m.title = d.title; const pl = p.getPlaylist && p.getPlaylist(); if (pl && pl.length) { m.total = pl.length; m.n = (p.getPlaylistIndex() || 0) + 1; } } catch (e) { /* abaikan */ } mediaUI(); };
        const player = new window.YT.Player(inner, { width: 200, height: 200, videoId: ids.id || undefined, playerVars: pv, events: {
          onReady: () => { clearTimeout(to); m.w = player; m.ready = true; info(player); res(true); },
          onStateChange: (e) => { const st = e && e.data; if (st === 1) { m.playing = true; M.act = "yt"; } else if (st === 2 || st === 0 || st === -1 || st === 5) m.playing = false; info(player); },
          onError: () => { toast("YouTube tidak bisa memutar ini — pemilik melarang disematkan / video tidak tersedia."); },
        } });
      });
    })();
    const r = await m.loading; m.loading = null; if (!r) mediaUI(); return r;
  }
  function pauseKind(kind) {
    const m = M[kind]; m.want = false;
    try { if (m.w && m.ready && (m.playing || m.want || true)) { if (kind === "sc") m.w.pause(); else m.w.pauseVideo(); } } catch (e) { /* abaikan */ }
    m.playing = false;
  }
  function mediaStop() { pauseKind("sc"); pauseKind("yt"); }
  function stopVoice() {
    try { if (sp.playing || sp.key) stopSpeech(); } catch (e) { /* abaikan */ }
    try { if (typeof ttsPlaying !== "undefined" && ttsPlaying && typeof stopTTS === "function") stopTTS(); } catch (e) { /* abaikan */ }
  }
  function itemNow(code, idx, where) { const cat = catByCode(code); if (!cat) return {}; const list = where === "r" ? listFor(cat) : (pick(cat, wibDate()) || { list: [] }).list; return { cat, it: list[idx] }; }
  async function mediaToggle(kind, code, idx, where) {
    const { cat, it } = itemNow(code, idx, where); const raw = linkOf(kind, cat, it); if (!raw) return;
    const other = kind === "sc" ? "yt" : "sc"; pauseKind(other); stopVoice(); // hanya satu yang bunyi
    const m = M[kind]; M.act = kind;
    if (m.w && m.ready && m.link === raw) { try { if (m.playing) { pauseKind(kind); mediaUI(); } else { if (kind === "sc") m.w.play(); else m.w.playVideo(); } } catch (e) { /* abaikan */ } return; } // sudah siap: langsung dalam ketukan pengguna
    m.want = true; mediaUI();
    const ok = await loadMedia(kind, raw);
    if (ok && m.want && speechTarget()) { try { if (kind === "sc") m.w.play(); else m.w.playVideo(); } catch (e) { /* abaikan */ } setTimeout(() => { if (m.want && !m.playing) toast("Ketuk tombol " + m.ico + " sekali lagi untuk memulai " + m.name); }, 2500); }
    mediaUI();
  }
  // tombol di kartu / bilah baca. withVoice = ikut tombol 🔊 Suara (kartu depan; di bilah baca sudah ada ▶️ sendiri)
  function mediaButtons(cat, it, idx, where, withVoice) {
    const out = [];
    if (withVoice) {
      const v = mk("button", "khi-btn khi-btn-ghost khi-ttsbtn khi-mbtn", "🔊 Suara"); v.type = "button"; v.title = "Bacakan dengan suara (Google voice)";
      v._paint = () => { const on = sp.playing && !!sp.key; v.textContent = (on ? "⏸ " : "🔊 ") + "Suara"; v.classList.toggle("on", on); };
      v.addEventListener("click", (ev) => { ev.stopPropagation(); mediaStop(); mediaUI(); toggleSpeech(); });
      out.push(v);
    }
    ["yt", "sc"].forEach((kind) => {
      const raw = linkOf(kind, cat, it); if (!raw) return; const m = M[kind];
      const b = mk("button", "khi-btn khi-btn-ghost khi-mbtn khi-" + kind + "btn", m.ico + " " + m.name); b.type = "button"; b.dataset.kind = kind;
      b.title = "Putar / jeda " + m.name + " untuk kata-kata ini";
      b._paint = () => { const on = m.playing && m.link === raw; b.textContent = (on ? "⏸ " : m.ico + " ") + m.name; b.classList.toggle("on", on); };
      b.addEventListener("click", (ev) => { ev.stopPropagation(); mediaToggle(kind, cat.kode, idx, where); });
      b._paint(); out.push(b);
    });
    return out;
  }
  // slide pindah ke baris dengan link berbeda -> musik yang lama berhenti
  function mediaSync(cat, it) {
    ["sc", "yt"].forEach((kind) => { const m = M[kind]; if (m.link && linkOf(kind, cat, it) !== m.link && (m.playing || m.want)) { pauseKind(kind); if (M.act === kind) M.act = ""; } });
    mediaUI();
  }
  // pindah ke menu lain -> KHI tidak aktif lagi: hentikan suara baca & musik, sembunyikan bilah, kembalikan ▶️ header ke Alkitab
  let wasActive = null, leaveQ = false;
  function leaveCheck() {
    leaveQ = false;
    const a = !!speechTarget();
    if (wasActive && !a) {
      try { stopSpeech(); } catch (e) { /* abaikan */ }
      mediaStop(); M.act = "";
      const b = M.bar; if (b && !b.hidden) b.hidden = true;
      try { if (typeof updateTTSButton === "function") updateTTSButton(); } catch (e) { /* abaikan */ }
    }
    wasActive = a;
  }
  function wireLeave() {
    if (wireLeave.done || typeof MutationObserver === "undefined") return; wireLeave.done = true;
    new MutationObserver(() => { if (!leaveQ) { leaveQ = true; Promise.resolve().then(leaveCheck); } }).observe(document.body, { attributes: true, attributeFilter: ["hidden"], subtree: true });
    wasActive = !!speechTarget();
  }

  // ------------------------------------------------------------ book250 -- LAYAR PENUH halaman baca (tulisan besar, kontras, mudah dibaca)
  // Memakai Fullscreen API bila ada; bila tidak (mis. iPhone) atau ditolak, panel tetap menutupi seluruh layar lewat CSS (.khi-full).
  // Tombol jeda mengambang & dialog dipindah ke dalam panel selama layar penuh (elemen di luar panel tidak terlihat saat Fullscreen API aktif).
  let fsWired = false;
  const fsNative = () => document.fullscreenElement || document.webkitFullscreenElement || null;
  function host() { return (mem.full && el("khiPanel")) || document.body; }
  function dockFloat() { const f = el("khiFloat"); if (!f) return; const h = host(); if (f.parentNode !== h) h.appendChild(f); }
  function syncFullBtn() {
    const pp = el("khiPanel"), b = pp && pp.querySelector(".khi-bar-full"); if (!b) return;
    b.textContent = mem.full ? "✕ Tutup layar penuh" : "⛶"; b.title = mem.full ? "Keluar dari layar penuh (Esc)" : "Layar penuh — tulisan besar & mudah dibaca"; b.classList.toggle("on", !!mem.full);
  }
  // book252c -- di layar penuh HP, bilah pengaturan (A- A+ Aa ↔ Salin ...) TIDAK menutupi tulisan: disembunyikan, dibuka lewat tombol ⚙️ kecil
  // di pojok kanan atas (melayang di atas tulisan, bisa dibuka berkali-kali), menutup sendiri saat bacaan digulir.
  // book255 -- "layar penuh" = layar penuh KHI (mem.full) ATAU mode baca-penuh aplikasi (⛶ di header -> body.reader-clean, header tersembunyi).
  // Di kedua mode bilah tombol tidak boleh menutupi tulisan: kelas .khi-imm di panel menyembunyikan bilah, ⚙️ membukanya.
  function imm() { const b = document.body; return !!mem.full || (b.classList.contains("reader-clean") && !b.classList.contains("reader-chrome-show")); }
  function syncImm() {
    const p = el("khiPanel"); if (!p) return;
    const on = imm(); p.classList.toggle("khi-imm", on);
    if (!on && mem.barOpen) setBar(false);
  }
  function setBar(on) {
    mem.barOpen = !!on && imm(); mem.barAt = Date.now();
    const p = el("khiPanel"); if (!p) return;
    p.classList.toggle("khi-bar-open", !!mem.barOpen);
    const g = p.querySelector(".khi-gear"); if (g) { g.textContent = mem.barOpen ? "✕" : "⚙️"; g.setAttribute("aria-expanded", mem.barOpen ? "true" : "false"); }
  }
  function setFull(on) {
    on = !!on && !!mem.reader; if (!on && !mem.full) return;
    const p = panel(); mem.full = on; setBar(false);
    p.classList.toggle("khi-full", on); document.documentElement.classList.toggle("khi-fs-on", on); syncImm();
    if (on) {
      try { const rq = p.requestFullscreen || p.webkitRequestFullscreen; if (rq) { const pr = rq.call(p); if (pr && pr.catch) pr.catch(() => { /* tetap pakai mode CSS */ }); } } catch (e) { /* tetap pakai mode CSS */ }
      try { p.scrollTop = 0; } catch (e) { /* abaikan */ }
    } else {
      try { if (fsNative()) { const ex = document.exitFullscreen || document.webkitExitFullscreen; if (ex) { const pr = ex.call(document); if (pr && pr.catch) pr.catch(() => { /* abaikan */ }); } } } catch (e) { /* abaikan */ }
    }
    dockFloat(); syncFullBtn();
  }
  function wireFull() {
    if (fsWired) return; fsWired = true;
    const onChange = () => { const ne = fsNative(); if (ne && ne === el("khiPanel")) mem.nativeFs = true; else if (mem.nativeFs) { mem.nativeFs = false; if (mem.full) setFull(false); } }; // Esc / gerakan sistem = keluar
    const pn = panel(); // gulir bacaan -> bilah pengaturan menutup sendiri (beri jeda supaya tidak menutup saat baru dibuka)
    pn.addEventListener("scroll", () => { if (mem.barOpen && Date.now() - (mem.barAt || 0) > 700) setBar(false); }, { passive: true });
    // book255 -- di mode baca-penuh aplikasi yang menggulir adalah halaman/pembungkus (bukan panel): tangkap gulir apa pun, kecuali gulir di dalam bilah itu sendiri
    document.addEventListener("scroll", (ev) => {
      if (!mem.barOpen || Date.now() - (mem.barAt || 0) <= 700) return;
      const t = ev.target; if (t && t.nodeType === 1 && t.closest && t.closest(".khi-bar")) return;
      setBar(false);
    }, { passive: true, capture: true });
    document.addEventListener("reader-clean-change", syncImm);
    if (typeof MutationObserver !== "undefined") new MutationObserver(syncImm).observe(document.body, { attributes: true, attributeFilter: ["class"] });
    document.addEventListener("fullscreenchange", onChange); document.addEventListener("webkitfullscreenchange", onChange);
    document.addEventListener("keydown", (ev) => { if (ev.key === "Escape" && mem.full && !fsNative() && !el("khiPickerOverlay")) setFull(false); }); // cadangan bila tanpa Fullscreen API
  }
  function closeReader() {
    stopSpeech();
    if (mem.full) setFull(false); // book250
    const rr = mem.reader; // book242 -- kartu depan melanjutkan di slide terakhir yang dibaca (null bila itu item hari ini di tab pilihan)
    if (rr) { const b0 = chosenCat(), pb = b0 ? pick(b0, wibDate()) : null; mem.card = (b0 && pb && b0.kode === rr.code && pb.idx === rr.idx) ? null : { code: rr.code, idx: rr.idx }; }
    mem.reader = null;
    const p = panel(); p.hidden = true;
    if (typeof showEmptyState === "function") showEmptyState(); else { const es = el("emptyState"); if (es) es.hidden = false; }
    renderCard();
  }
  function renderReader() {
    const r = mem.reader; if (!r) return;
    const cat = catByCode(r.code); if (!cat) return;
    const list = listFor(cat), it = list[r.idx]; if (!it) return;
    if (sp.key && sp.key !== r.code + ":" + r.idx) stopSpeech(); // pindah slide -> bacaan suara berhenti
    mediaSync(cat, it); // book254 -- baris lain = link musik lain -> musik lama berhenti
    r.prev = r.prev || {}; const rid = itemId(cat, it); // book250 -- catat "terakhir dibaca"; yang tampil = waktu pembukaan sebelumnya
    if (!(rid in r.prev)) { r.prev[rid] = lastRead(cat, it); markRead(cat, it); }
    const p = panel();
    const f0 = el("khiFloat"); if (f0 && f0.parentNode === p) document.body.appendChild(f0); // jangan ikut terhapus saat panel digambar ulang
    p.textContent = "";
    // bar atas
    const bar = mk("div", "khi-bar");
    const back = mk("button", "khi-btn khi-btn-ghost", "← Kembali"); back.type = "button"; back.addEventListener("click", closeReader);
    const ttl = mk("div", "khi-bar-title", (cat.ikon ? cat.ikon + " " : "") + cat.nama + " ✅"); ttl.title = "Offline ✅ — tersimpan di perangkat";
    const fm = mk("button", "khi-btn khi-btn-ghost", "A-"); fm.type = "button"; fm.title = "Perkecil huruf";
    const fp = mk("button", "khi-btn khi-btn-ghost", "A+"); fp.type = "button"; fp.title = "Perbesar huruf";
    const ff = mk("button", "khi-btn khi-btn-ghost", "Aa"); ff.type = "button"; ff.title = "Ganti jenis huruf";
    fm.addEventListener("click", () => bump(-1)); fp.addEventListener("click", () => bump(1));
    ff.addEventListener("click", cycleFont);
    const cpy = mk("button", "khi-btn khi-btn-ghost", "📋 Salin"); cpy.type = "button"; cpy.title = "Salin seluruh bacaan ini";
    wireCopy(cpy, () => itemAsText(it, true), "📋 Salin");
    const rfb = mk("button", "khi-btn khi-btn-ghost", "🔄"); rfb.type = "button"; rfb.title = "Perbarui data dari Google Sheet sekarang";
    rfb.addEventListener("click", async () => { rfb.textContent = "⏳"; const r = await refresh(true); rfb.textContent = r === "updated" ? "✅" : r === "same" ? "✔️" : "⚠️"; setTimeout(() => { rfb.textContent = "🔄"; }, 1600); });
    // book250 -- ▶️/⏸ baca suara, ⛶ layar penuh, ☰ pilih kata-kata (sesuai jadwal tayang)
    const bpl = mk("button", "khi-btn khi-bar-play", sp.playing && sp.key ? "⏸" : "▶️"); bpl.type = "button"; bpl.title = "Bacakan dengan suara / jeda";
    bpl.addEventListener("click", () => { toggleSpeech(); });
    const bfs = mk("button", "khi-btn khi-btn-ghost khi-bar-full", mem.full ? "✕ Tutup layar penuh" : "⛶"); bfs.type = "button"; bfs.title = mem.full ? "Keluar dari layar penuh (Esc)" : "Layar penuh — tulisan besar & mudah dibaca";
    bfs.addEventListener("click", () => { setFull(!mem.full); });
    const bls = mk("button", "khi-btn khi-btn-ghost khi-bar-list", "☰"); bls.type = "button"; bls.title = "Pilih kata-kata yang mau dibaca";
    bls.addEventListener("click", () => { openPicker(); });
    const parts = [back, ttl, fm, fp, widthBtn_(), ff, cpy, bpl, bfs, bls]; // urutan lama tetap (tes lama memakai posisi); tampilan diatur CSS order: ← ▶️ ⛶ ☰ judul A- A+ …
    if (navigator.share) {
      const sh = mk("button", "khi-btn khi-btn-ghost", "↗️"); sh.type = "button"; sh.title = "Bagikan lewat aplikasi lain";
      sh.addEventListener("click", () => { navigator.share({ title: it.judul || cat.nama, text: itemAsText(it, true) }).catch(() => {}); });
      parts.push(sh);
    }
    parts.push(rfb);
    mediaButtons(cat, it, r.idx, "r", false).forEach((x) => parts.push(x)); // book254 -- 📺 YouTube / 🎧 SoundCloud (hanya bila baris punya link)
    parts.push(bmButton(cat, it)); // book251 -- 🔖 (ditaruh paling akhir supaya urutan tombol lama tidak bergeser)
    parts.forEach((x) => bar.appendChild(x));
    p.appendChild(bar);
    const gear = mk("button", "khi-gear", mem.barOpen ? "✕" : "⚙️"); gear.type = "button"; gear.title = "Pengaturan baca (Kembali, A- A+ huruf, lebar, salin, keluar layar penuh)"; gear.setAttribute("aria-label", "Pengaturan baca");
    gear.addEventListener("click", (ev) => { ev.stopPropagation(); setBar(!mem.barOpen); });
    p.appendChild(gear); p.classList.toggle("khi-bar-open", !!mem.barOpen); p.classList.toggle("khi-imm", imm());
    // isi
    // tab kategori (geser melewati ujung = pindah tab; boleh juga diketuk)
    const cats = categories();
    if (cats.length > 1) {
      const tabs = mk("div", "khi-tabs"); tabs.setAttribute("role", "tablist");
      cats.forEach((k) => {
        const b2 = mk("button", "khi-tab" + (k.kode === cat.kode ? " on" : ""), (k.ikon ? k.ikon + " " : "") + k.nama); b2.type = "button"; b2.setAttribute("role", "tab"); b2.setAttribute("aria-selected", k.kode === cat.kode ? "true" : "false");
        b2.addEventListener("click", () => { if (k.kode !== cat.kode) switchCat(k.kode, cats.findIndex((x) => x.kode === k.kode) > cats.findIndex((x) => x.kode === cat.kode) ? 1 : -1); });
        tabs.appendChild(b2);
      });
      p.appendChild(tabs);
      setTimeout(() => { const on = tabs.querySelector(".on"); if (on && on.scrollIntoView) on.scrollIntoView({ inline: "center", block: "nearest" }); }, 0);
    }
    const art = mk("article", "khi-article" + (r.dir > 0 ? " khi-in-r" : r.dir < 0 ? " khi-in-l" : ""));
    const d = effDate(it) || (cat.mode === "tanggal" ? "" : "");
    if (cat.mode === "tanggal" && d) art.appendChild(mk("div", "khi-date", longDate(d) + (it.tanggal && it.jam ? " · " + it.jam + " WIB" : "")));
    else if (r.idx === r.today) art.appendChild(mk("div", "khi-date", longDate(wibDate())));
    art.appendChild(mk("div", "khi-lastread", lastReadText(r.prev[rid]))); // book250
    const cnt = { n: 0 }; // book247 -- kalimat dibungkus span.khi-s (stabilo + ketuk-untuk-baca)
    if (it.judul) { const h2 = mk("h2", "khi-h"); fillSentences(h2, it.judul, cnt); art.appendChild(h2); }
    if (it.referensi) { const rl = mk("div", "khi-refline"); fillSentences(rl, it.referensi, cnt); art.appendChild(rl); }
    const full = it.isi || it.kutipan;
    String(full).split(/\n{2,}/).forEach((para) => { const t = para.trim(); if (t) { const pp = mk("p", "khi-p"); fillSentences(pp, t, cnt); art.appendChild(pp); } });
    art.addEventListener("click", (ev) => { // ketuk kalimat = baca dari kalimat itu (kecuali sedang memilih/menyalin teks)
      const s = ev.target && ev.target.closest ? ev.target.closest(".khi-s") : null; if (!s) return;
      let sel = ""; try { sel = String(window.getSelection ? window.getSelection() : ""); } catch (e) { sel = ""; }
      if (sel) return; begin(parseInt(s.dataset.i, 10));
    });
    if (it.isi && it.kutipan && !String(it.isi).includes(it.kutipan.slice(0, 40))) { /* kutipan hanya tampil di kartu */ }
    if (it.sumber) art.appendChild(mk("div", "khi-source", "— " + it.sumber));
    // tombol salin DI DALAM bacaan (selain yang di bilah atas)
    const inner = mk("div", "khi-inner-actions");
    const cpIn = mk("button", "khi-btn", "📋 Salin kata-kata ini"); cpIn.type = "button"; wireCopy(cpIn, () => itemAsText(it, true), "📋 Salin kata-kata ini");
    inner.appendChild(cpIn);
    if (navigator.share) { const shIn = mk("button", "khi-btn khi-btn-ghost", "↗️ Bagikan"); shIn.type = "button"; shIn.addEventListener("click", () => { navigator.share({ title: it.judul || cat.nama, text: itemAsText(it, true) }).catch(() => {}); }); inner.appendChild(shIn); }
    art.appendChild(inner);
    p.appendChild(art);
    if (sp.key === r.code + ":" + r.idx && sp.hl) hlApply(false); // render ulang (mis. huruf diperbesar) -> stabilo tetap
    // navigasi
    const nav = mk("div", "khi-nav");
    const pv = mk("button", "khi-btn", "‹ Sebelumnya"); pv.type = "button";
    const nx = mk("button", "khi-btn", "Berikutnya ›"); nx.type = "button";
    const pos = mk("span", "khi-pos", (r.idx + 1) + " / " + list.length);
    pv.addEventListener("click", () => go(-1)); nx.addEventListener("click", () => go(1));
    const cl_ = categories(), ci_ = cl_.findIndex((k) => k.kode === cat.kode);
    if (cl_.length > 1) {
      if (r.idx === 0) pv.title = "Paling awal — geser lagi pindah ke tab " + cl_[mod(ci_ - 1, cl_.length)].nama;
      if (r.idx === list.length - 1) nx.title = "Paling akhir — geser lagi pindah ke tab " + cl_[mod(ci_ + 1, cl_.length)].nama;
    }
    nav.appendChild(pv); nav.appendChild(pos); nav.appendChild(nx);
    if (r.idx !== r.today) { const td = mk("button", "khi-btn khi-btn-ghost", "Hari ini"); td.type = "button"; td.addEventListener("click", () => { r.idx = r.today; renderReader(); }); nav.appendChild(td); }
    p.appendChild(nav);
    dockFloat(); syncFullBtn();
  }
  // book239/243 -- navigasi: di dalam kategori ‹ › ; bila sudah di item PALING AWAL / PALING AKHIR, geser/tekan lagi = pindah ke tab (kategori)
  // SEBELUMNYA / BERIKUTNYA (berputar). book243: maju -> item PERTAMA tab berikutnya; mundur -> item TERAKHIR tab sebelumnya
  // (mengetuk tab langsung = kata-kata HARI INI tab itu). Hanya 1 kategori -> berputar di kategori itu.
  function toast(msg) {
    let t = el("khiToast"); // book242 -- 1 penanda tetap di <body> (dulu di dalam panel baca, sehingga tidak bisa dipakai kartu depan)
    if (!t) { t = mk("div", "khi-toast"); t.id = "khiToast"; document.body.appendChild(t); }
    { const h = host(); if (t.parentNode !== h) h.appendChild(t); } // book250 -- tetap terlihat saat layar penuh
    t.textContent = msg; t.classList.add("on"); clearTimeout(t.__t); t.__t = setTimeout(() => t.classList.remove("on"), 1400);
  }
  // book243 -- edge: "first" = buka item PERTAMA tab tujuan (geser maju melewati ujung akhir), "last" = item TERAKHIR (geser mundur melewati ujung awal);
  // tanpa edge (mis. mengetuk tab) = kata-kata HARI INI di tab itu.
  function switchCat(code, dir, edge) {
    const cat = catByCode(code); if (!cat) return;
    const pk = pick(cat, wibDate());
    const startIdx = pk ? (edge === "first" ? 0 : edge === "last" ? Math.max(0, pk.list.length - 1) : pk.idx) : 0;
    mem.reader = { code, idx: startIdx, today: pk ? pk.idx : 0, dir: dir || 0 };
    renderReader();
    toast((dir > 0 ? "▶ " : dir < 0 ? "◀ " : "") + (cat.ikon ? cat.ikon + " " : "") + cat.nama);
    try { window.scrollTo(0, 0); } catch (e) { /* abaikan */ }
  }
  function go(delta) {
    const r = mem.reader; if (!r) return; const cat = catByCode(r.code); if (!cat) return;
    const n = listFor(cat).length, ni = r.idx + delta, cats = categories();
    if ((ni < 0 || ni >= n) && cats.length > 1) {
      const ci = cats.findIndex((k) => k.kode === r.code);
      switchCat(cats[mod(ci + (delta < 0 ? -1 : 1), cats.length)].kode, delta < 0 ? -1 : 1, delta < 0 ? "last" : "first");
      return;
    }
    r.idx = mod(ni, n); r.dir = delta < 0 ? -1 : 1; renderReader();
    try { window.scrollTo(0, 0); } catch (e) { /* abaikan */ }
  }
  // geser kiri/kanan (sentuh/pena), papan-ketik ← →, dan geser-2-jari horizontal di touchpad
  let swipeWired = false;
  function wireSwipe() {
    if (swipeWired) return; swipeWired = true;
    const p = panel(); let sx = 0, sy = 0, st = 0, active = false;
    const isCtl = (t) => !!(t && t.closest && t.closest("button, input, textarea, select, a, .khi-bar, .khi-tabs"));
    p.addEventListener("pointerdown", (e) => { if (e.pointerType === "mouse" || isCtl(e.target)) { active = false; return; } active = true; sx = e.clientX; sy = e.clientY; st = Date.now(); });
    p.addEventListener("pointerup", (e) => {
      if (!active) return; active = false;
      const dx = e.clientX - sx, dy = e.clientY - sy;
      if (Math.abs(dx) >= 60 && Math.abs(dx) > Math.abs(dy) * 1.5 && Date.now() - st < 900) go(dx < 0 ? 1 : -1);
    });
    p.addEventListener("pointercancel", () => { active = false; });
    let wl = 0;
    p.addEventListener("wheel", (e) => {
      if (Math.abs(e.deltaX) < 40 || Math.abs(e.deltaX) < Math.abs(e.deltaY) * 1.5) return;
      const now = Date.now(); if (now - wl < 600) return; wl = now; e.preventDefault(); go(e.deltaX > 0 ? 1 : -1);
    }, { passive: false });
    document.addEventListener("keydown", (e) => {
      const pp = el("khiPanel"); if (!pp || pp.hidden || e.altKey || e.ctrlKey || e.metaKey) return;
      const t = e.target; if (t && /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) return;
      if (e.key === "ArrowRight") { e.preventDefault(); go(1); } else if (e.key === "ArrowLeft") { e.preventDefault(); go(-1); }
    });
  }
  // ------------------------------------------------------------ book242: lebar (HP & komputer), huruf, geser kartu depan
  // Lebar ↔ : 3 tingkat -- Normal / Lebar / Penuh. Disimpan di perangkat (khi_width_v1) & dipasang sebagai atribut html[data-khi-w];
  // aturan CSS-nya (css/style.css, "book242") berlaku sama untuk KARTU depan dan HALAMAN baca. Normal = tampilan lama (tidak berubah).
  const WIDTHS = [{ id: "n", nama: "Normal" }, { id: "l", nama: "Lebar" }, { id: "p", nama: "Penuh" }];
  function curWidth() { try { const v = localStorage.getItem("khi_width_v1"); return WIDTHS.some((w) => w.id === v) ? v : "n"; } catch (e) { return "n"; } }
  function applyWidth(id) {
    try { document.documentElement.setAttribute("data-khi-w", id); } catch (e) { /* abaikan */ }
    document.querySelectorAll(".khi-wbtn").forEach((b) => { b.textContent = "↔ " + (WIDTHS.find((w) => w.id === id) || WIDTHS[0]).nama; });
  }
  function cycleWidth() {
    const i = WIDTHS.findIndex((w) => w.id === curWidth()), nx = WIDTHS[(i + 1) % WIDTHS.length];
    try { localStorage.setItem("khi_width_v1", nx.id); } catch (e) { /* abaikan */ }
    applyWidth(nx.id); toast("↔ Lebar: " + nx.nama);
  }
  function widthBtn_() {
    const b = mk("button", "khi-btn khi-btn-ghost khi-wbtn", "↔ " + WIDTHS.find((w) => w.id === curWidth()).nama); b.type = "button";
    b.title = "Ganti lebar tampilan: Normal → Lebar → Penuh (HP & komputer; berlaku untuk kartu depan dan halaman baca)";
    b.addEventListener("click", (ev) => { ev.stopPropagation(); cycleWidth(); });
    return b;
  }
  function sizeBtn_(label, title, fn) {
    const b = mk("button", "khi-btn khi-btn-ghost", label); b.type = "button"; b.title = title + " (sama dengan tombol A-/A+ di header)";
    b.addEventListener("click", (ev) => { ev.stopPropagation(); fn(); }); return b;
  }
  // kartu depan: geser ke kata-kata sebelum/sesudahnya (di ujung tab -> pindah ke tab sebelum/sesudahnya, sama seperti halaman baca)
  function cardGo(delta) {
    const base = chosenCat(); if (!base || !data) return;
    const today = wibDate();
    const cat = (mem.card && catByCode(mem.card.code)) || base;
    const pk = pick(cat, today); if (!pk) return;
    const n = pk.list.length, cats = categories();
    const idx = (mem.card && mem.card.code === cat.kode) ? mem.card.idx : pk.idx, ni = idx + delta;
    if ((ni < 0 || ni >= n) && cats.length > 1) {
      const ci = cats.findIndex((k) => k.kode === cat.kode), nc = cats[mod(ci + (delta < 0 ? -1 : 1), cats.length)], p2 = pick(nc, today);
      mem.card = { code: nc.kode, idx: p2 ? (delta < 0 ? Math.max(0, p2.list.length - 1) : 0) : 0 }; // book243: item terakhir (mundur) / pertama (maju) tab tujuan
      toast((delta < 0 ? "◀ " : "▶ ") + (nc.ikon ? nc.ikon + " " : "") + nc.nama);
    } else mem.card = { code: cat.kode, idx: mod(ni, n) };
    const pb = pick(base, today); if (pb && mem.card.code === base.kode && mem.card.idx === pb.idx) mem.card = null; // kembali ke item hari ini
    mem.cardDir = delta < 0 ? -1 : 1;
    renderCard();
  }
  let cardNavWired = false;
  function wireCardNav() {
    if (cardNavWired) return; cardNavWired = true;
    const card = hostCard();
    let sx = 0, sy = 0, st = 0, active = false;
    const isCtl = (t) => !!(t && t.closest && t.closest("button, input, textarea, select, a"));
    card.addEventListener("pointerdown", (e) => { if (e.pointerType === "mouse" || isCtl(e.target)) { active = false; return; } active = true; sx = e.clientX; sy = e.clientY; st = Date.now(); });
    card.addEventListener("pointerup", (e) => {
      if (!active) return; active = false;
      const dx = e.clientX - sx, dy = e.clientY - sy;
      if (Math.abs(dx) >= 60 && Math.abs(dx) > Math.abs(dy) * 1.5 && Date.now() - st < 900) cardGo(dx < 0 ? 1 : -1);
    });
    card.addEventListener("pointercancel", () => { active = false; });
    let wl = 0;
    card.addEventListener("wheel", (e) => {
      if (Math.abs(e.deltaX) < 40 || Math.abs(e.deltaX) < Math.abs(e.deltaY) * 1.5) return;
      const now = Date.now(); if (now - wl < 600) return; wl = now; e.preventDefault(); cardGo(e.deltaX > 0 ? 1 : -1);
    }, { passive: false });
    document.addEventListener("keydown", (e) => {
      if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || e.defaultPrevented) return;
      const c = el("khiCard"); if (!c || c.hidden || !c.offsetParent) return;                 // kartu tidak tampil
      if (mem.reader) return;                                                                  // halaman baca punya penanganan sendiri
      const t = e.target; if (t && (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable)) return;
      const studio = el("presentStudio"); if (studio && !studio.hidden) return;                // Studio memakai panah untuk slide
      if (document.querySelector(".simple-dialog-overlay")) return;                            // ada dialog terbuka
      e.preventDefault(); cardGo(e.key === "ArrowRight" ? 1 : -1);
    });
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
    box.appendChild(mk("h3", "", "Kata-kata di halaman depan"));
    { const nb = bmList().length, bb = mk("button", "khi-btn", "🔖 Bookmark saya (" + nb + ")"); bb.type = "button"; bb.style.margin = "2px 0 8px"; bb.addEventListener("click", () => { ov.remove(); openBookmarks(); }); box.appendChild(bb); } // book251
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
    // book250 -- PILIH KATA-KATA yang mau dibaca. Daftar mengikuti JADWAL TAYANG (WIB) yang sama dengan kartu: yang belum waktunya tidak muncul.
    const sec = mk("div", "khi-pk"); sec.appendChild(mk("h4", "", "Pilih kata-kata yang mau dibaca"));
    const cats = categories();
    if (cats.length) {
      const sel = document.createElement("select"); sel.className = "khi-pk-sel"; sel.setAttribute("aria-label", "Jenis kata-kata");
      cats.forEach((c) => { const o = document.createElement("option"); o.value = c.kode; o.textContent = (c.ikon ? c.ikon + " " : "") + c.nama; sel.appendChild(o); });
      const def = (mem.reader && catByCode(mem.reader.code)) ? mem.reader.code : (cur ? cur.kode : cats[0].kode); if (cats.some((c) => c.kode === def)) sel.value = def;
      const nextInfo = mk("div", "simple-dialog-hint khi-pk-next"); const lst = mk("div", "khi-list khi-pk-list");
      const fill = () => {
        lst.textContent = ""; const cat = catByCode(sel.value); if (!cat) return;
        const nk = wibKey(), list = listFor(cat, nk), today = (pick(cat, wibDate()) || { idx: -1 }).idx;
        const rows2 = list.map((it, i) => ({ it, i })); if (cat.mode === "tanggal") rows2.reverse(); // yang terbaru di atas
        rows2.forEach(({ it, i }) => {
          const b = mk("button", "khi-pk-row"); b.type = "button";
          const a = airKey(it), d1 = cat.mode === "tanggal" && a ? "📅 " + fmtAirKey(a) : "No. " + (it.no != null && it.no !== "" ? it.no : i + 1);
          b.appendChild(mk("div", "khi-pk-d", d1 + (i === today ? " · ● hari ini" : "")));
          b.appendChild(mk("div", "khi-pk-t", firstChars(it.judul || it.kutipan || it.isi, 80)));
          const lr = lastRead(cat, it); b.appendChild(mk("div", "khi-pk-r", lr ? "✅ dibaca " + fmtWib(lr) : "🆕 belum dibaca"));
          b.addEventListener("click", () => { close(); openReader(cat.kode, i); });
          lst.appendChild(b);
        });
        const later = (data.data[cat.kode] || []).filter((it) => !isShown(cat, it, nk)).map(airKey).sort();
        nextInfo.textContent = later.length ? "⏳ " + later.length + " kata-kata dijadwalkan — berikutnya tayang " + fmtAirKey(later[0]) + ". Tayang otomatis sesuai jam WIB." : (cat.mode === "tanggal" ? "Semua kata-kata di jenis ini sudah tayang." : "");
      };
      sel.addEventListener("change", fill); fill();
      sec.appendChild(sel); sec.appendChild(lst); sec.appendChild(nextInfo);
    } else sec.appendChild(mk("div", "simple-dialog-hint", "Belum ada kata-kata yang tayang."));
    box.appendChild(sec);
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
    host().appendChild(ov); // book250 -- di dalam panel bila sedang layar penuh
  }

  // ------------------------------------------------------------ administrator: tambah kata-kata & kategori (book236)
  const ADMIN_KEY_LS = "khi_admin_key_v1";
  async function adminPost(action, payload) {
    const key = (function () { try { return localStorage.getItem(ADMIN_KEY_LS) || ""; } catch (e) { return ""; } })();
    if (!key) throw new Error("Kunci admin belum diisi (kolom paling atas).");
    const res = await fetch(url(), { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(Object.assign({ action, adminKey: key }, payload)) });
    if (!res.ok) throw new Error("HTTP " + res.status);
    const j = await res.json();
    if (!j || j.ok === false) throw new Error((j && j.error) || "ditolak server");
    return j;
  }
  function openAdmin() {
    if (!enabled() || !adminAllowed()) return;
    const old = el("khiAdminOverlay"); if (old) old.remove();
    const ov = mk("div", "simple-dialog-overlay"); ov.id = "khiAdminOverlay";
    const box = mk("div", "simple-dialog-box khi-admin"); box.style.cssText = "max-width:600px;max-height:92vh;overflow:auto";
    const close = () => ov.remove();
    const lsKey = () => { try { return localStorage.getItem(ADMIN_KEY_LS) || ""; } catch (e) { return ""; } };
    box.appendChild(mk("h3", "", "✍️ Kelola Kata-kata Hari Ini"));
    const fld = (label, node, parent) => { const w = mk("label", "khi-fld"); w.appendChild(mk("span", "", label)); w.appendChild(node); (parent || box).appendChild(w); return node; };
    const inp = (type, ph, val) => { const i2 = document.createElement("input"); i2.type = type; if (ph) i2.placeholder = ph; if (val != null) i2.value = val; return i2; };
    const area = (rows, ph) => { const a = document.createElement("textarea"); a.rows = rows; if (ph) a.placeholder = ph; return a; };
    const status = mk("div", "simple-dialog-hint khi-admin-status"); status.setAttribute("role", "status");
    const say = (t, bad) => { status.textContent = t; status.style.color = bad ? "#b00020" : "#1b6e2b"; };
    let me = null; // { nama, peran }

    // ---- kunci & siapa yang masuk
    const keyIn = fld("🔑 Kunci Admin milik Anda (dari pemilik Sheet) — diisi sekali per perangkat", inp("password", "tempel kunci", lsKey()));
    const whoEl = mk("div", "simple-dialog-hint khi-who"); box.appendChild(whoEl);
    const catBlock = mk("div", "khi-catblock");
    async function checkWho() {
      if (!lsKey()) { me = null; whoEl.textContent = "Belum masuk — isi kunci admin."; whoEl.style.color = ""; catBlock.hidden = true; return; }
      whoEl.textContent = "⏳ Memeriksa kunci…"; whoEl.style.color = "";
      try { const r = await adminPost("whoami", {}); me = { nama: r.nama, peran: r.peran }; whoEl.textContent = "✅ Masuk sebagai " + r.nama + " (" + r.peran + ")" + (r.peran === "penulis" ? " — boleh menambah & mengubah; tidak boleh membuat kategori/tab." : " — boleh menambah, mengubah, menandai hapus, dan membuat kategori/tab."); whoEl.style.color = "#1b6e2b"; catBlock.hidden = r.peran !== "admin"; }
      catch (e) { me = null; whoEl.textContent = "❌ " + e.message; whoEl.style.color = "#b00020"; catBlock.hidden = true; }
    }
    keyIn.addEventListener("change", () => { try { localStorage.setItem(ADMIN_KEY_LS, keyIn.value.trim()); } catch (e) { /* abaikan */ } checkWho(); });
    const chk = mk("button", "chip-btn small", "🔍 Cek Template Google Sheet"); chk.type = "button"; chk.title = "Memeriksa tab, kolom & isi Sheet (sama dengan menu 📅 di Google Sheet → Cek Template)";
    const rpt = mk("div", "khi-report"); rpt.hidden = true;
    chk.addEventListener("click", async () => {
      chk.disabled = true; say("⏳ Memeriksa…"); rpt.hidden = true; rpt.textContent = "";
      try {
        const r = (await adminPost("check", {})).laporan;
        const ic = { error: "❌", warn: "⚠️", info: "ℹ️" };
        say("❌ " + r.ringkas.error + " galat · ⚠️ " + r.ringkas.warn + " peringatan · ℹ️ " + r.ringkas.info + " info", r.ringkas.error > 0);
        const rows = r.isi.filter((x) => x.level !== "info").concat(r.isi.filter((x) => x.level === "info")).slice(0, 40);
        rows.forEach((x) => rpt.appendChild(mk("div", "khi-rpt-" + x.level, ic[x.level] + " " + (x.tab ? x.tab + (x.row ? " baris " + x.row : "") + ": " : "") + x.msg)));
        if (!rows.length) rpt.appendChild(mk("div", "khi-rpt-info", "✅ Template lengkap dan tidak ada masalah."));
        rpt.hidden = false;
      } catch (e) { say("❌ " + e.message, true); } finally { chk.disabled = false; }
    });
    box.appendChild(chk); box.appendChild(rpt);
    box.appendChild(mk("hr"));

    // ---- form tambah / ubah
    const formTitle = mk("h4", "", "➕ Tambah kata-kata"); box.appendChild(formTitle);
    const catSel = document.createElement("select");
    ((data && data.kategori) || []).forEach((k) => { const o = document.createElement("option"); o.value = k.kode; o.textContent = (k.ikon ? k.ikon + " " : "") + k.nama + "  (" + (k.mode || "urut") + ")"; catSel.appendChild(o); });
    fld("Kategori", catSel);
    const judul = fld("Judul (boleh kosong)", inp("text", ""));
    const kutipan = fld("Kutipan PENDEK (tampil di kartu)", area(3, "kata-kata menarik, ≤ 220 karakter"));
    const counter = mk("div", "simple-dialog-hint", "0 karakter"); box.appendChild(counter);
    const maxQ = parseInt((data && data.pengaturan && data.pengaturan.panjang_maks_kutipan) || "220", 10) || 220;
    const upCount = () => { const n = kutipan.value.length; counter.textContent = n + " karakter" + (n > maxQ ? " — terlalu panjang untuk kartu (akan terpotong ...)" : ""); counter.style.color = n > maxQ ? "#a15c00" : ""; };
    kutipan.addEventListener("input", upCount);
    const isi = fld("Isi lengkap (opsional; pisahkan paragraf dengan baris kosong)", area(6, ""));
    const sumber = fld("Sumber (opsional)", inp("text", ""));
    const ref = fld("Referensi (opsional, mis. Yoh 3:16)", inp("text", ""));
    const tgl = fld("Jadwal tayang (hanya untuk kategori bermode 'tanggal'; boleh kosong). Contoh: 2026-12-01 = tampil mulai 00:00 WIB · 2026-12-01 10:00 = tampil jam 10:00 WIB", inp("text", "2026-12-01 10:00"));
    let editing = null; // { kode, row, no }
    const saveBtn = mk("button", "chip-btn small primary", "💾 Simpan ke Google Sheet"); saveBtn.type = "button";
    const cancelEdit = mk("button", "chip-btn small", "✖ Batal ubah"); cancelEdit.type = "button"; cancelEdit.hidden = true;
    const clearForm = () => { [judul, kutipan, isi, sumber, ref, tgl].forEach((x) => { x.value = ""; }); upCount(); };
    const setEditing = (e) => { editing = e; catSel.disabled = !!e; saveBtn.textContent = e ? "💾 Simpan Perubahan (baris " + e.row + ")" : "💾 Simpan ke Google Sheet"; cancelEdit.hidden = !e; formTitle.textContent = e ? "✏️ Ubah kata-kata (no " + (e.no == null ? "-" : e.no) + ")" : "➕ Tambah kata-kata"; };
    cancelEdit.addEventListener("click", () => { setEditing(null); clearForm(); say(""); });
    saveBtn.addEventListener("click", async () => {
      if (!kutipan.value.trim() && !isi.value.trim()) { say("Isi kutipan atau isi lengkap dulu.", true); return; }
      saveBtn.disabled = true; say("⏳ Menyimpan…");
      try {
        let msg;
        if (editing) {
          const r = await adminPost("updateItem", { kode: editing.kode, row: editing.row, expectNo: editing.no, judul: judul.value, kutipan: kutipan.value, isi: isi.value, sumber: sumber.value, referensi: ref.value, tanggal: tgl.value });
          msg = "✅ Perubahan tersimpan (baris " + r.row + ").";
          setEditing(null); clearForm();
        } else {
          const r = await adminPost("addItem", { kode: catSel.value, judul: judul.value, kutipan: kutipan.value, isi: isi.value, sumber: sumber.value, referensi: ref.value, tanggal: tgl.value });
          msg = "✅ Tersimpan di tab “" + r.tab + "” baris " + r.row + " (no " + r.no + ").";
          clearForm();
        }
        say(msg + " Memperbarui data…");
        await refresh(true); say(msg + " Data sudah diperbarui.");
        if (!listEl.hidden) loadList(true); // segarkan daftar tanpa menimpa pesan sukses
      } catch (e) { say("❌ " + e.message, true); } finally { saveBtn.disabled = false; }
    });
    const rowBtns = mk("div", "khi-actions"); rowBtns.appendChild(saveBtn); rowBtns.appendChild(cancelEdit); box.appendChild(rowBtns);
    box.appendChild(mk("hr"));

    // ---- daftar: ubah / tandai hapus
    box.appendChild(mk("h4", "", "📝 Ubah / tandai hapus"));
    box.appendChild(mk("div", "simple-dialog-hint", "Tidak ada hapus permanen: “🗑 Tandai hapus” hanya menyembunyikan dari aplikasi dan memberi tanda untuk dihapus MANUAL di Google Sheet."));
    const listSel = document.createElement("select");
    ((data && data.kategori) || []).forEach((k) => { const o = document.createElement("option"); o.value = k.kode; o.textContent = (k.ikon ? k.ikon + " " : "") + k.nama; listSel.appendChild(o); });
    fld("Kategori", listSel);
    const loadBtn = mk("button", "chip-btn small", "📋 Muat daftar"); loadBtn.type = "button";
    const listEl = mk("div", "khi-list"); listEl.hidden = true;
    async function loadList(quiet) {
      loadBtn.disabled = true; if (quiet !== true) say("⏳ Memuat daftar…");
      try {
        const r = await adminPost("listItems", { kode: listSel.value });
        listEl.textContent = ""; listEl.hidden = false;
        if (!r.items.length) listEl.appendChild(mk("div", "simple-dialog-hint", "Belum ada baris di tab ini."));
        r.items.forEach((it) => {
          const row = mk("div", "khi-li" + (it.hapus ? " khi-li-del" : "") + (!it.aktif && !it.hapus ? " khi-li-off" : ""));
          const t = mk("div", "khi-li-t", (it.no != null ? it.no + ". " : "") + (it.judul ? it.judul + " — " : "") + firstChars(it.kutipan || it.isi, 90));
          if (it.hapus) t.appendChild(mk("b", "", "  🗑 bertanda hapus"));
          else if (!it.aktif) t.appendChild(mk("b", "", "  (nonaktif)"));
          row.appendChild(t);
          if (it.oleh) row.appendChild(mk("div", "khi-li-by", "diubah oleh " + it.oleh + (it.pada ? " · " + it.pada.slice(0, 16).replace("T", " ") : "")));
          const bar = mk("div", "khi-actions");
          const ed = mk("button", "khi-btn khi-btn-ghost", "✏️ Ubah"); ed.type = "button";
          ed.addEventListener("click", () => {
            catSel.value = listSel.value; judul.value = it.judul; kutipan.value = it.kutipan; isi.value = it.isi; sumber.value = it.sumber; ref.value = it.referensi; tgl.value = (it.tanggal || "") + (it.tanggal && it.jam ? " " + it.jam : "");
            upCount(); setEditing({ kode: listSel.value, row: it.row, no: it.no }); say("Mengubah baris " + it.row + " — ubah isi di atas lalu tekan Simpan Perubahan.");
            formTitle.scrollIntoView({ block: "start" });
          });
          const mkb = mk("button", "khi-btn khi-btn-ghost", it.hapus ? "↩︎ Batal tanda hapus" : "🗑 Tandai hapus"); mkb.type = "button";
          mkb.addEventListener("click", async () => {
            mkb.disabled = true;
            try { await adminPost(it.hapus ? "unmarkDelete" : "markDelete", { kode: listSel.value, row: it.row, expectNo: it.no }); await refresh(true); await loadList(true); say(it.hapus ? "✅ Tanda hapus dicabut." : "✅ Ditandai hapus — disembunyikan dari aplikasi. Hapus barisnya manual di Google Sheet."); }
            catch (e) { say("❌ " + e.message, true); mkb.disabled = false; }
          });
          bar.appendChild(ed); bar.appendChild(mkb); row.appendChild(bar); listEl.appendChild(row);
        });
        if (quiet !== true) say("✅ " + r.items.length + " baris dimuat.");
      } catch (e) { say("❌ " + e.message, true); } finally { loadBtn.disabled = false; }
    }
    loadBtn.addEventListener("click", loadList);
    box.appendChild(loadBtn); box.appendChild(listEl);
    box.appendChild(mk("hr"));

    // ---- kategori / tab baru (hanya peran admin)
    catBlock.hidden = true;
    catBlock.appendChild(mk("h4", "", "🆕 Buat kategori / tab baru"));
    const nKode = fld("Kode (2-12: huruf besar/angka/_), mis. DOA", inp("text", "DOA"), catBlock);
    const nNama = fld("Nama yang tampil di kartu, mis. Doa Hari Ini", inp("text", ""), catBlock);
    const nIkon = fld("Ikon (emoji, opsional)", inp("text", "🙏"), catBlock);
    const nTab = fld("Nama tab di Google Sheet (kosong = dari nama)", inp("text", ""), catBlock);
    const nMode = document.createElement("select");
    [["urut", "urut — mulai no 1, +1 tiap hari"], ["hari_ke", "hari_ke — hari ke-N tahun → no N"], ["tanggal", "tanggal — sesuai tanggal"], ["acak_harian", "acak_harian"], ["acak_bebas", "acak_bebas"]].forEach((m2) => { const o = document.createElement("option"); o.value = m2[0]; o.textContent = m2[1]; nMode.appendChild(o); });
    fld("Mode", nMode, catBlock);
    const catBtn = mk("button", "chip-btn small primary", "➕ Buat Kategori + Tab"); catBtn.type = "button";
    catBtn.addEventListener("click", async () => {
      if (!nKode.value.trim() || !nNama.value.trim()) { say("Kode dan nama wajib diisi.", true); return; }
      catBtn.disabled = true; say("⏳ Membuat tab…");
      try {
        const r = await adminPost("addCategory", { kode: nKode.value, nama: nNama.value, ikon: nIkon.value, tab: nTab.value, mode: nMode.value });
        await refresh(true);
        [catSel, listSel].forEach((sel) => { const o = document.createElement("option"); o.value = r.kode; o.textContent = nNama.value + "  (" + nMode.value + ")"; sel.appendChild(o); });
        catSel.value = r.kode;
        say("✅ Tab “" + r.tab + "” dibuat. Pilih kategori itu di atas untuk mengisi kata-katanya.");
        [nKode, nNama, nIkon, nTab].forEach((x) => { x.value = ""; });
      } catch (e) { say("❌ " + e.message, true); } finally { catBtn.disabled = false; }
    });
    catBlock.appendChild(catBtn); box.appendChild(catBlock);
    box.appendChild(status);
    const act = mk("div", "simple-dialog-actions"); const cl = mk("button", "chip-btn small", "Tutup"); cl.type = "button"; cl.addEventListener("click", close); act.appendChild(cl); box.appendChild(act);
    ov.appendChild(box); ov.addEventListener("mousedown", (ev) => { if (ev.target === ov) close(); });
    document.body.appendChild(ov);
    checkWho();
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
    // book236 -- PERBAIKAN: dulu `finally { refreshing = null }` bisa jalan SEBELUM `refreshing = ...` ditetapkan (bila pengecekan selesai tanpa await,
    // mis. "baru dicek < 3 jam lalu"), sehingga penanda tersangkut dan tombol "Perbarui sekarang" selalu menjawab "sudah terbaru" tanpa mengecek.
    const run = (async () => {
      if (typeof navigator !== "undefined" && navigator.onLine === false) return "offline";
      const st = state();
      if (!force && data && st.lastCheck && Date.now() - st.lastCheck < CHECK_EVERY_MS) return "same";
      let remoteVer = null;
      try { remoteVer = String((await getJson({ action: "version" })).versi); } catch (e) { return "offline"; }
      st.lastCheck = Date.now(); saveState(st);
      if (data && String(data.versi) === remoteVer) return "same";
      try {
        const all = await getJson({ action: "all" });
        if (!all || !Array.isArray(all.kategori) || typeof all.data !== "object" || !all.data) throw new Error("respons tidak lengkap"); // book251 -- data tersimpan TIDAK ditimpa bila respons rusak
        data = { versi: String(all.versi), fetchedAt: new Date().toISOString(), pengaturan: all.pengaturan || {}, kategori: all.kategori || [], data: all.data || {} };
        await saveStored(data);
        renderCard();
        if (mem.reader) renderReader();
        return "updated";
      } catch (e) { return "offline"; }
    })();
    refreshing = run;
    run.then(() => { if (refreshing === run) refreshing = null; }, () => { if (refreshing === run) refreshing = null; });
    return run;
  }

  // ------------------------------------------------------------ mulai
  let started = false;
  async function init() {
    applyWidth(curWidth()); // book242
    if (started) return; started = true;
    const es = el("emptyState");
    if (es && typeof MutationObserver !== "undefined") {
      // hanya memantau atribut hidden milik #emptyState & isi <p> pesannya (BUKAN kartu sendiri -> tidak berputar-putar)
      const mo = new MutationObserver(() => renderCard());
      mo.observe(es, { attributes: true, attributeFilter: ["hidden"] });
      const pp = es.querySelector("p"); if (pp) mo.observe(pp, { childList: true, characterData: true });
    }
    const mb = el("khiMenuBtn"), ab = el("khiAdminBtn"), tg = el("menuToggle");
    if (mb) mb.addEventListener("click", async () => { closeMoreMenu(); if (!data) await refresh(true); if (data) openPicker(); });
    if (ab) ab.addEventListener("click", async () => { closeMoreMenu(); if (!data) await refresh(true); openAdmin(); });
    if (tg) tg.addEventListener("click", syncMenu);
    syncMenu();
    if (!enabled()) return;
    data = await loadStored();
    renderCard();
    wireLeave(); // book253
    refresh(false);
    window.addEventListener("online", () => { refresh(false); renderCard(); });
    window.addEventListener("offline", () => renderCard());
    document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") refresh(false); });
    // book244 -- saat waktu tayang tiba (halaman sedang terbuka), kartu depan ikut berubah tanpa muat ulang
    const airSig = () => categories().map((c) => c.kode + ":" + listFor(c).length).join("|");
    let lastSig = airSig();
    setInterval(() => { if (!data || document.visibilityState !== "visible") return; const s = airSig(); if (s !== lastSig) { lastSig = s; renderCard(); } }, 20000);
    setInterval(() => { if (document.visibilityState === "visible") refresh(false); }, POLL_EVERY_MS); // book237 -- pembaruan tanpa perlu muat ulang halaman
  }
  const boot = () => setTimeout(init, 1200);
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();

  window.KHI = { mediaState: () => ({ act: M.act, sc: { playing: M.sc.playing, link: M.sc.link, title: M.sc.title }, yt: { playing: M.yt.playing, link: M.yt.link, title: M.yt.title } }), mediaStop, mediaToggle, _leaveCheck: leaveCheck, _parts: speechParts, openBookmarks, bmList, bmToggle, bmIsOn, toggleFull() { setFull(!mem.full); }, isFull: () => !!mem.full, lastRead, markRead, itemId, fmtWib, lastReadText, canSpeak, readerOpen, toggleSpeech, stopSpeech, wibNow, wibKey, init, refresh, renderCard, openReader, closeReader, openPicker, openAdmin, copyText, itemAsText, syncMenu, pick, effDate, dayOfYear, categories, _setData(d) { data = d; }, _getData() { return data; }, _resetStarted() { started = false; } };
})();
