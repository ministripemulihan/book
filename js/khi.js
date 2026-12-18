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
    if (sp.key && sp.key !== cat.kode + ":" + shownIdx) stopSpeech(); // kartu digeser -> bacaan suara berhenti
    card.textContent = "";
    const cap = mk("div", "khi-cap"); cap.appendChild(mk("span", "khi-ico", cat.ikon || "📅")); cap.appendChild(mk("span", "", cat.nama));
    const body = mk("div", "khi-text" + (mem.cardDir > 0 ? " khi-in-r" : mem.cardDir < 0 ? " khi-in-l" : ""));
    mem.cardDir = 0;
    if (it.judul) body.appendChild(mk("div", "khi-title", it.judul));
    body.appendChild(mk("div", "khi-quote", it.kutipan || firstChars(it.isi, 200)));
    const ref = [it.referensi, it.sumber].filter(Boolean).join(" · ");
    // book238 -- penanda jenis: ✅ = tersimpan di perangkat, bisa dibaca OFFLINE (memperbarui dari Sheet butuh internet 🌐)
    const tagOff = mk("span", "khi-offtag", "✅"); tagOff.title = "Offline ✅ — kata-kata ini sudah tersimpan di perangkat dan bisa dibaca tanpa internet. Memperbarui dari Google Sheet butuh internet 🌐.";
    tagOff.setAttribute("aria-label", "Bisa dibaca offline"); card.appendChild(tagOff);
    card.appendChild(cap); card.appendChild(body);
    if (ref) card.appendChild(mk("div", "khi-ref", ref));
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
    act.appendChild(read); act.appendChild(cp); act.appendChild(sw); act.appendChild(rf); card.appendChild(act);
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
    wireSwipe();
    if (typeof hideAllPanels === "function") hideAllPanels();
    const es = el("emptyState"); if (es) es.hidden = true;
    renderReader();
    const p = panel(); p.hidden = false;
    try { p.scrollIntoView({ block: "start" }); window.scrollTo(0, 0); } catch (e) { /* abaikan */ }
  }
  // ------------------------------------------------------------ BACA SUARA (book245) -- tombol ▶️ di header atas (yang sama dengan baca Alkitab)
  // Memakai suara/bahasa/kecepatan yang sama dengan Alkitab (ttsSettings + pickVoice() di js/app.js; suara Google bila ada). Dibacakan: judul, referensi, isi.
  // Teks dipecah per kalimat (TtsSync.splitSegments) supaya tidak terpotong di HP. Jeda = berhenti di kalimat itu, ▶️ lagi = lanjut dari kalimat yang sama
  // (speechSynthesis.pause() tidak andal di HP). Pindah slide / Kembali = berhenti.
  const sp = { chunks: null, i: 0, playing: false, key: "", seq: 0 };
  const speechOk = () => typeof SpeechSynthesisUtterance !== "undefined" && typeof window !== "undefined" && "speechSynthesis" in window;
  function speechChunks(it) {
    const out = [];
    const add = (t) => { t = String(t || "").trim(); if (!t) return; const segs = typeof TtsSync !== "undefined" ? TtsSync.splitSegments(t) : [{ text: t }]; segs.forEach((s) => { const x = String(s.text || "").trim(); if (x) out.push(x); }); };
    add(it.judul); add(it.referensi);
    String(it.isi || it.kutipan || "").split(/\n\s*\n/).forEach(add);
    return out;
  }
  function speechBtn(on) {
    const b = el("ttsToggle"); if (!b) return;
    b.textContent = on ? "⏸" : "▶️"; b.classList.toggle("playing", !!on);
    b.title = on ? "Jeda pembacaan kata-kata ini" : (sp.chunks && sp.i > 0 && sp.i < sp.chunks.length ? "Lanjutkan pembacaan kata-kata ini" : "Bacakan kata-kata ini (suara)");
  }
  function speakNext(seq) {
    if (seq !== sp.seq || !sp.playing) return;
    if (sp.i >= sp.chunks.length) { sp.playing = false; sp.i = 0; speechBtn(false); return; }
    const u = new SpeechSynthesisUtterance(sp.chunks[sp.i]);
    const S = typeof ttsSettings !== "undefined" ? ttsSettings : { lang: "id-ID", rate: 1 };
    try { const v = typeof pickVoice === "function" ? pickVoice() : null; if (v) u.voice = v; } catch (e) { /* pakai suara bawaan */ }
    u.lang = S.lang || "id-ID"; u.rate = S.rate || 1;
    const adv = () => { if (seq !== sp.seq || !sp.playing) return; sp.i++; speakNext(seq); };
    u.onend = adv;
    u.onerror = (e) => { if (e && (e.error === "interrupted" || e.error === "canceled")) return; adv(); };
    window.speechSynthesis.speak(u);
  }
  function readerOpen() { return !!mem.reader; }
  // book246 -- target bacaan: halaman baca bila terbuka; jika tidak, kartu depan yang sedang tampil (saat belum ada pasal Alkitab dibuka)
  function speechTarget() { if (mem.reader) return mem.reader; const c = hostCard(); return c && !c.hidden && mem.shown ? mem.shown : null; }
  const canSpeak = () => !!speechTarget();
  function toggleSpeech() {
    const r = speechTarget(); if (!r) return false;
    if (!speechOk()) { toast("Perangkat/browser ini tidak mendukung pembacaan suara"); return true; }
    if (sp.playing) { sp.playing = false; sp.seq++; window.speechSynthesis.cancel(); speechBtn(false); return true; }
    const cat = catByCode(r.code), it = cat ? listFor(cat)[r.idx] : null; if (!it) return true;
    try { if (typeof ttsPlaying !== "undefined" && ttsPlaying && typeof stopTTS === "function") stopTTS(); } catch (e) { /* abaikan */ }
    const key = r.code + ":" + r.idx;
    if (sp.key !== key || !sp.chunks) { sp.chunks = speechChunks(it); sp.i = 0; sp.key = key; }
    if (!sp.chunks.length) { toast("Tidak ada teks untuk dibacakan"); return true; }
    if (sp.i >= sp.chunks.length) sp.i = 0;
    window.speechSynthesis.cancel();
    sp.playing = true; sp.seq++; speechBtn(true); speakNext(sp.seq);
    return true;
  }
  function stopSpeech() {
    if (!sp.key && !sp.playing) return;
    sp.playing = false; sp.seq++; sp.chunks = null; sp.i = 0; sp.key = "";
    try { if (speechOk()) window.speechSynthesis.cancel(); } catch (e) { /* abaikan */ }
    try { if (typeof updateTTSButton === "function") updateTTSButton(); } catch (e) { const b = el("ttsToggle"); if (b) { b.textContent = "▶️"; b.classList.remove("playing"); } }
  }

  function closeReader() {
    stopSpeech();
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
    const p = panel(); p.textContent = "";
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
    const parts = [back, ttl, fm, fp, widthBtn_(), ff, cpy];
    if (navigator.share) {
      const sh = mk("button", "khi-btn khi-btn-ghost", "↗️"); sh.type = "button"; sh.title = "Bagikan lewat aplikasi lain";
      sh.addEventListener("click", () => { navigator.share({ title: it.judul || cat.nama, text: itemAsText(it, true) }).catch(() => {}); });
      parts.push(sh);
    }
    parts.push(rfb);
    parts.forEach((x) => bar.appendChild(x));
    p.appendChild(bar);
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
    if (it.judul) art.appendChild(mk("h2", "khi-h", it.judul));
    if (it.referensi) art.appendChild(mk("div", "khi-refline", it.referensi));
    const full = it.isi || it.kutipan;
    String(full).split(/\n{2,}/).forEach((para) => { const t = para.trim(); if (t) art.appendChild(mk("p", "khi-p", t)); });
    if (it.isi && it.kutipan && !String(it.isi).includes(it.kutipan.slice(0, 40))) { /* kutipan hanya tampil di kartu */ }
    if (it.sumber) art.appendChild(mk("div", "khi-source", "— " + it.sumber));
    // tombol salin DI DALAM bacaan (selain yang di bilah atas)
    const inner = mk("div", "khi-inner-actions");
    const cpIn = mk("button", "khi-btn", "📋 Salin kata-kata ini"); cpIn.type = "button"; wireCopy(cpIn, () => itemAsText(it, true), "📋 Salin kata-kata ini");
    inner.appendChild(cpIn);
    if (navigator.share) { const shIn = mk("button", "khi-btn khi-btn-ghost", "↗️ Bagikan"); shIn.type = "button"; shIn.addEventListener("click", () => { navigator.share({ title: it.judul || cat.nama, text: itemAsText(it, true) }).catch(() => {}); }); inner.appendChild(shIn); }
    art.appendChild(inner);
    p.appendChild(art);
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
  }
  // book239/243 -- navigasi: di dalam kategori ‹ › ; bila sudah di item PALING AWAL / PALING AKHIR, geser/tekan lagi = pindah ke tab (kategori)
  // SEBELUMNYA / BERIKUTNYA (berputar). book243: maju -> item PERTAMA tab berikutnya; mundur -> item TERAKHIR tab sebelumnya
  // (mengetuk tab langsung = kata-kata HARI INI tab itu). Hanya 1 kategori -> berputar di kategori itu.
  function toast(msg) {
    let t = el("khiToast"); // book242 -- 1 penanda tetap di <body> (dulu di dalam panel baca, sehingga tidak bisa dipakai kartu depan)
    if (!t) { t = mk("div", "khi-toast"); t.id = "khiToast"; document.body.appendChild(t); }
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

  window.KHI = { canSpeak, readerOpen, toggleSpeech, stopSpeech, wibNow, wibKey, init, refresh, renderCard, openReader, closeReader, openPicker, openAdmin, copyText, itemAsText, syncMenu, pick, effDate, dayOfYear, categories, _setData(d) { data = d; }, _getData() { return data; }, _resetStarted() { started = false; } };
})();
