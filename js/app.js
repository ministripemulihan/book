// ============================================================
//  APLIKASI UTAMA
// ============================================================ 
let bibleData = [];       // seluruh ayat (semua bahasa), dimuat sekali ke memori dari IndexedDB
let verseIndex = {};      // lang -> bookNumber -> chapter -> [ayat...] (terurut), untuk akses instan
let chaptersByBook = {};  // lang -> bookNumber -> [nomor pasal...] (terurut)
let currentLang = null;
let currentBookNum = null;
let currentChapter = null;
let highlightVerse = null;
// true kalau catatan ayat yang di-highlight harus LANGSUNG dibuka otomatis
// (mis. dari menu "Catatan Saya" / hasil pencarian catatan) -- false untuk
// navigasi biasa (pencarian ayat, strip lompat ayat, dst) supaya tidak
// membuka catatan tanpa diminta & membingungkan pembaca. Lihat
// buildVerseBlock() & renderChapter().
let highlightVerseOpenNote = false;
// Ayat yang sedang ditampilkan sendirian di mode "🔎 1 Ayat Saja" (lihat
// initVerseModeControl() & renderChapter()) -- null kalau mode "📖 Seluruh
// Pasal" sedang aktif.
let currentSingleVerse = null;
let currentUser = null;        // username (huruf kecil) yang sedang login
let currentUserDisplay = null; // nama tampilan
let currentUserSaudara = null; // "Saudara"/"Saudari" dari kolom "Saudara/i" di Sheet Pengguna (dipakai AI Chat Gembala menyapa pengguna, lihat js/aichat.js)
// Bahasa DEFAULT milik pengguna yang sedang login, dari kolom "Language"
// (atau "Bahasa" kalau "Language" kosong) di Sheet Pengguna -- lihat
// normalizeUserRecord() di js/csv.js (extra.language / extra.bahasa) dan
// initLanguageSelector() di bawah. Kosong ("") = tidak diatur admin, jadi
// pemilihan bahasa jatuh balik ke default aplikasi (Indonesia).
let currentUserExtraLanguage = "";
let currentChapterVerses = []; // ayat-ayat pasal yang sedang ditampilkan (dipakai TTS & modal catatan)
let verseById = {};            // id ayat ("lang_verseId") -> objek ayat, dipakai menu "Catatan Saya"

const el = (id) => document.getElementById(id);

// ------------------------------------------------------------
// 0b) UTIL: catatan HTML aman (whitelist tag) + salin ke clipboard
// ------------------------------------------------------------
// Beberapa versi (mis. rvind/rveng) menyimpan catatan kaki panjang berisi
// markup HTML dasar (<p>, <sup>, <b>, dst). Fungsi ini merender markup itu
// apa adanya (bukan teks mentah "<p>...</p>"), tapi tetap membuang tag/atribut
// yang tidak ada dalam daftar putih supaya aman (tidak ada <script>, event
// handler, dsb).
const NOTE_HTML_ALLOWED_TAGS = new Set([
  "P", "BR", "B", "STRONG", "I", "EM", "U", "SUP", "SUB", "SPAN", "DIV", "A",
]);
function sanitizeNoteHtml(html) {
  if (!html) return "";
  const template = document.createElement("template");
  template.innerHTML = html;
  const walk = (node) => {
    [...node.childNodes].forEach((child) => {
      if (child.nodeType === Node.ELEMENT_NODE) {
        if (!NOTE_HTML_ALLOWED_TAGS.has(child.tagName)) {
          // ganti elemen yang tidak diizinkan dengan isi teksnya saja
          const text = document.createTextNode(child.textContent);
          child.replaceWith(text);
          return;
        }
        [...child.attributes].forEach((attr) => {
          const name = attr.name.toLowerCase();
          const isSafeHref = child.tagName === "A" && name === "href" && /^https?:\/\//i.test(attr.value);
          if (!isSafeHref) child.removeAttribute(attr.name);
        });
        if (child.tagName === "A") child.setAttribute("target", "_blank");
        walk(child);
      }
    });
  };
  walk(template.content);
  return template.innerHTML;
}

// Ubah catatan (yang mungkin berisi tag HTML dasar) menjadi teks polos —
// dipakai saat menyalin catatan ke clipboard.
function noteHtmlToPlainText(html) {
  if (!html) return "";
  const template = document.createElement("template");
  template.innerHTML = sanitizeNoteHtml(html).replace(/<\/p>/gi, "\n\n").replace(/<br\s*\/?>/gi, "\n");
  return (template.content.textContent || "").replace(/\n{3,}/g, "\n\n").trim();
}

// Mengubah referensi silang di dalam teks Catatan menjadi TOMBOL yang bisa
// diklik -- saat diklik, ayat yang dirujuk langsung tampil SEBARIS di
// bawahnya (lihat toggleInlineVerseRefPreview()), TIDAK membuka tab/jendela
// baru. Dijalankan SETELAH sanitizeNoteHtml() supaya hanya beroperasi pada
// HTML yang sudah aman (tag & atribut liar sudah dibuang).
//
// Dua pola dikenali, DALAM SATU KALI JALAN (kiri ke kanan) supaya urutan
// kemunculannya di teks ikut menentukan konteks kitab/pasal yang benar:
//
//   1) Referensi OSIS penuh -- "Psa_74:16", "Gen_1:8", atau rentang ayat
//      "Luk_3:23-28" (rentang -28 ikut ditangkap lewat grup opsional
//      `(?:-(\d+))?`, jadi tombolnya menampilkan SEMUA ayat 23 s.d. 28,
//      bukan cuma ayat pertamanya). Juga menangani referensi PASAL SAJA
//      tanpa ":ayat" (mis. "Luk_3", umum dipakai di footnote seperti
//      "lihat note 382 di Luk_3") -- ini tidak jadi tombol ayat spesifik,
//      tapi TETAP memindahkan konteks untuk pola (2) di bawah.
//
//   2) Referensi RELATIF gaya "(ay. 4, 10, 12, 21, 25)" / "(vv. 11-12, 21)"
//      / "(cf. vv. 4, 10)" -- ini TIDAK menyebut kitab/pasal sama sekali,
//      karena maksudnya adalah "ayat-ayat lain DI PASAL YANG SAMA sedang
//      dibicarakan". Pasal itu adalah pasal ayat catatan ini sendiri
//      (ownBookNum/ownChapter) SECARA DEFAULT, TAPI begitu ada referensi
//      OSIS eksplisit (pola 1) muncul lebih dulu di dalam teks yang sama,
//      konteksnya BERPINDAH ke situ -- persis cara pembaca manusia
//      menafsirkannya (mis. "...berdasarkan Gen_1:3 membuktikan sesuatu
//      (ay. 10)" -> ay. 10 di sini artinya Kejadian 1:10, BUKAN pasal
//      ayat catatan ini). Setiap angka dalam daftarnya (boleh rentang
//      "11-12" & boleh berhuruf seperti "2b") jadi tombol tersendiri.
function linkifyOsisReferences(safeHtml, ownBookNum, ownChapter) {
  if (!safeHtml) return safeHtml;

  // Konteks kitab/pasal AKTIF -- lihat penjelasan pola (2) di atas.
  let ctxBook = ownBookNum || null;
  let ctxChapter = ownChapter || null;

  const OSIS_PART = "\\b([1-3]?[A-Za-z]{2,4})_(\\d+)(?::(\\d+)(?:-(\\d+))?)?\\b";
  const AY_PART = "\\((?:cf\\.?\\s+)?(ay\\.|vv?\\.)\\s*([0-9][0-9a-z,\\-\\s]*[0-9a-z]?)\\)";
  const combined = new RegExp(OSIS_PART + "|" + AY_PART, "gi");

  return safeHtml.replace(combined, (m, abbr, chapter, verseStart, verseEnd, ayPrefix, ayList) => {
    if (abbr) {
      // --- pola (1): referensi OSIS ---
      const book = OSIS_ABBR_INDEX[abbr.toLowerCase()];
      if (!book) return m; // singkatan tidak dikenal -- biarkan sbg teks biasa, jangan ubah konteks
      ctxBook = book.num;
      ctxChapter = parseInt(chapter, 10);
      if (!verseStart) {
        // Referensi PASAL SAJA (mis. "Luk_3", tanpa ":ayat") -- konteks
        // sudah dipindah di atas; tombolnya sendiri buka pasal itu di
        // ayat 1 (tidak ada ayat spesifik yang bisa dirujuk).
        return `<button type="button" class="note-verse-ref" data-book="${book.num}" data-chapter="${chapter}" data-verse="1">📖 ${book.name} ${chapter}</button>`;
      }
      const label = verseEnd
        ? `${book.name} ${chapter}:${verseStart}-${verseEnd}`
        : `${book.name} ${chapter}:${verseStart}`;
      const endAttr = verseEnd ? ` data-verse-end="${verseEnd}"` : "";
      return `<button type="button" class="note-verse-ref" data-book="${book.num}" data-chapter="${chapter}" data-verse="${verseStart}"${endAttr}>📖 ${label}</button>`;
    }

    // --- pola (2): "(ay. 4, 10, 12, 21, 25)" dst, relatif ke konteks aktif ---
    if (!ctxBook || !ctxChapter) return m; // tidak ada konteks kitab/pasal sama sekali -- biarkan teks biasa
    const items = ayList.split(",").map((tokRaw) => {
      const tok = tokRaw.trim();
      const rangeMatch = tok.match(/^(\d+)[a-z]?(?:-(\d+)[a-z]?)?$/i);
      if (!rangeMatch) return escapeHtml(tok); // token aneh (bukan angka) -- biarkan apa adanya, jangan jadi tombol
      const vs = rangeMatch[1];
      const ve = rangeMatch[2] || null;
      const endAttr = ve ? ` data-verse-end="${ve}"` : "";
      return `<button type="button" class="note-verse-ref note-verse-ref-inline" data-book="${ctxBook}" data-chapter="${ctxChapter}" data-verse="${vs}"${endAttr}>${escapeHtml(tok)}</button>`;
    }).join(", ");
    return `(${ayPrefix} ${items})`;
  });
}

// Menampilkan/menyembunyikan ayat yang dirujuk TEPAT DI BAWAH tombol
// referensinya (di dalam panel catatan yang sama) -- bahasanya SAMA dengan
// bahasa ayat/catatan yang sedang dibuka (`lang`), bukan bahasa lain, dan
// TIDAK membuka tab/jendela/pembaca baru. Kalau tombolnya berupa RENTANG
// ayat (mis. "Lukas 3:23-28"), SEMUA ayat dalam rentang itu ditampilkan
// berurutan (bukan cuma ayat pertamanya saja).
function toggleInlineVerseRefPreview(btn, lang) {
  const existing = btn.nextElementSibling;
  if (existing && existing.classList && existing.classList.contains("note-verse-ref-preview")) {
    existing.remove();
    btn.classList.remove("active");
    return;
  }
  const bookNum = parseInt(btn.dataset.book, 10);
  const chapter = parseInt(btn.dataset.chapter, 10);
  const verseStart = parseInt(btn.dataset.verse, 10);
  const verseEnd = btn.dataset.verseEnd ? parseInt(btn.dataset.verseEnd, 10) : verseStart;
  const chapterVerses = getChapterVerses(lang, bookNum, chapter);
  const found = chapterVerses.filter((x) => x.verse >= verseStart && x.verse <= verseEnd);
  const book = BOOKS.find((b) => b.num === bookNum);
  const bookLabel = book ? book.name : bookNum;

  const preview = document.createElement("div");
  preview.className = "note-verse-ref-preview";

  if (!found.length) {
    const refEl = document.createElement("div");
    refEl.className = "note-verse-ref-preview-ref";
    refEl.textContent = verseEnd > verseStart
      ? `${bookLabel} ${chapter}:${verseStart}-${verseEnd}`
      : `${bookLabel} ${chapter}:${verseStart}`;
    preview.appendChild(refEl);
    const textEl = document.createElement("div");
    textEl.className = "note-verse-ref-preview-text";
    textEl.textContent = `(ayat tidak ditemukan di bahasa ini — ${langLabelFor(lang)})`;
    preview.appendChild(textEl);
  } else {
    // Rentang > 1 ayat: setiap ayat ditampilkan dengan nomornya masing-
    // masing (mirip tampilan baca normal), bukan digabung jadi satu
    // paragraf tanpa nomor -- supaya tetap jelas ayat mana yang mana.
    found.forEach((v) => {
      const refEl = document.createElement("div");
      refEl.className = "note-verse-ref-preview-ref";
      refEl.textContent = `${bookLabel} ${chapter}:${v.verse}`;
      preview.appendChild(refEl);
      const textEl = document.createElement("div");
      textEl.className = "note-verse-ref-preview-text";
      textEl.textContent = v.text;
      preview.appendChild(textEl);
    });
  }

  btn.classList.add("active");
  btn.insertAdjacentElement("afterend", preview);
}

// Salin teks ke clipboard, lalu beri umpan-balik singkat pada tombol (ikon
// berubah jadi ✓ sesaat) supaya pengguna tahu penyalinan berhasil.
function copyTextWithFeedback(text, btn) {
  const done = () => {
    if (!btn) return;
    const original = btn.textContent;
    btn.textContent = "✓";
    btn.classList.add("copied");
    setTimeout(() => {
      btn.textContent = original;
      btn.classList.remove("copied");
    }, 1200);
  };
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).then(done).catch(() => fallbackCopy(text, done));
  } else {
    fallbackCopy(text, done);
  }
}
function fallbackCopy(text, done) {
  const ta = document.createElement("textarea");
  ta.value = text;
  ta.style.position = "fixed";
  ta.style.opacity = "0";
  document.body.appendChild(ta);
  ta.select();
  try { document.execCommand("copy"); } catch (e) { /* diabaikan */ }
  document.body.removeChild(ta);
  if (done) done();
}

// ------------------------------------------------------------
// 1) AUTENTIKASI — dua Google Sheet berbeda:
//    Sheet #1 = teks Alkitab, Sheet #2 = daftar username/password.
//    Login hanya diminta sekali; tersimpan sampai logout.
// ------------------------------------------------------------
function normalizeUserRecordSafe(rec) {
  return typeof normalizeUserRecord === "function" ? normalizeUserRecord(rec) : rec;
}

async function syncUsersFromServer() {
  const res = await fetch(CONFIG.USERS_SHEET_CSV_URL, { cache: "no-store" });
  if (!res.ok) throw new Error("Gagal mengambil daftar pengguna (" + res.status + ")");
  const csvText = await res.text();
  const records = parseCSV(csvText).map(normalizeUserRecordSafe).filter((u) => u.username);
  await LocalDB.clearUsers();
  await LocalDB.putUsers(records);
  await LocalDB.setMeta("lastUserSync", new Date().toISOString());
  return records;
}

// Kunci localStorage tempat menyimpan CADANGAN LOKAL password pengganti
// (kalau pernah diganti lewat menu ⋮ > Ganti Password) -- dipakai supaya
// login tetap bisa dilakukan OFFLINE dengan password terbaru di perangkat
// yang sama, walau tidak sedang tersambung internet untuk mengeceknya ke
// Google Sheet. Lihat readPasswordOverride_()/setPasswordOverride_() di
// apps-script/Code.gs untuk sisi servernya.
function passwordOverrideCacheKey(uname) {
  return "bible_app_pw_override_v1_" + uname;
}

// Password yang SEHARUSNYA dipakai untuk login: kalau pengguna ini pernah
// ganti password lewat aplikasi, itu yang dipakai (dicoba ambil dari
// server dulu supaya selalu yang terbaru walau ganti dari HP lain;
// kalau gagal/offline, pakai cadangan lokal di perangkat ini); kalau belum
// pernah ganti sama sekali, password dari Sheet Pengguna (Sheet #2) yang
// tetap dipakai apa adanya seperti sebelumnya.
async function getEffectivePassword(uname, sheetPassword) {
  const cacheKey = passwordOverrideCacheKey(uname);
  let override = localStorage.getItem(cacheKey) || "";
  if (typeof Sync !== "undefined" && Sync.enabled()) {
    try {
      const remote = await Sync.pullPasswordOverride(uname);
      if (remote) {
        override = remote;
        localStorage.setItem(cacheKey, remote);
      }
    } catch (e) {
      /* offline -- tetap pakai cadangan lokal (override) kalau ada */
    }
  }
  return override || sheetPassword;
}

async function validateLogin(usernameRaw, password) {
  const uname = (usernameRaw || "").trim().toLowerCase();
  if (!uname || !password) return null;

  let users = await LocalDB.getAllUsers();
  let match = users.find((u) => u.username === uname);
  if (!match) {
    // Belum ada di data lokal -> coba sinkron ulang (mungkin akun baru / belum pernah sinkron)
    try {
      users = await syncUsersFromServer();
      match = users.find((u) => u.username === uname);
    } catch (e) {
      return null; // kemungkinan sedang offline dan akun belum ada di cache lokal
    }
  }
  if (!match) return null;

  const effectivePassword = await getEffectivePassword(uname, match.password || CONFIG.PASSWORD_AWAL); // book318: kolom Password kosong = password awal
  if (password !== effectivePassword) return null;

  // BARU -- akun hasil "📝 Daftar Akun Baru" (js/signup.js) ditandai
  // approved=false sampai administrator menyetujuinya lewat panel
  // "Kelola Pengguna". Akun LAMA (kolom "Approved" kosong/tidak ada)
  // tetap approved=true, lihat parseApprovedField() di js/csv.js -- jadi
  // pengecekan ini TIDAK mengunci siapa pun yang sudah bisa login sebelum
  // pembaruan ini.
  if (match.approved === false) {
    // Barangkali baru saja disetujui administrator tapi data lokal di
    // perangkat ini belum sempat diperbarui -- coba sinkron ulang sekali
    // sebelum benar-benar menolak.
    try {
      const fresh = await syncUsersFromServer();
      const freshMatch = fresh.find((u) => u.username === uname);
      if (freshMatch && freshMatch.approved !== false) return freshMatch;
    } catch (e) { /* tetap dianggap pending di bawah */ }
    return { pendingApproval: true, username: uname };
  }

  return match;
}

// book265: akun baru diberi password awal (CONFIG.PASSWORD_AWAL) oleh
// administrator, lalu WAJIB menggantinya sebelum memakai aplikasi.
const WAJIB_GANTI_KEY = "bible_app_wajib_ganti_v1";
async function kirimPassword_(username, password, oldPassword) {
  try {
    const d = await Sync._post({ type: "password_override_set", username, password, oldPassword, updatedAt: new Date().toISOString() });
    Sync.alasanPassword = d && d.ok ? "" : (d && d.error) || "server tidak menjawab";
    return !!(d && d.ok);
  } catch (e) {
    Sync.alasanPassword = "tidak bisa menghubungi server (" + ((e && e.message) || "jaringan") + ")";
    return false;
  }
}
function cekWajibGantiPassword(uname) {
  if (localStorage.getItem(WAJIB_GANTI_KEY) !== uname) return;
  const box = document.createElement("div");
  box.id = "wajibGantiScreen";
  box.style.cssText = "position:fixed;inset:0;z-index:100000;background:var(--paper);color:var(--ink);display:flex;align-items:center;justify-content:center;padding:20px;overflow:auto";
  box.innerHTML =
    '<div style="width:100%;max-width:340px;display:flex;flex-direction:column;gap:10px">' +
    "<h2>🔑 Buat password Anda</h2><p>Ini login pertama. Ganti password awal dengan password milik Anda (minimal 6 karakter).</p>" +
    '<input type="password" id="wgBaru" class="columns-lang-select" placeholder="Password baru" autocomplete="new-password">' +
    '<input type="password" id="wgUlang" class="columns-lang-select" placeholder="Ulangi password baru" autocomplete="new-password">' +
    '<p id="wgPesan" role="alert" style="color:var(--danger)"></p>' +
    '<button type="button" id="wgSimpan" class="chip-btn">Simpan</button>' +
    '<button type="button" id="wgKeluar" class="chip-btn">Keluar</button></div>';
  document.body.appendChild(box);
  const q = (id) => box.querySelector("#" + id);
  q("wgKeluar").addEventListener("click", () => logout());
  q("wgSimpan").addEventListener("click", async () => {
    const a = q("wgBaru").value.trim();
    const msg = (t) => { q("wgPesan").textContent = t; };
    if (a.length < 6 || a === CONFIG.PASSWORD_AWAL) return msg("Minimal 6 karakter dan bukan password awal.");
    if (a !== q("wgUlang").value.trim()) return msg("Kedua password tidak sama.");
    q("wgSimpan").disabled = true;
    const ok = Sync.enabled() && (await kirimPassword_(uname, a, CONFIG.PASSWORD_AWAL));
    q("wgSimpan").disabled = false;
    if (!ok) return msg(Sync.alasanPassword === "password lama salah"
      ? "Gagal: password akun ini di server sudah bukan password awal (atau akun tidak ditemukan). Tekan Keluar lalu login dengan password terbaru, atau minta Administrator mengisi ulang password awal."
      : "Gagal menyimpan: " + (Sync.alasanPassword || "periksa internet") + ".");
    localStorage.setItem(passwordOverrideCacheKey(uname), a);
    try {
      const rec = (await LocalDB.getAllUsers()).find((u) => u.username === uname);
      if (rec) await LocalDB.putUsers([Object.assign({}, rec, { password: a })]);
    } catch (e) { /* cadangan override di atas sudah cukup */ }
    localStorage.removeItem(WAJIB_GANTI_KEY);
    box.remove();
  });
}

function initAuth() {
  const savedUser = localStorage.getItem(CONFIG.AUTH_STORAGE_KEY);
  if (savedUser) {
    currentUser = savedUser;
    currentUserDisplay = localStorage.getItem(CONFIG.AUTH_DISPLAY_KEY) || savedUser;
    currentUserSaudara = localStorage.getItem(CONFIG.AUTH_SAUDARA_KEY) || "";
    if (typeof Guest !== "undefined") Guest.exit(); // akun asli menang atas sisa status tamu lama
    // BARU -- pengguna yang SUDAH login dari kunjungan sebelumnya (bukan baru
    // mengisi form login) tidak punya objek `match` di sini, jadi kolom
    // "Language"/"Bahasa"-nya perlu dicari ulang dari data pengguna lokal
    // sebelum startApp() memilih bahasa awal (lihat initLanguageSelector()).
    // Kalau pencarian gagal (mis. offline & belum pernah sinkron pengguna),
    // tetap lanjut masuk apa adanya (currentUserExtraLanguage tetap "").
    LocalDB.getAllUsers()
      .then((users) => {
        const rec = users.find((u) => u.username === savedUser);
        currentUserExtraLanguage = (rec && rec.extra && (rec.extra.language || rec.extra.bahasa)) || "";
      })
      .catch(() => {})
      .then(() => { startApp(); cekWajibGantiPassword(savedUser); });
    return;
  }

  // Sudah pernah pilih "Coba Tanpa Daftar" sebelumnya di perangkat ini ->
  // langsung masuk ke aplikasi sebagai tamu lagi, tidak perlu pilih ulang
  // tiap buka aplikasi (perilaku sama seperti savedUser di atas).
  if (CONFIG.GUEST_MODE_ENABLED && typeof Guest !== "undefined" && Guest.isGuest()) {
    currentUser = null;
    currentUserDisplay = null;
    currentUserSaudara = null;
    startApp();
    return;
  }

  el("loginScreen").hidden = false;
  if (CONFIG.GUEST_MODE_ENABLED && el("guestEnterBtn")) {
    el("guestEnterBtn").hidden = false;
    el("guestEnterBtn").addEventListener("click", () => {
      Guest.enter();
      currentUser = null;
      currentUserDisplay = null;
      currentUserSaudara = null;
      currentUserExtraLanguage = ""; // tamu tidak punya kolom Language -- default Indonesia
      el("loginScreen").hidden = true;
      startApp();
    });
  }
  el("loginForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const uname = el("loginUsername").value;
    const pass = el("loginPassword").value;
    const btn = el("loginSubmitBtn");
    el("loginError").hidden = true;
    btn.disabled = true;
    btn.textContent = "Memeriksa…";

    const match = await validateLogin(uname, pass);

    btn.disabled = false;
    btn.textContent = "Masuk";

    if (match && match.pendingApproval) {
      // Akun ditemukan & password benar, tapi belum disetujui
      // administrator (lihat js/signup.js & panel "Kelola Pengguna").
      el("loginError").textContent =
        "Akun Anda sudah terdaftar tapi BELUM disetujui administrator. Silakan hubungi administrator, atau coba masuk lagi nanti setelah disetujui.";
      el("loginError").hidden = false;
    } else if (match) {
      currentUser = match.username;
      currentUserDisplay = match.displayName || match.username;
      // "Saudara"/"Saudari" dari kolom "Saudara/i" Sheet Pengguna (kosong
      // kalau belum diisi admin -> AI Chat jatuh balik ke sapaan netral,
      // lihat buildAiChatSapaan() di js/aichat.js).
      currentUserSaudara = match.saudara || "";
      // BARU -- kolom "Language" (atau "Bahasa" kalau "Language" kosong) di
      // Sheet Pengguna dipakai sebagai bahasa AWAL Alkitab untuk pengguna ini
      // (lihat initLanguageSelector()). Kosong = tetap default Indonesia.
      currentUserExtraLanguage = (match.extra && (match.extra.language || match.extra.bahasa)) || "";
      localStorage.setItem(CONFIG.AUTH_STORAGE_KEY, currentUser);
      localStorage.setItem(CONFIG.AUTH_DISPLAY_KEY, currentUserDisplay);
      localStorage.setItem(CONFIG.AUTH_SAUDARA_KEY, currentUserSaudara);
      if (typeof Guest !== "undefined") Guest.exit();
      if (pass === CONFIG.PASSWORD_AWAL) localStorage.setItem(WAJIB_GANTI_KEY, currentUser);
      else localStorage.removeItem(WAJIB_GANTI_KEY);
      el("loginScreen").hidden = true;
      startApp();
      cekWajibGantiPassword(currentUser);
    } else {
      el("loginError").textContent = "Username atau password salah.";
      el("loginError").hidden = false;
    }
  });

  // BARU -- tombol "📝 Daftar Akun Baru" di layar Masuk (lihat js/signup.js).
  if (el("signupOpenBtn") && typeof Signup !== "undefined") {
    el("signupOpenBtn").addEventListener("click", () => Signup.openModal());
  }
}

function logout() {
  if (typeof stopTTS === "function") stopTTS();
  // (catatan ayat sekarang sebaris, tidak ada lagi modal terpisah untuk ditutup)
  localStorage.removeItem(CONFIG.AUTH_STORAGE_KEY);
  localStorage.removeItem(CONFIG.AUTH_DISPLAY_KEY);
  localStorage.removeItem(CONFIG.AUTH_SAUDARA_KEY);
  if (typeof Guest !== "undefined") Guest.exit();
  location.reload();
}

// ------------------------------------------------------------
// 2) MEMUAT DATA ALKITAB — dari IndexedDB (lokal) bila ada, kalau tidak
//    ambil sekali dari Google Sheet Alkitab lalu simpan lokal.
// ------------------------------------------------------------
// book181 -- minta Chrome menandai penyimpanan aplikasi ini PERMANEN. Tanpa ini, Chrome (terutama di HP yang ruangnya sempit)
// boleh menghapus IndexedDB (Alkitab, Kidung) sendiri, lalu aplikasi minta unduh Alkitab lagi. Hasilnya diingat untuk diagnosa.
async function requestPersistentStorage_() {
  try {
    if (!navigator.storage || !navigator.storage.persist) return;
    let ok = navigator.storage.persisted ? await navigator.storage.persisted() : false;
    if (!ok) ok = await navigator.storage.persist();
    let est = null;
    try { est = navigator.storage.estimate ? await navigator.storage.estimate() : null; } catch (e) { /* abaikan */ }
    localStorage.setItem("bible_storage_persist_v1", JSON.stringify({ ok: !!ok, at: Date.now(), usage: est && est.usage, quota: est && est.quota }));
  } catch (e) { /* abaikan */ }
}

async function startApp() {
  requestPersistentStorage_(); // tidak ditunggu
  el("appTitle").textContent = CONFIG.APP_TITLE;
  document.title = CONFIG.APP_TITLE;

  // pastikan daftar pengguna juga tersimpan lokal untuk login berikutnya (termasuk saat offline)
  const userCount = await LocalDB.countUsers();
  if (userCount === 0) {
    try { await syncUsersFromServer(); } catch (e) { /* diamkan, tidak menghalangi baca Alkitab */ }
  }

  const localCount = await LocalDB.count();
  if (localCount > 0) {
    setLoadingText("Memuat data dari penyimpanan lokal…");
    el("loadingOverlay").hidden = false;
    bibleData = await LocalDB.getAll();
    el("loadingOverlay").hidden = true;
    afterDataReady();
  } else {
    await handleInitialBibleDownload();
  }

  // MODE TAMU -- tidak ada username sama sekali, jadi blok sinkron di
  // bawah (catatan/rencana baca/dst, semuanya butuh username) dilewati,
  // tapi status panel & menu tetap perlu digambar ulang supaya pita
  // "Mode Tamu" & menu abu-abu langsung tampil begitu masuk aplikasi.
  if (!currentUser && typeof Guest !== "undefined" && Guest.isGuest()) {
    if (typeof updateStatusPanel === "function") updateStatusPanel();
    // BARU (15 Sep 2026, permintaan operator: "kalau ada pengumuman baru,
    // semua orang ada info") -- sebelumnya checkAnnouncementsAtStart()
    // HANYA dipanggil di dalam blok `if (currentUser)` di bawah, jadi mode
    // Tamu (tidak pernah punya currentUser) tidak pernah melihat pengumuman
    // besar sama sekali walau administrator sudah menayangkannya untuk
    // "Semua Pengguna (@all)". Sisi server (apps-script/Code.gs, endpoint
    // type=announcements) sudah dibuka juga untuk permintaan tanpa username
    // -- lihat catatan di sana -- jadi tinggal panggil fungsi yang sama di
    // sini. Jeda 400ms sama seperti pemanggilan untuk pengguna login di
    // bawah, supaya tidak "berebut" dengan showEmptyState().
    if (typeof checkAnnouncementsAtStart === "function") {
      setTimeout(() => checkAnnouncementsAtStart(), 400);
    }
  }

  // Tarik catatan pribadi & progres rencana baca dari Google Sheet (kalau
  // sudah dikonfigurasi) di latar belakang — tidak menunggu/menghalangi UI.
  if (currentUser) {
    await resolveCurrentUserLevels(currentUser);
    if (typeof updateStatusPanel === "function") updateStatusPanel();
    refreshNotesFromRemote(currentUser);
    // BARU (21 Sep 2026) -- 🖍️ tarik Penanda/Kategori dari server (js/annotations.js)
    if (typeof Anno !== "undefined") Anno.pullRemote().then(() => Anno.flush()).catch(() => {});
    refreshPlanFromRemote(currentUser);
    refreshSettingsFromRemote(currentUser).then(() => {
      if (el("readingAnimToggle")) el("readingAnimToggle").checked = isReadingProgressEnabled();
      initFootnoteAccentControl();
    });
    refreshCollectionsFromRemote(currentUser).then((changed) => {
      // Kalau panel Kumpulan Ayat sedang terbuka & ada perubahan dari
      // perangkat lain, gambar ulang supaya langsung terlihat tanpa
      // perlu menutup/buka panelnya lagi.
      if (changed && el("collectionsPanel") && !el("collectionsPanel").hidden) {
        renderCollectionsPanel();
      }
    });
    logActivity("Login");
    // sedikit jeda supaya tidak "berebut" dengan showEmptyState() yang
    // dipanggil di akhir afterDataReady() (terutama saat sinkron pertama kali)
    setTimeout(() => checkAnnouncementsAtStart(), 400);
    // TAHAP 7 (ROADMAP-drive-sync.md) -- pasang pemantau "online" &
    // langsung coba sekali antrean unggahan media yang tertunda (lihat
    // wireMediaUploadQueueAutoRetry()/processMediaUploadQueue() di
    // js/collections.js) -- best-effort, tidak menghalangi apa pun di
    // atas kalau gagal/fungsinya belum dimuat.
    if (typeof wireMediaUploadQueueAutoRetry === "function") wireMediaUploadQueueAutoRetry(currentUser);
    // BARU (18 Sep 2026) -- lihat catatan panjang di _pushCollectionRemote()/
    // processCollectionPushQueue(), js/collections.js: coba lagi otomatis
    // SEMUA perubahan Kumpulan Ayat yang dulu gagal terkirim ke server
    // (offline / jaringan putus saat mengedit) setiap kali aplikasi ini
    // dibuka/login -- best-effort, tidak menghalangi apa pun kalau gagal.
    if (typeof wireCollectionPushQueueAutoRetry === "function") wireCollectionPushQueueAutoRetry(currentUser);
  }
}

// ------------------------------------------------------------
// 2b) NOTIFIKASI UNDUH DATA LEWAT WIFI — kunjungan PERTAMA KALI (belum ada
//     data Alkitab tersimpan lokal sama sekali) TIDAK langsung menyedot data
//     besar dari server begitu saja kalau kemungkinan sedang memakai data
//     seluler (kuota) — hanya langsung unduh otomatis kalau TERDETEKSI WiFi/
//     Ethernet. Selain itu (data seluler terdeteksi, ATAU browser tidak bisa
//     mendeteksi jenis koneksi sama sekali -- mis. kebanyakan browser di
//     iPhone), pengguna ditanya dulu lewat dialog, dan tetap boleh MASUK
//     tanpa mengunduh (data diunduh belakangan dari menu ⋮ → Unduh Data
//     Alkitab, lengkap dengan info progres yang sama seperti sinkron biasa).
// ------------------------------------------------------------

// Network Information API -- HANYA didukung sebagian browser (terutama
// Chrome/Android). Kalau tidak didukung (mis. Safari/iOS), fungsi ini
// mengembalikan null (artinya: "tidak diketahui", BUKAN "bukan wifi").
function detectConnectionType() {
  const conn = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
  if (!conn) return null;
  if (conn.type) return conn.type; // "wifi" | "ethernet" | "cellular" | "none" | "unknown" | dst
  return null;
}

async function handleInitialBibleDownload() {
  if (typeof navigator !== "undefined" && navigator.onLine === false) {
    showBibleNotDownloadedState(
      "Tidak ada sambungan internet saat ini. Data Alkitab belum bisa diunduh — silakan sambungkan internet lalu buka menu ⋮ → 📥 Unduh Data Alkitab."
    );
    return;
  }
  // Selalu tampilkan info dulu untuk unduhan PERTAMA KALI (walaupun sudah
  // pasti WiFi) -- supaya pengguna baru tahu SEBELUM loading panjang
  // dimulai bahwa ini memang wajar (data ~51 MB, sekali saja), bukan
  // aplikasi macet/lambat. Ini yang membedakan dari sinkron ulang biasa
  // (lihat confirmAndSync()), yang tidak perlu info sepanjang ini karena
  // penggunanya sendiri yang menekan tombolnya dengan sadar.
  await showBibleSyncPrompt({ isFirstTime: true });
}

// Dipakai tombol menu ⋮ → 🔄/📥 Sinkronkan ulang / Unduh Data Alkitab
// (satu tombol, teks berubah otomatis -- lihat updateResyncBtnLabel())
// -- tetap diberi info kalau sedang TIDAK terdeteksi WiFi (supaya
// tidak tiba-tiba menyedot kuota data seluler tanpa sadar), tapi kalau
// terdeteksi WiFi/kabel dengan pasti, langsung jalan tanpa dialog
// tambahan (penggunanya sendiri yang memilih untuk sinkron).
async function confirmAndSync(isFirstTime) {
  if (typeof navigator !== "undefined" && navigator.onLine === false) {
    alert("Tidak ada sambungan internet saat ini. Coba lagi setelah tersambung.");
    return;
  }
  // PENTING (diperbaiki, 11 Sep 2026, permintaan operator: "tidak boleh
  // dibedakan untuk masalah notifikasi, harus tetap tampil di HP") --
  // SEBELUMNYA baris di bawah ini langsung memanggil syncFromServer()
  // TANPA dialog info ukuran (MB) sama sekali begitu connType terdeteksi
  // "wifi"/"ethernet" (lihat detectConnectionType() -- Network
  // Information API). Network Information API ini HANYA didukung
  // sebagian browser (terutama Chrome/Android) -- jadi di HP Android
  // yang tersambung WiFi, dialog info ukuran SELALU dilompati (langsung
  // unduh diam-diam), sedangkan di kebanyakan browser desktop (API ini
  // tidak didukung -> connType selalu null) dialog info ukuran SELALU
  // muncul. Akibatnya: sinkron di HP terasa "tidak ada info berapa MB
  // yang diunduh" dibanding di komputer, padahal kodenya sama -- cuma
  // API deteksi WiFi ini yang membedakan. Sekarang: dialog info ukuran
  // SELALU ditampilkan dulu di SEMUA perangkat/browser sebelum sinkron
  // ulang benar-benar mulai (showBibleSyncPrompt di bawah tetap
  // menyesuaikan isi teksnya kalau WiFi/ethernet sudah pasti terdeteksi
  // -- tanpa peringatan kuota seluler -- tapi tombol "Lanjutkan
  // Sekarang (~xx MB)" tetap selalu ada supaya angka ukurannya konsisten
  // di HP maupun komputer).
  const connType = detectConnectionType();
  await showBibleSyncPrompt({ isFirstTime, connType });
}

// Network Information API -- HANYA didukung sebagian browser (terutama
// Chrome/Android). Kalau tidak didukung (mis. Safari/iOS), fungsi ini
// mengembalikan null (artinya: "tidak diketahui", BUKAN "bukan wifi").
function detectConnectionType() {
  const conn = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
  if (!conn) return null;
  if (conn.type) return conn.type; // "wifi" | "ethernet" | "cellular" | "none" | "unknown" | dst
  return null;
}

// Dialog gabungan: dipakai baik untuk unduhan PERTAMA KALI (opts.isFirstTime
// true, selalu muncul supaya tidak membingungkan) maupun sinkron ulang biasa
// saat WiFi tidak/tidak-bisa dipastikan (opts.isFirstTime false).
async function showBibleSyncPrompt(opts) {
  const { isFirstTime, connType } = opts || {};
  // Dipakai untuk teks (Alkitab saja untuk tamu, Alkitab+Kidung untuk yang
  // sudah login) -- SAMA seperti yang dipakai syncFromServer(), supaya
  // angka MB yang tampil DI SINI (sebelum sinkron dimulai) konsisten
  // dengan yang tampil nanti selama proses unduh berjalan.
  const dlInfo = await getInitialDownloadInfo();
  const sizeMB = dlInfo.bibleMb;
  let overlay = el("wifiPromptOverlay");
  if (!overlay) {
    overlay = document.createElement("div");
    overlay.id = "wifiPromptOverlay";
    overlay.className = "announcement-big-overlay";
    document.body.appendChild(overlay);
  }
  overlay.innerHTML = "";
  const box = document.createElement("div");
  box.className = "announcement-big-box";

  const title = document.createElement("div");
  title.className = "announcement-big-title";
  title.textContent = isFirstTime
    ? "📥 Unduh Data Alkitab (Pertama Kali)"
    : (connType === "wifi" || connType === "ethernet")
      ? "🔄 Sinkronkan Ulang Data Alkitab"
      : "📶 Belum terdeteksi WiFi";
  box.appendChild(title);

  const msg = document.createElement("div");
  msg.className = "announcement-big-text";
  if (isFirstTime) {
    msg.textContent =
      `Aplikasi ini perlu mengunduh seluruh teks Alkitab (semua bahasa) ke perangkat Anda — sekitar ${sizeMB} MB, HANYA SEKALI ini saja. ` +
      `Setelah selesai, semua bacaan tersimpan di perangkat dan bisa dibuka lagi kapan pun tanpa perlu unduh ulang / tanpa internet — jadi loading panjang di awal ini WAJAR, bukan aplikasi macet. ` +
      `Prosesnya bisa memakan waktu beberapa menit tergantung kecepatan internet.` +
      (connType === "cellular" ? " Perangkat ini sepertinya sedang memakai DATA SELULER — unduhan sebesar ini bisa memakai banyak kuota." : "");
  } else if (connType === "wifi" || connType === "ethernet") {
    // BARU -- WiFi/kabel sudah PASTI terdeteksi (dulu kasus ini tidak
    // pernah sampai ke dialog ini sama sekali, lihat catatan di
    // confirmAndSync() di atas). Tidak perlu peringatan kuota, tapi
    // info ukuran (MB) tetap selalu ditampilkan supaya konsisten dengan
    // browser yang tidak bisa mendeteksi jenis sambungan (kebanyakan
    // desktop) -- itulah sebab laporan "di HP tidak ada info MB seperti
    // di komputer".
    msg.textContent = `Perangkat ini terdeteksi tersambung WiFi/kabel. Data yang akan diunduh ulang sekitar ${dlInfo.label}.`;
  } else {
    // Sinkron ulang, WiFi/kabel tidak/tidak-bisa dipastikan -- SEKARANG
    // ikut menyebutkan perkiraan ukurannya (dlInfo.label, mis. "~62 MB
    // (Alkitab ~58 MB + Kidung ~4 MB)"), sebelumnya cuma peringatan
    // polos tanpa angka MB sama sekali.
    msg.textContent = connType === "cellular"
      ? `Perangkat ini sepertinya sedang memakai data seluler. Data yang akan diunduh ulang sekitar ${dlInfo.label} — melanjutkan sekarang bisa memakai banyak kuota.`
      : `Aplikasi tidak bisa memastikan Anda sedang tersambung WiFi atau data seluler. Data yang akan diunduh ulang sekitar ${dlInfo.label} — kalau sedang memakai data seluler, melanjutkan sekarang bisa memakai banyak kuota.`;
  }
  box.appendChild(msg);

  const isConfirmedWifi = connType === "wifi" || connType === "ethernet";
  if (isFirstTime || !isConfirmedWifi) {
    const msg2 = document.createElement("div");
    msg2.className = "announcement-big-meta";
    msg2.textContent = isFirstTime
      ? "Anda tetap bisa masuk dulu; data Alkitab belum tersedia sampai diunduh (nanti dari menu ⋮ → 📥 Unduh Data Alkitab, ada info progresnya)."
      : "Sebaiknya tunggu sampai tersambung WiFi, atau lanjutkan sekarang kalau memang tidak masalah memakai kuota.";
    box.appendChild(msg2);
  }

  // BARU (10 Sep 2026, permintaan operator: "notifikasi apa mau
  // mendownload suara-suara, defaultnya tidak usah, hanya kalau
  // usernya setuju, digabung dengan download alkitab offline saja")
  // -- opsi centang TAMBAHAN, TIDAK tercentang secara default, supaya
  // 14 file MP3 "🎉 Efek Panggung" (js/soundfx.js, ~1,1 MB total) HANYA
  // diunduh & disimpan offline sekaligus kalau operator SADAR
  // mencentangnya sendiri di sini -- kalau dibiarkan kosong, efek MP3
  // tetap bisa dipakai seperti biasa (otomatis ke-cache SATU PER SATU
  // begitu tombolnya dipencet pertama kali, lihat komentar
  // "EFEK BERBASIS FILE MP3" di js/soundfx.js), cuma tidak disiapkan
  // di muka. Dibaca lagi di nowBtn.addEventListener() di bawah &
  // diteruskan ke syncFromServer(). Disembunyikan kalau SoundFX belum
  // termuat sama sekali (mis. present.html/window lain yang tidak
  // memuat js/soundfx.js) atau tidak ada 1 pun efek MP3 terdaftar.
  // DIPERLUAS (15 Sep 2026, permintaan operator: "kalau di awal bisa
  // pilih semua download atau hanya alkitab aja, atau sound effect
  // aja") -- dulu di sini cuma ADA SATU centang (efek suara), sedangkan
  // Alkitab & Kidung SELALU ikut terunduh tanpa bisa dipilih. Sekarang
  // ketiganya jadi CHECKLIST yang berdiri sendiri, ditambah baris tombol
  // cepat di atasnya (Semua / Alkitab saja / Kidung saja / Efek Suara
  // saja) supaya tidak perlu centang-centang satu-satu.
  //
  // Hasil centang ini diteruskan ke syncFromServer() sebagai objek
  // { bible, kidung, sounds } -- tiap bagian diunduh SENDIRI-SENDIRI di
  // sana. Ini pilihan untuk unduhan SEKALIGUS; kalau nanti cuma mau
  // memperbarui 1 bagian saja, kartu "📥 Unduh Data (per Bagian)" di
  // menu ⋮ tetap ada seperti biasa.
  const hasMp3Effects = typeof SoundFX !== "undefined" && SoundFX.LIST.some((it) => it.src);
  const mp3Count = hasMp3Effects ? SoundFX.LIST.filter((it) => it.src).length : 0;
  const kidungAvailable = dlInfo.hasAccess && typeof resyncKidungSheet === "function";

  const pickBox = document.createElement("div");
  pickBox.className = "dlpick-box";

  const pickTitle = document.createElement("div");
  pickTitle.className = "dlpick-title";
  pickTitle.textContent = "Pilih bagian yang mau diunduh:";
  pickBox.appendChild(pickTitle);

  const quickRow = document.createElement("div");
  quickRow.className = "dlpick-quick-row";
  pickBox.appendChild(quickRow);

  const checkList = document.createElement("div");
  checkList.className = "more-menu-checkbox-list";
  pickBox.appendChild(checkList);

  function addPickRow_(id, checked, hidden, html) {
    const row = document.createElement("label");
    row.className = "more-menu-checkbox-row";
    row.innerHTML = `<input type="checkbox" id="${id}" ${checked ? "checked" : ""} /> <span>${html}</span>`;
    if (hidden) row.hidden = true;
    checkList.appendChild(row);
    return row.querySelector("input");
  }

  const bibleBox = addPickRow_(
    "dlPickBible", true, false,
    `📖 <strong>Alkitab</strong> (semua bahasa + Pokok Kitab/Garis Besar/Peta) — ~${sizeMB} MB`
  );
  const kidungBox = addPickRow_(
    "dlPickKidung", kidungAvailable, !kidungAvailable,
    `🎵 <strong>Kidung</strong> (Kidung + Suplemen) — ~${dlInfo.kidungMb} MB`
  );
  const soundsBox = addPickRow_(
    "dlPickSounds", false, !hasMp3Effects,
    `🔊 <strong>Efek Suara</strong> "Efek Panggung" (${mp3Count} file MP3) — ~1,1 MB`
  );

  // v67 -- ☑️ Centang semua: baris centang di paling atas daftar (Alkitab + Kidung + Efek Suara; yang tidak tersedia di
  // perangkat/akun ini dilewati). Ikut bergerak kalau centang di bawahnya diubah satu-satu (setengah tercentang = sebagian).
  const allRow = document.createElement("label");
  allRow.className = "more-menu-checkbox-row dlpick-all-row";
  allRow.style.cssText = "border-bottom:1px solid var(--rule, #ddd); padding-bottom:8px; margin-bottom:6px; font-weight:700;";
  allRow.innerHTML = '<input type="checkbox" id="dlPickAll" /> <span>☑️ Centang semua <small style="font-weight:400;">(Alkitab, Kidung, Efek Suara)</small></span>';
  checkList.insertBefore(allRow, checkList.firstChild);
  const allBox = allRow.querySelector("input");
  const pickBoxes_ = () => [bibleBox, kidungAvailable ? kidungBox : null, hasMp3Effects ? soundsBox : null].filter(Boolean);
  function syncAllBox_() {
    const bx = pickBoxes_();
    const n = bx.filter((b) => b.checked).length;
    allBox.checked = bx.length > 0 && n === bx.length;
    allBox.indeterminate = n > 0 && n < bx.length;
  }
  allBox.addEventListener("change", () => {
    pickBoxes_().forEach((b) => { b.checked = allBox.checked; });
    syncAllBox_();
    refreshPickTotal_();
  });
  [bibleBox, kidungBox, soundsBox].forEach((cb) => cb.addEventListener("change", syncAllBox_));
  syncAllBox_();

  // Tombol cepat: sekali tekan langsung mengatur ketiga centang di atas.
  [
    { key: "all", label: "✅ Semua", set: { bible: true, kidung: kidungAvailable, sounds: hasMp3Effects } },
    { key: "bible", label: "📖 Alkitab saja", set: { bible: true, kidung: false, sounds: false } },
    { key: "kidung", label: "🎵 Kidung saja", set: { bible: false, kidung: true, sounds: false }, need: kidungAvailable },
    { key: "sounds", label: "🔊 Efek Suara saja", set: { bible: false, kidung: false, sounds: true }, need: hasMp3Effects },
  ].forEach((opt) => {
    if (opt.need === false) return;
    const b = document.createElement("button");
    b.type = "button";
    b.className = "chip-btn small";
    b.textContent = opt.label;
    b.addEventListener("click", () => {
      bibleBox.checked = !!opt.set.bible;
      kidungBox.checked = !!opt.set.kidung && kidungAvailable;
      soundsBox.checked = !!opt.set.sounds && hasMp3Effects;
      syncAllBox_();
      refreshPickTotal_();
    });
    quickRow.appendChild(b);
  });

  box.appendChild(pickBox);

  const btnRow = document.createElement("div");
  btnRow.className = "round-media-row";
  btnRow.style.marginTop = "12px";

  if (isFirstTime) {
    const laterBtn = document.createElement("button");
    laterBtn.className = "chip-btn small";
    laterBtn.textContent = "⏭️ Masuk Dulu (unduh nanti)";
    laterBtn.addEventListener("click", () => {
      overlay.hidden = true;
      showBibleNotDownloadedState(
        "Data Alkitab belum diunduh. Buka menu ⋮ → 📥 Unduh Data Alkitab kapan saja untuk mulai mengunduh."
      );
    });
    btnRow.appendChild(laterBtn);
  } else {
    const cancelBtn = document.createElement("button");
    cancelBtn.className = "chip-btn small";
    cancelBtn.textContent = "Batal";
    cancelBtn.addEventListener("click", () => { overlay.hidden = true; });
    btnRow.appendChild(cancelBtn);
  }

  const nowBtn = document.createElement("button");
  nowBtn.className = "chip-btn primary";
  nowBtn.addEventListener("click", () => {
    overlay.hidden = true;
    syncFromServer(!!isFirstTime, {
      bible: bibleBox.checked,
      kidung: kidungBox.checked && kidungAvailable,
      sounds: soundsBox.checked && hasMp3Effects,
    });
  });
  btnRow.appendChild(nowBtn);

  // Teks tombol utama mengikuti centang -- angka MB-nya dijumlah dari
  // bagian yang benar-benar dipilih saja, jadi kalau cuma efek suara
  // yang dicentang tidak lagi tertulis "~62 MB" yang menyesatkan.
  // Kalau semua centang dikosongkan, tombolnya dimatikan (tidak ada
  // yang bisa diunduh).
  function refreshPickTotal_() {
    let mb = 0;
    if (bibleBox.checked) mb += sizeMB;
    if (kidungBox.checked && kidungAvailable) mb += dlInfo.kidungMb;
    if (soundsBox.checked && hasMp3Effects) mb += 1.1;
    const any = bibleBox.checked || (kidungBox.checked && kidungAvailable) || (soundsBox.checked && hasMp3Effects);
    nowBtn.disabled = !any;
    const rounded = Math.round(mb * 10) / 10;
    nowBtn.textContent = !any
      ? "Belum ada bagian yang dipilih"
      : (isFirstTime ? `📥 Mulai Unduh (~${rounded} MB)` : `📥 Lanjutkan Sekarang (~${rounded} MB)`);
  }
  [bibleBox, kidungBox, soundsBox].forEach((cb) => cb.addEventListener("change", refreshPickTotal_));
  refreshPickTotal_();

  box.appendChild(btnRow);
  overlay.appendChild(box);
  overlay.hidden = false;
}

// Dipakai kalau pengguna memilih masuk dulu tanpa mengunduh -- aplikasi tetap
// terbuka (kosong, belum ada ayat sama sekali) dengan info jelas + tombol
// unduh langsung di tengah layar, bukan cuma disembunyikan di menu ⋮ saja.
function showBibleNotDownloadedState(message) {
  bibleData = [];
  afterDataReady();
  const empty = el("emptyState");
  empty.innerHTML = "";
  const p1 = document.createElement("p");
  p1.textContent = "📭 Data Alkitab belum ada di perangkat ini.";
  p1.style.fontWeight = "700";
  empty.appendChild(p1);
  const p2 = document.createElement("p");
  p2.textContent = message;
  empty.appendChild(p2);
  const btn = document.createElement("button");
  btn.className = "chip-btn primary";
  btn.textContent = "📥 Unduh Data Alkitab Sekarang";
  btn.addEventListener("click", () => syncFromServer(true));
  empty.appendChild(btn);
  empty.hidden = false;
}

// Mode "di belakang layar" (dipakai js/sync-checklist.js): layar loading penuh
// TIDAK dipakai, progres tampil di pil kecil di bawah layar.
let _bgSync = false;
let _bgSyncText = "";
function bgSyncPill_() {
  let p = document.getElementById("bgSyncPill");
  if (!p) {
    p = document.createElement("div");
    p.id = "bgSyncPill";
    p.style.cssText = "position:fixed;left:50%;bottom:16px;transform:translateX(-50%);z-index:9999;background:#1f2937;color:#fff;padding:8px 14px;border-radius:999px;font-size:13px;max-width:92vw;box-shadow:0 4px 14px rgba(0,0,0,.3)";
    document.body.appendChild(p);
  }
  return p;
}
function bgSyncPillShow_(text, autoHideMs) {
  const p = bgSyncPill_();
  p.textContent = text;
  p.hidden = false;
  if (autoHideMs) setTimeout(() => { p.hidden = true; }, autoHideMs);
}
function setLoadingText(t) {
  el("loadingText").textContent = t;
  if (_bgSync) { _bgSyncText = t; bgSyncPillShow_("🔄 " + t); }
}
function setLoadingProgress(pct) {
  el("loadingProgress").style.width = pct + "%";
}

// fetch() biasa yang menunggu tanpa batas kalau server tidak pernah merespons.
// Untuk file Alkitab yang besar, kalau server Google benar-benar macet/lambat
// sekali, lebih baik tampilkan pesan error yang jelas setelah beberapa saat
// daripada layar loading diam selamanya tanpa keterangan apa-apa.
async function fetchWithTimeout(url, options, timeoutMs) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } catch (e) {
    if (e.name === "AbortError") {
      throw new Error(
        `Waktu tunggu habis (lebih dari ${Math.round(timeoutMs / 1000)} detik) saat mengambil data dari server. ` +
        `Periksa koneksi internet Anda, atau coba lagi.`
      );
    }
    throw e;
  } finally {
    clearTimeout(timer);
  }
}

// ------------------------------------------------------------
// PENGATURAN APLIKASI DARI GOOGLE SHEET (tab "Setup", BARU) -- dipakai
// supaya beberapa angka (mis. perkiraan ukuran total unduhan data
// Alkitab) bisa diubah administrator langsung dari Google Sheet, TANPA
// perlu ubah js/config.js atau deploy ulang apa pun. Lihat endpoint
// "app_setup" & getSetupNumber_() di apps-script/Code.gs. Hasilnya
// di-cache di memori (bukan disimpan permanen) supaya tidak memanggil
// server berkali-kali dalam satu sesi, tapi tetap segar tiap kali
// aplikasi dibuka ulang / dimuat ulang.
// ------------------------------------------------------------
let _remoteAppSetupCache = null;
let _remoteAppSetupPromise = null;

async function fetchRemoteAppSetup_() {
  if (_remoteAppSetupCache) return _remoteAppSetupCache;
  if (!CONFIG.APPS_SCRIPT_URL) return null;
  if (!_remoteAppSetupPromise) {
    _remoteAppSetupPromise = fetch(`${CONFIG.APPS_SCRIPT_URL}?type=app_setup`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d && d.ok && d.setup) {
          _remoteAppSetupCache = d.setup;
          return _remoteAppSetupCache;
        }
        return null;
      })
      .catch(() => null); // offline / Apps Script belum dikonfigurasi -> null, pemanggil jatuh balik ke CONFIG.*
  }
  return _remoteAppSetupPromise;
}

// Perkiraan ukuran (MB) TOTAL unduhan data Alkitab (+ Pokok Kitab/Garis
// Besar/Peta) -- SEKARANG DIHITUNG OTOMATIS OLEH PROGRAM dari unduhan
// nyata (lihat saveMeasuredBibleSizeMb_() di bawah), BUKAN diketik manual.
// Urutan sumber:
//  1. Tab "Setup" Google Sheet (key bible_data_approx_size_mb) -- angka di
//     sini sekarang DITULIS OTOMATIS oleh apps-script/Code.gs
//     (updateMeasuredBibleSizeMb_()) setiap ada perangkat mana pun yang
//     baru saja selesai mengunduh, jadi berlaku juga untuk perangkat LAIN
//     yang belum pernah mengunduh sama sekali.
//  2. Kalau tab Setup belum pernah diisi ATAU Apps Script tidak
//     dikonfigurasi/tidak bisa dihubungi: angka hasil ukur TERAKHIR di
//     PERANGKAT INI SENDIRI (localStorage, lihat loadMeasuredBibleSizeMbLocal_()).
//  3. Kalau perangkat ini pun belum pernah sama sekali mengukur (baru
//     pertama kali dibuka di HP mana pun, dan Apps Script kosong): baru
//     jatuh balik ke CONFIG.BIBLE_DATA_APPROX_SIZE_MB (js/config.js),
//     lalu 60 sebagai jaga-jaga terakhir -- ini HANYA dipakai sekali di
//     awal sebelum ada pengukuran nyata sama sekali.
async function getEffectiveBibleSizeMb() {
  const remote = await fetchRemoteAppSetup_();
  const remoteVal = remote && Number(remote.bible_data_approx_size_mb);
  if (Number.isFinite(remoteVal) && remoteVal > 0) return remoteVal;
  const local = loadMeasuredBibleSizeMbLocal_();
  if (local) return local;
  return (typeof CONFIG !== "undefined" && CONFIG.BIBLE_DATA_APPROX_SIZE_MB) || 70;
}

const MEASURED_SIZE_KEY = "bible_app_measured_size_mb_v1";

// Baca hasil ukur TERAKHIR yang tersimpan di perangkat ini sendiri (dari
// unduhan penuh sebelumnya di perangkat yang sama).
function loadMeasuredBibleSizeMbLocal_() {
  try {
    const v = Number(localStorage.getItem(MEASURED_SIZE_KEY));
    return Number.isFinite(v) && v > 0 ? v : null;
  } catch (e) {
    return null;
  }
}

// Dipanggil OTOMATIS setiap kali unduhan/sinkron PENUH selesai (lihat
// syncFromServer() di bawah) dengan ukuran byte SUNGGUHAN yang baru saja
// diterima -- BUKAN pernah diketik siapa pun. Menyimpan ke perangkat ini
// (instan, langsung dipakai lagi kalau perlu di perangkat yang sama), dan
// (kalau Apps Script dikonfigurasi) mengirimkannya ke server supaya tab
// "Setup" ikut ter-update otomatis untuk SEMUA perangkat/pengguna lain --
// best-effort, diam-diam diabaikan kalau offline / Apps Script belum ada.
function saveMeasuredBibleSizeMb_(mb) {
  if (!Number.isFinite(mb) || mb <= 0) return;
  try { localStorage.setItem(MEASURED_SIZE_KEY, String(mb)); } catch (e) {}
  if (CONFIG.APPS_SCRIPT_URL) {
    fetch(CONFIG.APPS_SCRIPT_URL, {
      method: "POST",
      body: JSON.stringify({ type: "report_bible_size", mb }),
    }).catch(() => {});
  }
  // Buang cache pengaturan lama supaya panggilan getEffectiveBibleSizeMb()
  // BERIKUTNYA (mis. kalau nanti dialog unduh dibuka lagi di sesi yang
  // sama) tidak memakai angka lama yang sudah kadaluarsa.
  _remoteAppSetupCache = null;
}

// ------------------------------------------------------------
// Unduh isi URL sebagai teks, SAMBIL melaporkan progres unduhan dalam
// BYTE ASLI yang sudah diterima (bukan tebakan) -- dipakai supaya layar
// unduhan bisa menampilkan "X MB dari Y MB" yang sungguhan mengikuti
// unduhan, bukan cuma persentase buta. `total` dari Content-Length
// respons kalau server mengirimkannya (Google Sheets publish-to-web
// biasanya iya); kalau tidak ada, `onProgress` tetap dipanggil dengan
// total=null dan pemanggilnya memakai perkiraan (getEffectiveBibleSizeMb())
// sebagai gantinya. Browser lama yang tidak mendukung streaming body
// (jarang sekali di 2026) jatuh balik ke fetch biasa tanpa progres MB
// bertahap -- tetap jalan, hanya progresnya melompat sekali di akhir.
// ------------------------------------------------------------
async function fetchTextWithProgress(url, timeoutMs, onProgress) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { cache: "no-store", signal: controller.signal });
    if (!res.ok) throw new Error("Gagal mengambil data (" + res.status + ")");
    const totalHeader = res.headers.get("content-length");
    const total = totalHeader ? Number(totalHeader) : null;

    if (!res.body || !res.body.getReader) {
      // Fallback: browser tidak mendukung streaming ReadableStream body.
      const text = await res.text();
      onProgress(text.length, total || text.length);
      return text;
    }

    const reader = res.body.getReader();
    const decoder = new TextDecoder("utf-8");
    let received = 0;
    let result = "";
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      received += value.length;
      result += decoder.decode(value, { stream: true });
      onProgress(received, total);
    }
    result += decoder.decode(); // selesaikan sisa buffer decoder multi-byte
    return result;
  } catch (e) {
    if (e.name === "AbortError") {
      throw new Error(
        `Waktu tunggu habis (lebih dari ${Math.round(timeoutMs / 1000)} detik) saat mengambil data dari server. ` +
        `Periksa koneksi internet Anda, atau coba lagi.`
      );
    }
    throw e;
  } finally {
    clearTimeout(timer);
  }
}

// Tamu ("Coba Tanpa Daftar") HANYA berhak dapat data Alkitab -- Kidung
// (dan nanti Pengumuman/File/YouTube kalau ikut disinkron massal suatu
// saat) memang sudah disembunyikan dari UI tamu lewat gate di
// js/presentation-studio.js (refreshGuestGate/refreshDeviceGate), tapi
// TANPA cek di sini juga, resyncKidungSheet() tadinya tetap dipanggil
// untuk tamu -- diam-diam mengunduh & menyimpan data yang toh tidak
// akan pernah bisa mereka pakai (buang-buang kuota + storage perangkat
// tamu). Dipakai oleh syncFromServer() & getInitialDownloadInfo() di
// bawah supaya KEDUANYA (proses unduh sungguhan & teks info sebelum
// unduh) selalu sinkron/konsisten satu sama lain.
function currentUserHasFullAccess_() {
  return !(CONFIG.GUEST_MODE_ENABLED && typeof Guest !== "undefined" && Guest.isGuest());
}

// Info ringkas ukuran unduhan AWAL, dibedakan per level akses -- dipakai
// utk teks di layar unduhan (syncFromServer) MAUPUN kalau mau ditampilkan
// duluan sebelum orang menekan "Unduh" (mis. di layar login/tamu).
// Tamu: cuma Alkitab. Yang sudah punya akses (login): Alkitab + Kidung.
// Pengumuman/File PDF-gambar/link YouTube SENGAJA tidak dihitung di sini
// -- itu bukan data yang di-"unduh massal" ke tiap perangkat, melainkan
// dibuat langsung oleh operator per-sesi di Studio Presentasi & hanya
// tersimpan di perangkat operator itu sendiri (lihat js/collections.js).
async function getInitialDownloadInfo() {
  const bibleMb = await getEffectiveBibleSizeMb();
  const hasAccess = currentUserHasFullAccess_();
  const kidungMb = hasAccess ? (CONFIG.KIDUNG_DATA_APPROX_KB || 0) / 1024 : 0;
  const totalMb = Math.round((bibleMb + kidungMb) * 10) / 10;
  return {
    hasAccess,
    bibleMb,
    kidungMb: Math.round(kidungMb * 10) / 10,
    totalMb,
    label: hasAccess
      ? `~${totalMb} MB (Alkitab ~${bibleMb} MB + Kidung ~${(Math.round(kidungMb * 100) / 100)} MB)`
      : `~${bibleMb} MB (Alkitab saja -- Kidung/Pengumuman/File/YouTube perlu akses login)`,
  };
}

// DIPERLUAS (15 Sep 2026, permintaan operator: "kalau di awal bisa pilih
// semua download atau hanya alkitab aja, atau sound effect aja") --
// parameter ke-2 dulu bernama `includeSounds` dan isinya cuma true/false
// (efek suara ikut atau tidak), sedangkan Alkitab & Kidung SELALU
// diunduh tanpa bisa dipilih. Sekarang parameter ini objek pilihan
// { bible, kidung, sounds } dari checklist di showBibleSyncPrompt().
//
// Bentuk LAMA (boolean) tetap diterima supaya pemanggil lama tidak
// perlu diubah semua sekaligus: true/false ditafsirkan sebagai
// "Alkitab + Kidung seperti dulu, efek suara ikut/tidak". Pemanggil
// yang tidak mengirim apa-apa sama sekali (mis. tombol "📥 Unduh Data
// Alkitab Sekarang" di layar kosong) juga tetap dapat perilaku lama.
function normalizeSyncParts_(parts) {
  if (parts && typeof parts === "object") {
    return { bible: !!parts.bible, kidung: !!parts.kidung, sounds: !!parts.sounds };
  }
  return { bible: true, kidung: true, sounds: !!parts };
}

async function syncFromServer(isFirstTime, partsArg, opts) {
  const parts = normalizeSyncParts_(partsArg);
  const bg = !!(opts && opts.background);
  _bgSync = bg;
  const overlay = el("loadingOverlay");
  overlay.hidden = bg;
  const dlInfo = await getInitialDownloadInfo();
  const sizeMB = dlInfo.bibleMb;
  // Daftar nama bagian yang benar-benar dipilih -- dipakai untuk teks
  // layar loading supaya tidak lagi selalu tertulis "data Alkitab"
  // walaupun yang dipilih cuma Kidung / efek suara saja.
  const chosenNames = [];
  if (parts.bible) chosenNames.push("Alkitab");
  if (parts.kidung) chosenNames.push("Kidung");
  if (parts.sounds) chosenNames.push("Efek Suara");
  const chosenText = chosenNames.length ? chosenNames.join(" + ") : "";
  if (!chosenNames.length) { overlay.hidden = true; return; } // tidak ada yang dicentang -- tidak ada yang perlu dikerjakan

  setLoadingText(
    isFirstTime
      ? `Mengunduh data awal (${chosenText}) dari server — mohon tunggu…`
      : `Menyinkronkan ulang ${chosenText} dari server…`
  );
  setLoadingProgress(1);

  try {
    // Ambil file CSV SAMBIL melaporkan progres dalam MB ASLI yang sudah
    // diterima (bukan tebakan) -- lihat fetchTextWithProgress() di atas.
    // Kalau server tidak mengirim Content-Length, `total` di bawah null
    // dan dipakai perkiraan (sizeMB dari tab Setup / config.js) sebagai
    // gantinya, supaya angka "dari ... MB"-nya tetap masuk akal.
    // Timeout 2 menit — cukup longgar untuk file besar (puluhan MB), tapi
    // tetap menampilkan pesan error jelas kalau server benar-benar macet.
    // `allRecords` tetap null kalau bagian Alkitab TIDAK dicentang --
    // dipakai di bawah sebagai penanda supaya `bibleData` yang sudah ada
    // di memori TIDAK ditimpa jadi kosong (dulu selalu ditimpa karena
    // Alkitab memang selalu ikut diunduh).
    let allRecords = null;

    if (parts.bible) {
    const approxTotalBytes = sizeMB * 1024 * 1024;
    const csvText = await fetchTextWithProgress(CONFIG.BIBLE_SHEET_CSV_URL, 120000, (received, total) => {
      const totalForDisplay = total || approxTotalBytes;
      const mbDone = (received / 1024 / 1024).toFixed(1);
      const mbTotal = (totalForDisplay / 1024 / 1024).toFixed(1);
      setLoadingText(`📥 Mengunduh data Alkitab… ${mbDone} MB dari ~${mbTotal} MB`);
      // 1%–40% dialokasikan untuk tahap UNDUH mentah (paling lama & paling
      // besar porsinya), sisanya (40%–95%) untuk baca+simpan di bawah.
      const pct = 1 + Math.min(39, Math.round((received / totalForDisplay) * 39));
      setLoadingProgress(pct);
    });
    setLoadingProgress(40);

    if (!isFirstTime) await LocalDB.clearAll();

    // Baca & simpan bertahap (per ~3000 baris), supaya browser tidak membeku dan
    // progress bar benar-benar mengikuti proses asli — bukan lompat tiba-tiba.
    allRecords = [];
    let savedCount = 0;

    await parseCSVChunked(csvText, {
      batchSize: 3000,
      onProgress: (done, total) => {
        // 40%–95% dialokasikan untuk tahap membaca + menyimpan data
        const pct = 40 + Math.round((done / total) * 55);
        setLoadingProgress(pct);
      },
      onBatch: async (rawBatch) => {
        let normalized = rawBatch.map(normalizeVerseRecord).filter((v) => v.verseId);
        // BARU (7 Sep 2026, permintaan operator) -- lewati bahasa yang
        // TIDAK dipilih di Pengaturan (⋮ -> Pengaturan -> Bahasa yang
        // Diunduh), lihat DEFAULT_SETTINGS.bibleLangFilter di js/
        // settings.js. Array kosong = semua bahasa (perilaku lama).
        // Filter di sini (SETELAH diunduh, SEBELUM disimpan) karena
        // sumbernya 1 CSV gabungan semua bahasa -- kuota unduh tetap
        // sama, tapi ruang IndexedDB & memori di perangkat ini hanya
        // dipakai untuk bahasa yang benar-benar dipakai operator.
        const filterUsername = typeof currentUser !== "undefined" ? currentUser : null;
        const langFilter = typeof getSetting === "function" ? (getSetting(filterUsername, "bibleLangFilter") || []) : [];
        if (langFilter.length) {
          const allowed = new Set(langFilter);
          normalized = normalized.filter((v) => allowed.has(v.lang));
        }
        allRecords.push(...normalized);
        await LocalDB.bulkPut(normalized);
        savedCount += normalized.length;
        setLoadingText(`Membaca & menyimpan data Alkitab… (${savedCount.toLocaleString("id-ID")} ayat)`);
      },
    });

    await LocalDB.setMeta("lastSync", new Date().toISOString());
    setLoadingProgress(97);

    // Ikut sinkronkan Pokok Kitab / Garis Besar / Peta+Gambar (3 sheet
    // terpisah, lihat js/outlines.js) supaya tidak perlu tombol/menu
    // terpisah lagi -- kalau salah satu sheet gagal diambil (mis. sheet-nya
    // belum ada isinya), tetap lanjut, tidak sampai menggagalkan sinkron
    // Alkitab utama yang sudah berhasil.
    if (typeof resyncAllOutlineSheets === "function") {
      setLoadingText("Menyinkronkan Pokok Kitab, Garis Besar & Peta/Gambar…");
      await resyncAllOutlineSheets().catch(() => {});
    }

    // UKURAN ASLI TOTAL yang baru saja diunduh (Alkitab utama + ketiga
    // sheet outline) -- dihitung dari byte SUNGGUHAN (Blob), lalu disimpan
    // otomatis lewat saveMeasuredBibleSizeMb_() di atas. Ini yang membuat
    // perkiraan "~X MB" di dialog unduhan berikutnya SELALU angka nyata
    // hasil kalkulasi program, bukan angka yang diketik manual di Sheet.
    // Ada DI DALAM blok Alkitab -- kalau yang dipilih cuma Kidung/efek
    // suara, tidak ada yang perlu (dan tidak boleh) diukur di sini.
    try {
      const bibleBytes = new Blob([csvText]).size;
      const outlineBytes = typeof totalOutlineBytesLastSync === "function" ? totalOutlineBytesLastSync() : 0;
      const measuredMb = Math.round(((bibleBytes + outlineBytes) / 1024 / 1024) * 10) / 10;
      saveMeasuredBibleSizeMb_(measuredMb);
    } catch (e) { /* pengukuran gagal -- tidak menggagalkan sinkron yang sudah berhasil */ }
    } // ← akhir blok "kalau bagian Alkitab dicentang"

    // Kidung/Hymn (opsional -- lihat js/kidung.js). Diam-diam dilewati
    // kalau CONFIG.KIDUNG_SHEET_CSV_URL masih kosong (fitur belum
    // diaktifkan admin), atau kalau gagal (mis. sheet belum ada isinya)
    // -- tidak sampai menggagalkan sinkron Alkitab yang sudah berhasil.
    // JUGA dilewati untuk TAMU (dlInfo.hasAccess === false) -- fiturnya
    // toh sudah disembunyikan dari UI tamu (Studio Presentasi), jadi
    // tidak perlu diam-diam mengunduh & menyimpan data yang tidak akan
    // pernah dipakai (hemat kuota + storage perangkat tamu). Kalau
    // tamu ini nanti LOGIN (jadi bukan tamu lagi), sinkron berikutnya
    // otomatis ikut mengambil Kidung seperti biasa.
    // DIPERLUAS 15 Sep 2026 -- sekarang juga menunggu centang "🎵 Kidung"
    // di dialog pilih bagian (parts.kidung), bukan lagi selalu ikut.
    if (parts.kidung && typeof resyncKidungSheet === "function" && dlInfo.hasAccess) {
      setLoadingText("Menyinkronkan data Kidung…");
      setLoadingProgress(98);
      await resyncKidungSheet().catch(() => {});
    }

    // BARU (10 Sep 2026, permintaan operator) -- unduh & simpan offline
    // 14 file MP3 "🎉 Efek Panggung" (js/soundfx.js) HANYA kalau operator
    // mencentang opsi "🔊 Sertakan juga efek suara" di dialog tadi
    // (showBibleSyncPrompt() -- includeSounds datang dari centang itu).
    // TIDAK menggagalkan sinkron Alkitab yang sudah berhasil kalau ada
    // file yang gagal diunduh (mis. koneksi putus di tengah) -- lihat
    // .catch() di dalam SoundFX.predownloadAll() sendiri (js/soundfx.js).
    if (parts.sounds && typeof SoundFX !== "undefined") {
      await SoundFX.predownloadAll((done, total) => {
        setLoadingText(`🔊 Mengunduh efek suara… ${done} dari ${total}`);
      }).catch(() => {});
      if (typeof refreshSoundFxDownloadUi_ === "function") refreshSoundFxDownloadUi_();
    }
    setLoadingProgress(100);

    // Hanya timpa data di memori kalau bagian Alkitab memang baru saja
    // diunduh. Kalau yang dipilih cuma Kidung / efek suara, `bibleData`
    // yang sudah ada dibiarkan apa adanya -- kalau ditimpa larik kosong,
    // aplikasi akan terlihat seperti "data Alkitab hilang" padahal
    // isinya masih utuh tersimpan di IndexedDB.
    if (allRecords) bibleData = allRecords;
    setTimeout(() => {
      overlay.hidden = true;
      if (bg) {
        _bgSync = false;
        bgSyncPillShow_("✅ Sinkron selesai", 3500);
        if (allRecords) {
          // Tanpa membangun ulang seluruh layar supaya bacaan yang sedang dibuka tidak terganggu.
          buildIndexes();
          updateStatusPanel();
          updateResyncBtnLabel();
          if (typeof refreshDataDownloadUi_ === "function") refreshDataDownloadUi_();
        } else {
          if (typeof refreshDataDownloadUi_ === "function") refreshDataDownloadUi_();
          if (typeof updateStatusPanel === "function") updateStatusPanel();
        }
        return;
      }
      if (allRecords) {
        afterDataReady();
      } else {
        // Tidak perlu membangun ulang seluruh tampilan -- cukup
        // segarkan kartu status unduhan supaya centang ✅-nya ikut
        // berubah setelah Kidung/efek suara selesai diunduh.
        if (typeof refreshDataDownloadUi_ === "function") refreshDataDownloadUi_();
        if (typeof updateStatusPanel === "function") updateStatusPanel();
      }
    }, 250);
  } catch (err) {
    if (bg) {
      _bgSync = false;
      bgSyncPillShow_("⚠️ Sinkron gagal: " + err.message, 8000);
      return;
    }
    setLoadingText("Gagal mengambil data: " + err.message + ". Periksa URL Google Sheet Alkitab di config.js, lalu muat ulang halaman.");
    setLoadingProgress(0);
  }
}

function afterDataReady() {
  buildIndexes();
  initLanguageSelector();
  el("appRoot").hidden = false;
  buildSidebar();
  initWidthControl();
  initFontSizeControl();
  initThemeControl();
  initFontFamilyControl();
  initNoteFontFamilyControl();
  initFullscreenControl();
  initReaderBottomToolbar();
  initTTS();
  initReadingProgressControl();
  initFootnoteAccentControl();
  initColumnsControl();
  initVerseModeControl();
  updateStatusPanel();
  updateResyncBtnLabel();
  if (typeof refreshDataDownloadUi_ === "function") refreshDataDownloadUi_();
  showEmptyState();
}

// Teks tombol menu ⋮ disesuaikan: kalau data lokal masih kosong sama
// sekali, tombolnya jelas mengarah ke "unduh pertama kali"; kalau sudah
// ada data, jadi "sinkron ulang" biasa. Satu tombol, dua konteks.
function updateResyncBtnLabel() {
  const btn = el("resyncBtn");
  if (!btn) return;
  btn.textContent = bibleData.length
    ? "🔄 Sinkronkan ulang Alkitab"
    : "📥 Unduh Data Alkitab";
}

// ------------------------------------------------------------
// BARU (7 Sep 2026, permintaan operator: "download alkitab tertentu
// yang tidak aktif") -- render & wiring daftar centang bahasa unduhan
// (#bibleLangFilterList di index.html). Dipanggil sekali saat init
// (lihat pemanggilnya di dekat footnoteAccentToggle). Nilai tersimpan
// di setting "bibleLangFilter" (js/settings.js, array kosong = semua
// bahasa dicentang/disimpan -- perilaku lama). Lihat filternya sendiri
// di syncFromServer() (fungsi di atas).
// ------------------------------------------------------------
function wireBibleLangFilterUi() {
  const wrap = el("bibleLangFilterList");
  if (!wrap || typeof CONFIG === "undefined" || !CONFIG.LANGUAGES) return;
  const current = (typeof getSetting === "function" ? getSetting(currentUser, "bibleLangFilter") : []) || [];
  // Array kosong = "semua" -- tampilkan SEMUA kotak sudah tercentang
  // (bukan berarti daftar disimpan sebagai "semua kode satu-satu",
  // tetap kosong di penyimpanan sampai operator benar-benar
  // MENGOSONGKAN salah satu centang, lihat commitFilter_() di bawah).
  const allChecked = current.length === 0;
  wrap.innerHTML = "";
  CONFIG.LANGUAGES.forEach((lang) => {
    const row = document.createElement("label");
    row.className = "more-menu-checkbox-row";
    const checked = allChecked || current.includes(lang.code);
    row.innerHTML = `<input type="checkbox" data-lang-code="${lang.code}" ${checked ? "checked" : ""} /> <span>${lang.label} (${lang.code})</span>`;
    wrap.appendChild(row);
  });
  function commitFilter_() {
    const boxes = Array.from(wrap.querySelectorAll("input[type=checkbox]"));
    const checkedCodes = boxes.filter((b) => b.checked).map((b) => b.dataset.langCode);
    // Kalau operator mencentang SEMUA kembali, simpan sebagai array
    // kosong lagi (bukan daftar semua kode 1-per-1) -- supaya bahasa
    // BARU yang ditambahkan admin ke CONFIG.LANGUAGES nanti otomatis
    // ikut tercentang juga tanpa perlu diatur ulang manual.
    const toSave = checkedCodes.length === CONFIG.LANGUAGES.length ? [] : checkedCodes;
    if (typeof setSetting === "function") setSetting(currentUser, "bibleLangFilter", toSave);
  }
  wrap.querySelectorAll("input[type=checkbox]").forEach((box) => {
    box.addEventListener("change", () => {
      const anyChecked = Array.from(wrap.querySelectorAll("input[type=checkbox]")).some((b) => b.checked);
      if (!anyChecked) {
        // Tidak boleh 0 bahasa tercentang sama sekali (berarti tidak
        // ada yang tersimpan sama sekali, app jadi kosong) -- kembalikan
        // centang ini, beri tahu operator.
        box.checked = true;
        alert("Minimal 1 bahasa harus dicentang.");
        return;
      }
      commitFilter_();
      refreshLangHint_();
    });
  });

  // BARU (v65, 15 Okt 2026) -- petunjuk bahasa yang BELUM dicentang / SUDAH dicentang tapi belum terunduh
  // (mis. Mandarin Pinyin baru ditambahkan), + tombol "☑️ Centang semua".
  const hintEl = el("bibleLangNewHint");
  function labelOfCode_(code) { const f = CONFIG.LANGUAGES.find((l) => l.code === code); return f ? f.label : code; }
  function refreshLangHint_() {
    if (!hintEl) return;
    const boxes = Array.from(wrap.querySelectorAll("input[type=checkbox]"));
    const unchecked = boxes.filter((b) => !b.checked).map((b) => labelOfCode_(b.dataset.langCode));
    const haveIdx = typeof verseIndex !== "undefined" && verseIndex;
    const notDownloaded = haveIdx && bibleData && bibleData.length
      ? boxes.filter((b) => b.checked && !verseIndex[b.dataset.langCode]).map((b) => labelOfCode_(b.dataset.langCode))
      : [];
    let msg = "";
    if (unchecked.length) msg = "⚠️ Belum dicentang (TIDAK akan diunduh/disimpan): " + unchecked.join(", ") + ". Tekan ☑️ Centang semua, lalu 🔄 Sinkronkan ulang Alkitab.";
    else if (notDownloaded.length) msg = "ℹ️ Sudah dicentang tapi belum ada di perangkat ini: " + notDownloaded.join(", ") + ". Jalankan 🔄 Sinkronkan ulang Alkitab (centang bagian Alkitab) supaya terunduh.";
    hintEl.textContent = msg;
    hintEl.hidden = !msg;
  }
  const allBtn = el("bibleLangCheckAllBtn");
  if (allBtn) allBtn.addEventListener("click", () => {
    wrap.querySelectorAll("input[type=checkbox]").forEach((b) => { b.checked = true; });
    commitFilter_(); // semua tercentang -> disimpan sebagai array kosong (= semua bahasa, termasuk bahasa baru berikutnya)
    refreshLangHint_();
    const resyncBtn = el("resyncBtn");
    if (resyncBtn && confirm("Semua bahasa dicentang. Sinkronkan ulang Alkitab sekarang supaya bahasa yang belum ada (mis. Pinyin) terunduh?")) resyncBtn.click();
  });
  refreshLangHint_();
}

// ------------------------------------------------------------
// BARU (10 Sep 2026, permintaan operator: "cara download suara lebih
// mudah, UI/UX menarik") -- panel mandiri "🔊 Efek Suara Offline" di
// menu ⋮ (#soundFxDlCard di dalam #dataDownloadSection), terpisah dari dialog
// besar "Unduh Data Alkitab" supaya bisa dipakai kapan saja (mis.
// operator baru menambah efek MP3 baru ke assets/sounds/) tanpa perlu
// sinkron ulang seluruh Alkitab. Admin-only (disembunyikan utk Tamu --
// fitur Efek Panggung sendiri sudah disembunyikan dari Tamu di Studio).
// Status "sudah/belum diunduh" DICEK LANGSUNG dari Cache API
// (caches.match per src) -- BUKAN dari localStorage/tebakan -- supaya
// selalu akurat, termasuk kalau operator menghapus cache browser secara
// manual atau membuka di perangkat lain.
// ------------------------------------------------------------
async function countCachedSoundEffects_() {
  if (typeof SoundFX === "undefined" || !("caches" in window)) return { done: 0, total: 0 };
  // Sama seperti predownloadAll() -- hanya file LOKAL yang mungkin
  // ke-cache, link luar (Google Drive dst) sengaja tidak dihitung.
  const items = SoundFX.LIST.filter((it) => it.src && !/^https?:\/\//i.test(it.src));
  let done = 0;
  for (const it of items) {
    try { if (await caches.match(it.src)) done++; } catch (e) { /* diamkan */ }
  }
  return { done, total: items.length };
}

async function refreshSoundFxDownloadUi_() {
  // DIUBAH (15 Sep 2026) -- kartu efek suara SEKARANG berada di dalam
  // grup "📥 Unduh Data (per Bagian)" bersama kartu Alkitab & Kidung
  // (dulu section sendiri #soundFxDownloadSection yang sudah dihapus).
  // Jadi yang disembunyikan/ditampilkan sekarang KARTUnya sendiri, bukan
  // section pembungkusnya -- kalau section yang disembunyikan, kartu
  // Alkitab & Kidung ikut hilang.
  const card = el("soundFxDlCard");
  if (!card || typeof SoundFX === "undefined") return;
  const isGuestNow = typeof Guest !== "undefined" && Guest.isGuest();
  const { done, total } = await countCachedSoundEffects_();
  if (isGuestNow || total === 0) { card.hidden = true; return; }
  card.hidden = false;
  const icon = el("soundFxDlIcon");
  const statusText = el("soundFxDlStatusText");
  const btn = el("soundFxDlBtn");
  const ready = done >= total;
  card.classList.toggle("is-ready", ready);
  icon.textContent = ready ? "✅" : "🎧";
  statusText.innerHTML = ready
    ? `<strong>Semua ${total} efek suara siap dipakai offline.</strong>`
    : `<strong>${done} dari ${total}</strong> efek suara sudah tersimpan offline.`;
  btn.textContent = ready ? "🔄 Periksa / Unduh Ulang Semua" : `📥 Unduh ${total - done} Efek Suara`;
}

function wireSoundFxDownloadUi_() {
  const btn = el("soundFxDlBtn");
  if (!btn) return;
  btn.addEventListener("click", async () => {
    const track = el("soundFxDlProgressTrack");
    const fill = el("soundFxDlProgressFill");
    const statusText = el("soundFxDlStatusText");
    btn.disabled = true;
    btn.textContent = "📥 Mengunduh…";
    track.hidden = false;
    fill.style.width = "0%";
    await SoundFX.predownloadAll((done, total) => {
      const pct = total ? Math.round((done / total) * 100) : 100;
      fill.style.width = pct + "%";
      statusText.innerHTML = `📥 Mengunduh efek suara… <strong>${done} dari ${total}</strong>`;
    }).catch(() => {});
    track.hidden = true;
    btn.disabled = false;
    await refreshSoundFxDownloadUi_();
  });
  refreshSoundFxDownloadUi_();
}

// ============================================================
//  UNDUH DATA PER BAGIAN (BARU 14 Sep 2026, permintaan operator: "bisa
//  dibedakan antara kidung, alkitab, suara offline... checklist...
//  kalau sudah update, bisa unduh ulang HANYA bagian itu saja") --
//  lihat #dataDownloadSection di index.html untuk kartu Alkitab &
//  Kidung (kartu Efek Suara memakai countCachedSoundEffects_()/
//  refreshSoundFxDownloadUi_() yang SUDAH ADA sejak 10 Sep, tidak
//  disentuh lagi di sini).
//
//  "🔄 Sinkronkan ulang Alkitab" (resyncBtn) yang LAMA tetap dibiarkan
//  apa adanya (tetap memanggil syncFromServer(), yang mengunduh
//  Alkitab+Outline+Kidung+opsional Suara SEKALIGUS -- dipakai juga
//  saat pertama kali daftar/masuk lewat showBibleSyncPrompt()). Kartu
//  di sini TAMBAHAN murni untuk operator yang cuma mau memperbarui 1
//  bagian saja tanpa menunggu semuanya diunduh ulang -- makanya
//  syncBibleOnly_() di bawah SENGAJA duplikat kecil dari isi
//  syncFromServer() (bagian Alkitab+Outline saja, TANPA Kidung/Suara)
//  drpd merombak syncFromServer() itu sendiri (yang sudah dipakai di
//  banyak alur lama & berisiko kalau diubah strukturnya).
// ============================================================

// Sama seperti bagian Alkitab+Outline di dalam syncFromServer() di atas,
// tapi TIDAK menyentuh Kidung/Efek Suara sama sekali, & pakai callback
// progres teks polos (bukan overlay besar #loadingOverlay) supaya bisa
// dipakai dari kartu kecil di menu ⋮ tanpa menutupi seluruh layar.
async function syncBibleOnly_(onProgress) {
  const dlInfo = await getInitialDownloadInfo();
  const approxTotalBytes = dlInfo.bibleMb * 1024 * 1024;
  const csvText = await fetchTextWithProgress(CONFIG.BIBLE_SHEET_CSV_URL, 120000, (received, total) => {
    const totalForDisplay = total || approxTotalBytes;
    const mbDone = (received / 1024 / 1024).toFixed(1);
    const mbTotal = (totalForDisplay / 1024 / 1024).toFixed(1);
    if (onProgress) onProgress(`📥 Mengunduh… ${mbDone} MB dari ~${mbTotal} MB`, total ? received / totalForDisplay : null);
  });
  await LocalDB.clearAll();
  const allRecords = [];
  let savedCount = 0;
  await parseCSVChunked(csvText, {
    batchSize: 3000,
    onProgress: (done, total) => {
      if (onProgress) onProgress(`Menyimpan… (${savedCount.toLocaleString("id-ID")} ayat)`, done / total);
    },
    onBatch: async (rawBatch) => {
      let normalized = rawBatch.map(normalizeVerseRecord).filter((v) => v.verseId);
      const filterUsername = typeof currentUser !== "undefined" ? currentUser : null;
      const langFilter = typeof getSetting === "function" ? (getSetting(filterUsername, "bibleLangFilter") || []) : [];
      if (langFilter.length) {
        const allowed = new Set(langFilter);
        normalized = normalized.filter((v) => allowed.has(v.lang));
      }
      allRecords.push(...normalized);
      await LocalDB.bulkPut(normalized);
      savedCount += normalized.length;
    },
  });
  await LocalDB.setMeta("lastSync", new Date().toISOString());
  if (typeof resyncAllOutlineSheets === "function") {
    if (onProgress) onProgress("Menyinkronkan Pokok Kitab, Garis Besar & Peta/Gambar…", null);
    await resyncAllOutlineSheets().catch(() => {});
  }
  try {
    const bibleBytes = new Blob([csvText]).size;
    const outlineBytes = typeof totalOutlineBytesLastSync === "function" ? totalOutlineBytesLastSync() : 0;
    const measuredMb = Math.round(((bibleBytes + outlineBytes) / 1024 / 1024) * 10) / 10;
    saveMeasuredBibleSizeMb_(measuredMb);
  } catch (e) { /* pengukuran gagal -- tidak menggagalkan sinkron yang sudah berhasil */ }
  bibleData = allRecords;
  buildIndexes();
  updateResyncBtnLabel();
  return allRecords.length;
}

async function refreshDataDownloadUi_() {
  const section = el("dataDownloadSection");
  if (!section) return;

  // Kartu Alkitab -- status dari jumlah baris TERSIMPAN LOKAL (LocalDB,
  // bukan hanya bibleData di memori, supaya tetap akurat sebelum
  // afterDataReady() sempat memuat ulang) + penanda waktu "lastSync".
  const bibleCard = el("dlBibleCard");
  if (bibleCard) {
    const lastBible = await LocalDB.getMeta("lastSync");
    const bibleCount = typeof LocalDB.count === "function" ? await LocalDB.count() : bibleData.length;
    const ready = bibleCount > 0;
    bibleCard.classList.toggle("is-ready", ready);
    el("dlBibleIcon").textContent = ready ? "✅" : "📖";
    el("dlBibleStatusText").innerHTML = ready
      ? `<strong>Alkitab siap dipakai offline.</strong>${lastBible ? " Terakhir diunduh " + new Date(lastBible).toLocaleString("id-ID") + "." : ""}`
      : `<strong>Alkitab belum diunduh</strong> ke perangkat ini.`;
    el("dlBibleBtn").textContent = ready ? "🔄 Unduh Ulang Alkitab" : "📥 Unduh Alkitab";
  }

  // Kartu Kidung -- sama polanya, dari countKidungRows()+"kidungLastSync".
  // Disembunyikan utk Tamu (fitur Kidung sendiri memang disembunyikan
  // dari Tamu di Studio Presentasi -- lihat currentUserHasFullAccess_()).
  const kidungCard = el("dlKidungCard");
  if (kidungCard) {
    const isGuestNow = typeof Guest !== "undefined" && Guest.isGuest();
    kidungCard.hidden = isGuestNow;
    if (!isGuestNow) {
      const lastKidung = await LocalDB.getMeta("kidungLastSync");
      const kidungCount = typeof LocalDB.countKidungRows === "function" ? await LocalDB.countKidungRows() : 0;
      const ready = kidungCount > 0;
      kidungCard.classList.toggle("is-ready", ready);
      el("dlKidungIcon").textContent = ready ? "✅" : "🎵";
      el("dlKidungStatusText").innerHTML = ready
        ? `<strong>Kidung siap dipakai offline.</strong>${lastKidung ? " Terakhir diunduh " + new Date(lastKidung).toLocaleString("id-ID") + "." : ""}`
        : `<strong>Kidung belum diunduh</strong> ke perangkat ini.`;
      el("dlKidungBtn").textContent = ready ? "🔄 Unduh Ulang Kidung" : "📥 Unduh Kidung";
    }
  }
}

function wireDataDownloadUi_() {
  const bibleBtn = el("dlBibleBtn");
  if (bibleBtn) {
    bibleBtn.addEventListener("click", async () => {
      const track = el("dlBibleProgressTrack");
      const fill = el("dlBibleProgressFill");
      const statusText = el("dlBibleStatusText");
      bibleBtn.disabled = true;
      track.hidden = false;
      fill.style.width = "0%";
      try {
        await syncBibleOnly_((text, frac) => {
          statusText.innerHTML = "📥 " + text;
          if (typeof frac === "number") fill.style.width = Math.round(frac * 100) + "%";
        });
        if (typeof updateStatusPanel === "function") updateStatusPanel();
      } catch (err) {
        statusText.innerHTML = `<strong>Gagal mengunduh:</strong> ${err.message}`;
      }
      track.hidden = true;
      bibleBtn.disabled = false;
      await refreshDataDownloadUi_();
    });
  }
  const kidungBtn = el("dlKidungBtn");
  if (kidungBtn) {
    kidungBtn.addEventListener("click", async () => {
      const track = el("dlKidungProgressTrack");
      const fill = el("dlKidungProgressFill");
      const statusText = el("dlKidungStatusText");
      kidungBtn.disabled = true;
      track.hidden = false;
      fill.style.width = "60%"; // Kidung 1 file kecil, tidak ada progres bertahap -- cukup indikasi "sedang jalan"
      statusText.innerHTML = "📥 Mengunduh data Kidung…";
      try {
        if (typeof resyncKidungSheet === "function") await resyncKidungSheet();
      } catch (err) {
        statusText.innerHTML = `<strong>Gagal mengunduh:</strong> ${err.message}`;
      }
      track.hidden = true;
      kidungBtn.disabled = false;
      await refreshDataDownloadUi_();
    });
  }
  refreshDataDownloadUi_();
}

async function updateStatusPanel() {
  const lastBible = await LocalDB.getMeta("lastSync");
  const lastUsers = await LocalDB.getMeta("lastUserSync");
  const n = bibleData.length;
  const levelText = typeof levelDisplayLabel === "function" ? levelDisplayLabel() : "";
  el("userStatus").textContent =
    typeof Guest !== "undefined" && Guest.isGuest()
      ? "👤 Mode Tamu (belum masuk)"
      : `Masuk sebagai: ${currentUserDisplay || currentUser}` + (levelText ? ` · ${levelText}` : "");
  el("syncStatus").textContent =
    `${n.toLocaleString("id-ID")} baris Alkitab tersimpan lokal` +
    (lastBible ? ` — sinkron ${new Date(lastBible).toLocaleString("id-ID")}` : "") +
    (lastUsers ? ` · pengguna sinkron ${new Date(lastUsers).toLocaleString("id-ID")}` : "");
  updateLevelGatedMenus();
}

// Tombol menu yang hanya boleh tampil untuk level tertentu:
//  - "📊 Log Aktivitas": khusus administrator.
//  - "👀 Pantau Pembacaan": administrator/penatua/gembala distrik/gembala/
//    pra gembala/inti (bukan "Kaum Saleh"/tanpa level) -- lihat hasAnyLevel().
function updateLevelGatedMenus() {
  if (el("logViewerBtn")) el("logViewerBtn").hidden = !isAdministrator();
  // BARU (21 Sep 2026) -- ✏️ Riwayat Edit Ayat, khusus administrator (js/bible-edit.js)
  if (el("bibleEditMenuBtn")) el("bibleEditMenuBtn").hidden = !(isAdministrator() || hasPerm("alkitab")); // book238: + izin "alkitab"
  // BARU (22 Nov 2026) -- 📥 Usulan Revisi (admin) / 📮 Usulan Saya (pengguna login lain), js/revisi.js
  try { if (typeof Revisi !== "undefined") Revisi.syncMenuLabel(); } catch (e) { /* menu usulan tidak wajib */ }
  if (el("monitorBtn")) el("monitorBtn").hidden = !hasAnyLevel();
  // aiChatBtn: untuk TAMU jangan disembunyikan sama sekali -- biar tetap
  // kelihatan tapi "diabu-abukan" (lihat GUEST_GATED_MENU_IDS di bawah,
  // yang menangani abu-abu + kunci klik-nya). Disembunyikan HANYA untuk
  // pengguna yang SUDAH LOGIN tapi levelnya memang tidak diizinkan.
  if (el("aiChatBtn")) {
    const allowedNow = typeof isAiChatAllowed === "function" ? isAiChatAllowed() : false;
    const guestNow = !!(CONFIG.GUEST_MODE_ENABLED && typeof Guest !== "undefined" && Guest.isGuest());
    el("aiChatBtn").hidden = !allowedNow && !guestNow;
  }
  if (el("langCheckBtn")) el("langCheckBtn").hidden = typeof isLangCheckAllowed === "function" ? !isLangCheckAllowed() : true;
  // BARU -- "🗂️ Kelola Pengguna" (persetujuan akun baru): khusus
  // administrator. Lonceng 🔔 SEKARANG tampil untuk SEMUA yang sudah
  // login (bukan cuma administrator) -- isinya beda menurut level
  // (statistik pencarian utk administrator, waktu login terakhir utk
  // yang lain), lihat js/adminbell.js.
  if (el("userManageBtn")) el("userManageBtn").hidden = !isAdministrator();
  if (window.SppnMenu) SppnMenu.atur(isAdministrator());
  // TAHAP 6 -- lihat showDriveUsagePanel() di bawah.
  if (el("driveUsageBtn")) el("driveUsageBtn").hidden = !isAdministrator();
  // "🎵 Pustaka Media" (js/media-library.js) -- SENGAJA TIDAK digating di
  // sini, tombolnya selalu tampil untuk semua orang yang login (lihat
  // bagian 3a RENCANA-PUSTAKA-MEDIA-FAVORIT.md); tab & tombol "➕ Tambah"
  // DI DALAM panelnya sendiri yang digating per level.
  if (typeof AdminBell !== "undefined") AdminBell.refreshVisibility(isAdministrator());
  applyGuestModeUi();
}

// ------------------------------------------------------------
// MODE TAMU -- menu yang TIDAK dibuka untuk tamu tetap TERLIHAT tapi
// "diabu-abukan" (bukan disembunyikan), klik-nya ditangkap dan
// menampilkan modal penjelasan (lihat js/guest.js showFeatureLocked()).
// Yang tetap PENUH untuk tamu: pencarian ayat (1/2/3 kolom), salin
// (copy) ayat, unduh/sinkron Alkitab, pengaturan tampilan (huruf,
// lebar, bahasa), Pengumuman & Info Kami.
// Yang DIKUNCI untuk tamu: Rencana Baca, Kumpulan Ayat, Catatan Saya,
// Curhat, AI Chat, serta highlight/catatan per-ayat (tombol nomor ayat) --
// lihat buildVerseBlock().
// ------------------------------------------------------------
const GUEST_GATED_MENU_IDS = ["planToggle", "collectionsMenuBtn", "notesMenuBtn", "annoMenuBtn", "curhatBtn", "gembalaanBtn", "aiChatBtn", "kidungMenuBtn"];

function applyGuestModeUi() {
  const guest = !!(CONFIG.GUEST_MODE_ENABLED && typeof Guest !== "undefined" && Guest.isGuest());

  GUEST_GATED_MENU_IDS.forEach((id) => {
    const node = el(id);
    if (!node) return;
    node.classList.toggle("menu-disabled", guest);
    node.setAttribute("aria-disabled", guest ? "true" : "false");
    if (guest && !node.dataset.guestGated) {
      node.dataset.guestGated = "1";
      node.addEventListener(
        "click",
        (e) => {
          if (!(CONFIG.GUEST_MODE_ENABLED && typeof Guest !== "undefined" && Guest.isGuest())) return;
          e.preventDefault();
          e.stopImmediatePropagation();
          Guest.showFeatureLocked(node.textContent.trim());
        },
        true // capture -- supaya tertangkap SEBELUM listener asli tombolnya jalan
      );
    }
  });

  // Sinkron ulang daftar pengguna tidak relevan untuk tamu (tidak login).
  if (el("resyncUsersBtn")) el("resyncUsersBtn").hidden = guest;

  if (el("logoutBtn")) el("logoutBtn").textContent = guest ? "🚪 Keluar dari Mode Tamu" : "🚪 Keluar (logout)";
  if (el("guestBanner")) el("guestBanner").hidden = !guest;

  // Mode Presentasi 2 Layar (js/presentation.js) khusus pengguna login.
  if (typeof Presentation !== "undefined") Presentation.refreshGuestGate();
  if (typeof PresentationStudio !== "undefined") PresentationStudio.refreshGuestGate();
}

// ------------------------------------------------------------
// 3) INDEX DI MEMORI — dibangun sekali agar pembacaan & pencarian instan
//    walau datanya ratusan ribu baris / banyak bahasa
// ------------------------------------------------------------
function buildIndexes() {
  verseIndex = {};
  verseById = {};
  // v66 -- data lama di perangkat yang kodenya beda tulisan (mis. "CHS_PINYIN") disamakan ke kode di config
  // (lihat canonicalLangCode_() di js/csv.js), tanpa perlu unduh ulang. Hanya kode yang BELUM dikenal config yang dicek.
  const knownLangs_ = new Set(CONFIG.LANGUAGES.map((l) => l.code));
  const langFix_ = {};
  bibleData.forEach((v) => {
    if (!knownLangs_.has(v.lang) && typeof canonicalLangCode_ === "function") {
      if (!(v.lang in langFix_)) langFix_[v.lang] = canonicalLangCode_(v.lang);
      if (langFix_[v.lang] !== v.lang) v.lang = langFix_[v.lang];
    }
    if (!verseIndex[v.lang]) verseIndex[v.lang] = {};
    if (!verseIndex[v.lang][v.bookNumber]) verseIndex[v.lang][v.bookNumber] = {};
    if (!verseIndex[v.lang][v.bookNumber][v.chapter]) verseIndex[v.lang][v.bookNumber][v.chapter] = [];
    verseIndex[v.lang][v.bookNumber][v.chapter].push(v);
    verseById[v.id] = v;
  });

  chaptersByBook = {};
  Object.keys(verseIndex).forEach((lang) => {
    chaptersByBook[lang] = {};
    Object.keys(verseIndex[lang]).forEach((bookNum) => {
      const chObj = verseIndex[lang][bookNum];
      Object.keys(chObj).forEach((ch) => chObj[ch].sort((a, b) => a.verse - b.verse));
      chaptersByBook[lang][bookNum] = Object.keys(chObj).map(Number).sort((a, b) => a - b);
    });
  });

  // BARU (21 Sep 2026) -- ✏️ Edit Ayat Administrator (js/bible-edit.js):
  // buildIndexes() SELALU jalan setelah data Alkitab dimuat/diunduh, jadi di
  // sinilah edit administrator diterapkan di atas teks hasil unduhan (juga
  // setelah "Sinkronkan ulang Alkitab"), lalu dimutakhirkan dari server.
  try {
    if (typeof BibleEdit !== "undefined") BibleEdit.onDataReady();
  } catch (e) { console.warn("BibleEdit.onDataReady gagal:", e); }
}

function getChapterVerses(lang, bookNum, chapter) {
  return (verseIndex[lang] && verseIndex[lang][bookNum] && verseIndex[lang][bookNum][chapter]) || [];
}
function getChaptersForBook(lang, bookNum) {
  return (chaptersByBook[lang] && chaptersByBook[lang][bookNum]) || [];
}
function bookAvailableInLang(lang, bookNum) {
  return getChaptersForBook(lang, bookNum).length > 0;
}

// Bahasa acuan untuk menyusun jadwal rencana baca (dipakai untuk menentukan
// pasal mana saja yang ada), memakai bahasa default bila tersedia, kalau
// tidak memakai bahasa yang sedang aktif.
function referenceLangForPlans() {
  if (chaptersByBook[CONFIG.DEFAULT_LANGUAGE]) return CONFIG.DEFAULT_LANGUAGE;
  return currentLang;
}

function buildScheduleForScope(scope) {
  const lang = referenceLangForPlans();
  const items = [];
  BOOKS.forEach((b) => {
    if (scope !== "ALL" && b.testament !== scope) return;
    getChaptersForBook(lang, b.num).forEach((ch) => items.push({ bookNum: b.num, chapter: ch }));
  });
  return items;
}

// ------------------------------------------------------------
// 4) PEMILIH BAHASA
// ------------------------------------------------------------
// Kunci localStorage bahasa PILIHAN MANUAL sekarang per-pengguna (BARU --
// sebelumnya satu kunci global "bible_app_lang" dipakai bersama oleh semua
// akun di perangkat yang sama). Tamu (currentUser kosong) tetap memakai
// kunci global lama supaya tidak kehilangan preferensi yang sudah ada.
function languageStorageKey_() {
  return currentUser ? "bible_app_lang:" + currentUser : "bible_app_lang";
}

// Mencocokkan isi kolom "Language"/"Bahasa" Sheet Pengguna (bebas huruf
// besar/kecil & spasi di sekitarnya, mis. "RVIND", " rvind ") ke salah satu
// kode di CONFIG.LANGUAGES -- "" kalau kosong atau kodenya tidak dikenal
// (supaya tidak salah ketik admin membuat aplikasi macet, cukup diabaikan).
function resolveSheetDefaultLanguage_(raw) {
  const v = String(raw || "").trim().toLowerCase();
  if (!v) return "";
  const found = CONFIG.LANGUAGES.find((l) => l.code.toLowerCase() === v);
  return found ? found.code : "";
}

function initLanguageSelector() {
  const langKey = languageStorageKey_();
  // Sudah pernah pilih bahasa SECARA MANUAL di perangkat ini (dropdown
  // bahasa) -> preferensi manual itu SELALU menang, tidak pernah ditimpa
  // ulang oleh kolom Language di Sheet supaya pengguna bebas ganti-ganti
  // bahasa kapan saja tanpa "ditarik paksa" balik ke default tiap masuk.
  const saved = localStorage.getItem(langKey);
  // BARU -- kalau BELUM PERNAH pilih manual di perangkat ini, bahasa AWAL
  // Alkitab dituntun oleh kolom "Language" (atau "Bahasa" kalau "Language"
  // kosong) di Sheet Pengguna, lihat currentUserExtraLanguage (diisi saat
  // login, lihat initAuth() & submit form login di atas). Kosong / kode
  // tidak dikenal = tetap jatuh balik ke CONFIG.DEFAULT_LANGUAGE (Indonesia).
  const sheetDefault = resolveSheetDefaultLanguage_(currentUserExtraLanguage);
  const available = CONFIG.LANGUAGES.filter((l) => verseIndex[l.code]);
  currentLang =
    (saved && verseIndex[saved] && saved) ||
    (sheetDefault && verseIndex[sheetDefault] && sheetDefault) ||
    (verseIndex[CONFIG.DEFAULT_LANGUAGE] && CONFIG.DEFAULT_LANGUAGE) ||
    (available[0] && available[0].code);

  const sel = el("langSelect");
  sel.innerHTML = "";
  languageChoices_().forEach((l) => {
    const opt = document.createElement("option");
    opt.value = l.code;
    opt.textContent = languageOptionLabel_(l);
    sel.appendChild(opt);
  });
  sel.value = currentLang;

  sel.addEventListener("change", () => {
    if (!verseIndex[sel.value]) {
      // bahasa terdaftar tapi datanya belum diunduh: jangan ganti, kembalikan pilihan & tawarkan unduh
      const wanted = sel.value;
      sel.value = currentLang;
      if (el("columnLang1")) el("columnLang1").value = currentLang;
      offerDownloadForLang_(wanted);
      return;
    }
    currentLang = sel.value;
    localStorage.setItem(langKey, currentLang);
    if (el("columnLang1")) el("columnLang1").value = currentLang;
    buildSidebar();
    if (currentBookNum && currentChapter) {
      if (bookAvailableInLang(currentLang, currentBookNum)) {
        renderChapter(currentBookNum, currentChapter, highlightVerse, { openNote: highlightVerseOpenNote });
      } else {
        showLangUnavailable();
      }
    } else {
      showEmptyState();
    }
  });
}

// v66 -- daftar pilihan bahasa untuk pemilih (header & Kolom 1/2/3): SEMUA bahasa di CONFIG.LANGUAGES
// (termasuk yang datanya belum diunduh, diberi keterangan), ditambah kode asing yang ada di data tapi
// belum terdaftar di config. Dulu hanya yang datanya sudah ada, jadi bahasa baru (mis. Pinyin)
// tidak kelihatan sama sekali sebelum diunduh.
function languageChoices_() {
  const out = CONFIG.LANGUAGES.map((l) => ({ code: l.code, label: l.label, hasData: !!verseIndex[l.code] }));
  Object.keys(verseIndex || {}).forEach((code) => {
    if (!out.some((o) => o.code === code)) out.push({ code, label: String(code).toUpperCase(), hasData: true });
  });
  return out;
}
function languageOptionLabel_(c) { return c.hasData ? c.label : c.label + " — belum diunduh"; }
// Dipakai saat operator memilih bahasa yang datanya belum ada di perangkat: tawarkan sinkron.
function offerDownloadForLang_(code) {
  const l = CONFIG.LANGUAGES.find((x) => x.code === code);
  const name = l ? l.label : code;
  const filter = typeof getSetting === "function" ? (getSetting(currentUser, "bibleLangFilter") || []) : [];
  const blocked = filter.length && filter.indexOf(code) === -1;
  const msg = blocked
    ? `${name} belum diunduh karena belum dicentang di menu ⋮ > 📥 Bahasa yang Diunduh & Disimpan.\n\nCentang di sana (atau ☑️ Centang semua), lalu 🔄 Sinkronkan ulang Alkitab.`
    : `${name} belum ada datanya di perangkat ini.\n\nSinkronkan ulang Alkitab sekarang supaya terunduh? (butuh internet; pakai Wi-Fi)`;
  if (blocked) { alert(msg); return; }
  const btn = el("resyncBtn");
  if (btn && confirm(msg)) btn.click();
}

// ------------------------------------------------------------
// 4b) TAMPILAN KOLOM (1/2/3 bahasa berdampingan) — menu ⋮
// ------------------------------------------------------------
function initColumnsControl() {
  const available = CONFIG.LANGUAGES.filter((l) => verseIndex[l.code]);
  const allChoices = languageChoices_();
  const langOptionsHtml = allChoices.map((l) => `<option value="${l.code}">${languageOptionLabel_(l)}</option>`).join("");

  const sel1 = el("columnLang1");
  const sel2 = el("columnLang2");
  const sel3 = el("columnLang3");
  if (!sel1 || !sel2 || !sel3) return; // menu belum ada di halaman (seharusnya selalu ada)

  const settings = loadLocalSettings(currentUser);
  const savedLangs = settings.columnLangs || [];
  sel1.innerHTML = langOptionsHtml;
  sel2.innerHTML = langOptionsHtml;
  sel3.innerHTML = langOptionsHtml;
  // Kolom 1 selalu mengikuti bahasa aktif (sama seperti dropdown bahasa di
  // header) — dropdown ini adalah cara lain untuk mengganti bahasa yang
  // sama, supaya konsisten letaknya dengan Kolom 2/3.
  sel1.value = currentLang;
  sel1.addEventListener("change", () => {
    el("langSelect").value = sel1.value;
    el("langSelect").dispatchEvent(new Event("change"));
  });

  if (savedLangs[0] && allChoices.some((l) => l.code === savedLangs[0])) sel2.value = savedLangs[0];
  else if (available[1]) sel2.value = available[1].code;
  if (savedLangs[1] && allChoices.some((l) => l.code === savedLangs[1])) sel3.value = savedLangs[1];
  else if (available[2]) sel3.value = available[2].code;

  // PENTING: tombol jumlah kolom ("1/2/3 Kolom") dan tombol arah
  // ("Menyamping"/"Atas-bawah") SAMA-SAMA memakai class ".columns-btn"
  // (dipakai bersama hanya untuk styling tombol). Kalau di-query lewat
  // "document.querySelectorAll(\".columns-btn\")" begitu saja, listener klik
  // untuk tombol jumlah kolom ikut terpasang ke tombol arah juga (dan
  // sebaliknya) -- akibatnya klik tombol arah ikut memicu handler jumlah
  // kolom dengan btn.dataset.cols = undefined -> Number(undefined) = NaN,
  // lalu NaN itu tersimpan sebagai pengaturan "columns". Karena NaN falsy,
  // baris render (`getSetting(...,"columns") || 1`) jatuh balik ke 1 kolom
  // -- itulah sebabnya tampilan 3-kolom langsung hilang begitu tombol arah
  // (menyamping ATAU atas-bawah, dua-duanya) diklik. Perbaikannya: query
  // masing-masing SELALU dibatasi ke grup tombolnya sendiri (#columnsBtnGroup
  // vs #columnDirectionBtnGroup), bukan ke seluruh dokumen.
  const colsGroup = el("columnsBtnGroup");
  const colsBtns = colsGroup ? colsGroup.querySelectorAll(".columns-btn") : document.querySelectorAll(".columns-btn");

  function applyColumnsUI(count) {
    colsBtns.forEach((b) => {
      b.classList.toggle("active", Number(b.dataset.cols) === count);
    });
    el("columnLangRow2").hidden = count < 2;
    el("columnLangRow3").hidden = count < 3;
    const dirRow = el("columnDirectionRow");
    if (dirRow) dirRow.hidden = count < 2;
  }
  applyColumnsUI(settings.columns || 1);

  const dirGroup = el("columnDirectionBtnGroup");
  function applyDirectionUI(direction) {
    if (!dirGroup) return;
    dirGroup.querySelectorAll(".columns-btn").forEach((b) => {
      b.classList.toggle("active", b.dataset.dir === direction);
    });
  }
  applyDirectionUI(settings.columnDirection || "side");
  if (dirGroup) {
    dirGroup.querySelectorAll(".columns-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        applyDirectionUI(btn.dataset.dir);
        setSetting(currentUser, "columnDirection", btn.dataset.dir);
        rerenderIfReading();
      });
    });
  }

  function rerenderIfReading() {
    if (currentBookNum && currentChapter) renderChapter(currentBookNum, currentChapter, highlightVerse, { openNote: highlightVerseOpenNote });
  }

  colsBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const count = Number(btn.dataset.cols);
      applyColumnsUI(count);
      setSetting(currentUser, "columns", count);
      rerenderIfReading();
    });
  });

  function saveLangsAndRerender(ev) {
    setSetting(currentUser, "columnLangs", [sel2.value, sel3.value]);
    rerenderIfReading();
    // v66: bahasa terdaftar tapi belum diunduh -> pilihan tetap disimpan (kolom tampil kosong + keterangan), tawarkan unduh
    const code = ev && ev.target ? ev.target.value : "";
    if (code && !verseIndex[code]) offerDownloadForLang_(code);
  }
  sel2.addEventListener("change", saveLangsAndRerender);
  sel3.addEventListener("change", saveLangsAndRerender);

  // BARU (v55) -- pilihan isi tiap kolom: "📖 Ayat" atau "📝 Notes".
  const kindSels = [el("columnKind1"), el("columnKind2"), el("columnKind3")];
  const savedKinds = settings.columnKinds || [];
  kindSels.forEach((ks, i) => {
    if (!ks) return;
    ks.value = savedKinds[i] === "note" ? "note" : "verse";
    ks.addEventListener("change", () => {
      setSetting(currentUser, "columnKinds", kindSels.map((k) => (k && k.value === "note" ? "note" : "verse")));
      rerenderIfReading();
    });
  });
}

function showLangUnavailable() {
  hideAllPanels();
  el("emptyState").hidden = false;
  el("emptyState").querySelector("p").textContent =
    "Kitab ini belum tersedia dalam bahasa yang dipilih. Coba pilih kitab atau bahasa lain.";
}

// ------------------------------------------------------------
// 5) SIDEBAR — daftar kitab & pemilih pasal
// ------------------------------------------------------------
function buildSidebar() {
  const plWrap = el("bookListPL");
  const pbWrap = el("bookListPB");
  plWrap.innerHTML = "";
  pbWrap.innerHTML = "";

  BOOKS.forEach((b) => {
    const available = bookAvailableInLang(currentLang, b.num);
    const btn = document.createElement("button");
    btn.className = "book-item" + (available ? "" : " unavailable");
    btn.textContent = b.name;
    btn.dataset.book = b.num;
    btn.disabled = !available;
    if (available) {
      btn.addEventListener("click", () => {
        openChapterPicker(b.num);
        closeSidebarOnMobile();
      });
    }
    (b.testament === "PL" ? plWrap : pbWrap).appendChild(btn);
  });

  // BARU -- terapkan pembatasan kitab mode tamu (lihat js/guest.js
  // applyBookGate()). Dibungkus typeof supaya kalau guest.js entah
  // kenapa tidak dimuat, buildSidebar() tetap jalan normal seperti
  // sebelumnya tanpa error.
  if (typeof Guest !== "undefined" && Guest.applyBookGate) Guest.applyBookGate();
}

function setActiveBookButton(bookNum) {
  document.querySelectorAll(".book-item").forEach((btn) => {
    btn.classList.toggle("active", parseInt(btn.dataset.book, 10) === bookNum);
  });
}

function openChapterPicker(bookNum) {
  const book = BOOKS.find((b) => b.num === bookNum);
  if (!book) return;
  setActiveBookButton(bookNum);

  const sorted = getChaptersForBook(currentLang, bookNum);
  if (sorted.length === 0) {
    showLangUnavailable();
    return;
  }

  hideAllPanels();
  el("chapterPickerTitle").textContent = book.name;

  // PERUBAHAN: nomor pasal SEKARANG SELALU langsung ditampilkan di sini,
  // seketika, TANPA menunggu apa pun -- termasuk tidak menunggu baris
  // "📌 Pokok"/"📋 Garis Besar Kitab"/"🗺️ Peta+Gambar". Begitu nama
  // kitab dipencet, nomor pasal langsung kelihatan (tidak ada jeda
  // tunggu sama sekali, walau data pokok/garis besar/peta belum siap).
  //
  // Baris tombol "📌 Pokok" dkk BOLEH menyusul belakangan (baik dari
  // cache -- praktis instan -- maupun dari fallback ambil ke server,
  // yang jarang terjadi). Yang menjamin baris itu TIDAK ikut mendorong
  // nomor pasal turun saat menyusul BUKAN LAGI urutan render (seperti
  // sebelumnya), melainkan ruang tetap yang sudah dicadangkan lewat
  // CSS -- lihat kelas "chapter-picker-extra--reserved" di
  // style.css (.chapter-picker-extra--reserved) yang dipasang di bawah
  // SEBELUM tahu baris itu akhirnya terisi tombol atau kosong. Jadi
  // tinggi baris itu sudah pasti sejak awal, dan nomor pasal di
  // bawahnya tidak pernah bergeser posisi.
  fillChapterGrid(bookNum, sorted);
  el("chapterPicker").hidden = false;

  renderChapterPickerExtraReserved(bookNum, book);
}

function fillChapterGrid(bookNum, sorted) {
  const grid = el("chapterGrid");
  grid.innerHTML = "";
  sorted.forEach((ch) => {
    const btn = document.createElement("button");
    btn.textContent = ch;
    btn.addEventListener("click", () => renderChapter(bookNum, ch));
    grid.appendChild(btn);
  });
}

// ------------------------------------------------------------
//  Baris tombol tambahan di atas daftar nomor pasal: "📌 Pokok",
//  "📋 Garis Besar Kitab" & "🗺️ Peta+Gambar" -- masing² tetap berupa
//  TOMBOL (diklik dulu baru bukan panel-nya sendiri, posisinya tetap
//  sama seperti semula), hanya muncul kalau sheet-nya sudah diisi
//  URL & ada datanya untuk kitab ini.
//
//  KENAPA ADA DUA VERSI (SYNC vs ASYNC) DI BAWAH INI:
//  Dulu baris tombol ini SELALU dirender async (nunggu fetch/cache
//  dulu, BARU disisipkan) SETELAH grid nomor pasal sudah muncul
//  duluan. Akibatnya baris tombol nongol belakangan, mendorong
//  nomor-nomor pasal di bawahnya turun -- kalau pengguna sudah
//  keburu mengarahkan/menekan ke posisi nomor pasal, jarinya malah
//  kena tombol yang baru muncul itu. Perbaikannya:
//   1) renderChapterPickerExtra() (SYNC, di bawah) dipanggil DULU dari
//      openChapterPicker() SEBELUM grid nomor pasal ditampilkan --
//      kalau datanya sudah ada di cache localStorage (kasus normal
//      sehari-hari, karena Pokok Kitab dkk disinkron otomatis di latar
//      belakang saat app dibuka), baris tombol & grid nomor pasal
//      muncul BERSAMAAN dalam satu kali cat layar, tidak ada apa pun
//      yang "menyusul belakangan" lagi -- posisi tombol & nomor pasal
//      tetap seperti semula, sudah pasti dari awal.
//   2) Kalau cache-nya benar² belum ada (baru pertama kali pakai app,
//      belum pernah sinkron sama sekali) -- baru jatuh balik ke
//      renderChapterPickerExtraAsync() (async, sama seperti versi lama),
//      tapi ini kasus langka & cuma terjadi sekali.
// ------------------------------------------------------------
function buildOutlineButtonIfAny(box, book, bookNum, outline) {
  if (!outline.length) return;
  const b = document.createElement("button");
  b.type = "button";
  b.className = "chip-btn small book-info-btn";
  b.textContent = "📋 Garis Besar Kitab";
  b.title = "Lihat daftar isi/garis besar seluruh kitab " + book.name;
  b.addEventListener("click", () => openBookInfoPanel(bookNum, "outline"));
  box.appendChild(b);
}
function buildPokokButtonIfAny(box, book, bookNum, pokokHtml) {
  if (!pokokHtml) return;
  const b = document.createElement("button");
  b.type = "button";
  b.className = "chip-btn small book-info-btn";
  b.textContent = "📌 Pokok";
  b.title = "Lihat pokok/inti kitab " + book.name;
  b.addEventListener("click", () => openBookInfoPanel(bookNum, "pokok"));
  box.appendChild(b);
}
function buildMapsButtonIfAny(box, book, bookNum, maps) {
  if (!maps.length) return;
  const b = document.createElement("button");
  b.type = "button";
  b.className = "chip-btn small book-info-btn";
  b.textContent = "🗺️ Peta+Gambar";
  b.title = "Lihat peta/gambar kitab " + book.name;
  b.addEventListener("click", () => openBookInfoPanel(bookNum, "maps"));
  box.appendChild(b);
}

// Mengisi baris tombol "📌 Pokok" dkk TANPA membuat grid nomor pasal
// (yang sudah tampil duluan, lihat openChapterPicker) ikut bergeser --
// baik saat baris ini terisi cepat dari cache (kasus normal, praktis
// instan) maupun saat harus ambil ke server dulu (fallback langka,
// hanya kalau cache belum ada sama sekali, mis. pertama kali pakai
// app). Triknya: box langsung diberi kelas "chapter-picker-extra--
// reserved" (mencadangkan tinggi satu baris tombol lewat CSS) SEBELUM
// tahu isinya nanti ada tombol atau kosong sama sekali -- jadi tinggi
// box sudah pasti dari awal, grid pasal di bawahnya tidak pernah
// tergeser walau baris tombol ini menyusul belakangan.
function renderChapterPickerExtraReserved(bookNum, book) {
  const box = el("chapterPickerExtra");
  if (!box) return;
  box.innerHTML = "";
  box.hidden = false;
  box.classList.add("chapter-picker-extra--reserved");

  // BARU (6 Sep 2026, permintaan operator) -- "📖 Pelajaran Hayat" SELALU
  // ditambahkan duluan, SEBELUM pengecekan anyOutlineFeatureAvailable()
  // di bawah -- beda dari Pokok/Garis Besar/Peta yang bergantung sheet
  // per kitab, Life-Study tersedia utk SEMUA 66 kitab (data statis, lihat
  // js/lifestudy.js) jadi tidak perlu nunggu apa pun.
  if (typeof buildLifeStudyButtonIfAny === "function") buildLifeStudyButtonIfAny(box, book, bookNum);

  if (typeof anyOutlineFeatureAvailable !== "function" || !anyOutlineFeatureAvailable()) {
    box.classList.remove("chapter-picker-extra--reserved");
    box.hidden = box.children.length === 0;
    return;
  }

  const fillFrom = (outline, pokokHtml, maps) => {
    // Kalau pengguna sudah keburu pindah ke kitab lain selama menunggu
    // (hanya relevan untuk jalur ambil-ke-server di bawah), jangan isi
    // baris tombol punya kitab yang lama ini lagi.
    if (!el("chapterPicker") || el("chapterPicker").hidden) return;
    if (el("chapterPickerTitle").textContent !== book.name) return;
    // PERBAIKAN (6 Sep 2026) -- dulu box.innerHTML = "" di sini (buang
    // SEMUA isi lama termasuk tombol "📖 Pelajaran Hayat" yang baru saja
    // ditambahkan di atas) -- sekarang cuma buang tombol Pokok/Garis
    // Besar/Peta LAMA (kalau ada, dari render sebelumnya), sisakan
    // tombol Life-Study.
    Array.from(box.querySelectorAll(".book-info-btn:not(.lifestudy-book-info-btn)")).forEach((b) => b.remove());
    buildPokokButtonIfAny(box, book, bookNum, pokokHtml);
    buildOutlineButtonIfAny(box, book, bookNum, outline);
    buildMapsButtonIfAny(box, book, bookNum, maps);
    box.classList.remove("chapter-picker-extra--reserved");
    box.hidden = box.children.length === 0;
  };

  const outlineRows = (typeof garisBesarRowsFromCacheOnly === "function") ? garisBesarRowsFromCacheOnly() : null;
  const pokokRows = (typeof pokokKitabRowsFromCacheOnly === "function") ? pokokKitabRowsFromCacheOnly() : null;
  const mapRows = (typeof petaGambarRowsFromCacheOnly === "function") ? petaGambarRowsFromCacheOnly() : null;

  if (outlineRows !== null && pokokRows !== null && mapRows !== null) {
    // Cache sudah ada (kasus normal sehari-hari) -> isi sinkron, praktis instan.
    const outline = pickOutlineRowsForBook(outlineRows, bookNum, currentLang);
    const pokokHit = pickPokokRowFor(pokokRows, bookNum, currentLang);
    const maps = mapRows.filter((r) => r.bookNum === bookNum);
    fillFrom(outline, pokokHit ? pokokHit.pokok : null, maps);
    return;
  }

  // Cache belum ada sama sekali (jarang) -> ambil ke server; ruang baris
  // tombol SUDAH dicadangkan dari awal (lihat kelas --reserved di atas)
  // jadi grid pasal tidak ikut bergeser walau ini makan waktu.
  Promise.all([
    getOutlineForBook(bookNum, currentLang).catch(() => []),
    getPokokKitabFor(bookNum, currentLang).catch(() => null),
    getMapImagesForBook(bookNum).catch(() => []),
  ]).then(([outline, pokokHtml, maps]) => fillFrom(outline, pokokHtml, maps));
}

// ------------------------------------------------------------
//  Panel "Garis Besar Kitab" (daftar isi berjenjang, bisa diklik utk
//  langsung buka pasal:ayat) / "Pokok Kitab" / "Peta+Gambar" (galeri
//  bisa digulir + tombol unduh per gambar).
// ------------------------------------------------------------
async function openBookInfoPanel(bookNum, mode) {
  const book = BOOKS.find((b) => b.num === bookNum);
  if (!book) return;
  hideAllPanels();
  const panel = el("bookInfoPanel");
  panel.hidden = false;
  panel.innerHTML = "<p>Memuat…</p>";

  if (mode === "pokok") {
    const pokok = await getPokokKitabFor(bookNum, currentLang);
    panel.innerHTML = "";
    const back = backToChapterPickerBtn(bookNum);
    const h = document.createElement("h2");
    h.textContent = "📌 Pokok Kitab " + book.name;
    const box = document.createElement("div");
    box.className = "pokok-box pokok-box-html";
    box.innerHTML = pokok || "Belum ada isinya untuk kitab ini.";
    panel.appendChild(back);
    panel.appendChild(h);
    panel.appendChild(box);
    return;
  }

  if (mode === "maps") {
    const rows = await getMapImagesForBook(bookNum);
    panel.innerHTML = "";
    const back = backToChapterPickerBtn(bookNum);
    const h = document.createElement("h2");
    h.textContent = "🗺️ Peta+Gambar " + book.name;
    panel.appendChild(back);
    panel.appendChild(h);
    const gallery = document.createElement("div");
    gallery.className = "map-gallery";
    if (!rows.length) {
      const p = document.createElement("p");
      p.textContent = "Belum ada peta/gambar untuk kitab ini.";
      gallery.appendChild(p);
    } else {
      rows.forEach((r) => {
        const item = document.createElement("div");
        item.className = "map-gallery-item";
        const img = document.createElement("img");
        img.src = driveImagePreviewUrl(r.link);
        img.alt = "Peta/gambar " + book.name;
        img.loading = "lazy";
        const dl = document.createElement("a");
        dl.className = "chip-btn small";
        dl.href = driveDownloadUrl(r.link);
        dl.target = "_blank";
        dl.rel = "noopener noreferrer";
        dl.textContent = "⬇️ Unduh";
        item.appendChild(img);
        item.appendChild(dl);
        gallery.appendChild(item);
      });
    }
    panel.appendChild(gallery);
    return;
  }

  // mode === "outline" -> daftar isi berjenjang, klik = langsung buka pasal
  const entries = await getOutlineForBook(bookNum, currentLang);
  panel.innerHTML = "";
  const back = backToChapterPickerBtn(bookNum);
  const h = document.createElement("h2");
  h.textContent = "📋 Garis Besar Kitab " + book.name;
  panel.appendChild(back);
  panel.appendChild(h);
  const list = document.createElement("div");
  list.className = "outline-toc-list";
  if (!entries.length) {
    const p = document.createElement("p");
    p.textContent = "Belum ada garis besar untuk kitab ini.";
    list.appendChild(p);
  } else {
    entries.forEach((entry) => {
      const item = document.createElement("button");
      item.type = "button";
      item.className = "outline-toc-item level-" + entry.level;
      item.innerHTML = `<span class="outline-toc-ref">${outlineRangeLabel(book.name, entry)}</span> ${escapeHtml(entry.ringkasan)}`;
      item.addEventListener("click", () => renderChapter(bookNum, entry.chapterStart, entry.verseStart));
      list.appendChild(item);
    });
  }
  panel.appendChild(list);
}

// ------------------------------------------------------------
//  PANEL GLOBAL "📌 Pokok Alkitab" -- dibuka dari tombol sidebar (bukan
//  per-kitab lagi), menampilkan Pokok Kitab dari SEMUA kitab yang punya
//  isinya sekaligus dalam satu layar yang bisa digulir, dikelompokkan
//  Perjanjian Lama / Perjanjian Baru, urut sesuai urutan kitab di Alkitab.
// ------------------------------------------------------------
async function showAllPokokPanel() {
  hideAllPanels();
  logActivity("Pokok Alkitab (Semua Kitab)");
  const panel = el("allPokokPanel");
  if (!panel) return;
  panel.hidden = false;
  panel.innerHTML = "<p>Memuat…</p>";

  const results = await Promise.all(
    BOOKS.map((b) => getPokokKitabFor(b.num, currentLang).then((pokok) => ({ book: b, pokok })).catch(() => ({ book: b, pokok: null })))
  );
  const withPokok = results.filter((r) => r.pokok);

  panel.innerHTML = "";
  const h = document.createElement("h2");
  h.textContent = "📌 Pokok Alkitab — Semua Kitab";
  panel.appendChild(h);

  if (!withPokok.length) {
    const p = document.createElement("p");
    p.className = "media-empty";
    p.textContent = "Belum ada isi Pokok Kitab sama sekali (sheet-nya masih kosong / belum disinkron).";
    panel.appendChild(p);
    return;
  }

  ["PL", "PB"].forEach((testament) => {
    const group = withPokok.filter((r) => r.book.testament === testament);
    if (!group.length) return;
    const groupTitle = document.createElement("h3");
    groupTitle.className = "all-pokok-group-title";
    groupTitle.textContent = testament === "PL" ? "Perjanjian Lama" : "Perjanjian Baru";
    panel.appendChild(groupTitle);
    group.forEach(({ book, pokok }) => {
      const box = document.createElement("div");
      box.className = "pokok-box pokok-box-list-item";
      const label = document.createElement("div");
      label.className = "pokok-box-label";
      label.textContent = book.name;
      const text = document.createElement("div");
      text.className = "pokok-box-html";
      text.innerHTML = pokok;
      const openBtn = document.createElement("button");
      openBtn.type = "button";
      openBtn.className = "chip-btn small";
      openBtn.textContent = "Buka kitab ini →";
      openBtn.addEventListener("click", () => renderChapter(book.num, 1));
      box.appendChild(label);
      box.appendChild(text);
      box.appendChild(openBtn);
      panel.appendChild(box);
    });
  });
}

// ------------------------------------------------------------
//  PANEL GLOBAL "🗺️ Peta + Gambar" -- dibuka dari tombol sidebar (bukan
//  per-kitab lagi), menampilkan SEMUA peta/gambar dari SELURUH kitab
//  sekaligus, dikelompokkan per kitab, dengan tombol unduh per gambar
//  (sama seperti galeri per-kitab yang sudah ada).
// ------------------------------------------------------------
async function showAllMapsPanel() {
  hideAllPanels();
  logActivity("Peta + Gambar (Semua Kitab)");
  const panel = el("allMapsPanel");
  if (!panel) return;
  panel.hidden = false;
  panel.innerHTML = "<p>Memuat…</p>";

  const results = await Promise.all(
    BOOKS.map((b) => getMapImagesForBook(b.num).then((rows) => ({ book: b, rows })).catch(() => ({ book: b, rows: [] })))
  );
  const withMaps = results.filter((r) => r.rows.length);

  panel.innerHTML = "";
  const h = document.createElement("h2");
  h.textContent = "🗺️ Peta + Gambar — Semua Kitab";
  panel.appendChild(h);

  if (!withMaps.length) {
    const p = document.createElement("p");
    p.className = "media-empty";
    p.textContent = "Belum ada peta/gambar sama sekali (sheet-nya masih kosong / belum disinkron).";
    panel.appendChild(p);
    return;
  }

  withMaps.forEach(({ book, rows }) => {
    const groupTitle = document.createElement("h3");
    groupTitle.className = "all-pokok-group-title";
    groupTitle.textContent = book.name;
    panel.appendChild(groupTitle);
    const gallery = document.createElement("div");
    gallery.className = "map-gallery";
    rows.forEach((r) => {
      const item = document.createElement("div");
      item.className = "map-gallery-item";
      const img = document.createElement("img");
      img.src = driveImagePreviewUrl(r.link);
      img.alt = "Peta/gambar " + book.name;
      img.loading = "lazy";
      const dl = document.createElement("a");
      dl.className = "chip-btn small";
      dl.href = driveDownloadUrl(r.link);
      dl.target = "_blank";
      dl.rel = "noopener noreferrer";
      dl.textContent = "⬇️ Unduh";
      item.appendChild(img);
      item.appendChild(dl);
      gallery.appendChild(item);
    });
    panel.appendChild(gallery);
  });
}

// ------------------------------------------------------------
//  PANEL GLOBAL "🎬 Media" (book163) -- dibuka dari tombol sidebar: SEMUA media
//  Pustaka Media yang punya BibleRef, per kitab. Diputar langsung di panel ini
//  (ayatnya tampil di bawah video); tombol "📖 Buka di Alkitab" -> pasalnya.
// ------------------------------------------------------------
function showAllMediaPanel() {
  hideAllPanels();
  logActivity("Media (Semua Alkitab)");
  const panel = el("allMediaPanel");
  if (!panel) return;
  panel.hidden = false;
  if (typeof MediaLibrary === "undefined" || !MediaLibrary.buildAllMediaPanel) {
    panel.innerHTML = "<p>Pustaka Media belum tersedia.</p>";
    return;
  }
  MediaLibrary.buildAllMediaPanel(panel, { openChapter: (bookNum, chapter, verse) => renderChapter(bookNum, chapter, verse) });
}

// Tombol sidebar "📌 Pokok Alkitab" / "🗺️ Peta + Gambar" otomatis
// disembunyikan kalau sheet yang bersangkutan belum diisi URL-nya di
// CONFIG.OUTLINE_SHEETS -- konsisten dengan perilaku fitur per-kitab.
function initGlobalOutlineSidebarButtons() {
  const cfg = (typeof CONFIG !== "undefined" && CONFIG.OUTLINE_SHEETS) || {};
  const pokokBtn = el("allPokokBtn");
  const mapsBtn = el("allMapsBtn");
  if (pokokBtn) {
    pokokBtn.hidden = !(cfg.pokokKitabCsvUrl && cfg.pokokKitabCsvUrl.trim());
    pokokBtn.addEventListener("click", () => { closeSidebarOnMobile(); showAllPokokPanel(); });
  }
  const mediaBtn = el("allMediaBtn");
  if (mediaBtn) {
    mediaBtn.hidden = !(typeof MediaLibrary !== "undefined" && MediaLibrary.Sync && MediaLibrary.Sync.enabled());
    mediaBtn.addEventListener("click", () => { closeSidebarOnMobile(); showAllMediaPanel(); });
  }
  if (mapsBtn) {
    mapsBtn.hidden = !(cfg.petaGambarCsvUrl && cfg.petaGambarCsvUrl.trim());
    mapsBtn.addEventListener("click", () => { closeSidebarOnMobile(); showAllMapsPanel(); });
  }
}

function backToChapterPickerBtn(bookNum) {
  const back = document.createElement("button");
  back.type = "button";
  back.className = "chip-btn small";
  back.textContent = "← Kembali ke daftar pasal";
  back.addEventListener("click", () => openChapterPicker(bookNum));
  return back;
}

// Link Google Drive "…/file/d/ID/…" -> URL pratinjau gambar langsung
// (bisa dipakai sebagai src <img>, beda dari driveOpenUrl() di media.js
// yang untuk dibuka/diputar, bukan ditampilkan sebagai gambar).
function driveImagePreviewUrl(url) {
  if (!url) return "";
  const m = url.match(/\/file\/d\/([^/]+)/) || url.match(/[?&]id=([^&]+)/);
  if (m) return "https://drive.google.com/thumbnail?id=" + m[1] + "&sz=w1000";
  return url;
}
function driveDownloadUrl(url) {
  if (!url) return url;
  const m = url.match(/\/file\/d\/([^/]+)/) || url.match(/[?&]id=([^&]+)/);
  if (m) return "https://drive.google.com/uc?export=download&id=" + m[1];
  return url;
}

// ------------------------------------------------------------
//  CATATAN AYAT — TAMPIL SEBARIS (inline) di bawah teks ayatnya sendiri,
//  BUKAN sebagai jendela/modal terapung menutupi ayat lain (dulu begitu,
//  dan bikin tampilan "ketumpuk-tumpuk"). Cara buka/tutup: TEKAN DUA KALI
//  nomor ayatnya (bukan sekali -- supaya tidak "salah tekan" cuma karena
//  menggulir/scroll biasa di dekat nomor ayat).
// ------------------------------------------------------------

// Menambah/menghapus lencana 📝 kecil di ayat, sesuai ada-tidaknya catatan
// (admin ATAU pribadi) setelah catatan pribadi disimpan/dihapus.
function updateVerseNoteBadge(v, block, personalText) {
  const textWrap = block.querySelector(".verse-text-wrap");
  if (!textWrap) return;
  const existingBadge = textWrap.querySelector(".verse-note-badge");
  const hasAnyNote = !!(v.note && v.note.trim()) || !!(personalText || "").trim();
  if (hasAnyNote && !existingBadge) {
    const badge = document.createElement("span");
    badge.className = "verse-note-badge";
    badge.title = "Ada catatan pada ayat ini — tekan dua kali nomor ayat untuk membaca";
    badge.textContent = "📝";
    textWrap.appendChild(badge);
  } else if (!hasAnyNote && existingBadge) {
    existingBadge.remove();
  }
}

// Membuat SATU baris tombol "📋 Salin Ayat" / "📋 Salin Catatan" (kalau ada
// catatan Alkitab DAN/ATAU catatan pribadi) / "📚 Kumpulan" -- dipakai DUA
// KALI oleh buildInlineNoteCardEl() (sekali di atas panel, sekali di
// bawah), supaya kode tombolnya tidak dobel-tulis. Setiap panggilan
// membuat elemen <button> BARU (elemen DOM tidak bisa dipasang di dua
// tempat sekaligus).
//
// PERBAIKAN: sebelumnya tombol ini HANYA menyalin catatan Alkitab/admin
// (v.note) dan bahkan TIDAK MUNCUL SAMA SEKALI kalau ayat itu cuma punya
// catatan PRIBADI (tulisan sendiri) tanpa catatan Alkitab -- padahal
// justru catatan pribadi itulah yang paling sering ingin disalin.
// Sekarang tombolnya muncul kalau SALAH SATU (atau keduanya) ada, dan
// menyalin KEDUANYA sekaligus (diberi label masing-masing) kalau memang
// keduanya terisi.
function buildNoteQuickActionsRow(v, refLabel, hasAdminNote, liveDraftEl, sourceVerses) {
  const row = document.createElement("div");
  row.className = "inline-note-actions";

  const copyVerseBtn = document.createElement("button");
  copyVerseBtn.type = "button";
  copyVerseBtn.className = "chip-btn small";
  copyVerseBtn.textContent = "📋 Salin Ayat";
  copyVerseBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    copyTextWithFeedback(`${refLabel}\n${v.text}`, copyVerseBtn);
  });
  row.appendChild(copyVerseBtn);

  // PERBAIKAN: dulu tombol "Salin Catatan" HANYA dibuat kalau SUDAH ADA
  // catatan admin atau catatan pribadi YANG SUDAH TERSIMPAN saat panel ini
  // pertama kali dibangun -- jadi kalau ayatnya belum punya catatan sama
  // sekali, tombolnya TIDAK PERNAH muncul, walau pengguna lalu mengetik
  // catatan baru di kotak di bawahnya (baru muncul kalau panel ditutup lalu
  // dibuka lagi dari awal). Sekarang tombolnya SELALU dibuat, tapi
  // tampil/sembunyinya diperbarui langsung (live) lewat
  // refreshCopyNoteVisibility() setiap kali kotak catatan pribadi diketik --
  // lihat pemanggilannya di buildInlineNoteCardEl().
  const copyNoteBtn = document.createElement("button");
  copyNoteBtn.type = "button";
  copyNoteBtn.className = "chip-btn small";
  copyNoteBtn.textContent = "📋 Salin Catatan";
  const currentDraftText = () => (liveDraftEl
    ? (liveDraftEl.value || "").trim()
    : (getPersonalNote(currentUser, v.id) || "").trim());
  const refreshCopyNoteVisibility = () => {
    copyNoteBtn.hidden = !(hasAdminNote || currentDraftText());
  };
  refreshCopyNoteVisibility();
  copyNoteBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    const parts = [refLabel];
    if (hasAdminNote) parts.push(`— Catatan Alkitab:\n${noteHtmlToPlainText(v.note)}`);
    // Kalau tombol ini punya akses ke kotak tulis LANGSUNG (liveDraftEl --
    // dipakai khusus untuk baris tombol BAWAH, yang memang bersebelahan
    // dengan kotak catatan pribadi), pakai isi kotak itu APA ADANYA saat
    // ini juga -- termasuk tulisan yang BELUM ditekan "Simpan Catatan"
    // sekalipun -- supaya tidak perlu simpan dulu baru bisa disalin.
    // Kalau tidak ada (baris tombol ATAS), pakai catatan pribadi yang
    // SUDAH tersimpan.
    const latestPersonal = currentDraftText();
    if (latestPersonal) parts.push(`— Catatan Pribadi Anda:\n${latestPersonal}`);
    copyTextWithFeedback(parts.join("\n"), copyNoteBtn);
  });
  row.appendChild(copyNoteBtn);
  // Diekspos supaya pemanggil (buildInlineNoteCardEl) bisa memperbarui
  // tampil/sembunyi tombol ini setiap kali kotak catatan diketik.
  row.refreshCopyNoteVisibility = refreshCopyNoteVisibility;

  const addCollBtn = document.createElement("button");
  addCollBtn.type = "button";
  addCollBtn.className = "chip-btn small";
  addCollBtn.textContent = "📚 Kumpulan";
  addCollBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    handleAddToCollection(v);
  });
  row.appendChild(addCollBtn);

  // BARU (6 Sep 2026, permintaan operator) -- "▶️ Baca dari sini": tombol
  // pembacaan suara (Google Voice) TTS tidak lagi cuma bisa mulai dari
  // ayat 1 pasal ini (itu tetap jadi PERILAKU BAWAAN tombol ▶️/⏸️ di
  // kepala halaman, TIDAK diubah -- lihat playTTS() di bawah) -- di sini,
  // per-ayat, ada jalan PINTAS untuk mulai membaca dari ayat INI sampai
  // akhir pasal, memakai bahasa/kolom PERSIS tempat ayat ini berasal
  // (`sourceVerses`, lihat catatan panjang di buildVerseBlock()) -- jadi
  // kalau ditekan di kolom Mandarin misalnya, yang dibacakan bahasa
  // Mandarin, bukan bahasa utama. Kalau ttsSupported false (browser tidak
  // dukung), tombol tetap dibuat tapi disembunyikan (bukan dihapus)
  // supaya konsisten dengan tombol lain yang sudah ada.
  if (typeof ttsSupported !== "undefined" && ttsSupported) {
    const readFromBtn = document.createElement("button");
    readFromBtn.type = "button";
    readFromBtn.className = "chip-btn small";
    readFromBtn.textContent = "▶️ Baca dari sini";
    readFromBtn.title = "Mulai bacakan suara dari ayat ini sampai akhir pasal (bahasa sesuai kolom ini)";
    readFromBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      if (typeof playTTSFromVerse === "function") {
        playTTSFromVerse(sourceVerses || (typeof currentChapterVerses !== "undefined" ? currentChapterVerses : []), v.verse);
      }
    });
    row.appendChild(readFromBtn);
  }

  // BARU (15 Sep 2026, permintaan operator "jump langsung ke bagian yang
  // dibaca, tergantung mulai dari baca mana") -- "🎧 Dengar dari sini":
  // BEDA dari "▶️ Baca dari sini" di atas (itu TTS suara komputer,
  // membaca TEKS ayat) -- tombol ini membuka VOICE NOTE/YouTube
  // SUNGGUHAN (rekaman manusia dari sheet Bacaan Bersuara, kalau ada)
  // yang mencakup ayat ini, lalu gulir halaman ke situ & langsung
  // memutar -- lihat scrollToMediaSegmentForVerse() (js/media.js).
  // Hanya ditampilkan kalau blok "readerMediaSlot" di atas pasal
  // memang sudah terisi (pasal ini punya voice note) -- kalau pasal
  // ini tidak ada voice note-nya sama sekali, tombol tidak usah
  // ditampilkan daripada menekan tombol tapi tidak terjadi apa-apa.
  const readerMediaSlotEl = typeof el === "function" ? el("readerMediaSlot") : null;
  if (readerMediaSlotEl && !readerMediaSlotEl.hidden && readerMediaSlotEl.querySelector(".inline-media-segment")) {
    const listenFromBtn = document.createElement("button");
    listenFromBtn.type = "button";
    listenFromBtn.className = "chip-btn small";
    listenFromBtn.textContent = "🎧 Dengar dari sini";
    listenFromBtn.title = "Buka & putar voice note/YouTube yang mencakup ayat ini (kalau pasal ini punya lebih dari 1 bagian, langsung lompat ke bagian yang tepat)";
    listenFromBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      if (typeof scrollToMediaSegmentForVerse === "function") {
        scrollToMediaSegmentForVerse(readerMediaSlotEl, v.chapter, v.verse);
      }
    });
    row.appendChild(listenFromBtn);
  }

  return row;
}


// Membangun panel catatan SEBARIS untuk satu ayat (catatan dari sheet/admin
// kalau ada, + kotak catatan pribadi + tombol aksi) -- ditaruh sebagai anak
// TERAKHIR di dalam blok ayat itu sendiri, jadi lebarnya otomatis SAMA
// PERSIS dengan lebar teks ayat (tidak perlu diatur lebar terpisah lagi).
function buildInlineNoteCardEl(v, block, sourceVerses) {
  const wrap = document.createElement("div");
  wrap.className = "verse-inline-note";
  wrap.hidden = true;

  const hasAdminNote = !!(v.note && v.note.trim());
  const book = BOOKS.find((b) => b.num === v.bookNumber);
  const displayName = v.bookName || (book ? book.name : "");
  const refLabel = `${displayName} ${v.chapter}:${v.verse}`;

  // Kotak catatan pribadi DIBUAT DULUAN di sini (elemennya saja, belum
  // ditempel ke DOM -- baru ditempel di bawah, di posisi tampilnya yang
  // benar) supaya baris tombol ATAS (topActions, ditempel duluan) BISA
  // ikut membaca isinya secara langsung (live) juga -- persis seperti
  // baris tombol BAWAH -- bukan cuma catatan yang SUDAH tersimpan.
  const textarea = document.createElement("textarea");
  textarea.className = "inline-note-textarea";
  textarea.rows = 3;
  textarea.placeholder = "Tulis renungan atau catatan pribadi Anda untuk ayat ini…";
  textarea.value = getPersonalNote(currentUser, v.id);
  textarea.addEventListener("click", (e) => e.stopPropagation());

  // Tombol "Salin Ayat" / "Salin Catatan" / "Kumpulan" DIULANG di ATAS
  // panel (sebelum catatan admin & kotak catatan pribadi yang bisa
  // panjang), supaya tidak perlu gulir ke paling bawah dulu hanya untuk
  // menyalin ayat/catatan atau memasukkannya ke Kumpulan Ayat. Tombol
  // "💾 Simpan Catatan" TETAP hanya di bawah (dekat kotak catatan
  // pribadinya) karena aksi itu memang terikat ke kotak tulis di bawah.
  const topActions = buildNoteQuickActionsRow(v, refLabel, hasAdminNote, textarea, sourceVerses);
  topActions.classList.add("inline-note-actions-top");
  wrap.appendChild(topActions);

  if (hasAdminNote) {
    const adminWrap = document.createElement("div");
    adminWrap.className = "inline-note-admin";
    const label = document.createElement("div");
    label.className = "note-modal-label";
    label.textContent = "📝 Catatan pada ayat ini";
    adminWrap.appendChild(label);
    // BARU (22 Nov 2026) -- 📝 usulkan perbaikan catatan kaki (semua pengguna login; disetujui administrator, js/bible-edit.js)
    if (typeof BibleEdit !== "undefined" && BibleEdit.canRequestNote && BibleEdit.canRequestNote(v)) {
      const fixBtn = document.createElement("button");
      fixBtn.type = "button";
      fixBtn.className = "chip-btn small inline-note-fix-btn";
      fixBtn.textContent = "📝 Usulkan perbaikan catatan";
      fixBtn.title = "Catatan ini keliru? Kirim usulan perbaikan ke administrator";
      fixBtn.addEventListener("click", (e) => { e.stopPropagation(); BibleEdit.openNoteRequest(v); });
      label.appendChild(document.createTextNode(" "));
      label.appendChild(fixBtn);
    }
    const adminText = document.createElement("div");
    adminText.className = "note-modal-admin-text";
    // buildFootnoteEntriesHtml() (js/footnotes.js) membungkus tiap entri
    // nomor/huruf dalam <div class="footnote-entry" data-fn-num/letter>
    // supaya tanda "1a" dkk. di teks ayat bisa MELOMPAT & MENYOROT bagian
    // ini langsung, tanpa perlu kotak ringkasan terpisah yang isinya dobel.
    adminText.innerHTML = typeof buildFootnoteEntriesHtml === "function"
      ? buildFootnoteEntriesHtml(v.note, v.bookNumber, v.chapter)
      : linkifyOsisReferences(sanitizeNoteHtml(v.note), v.bookNumber, v.chapter);
    adminText.addEventListener("click", (e) => {
      const btn = e.target.closest(".note-verse-ref");
      if (!btn) return;
      e.stopPropagation();
      toggleInlineVerseRefPreview(btn, v.lang);
    });
    adminWrap.appendChild(adminText);
    wrap.appendChild(adminWrap);
  }

  const personalLabel = document.createElement("div");
  personalLabel.className = "note-modal-label inline-note-personal-label";
  personalLabel.textContent = "🖊️ Catatan pribadi Anda";
  wrap.appendChild(personalLabel);

  // BARU (7 Sep 2026, permintaan operator) -- "📖 + Rujukan Pelajaran
  // Hayat": menyisipkan TEKS RUJUKAN (nama kitab + nomor pesan + link
  // asli bibleread.online) ke DALAM catatan pribadi ini -- BUKAN
  // menyalin isi Pelajaran Hayat itu sendiri (lihat catatan panjang di
  // openInsertLifeStudyRefDialog(), js/lifestudy.js, soal batas ini).
  // Warna pastel highlight ayat sudah ada fiturnya sendiri (ketuk nomor
  // ayat di sebelah kiri), dipakai BERSAMAAN dengan catatan ini kalau
  // mau menandai "ayat ini terkait Pelajaran Hayat itu".
  if (typeof openInsertLifeStudyRefDialog === "function") {
    const insertRefBtn = document.createElement("button");
    insertRefBtn.type = "button";
    insertRefBtn.className = "chip-btn small inline-note-lifestudy-btn";
    insertRefBtn.textContent = "📖 + Rujukan Pelajaran Hayat";
    insertRefBtn.title = "Sisipkan rujukan (nama kitab + nomor pesan + link) ke Pelajaran Hayat, ke dalam catatan pribadi ini";
    insertRefBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      openInsertLifeStudyRefDialog(v.bookNumber, (refText) => {
        textarea.value = (textarea.value.trim() ? textarea.value.trim() + "\n\n" : "") + refText;
        textarea.focus();
      });
    });
    wrap.appendChild(insertRefBtn);
  }

  wrap.appendChild(textarea);

  const actions = document.createElement("div");
  actions.className = "inline-note-actions";

  const savedHint = document.createElement("span");
  savedHint.className = "note-modal-hint";
  savedHint.textContent = "Tersimpan ✓";
  savedHint.hidden = true;

  const saveBtn = document.createElement("button");
  saveBtn.type = "button";
  saveBtn.className = "chip-btn small primary";
  saveBtn.textContent = "💾 Simpan Catatan";
  saveBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    setPersonalNote(currentUser, v.id, textarea.value);
    updateVerseNoteBadge(v, block, textarea.value);
    savedHint.hidden = false;
    setTimeout(() => { savedHint.hidden = true; }, 2000);
  });
  actions.appendChild(saveBtn);

  const bottomQuickActions = buildNoteQuickActionsRow(v, refLabel, hasAdminNote, textarea, sourceVerses);
  // Digabung ke baris "actions" yang sama (bukan <div> terpisah) supaya
  // tata letak bawah tetap seperti sebelumnya: Simpan Catatan lalu tombol
  // salin/kumpulan sebaris.
  Array.from(bottomQuickActions.children).forEach((btn) => actions.appendChild(btn));
  actions.appendChild(savedHint);

  wrap.appendChild(actions);

  // PERBAIKAN "Salin Catatan" separuh jalan: setiap kali kotak catatan
  // pribadi diketik (BELUM tentu sudah ditekan "Simpan Catatan"), tombol
  // "📋 Salin Catatan" di baris ATAS *dan* BAWAH langsung dimunculkan/
  // disembunyikan sesuai ada-tidaknya isi -- tidak perlu simpan dulu atau
  // tutup-buka panel dulu supaya tombolnya muncul.
  textarea.addEventListener("input", () => {
    topActions.refreshCopyNoteVisibility();
    bottomQuickActions.refreshCopyNoteVisibility();
  });

  return wrap;
}


// Buka/tutup panel catatan sebaris milik satu ayat. Panel ayat LAIN yang
// mungkin sedang terbuka TIDAK ikut ditutup otomatis -- boleh lebih dari
// satu terbuka sekaligus, sesuai ayat mana saja yang ditekan dua kali.
function toggleInlineNote(block) {
  const panel = block.querySelector(".verse-inline-note");
  if (!panel) return;
  panel.hidden = !panel.hidden;
  block.classList.toggle("note-open", !panel.hidden);
  if (!panel.hidden) {
    panel.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }
}

// ============================================================
//  POPUP MELAYANG: PILIH WARNA HIGHLIGHT AYAT
// ============================================================
//  Muncul di dekat nomor ayat begitu nomornya ditekan sekali. Berisi
//  3 lingkaran warna pastel (kuning/hijau/biru) + satu tombol hapus.
//  Highlight berlaku untuk SATU AYAT PENUH (seluruh blok ayat berubah
//  warna latar), bukan sebagian teks yang diseleksi.
// ============================================================
let activeHighlightPopup = null;

function closeHighlightPopup() {
  if (!activeHighlightPopup) return;
  activeHighlightPopup.remove();
  activeHighlightPopup = null;
  document.removeEventListener("click", onDocClickCloseHighlightPopup, true);
  window.removeEventListener("scroll", closeHighlightPopup, true);
  window.removeEventListener("resize", closeHighlightPopup, true);
}

function onDocClickCloseHighlightPopup(e) {
  if (activeHighlightPopup && !activeHighlightPopup.contains(e.target)) closeHighlightPopup();
}

// Menerapkan (atau menghapus, kalau color = null) warna highlight ke
// blok ayat + menyimpannya secara lokal lewat js/highlights.js.
const HIGHLIGHT_COLORS = [
  { key: "yellow", label: "Kuning" },
  { key: "green", label: "Hijau" },
  { key: "blue", label: "Biru" },
  { key: "pink", label: "Pink" },
  { key: "purple", label: "Ungu" },
  { key: "orange", label: "Oranye" },
  { key: "teal", label: "Tosca" },
  { key: "coral", label: "Salem" },
  { key: "gray", label: "Abu-abu" },
  { key: "cream", label: "Krem" },
];

function applyVerseHighlight(block, v, color) {
  HIGHLIGHT_COLORS.forEach((c) => block.classList.remove("hl-" + c.key));
  if (color) block.classList.add("hl-" + color);
  setVerseHighlight(currentUser, v.id, color);
}

function openHighlightPopup(anchorEl, block, v) {
  closeHighlightPopup();

  const popup = document.createElement("div");
  popup.className = "verse-highlight-popup";
  popup.setAttribute("role", "menu");
  popup.setAttribute("aria-label", "Pilih warna highlight ayat " + v.verse);

  const current = getVerseHighlight(currentUser, v.id);

  HIGHLIGHT_COLORS.forEach((c) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "hl-swatch hl-swatch-" + c.key + (current === c.key ? " hl-swatch-active" : "");
    btn.title = "Highlight " + c.label;
    btn.setAttribute("aria-label", "Highlight warna " + c.label);
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      applyVerseHighlight(block, v, c.key);
      closeHighlightPopup();
    });
    popup.appendChild(btn);
  });

  const clearBtn = document.createElement("button");
  clearBtn.type = "button";
  clearBtn.className = "hl-swatch hl-swatch-clear";
  clearBtn.title = "Hapus highlight ayat ini";
  clearBtn.setAttribute("aria-label", "Hapus highlight ayat ini");
  clearBtn.textContent = "✕";
  clearBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    applyVerseHighlight(block, v, null);
    closeHighlightPopup();
  });
  popup.appendChild(clearBtn);

  document.body.appendChild(popup);

  // Posisikan tepat di bawah nomor ayat yang ditekan, jaga supaya tidak
  // keluar dari tepi kanan layar.
  const r = anchorEl.getBoundingClientRect();
  const top = r.bottom + window.scrollY + 6;
  let left = r.left + window.scrollX;
  const maxLeft = window.scrollX + document.documentElement.clientWidth - popup.offsetWidth - 12;
  if (left > maxLeft) left = Math.max(8, maxLeft);
  popup.style.top = top + "px";
  popup.style.left = left + "px";

  activeHighlightPopup = popup;
  // Ditunda satu tick supaya klik yang baru saja membuka popup ini tidak
  // langsung dianggap "klik di luar popup" dan menutupnya lagi.
  setTimeout(() => {
    document.addEventListener("click", onDocClickCloseHighlightPopup, true);
    window.addEventListener("scroll", closeHighlightPopup, true);
    window.addEventListener("resize", closeHighlightPopup, true);
  }, 0);
}

// Membuat satu blok ayat (nomor, teks, badge catatan, tombol salin) —
// dipakai baik untuk tampilan satu kolom (biasa) maupun tampilan
// beberapa-kolom-berdampingan (lihat renderColumnsView).
// BARU (6 Sep 2026, permintaan operator) -- parameter ke-4 `sourceVerses`
// (opsional): array SATU BAHASA/KOLOM tempat ayat `v` ini berasal --
// diteruskan ke buildInlineNoteCardEl() -> buildNoteQuickActionsRow() supaya
// tombol BARU "▶️ Baca dari sini" tahu PERSIS mulai dari mana & bahasa/
// kolom yang MANA yang harus dibacakan (lihat playTTSFromVerse() di bawah).
// Kalau tidak diisi (dipanggil dari kode lama yang belum diperbarui),
// otomatis jatuh ke `currentChapterVerses` (perilaku lama, bahasa utama).
// BARU (15 Sep 2026, permintaan operator "saat voice note diputar, ada
// tombol jump ke ayat sesuai yang ditulis di voice note itu") --
// kebalikan dari scrollToMediaSegmentForVerse() (js/media.js, ayat ->
// voice note): ini voice note -> ayat. Mencari tombol nomor ayat
// (".verse-num-btn", lihat buildVerseBlock() di bawah) yang teksnya
// PERSIS sama dengan nomor ayat yang dicari, lalu menggulir ke blok
// ayat (".verse-block") terdekat & memberi kedipan penanda sebentar.
// TIDAK memakai `chapter` sama sekali (dibiarkan sebagai parameter utk
// jaga-jaga/kejelasan pemanggil) -- karena halaman baca cuma pernah
// menampilkan SATU pasal dalam satu waktu, jadi nomor ayat saja sudah
// pasti unik di halaman ini. Kalau tampilan sedang multi-kolom (mis.
// Indonesia + Mandarin berdampingan), SEMUA kolom yang punya ayat itu
// dilompati sekaligus (bukan cuma kolom pertama) supaya konsisten
// dgn ayat mana pun yang sedang dilihat operator.
function scrollToVerseInReader_(chapter, verseNum) {
  const btns = Array.from(document.querySelectorAll(".verse-num-btn, .verse-num[data-verse-num]")).filter(
    (b) => b.textContent.trim() === String(verseNum)
  );
  if (!btns.length) return false;
  const blocks = btns.map((b) => b.closest(".verse-block")).filter(Boolean);
  if (!blocks.length) return false;
  blocks[0].scrollIntoView({ behavior: "smooth", block: "center" });
  blocks.forEach((block) => {
    block.classList.add("verse-block-flash");
    setTimeout(() => block.classList.remove("verse-block-flash"), 1600);
  });
  return true;
}

function buildVerseBlock(v, idx, fallbackBookName, sourceVerses) {
  const block = document.createElement("div");
  block.className = "verse-block";
  block.id = "v-" + v.id;
  block.dataset.verse = String(v.verse); // dipakai penanda pembacaan suara untuk mencari blok ayat (mis. mode Nempel)
  block.style.animationDelay = Math.min(idx * 35, 700) + "ms";
  if (highlightVerse && v.verse === highlightVerse) block.classList.add("highlight");

  // Nomor ayat sekarang TOMBOL sungguhan (bukan cuma teks):
  //  - SEKALI tekan  -> buka popup melayang untuk memilih warna highlight
  //    ayat ini (lihat openHighlightPopup() di bawah).
  //  - DUA KALI tekan -> buka/tutup catatan ayat ini (perilaku lama).
  // Klik pertama sengaja ditunda sebentar (lihat verseNumClickTimer) supaya
  // bisa dibedakan dari klik kedua pada gestur tekan-dua-kali.
  const num = document.createElement("button");
  num.type = "button";
  num.className = "verse-num verse-num-btn";
  num.textContent = v.verse;
  num.title = "Tekan sekali untuk warna highlight, dua kali untuk catatan";
  num.setAttribute("aria-label", "Ayat " + v.verse + " — tekan sekali untuk highlight, dua kali untuk catatan");
  let verseNumClickTimer = null;
  num.addEventListener("click", (e) => {
    e.stopPropagation();
    // MODE TAMU -- highlight warna & catatan per-ayat perlu login (data
    // pribadi per pengguna), jadi nomor ayat untuk tamu HANYA jadi
    // penanda, tidak membuka popup highlight sama sekali.
    if (typeof Guest !== "undefined" && Guest.isGuest()) {
      Guest.showFeatureLocked("Highlight & Catatan Ayat");
      return;
    }
    if (verseNumClickTimer) {
      // Ini klik kedua dari gestur tekan-dua-kali -- biarkan dblclick yang menangani.
      clearTimeout(verseNumClickTimer);
      verseNumClickTimer = null;
      return;
    }
    verseNumClickTimer = setTimeout(() => {
      verseNumClickTimer = null;
      // BARU (21 Sep 2026) -- 🖍️ Penanda berkategori (js/annotations.js)
      // menggantikan popup 10 warna lama; popup lama tetap jadi cadangan.
      if (typeof Anno !== "undefined") Anno.openVersePopup(num, block, v);
      else openHighlightPopup(num, block, v);
    }, 260);
  });
  num.addEventListener("dblclick", (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (typeof Guest !== "undefined" && Guest.isGuest()) return; // sudah ditangani di listener "click" di atas
    if (verseNumClickTimer) {
      clearTimeout(verseNumClickTimer);
      verseNumClickTimer = null;
    }
    closeHighlightPopup();
    toggleInlineNote(block);
  });

  // Highlight warna pastel yang tersimpan (kalau ada) langsung dipasang
  // ke seluruh blok ayat ini saat dirender.
  // (BARU 21 Sep 2026) Kalau modul Penanda (js/annotations.js) aktif, warna
  // ayat digambar olehnya (highlight lama sudah dipindahkan jadi kategori).
  const savedHighlight = (typeof Anno !== "undefined") ? null : getVerseHighlight(currentUser, v.id);
  if (savedHighlight) block.classList.add("hl-" + savedHighlight);

  const textWrap = document.createElement("div");
  textWrap.className = "verse-text-wrap";
  // v.markedText (kalau ada -- lihat js/footnotes.js) menyimpan tanda
  // catatan kaki ("1a", "2", "3b" dst) sebagai elemen <sup> yang bisa
  // ditekan. Bahasa yang tidak punya tanda ini (markedText kosong/tanpa
  // penanda) tampil PERSIS seperti sebelumnya (teks polos v.text).
  // v69 -- ayat KJV yang punya nomor Strong ({H430}) ditampilkan dengan nomornya
  // (superskrip berwarna, bisa ditekan untuk mencari). Bisa dimatikan di menu ⋮.
  if (v.strongText && typeof renderVerseTextWithStrong === "function" && typeof strongEnabled_ === "function" && strongEnabled_()) {
    renderVerseTextWithStrong(textWrap, v.strongText);
    textWrap.addEventListener("click", (e) => {
      const sup = e.target.closest && e.target.closest(".strong-tag");
      if (!sup) return;
      e.stopPropagation();
      searchStrongNumber_(sup.dataset.strong);
    });
  } else if (typeof renderVerseTextWithFootnotes === "function" && (v.markedText || v.text) && (v.markedText || "").indexOf("\u0001") === -1
    && typeof recoverPlainFootnoteMarks === "function" && v.note && recoverPlainFootnoteMarks(v.markedText || v.text, v.note).indexOf("\u0001") !== -1) {
    // book178: tanda catatan kaki yang tersimpan polos ("1Now ... anames") dipulihkan lewat kolom Note.
    renderVerseTextWithFootnotes(textWrap, recoverPlainFootnoteMarks(v.markedText || v.text, v.note));
  } else if (typeof renderVerseTextWithFootnotes === "function" && v.markedText) {
    renderVerseTextWithFootnotes(textWrap, v.markedText);
  } else {
    textWrap.textContent = v.text;
  }

  const hasAdminNote = !!(v.note && v.note.trim());
  const hasPersonalNote = !!getPersonalNote(currentUser, v.id);
  if (hasAdminNote || hasPersonalNote) {
    const badge = document.createElement("span");
    badge.className = "verse-note-badge";
    badge.title = "Ada catatan pada ayat ini — tekan dua kali nomor ayat untuk membaca";
    badge.textContent = "📝";
    textWrap.appendChild(badge);
  }

  const copyBtn = document.createElement("button");
  copyBtn.type = "button";
  copyBtn.className = "verse-copy-btn";
  copyBtn.title = "Salin ayat (kitab, pasal:ayat, teks)";
  copyBtn.setAttribute("aria-label", "Salin ayat");
  copyBtn.textContent = "📋";
  copyBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    const bookLabel = v.bookName || fallbackBookName;
    const refText = `${bookLabel} ${v.chapter}:${v.verse}\n${v.text}`;
    copyTextWithFeedback(refText, copyBtn);
  });

  // BARU (7 Sep 2026, permintaan operator) -- "📚" Kumpulan Ayat SEKARANG
  // langsung jadi tombol di baris utama ayat (sejajar dengan tombol
  // "📋" salin), TIDAK perlu lagi buka panel catatan dulu (tekan-dua-kali
  // nomor ayat) baru ketemu tombolnya -- berlaku SAMA di semua kolom
  // bahasa (Indonesia/Inggris/Mandarin dst), termasuk kolom "panes"
  // (lihat renderColumnsIndependentPanes()) supaya sistem "nomor, isi
  // ayat, tombol copy, tombol kumpulan ayat" konsisten di mana pun ayat
  // ini dirender. Tombol lama "📚 Kumpulan" di dalam panel catatan
  // (lihat baris berisi addCollBtn di atas) TETAP ada, tidak dihapus --
  // supaya alur lama yang sudah biasa dipakai tidak tiba-tiba hilang.
  const collBtn = document.createElement("button");
  collBtn.type = "button";
  collBtn.className = "verse-coll-btn";
  collBtn.title = "Simpan ayat ini ke Kumpulan Ayat";
  collBtn.setAttribute("aria-label", "Simpan ayat ini ke Kumpulan Ayat");
  collBtn.textContent = "📚";
  collBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    if (typeof Guest !== "undefined" && Guest.isGuest()) {
      Guest.showFeatureLocked("Kumpulan Ayat");
      return;
    }
    handleAddToCollection(v);
  });

  // BARU (17 Okt 2026, book172, permintaan operator) -- "▶️" Baca dari sini LANGSUNG di baris ikon
  // ayat (sejajar 📋 📚), tidak perlu buka panel catatan dulu. Google Voice membaca dari ayat ini
  // sampai akhir pasal, memakai bahasa/kolom tempat ayat ini berasal (sourceVerses).
  let readBtn = null;
  if (typeof ttsSupported !== "undefined" && ttsSupported) {
    readBtn = document.createElement("button");
    readBtn.type = "button";
    readBtn.className = "verse-read-btn";
    readBtn.title = "Baca dari ayat ini (Google Voice)";
    readBtn.setAttribute("aria-label", "Baca dari ayat " + v.verse);
    readBtn.textContent = "▶️";
    readBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      const src = sourceVerses || (typeof currentChapterVerses !== "undefined" ? currentChapterVerses : []);
      playTTSFromVerse(src, v.verse);
    });
  }

  // Tombol "kirim ke Layar 2" -- ada di DOM untuk setiap ayat, tapi hanya
  // TERLIHAT saat Mode Presentasi 2 Layar aktif (lihat body.present-mode-on
  // di css/style.css & js/presentation.js). Tidak tampil untuk Mode Tamu
  // (menu Mode Presentasi sendiri disembunyikan untuk tamu).
  const presentBtn = document.createElement("button");
  presentBtn.type = "button";
  presentBtn.className = "verse-present-btn";
  presentBtn.title = "Tampilkan ayat ini di Layar 2";
  presentBtn.setAttribute("aria-label", "Tampilkan ayat ini di Layar 2");
  presentBtn.textContent = "📤";
  presentBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    const bookLabel = v.bookName || fallbackBookName;
    if (typeof Presentation !== "undefined") Presentation.sendVerse(v, bookLabel);
  });

  block.appendChild(num);
  block.appendChild(textWrap);
  block.appendChild(copyBtn);
  block.appendChild(collBtn);
  if (readBtn) block.appendChild(readBtn);
  block.appendChild(presentBtn);
  // BARU (21 Sep 2026) -- tombol ✏️ Edit Ayat, hanya untuk administrator (js/bible-edit.js)
  if (typeof BibleEdit !== "undefined") BibleEdit.decorateBlock(block, v, textWrap);
  const notePanel = buildInlineNoteCardEl(v, block, sourceVerses);
  block.appendChild(notePanel);
  if (typeof setupFootnoteMarkerHandlers === "function") {
    setupFootnoteMarkerHandlers(textWrap, v, block, notePanel);
  }

  // Kalau ayat ini sedang di-highlight (mis. datang dari menu "Catatan
  // Saya" atau hasil pencarian CATATAN) DAN memang punya catatan, langsung
  // buka panel catatannya supaya tidak perlu tekan dua kali lagi. HANYA
  // kalau highlightVerseOpenNote true -- untuk navigasi biasa (pencarian
  // AYAT, strip lompat ayat) sengaja TIDAK dibuka otomatis, supaya
  // pembaca tidak bingung tiba-tiba muncul kotak catatan padahal cuma
  // mau membaca ayatnya.
  if (highlightVerse && v.verse === highlightVerse && highlightVerseOpenNote && (hasAdminNote || hasPersonalNote)) {
    notePanel.hidden = false;
    block.classList.add("note-open");
  }

  return block;
}

// Label bahasa untuk judul kolom (mis. "Indonesia (Recovery)"), dipakai di
// tampilan kolom paralel.
function langLabelFor(code) {
  const found = (CONFIG.LANGUAGES || []).find((l) => l.code === code);
  return found ? found.label : code;
}

// Tampilan kolom tunggal (perilaku lama / default).
function renderSingleColumn(wrap, verses, displayName, bookNum, chapter) {
  wrap.classList.remove("reader-columns", "reader-columns-panes", "reader-columns-stacked", "reader-columns-grid", "reader-columns-ruby");
  wrap.removeAttribute("data-cols");
  wrap.innerHTML = "";
  verses.forEach((v, idx) => wrap.appendChild(buildVerseBlock(v, idx, displayName, verses)));
  insertOutlineHeaders(wrap, bookNum, chapter, verses);
}

// ------------------------------------------------------------
//  Menyisipkan judul "Garis Besar" berjenjang (level 1 = besar, 2 =
//  sedang, 3 = kecil, dst) TEPAT SEBELUM blok ayat pertama dari
//  rentangnya, mis. sebelum Kejadian 1:1:
//    Tentang Penciptaan (Kejadian 1:1-1:20)
//    Cerita awal penciptaan (Kejadian 1:1-1:3)
//  lalu baru teks ayat 1:1 -- level besar ditulis lebih dulu (di
//  atas), level kecil di bawahnya, tepat seperti contoh yang diminta.
//  Dikerjakan ASYNC (data outline dari cache/server) supaya ayat tetap
//  tampil instan; judul menyusul begitu siap. Dibatalkan otomatis kalau
//  pasal sudah berpindah lagi sebelum selesai (lihat token).
// ------------------------------------------------------------
async function insertOutlineHeaders(wrap, bookNum, chapter, verses) {
  if (!bookNum || !chapter || typeof getOutlineForBook !== "function") return;
  const token = (insertOutlineHeaders._token = (insertOutlineHeaders._token || 0) + 1);
  const all = await getOutlineForBook(bookNum, currentLang).catch(() => []);
  if (insertOutlineHeaders._token !== token || !all.length || !wrap.isConnected) return;
  const book = BOOKS.find((b) => b.num === bookNum);
  const bookName = book ? book.name : "";
  verses.forEach((v) => {
    const entries = all
      .filter((e) => e.chapterStart === chapter && e.verseStart === v.verse)
      .sort((a, b) => a.level - b.level);
    if (!entries.length) return;
    const verseBlock = document.getElementById("v-" + v.id);
    if (!verseBlock || verseBlock.parentNode !== wrap) return;
    entries.forEach((entry) => {
      const h = document.createElement("div");
      h.className = "outline-heading level-" + entry.level;
      h.innerHTML = `${escapeHtml(entry.ringkasan)} <span class="outline-heading-ref">(${outlineRangeLabel(bookName, entry)})</span>`;
      wrap.insertBefore(h, verseBlock);
    });
  });
  if (typeof reapplyVerseJump_ === "function") reapplyVerseJump_(); // judul baru menggeser tata letak -> posisi ayat tujuan dikoreksi
}

// BARU (v55, 15 Okt 2026, permintaan operator) -- tiap kolom bisa berisi
// "Ayat" (bawaan) atau "Notes" (catatan ayat itu, di bahasa kolom itu).
// Contoh: Kolom 1 = Indonesia/Ayat, Kolom 2 = Inggris/Notes -> ayat
// Indonesia di kiri, notes Inggris di kanan; atau Kolom 1 = Mandarin/Ayat,
// Kolom 2 = Indonesia/Notes. Datanya sudah ada (tiap bahasa punya ayat +
// notes sendiri, v.note), jadi ini cuma soal TAMPILAN. Tetap sejajar per
// nomor ayat di ketiga arah (Sejajar/Bebas+Sync/Atas-bawah).
function columnKindOf_(col) { return col && col.kind === "note" ? "note" : "verse"; }
function columnHeadLabel_(col) {
  if (!col || !col.lang) return "— pilih bahasa —";
  return langLabelFor(col.lang) + (columnKindOf_(col) === "note" ? " — 📝 Notes" : "") + (verseIndex[col.lang] ? "" : " — belum diunduh");
}
function buildColumnBlock_(col, v, idx, displayName) {
  return columnKindOf_(col) === "note"
    ? buildNoteColumnBlock(v, idx, displayName)
    : buildVerseBlock(v, idx, displayName, col.verses);
}
// Blok Notes 1 ayat: nomor ayat (penanda sejajar) + isi catatan admin
// (footnote berformat, nomor/huruf bisa ditekan seperti biasa) + catatan
// pribadi pengguna kalau ada. Ayat tanpa notes tampil abu-abu "tidak ada".
function buildNoteColumnBlock(v, idx, displayName) {
  const block = document.createElement("div");
  block.className = "verse-block verse-note-block";
  block.id = "n-" + v.id;
  block.style.animationDelay = Math.min(idx * 35, 700) + "ms";
  if (highlightVerse && v.verse === highlightVerse) block.classList.add("highlight");

  const num = document.createElement("span");
  num.className = "verse-num";
  num.dataset.verseNum = String(v.verse);
  num.textContent = v.verse;
  block.appendChild(num);

  const body = document.createElement("div");
  body.className = "verse-note-col-body";
  const hasAdminNote = !!(v.note && v.note.trim());
  const personal = (typeof getPersonalNote === "function" ? (getPersonalNote(currentUser, v.id) || "") : "").trim();
  if (hasAdminNote) {
    const adminText = document.createElement("div");
    adminText.className = "note-modal-admin-text";
    adminText.innerHTML = typeof buildFootnoteEntriesHtml === "function"
      ? buildFootnoteEntriesHtml(v.note, v.bookNumber, v.chapter)
      : linkifyOsisReferences(sanitizeNoteHtml(v.note), v.bookNumber, v.chapter);
    adminText.addEventListener("click", (e) => {
      const btn = e.target.closest(".note-verse-ref");
      if (!btn) return;
      e.stopPropagation();
      toggleInlineVerseRefPreview(btn, v.lang);
    });
    body.appendChild(adminText);
  }
  if (personal) {
    const pw = document.createElement("div");
    pw.className = "verse-note-col-personal";
    const pl = document.createElement("div");
    pl.className = "note-modal-label";
    pl.textContent = "🖊️ Catatan pribadi";
    const pt = document.createElement("div");
    pt.textContent = personal;
    pt.style.whiteSpace = "pre-wrap";
    pw.appendChild(pl);
    pw.appendChild(pt);
    body.appendChild(pw);
  }
  if (!hasAdminNote && !personal) {
    body.classList.add("verse-note-col-empty");
    body.textContent = "— tidak ada notes untuk ayat ini —";
  }
  block.appendChild(body);
  return block;
}

// Tampilan beberapa kolom berdampingan (bahasa berbeda per kolom), untuk
// membaca beberapa terjemahan sekaligus. Kolom 1 selalu memakai bahasa
// aktif (langSelect); kolom 2 & 3 memakai bahasa yang dipilih di menu ⋮.
// `singleVerseNum`: kalau diisi (mode "🔎 1 Ayat Saja" aktif), SETIAP
// kolom difilter supaya cuma menampilkan ayat itu saja, bukan satu pasal
// penuh (lihat renderChapter()).
function renderColumnsView(wrap, bookNum, chapter, primaryVerses, displayName, columnsCount, extraLangs, singleVerseNum) {
  wrap.classList.add("reader-columns");
  // PERBAIKAN (6 Sep 2026) -- bersihkan kelas mode kolom SEBELUMNYA
  // (mis. dari "3 Kolom Menyamping" balik ke "1 Kolom"/"Atas-bawah")
  // sebelum menambah kelas yang baru. Tanpa ini, kelas
  // "reader-columns-panes" (BARU, bawa `height: 68vh` + `display:flex`,
  // lihat css/style.css) bisa NYANGKUT dari render sebelumnya dan
  // merusak tampilan mode lain yang seharusnya alir normal setinggi
  // kontennya sendiri, bukan dipotong 68vh.
  wrap.classList.remove("reader-columns-panes", "reader-columns-stacked", "reader-columns-grid", "reader-columns-ruby");
  wrap.setAttribute("data-cols", String(columnsCount));
  const direction = getSetting(currentUser, "columnDirection") || "side";
  wrap.setAttribute("data-direction", direction);
  wrap.innerHTML = "";
  // Jaga-jaga (8 Sep 2026): kalau render SEBELUMNYA pakai mode
  // "side-panes" (renderColumnsIndependentPanes() di bawah menambah
  // toolbar bisa-dilipat SEBAGAI SIBLING wrap, bukan di dalamnya --
  // lihat catatan di sana), lalu operator ganti ke mode lain, toolbar
  // itu perlu dibuang manual di sini karena wrap.innerHTML="" di atas
  // tidak menyentuh elemen di LUAR wrap.
  if (wrap.parentNode) {
    const strayToolbar = wrap.parentNode.querySelector(".reader-columns-panes-toolbar");
    if (strayToolbar) strayToolbar.remove();
  }
  // PERBAIKAN (8 Sep 2026): tombol "🔗 Sinkron Semua Kolom" yang
  // disisipkan renderColumnsIndependentPanes() ke DALAM
  // #readerNavBottomWrap (lihat catatan di sana) juga perlu dibuang di
  // sini kalau mode kolom yang dipilih SEKARANG bukan "side-panes" --
  // #readerNavBottomWrap elemen STATIS yang tetap ada di semua mode,
  // jadi tombol itu tidak ikut hilang sendiri lewat wrap.innerHTML=""
  // di atas (itu di luar `wrap`).
  if (!(direction === "side-panes" && columnsCount > 1)) {
    const oldSyncBtn = document.getElementById("readerPanesSyncAllBtn");
    if (oldSyncBtn) oldSyncBtn.remove();
  }

  const kinds = getSetting(currentUser, "columnKinds") || [];
  const columns = [{ lang: currentLang, verses: primaryVerses, kind: kinds[0] === "note" ? "note" : "verse" }];
  for (let i = 0; i < columnsCount - 1; i++) {
    const lang = extraLangs[i];
    let verses = lang ? getChapterVerses(lang, bookNum, chapter) : [];
    if (singleVerseNum) verses = verses.filter((v) => v.verse === singleVerseNum);
    columns.push({ lang, verses, kind: kinds[i + 1] === "note" ? "note" : "verse" });
  }

  // BARU (6 Sep 2026, permintaan operator) -- SEKARANG ADA 3 PILIHAN
  // tampilan multi-bahasa (bukan cuma 2), supaya versi LAMA tetap bisa
  // dipakai kalau versi BARU (kolom scroll bebas + Sync) ternyata kurang
  // cocok untuk sebagian orang -- tidak ada yang dihapus, cuma ditambah:
  //   "side"       -- (LAMA, PALING LAMA ADA) grid asli, SEMUA kolom
  //                   SELALU sejajar otomatis per nomor ayat (1 scroll
  //                   halaman biasa, tidak ada kotak scroll terpisah) --
  //                   lihat renderColumnsGridAligned() di bawah. Ini
  //                   NILAI BAWAAN (kalau belum pernah diatur) supaya
  //                   pengguna lama yang sudah biasa TIDAK berubah
  //                   tampilannya tanpa mereka minta.
  //   "side-panes" -- (BARU) kolom scroll bebas + tombol "🔗 Sync" per
  //                   kolom -- lihat renderColumnsIndependentPanes().
  //   "stacked"    -- (LAMA) atas-bawah, 1 kolom lebar penuh, tidak
  //                   berubah -- lihat renderColumnsStacked().
  if (direction === "side" && columnsCount > 1) {
    renderColumnsGridAligned(wrap, columns, displayName, columnsCount);
    return;
  }
  if (direction === "side-panes" && columnsCount > 1) {
    renderColumnsIndependentPanes(wrap, columns, displayName, columnsCount);
    return;
  }

  // BARU (17 Okt 2026, book168) -- "nempel": Mandarin + Pinyin digabung, tiap karakter
  // dengan pinyin-nya tepat di bawahnya. Bahasa/Notes lain tetap baris atas-bawah biasa.
  if (direction === "ruby" && columnsCount > 1) {
    renderColumnsRuby(wrap, columns, displayName);
    return;
  }

  // Tampilan "atas-bawah" (stacked): DIKELOMPOKKAN PER AYAT, bukan per
  // bahasa -- urutan barisnya persis seperti diminta: bahasa 1 ayat N,
  // bahasa 2 ayat N, bahasa 3 ayat N, baru pindah ke bahasa 1 ayat N+1,
  // bahasa 2 ayat N+1, dst. Lihat renderColumnsStacked() di bawah.
  renderColumnsStacked(wrap, columns, displayName);
}

// (LAMA, dikembalikan 6 Sep 2026 atas permintaan operator -- lihat
// catatan panjang "side"/"side-panes"/"stacked" di renderColumnsView()
// di atas) -- grid asli, satu "baris" grid per nomor ayat lintas semua
// bahasa, supaya ayat 1 selalu sejajar dengan ayat 1 di kolom lain, ayat
// 2 sejajar dengan ayat 2, dst — walau panjang teksnya beda-beda antar
// bahasa. TIDAK ada kotak scroll terpisah per kolom (1 scroll halaman
// biasa) & TIDAK ada tombol Sync (semua kolom SELALU sejajar, tidak bisa
// dimatikan) -- inilah tampilan yang sudah dipakai orang sejak awal,
// dipertahankan APA ADANYA supaya yang sudah nyaman dengan ini (mis.
// catatan/footnote per ayat, tombol Salin Ayat/Salin Catatan/Kumpulan di
// tiap kolom) tidak berubah.
function renderColumnsGridAligned(wrap, columns, displayName, columnsCount) {
  wrap.classList.add("reader-columns-grid");

  columns.forEach((col) => {
    const head = document.createElement("div");
    head.className = "reader-column-head grid-head";
    head.textContent = columnHeadLabel_(col);
    wrap.appendChild(head);
  });

  // Gabungan semua nomor ayat yang ada di salah satu kolom, diurutkan —
  // supaya tetap sejajar walau ada bahasa yang kebetulan tidak punya ayat
  // tertentu (kolom itu akan tampak kosong di baris tersebut).
  const verseNumSet = new Set();
  columns.forEach((col) => col.verses.forEach((v) => verseNumSet.add(v.verse)));
  const verseNums = Array.from(verseNumSet).sort((a, b) => a - b);

  if (verseNums.length === 0) {
    const empty = document.createElement("p");
    empty.style.gridColumn = "1 / -1";
    empty.style.fontSize = "13px";
    empty.style.color = "var(--ink-soft)";
    empty.textContent = "Pasal ini belum tersedia.";
    wrap.appendChild(empty);
    return;
  }

  verseNums.forEach((vnum) => {
    columns.forEach((col) => {
      const cell = document.createElement("div");
      cell.className = "reader-grid-cell";
      const v = col.verses.find((vv) => vv.verse === vnum);
      if (v) {
        cell.appendChild(buildColumnBlock_(col, v, vnum - 1, displayName));
      } else {
        cell.classList.add("reader-grid-cell-empty");
      }
      wrap.appendChild(cell);
    });
  });
}

// BARU (6 Sep 2026, permintaan operator, TAMBAHAN -- BUKAN gantikan
// renderColumnsGridAligned() di atas, lihat catatan panjang "side"/
// "side-panes"/"stacked" di renderColumnsView()) -- tiap kolom (bahasa)
// jadi panel sendiri dengan scroll-bar VERTIKAL SENDIRI (bukan lagi 1
// grid raksasa yang tinggi barisnya dipaksa sama rata mengikuti kolom
// paling panjang) -- lihat mockup yang diminta: tiap kolom sempit
// dengan kepala sendiri berisi nama bahasa + tombol "🔗 Sync".
//
// CARA KERJA "🔗 Sync" (default AKTIF/tercentang semua): kalau kolom A
// & kolom B SAMA-SAMA "Sync" aktif, scroll salah satunya (mis. digeser
// jarinya di kolom A) otomatis ikut menggeser kolom B ke POSISI RELATIF
// yang sama (persentase scroll, BUKAN piksel mentah -- supaya tetap
// masuk akal walau panjang teks per bahasa beda jauh, mis. terjemahan
// Mandarin biasanya jauh lebih pendek dari Inggris untuk ayat yang
// sama). Kolom yang "Sync"-nya DIMATIKAN dikecualikan dari penggeseran
// bersama itu -- bisa digeser sendiri bebas TANPA menyeret kolom lain,
// DAN tidak ikut diseret kalau kolom lain digeser. Berlaku SAMA persis
// di HP maupun komputer, untuk 2 MAUPUN 3 kolom (bukan cuma salah satu).
//
// Kenapa bukan grid 1 buah seperti dulu: grid butuh SEMUA sel di 1 baris
// (nomor ayat yang sama) tingginya SAMA -- artinya kolom bahasa yang
// tulisannya pendek jadi banyak ruang kosong menunggu kolom yang paling
// panjang di baris itu. Dengan panel independen begini, tiap kolom
// mengalir natural setinggi isinya sendiri di dalam kotak scroll-nya --
// TIDAK ada lagi ruang kosong terbuang, harganya cuma ayat TIDAK selalu
// persis sejajar posisinya kecuali operator aktifkan/pertahankan "Sync".
// BARU (8 Sep 2026, permintaan operator) -- versi GENERIK dari pola
// "toolbar bisa dilipat" yang tadinya cuma ada di layar Kidung
// (buildKidungToolbar() di js/kidung-ui.js): garis tipis + panah "v"/"^"
// di bagian PALING BAWAH kotak, ditekan untuk menyembunyikan/menaikkan
// kembali sekumpulan tombol fitur -- supaya layar baca (Alkitab 3-kolom
// Sync, panel Kumpulan Ayat 1-layar, dst) bisa dibuat lega/"fullscreen"
// dengan cara yang SAMA seperti Kidung, bukan bikin pola baru lagi.
// Dipakai di renderColumnsIndependentPanes() & renderCollectionDetailInto()
// di bawah/atas. CSS-nya lihat ".collapsible-toolbar*" di css/style.css
// (berbagi definisi visual yang SAMA dengan ".kidung-toolbar*" lewat
// selector gabungan, supaya kalau salah satu gaya diubah nanti,
// keduanya ikut konsisten).
//
// `bodyChildren`: array elemen DOM yang mau ditaruh di dalam (baris
// tombol dst) -- disusun apa adanya, TIDAK diberi grid/flex tertentu,
// jadi pemanggil bebas atur sendiri lewat class-nya masing-masing.
// `opts.startCollapsed` (default true): mulai terlipat (cuma garis +
// panah yg kelihatan) supaya area baca langsung lega begitu dibuka,
// operator tinggal tekan garis itu kalau perlu tombolnya.
function buildCollapsibleToolbar(bodyChildren, opts) {
  opts = opts || {};
  const wrap = document.createElement("div");
  wrap.className = "collapsible-toolbar" + (opts.startCollapsed !== false ? " collapsed" : "");

  const body = document.createElement("div");
  body.className = "collapsible-toolbar-body";
  bodyChildren.forEach((el) => { if (el) body.appendChild(el); });
  wrap.appendChild(body);

  const toggleBtn = document.createElement("button");
  toggleBtn.type = "button";
  toggleBtn.className = "collapsible-toolbar-toggle";
  const startsCollapsed = opts.startCollapsed !== false;
  toggleBtn.innerHTML = '<span class="collapsible-toolbar-toggle-arrow">' + (startsCollapsed ? "^" : "v") + "</span>";
  toggleBtn.title = opts.title || "Sembunyikan/tampilkan tombol";
  toggleBtn.setAttribute("aria-label", toggleBtn.title);
  toggleBtn.addEventListener("click", () => {
    const collapsed = wrap.classList.toggle("collapsed");
    toggleBtn.querySelector(".collapsible-toolbar-toggle-arrow").textContent = collapsed ? "^" : "v";
  });
  wrap.appendChild(toggleBtn);

  return wrap;
}

function renderColumnsIndependentPanes(wrap, columns, displayName, columnsCount) {
  wrap.classList.add("reader-columns-panes");

  wrap.innerHTML = "";

  columns.forEach((col, colIdx) => {
    const pane = document.createElement("div");
    pane.className = "reader-col-pane";

    const head = document.createElement("div");
    head.className = "reader-col-pane-head";
    const title = document.createElement("span");
    title.className = "reader-col-pane-title";
    title.textContent = columnHeadLabel_(col);
    head.appendChild(title);
    // Toggle "🔗 Sync" -- pola/komponen SAMA seperti toggle lain di app
    // ini (.toggle-switch/.toggle-slider, lihat css/style.css), dipakai
    // ulang supaya konsisten, bukan bikin gaya toggle baru.
    const syncLabel = document.createElement("label");
    syncLabel.className = "reader-col-sync-toggle";
    syncLabel.title = "Kalau aktif, kolom ini ikut bergeser bersama kolom lain yang Sync-nya juga aktif";
    const syncText = document.createElement("span");
    // book170: kata "Sync" dipisah supaya di HP bisa disembunyikan (tinggal ikon 🔗 + saklar) -- lihat .rcs-word di CSS.
    syncText.innerHTML = '<span class="rcs-ico">🔗</span><span class="rcs-word"> Sync</span>';
    const syncSwitchWrap = document.createElement("span");
    syncSwitchWrap.className = "toggle-switch reader-col-sync-switch";
    const syncInput = document.createElement("input");
    syncInput.type = "checkbox";
    syncInput.checked = true; // default AKTIF (semua kolom sinkron) -- sesuai mockup (kotak tercentang)
    syncInput.dataset.colIdx = String(colIdx);
    const syncSlider = document.createElement("span");
    syncSlider.className = "toggle-slider";
    syncSwitchWrap.appendChild(syncInput);
    syncSwitchWrap.appendChild(syncSlider);
    syncLabel.appendChild(syncText);
    syncLabel.appendChild(syncSwitchWrap);
    head.appendChild(syncLabel);

    // BARU (7 Sep 2026, permintaan operator) -- tombol "⤢" untuk membuka
    // kolom INI SAJA jadi layar penuh. Ini jawaban untuk kolom yang jadi
    // sempit/berdesakan kalau 3 bahasa berdampingan di HP (mis. Mandarin,
    // yang tanpa spasi antar-kata jadi kelihatan terpotong-potong kalau
    // lebarnya cuma sepertiga layar) -- sekali tekan, kolom itu melebar
    // penuh 1 layar dan tulisannya mengalir normal sebagai paragraf
    // biasa (lihat toggleColumnPaneFullscreen() + CSS .pane-fullscreen
    // di css/style.css). Tekan lagi (ikon berubah jadi "✕") untuk
    // kembali ke tampilan kolom-berdampingan semula. Tidak memuat apa
    // pun dari jaringan -- cuma tambah/cabut 1 class CSS -- jadi tetap
    // jalan sepenuhnya offline.
    const expandBtn = document.createElement("button");
    expandBtn.type = "button";
    expandBtn.className = "reader-col-pane-expand-btn";
    expandBtn.title = "Buka kolom ini layar penuh";
    expandBtn.setAttribute("aria-label", "Buka kolom ini layar penuh");
    expandBtn.textContent = "⤢";
    expandBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      toggleColumnPaneFullscreen(pane);
    });
    head.appendChild(expandBtn);
    pane.appendChild(head);

    const body = document.createElement("div");
    body.className = "reader-col-pane-body";
    if (!col.verses.length) {
      const empty = document.createElement("p");
      empty.className = "reader-grid-cell-empty";
      empty.textContent = "Pasal ini belum tersedia.";
      body.appendChild(empty);
    } else {
      col.verses.forEach((v, idx) => body.appendChild(buildColumnBlock_(col, v, idx, displayName)));
    }
    pane.appendChild(body);
    wrap.appendChild(pane);
  });

  wireColumnPaneSync(wrap);
  // BARU (v68) -- ratakan tinggi ayat bernomor sama antar kolom (lihat
  // equalizePaneVerseHeights_()), supaya SETIAP ayat sejajar, bukan cuma yang di tepi atas.
  wireColumnPaneEqualHeights_(wrap);

  // DIHAPUS (8 Sep 2026, permintaan operator: "A+, A-, sinkron semua itu
  // buat apa? dibuang aja") -- tombol "🔗 Sinkron Semua Kolom" (dulu
  // sempat digabung ke dalam #readerNavBottomWrap supaya cuma 1 toolbar/
  // garis, lihat riwayat di ROADMAP) SEKARANG DIBUANG TOTAL, bukan
  // digabung lagi -- operator tidak butuh tombol ini (toggle "🔗 Sync"
  // per-kolom di kepala tiap panel sudah cukup, lihat wireColumnPaneSync()
  // di atas). Kalau nanti operator ternyata masih menemukan kotak kedua
  // ini muncul lagi di HP-nya, itu tandanya berkas js/app.js yang
  // dipasang di situs LIVE masih versi LAMA (sebelum penghapusan ini) --
  // pastikan file js/app.js (bukan cuma css/style.css) ikut di-upload
  // ulang & di-deploy ulang, karena Apps Script/hosting biasanya perlu
  // versi/deployment baru supaya kode JS yang berubah benar-benar aktif
  // untuk pengguna, bukan cuma disimpan di editor.
}

// BARU (7 Sep 2026) -- buka/tutup 1 kolom (.reader-col-pane) jadi
// overlay layar-penuh. Lihat tombol "⤢" di renderColumnsIndependentPanes()
// di atas untuk pemakaiannya.
function toggleColumnPaneFullscreen(pane) {
  if (pane.classList.contains("pane-fullscreen")) {
    closeColumnPaneFullscreen(pane);
    return;
  }
  // Jaga-jaga: tutup dulu kolom lain kalau ada yang kebetulan masih
  // fullscreen (harusnya cuma 1 aktif setiap saat).
  document.querySelectorAll(".reader-col-pane.pane-fullscreen").forEach((p) => {
    if (p !== pane) closeColumnPaneFullscreen(p);
  });
  pane.classList.add("pane-fullscreen");
  document.body.classList.add("pane-fullscreen-open"); // kunci scroll halaman di belakangnya
  const btn = pane.querySelector(".reader-col-pane-expand-btn");
  if (btn) {
    btn.textContent = "✕";
    btn.title = "Tutup layar penuh";
    btn.setAttribute("aria-label", "Tutup layar penuh");
  }
}
function closeColumnPaneFullscreen(pane) {
  pane.classList.remove("pane-fullscreen");
  if (!document.querySelector(".reader-col-pane.pane-fullscreen")) {
    document.body.classList.remove("pane-fullscreen-open");
  }
  const btn = pane.querySelector(".reader-col-pane-expand-btn");
  if (btn) {
    btn.textContent = "⤢";
    btn.title = "Buka kolom ini layar penuh";
    btn.setAttribute("aria-label", "Buka kolom ini layar penuh");
  }
}
// Tombol Escape (keyboard, komputer) juga menutup kolom yang sedang
// layar-penuh -- dipasang SEKALI saja (bukan tiap render) lewat penjaga
// _paneFullscreenEscWired supaya listener tidak menumpuk tiap pindah pasal.
let _paneFullscreenEscWired = false;
function wireColumnPaneFullscreenEsc() {
  if (_paneFullscreenEscWired) return;
  _paneFullscreenEscWired = true;
  document.addEventListener("keydown", (e) => {
    // SHORTCUT: Esc = tutup panel baca layar penuh (kolom pembaca). Tetap (tidak ada di ⚙️).
    if (e.key !== "Escape") return;
    const openPane = document.querySelector(".reader-col-pane.pane-fullscreen");
    if (openPane) closeColumnPaneFullscreen(openPane);
  });
}

// BARU (v54, 15 Okt 2026, laporan operator: "kalau ayatnya sudah banyak
// & masuk ke nomor lebih dari 1 (mis. ayat 9, 19) kolom Inggris & Indonesia
// tidak sejajar") -- penyebabnya: Sync antar-kolom dulu menyamakan posisi
// per PERSENTASE gulir, padahal tinggi tiap ayat beda di tiap bahasa
// (Inggris biasanya lebih panjang), jadi makin ke bawah makin meleset.
// Dua fungsi di bawah dipakai wireColumnPaneSync(): yang pertama mencatat
// "ayat nomor berapa yang sedang di tepi atas kolom ini + sudah berapa
// bagian dari ayat itu terlewati", yang kedua menggulir kolom lain ke
// ayat bernomor SAMA di posisi relatif yang sama.
function paneVerseNum_(block) {
  const n = block && block.querySelector ? block.querySelector(".verse-num-btn, .verse-num[data-verse-num]") : null;
  return n ? n.textContent.trim() : "";
}
function paneVerseAnchor_(body) {
  const blocks = body.querySelectorAll(".verse-block");
  if (!blocks.length) return null;
  const topY = body.getBoundingClientRect().top;
  for (let k = 0; k < blocks.length; k++) {
    const r = blocks[k].getBoundingClientRect();
    if (r.bottom > topY + 1) {
      const num = paneVerseNum_(blocks[k]);
      if (!num) return null;
      const h = Math.max(1, r.height);
      return { num, frac: Math.max(0, Math.min(1, (topY - r.top) / h)) };
    }
  }
  return null;
}
function alignPaneToVerseAnchor_(body, anchor) {
  const blocks = body.querySelectorAll(".verse-block");
  let target = null;
  for (let k = 0; k < blocks.length; k++) {
    if (paneVerseNum_(blocks[k]) === anchor.num) { target = blocks[k]; break; }
  }
  if (!target) return false;
  const r = target.getBoundingClientRect();
  const delta = (r.top - body.getBoundingClientRect().top) + anchor.frac * r.height;
  if (Math.abs(delta) > 0.5) body.scrollTop += delta;
  return true;
}

// Menyambungkan event scroll antar-panel (lihat catatan panjang di
// renderColumnsIndependentPanes() di atas untuk cara kerjanya). Dipasang
// ULANG setiap render (tiap pindah pasal/ayat, kolom lama dibuang total
// lewat wrap.innerHTML="" di atas, jadi tidak ada listener lama yang
// nyangkut/menumpuk).
function wireColumnPaneSync(wrap) {
  wireColumnPaneFullscreenEsc();
  const panes = Array.from(wrap.querySelectorAll(".reader-col-pane"));
  const bodies = panes.map((p) => p.querySelector(".reader-col-pane-body"));
  const syncInputs = panes.map((p) => p.querySelector('input[type="checkbox"]'));
  let programmatic = false; // penjaga supaya scrollTop yang KITA set sendiri (mengikuti kolom lain) tidak memicu balik loop tak berkesudahan
  bodies.forEach((body, i) => {
    if (!body) return;
    body.addEventListener("scroll", () => {
      if (programmatic) return;
      if (window._readerVerseJumpLock && Date.now() < window._readerVerseJumpLock) return; // lompat ke nomor ayat: tiap kolom sudah digulir ke ayatnya sendiri, jangan diratakan per persentase
      if (!syncInputs[i] || !syncInputs[i].checked) return; // kolom SUMBER harus Sync aktif juga -- kalau dimatikan, geserannya TIDAK menyeret kolom lain
      if (Date.now() - (body._syncSetAt || 0) < 150) return; // scroll ini akibat penyejajaran kita sendiri (v54), bukan geseran jari -- jangan dipantulkan balik
      const range = body.scrollHeight - body.clientHeight;
      const frac = range > 0 ? body.scrollTop / range : 0;
      // BARU (v54, 15 Okt 2026) -- sejajar PER NOMOR AYAT: cari ayat yang
      // sedang berada di tepi atas kolom sumber (+ seberapa jauh sudah
      // terbaca di dalam ayat itu), lalu kolom lain digulir ke ayat YANG
      // SAMA. Persentase lama hanya dipakai kalau kolom tujuan tidak
      // punya ayat itu (mis. ayat tidak ada di bahasa tersebut).
      const anchor = paneVerseAnchor_(body);
      programmatic = true;
      bodies.forEach((otherBody, j) => {
        if (j === i || !otherBody) return;
        if (!syncInputs[j] || !syncInputs[j].checked) return; // kolom TUJUAN juga harus Sync aktif -- kalau dimatikan, biarkan posisinya, jangan diseret
        otherBody._syncSetAt = Date.now();
        if (anchor && alignPaneToVerseAnchor_(otherBody, anchor)) return;
        const otherRange = otherBody.scrollHeight - otherBody.clientHeight;
        otherBody.scrollTop = otherRange > 0 ? frac * otherRange : 0;
      });
      programmatic = false;
    });
  });
}

// BARU (v68, 15 Okt 2026, laporan operator: "3 kolom, setiap ayat bisa
// sejajar -- Matius 1:7 tidak sama sejajar, jadi bacanya kurang enak").
// AKAR MASALAH: di mode "Bebas + Sync" tiap kolom adalah kotak gulir sendiri
// & tiap ayat setinggi isinya sendiri (Mandarin pendek, Pinyin panjang), jadi
// Sync v54 hanya bisa menyamakan ayat di TEPI ATAS -- ayat di bawahnya tetap
// meleset. SOLUSI: tinggi tiap ayat bernomor sama dipaksa sama di semua kolom
// (min-height = ayat tertinggi di antara kolom), jadi ayat 7 kiri-tengah-kanan
// mulai & berakhir di garis yang sama, ayat 8 juga, dst -- seperti tabel,
// tapi tiap kolom tetap punya kotak gulir + toggle Sync sendiri. Berlaku untuk
// 2 MAUPUN 3 kolom, kolom Ayat maupun Notes.
function equalizePaneVerseHeights_(wrap) {
  if (!wrap || !wrap.isConnected) return;
  const bodies = Array.from(wrap.querySelectorAll(".reader-col-pane-body"));
  const maps = bodies.map((b) => {
    const m = new Map();
    b.querySelectorAll(".verse-block").forEach((bl) => {
      const n = paneVerseNum_(bl);
      if (n && !m.has(n)) m.set(n, bl);
    });
    return m;
  });
  // Catat ayat di tepi atas kolom yang sudah tergulir, supaya posisi baca tidak loncat.
  const scrolled = bodies.find((b) => b.scrollTop > 0);
  const anchor = scrolled ? paneVerseAnchor_(scrolled) : null;
  maps.forEach((m) => m.forEach((bl) => { bl.style.minHeight = ""; }));
  // Layar penuh 1 kolom (tombol ⤢) = alur normal, tidak perlu diratakan.
  if (bodies.length < 2 || wrap.querySelector(".reader-col-pane.pane-fullscreen")) return;
  const nums = new Set();
  maps.forEach((m) => m.forEach((_, n) => nums.add(n)));
  const heights = new Map();
  nums.forEach((n) => {
    let max = 0;
    maps.forEach((m) => { const bl = m.get(n); if (bl) max = Math.max(max, bl.getBoundingClientRect().height); });
    heights.set(n, Math.ceil(max));
  });
  heights.forEach((h, n) => {
    maps.forEach((m) => { const bl = m.get(n); if (bl && h > 0) bl.style.minHeight = h + "px"; });
  });
  if (anchor) {
    bodies.forEach((b) => {
      b._syncSetAt = Date.now(); // jangan dianggap geseran jari oleh wireColumnPaneSync
      alignPaneToVerseAnchor_(b, anchor);
    });
  }
}
let _paneEqGlobalWired = false;
let _paneEqTimer = null;
function scheduleEqualizePanes_() {
  clearTimeout(_paneEqTimer);
  _paneEqTimer = setTimeout(() => {
    const w = document.querySelector(".reader-columns.reader-columns-panes");
    if (w) equalizePaneVerseHeights_(w);
  }, 260); // > 150 ms: teks ayat punya transisi font-size .15 s (css/style.css), ukur setelah selesai
}
function wireColumnPaneEqualHeights_(wrap) {
  equalizePaneVerseHeights_(wrap);
  // Ukur ulang setelah font/animasi/catatan selesai dimuat (tinggi bisa berubah).
  [150, 600, 1500].forEach((ms) => setTimeout(() => { if (wrap.isConnected) equalizePaneVerseHeights_(wrap); }, ms));
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (wrap.isConnected) equalizePaneVerseHeights_(wrap); });
  // Isi kolom berubah (catatan dimuat, rujukan ayat dibuka di dalam notes).
  if (typeof MutationObserver === "function") {
    wrap.querySelectorAll(".reader-col-pane-body").forEach((b) => {
      new MutationObserver(() => scheduleEqualizePanes_()).observe(b, { childList: true, subtree: true, characterData: true });
    });
  }
  wrap.addEventListener("transitionend", (e) => { if (e.propertyName === "font-size") scheduleEqualizePanes_(); });
  if (_paneEqGlobalWired) return;
  _paneEqGlobalWired = true;
  window.addEventListener("resize", scheduleEqualizePanes_);
  window.addEventListener("orientationchange", scheduleEqualizePanes_);
  // A-/A+, jenis huruf, dst. mengubah style/class di <html>/<body>.
  if (typeof MutationObserver === "function") {
    const mo = new MutationObserver(scheduleEqualizePanes_);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["style", "class"] });
    if (document.body) mo.observe(document.body, { attributes: true, attributeFilter: ["style", "class"] });
  }
  // Buka/tutup layar penuh 1 kolom.
  document.addEventListener("click", (e) => {
    if (e.target && e.target.closest && e.target.closest(".reader-col-pane-expand-btn")) scheduleEqualizePanes_();
  });
}

// (Catatan 6 Sep 2026: renderColumnsGridAligned() -- versi LAMA, di
// atas fungsi ini -- DIPERTAHANKAN atas permintaan operator, dipakai
// untuk direction:"side", sedangkan renderColumnsIndependentPanes() di
// atas dipakai untuk direction:"side-panes" -- keduanya dipanggil dari
// renderColumnsView(), tidak ada yang dihapus.)

// Merender kolom paralel dalam arah "atas-bawah" (stacked), DIKELOMPOKKAN
// PER AYAT -- untuk tiap nomor ayat (berurutan), tampilkan versi bahasa 1
// dulu, lalu bahasa 2, lalu bahasa 3 (kalau ada) tepat di bawahnya, baru
// lanjut ke nomor ayat berikutnya dengan urutan bahasa yang sama. Contoh
// untuk pasal 10 ayat & 3 bahasa: baris 1=bhs1 ay1, baris 2=bhs2 ay1,
// baris 3=bhs3 ay1, baris 4=bhs1 ay2, baris 5=bhs2 ay2, dst. Setiap baris
// diberi label bahasa kecil di depan nomor ayat (tidak ada judul kolom
// terpisah seperti mode menyamping, karena semuanya satu kolom lebar
// penuh yang ditumpuk vertikal).
function renderColumnsStacked(wrap, columns, displayName) {
  wrap.classList.add("reader-columns-stacked");

  const verseNumSet = new Set();
  columns.forEach((col) => col.verses.forEach((v) => verseNumSet.add(v.verse)));
  const verseNums = Array.from(verseNumSet).sort((a, b) => a - b);

  if (verseNums.length === 0) {
    const empty = document.createElement("p");
    empty.style.fontSize = "13px";
    empty.style.color = "var(--ink-soft)";
    empty.textContent = "Pasal ini belum tersedia.";
    wrap.appendChild(empty);
    return;
  }

  verseNums.forEach((vnum, groupIdx) => {
    const langsWithVerse = columns.filter((col) => col.verses.some((vv) => vv.verse === vnum));
    langsWithVerse.forEach((col, colIdxInGroup) => {
      const v = col.verses.find((vv) => vv.verse === vnum);
      const block = buildColumnBlock_(col, v, groupIdx, displayName);
      const langTag = document.createElement("span");
      langTag.className = "reader-stacked-lang-tag";
      langTag.textContent = col.lang ? columnHeadLabel_(col) : "?";
      block.insertBefore(langTag, block.firstChild);
      // Garis pemisah SETELAH baris bahasa TERAKHIR dalam kelompok ayat
      // ini (bukan setelah tiap baris), supaya kelompok per-ayat tetap
      // terlihat jelas sebagai satu unit.
      if (colIdxInGroup === langsWithVerse.length - 1) block.classList.add("verse-group-end");
      wrap.appendChild(block);
    });
  });
}

// BARU (17 Okt 2026, book168, permintaan operator) -- arah "nempel" (ruby): kalau Kolom berisi
// Mandarin (chs/chssmp) DAN pinyin-nya (chs_pinyin/chssmp_pinyin), keduanya digabung jadi SATU
// baris: tiap karakter Mandarin di atas, satu suku kata pinyin tepat di bawahnya. Bahasa lain
// (Indonesia, Inggris) & Notes tetap baris atas-bawah biasa (tidak perlu sama). Kalau jumlah
// karakter != jumlah suku kata untuk ayat tertentu, ayat itu TIDAK ditebak: tampil atas-bawah biasa.
function renderColumnsRuby(wrap, columns, displayName) {
  wrap.classList.add("reader-columns-stacked", "reader-columns-ruby");
  const verseNumSet = new Set();
  columns.forEach((col) => col.verses.forEach((v) => verseNumSet.add(v.verse)));
  const verseNums = Array.from(verseNumSet).sort((a, b) => a - b);
  if (verseNums.length === 0) {
    const empty = document.createElement("p");
    empty.style.fontSize = "13px";
    empty.style.color = "var(--ink-soft)";
    empty.textContent = "Pasal ini belum tersedia.";
    wrap.appendChild(empty);
    return;
  }
  verseNums.forEach((vnum, groupIdx) => {
    const rows = columns.filter((col) => col.verses.some((vv) => vv.verse === vnum));
    const verseOf = (col) => col.verses.find((vv) => vv.verse === vnum);
    const pairs = new Map(), consumed = new Set();
    rows.forEach((col) => {
      if (columnKindOf_(col) !== "verse" || typeof PinyinRuby === "undefined") return;
      const pl = PinyinRuby.pairCode(col.lang);
      const pcol = pl && rows.find((c) => c !== col && c.lang === pl && columnKindOf_(c) === "verse" && !consumed.has(c));
      if (!pcol) return;
      const cells = PinyinRuby.align(verseOf(col).text, verseOf(pcol).text);
      if (!cells) return;
      pairs.set(col, { pcol, cells });
      consumed.add(pcol);
    });
    const blocks = [];
    rows.forEach((col) => {
      if (consumed.has(col)) return;
      const block = buildColumnBlock_(col, verseOf(col), groupIdx, displayName);
      const langTag = document.createElement("span");
      langTag.className = "reader-stacked-lang-tag";
      const pair = pairs.get(col);
      langTag.textContent = pair ? langLabelFor(col.lang) + " + " + langLabelFor(pair.pcol.lang) : (col.lang ? columnHeadLabel_(col) : "?");
      if (groupIdx === 0) block.insertBefore(langTag, block.firstChild); // label bahasa cukup di ayat paling atas (permintaan operator: hemat tempat)
      if (pair) {
        const tw = block.querySelector(".verse-text-wrap");
        if (tw) {
          const badge = tw.querySelector(".verse-note-badge");
          tw.textContent = "";
          tw.classList.add("verse-ruby");
          pair.cells.forEach((c) => {
            const cell = document.createElement("span");
            cell.className = "rb-cell";
            const h = document.createElement("span"); h.className = "rb-han"; h.textContent = c.han;
            const p = document.createElement("span"); p.className = "rb-py"; p.textContent = c.py || "\u00a0";
            cell.appendChild(h); cell.appendChild(p);
            tw.appendChild(cell);
          });
          if (badge) tw.appendChild(badge);
          block.classList.add("verse-ruby-block");
        }
      }
      blocks.push(block);
    });
    if (blocks.length) blocks[blocks.length - 1].classList.add("verse-group-end");
    blocks.forEach((b) => wrap.appendChild(b));
  });
}

// ------------------------------------------------------------
// 6) MEMBACA PASAL / AYAT (dari index di memori — instan)
// ------------------------------------------------------------
// Mengirim posisi bacaan terakhir ("Kejadian 1" dst) ke kolom
// "Last_Read_Day" pada Sheet Pengguna asli (lihat saveLastRead_() di
// apps-script/Code.gs) -- best-effort, tidak memblokir tampilan, dan
// tidak dikirim ulang kalau labelnya sama persis dengan pengiriman
// terakhir (mis. pasal yang sama dibuka ulang).
let lastPushedReadLabel = "";
function pushLastReadPosition(label) {
  if (!currentUser || !label || label === lastPushedReadLabel) return;
  lastPushedReadLabel = label;
  if (typeof Sync !== "undefined" && Sync.enabled()) {
    Sync.pushLastRead(currentUser, label).catch(() => {});
  }
}

function renderChapter(bookNum, chapter, verseToHighlight, opts) {
  const book = BOOKS.find((b) => b.num === bookNum);
  const verses = getChapterVerses(currentLang, bookNum, chapter); // SELALU satu pasal penuh -- dipakai strip lompat ayat, navigasi per-ayat, & garis besar, terlepas dari mode tampilan di bawah
  if (!book || verses.length === 0) {
    showLangUnavailable();
    return;
  }

  stopTTS(); // pindah pasal -> hentikan pembacaan suara yang mungkin sedang berjalan

  currentBookNum = bookNum;
  currentChapter = chapter;
  highlightVerse = verseToHighlight || null;
  highlightVerseOpenNote = !!(opts && opts.openNote);
  setActiveBookButton(bookNum);

  hideAllPanels();
  el("reader").hidden = false;
  setTimeout(updateTTSFloat_, 0);
  const displayName = verses[0].bookName || book.name;
  el("readerTitle").textContent = `${displayName} ${chapter}`;
  if (el("readerTitleBottom")) el("readerTitleBottom").textContent = `${displayName} ${chapter}`;
  updateCurrentReadingIndicator(`${displayName} ${chapter}`);
  logActivity(`Baca: ${displayName} ${chapter}`);
  pushLastReadPosition(`${displayName} ${chapter}`);

  // ------------------------------------------------------------
  // Mode tampilan ayat: "chapter" (default, seluruh pasal seperti biasa)
  // atau "verse" (cuma 1 ayat yang ditampilkan -- lihat menu ⋮ → 👁️
  // Tampilan Ayat). Di mode "verse", `versesToRender` cuma berisi SATU
  // ayat (dipakai untuk apa yang benar-benar dirender ke layar & dibaca
  // TTS), sedangkan `verses` di atas tetap satu pasal penuh (dipakai
  // untuk strip lompat ayat & navigasi Ayat Sebelumnya/Berikutnya).
  // ------------------------------------------------------------
  const verseMode = getSetting(currentUser, "verseDisplayMode") || "chapter";
  let versesToRender = verses;
  if (verseMode === "verse") {
    let target = verseToHighlight;
    if (!target || !verses.some((v) => v.verse === target)) {
      target = (currentSingleVerse && verses.some((v) => v.verse === currentSingleVerse))
        ? currentSingleVerse
        : verses[0].verse;
    }
    currentSingleVerse = target;
    highlightVerse = target;
    versesToRender = verses.filter((v) => v.verse === target);
  }
  currentChapterVerses = versesToRender; // dipakai TTS/rekam MP3 -- supaya yang dibacakan = yang tampil di layar

  const wrap = el("readerVerses");
  const columnsCount = getSetting(currentUser, "columns") || 1;
  const columnLangs = getSetting(currentUser, "columnLangs") || [];
  if (columnsCount > 1) {
    renderColumnsView(wrap, bookNum, chapter, versesToRender, displayName, columnsCount, columnLangs, verseMode === "verse" ? currentSingleVerse : null);
    // BARU (9 Sep 2026, sesi ke-9) -- kotak kolom (.reader-columns-panes)
    // baru saja muncul/berubah isi di DOM, ukur ulang tingginya SEKARANG
    // (lihat recalcReaderPanesHeight() di bawah). rAF (bukan langsung)
    // supaya browser sempat selesai reflow dulu sebelum diukur.
    requestAnimationFrame(() => { if (typeof recalcReaderPanesHeight === "function") recalcReaderPanesHeight(); });
  } else {
    // PERBAIKAN (8 Sep 2026): renderColumnsView() (yang biasa membuang
    // tombol "🔗 Sinkron Semua Kolom" sisa mode "side-panes", lihat
    // catatan di sana) TIDAK dipanggil sama sekali di jalur 1-kolom ini
    // -- kalau tidak dibuang di sini juga, tombol itu bisa nyangkut di
    // #readerNavBottomWrap kalau operator pindah LANGSUNG dari mode
    // sync 3-kolom ke mode 1-kolom.
    const oldSyncBtn = document.getElementById("readerPanesSyncAllBtn");
    if (oldSyncBtn) oldSyncBtn.remove();
    renderSingleColumn(wrap, versesToRender, displayName, bookNum, chapter);
  }

  renderVerseJumpBar(verses, verseMode);
  updateVerseNavRow(verses, verseMode);

  // "📌 Pokok Kitab" -- hanya di pasal 1 (awal mula pembacaan kitab ini),
  // & "📋 Garis Besar" berjenjang disisipkan langsung di dalam
  // renderSingleColumn() di atas (per rentang ayat, lihat insertOutlineHeaders()).
  const pokokSlot = el("readerPokokSlot");
  if (pokokSlot) {
    pokokSlot.hidden = true;
    pokokSlot.innerHTML = "";
    if (chapter === 1 && typeof getPokokKitabFor === "function") {
      const buildPokokBox = (pokok) => {
        const box = document.createElement("div");
        box.className = "pokok-box pokok-box-inline pokok-box-html";
        const label = document.createElement("div");
        label.className = "pokok-box-label";
        label.textContent = "📌 Pokok Kitab " + displayName;
        const text = document.createElement("div");
        text.innerHTML = pokok;
        box.appendChild(label);
        box.appendChild(text);
        return box;
      };
      // Coba SEKETIKA dari cache (tanpa await) dulu supaya tidak ada jeda
      // "nongol belakangan" yang menggeser ayat-ayat di bawahnya kalau
      // pembaca sudah mulai menggulir/membaca.
      const cachedRows = (typeof pokokKitabRowsFromCacheOnly === "function") ? pokokKitabRowsFromCacheOnly() : null;
      if (cachedRows !== null) {
        const hit = pickPokokRowFor(cachedRows, bookNum, currentLang);
        if (hit && hit.pokok) {
          pokokSlot.appendChild(buildPokokBox(hit.pokok));
          pokokSlot.hidden = false;
        }
      } else {
        const pokokToken = (renderChapter._pokokToken = (renderChapter._pokokToken || 0) + 1);
        getPokokKitabFor(bookNum, currentLang).then((pokok) => {
          if (renderChapter._pokokToken !== pokokToken || !pokok) return;
          pokokSlot.appendChild(buildPokokBox(pokok));
          pokokSlot.hidden = false;
        }).catch(() => {});
      }
    }
  }

  const chapters = getChaptersForBook(currentLang, bookNum);
  const idx = chapters.indexOf(chapter);
  const atStart = idx <= 0;
  const atEnd = idx === -1 || idx >= chapters.length - 1;
  el("prevChapter").disabled = atStart;
  el("nextChapter").disabled = atEnd;
  el("prevChapter").onclick = () => renderChapter(bookNum, chapters[idx - 1]);
  el("nextChapter").onclick = () => renderChapter(bookNum, chapters[idx + 1]);
  // Tombol yang sama, diulang di bagian bawah pasal (supaya tidak perlu
  // gulir ke atas untuk pindah pasal setelah selesai membaca).
  if (el("prevChapterBottom")) {
    el("prevChapterBottom").disabled = atStart;
    el("prevChapterBottom").onclick = () => renderChapter(bookNum, chapters[idx - 1]);
  }
  if (el("nextChapterBottom")) {
    el("nextChapterBottom").disabled = atEnd;
    el("nextChapterBottom").onclick = () => renderChapter(bookNum, chapters[idx + 1]);
  }

  // Tombol BULAT 🎵MP3/🎬MP4/▶️YouTube kalau pasal ini ada di salah satu
  // sheet Bacaan Bersuara (CONFIG.READING_MEDIA_SHEETS) -- pemutarnya
  // muncul LANGSUNG di halaman baca ini (bukan tab baru), jadi ayat &
  // catatan tetap kelihatan sambil didengarkan/ditonton. Dicari di latar
  // belakang supaya pasal tetap tampil instan; disembunyikan lagi kalau
  // pindah pasal sebelum hasil pencarian media selesai (lihat token di
  // bawah, mencegah pemutar pasal LAMA nempel di pasal yang baru dibuka).
  const mediaSlot = el("readerMediaSlot");
  if (mediaSlot) {
    mediaSlot.hidden = true;
    mediaSlot.innerHTML = "";
    const requestToken = (renderChapter._mediaToken = (renderChapter._mediaToken || 0) + 1);
    if (typeof findMediaLinkForReference === "function") {
      findMediaLinkForReference(bookNum, chapter, currentLang).then((media) => {
        if (renderChapter._mediaToken !== requestToken) return; // pasal sudah berpindah lagi
        if (!mediaBlockHasContent(media)) return;
        mediaSlot.appendChild(buildInlineMediaBlock(media, `${displayName} ${chapter}`));
        mediaSlot.hidden = false;
      }).catch(() => {});
    }
  }

  // BARU (14 Sep 2026, permintaan operator "syair YouTube + tautan 2
  // arah ke Alkitab") -- "🔗 Media terkait pasal ini": tampilkan item
  // Pustaka Media (js/media-library.js) yang sudah ditandai (fieldset
  // "Ayat Alkitab terkait" di form tambah/edit) ke salah satu ayat di
  // pasal yang sedang dibuka ini. TERPISAH TOTAL dari blok
  // readerMediaSlot di atas (itu "Bacaan Bersuara Harian", sistem lama,
  // tidak disentuh) -- pola token & guard `typeof` SAMA supaya konsisten
  // & aman kalau Pustaka Media belum disetel (CONFIG.MEDIA_LIBRARY_APPS_SCRIPT_URL
  // kosong) atau pasal berpindah lagi sebelum permintaan ini selesai.
  const mlSlot = el("readerMediaLibrarySlot");
  if (mlSlot) {
    mlSlot.hidden = true;
    mlSlot.innerHTML = "";
    const mlToken = (renderChapter._mlToken = (renderChapter._mlToken || 0) + 1);
    if (typeof MediaLibrary !== "undefined" && MediaLibrary.Sync && MediaLibrary.Sync.enabled()) {
      // DIUBAH (16 Okt 2026) -- tidak lagi minta server per pasal. Daftar media dimuat sekali
      // (memori + IndexedDB, tetap ada saat offline), lalu dicocokkan LOKAL lewat kolom
      // BibleRef. Tampilan bisa diperbarui sekali lagi kalau penyegaran di belakang layar
      // membawa perubahan (watchChapter memanggil callback hanya bila hasilnya berbeda).
      MediaLibrary.watchChapter(bookNum, chapter, verses, (res) => {
        if (renderChapter._mlToken !== mlToken) return; // pasal sudah berpindah lagi
        mlSlot.innerHTML = "";
        if (!res || !res.items || !res.items.length) { mlSlot.hidden = true; return; }
        mlSlot.appendChild(MediaLibrary.buildVerseRefSection(res.items, verses, res.matches));
        mlSlot.hidden = false;
        if (typeof reapplyVerseJump_ === "function") reapplyVerseJump_();
      }).catch(() => {});
    }
  }

  window.scrollTo({ top: 0 });
  if (highlightVerse) {
    // PERBAIKAN (5 Okt 2026) -- lihat startVerseJump_() di bawah: dulu
    // cuma 1x scrollIntoView() setelah 60 ms pada kotak PERTAMA saja,
    // sehingga (a) tergeser lagi oleh judul Garis Besar/kotak media yang
    // menyusul async, (b) kolom ke-2/3 tidak ikut ke ayat yang sama, dan
    // (c) di mode "kolom bebas + Sync" kolom lain malah digeser per
    // persentase. Sekarang tiap kolom/baris digulir ke ayat yang benar.
    startVerseJump_(highlightVerse);
  } else {
    _verseJump = null;
  }
  initReadingProgressForChapter();

  // BARU (10 Sep 2026, permintaan operator) -- swipe kiri/kanan di HP
  // pindah pasal Alkitab, pola SAMA seperti attachKidungSwipeNav() di
  // js/kidung-ui.js (dipasang SEKALI ke panel #reader yang dipakai
  // ulang tiap renderChapter, bukan nempel listener baru tiap render --
  // supaya tidak kena bug lama "listener numpuk" yang sudah diperbaiki
  // di Kidung). Lihat attachReaderSwipeNav() di bawah.
  attachReaderSwipeNav();
}

// ------------------------------------------------------------
//  SWIPE KIRI/KANAN (HP) -- Alkitab, BARU (10 Sep 2026, permintaan
//  operator, pola sama seperti attachKidungSwipeNav() di js/kidung-ui.js).
//
//  ARAH (sama seperti Kidung): swipe KE KANAN (dx > 0) = pasal/ayat
//  SELANJUTNYA (▶); swipe KE KIRI (dx < 0) = pasal/ayat SEBELUMNYA (◀).
//
//  Beda dari Kidung: TIDAK ada lompat lintas-kitab otomatis -- persis
//  meniru tombol yang sudah ada (#prevChapter/#nextChapter, atau
//  #prevVerseBtn/#nextVerseBtn di mode "🔎 1 Ayat Saja") dengan memanggil
//  .onclick()-nya LANGSUNG, jadi kalau tombolnya `disabled` (di batas
//  kitab pertama/terakhir), swipe pun otomatis tidak melakukan apa-apa --
//  tidak perlu logika batas terpisah di sini.
//
//  Dipasang SEKALI ke #reader (flag `_readerSwipeAttached`, panel ini
//  dipakai ulang tiap ganti pasal, TIDAK pernah dibuang/diganti elemen)
//  -- sama seperti pola di attachKidungSwipeNav(), supaya tidak nempel
//  listener baru berkali-kali tiap pindah pasal.
function attachReaderSwipeNav() {
  const panelEl = el("reader");
  if (!panelEl || panelEl._readerSwipeAttached) return;
  panelEl._readerSwipeAttached = true;

  const THRESHOLD = 60;
  const MAX_OFF_AXIS = 70;
  const MAX_MS = 800;
  let startX = null, startY = null, startT = 0, swiping = false;

  panelEl.addEventListener("touchstart", (e) => {
    if (e.touches.length !== 1) return;
    startX = e.touches[0].clientX;
    startY = e.touches[0].clientY;
    startT = Date.now();
    swiping = true;
  }, { passive: true });

  panelEl.addEventListener("touchend", (e) => {
    if (!swiping || startX == null) return;
    swiping = false;
    const touch = e.changedTouches[0];
    const dx = touch.clientX - startX;
    const dy = touch.clientY - startY;
    const dt = Date.now() - startT;
    startX = null;
    if (Math.abs(dy) > MAX_OFF_AXIS) return; // gerak vertikal -> scroll biasa
    if (Math.abs(dx) < THRESHOLD) return;
    if (dt > MAX_MS) return;

    const verseMode = getSetting(currentUser, "verseDisplayMode") || "chapter";
    const next = dx > 0; // ARAH: dx>0 (ke kanan) = selanjutnya
    if (verseMode === "verse") {
      // Mode "🔎 1 Ayat Saja" -- ikut tombol Ayat Sebelumnya/Berikutnya
      // (sudah otomatis lompat ke pasal tetangga di batas ayat, lihat
      // updateVerseNavRow() di atas).
      const btn = el(next ? "nextVerseBtn" : "prevVerseBtn");
      if (btn && !btn.disabled) btn.onclick();
    } else {
      // Mode pasal penuh (bawaan) -- ikut tombol Pasal Sebelumnya/Berikutnya.
      const btn = el(next ? "nextChapter" : "prevChapter");
      if (btn && !btn.disabled) btn.onclick();
    }
  }, { passive: true });
}

// ------------------------------------------------------------
// 6b) STRIP LOMPAT AYAT ("1 ··· 5 ··· 10 ··· 15 ··· 18") & NAVIGASI
//     PER AYAT (mode "🔎 1 Ayat Saja")
// ------------------------------------------------------------
// Memilih nomor-nomor ayat "landmark" yang ditampilkan di strip, supaya
// tetap ringkas untuk pasal yang panjang (mis. Mazmur 119 = 176 ayat)
// tapi tetap menampilkan SEMUA nomor untuk pasal pendek. Selalu
// menyertakan ayat pertama & terakhir, ditambah kelipatan `step` di
// antaranya -- contoh pasal 18 ayat -> step 5 -> [1, 5, 10, 15, 18],
// persis seperti contoh "1 ··· 5 ··· 10 ··· 15 ··· 18".
function computeVerseLandmarks(verseNums) {
  if (verseNums.length <= 12) return verseNums.slice();
  // Selalu kelipatan 5, berapa pun panjang pasalnya (termasuk Mazmur 119
  // yang 176 ayat) -- contoh: 1 ··· 5 ··· 10 ··· 15 ··· ... ··· 175 ··· 176.
  const step = 5;
  const first = verseNums[0];
  const last = verseNums[verseNums.length - 1];
  const set = new Set([first, last]);
  verseNums.forEach((v) => { if (v % step === 0) set.add(v); });
  return Array.from(set).sort((a, b) => a - b);
}

// `fullChapterVerses`: SELALU satu pasal penuh (bukan versesToRender),
// supaya stripnya tetap menampilkan semua nomor ayat pasal ini walau
// yang sedang dirender di layar cuma 1 ayat (mode "verse").
//
// Setiap ayat di antara nomor "besar" (landmark, mis. 1/5/10/15/18)
// TETAP ditampilkan sebagai titik "•" TERSENDIRI (bukan satu tanda
// "···" gabungan) -- supaya tiap titik bisa DIKLIK LANGSUNG menuju
// ayat aslinya (mis. di antara "1" dan "5" ada 3 titik utk ayat 2, 3,
// 4 -- tap titik yang mewakili ayat 4 langsung ke ayat 4, bukan cuma
// lompat ke 1 atau 5 terdekat).
function renderVerseJumpBar(fullChapterVerses, verseMode) {
  const bar = el("verseJumpBar");
  if (!bar) return;
  const verseNums = fullChapterVerses.map((v) => v.verse).sort((a, b) => a - b);
  if (verseNums.length <= 1) {
    bar.hidden = true;
    bar.innerHTML = "";
    return;
  }
  const landmarkSet = new Set(computeVerseLandmarks(verseNums));
  const activeVerse = verseMode === "verse" ? currentSingleVerse : highlightVerse;
  bar.innerHTML = "";
  // Flex-wrap alami (bukan dipaksa pindah baris tiap N item seperti
  // sebelumnya) -- sekarang jumlah elemennya sudah SATU PER AYAT
  // (bukan cuma landmark), jadi lebih rapi dibiarkan membungkus sendiri
  // mengikuti lebar layar, apa pun panjang pasalnya.
  verseNums.forEach((vnum) => {
    const isLandmark = landmarkSet.has(vnum);
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = isLandmark ? "verse-jump-num" : "verse-jump-dot";
    btn.textContent = isLandmark ? String(vnum) : "•";
    btn.title = "Menuju ayat " + vnum;
    btn.setAttribute("aria-label", "Menuju ayat " + vnum);
    if (activeVerse === vnum) btn.classList.add("active");
    btn.addEventListener("click", () => jumpToVerse(vnum));
    bar.appendChild(btn);
  });
  bar.hidden = false;
}

// ------------------------------------------------------------
// LOMPAT AYAT ANDAL (5 Okt 2026, laporan operator: "ketika tekan nomor
// ayat tidak ke nomor yang dipilih" -- harus benar di 1/2/3 kolom &
// 1/2/3 baris, semua mode: 1 kolom, grid sejajar, kolom bebas+Sync,
// atas-bawah).
//
// Akar masalah lama:
//  1. Digulir SEKALI saja (60 ms setelah render) -- padahal setelah itu
//     tata letak masih bergeser: judul Garis Besar disisipkan async,
//     kotak Pokok Kitab/Media terkait muncul belakangan, tinggi kotak
//     kolom dihitung ulang (recalcReaderPanesHeight), dan tiap ayat
//     masih animasi naik 10px. Hasilnya posisi akhir meleset.
//  2. Cuma elemen "v-<id>" bahasa PERTAMA yang digulir. Di mode kolom
//     bebas (tiap kolom kotak scroll sendiri) kolom 2/3 tidak ikut ke
//     ayat itu -- malah diseret persentase oleh Sync.
//
// Perbaikan: tiap kolom/baris dicari lewat NOMOR AYAT-nya, digulir
// ULANG beberapa kali sampai tata letak tenang (berhenti otomatis kalau
// pengguna mulai menggulir sendiri), dan Sync ditahan sebentar supaya
// tidak menimpa hasilnya.
// ------------------------------------------------------------
let _verseJump = null; // { verse, id } -- lompat yang sedang "dijaga"
let _verseJumpSeq = 0;
let _verseJumpCancelWired = false;

function findVerseBlocksInReader_(verseNum) {
  const wrap = el("readerVerses");
  if (!wrap) return [];
  const want = String(verseNum);
  return Array.from(wrap.querySelectorAll(".verse-block")).filter((b) => {
    const n = b.querySelector(".verse-num-btn, .verse-num[data-verse-num]");
    return n && n.textContent.trim() === want;
  });
}

function applyVerseJump_() {
  const j = _verseJump;
  if (!j) return;
  const blocks = findVerseBlocksInReader_(j.verse);
  if (!blocks.length) return;
  // Tahan penyeretan Sync (lihat wireColumnPaneSync) supaya scroll yang
  // kita atur di sini tidak "diratakan" per persentase oleh kolom lain.
  window._readerVerseJumpLock = Date.now() + 600;

  const pageBlocks = [];
  const paneBlocks = [];
  blocks.forEach((b) => {
    const body = b.closest(".reader-col-pane-body");
    if (body) paneBlocks.push({ b, body }); else pageBlocks.push(b);
  });

  if (paneBlocks.length) {
    // Mode kolom bebas: gulir kotak scroll TIAP kolom ke ayatnya, dengan
    // awal ayat di ketinggian SAMA di semua kolom (lebih enak dibaca
    // berdampingan). Ayat yang lebih panjang dari kotak tetap diawali
    // dari atas kotak.
    const maxH = Math.max.apply(null, paneBlocks.map((x) => x.b.getBoundingClientRect().height));
    const boxH = Math.min.apply(null, paneBlocks.map((x) => x.body.clientHeight));
    const topOffset = Math.min(boxH * 0.25, Math.max(0, (boxH - maxH) / 2));
    paneBlocks.forEach(({ b, body }) => {
      const delta = (b.getBoundingClientRect().top - body.getBoundingClientRect().top) - topOffset;
      if (Math.abs(delta) > 2) body.scrollTop += delta;
    });
  }

  if (pageBlocks.length) {
    // 1 kolom / grid sejajar / atas-bawah: gulir halaman. Yang diposisikan
    // adalah SATU KELOMPOK (semua bahasa ayat ini, mis. 3 baris di mode
    // atas-bawah) supaya seluruhnya tampak, bukan cuma baris pertama.
    let gTop = Infinity, gBottom = -Infinity;
    pageBlocks.forEach((b) => {
      const r = b.getBoundingClientRect();
      if (r.top < gTop) gTop = r.top;
      if (r.bottom > gBottom) gBottom = r.bottom;
    });
    const header = document.querySelector(".app-header");
    const headerH = header ? header.offsetHeight : 0;
    const avail = Math.max(0, window.innerHeight - headerH);
    const gap = Math.max(0, (avail - (gBottom - gTop)) / 2);
    const delta = gTop - headerH - gap;
    if (Math.abs(delta) > 2) window.scrollBy({ top: delta, left: 0, behavior: "auto" });
  }
}

// Dipanggil oleh hal-hal yang menggeser tata letak SESUDAH render
// (judul Garis Besar, kotak media, hitung ulang tinggi kolom).
function reapplyVerseJump_() {
  if (_verseJump) applyVerseJump_();
}

function startVerseJump_(verseNum) {
  const id = ++_verseJumpSeq;
  _verseJump = { verse: verseNum, id };
  if (!_verseJumpCancelWired) {
    _verseJumpCancelWired = true;
    // Pengguna mulai menggulir/menyentuh sendiri -> jangan ditarik balik.
    ["wheel", "touchstart", "mousedown", "keydown"].forEach((evt) => {
      document.addEventListener(evt, () => { _verseJump = null; }, { capture: true, passive: true });
    });
  }
  const run = () => {
    if (_verseJump && _verseJump.id === id) applyVerseJump_();
  };
  requestAnimationFrame(run);
  [60, 200, 450, 900, 1500, 2500].forEach((ms) => setTimeout(run, ms));
  // Berhenti "menjaga" setelah tata letak pasti tenang.
  setTimeout(() => { if (_verseJump && _verseJump.id === id) _verseJump = null; }, 3200);
}

// Dipakai baik oleh strip lompat ayat MAUPUN navigasi Ayat
// Sebelumnya/Berikutnya -- navigasi biasa (BUKAN dari "Catatan Saya" /
// hasil pencarian catatan), jadi catatan TIDAK dibuka otomatis (lihat
// highlightVerseOpenNote di buildVerseBlock()).
function jumpToVerse(vnum) {
  if (!currentBookNum || !currentChapter) return;
  renderChapter(currentBookNum, currentChapter, vnum);
}

// Menampilkan/menyembunyikan & mengisi baris "◀ Ayat Sebelumnya / Ayat
// Berikutnya ▶" -- HANYA terlihat di mode "🔎 1 Ayat Saja". Di batas
// pasal (ayat pertama/terakhir), otomatis lanjut ke ayat TERAKHIR pasal
// sebelumnya / ayat PERTAMA pasal berikutnya (kalau pasal itu ada),
// supaya bisa terus membaca maju/mundur tanpa harus kembali ke menu
// kitab dulu.
function updateVerseNavRow(fullChapterVerses, verseMode) {
  const row = el("verseNavRow");
  if (!row) return;
  if (verseMode !== "verse") {
    row.hidden = true;
    return;
  }
  row.hidden = false;

  const verseNums = fullChapterVerses.map((v) => v.verse).sort((a, b) => a - b);
  const idx = verseNums.indexOf(currentSingleVerse);
  const chapters = getChaptersForBook(currentLang, currentBookNum);
  const chapterIdx = chapters.indexOf(currentChapter);

  const label = el("verseNavLabel");
  if (label) label.textContent = `Ayat ${currentSingleVerse} dari ${verseNums.length}`;

  const prevBtn = el("prevVerseBtn");
  const nextBtn = el("nextVerseBtn");
  const hasPrevChapter = chapterIdx > 0;
  const hasNextChapter = chapterIdx !== -1 && chapterIdx < chapters.length - 1;

  if (prevBtn) {
    prevBtn.disabled = idx <= 0 && !hasPrevChapter;
    prevBtn.onclick = () => {
      if (idx > 0) {
        jumpToVerse(verseNums[idx - 1]);
      } else if (hasPrevChapter) {
        // Ke pasal sebelumnya, mulai dari ayat TERAKHIRnya
        const prevChapterVerses = getChapterVerses(currentLang, currentBookNum, chapters[chapterIdx - 1]);
        const lastVerse = prevChapterVerses.length ? prevChapterVerses[prevChapterVerses.length - 1].verse : 1;
        renderChapter(currentBookNum, chapters[chapterIdx - 1], lastVerse);
      }
    };
  }
  if (nextBtn) {
    nextBtn.disabled = idx === -1 || (idx >= verseNums.length - 1 && !hasNextChapter);
    nextBtn.onclick = () => {
      if (idx !== -1 && idx < verseNums.length - 1) {
        jumpToVerse(verseNums[idx + 1]);
      } else if (hasNextChapter) {
        // Ke pasal berikutnya, mulai dari ayat PERTAMAnya
        renderChapter(currentBookNum, chapters[chapterIdx + 1], null);
      }
    };
  }
}

// Kontrol mode tampilan ayat (menu ⋮ → 👁️ Tampilan Ayat): "📖 Seluruh
// Pasal" (default, perilaku lama) atau "🔎 1 Ayat Saja". Dipanggil sekali
// dari afterDataReady(), sama seperti initColumnsControl().
function initVerseModeControl() {
  const group = el("verseModeBtnGroup");
  if (!group) return;
  const btns = group.querySelectorAll(".columns-btn");

  function applyUI(mode) {
    btns.forEach((b) => b.classList.toggle("active", b.dataset.verseMode === mode));
  }
  applyUI(getSetting(currentUser, "verseDisplayMode") || "chapter");

  btns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const mode = btn.dataset.verseMode;
      applyUI(mode);
      setSetting(currentUser, "verseDisplayMode", mode);
      if (mode === "verse" && !currentSingleVerse && highlightVerse) currentSingleVerse = highlightVerse;
      if (currentBookNum && currentChapter) {
        renderChapter(currentBookNum, currentChapter, mode === "verse" ? currentSingleVerse : highlightVerse);
      }
    });
  });
}

// ------------------------------------------------------------
// 7) PENCARIAN — referensi ayat ATAU kata, sepenuhnya di lokal
// ------------------------------------------------------------
function parseReference(query) {
  const q = query.trim().toLowerCase().replace(/\./g, "");
  const m = q.match(/^(.*?)(\d+)(?::(\d+)(?:-(\d+))?)?$/);
  if (!m) return null;
  const bookPart = m[1].trim().replace(/\s+/g, " ");
  const chapter = parseInt(m[2], 10);
  const verseStart = m[3] ? parseInt(m[3], 10) : null;
  const verseEnd = m[4] ? parseInt(m[4], 10) : null;
  if (!bookPart) return null;

  let book = BOOK_ALIAS_INDEX[bookPart];
  if (!book) {
    const candidates = Object.keys(BOOK_ALIAS_INDEX).filter((a) => a.startsWith(bookPart));
    if (candidates.length) book = BOOK_ALIAS_INDEX[candidates[0]];
  }
  if (!book) return null;

  return { book, chapter, verseStart, verseEnd };
}

// Menyorot SEMUA kemunculan kata/frasa yang ditemukan (bukan cuma yang
// pertama), supaya sesuai permintaan "kata yang ditemukan di-highlight".
function highlightAllMatches(text, query) {
  const q = query.trim();
  if (!q) return text;
  const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const re = new RegExp(escaped, "gi");
  return text.replace(re, (m) => "<mark>" + m + "</mark>");
}

// Menghitung berapa kali `query` PERSIS muncul di dalam `text` (bisa lebih
// dari satu kali dalam satu ayat/catatan yang sama) -- dipakai supaya hasil
// pencarian bisa menampilkan "jumlah kata persis ditemukan", bukan cuma
// jumlah ayat/baris yang mengandungnya.
function countExactOccurrences(text, query) {
  const q = query.trim();
  if (!q || !text) return 0;
  const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const re = new RegExp(escaped, "gi");
  const m = text.match(re);
  return m ? m.length : 0;
}
// (dipertahankan sebagai alias supaya kode lama yang masih memanggil
// highlightMatch tidak rusak)
function highlightMatch(text, query) {
  return highlightAllMatches(text, query);
}

let lastKeywordQuery = ""; // dipakai saat opsi bahasa/cakupan pencarian diubah

// Mode pencarian: "normal" (cepat, dibatasi) atau "max" (semua hasil, bisa
// lambat kalau katanya sangat umum -- ada kata yang bisa ketemu sampai
// ratusan ribu kali). Default selalu "normal" tiap kali dibuka; tidak
// disimpan permanen supaya orang tidak lupa sedang di mode lambat.
let searchResultMode = "normal";
const SEARCH_CAP_NORMAL = 1000;
const SEARCH_CAP_MAX = 100000;

// ==== FILTER KITAB PENCARIAN (v70) ====
// Pilihan "Kitab:" di pencarian dulu hanya 3 (Semua / PL / PB). Sekarang juga ada KELOMPOK kitab (Taurat, Injil,
// Nabi Kecil, Jantung Alkitab, dst), SATU kitab saja, dan "Pilih kitab sendiri" (centang bebas, tersimpan di perangkat).
// Nilai pilihan: "__all__" | "PL" | "PB" | "grp:<kunci>" | "book:<nomor>" | "custom".
const _bookRange_ = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
const SEARCH_BOOK_GROUPS = [
  { key: "taurat", label: "Taurat (Kejadian–Ulangan)", nums: _bookRange_(1, 5) },
  { key: "sejarahPL", label: "Kitab Sejarah PL (Yosua–Ester)", nums: _bookRange_(6, 17) },
  { key: "puisi", label: "Kitab Puisi/Hikmat (Ayub–Kidung Agung)", nums: _bookRange_(18, 22) },
  { key: "nabiBesar", label: "Nabi Besar (Yesaya–Daniel)", nums: _bookRange_(23, 27) },
  { key: "nabiKecil", label: "Nabi Kecil (Hosea–Maleakhi)", nums: _bookRange_(28, 39) },
  { key: "injil", label: "Injil (Matius, Markus, Lukas, Yohanes)", nums: _bookRange_(40, 43) },
  { key: "paulus", label: "Surat-surat Paulus (Roma–Filemon)", nums: _bookRange_(45, 57) },
  { key: "jantung", label: "Jantung Alkitab (Galatia, Efesus, Filipi, Kolose)", nums: _bookRange_(48, 51) },
  { key: "umum", label: "Surat-surat Umum (Ibrani–Yudas)", nums: _bookRange_(58, 65) },
];
const SEARCH_CUSTOM_BOOKS_KEY = "book_searchCustomBooks";
function getSearchCustomBooks_() {
  try {
    const a = JSON.parse(localStorage.getItem(SEARCH_CUSTOM_BOOKS_KEY) || "[]");
    return Array.isArray(a) ? a.map(Number).filter((n) => n >= 1 && n <= 66) : [];
  } catch (e) { return []; }
}
function setSearchCustomBooks_(nums) {
  try { localStorage.setItem(SEARCH_CUSTOM_BOOKS_KEY, JSON.stringify(Array.from(new Set(nums)).sort((a, b) => a - b))); } catch (e) { /* abaikan */ }
}
// null = semua kitab (tidak disaring); selain itu Set nomor kitab yang diizinkan.
function searchBookSet_(key) {
  const k = key || "__all__";
  if (k === "PL" || k === "PB") return new Set(BOOKS.filter((b) => b.testament === k).map((b) => b.num));
  if (k.indexOf("grp:") === 0) {
    const g = SEARCH_BOOK_GROUPS.find((x) => "grp:" + x.key === k);
    return g ? new Set(g.nums) : null;
  }
  if (k.indexOf("book:") === 0) return new Set([parseInt(k.slice(5), 10)]);
  if (k === "custom") return new Set(getSearchCustomBooks_());
  return null;
}
// Nama pilihan untuk judul hasil ("" untuk Semua Alkitab).
function searchBookLabel_(key) {
  const k = key || "__all__";
  if (k === "__all__") return "";
  if (k === "PL") return "Perjanjian Lama";
  if (k === "PB") return "Perjanjian Baru";
  if (k === "custom") return "kitab pilihan sendiri (" + getSearchCustomBooks_().length + " kitab)";
  if (k.indexOf("grp:") === 0) { const g = SEARCH_BOOK_GROUPS.find((x) => "grp:" + x.key === k); return g ? g.label : ""; }
  if (k.indexOf("book:") === 0) { const b = BOOKS.find((x) => x.num === parseInt(k.slice(5), 10)); return b ? b.name : ""; }
  return "";
}
// ==== /FILTER KITAB PENCARIAN ====

// scope: "verse" | "notes" | "both". lang: kode bahasa, atau "__all__" untuk semua bahasa.
// testament: "__all__" | "PL" | "PB" -- menyaring hasil AYAT saja berdasar Perjanjian
// Lama/Baru kitabnya (lihat BOOKS di js/books.js, field "testament").
//
// PENTING (diperbaiki): field pencarian "catatan" di sini SELALU mengacu ke
// kolom Note pada SHEET ALKITAB -- field TERAKHIR dari 8 kolom sheet "Isi
// Alkitab" (Bahasa; Verse ID; Book Name; Book Number; Chapter; Verse; Text;
// Note) -- yaitu catatan kaki bawaan Alkitab itu sendiri, BUKAN catatan
// pribadi pengguna (catatan pribadi punya menu & pencarian sendiri lewat
// "🗒️ Catatan Saya"). Dulu opsi ke-3 keliru mencari di catatan pribadi
// (searchInPersonalNotes), sehingga kata yang jelas ADA di kolom Note sheet
// tidak pernah ketemu -- sekarang dibetulkan supaya ketiga opsi konsisten:
//   1. Ayat                -> hanya teks ayat
//   2. Ayat + Catatan Kaki -> teks ayat DAN kolom Note
//   3. Catatan Kaki        -> hanya kolom Note
function runKeywordSearch(query, lang, scope, testament, mode) {
  const q = query.trim().toLowerCase();
  if (q.length < 2) return { verseResults: [], noteResults: [] };
  const useLang = lang || currentLang;
  const useScope = scope || "verse";
  const useTestament = testament || "__all__";
  const cap = mode === "max" ? SEARCH_CAP_MAX : SEARCH_CAP_NORMAL;

  // v69 -- kueri nomor Strong (H3117, {H3117}, (H8802), {(H8802)}): cari di SEMUA ayat yang punya
  // nomor Strong (KJV), tidak peduli bahasa yang sedang dipilih -- hanya KJV yang memuatnya.
  const strongId = typeof parseStrongQuery === "function" ? parseStrongQuery(query) : null;
  if (strongId) {
    let pool = bibleData.filter((v) => v.strongText);
    const strongBooks = searchBookSet_(useTestament);
    if (strongBooks) pool = pool.filter((v) => strongBooks.has(v.bookNumber));
    const verseResults = pool.filter((v) => verseHasStrong(v, strongId)).slice(0, cap);
    return { verseResults, noteResults: [], cap, strongId };
  }

  function filteredPool() {
    let pool = useLang === "__all__" ? bibleData : bibleData.filter((v) => v.lang === useLang);
    const allowedBooks = searchBookSet_(useTestament);
    if (allowedBooks) pool = pool.filter((v) => allowedBooks.has(v.bookNumber));
    return pool;
  }

  let verseResults = [];
  if (useScope === "verse" || useScope === "both") {
    verseResults = filteredPool().filter((v) => v.text.toLowerCase().includes(q)).slice(0, cap);
  }

  let noteResults = [];
  if (useScope === "both" || useScope === "notes") {
    // Dicari di teks polosnya (tag HTML dibuang dulu) supaya markup <p>/<FR>
    // dst dari kolom Note tidak mengganggu pencocokan kata.
    noteResults = searchInBibleNotes(filteredPool(), q, cap);
  }
  return { verseResults, noteResults, cap };
}

// Mencari di kolom Note pada SHEET ALKITAB (catatan/penjelasan per ayat yang
// datang dari Google Sheet, field terakhir: Bahasa;Verse ID;Book Name;
// Book Number;Chapter;Verse;Text;Note) -- ini yang tampil sebagai badge 📝
// di layar baca pasal. `pool` sudah difilter bahasa & Perjanjian sesuai opsi
// pencarian yang aktif.
function searchInBibleNotes(pool, q, cap) {
  const out = [];
  for (const v of pool) {
    if (!v.note || !v.note.trim()) continue;
    const plain = noteHtmlToPlainText(v.note);
    if (plain.toLowerCase().includes(q)) {
      out.push({ verseId: v.id, note: plain, verse: v, isPersonal: false });
      if (out.length >= (cap || SEARCH_CAP_NORMAL)) break;
    }
  }
  return out;
}

// Mencari di catatan pribadi milik pengguna yang sedang login (js/notes.js).
// Catatan: TIDAK dipakai lagi oleh kotak pencarian utama (lihat penjelasan
// di runKeywordSearch() di atas) -- catatan pribadi sudah punya tempatnya
// sendiri di menu "🗒️ Catatan Saya" (semua catatan langsung terlihat di
// sana tanpa perlu dicari). Fungsi ini dibiarkan ada kalau-kalau dibutuhkan lagi nanti.
function searchInPersonalNotes(q, cap) {
  const notes = loadLocalNotes(currentUser);
  const out = [];
  Object.keys(notes).forEach((verseId) => {
    const entry = notes[verseId];
    if (entry && entry.note && entry.note.toLowerCase().includes(q)) {
      out.push({ verseId, note: entry.note, verse: verseById[verseId] || null, isPersonal: true });
    }
  });
  return out.slice(0, cap || SEARCH_CAP_NORMAL);
}

function setSearchMode(mode) {
  searchResultMode = mode === "max" ? "max" : "normal";
  if (el("searchModeNormal")) el("searchModeNormal").classList.toggle("active", searchResultMode === "normal");
  if (el("searchModeMax")) el("searchModeMax").classList.toggle("active", searchResultMode === "max");
  if (lastKeywordQuery) handleSearch(lastKeywordQuery, true);
}

// v70 -- isi pilihan "Kitab:" (Semua/PL/PB + kelompok + pilih sendiri + satu kitab).
function buildSearchBookOptions_(sel) {
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  sel.innerHTML =
    '<option value="__all__">Semua Alkitab</option>' +
    '<option value="PL">Perjanjian Lama</option>' +
    '<option value="PB">Perjanjian Baru</option>' +
    '<optgroup label="Kelompok kitab">' +
    SEARCH_BOOK_GROUPS.map((g) => '<option value="grp:' + g.key + '">' + esc(g.label) + "</option>").join("") +
    "</optgroup>" +
    '<optgroup label="Pilih sendiri"><option value="custom">✏️ Pilih kitab sendiri…</option></optgroup>' +
    '<optgroup label="Satu kitab saja">' +
    BOOKS.map((b) => '<option value="book:' + b.num + '">' + esc(b.name) + "</option>").join("") +
    "</optgroup>";
}

// v70 -- panel centang "Pilih kitab sendiri" (muncul di bawah baris opsi saat pilihan = custom).
function syncSearchCustomPanel_() {
  const sel = el("searchTestamentSelect");
  const row = el("searchOptionsRow");
  if (!sel || !row) return;
  let panel = el("searchCustomBooksPanel");
  if (sel.value !== "custom") { if (panel) panel.hidden = true; return; }
  if (!panel) {
    panel = document.createElement("div");
    panel.id = "searchCustomBooksPanel";
    panel.className = "search-custom-books";
    row.insertAdjacentElement("afterend", panel);
  }
  panel.hidden = false;
  const chosen = new Set(getSearchCustomBooks_());
  const rerun = () => { if (lastKeywordQuery) handleSearch(lastKeywordQuery, true); };
  const commit = (nums) => { setSearchCustomBooks_(nums); syncSearchCustomPanel_(); rerun(); };
  panel.innerHTML = "";
  const bar = document.createElement("div");
  bar.className = "search-custom-books-bar";
  const presets = [
    ["PL", "PL", () => BOOKS.filter((b) => b.testament === "PL").map((b) => b.num)],
    ["PB", "PB", () => BOOKS.filter((b) => b.testament === "PB").map((b) => b.num)],
  ].concat(SEARCH_BOOK_GROUPS.map((g) => [g.key, g.label.split(" (")[0], () => g.nums]));
  const addBtn = (label, title, fn) => {
    const b = document.createElement("button");
    b.type = "button"; b.className = "chip-btn small"; b.textContent = label; b.title = title; b.addEventListener("click", fn);
    bar.appendChild(b);
  };
  presets.forEach(([k, label, getNums]) => addBtn("+ " + label, "Tambahkan " + label + " ke pilihan", () => commit([...chosen, ...getNums()])));
  addBtn("Kosongkan", "Hapus semua centang", () => commit([]));
  panel.appendChild(bar);
  const grid = document.createElement("div");
  grid.className = "search-custom-books-grid";
  BOOKS.forEach((b) => {
    const lab = document.createElement("label");
    const cb = document.createElement("input");
    cb.type = "checkbox"; cb.checked = chosen.has(b.num);
    cb.addEventListener("change", () => { cb.checked ? chosen.add(b.num) : chosen.delete(b.num); setSearchCustomBooks_([...chosen]); updateCount(); rerun(); });
    lab.appendChild(cb); lab.appendChild(document.createTextNode(" " + b.name));
    grid.appendChild(lab);
  });
  panel.appendChild(grid);
  const count = document.createElement("div");
  count.className = "search-custom-books-count";
  panel.appendChild(count);
  function updateCount() { count.textContent = chosen.size ? chosen.size + " kitab dipilih" : "Belum ada kitab dicentang — hasil pencarian akan kosong."; }
  updateCount();
}

function initSearchOptions() {
  const langSel = el("searchLangSelect");
  const scopeSel = el("searchScopeSelect");
  const testamentSel = el("searchTestamentSelect");
  if (!langSel || !scopeSel) return;
  langSel.innerHTML = '<option value="__all__">Semua Bahasa</option>' +
    CONFIG.LANGUAGES.filter((l) => verseIndex[l.code])
      .map((l) => `<option value="${l.code}">${l.label}</option>`)
      .join("");
  langSel.value = currentLang || "__all__";
  scopeSel.value = "verse";
  if (testamentSel) {
    buildSearchBookOptions_(testamentSel);
    testamentSel.value = "__all__";
    if (!testamentSel.dataset.customWired) {
      testamentSel.dataset.customWired = "1";
      testamentSel.addEventListener("change", syncSearchCustomPanel_);
    }
    syncSearchCustomPanel_();
  }
  searchResultMode = "normal";
  const rerun = () => {
    if (lastKeywordQuery) handleSearch(lastKeywordQuery, true);
  };
  langSel.addEventListener("change", rerun);
  scopeSel.addEventListener("change", rerun);
  if (testamentSel) testamentSel.addEventListener("change", rerun);
  if (el("searchModeNormal") && !el("searchModeNormal").dataset.wired) {
    el("searchModeNormal").dataset.wired = "1";
    el("searchModeNormal").addEventListener("click", () => setSearchMode("normal"));
  }
  if (el("searchModeMax") && !el("searchModeMax").dataset.wired) {
    el("searchModeMax").dataset.wired = "1";
    el("searchModeMax").addEventListener("click", () => setSearchMode("max"));
  }
  if (el("searchModeNormal")) el("searchModeNormal").classList.toggle("active", searchResultMode === "normal");
  if (el("searchModeMax")) el("searchModeMax").classList.toggle("active", searchResultMode === "max");
}

// Pencarian gabungan beberapa referensi sekaligus, dipisah titik-koma atau
// baris baru, mis. "matius 1:1; wahyu 2:2" — menampilkan tiap ayat yang
// ditemukan sebagai daftar hasil (bukan pasal penuh).
function handleMultiReferenceSearch(query) {
  const parts = query.split(/[;\n]+/).map((p) => p.trim()).filter(Boolean);
  if (parts.length < 2) return false;

  const refs = parts.map((p) => ({ raw: p, ref: parseReference(p) }));
  const validCount = refs.filter((r) => r.ref).length;
  if (validCount < 2) return false; // bukan daftar referensi -> biarkan pencarian biasa yang menangani

  hideAllPanels();
  el("searchResults").hidden = false;
  if (el("searchOptionsRow")) el("searchOptionsRow").hidden = true;
  el("searchResultsTitle").textContent = `Hasil untuk ${validCount} referensi (${parts.length - validCount ? (parts.length - validCount) + " tidak dikenali" : "semua ditemukan"})`;
  const list = el("searchResultsList");
  list.innerHTML = "";

  refs.forEach(({ raw, ref }) => {
    if (!ref) {
      const p = document.createElement("div");
      p.className = "result-item";
      p.innerHTML = `<div class="result-ref">“${raw}”</div><div class="result-text">Referensi tidak dikenali.</div>`;
      list.appendChild(p);
      return;
    }
    if (!bookAvailableInLang(currentLang, ref.book.num)) {
      const p = document.createElement("div");
      p.className = "result-item";
      p.innerHTML = `<div class="result-ref">${ref.book.name} ${ref.chapter}${ref.verseStart ? ":" + ref.verseStart : ""}</div><div class="result-text">Tidak tersedia dalam bahasa yang aktif.</div>`;
      list.appendChild(p);
      return;
    }
    const verses = getChapterVerses(currentLang, ref.book.num, ref.chapter);
    const vStart = ref.verseStart || 1;
    const vEnd = ref.verseEnd || vStart;
    const matched = ref.verseStart
      ? verses.filter((v) => v.verse >= vStart && v.verse <= vEnd)
      : verses; // tanpa nomor ayat -> seluruh pasal

    if (!matched.length) {
      const p = document.createElement("div");
      p.className = "result-item";
      p.innerHTML = `<div class="result-ref">${ref.book.name} ${ref.chapter}${ref.verseStart ? ":" + ref.verseStart : ""}</div><div class="result-text">Ayat tidak ditemukan.</div>`;
      list.appendChild(p);
      return;
    }
    const displayName = matched[0].bookName || ref.book.name;
    const btn = document.createElement("button");
    btn.className = "result-item";
    btn.innerHTML = `
      <div class="result-ref">${displayName} ${ref.chapter}:${matched.map((v) => v.verse).join(",")}</div>
      <div class="result-text">${matched.map((v) => v.text).join(" ")}</div>
    `;
    btn.addEventListener("click", () => renderChapter(ref.book.num, ref.chapter, matched[0].verse));
    list.appendChild(btn);
  });

  return true;
}

// `isOptionChange` = true kalau dipanggil ulang gara-gara opsi bahasa/cakupan
// diubah (supaya tidak dianggap query referensi/multi-referensi baru lagi).
// v69 -- hasil pencarian nomor Strong: teks KJV lengkap dengan nomornya; nomor yang dicari disorot.
function strongResultHtml_(v, strongId) {
  const html = strongTextToHtml(v.strongText);
  return html.replace(/<sup class="(strong-tag(?: strong-tense)?)" data-strong="([HG]\d+)">/g, (m, cls, id) => (id === strongId ? '<sup class="' + cls + ' strong-hit" data-strong="' + id + '">' : m));
}
// Tekan nomor Strong di teks ayat -> isi kotak cari & tampilkan semua ayat yang memuatnya.
function searchStrongNumber_(id) {
  if (!id) return;
  const inp = el("searchInput");
  if (inp) inp.value = id;
  handleSearch(id);
}
function handleSearch(rawQuery, isOptionChange) {
  const query = rawQuery.trim();
  if (!query) return;

  const isStrongQuery_ = typeof parseStrongQuery === "function" && !!parseStrongQuery(query); // v69: "H3117" bukan referensi kitab
  if (!isOptionChange && !isStrongQuery_) {
    if (handleMultiReferenceSearch(query)) return;

    const ref = parseReference(query);
    if (ref) {
      if (!bookAvailableInLang(currentLang, ref.book.num)) {
        showLangUnavailable();
        return;
      }
      renderChapter(ref.book.num, ref.chapter, ref.verseStart || null);
      logActivity("Pencarian", query);
      return;
    }
  }

  lastKeywordQuery = query;
  const langSel = el("searchLangSelect");
  const scopeSel = el("searchScopeSelect");
  const testamentSel = el("searchTestamentSelect");
  const lang = (langSel && langSel.value) || currentLang;
  const scope = (scopeSel && scopeSel.value) || "verse";
  const testament = (testamentSel && testamentSel.value) || "__all__";

  const { verseResults, noteResults, cap, strongId } = runKeywordSearch(query, lang, scope, testament, searchResultMode);
  const total = verseResults.length + noteResults.length;

  hideAllPanels();
  el("searchResults").hidden = false;
  if (el("searchOptionsRow")) el("searchOptionsRow").hidden = false;
  if (!isOptionChange) initSearchOptions(); // isi ulang pilihan bahasa (baru diketahui setelah data siap)
  if (langSel) langSel.value = lang;
  if (scopeSel) scopeSel.value = scope;
  if (testamentSel) { testamentSel.value = testament; syncSearchCustomPanel_(); }
  if (el("searchModeNormal")) el("searchModeNormal").classList.toggle("active", searchResultMode === "normal");
  if (el("searchModeMax")) el("searchModeMax").classList.toggle("active", searchResultMode === "max");

  const isCapped = verseResults.length === cap || noteResults.length === cap;
  const cappedNote = isCapped ? "+" : "";
  // Jumlah kata PERSIS "query" muncul, dijumlahkan dari semua ayat + catatan
  // yang ketemu (satu ayat/catatan bisa mengandung kata itu lebih dari sekali).
  const exactWordCount = strongId
    ? verseResults.reduce((sum, v) => sum + (v.strongText.match(new RegExp("\u0002\\(?" + strongId + "\\)?\u0002", "g")) || []).length, 0)
    : verseResults.reduce((sum, v) => sum + countExactOccurrences(v.text, query), 0) +
      noteResults.reduce((sum, n) => sum + countExactOccurrences(n.note, query), 0);
  const modeHint = isCapped && searchResultMode === "normal"
    ? ` — tekan tombol ⚡ Maks di atas untuk melihat semua hasil (bisa lebih lambat)`
    : "";
  el("searchResultsTitle").textContent = strongId
    ? `Nomor Strong ${strongId} — ${total}${cappedNote} ayat ditemukan · muncul ${exactWordCount}${cappedNote} kali (KJV)` + (searchBookLabel_(testament) ? ` · di ${searchBookLabel_(testament)}` : "") + modeHint
    : `Hasil pencarian “${query}” — ${total}${cappedNote} ditemukan` +
    (scope === "both" ? ` (${verseResults.length} di ayat, ${noteResults.length} di catatan kaki)` : "") +
    ` · kata "${query}" muncul persis ${exactWordCount}${cappedNote} kali` + (searchBookLabel_(testament) ? ` · di ${searchBookLabel_(testament)}` : "") + modeHint;
  const list = el("searchResultsList");
  list.innerHTML = "";

  if (!isOptionChange) logActivity("Pencarian", query);

  if (total === 0) {
    const p = document.createElement("p");
    p.textContent = "Tidak ditemukan. Coba kata lain, atau gunakan format referensi seperti “kejadian 1:1”.";
    list.appendChild(p);
    return;
  }

  verseResults.forEach((v) => {
    const book = BOOKS.find((b) => b.num === v.bookNumber);
    const langLabel = lang === "__all__" ? ` · ${langLabelFor(v.lang)}` : "";
    const btn = document.createElement("button");
    btn.className = "result-item";
    btn.innerHTML = `
      <div class="result-ref">${v.bookName || (book ? book.name : "")} ${v.chapter}:${v.verse}${langLabel}</div>
      <div class="result-text">${strongId ? strongResultHtml_(v, strongId) : highlightAllMatches(v.text, query)}</div>
    `;
    btn.addEventListener("click", () => {
      currentLang = v.lang;
      if (langSelectEl()) langSelectEl().value = v.lang;
      renderChapter(v.bookNumber, v.chapter, v.verse);
    });
    list.appendChild(btn);
  });

  noteResults.forEach((n) => {
    const btn = document.createElement("button");
    btn.className = "result-item";
    const ref = n.verse ? `${n.verse.bookName} ${n.verse.chapter}:${n.verse.verse}` : n.verseId;
    const tag = "(catatan kaki)";
    btn.innerHTML = `
      <div class="result-ref">📝 ${ref} <span class="result-note-tag">${tag}</span></div>
      <div class="result-text">${highlightAllMatches(n.note, query)}</div>
    `;
    btn.addEventListener("click", () => {
      if (n.verse) {
        currentLang = n.verse.lang;
        if (langSelectEl()) langSelectEl().value = n.verse.lang;
        renderChapter(n.verse.bookNumber, n.verse.chapter, n.verse.verse, { openNote: true }); // hasil pencarian CATATAN -- memang diminta buka catatannya
      }
    });
    list.appendChild(btn);
  });
}

function langSelectEl() {
  return el("langSelect");
}

// ------------------------------------------------------------
// 8) RENCANA BACA
// ------------------------------------------------------------
async function showPlanPanel() {
  hideAllPanels();
  el("planPanel").hidden = false;
  logActivity("Rencana Baca");
  renderPlanPanel();
  // tarik progres terbaru dari Google Sheet (kalau dikonfigurasi) lalu
  // gambar ulang panel kalau ternyata ada versi lebih baru dari perangkat lain
  await refreshPlanFromRemote(currentUser);
  // BARU (20 Sep 2026) -- ikut tarik progres Rencana Multi-Jalur (js/plans-multi.js)
  try {
    if (typeof PlansMulti !== "undefined") await PlansMulti.refreshFromRemote(currentUser);
  } catch (e) { /* sinkron opsional -- panel tetap tampil dari data lokal */ }
  if (!el("planPanel").hidden) renderPlanPanel();
}

function renderPlanPanel() {
  const plan = loadPlan(currentUser);
  const container = el("planPanel");
  container.innerHTML = "";

  const title = document.createElement("h2");
  title.textContent = "Rencana Baca";
  container.appendChild(title);

  // BARU (20 Sep 2026) -- kalau pengguna sudah punya Rencana Multi-Jalur
  // (js/plans-multi.js), itu yang ditampilkan. Rencana lama TIDAK dihapus:
  // begitu Rencana Multi-Jalur diganti/dihapus, tampilan kembali ke rencana
  // lama (kalau ada) atau ke daftar pilihan rencana di bawah ini.
  if (typeof PlansMulti !== "undefined" && PlansMulti.renderDetail(container)) return;

  if (!plan) {
    renderPlanChooser(container);
  } else {
    renderPlanDetail(container, plan);
  }
}

// BARU (15 Sep 2026, permintaan operator) -- dialog "Atur Tanggal Mulai"
// sebelum rencana baca dibuat: Hari Ini / 1 Januari tahun ini / tanggal
// bebas (termasuk yang SUDAH LEWAT). Kalau tanggal yang dipilih ada di
// masa lalu, dihitung berapa hari sudah "seharusnya" terbaca sampai hari
// ini -- operator lalu memilih (lewat centang, bukan langkah terpisah):
//   - DICENTANG (bawaan) -- hari-hari yang terlewat itu langsung
//     ditandai selesai, jadi begitu rencana dibuat operator langsung ada
//     di "Hari ke-N" yang sesuai hari ini (contoh operator: rencana
//     setahun, baru diisi 15 Sep -> ~8 bulan lebih otomatis tercentang).
//   - TIDAK dicentang -- semua hari TETAP kosong (belum tercentang),
//     operator mulai membaca dari Hari 1 apa adanya walau tanggalnya
//     sudah lewat jauh (dipakai kalau memang niatnya "ketinggalan,
//     tapi tetap mau baca urut dari awal").
// Overlay HTML: #planStartOverlay (index.html, gaya sama seperti
// #collectionNamePicker -- class .guest-modal-overlay/.guest-modal-box).
// DIPERLUAS (15 Sep 2026) -- `def` cukup berisi { label, days }, dan
// `onConfirm(startDate, markCatchupDone)` boleh diisi supaya dialog yang
// SAMA bisa dipakai untuk tiga hal sekaligus, tidak ditulis ulang:
//   1. Membuat rencana baca biasa (PLAN_DEFINITIONS)   -> createPlanFromDef_
//   2. Membuat rencana 🎧 Bacaan Bersuara (sheet MP3/MP4/YouTube)
//   3. MENGUBAH tanggal mulai rencana yang SUDAH berjalan (tombol
//      "📅 Ubah Tanggal Mulai" di panel rencana) -- ini yang membuat
//      pilihan "mau langsung diselesaikan sampai hari ini atau tidak"
//      bisa diubah KAPAN SAJA, bukan cuma sekali saat rencana dibuat.
function openPlanStartPicker(def, onConfirm) {
  const confirmFn = onConfirm || ((startDate, markCatchup) => createPlanFromDef_(def, startDate, markCatchup));
  const overlay = el("planStartOverlay");
  const dateInput = el("planStartDateInput");
  const catchupBox = el("planStartCatchupBox");
  const catchupChk = el("planStartCatchupChk");
  const catchupText = el("planStartCatchupText");
  const createBtn = el("planStartCreateBtn");
  const cancelBtn = el("planStartCancelBtn");
  const titleEl = el("planStartTitle");
  if (!overlay || !dateInput || !createBtn || !cancelBtn) {
    // Fallback kalau markup belum ada (mis. versi lama) -- perilaku LAMA:
    // langsung buat rencana mulai hari ini, tanpa dialog ini sama sekali.
    confirmFn(new Date(), false);
    return;
  }
  if (titleEl) titleEl.textContent = `${def.titlePrefix || "📅 Atur Tanggal Mulai"} — ${def.label}`;
  createBtn.textContent = def.confirmLabel || "✅ Buat Rencana";

  function todayLocalStr_() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  }
  function parseLocalDate_(str) {
    // "YYYY-MM-DD" -> Date jam 00:00 WAKTU SETEMPAT (BUKAN new Date(str)
    // yang oleh browser ditafsirkan sebagai UTC tengah malam -- bisa
    // "mundur" 1 hari di zona waktu Indonesia kalau dipakai apa adanya).
    const [y, m, d] = str.split("-").map(Number);
    return new Date(y, (m || 1) - 1, d || 1);
  }
  function daysBetween_(fromDate, toDate) {
    const MS_PER_DAY = 86400000;
    const a = new Date(fromDate.getFullYear(), fromDate.getMonth(), fromDate.getDate());
    const b = new Date(toDate.getFullYear(), toDate.getMonth(), toDate.getDate());
    return Math.round((b - a) / MS_PER_DAY);
  }

  dateInput.max = todayLocalStr_(); // BUKAN dipaksa -- cuma batas wajar (tidak ada gunanya "mulai" di masa depan utk fitur kejar-ketinggalan ini)
  dateInput.value = todayLocalStr_();

  function refreshCatchupUi_() {
    if (!dateInput.value) { if (catchupBox) catchupBox.hidden = true; return; }
    const chosen = parseLocalDate_(dateInput.value);
    const elapsed = Math.max(0, daysBetween_(chosen, new Date()));
    const clamped = Math.min(elapsed, def.days - 1);
    if (clamped > 0 && catchupBox && catchupText) {
      catchupBox.hidden = false;
      catchupText.textContent = `Ada ${clamped.toLocaleString("id-ID")} hari yang sudah lewat dari tanggal ini sampai hari ini -- tandai selesai supaya langsung mulai dari Hari ${(clamped + 1).toLocaleString("id-ID")} (sesuai hari ini)?`;
    } else if (catchupBox) {
      catchupBox.hidden = true;
    }
  }
  refreshCatchupUi_();

  function onQuick(e) {
    const btn = e.target.closest("[data-plan-start-quick]");
    if (!btn) return;
    const kind = btn.dataset.planStartQuick;
    if (kind === "today") dateInput.value = todayLocalStr_();
    else if (kind === "jan1") dateInput.value = `${new Date().getFullYear()}-01-01`;
    refreshCatchupUi_();
  }
  const quickRow = overlay.querySelector(".plan-start-quick-row");
  if (quickRow) quickRow.addEventListener("click", onQuick);
  dateInput.addEventListener("change", refreshCatchupUi_);

  function cleanup() {
    overlay.hidden = true;
    if (quickRow) quickRow.removeEventListener("click", onQuick);
    dateInput.removeEventListener("change", refreshCatchupUi_);
    createBtn.removeEventListener("click", onCreate);
    cancelBtn.removeEventListener("click", onCancel);
  }
  function onCreate() {
    if (!dateInput.value) { alert("Pilih tanggal mulai dulu."); return; }
    const chosen = parseLocalDate_(dateInput.value);
    const markCatchup = !catchupBox.hidden && catchupChk && catchupChk.checked;
    cleanup();
    confirmFn(chosen, markCatchup);
  }
  function onCancel() { cleanup(); }
  createBtn.addEventListener("click", onCreate);
  cancelBtn.addEventListener("click", onCancel);
  overlay.hidden = false;
}

// Membangun & menyimpan rencana baca dari PLAN_DEFINITIONS, dipisah dari
// openPlanStartPicker() di atas supaya jalur fallback (markup lama/belum
// ada) tetap bisa langsung buat rencana tanpa dialog.
// Berapa hari yang SUDAH lewat antara tanggal mulai dan hari ini --
// dipotong maksimal (days - 1) supaya selalu tersisa minimal satu hari
// yang belum dicentang (hari ini), bukan rencana yang langsung 100%
// selesai begitu dibuat.
function elapsedPlanDays_(days, startDate) {
  const MS_PER_DAY = 86400000;
  const a = new Date(startDate.getFullYear(), startDate.getMonth(), startDate.getDate());
  const b = new Date();
  const bMid = new Date(b.getFullYear(), b.getMonth(), b.getDate());
  const elapsed = Math.max(0, Math.round((bMid - a) / MS_PER_DAY));
  return Math.min(elapsed, Math.max(0, days - 1));
}

// Larik centang awal: kalau markCatchupDone true, hari-hari yang sudah
// terlewat langsung ditandai selesai (jadi langsung masuk ke "Hari ke-N"
// yang pas dengan tanggal hari ini); kalau false, semua kosong dan
// pembacaan tetap mulai dari Hari 1 apa adanya.
function buildCatchupCompleted_(days, startDate, markCatchupDone) {
  const completed = new Array(days).fill(false);
  if (!markCatchupDone) return completed;
  const clamped = elapsedPlanDays_(days, startDate);
  for (let i = 0; i < clamped; i++) completed[i] = true;
  return completed;
}

function createPlanFromDef_(def, startDate, markCatchupDone) {
  const items = buildScheduleForScope(def.scope);
  const schedule = distributeIntoDays(items, def.days);
  const completed = buildCatchupCompleted_(def.days, startDate, markCatchupDone);
  const plan = {
    planId: def.id,
    label: def.label,
    days: def.days,
    startDate: startDate.toISOString(),
    schedule,
    completed,
  };
  savePlan(currentUser, plan);
  renderPlanPanel();
}

function renderPlanChooser(container) {
  const intro = document.createElement("p");
  intro.className = "plan-intro";
  intro.textContent = "Pilih rencana baca yang ingin diikuti. Anda bisa menggantinya kapan saja.";
  container.appendChild(intro);

  const grid = document.createElement("div");
  grid.className = "plan-options";
  // BARU (20 Sep 2026) -- 📚 Rencana Multi-Jalur (js/plans-multi.js): banyak
  // jadwal dalam 1 hari (mis. PL 1 tahun + PB 1 tahun), bahasa per jalur.
  if (typeof PlansMulti !== "undefined") {
    const multiCard = document.createElement("button");
    multiCard.className = "plan-option-card";
    multiCard.innerHTML = `<div class="plan-option-title">📚 Rencana Multi-Jalur</div><div class="plan-option-sub">Banyak jadwal dalam 1 hari, mis. PL + PB 1 tahun</div>`;
    multiCard.addEventListener("click", () => PlansMulti.openCreator());
    grid.appendChild(multiCard);
  }
  PLAN_DEFINITIONS.forEach((def) => {
    const card = document.createElement("button");
    card.className = "plan-option-card";
    card.innerHTML = `<div class="plan-option-title">${def.label}</div><div class="plan-option-sub">${def.days.toLocaleString("id-ID")} hari bacaan</div>`;
    // BARU (15 Sep 2026, permintaan operator) -- dulu langsung membuat
    // rencana begitu kartu ditekan (startDate selalu "sekarang", Hari 1
    // = hari ini, TIDAK ada pilihan lain). Sekarang membuka dialog
    // "Atur Tanggal Mulai" dulu (openPlanStartPicker() di bawah) --
    // operator bisa pilih Hari Ini / 1 Januari tahun ini / tanggal bebas
    // lain (termasuk tanggal yang SUDAH LEWAT, mis. mulai rencana
    // setahun tapi baru diisi 15 September -- lihat catatan panjang di
    // openPlanStartPicker() untuk pilihan "tandai selesai s/d hari ini").
    card.addEventListener("click", () => openPlanStartPicker(def));
    grid.appendChild(card);
  });

  // Rencana berbasis Bacaan Bersuara (audio/video) -- digabungkan ke sini
  // supaya cuma ada SATU menu "Rencana Baca" (sebelumnya 🎧 Bacaan Bersuara
  // adalah menu terpisah). Tiap sheet yang sudah diisi URL-nya di
  // CONFIG.READING_MEDIA_SHEETS (js/config.js) muncul sebagai satu pilihan
  // rencana di sini; kalau dipilih, tiap "hari" dalam rencana mengikuti
  // persis satu baris di sheet itu (label bacaan APA ADANYA dari kolom
  // Pembacaan), dan link 🎵 MP3 / 🎬 MP4 / ▶️ YouTube-nya tampil menempel
  // di baris hari itu.
  const mediaSheets = typeof availableMediaSheets === "function" ? availableMediaSheets() : [];
  mediaSheets.forEach((sheet) => {
    const card = document.createElement("button");
    card.className = "plan-option-card";
    card.innerHTML = `<div class="plan-option-title">🎧 ${sheet.label}</div><div class="plan-option-sub">Bacaan Bersuara (MP3/MP4/YouTube)</div>`;
    card.addEventListener("click", async () => {
      card.disabled = true;
      const originalHtml = card.innerHTML;
      card.innerHTML = `<div class="plan-option-title">Memuat…</div>`;
      try {
        const plan = await buildMediaPlan(sheet);
        card.disabled = false;
        card.innerHTML = originalHtml;
        // BARU (15 Sep 2026) -- rencana 🎧 Bacaan Bersuara dulu LANGSUNG
        // dibuat mulai hari ini tanpa pilihan apa pun. Sekarang lewat
        // dialog yang SAMA dengan rencana baca biasa: Hari Ini /
        // 1 Januari / tanggal bebas yang sudah lewat, lengkap dengan
        // pilihan menandai hari-hari yang terlewat sebagai selesai.
        // Jumlah harinya (plan.days) baru diketahui SETELAH sheet
        // diambil, makanya dialog dibuka di sini, bukan sebelum fetch.
        openPlanStartPicker(
          { label: plan.label, days: plan.days },
          (startDate, markCatchup) => {
            plan.startDate = startDate.toISOString();
            plan.completed = buildCatchupCompleted_(plan.days, startDate, markCatchup);
            savePlan(currentUser, plan);
            renderPlanPanel();
          }
        );
      } catch (e) {
        alert("Gagal mengambil data Bacaan Bersuara: " + e.message);
        card.disabled = false;
        card.innerHTML = originalHtml;
      }
    });
    grid.appendChild(card);
  });

  container.appendChild(grid);

  if (typeof availableMediaSheets === "function" && !mediaSheets.length && (CONFIG.READING_MEDIA_SHEETS || []).length) {
    const note = document.createElement("p");
    note.className = "media-empty";
    note.textContent = "Belum ada sheet Bacaan Bersuara yang terisi URL-nya (lihat CONFIG.READING_MEDIA_SHEETS di js/config.js).";
    container.appendChild(note);
  }
}

// Tanggal mulai rencana sebagai objek Date tengah malam waktu setempat
// (null kalau rencana lama belum menyimpan startDate sama sekali).
function planStartDate_(plan) {
  if (!plan || !plan.startDate) return null;
  const d = new Date(plan.startDate);
  if (isNaN(d.getTime())) return null;
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

// Tanggal yang jatuh pada hari ke-(idx+1) sebuah rencana.
function planDateForIndex_(plan, idx) {
  const start = planStartDate_(plan);
  if (!start) return null;
  return new Date(start.getFullYear(), start.getMonth(), start.getDate() + idx);
}

function formatPlanDate_(d) {
  if (!d) return "";
  return d.toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });
}

function isSameDay_(a, b) {
  return !!a && !!b && a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

function renderPlanDetail(container, plan) {
  const doneCount = plan.completed.filter(Boolean).length;
  const pct = plan.days ? Math.round((doneCount / plan.days) * 100) : 0;
  const nextIdx = plan.completed.findIndex((c) => !c);

  const head = document.createElement("div");
  head.className = "plan-head";
  head.innerHTML = `
    <div class="plan-head-title">${plan.label}</div>
    <div class="plan-progress-track"><div class="plan-progress-fill" style="width:${pct}%"></div></div>
    <div class="plan-progress-text">${doneCount} dari ${plan.days} hari selesai (${pct}%)</div>
  `;
  // BARU (15 Sep 2026) -- baris keterangan tanggal: kapan rencana ini
  // dianggap mulai, dan hari ke berapa yang SEHARUSNYA dibaca hari ini
  // menurut tanggal itu. Berguna terutama untuk rencana yang tanggal
  // mulainya mundur ke belakang (mis. mulai 1 Januari padahal baru
  // dibuat September) -- langsung kelihatan apakah sudah sesuai jadwal,
  // ketinggalan, atau justru lebih cepat.
  const startDateObj = planStartDate_(plan);
  if (startDateObj) {
    const todayIdx = elapsedPlanDays_(plan.days, startDateObj); // index hari yang pas dgn hari ini
    const meta = document.createElement("div");
    meta.className = "plan-head-meta";
    const behind = todayIdx + 1 - doneCount;
    let statusText = "Pas dengan jadwal.";
    if (behind > 0) statusText = `Tertinggal ${behind.toLocaleString("id-ID")} hari dari jadwal.`;
    else if (behind < 0) statusText = `Lebih cepat ${Math.abs(behind).toLocaleString("id-ID")} hari dari jadwal.`;
    meta.textContent =
      `📅 Mulai ${formatPlanDate_(startDateObj)} — menurut tanggal, hari ini adalah Hari ${(todayIdx + 1).toLocaleString("id-ID")}. ${statusText}`;
    head.appendChild(meta);
  }
  container.appendChild(head);

  const actions = document.createElement("div");
  actions.className = "plan-actions";

  const nextFirst = nextIdx !== -1 && plan.schedule[nextIdx] && plan.schedule[nextIdx][0];
  if (nextFirst && nextFirst.bookNum && nextFirst.chapter) {
    const continueBtn = document.createElement("button");
    continueBtn.className = "chip-btn primary";
    continueBtn.textContent = `▶ Lanjutkan — Hari ${nextIdx + 1}`;
    continueBtn.addEventListener("click", () => {
      if (!bookAvailableInLang(currentLang, nextFirst.bookNum)) { showLangUnavailable(); return; }
      renderChapter(nextFirst.bookNum, nextFirst.chapter);
    });
    actions.appendChild(continueBtn);
  }

  // BARU (15 Sep 2026, permintaan operator: "ada kolom pilihan mau
  // diselesaikan sebelum tanggal atau tidak") -- pilihan itu sekarang
  // TIDAK hanya ada sekali saat rencana dibuat, tapi bisa diubah kapan
  // saja di sini, TANPA menghapus rencana & mulai dari nol:
  //   • "📅 Ubah Tanggal Mulai" -- buka dialog yang sama (Hari Ini /
  //     1 Januari / tanggal bebas) lalu hitung ulang centangnya.
  //   • "✅ Tandai selesai s/d hari ini" -- centang semua hari yang
  //     tanggalnya sudah lewat (kejar ketinggalan sekali tekan).
  //   • "↩️ Kosongkan centang" -- kebalikannya, mulai baca urut dari
  //     Hari 1 lagi walau tanggalnya sudah lewat jauh.
  const startForActions = planStartDate_(plan);

  const changeStartBtn = document.createElement("button");
  changeStartBtn.className = "chip-btn small";
  changeStartBtn.textContent = "📅 Ubah Tanggal Mulai";
  changeStartBtn.addEventListener("click", () => {
    openPlanStartPicker(
      { label: plan.label, days: plan.days, titlePrefix: "📅 Ubah Tanggal Mulai", confirmLabel: "💾 Simpan Tanggal" },
      (startDate, markCatchup) => {
        // FIX (30 Sep 2026) -- dulu centang hari HANYA ditambah, tidak pernah dihapus,
        // jadi memilih 1 Jan/1 Feb/1 Mar/1 Apr selalu berakhir di hari yang sama
        // (centang lama tertumpuk) dan tombol \"Lanjutkan\" tidak ikut tanggal.
        // Sekarang centang DIHITUNG ULANG dari tanggal yang baru dipilih:
        //   - opsi \"tandai selesai\" dicentang -> hari 1..(hari ini - 1) tercentang, sisanya kosong
        //   - tidak dicentang -> semua kosong (mulai Hari 1)
        const had = plan.completed.filter(Boolean).length;
        const rebuilt = buildCatchupCompleted_(plan.days, startDate, markCatchup);
        const willHave = rebuilt.filter(Boolean).length;
        if (had > willHave && !confirm(`Tanggal mulai diubah. Centang lama (${had} hari) akan dihitung ulang mengikuti tanggal baru (${willHave} hari tercentang). Lanjutkan?`)) return;
        plan.startDate = startDate.toISOString();
        plan.completed = rebuilt;
        savePlan(currentUser, plan);
        renderPlanPanel();
      }
    );
  });
  actions.appendChild(changeStartBtn);

  if (startForActions) {
    const catchupIdx = elapsedPlanDays_(plan.days, startForActions);
    if (catchupIdx > 0) {
      const allDone = plan.completed.slice(0, catchupIdx).every(Boolean);
      if (!allDone) {
        const catchBtn = document.createElement("button");
        catchBtn.className = "chip-btn small";
        catchBtn.textContent = `✅ Tandai selesai s/d hari ini (${catchupIdx.toLocaleString("id-ID")} hari)`;
        catchBtn.addEventListener("click", () => {
          for (let i = 0; i < catchupIdx; i++) plan.completed[i] = true;
          savePlan(currentUser, plan);
          renderPlanPanel();
        });
        actions.appendChild(catchBtn);
      }
      if (plan.completed.some(Boolean)) {
        const resetBtn = document.createElement("button");
        resetBtn.className = "chip-btn small";
        resetBtn.textContent = "↩️ Kosongkan centang";
        resetBtn.addEventListener("click", () => {
          if (!confirm("Kosongkan SEMUA centang rencana ini dan mulai baca dari Hari 1 lagi? Tanggal mulai tidak berubah.")) return;
          plan.completed = new Array(plan.days).fill(false);
          savePlan(currentUser, plan);
          renderPlanPanel();
        });
        actions.appendChild(resetBtn);
      }
    }
  }

  // BARU (20 Sep 2026) -- buat Rencana Multi-Jalur TANPA menghapus rencana
  // lama ini (rencana lama tetap tersimpan; lihat renderPlanPanel()).
  if (typeof PlansMulti !== "undefined") {
    const multiBtn = document.createElement("button");
    multiBtn.className = "chip-btn small";
    multiBtn.textContent = "📚 Buat Rencana Multi-Jalur";
    multiBtn.addEventListener("click", () => PlansMulti.openCreator());
    actions.appendChild(multiBtn);
  }

  const changeBtn = document.createElement("button");
  changeBtn.className = "chip-btn";
  changeBtn.textContent = "Ganti Rencana";
  changeBtn.addEventListener("click", () => {
    if (confirm("Ganti rencana baca? Progres rencana yang sedang berjalan akan dihapus.")) {
      clearPlan(currentUser);
      renderPlanPanel();
    }
  });
  actions.appendChild(changeBtn);

  // Rencana berbasis Bacaan Bersuara: tombol untuk menarik ulang link
  // MP3/MP4/YouTube terbaru dari Google Sheet (mis. kalau ada link yang
  // baru ditambahkan/diperbaiki) TANPA menghapus progres centang yang
  // sudah ada (dicocokkan berdasar urutan hari).
  if (plan.mediaSheetKey) {
    const resyncBtn = document.createElement("button");
    resyncBtn.className = "chip-btn small";
    resyncBtn.textContent = "🔄 Sinkronkan ulang link audio/video";
    resyncBtn.addEventListener("click", async () => {
      resyncBtn.disabled = true;
      const original = resyncBtn.textContent;
      resyncBtn.textContent = "Menyinkronkan…";
      try {
        await resyncMediaPlan(plan);
        savePlan(currentUser, plan);
        renderPlanPanel();
      } catch (e) {
        alert("Gagal menyinkronkan: " + e.message);
        resyncBtn.disabled = false;
        resyncBtn.textContent = original;
      }
    });
    actions.appendChild(resyncBtn);
  }
  container.appendChild(actions);

  const list = document.createElement("div");
  list.className = "plan-day-list";
  plan.schedule.forEach((dayItems, idx) => {
    const row = document.createElement("div");
    row.className = "plan-day-row" + (plan.completed[idx] ? " done" : "");

    const first = dayItems[0] || {};
    const readingLabel = first.label ? first.label : formatDayReading(dayItems);

    const mainRow = document.createElement("div");
    mainRow.className = "plan-day-row-main";

    const cb = document.createElement("input");
    cb.type = "checkbox";
    cb.checked = !!plan.completed[idx];
    cb.addEventListener("change", () => {
      plan.completed[idx] = cb.checked;
      savePlan(currentUser, plan);
      renderPlanPanel();
    });

    // BARU (15 Sep 2026) -- tiap hari ikut menampilkan TANGGALnya
    // (dihitung dari tanggal mulai), dan baris yang jatuh PAS hari ini
    // diberi penanda "Hari Ini" supaya langsung ketemu di tengah daftar
    // yang panjang (rencana setahun = 365 baris).
    const dayDate = planDateForIndex_(plan, idx);
    const isToday = isSameDay_(dayDate, new Date());
    if (isToday) row.classList.add("is-today");

    const label = document.createElement("button");
    label.className = "plan-day-label";
    const dateHtml = dayDate
      ? `<span class="plan-day-date">${formatPlanDate_(dayDate)}${isToday ? ' <span class="plan-day-today-tag">Hari Ini</span>' : ""}</span>`
      : "";
    label.innerHTML = `<span class="plan-day-num">Hari ${idx + 1}</span>${dateHtml}<span class="plan-day-reading">${readingLabel}</span>`;
    label.addEventListener("click", () => {
      if (first.bookNum && first.chapter) {
        if (!bookAvailableInLang(currentLang, first.bookNum)) { showLangUnavailable(); return; }
        renderChapter(first.bookNum, first.chapter);
        closeSidebarOnMobile();
      } else if (plan.mediaSheetKey) {
        alert("Tidak bisa menebak kitab/pasal dari: " + readingLabel);
      }
    });

    mainRow.appendChild(cb);
    mainRow.appendChild(label);
    row.appendChild(mainRow);

    // Link dengar/tonton (kalau rencana ini berbasis Bacaan Bersuara dan
    // baris ini punya link) -- ditempel langsung di bawah baris harinya,
    // memakai tombol yang sama seperti bekas menu 🎧 Bacaan Bersuara.
    // mediaBlockHasContent() mengecek `first.segments` (bentuk BARU, bisa
    // lebih dari satu voice note) MAUPUN mp3/mp4/youtube langsung (plan
    // lama yang masih tersimpan di perangkat sebelum sinkron ulang).
    if (typeof mediaBlockHasContent === "function" ? mediaBlockHasContent(first) : (first.mp3 || first.mp4 || first.youtube)) {
      const mediaRow = document.createElement("div");
      mediaRow.className = "plan-day-row-media";
      mediaRow.appendChild(buildInlineMediaBlock(first, `${plan.label} — Hari ${idx + 1}: ${readingLabel}`));
      row.appendChild(mediaRow);
    }

    list.appendChild(row);
  });
  container.appendChild(list);
}

// ------------------------------------------------------------
// 8b) PENGUMUMAN — hanya administrator yang bisa menulis, tampil ke
//     semua orang yang login (di awal, dan bisa dibuka lagi kapan saja
//     lewat menu ⋮ → 📢 Pengumuman).
//
//     Setiap pengumuman punya: tanggal dibuat (otomatis), tanggal AKTIF
//     & tanggal BERAKHIR (diisi administrator), dan STATUS:
//       - "draft"   : belum ditayangkan -- HANYA administrator yang
//                     melihatnya (dipakai sebelum siap disebar).
//       - "done"    : siap tayang -- akan tampil ke SEMUA pengguna,
//                     tapi HANYA pada rentang tanggal aktif s/d berakhir
//                     (di luar rentang itu, otomatis tidak tampil sama
//                     sekali buat pengguna biasa, walau datanya tetap ada).
//       - "expired" : ditutup manual oleh administrator (tidak tampil
//                     lagi ke siapa pun walau tanggalnya masih berlaku).
//     Saat pengumuman sedang berlaku (live), ditampilkan BESAR & mencolok
//     otomatis begitu pengguna masuk (lihat renderBigAnnouncementBanner).
// ------------------------------------------------------------
const ANNOUNCEMENT_SEEN_KEY_PREFIX = "bible_app_announcement_last_seen_v1_";

function announcementSeenKey() {
  return ANNOUNCEMENT_SEEN_KEY_PREFIX + (currentUser || "guest");
}

// yyyy-MM-dd hari ini, dipakai untuk membandingkan tanggal aktif/berakhir
// (dibandingkan sebagai teks, bukan objek Date, supaya tidak terpengaruh zona waktu jam).
function todayDateStr() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

// Ambil hanya bagian "yyyy-MM-dd" dari sebuah nilai tanggal, walau nilainya
// kebetulan berupa timestamp lengkap (mis. "2026-08-13T12:04:05.424Z", ada
// jam/menit/detik & huruf "Z" di belakangnya -- pernah terjadi pada baris
// yang ditambahkan langsung di Sheet, bukan lewat form aplikasi). Server
// (apps-script/Code.gs, lihat normalizeDateOnly_()) sudah membersihkan ini
// sebelum dikirim ke aplikasi, TAPI dibersihkan juga di sini sebagai jaga-
// jaga kedua (mis. data lama yang sempat tersimpan di cache/localStorage
// sebelum pembaruan backend ini) supaya perbandingan teks di bawah selalu
// benar apa pun sumbernya.
function dateOnlyStr(v) {
  if (!v) return "";
  const s = String(v);
  const m = s.match(/^(\d{4}-\d{2}-\d{2})/);
  return m ? m[1] : s;
}

// Jaga-jaga KEDUA (server -- apps-script/Code.gs, fmtLogDateCell_() /
// fmtLogTimeCell_() -- sudah membersihkan ini duluan) khusus untuk kolom
// Date/Time di panel "📊 Log Aktivitas": buang huruf "Z" & bagian jam
// ISO ("T12:04:05.424Z") kalau entah kenapa masih kebawa (mis. baris lama
// yang sempat tersimpan di cache/localStorage sebelum pembaruan backend
// ini) -- supaya yang tampil di layar SELALU tanggal/jam bersih, apa pun
// sumbernya.
function cleanLogDateTimeStr(v) {
  if (!v) return "";
  const s = String(v).trim();
  const isoMatch = s.match(/^(\d{4})-(\d{2})-(\d{2})T/);
  if (isoMatch) return `${isoMatch[3]}/${isoMatch[2]}/${isoMatch[1]}`;
  return s.replace(/Z$/i, "");
}

// Apakah pengumuman ini SEDANG BERLAKU untuk pengguna biasa (bukan administrator):
// status harus "done" (siap tayang, bukan draft/expired), DAN hari ini ada di
// antara ActiveFrom..ActiveUntil (kosong = tidak dibatasi ke arah itu).
function announcementIsLive(a) {
  const status = a.status || "done"; // baris lama (sebelum kolom Status ada) dianggap aktif
  if (status !== "done") return false;
  const today = todayDateStr();
  const activeFrom = dateOnlyStr(a.activeFrom);
  const activeUntil = dateOnlyStr(a.activeUntil);
  if (activeFrom && today < activeFrom) return false;
  if (activeUntil && today > activeUntil) return false;
  return true;
}

function announcementStatusLabel(a) {
  const status = a.status || "done";
  if (status === "draft") return "📝 Draft";
  if (status === "expired") return "⛔ Expired (ditutup manual)";
  if (announcementIsLive(a)) return "🟢 Aktif sekarang";
  const today = todayDateStr();
  const activeFrom = dateOnlyStr(a.activeFrom);
  if (activeFrom && today < activeFrom) return "⏳ Belum waktunya (dijadwalkan)";
  return "⌛ Expired (lewat tanggal berakhir)";
}

// Apakah pengumuman ini ditujukan untuk PENGGUNA YANG SEDANG LOGIN (bukan
// soal tanggal/status -- itu urusan announcementIsLive()). "all" (atau
// kosong, untuk baris lama sebelum kolom ini ada) = semua orang. Kalau
// diisi tag @username tertentu (lihat parseAnnouncementTags()), hanya
// username yang disebut yang bisa melihatnya.
function announcementVisibleToMe(a) {
  const vt = (a.visibleTo || "all").trim().toLowerCase();
  if (!vt || vt === "all") return true;
  const list = vt.split(",").map((s) => s.trim()).filter(Boolean);
  return list.includes((currentUser || "").toLowerCase());
}

// Gabungan syarat lengkap supaya tampil ke PENGGUNA BIASA: sedang berlaku
// (tanggal + status) DAN memang ditujukan untuk dia (tag @username / @all).
function announcementShouldShow(a) {
  return announcementIsLive(a) && announcementVisibleToMe(a);
}

// ------------------------------------------------------------
// Tag @username / @all di teks pengumuman -- ditulis administrator
// dengan mengetik "@" lalu memilih dari daftar (lihat buildAnnouncementTagPicker()),
// atau ketik manual. Fungsi ini memisahkan teks BERSIH (tanpa tulisan
// "@nama" sama sekali, supaya "tidak bisa tampil tulisan @" seperti
// diminta) dari daftar username yang dituju (`visibleTo`, dipakai
// announcementVisibleToMe() di atas). Token yang TIDAK cocok dengan
// username asli mana pun (dan bukan "all") dibiarkan apa adanya di teks
// (supaya "@" yang kebetulan dipakai untuk hal lain, mis. alamat e-mail,
// tidak ikut terpotong).
function parseAnnouncementTags(rawText, knownUsernamesLower) {
  const found = new Set();
  let sawAll = false;
  const cleanText = rawText.replace(/@([a-zA-Z0-9_.-]+)/g, (whole, name) => {
    const lower = name.toLowerCase();
    if (lower === "all") { sawAll = true; return ""; }
    if (knownUsernamesLower.has(lower)) { found.add(lower); return ""; }
    return whole; // bukan tag yang dikenal -- biarkan apa adanya
  }).replace(/[ \t]{2,}/g, " ").replace(/\s+\n/g, "\n").trim();

  const visibleTo = sawAll || found.size === 0 ? "all" : Array.from(found).join(",");
  return { cleanText, visibleTo };
}

async function checkAnnouncementsAtStart() {
  if (typeof Sync === "undefined" || !Sync.enabled()) return;
  const list = await Sync.pullAnnouncements(currentUser);
  const live = list.filter(announcementShouldShow);
  if (!live.length) return;
  const lastSeen = localStorage.getItem(announcementSeenKey()) || "0";
  const hasUnseen = live.some((a) => String(a.id) > lastSeen);
  if (hasUnseen && el("appRoot") && !el("appRoot").hidden) {
    showBigAnnouncementBanner(live);
    markAnnouncementsSeen(live);
  }
}

// BARU (15 Sep 2026, permintaan operator "badge/tanda di ikon 🔔 lonceng,
// bukan cuma popup") -- versi TIDAK MENGUBAH APA PUN (tidak menandai
// "sudah dilihat"), dipanggil AdminBell.refresh() (js/adminbell.js)
// tiap polling supaya badge angka 🔔 ikut menghitung pengumuman baru
// yang BELUM DIBACA -- beda dari checkAnnouncementsAtStart() di atas
// (yang otomatis menandai sudah dilihat begitu popup besar ditampilkan
// sekali di awal). Popup besar TETAP jalan seperti biasa (sekali per
// pengumuman, lewat checkAnnouncementsAtStart()); badge lonceng ini
// cuma "pengingat kecil yang menempel" sampai operator benar-benar
// membuka panel 📢 Pengumuman (lewat tombol di panel lonceng, yang
// memanggil showAnnouncementPanel() -- itu yang menandai sudah dilihat).
async function getUnseenAnnouncementsForBell() {
  if (typeof Sync === "undefined" || !Sync.enabled()) return [];
  try {
    const list = await Sync.pullAnnouncements(currentUser);
    const live = list.filter(announcementShouldShow);
    if (!live.length) return [];
    const lastSeen = localStorage.getItem(announcementSeenKey()) || "0";
    return live.filter((a) => String(a.id) > lastSeen);
  } catch (e) {
    return []; // diamkan -- badge cuma "pengingat", jangan sampai gagal memuat halaman lain
  }
}

// Tampilan BESAR & mencolok yang otomatis muncul begitu ada pengumuman
// sedang berlaku yang belum pernah dilihat pengguna ini -- terpisah dari
// panel Pengumuman biasa (menu ⋮) supaya benar-benar tidak terlewat.
function showBigAnnouncementBanner(liveList) {
  let overlay = el("announcementBigOverlay");
  if (!overlay) {
    overlay = document.createElement("div");
    overlay.id = "announcementBigOverlay";
    overlay.className = "announcement-big-overlay";
    document.body.appendChild(overlay);
  }
  overlay.innerHTML = "";
  const box = document.createElement("div");
  box.className = "announcement-big-box";
  const closeBtn = document.createElement("button");
  closeBtn.className = "announcement-big-close";
  closeBtn.textContent = "✕";
  closeBtn.setAttribute("aria-label", "Tutup pengumuman");
  closeBtn.addEventListener("click", () => { overlay.hidden = true; });
  box.appendChild(closeBtn);

  const title = document.createElement("div");
  title.className = "announcement-big-title";
  title.textContent = "📢 Pengumuman";
  box.appendChild(title);

  liveList.forEach((a) => {
    const item = document.createElement("div");
    item.className = "announcement-big-text";
    item.textContent = a.text;
    box.appendChild(item);
    const meta = document.createElement("div");
    meta.className = "announcement-big-meta";
    const when = a.createdAt ? new Date(a.createdAt).toLocaleDateString("id-ID") : "";
    meta.textContent = [a.createdBy, when].filter(Boolean).join(" · ");
    box.appendChild(meta);
  });

  const okBtn = document.createElement("button");
  okBtn.className = "chip-btn primary";
  okBtn.textContent = "Mengerti";
  okBtn.addEventListener("click", () => { overlay.hidden = true; });
  box.appendChild(okBtn);

  overlay.appendChild(box);
  overlay.hidden = false;
}

async function showAnnouncementPanel(preloaded) {
  hideAllPanels();
  el("announcementPanel").hidden = false;
  logActivity("Pengumuman");
  if (preloaded) {
    renderAnnouncementPanel(preloaded);
    markAnnouncementsSeen(preloaded.filter(announcementShouldShow));
    return;
  }
  if (!Sync.enabled()) {
    renderAnnouncementPanel([]);
    return;
  }
  const container = el("announcementPanel");
  container.innerHTML = `<h2>📢 Pengumuman</h2><p class="media-empty">Memuat…</p>`;
  const { ok, list, error } = await Sync.pullAnnouncementsChecked(currentUser);
  if (!ok) {
    // GAGAL mengambil data (bukan berarti kosong!) -- tampilkan jelas +
    // tombol coba lagi, supaya tidak disangka "memang belum ada pengumuman"
    // padahal sebenarnya cuma gagal tersambung (lihat catatan di js/sync.js).
    container.innerHTML = "";
    const title = document.createElement("h2");
    title.textContent = "📢 Pengumuman";
    container.appendChild(title);
    const p = document.createElement("p");
    p.className = "media-empty";
    p.textContent = "Gagal memuat pengumuman. Periksa sambungan internet Anda, lalu coba lagi.";
    container.appendChild(p);
    // Pesan error ASLI dari server (kalau ada) ditampilkan terpisah --
    // supaya administrator bisa langsung tahu penyebab sebenarnya (mis.
    // "Sheet Sinkron tidak ditemukan") daripada cuma dugaan "internet",
    // yang seringnya BUKAN penyebab sesungguhnya. Pengguna biasa cukup
    // membaca pesan di atas & tombol coba lagi.
    if (error && isAdministrator()) {
      const errP = document.createElement("p");
      errP.className = "media-empty";
      errP.style.fontSize = "12px";
      errP.textContent = "Detail teknis (khusus administrator): " + error;
      container.appendChild(errP);
    }
    const retryBtn = document.createElement("button");
    retryBtn.className = "chip-btn primary";
    retryBtn.textContent = "🔄 Coba Lagi";
    retryBtn.addEventListener("click", () => showAnnouncementPanel());
    container.appendChild(retryBtn);
    return;
  }
  renderAnnouncementPanel(list);
  markAnnouncementsSeen(list.filter(announcementShouldShow));
}

function markAnnouncementsSeen(list) {
  if (!list || !list.length) return;
  const maxId = list.reduce((m, a) => (String(a.id) > m ? String(a.id) : m), "0");
  localStorage.setItem(announcementSeenKey(), maxId);
}

function renderAnnouncementPanel(list) {
  const container = el("announcementPanel");
  container.innerHTML = "";

  const title = document.createElement("h2");
  title.textContent = "📢 Pengumuman";
  container.appendChild(title);

  // Dideklarasikan di luar blok if() di bawah supaya bisa dipakai lagi oleh
  // tombol "Edit" di daftar pengumuman (visibleList.forEach() di bawah),
  // yang berada di luar blok if(isAdministrator()) ini.
  let enterAnnouncementEditMode = null;
  if (isAdministrator()) {
    const composeWrap = document.createElement("div");
    composeWrap.className = "announcement-compose";
    // editingId: null = mode "tambah baru" (default). Diisi id pengumuman
    // saat tombol "Edit" salah satu item di bawah diklik -- lihat tombol
    // Edit di dalam visibleList.forEach() -- supaya form yang SAMA ini
    // dipakai ulang untuk menyimpan PERUBAHAN (bukan membuat baris baru).
    let editingId = null;
    composeWrap.innerHTML = `
      <h3 id="announcementComposeTitle" class="announcement-compose-title">Tulis Pengumuman Baru</h3>
      <textarea id="announcementComposeText" rows="3" placeholder="Tulis pengumuman baru untuk semua pengguna… (opsional: tag @username tertentu supaya hanya dia yang lihat)"></textarea>
      <div class="announcement-tag-row">
        <label>Tandai (@tag) untuk:<br>
          <select id="announcementTagSelect"><option value="">Memuat daftar pengguna…</option></select>
        </label>
        <button type="button" id="announcementTagAddBtn" class="chip-btn small">+ Tambah Tag</button>
      </div>
      <p class="announcement-compose-hint">Kosongkan tag (atau pilih "Semua Pengguna (@all)") supaya pengumuman tampil ke semua orang. Tulisan "@nama" TIDAK ikut tampil di pengumuman jadinya -- hanya dipakai untuk menyaring siapa yang boleh melihat.</p>
      <div class="announcement-compose-dates">
        <label>Tanggal aktif<br><input type="date" id="announcementActiveFrom"></label>
        <label>Tanggal berakhir<br><input type="date" id="announcementActiveUntil"></label>
        <label>Status<br>
          <select id="announcementStatus">
            <option value="draft">Draft (belum tayang)</option>
            <option value="done" selected>Done (siap tayang sesuai tanggal)</option>
            <option value="expired">Expired (tutup sekarang)</option>
          </select>
        </label>
      </div>
      <p class="announcement-compose-hint">Pengumuman hanya tampil ke pengguna lain kalau Status = "Done" DAN hari ini ada di antara tanggal aktif s/d tanggal berakhir. Kosongkan tanggal kalau tidak ingin dibatasi.</p>
      <div class="announcement-compose-actions">
        <button id="announcementComposeBtn" class="chip-btn primary">Kirim Pengumuman</button>
        <button id="announcementCancelEditBtn" class="chip-btn small" hidden>Batal Edit</button>
      </div>
    `;
    container.appendChild(composeWrap);

    // Isi dropdown tag dengan semua username AKTIF (dari cache lokal daftar
    // pengguna) + pilihan "Semua Pengguna (@all)" paling atas. "all" adalah
    // kata terlarang dipakai sebagai username asli (lihat catatan di
    // js/config.js) supaya tidak pernah bentrok dengan tag broadcast ini.
    const tagSelect = composeWrap.querySelector("#announcementTagSelect");
    let knownUsernamesLower = new Set();
    LocalDB.getAllUsers().then((users) => {
      knownUsernamesLower = new Set(users.map((u) => u.username.toLowerCase()));
      const sorted = users.slice().sort((a, b) => (a.displayName || a.username).localeCompare(b.displayName || b.username, "id"));
      tagSelect.innerHTML = '<option value="all">🌐 Semua Pengguna (@all)</option>' +
        sorted.map((u) => `<option value="${u.username}">${u.displayName || u.username} (@${u.username})</option>`).join("");
    });
    composeWrap.querySelector("#announcementTagAddBtn").addEventListener("click", () => {
      const uname = tagSelect.value;
      if (!uname) return;
      const ta = composeWrap.querySelector("#announcementComposeText");
      const insertion = `@${uname} `;
      const pos = ta.selectionStart != null ? ta.selectionStart : ta.value.length;
      ta.value = ta.value.slice(0, pos) + insertion + ta.value.slice(pos);
      ta.focus();
      ta.selectionStart = ta.selectionEnd = pos + insertion.length;
    });

    // Dipanggil tombol "Edit" di bawah -- pindah ke mode edit: isi ulang
    // form dengan data pengumuman yang dipilih & ubah label tombol.
    function enterEditMode(a) {
      editingId = a.id;
      composeWrap.querySelector("#announcementComposeTitle").textContent = "Edit Pengumuman";
      const ta = composeWrap.querySelector("#announcementComposeText");
      // Tag @username lama tidak disimpan di teks (sudah dibersihkan saat
      // dibuat, lihat parseAnnouncementTags()) -- munculkan lagi di kotak
      // teks supaya kelihatan & bisa diubah, biar konsisten dengan alur
      // "tulis @tag lalu dibersihkan lagi saat disimpan" yang sama.
      const vt = (a.visibleTo || "all").trim().toLowerCase();
      const tagPrefix = (vt && vt !== "all") ? vt.split(",").map((u) => `@${u.trim()}`).join(" ") + " " : "";
      ta.value = tagPrefix + (a.text || "");
      composeWrap.querySelector("#announcementActiveFrom").value = dateOnlyStr(a.activeFrom);
      composeWrap.querySelector("#announcementActiveUntil").value = dateOnlyStr(a.activeUntil);
      composeWrap.querySelector("#announcementStatus").value = a.status || "draft";
      composeWrap.querySelector("#announcementComposeBtn").textContent = "Simpan Perubahan";
      composeWrap.querySelector("#announcementCancelEditBtn").hidden = false;
      composeWrap.scrollIntoView({ behavior: "smooth", block: "start" });
      ta.focus();
    }

    function exitEditMode() {
      editingId = null;
      composeWrap.querySelector("#announcementComposeTitle").textContent = "Tulis Pengumuman Baru";
      composeWrap.querySelector("#announcementComposeText").value = "";
      composeWrap.querySelector("#announcementActiveFrom").value = "";
      composeWrap.querySelector("#announcementActiveUntil").value = "";
      composeWrap.querySelector("#announcementStatus").value = "done";
      composeWrap.querySelector("#announcementComposeBtn").textContent = "Kirim Pengumuman";
      composeWrap.querySelector("#announcementCancelEditBtn").hidden = true;
    }
    composeWrap.querySelector("#announcementCancelEditBtn").addEventListener("click", exitEditMode);
    // simpan referensi supaya tombol "Edit" di daftar (dibuat di bawah,
    // setelah blok ini) bisa memanggilnya.
    enterAnnouncementEditMode = enterEditMode;

    composeWrap.querySelector("#announcementComposeBtn").addEventListener("click", async () => {
      const ta = composeWrap.querySelector("#announcementComposeText");
      const rawText = ta.value.trim();
      if (!rawText) return;
      const activeFrom = composeWrap.querySelector("#announcementActiveFrom").value || "";
      const activeUntil = composeWrap.querySelector("#announcementActiveUntil").value || "";
      const status = composeWrap.querySelector("#announcementStatus").value || "draft";
      if (activeFrom && activeUntil && activeFrom > activeUntil) {
        alert("Tanggal aktif tidak boleh setelah tanggal berakhir.");
        return;
      }
      const { cleanText, visibleTo } = parseAnnouncementTags(rawText, knownUsernamesLower);
      if (!cleanText) {
        alert("Isi pengumuman kosong setelah tag @ dihapus -- tulis pesannya juga, bukan cuma tag.");
        return;
      }
      const btn = composeWrap.querySelector("#announcementComposeBtn");
      btn.disabled = true;
      btn.textContent = editingId ? "Menyimpan…" : "Mengirim…";
      const ok = editingId
        ? await Sync.updateAnnouncement(currentUser, editingId, cleanText, activeFrom, activeUntil, status, visibleTo)
        : await Sync.pushAnnouncement(currentUser, cleanText, activeFrom, activeUntil, status, visibleTo);
      btn.disabled = false;
      btn.textContent = editingId ? "Simpan Perubahan" : "Kirim Pengumuman";
      if (ok) {
        exitEditMode();
        showAnnouncementPanel();
      } else {
        alert(editingId ? "Gagal menyimpan perubahan. Pastikan Apps Script sudah dikonfigurasi." : "Gagal mengirim pengumuman. Pastikan Apps Script sudah dikonfigurasi.");
      }
    });
  }

  // Pengguna biasa (bukan administrator) hanya boleh melihat pengumuman
  // yang SEDANG BERLAKU (live) DAN memang ditujukan untuknya (tag @username/
  // @all, lihat announcementShouldShow()) -- draft, yang belum/sudah lewat
  // tanggal, dan yang ditujukan untuk orang lain semuanya disembunyikan
  // total supaya tidak membingungkan. Administrator melihat SEMUANYA
  // (termasuk draft, terjadwal, & yang ditujukan ke orang lain) supaya bisa
  // mengelola dari satu tempat.
  const visibleList = isAdministrator() ? list : list.filter(announcementShouldShow);

  const listWrap = document.createElement("div");
  listWrap.className = "announcement-list";
  if (!visibleList.length) {
    listWrap.innerHTML = `<p class="media-empty">Belum ada pengumuman.</p>`;
  }
  visibleList.forEach((a) => {
    const item = document.createElement("div");
    item.className = "announcement-item" + (announcementIsLive(a) ? " is-live" : "");
    const when = a.createdAt ? new Date(a.createdAt).toLocaleString("id-ID") : "";
    const rangeTxt = (a.activeFrom || a.activeUntil)
      ? `📅 ${dateOnlyStr(a.activeFrom) || "…"} s/d ${dateOnlyStr(a.activeUntil) || "…"}`
      : "📅 Tanpa batas tanggal";
    const targetTxt = (!a.visibleTo || a.visibleTo === "all") ? "🌐 Semua pengguna" : `🎯 ${a.visibleTo}`;
    item.innerHTML = `
      <div class="announcement-text"></div>
      <div class="announcement-meta">${a.createdBy || ""}${when ? " · " + when : ""}</div>
      ${isAdministrator() ? `<div class="announcement-meta">${rangeTxt} · ${announcementStatusLabel(a)} · ${targetTxt}</div>` : ""}
    `;
    item.querySelector(".announcement-text").textContent = a.text; // textContent -> aman dari HTML asing
    if (isAdministrator()) {
      const actionsRow = document.createElement("div");
      actionsRow.className = "announcement-item-actions";
      const editBtn = document.createElement("button");
      editBtn.className = "chip-btn small";
      editBtn.textContent = "✏️ Edit";
      editBtn.addEventListener("click", () => {
        if (enterAnnouncementEditMode) enterAnnouncementEditMode(a);
      });
      actionsRow.appendChild(editBtn);
      const delBtn = document.createElement("button");
      delBtn.className = "chip-btn small danger-outline";
      delBtn.textContent = "🗑️ Hapus";
      delBtn.addEventListener("click", async () => {
        if (!confirm("Hapus pengumuman ini?")) return;
        await Sync.deleteAnnouncement(currentUser, a.id);
        showAnnouncementPanel();
      });
      actionsRow.appendChild(delBtn);
      item.appendChild(actionsRow);
    }
    listWrap.appendChild(item);
  });
  container.appendChild(listWrap);
}

// ------------------------------------------------------------
// 8c) CATATAN SAYA — menu tersendiri berisi semua catatan pribadi milik
//     pengguna yang sedang login (data sama seperti yang tersimpan lewat
//     modal klik-ayat, lihat js/notes.js — sekarang ada tempat khusus
//     untuk melihat semuanya sekaligus).
// ------------------------------------------------------------
function showNotesMenuPanel() {
  hideAllPanels();
  el("notesPanel").hidden = false;
  logActivity("Catatan Saya");
  renderNotesMenuPanel();
}

function renderNotesMenuPanel() {
  const container = el("notesPanel");
  container.innerHTML = "";
  const title = document.createElement("h2");
  title.textContent = "🗒️ Catatan Saya";
  container.appendChild(title);

  const notes = loadLocalNotes(currentUser);
  const entries = Object.keys(notes)
    .map((verseId) => ({ verseId, ...notes[verseId], verse: verseById[verseId] || null }))
    .sort((a, b) => new Date(b.updatedAt || 0) - new Date(a.updatedAt || 0));

  if (!entries.length) {
    const p = document.createElement("p");
    p.className = "media-empty";
    p.textContent = "Anda belum menulis catatan pribadi apa pun. Klik ayat mana pun saat membaca untuk menulis catatan.";
    container.appendChild(p);
    return;
  }

  const list = document.createElement("div");
  list.className = "notes-menu-list";
  entries.forEach((entryItem) => {
    const row = document.createElement("div");
    row.className = "notes-menu-item";
    const ref = entryItem.verse
      ? `${entryItem.verse.bookName} ${entryItem.verse.chapter}:${entryItem.verse.verse}`
      : entryItem.verseId;
    const when = entryItem.updatedAt ? new Date(entryItem.updatedAt).toLocaleString("id-ID") : "";

    const openBtn = document.createElement("button");
    openBtn.className = "result-item";
    openBtn.innerHTML = `
      <div class="result-ref">${ref}</div>
      <div class="result-text"></div>
      <div class="announcement-meta">${when}</div>
    `;
    openBtn.querySelector(".result-text").textContent = entryItem.note;
    openBtn.addEventListener("click", () => {
      if (entryItem.verse) {
        currentLang = entryItem.verse.lang;
        if (el("langSelect")) el("langSelect").value = entryItem.verse.lang;
        renderChapter(entryItem.verse.bookNumber, entryItem.verse.chapter, entryItem.verse.verse, { openNote: true }); // dari menu "Catatan Saya" -- memang diminta buka catatannya
      }
    });
    row.appendChild(openBtn);
    list.appendChild(row);
  });
  container.appendChild(list);
}

// ------------------------------------------------------------
// 8c-2) KUMPULAN AYAT — sekumpulan ayat pilihan disimpan dengan satu
//     nama (mis. "SPR 17 Agustus 2026"), ditambahkan dari modal catatan
//     (tombol "📚 Simpan ke Kumpulan Ayat"), dibuka lagi dari menu ini.
// ------------------------------------------------------------
// ------------------------------------------------------------
// Dialog kecil generik (pengganti prompt()/confirm() bawaan browser yang
// polos) -- dipakai untuk memilih/menambah Kumpulan Ayat & mengganti
// namanya, supaya kumpulan yang sudah ada bisa langsung DIPILIH dari daftar
// (bukan diketik ulang manual & rawan salah ketik/beda kapital).
// ------------------------------------------------------------
function closeSimpleDialog() {
  const existing = el("simpleDialogOverlay");
  if (existing) existing.remove();
}
// bodyBuilderFn(box) -> harus mengembalikan fungsi getValue() yang dipanggil
// saat tombol konfirmasi ditekan; getValue() mengembalikan null/undefined
// untuk membatalkan penutupan (mis. validasi belum lolos), atau nilai apa
// pun untuk diteruskan ke onConfirm(value).
function showSimpleDialog(title, bodyBuilderFn, onConfirm, confirmLabel) {
  closeSimpleDialog();
  const overlay = document.createElement("div");
  overlay.id = "simpleDialogOverlay";
  overlay.className = "simple-dialog-overlay";
  const box = document.createElement("div");
  box.className = "simple-dialog-box";
  const h = document.createElement("h3");
  h.textContent = title;
  box.appendChild(h);

  const getValue = bodyBuilderFn(box);

  const actions = document.createElement("div");
  actions.className = "simple-dialog-actions";
  const cancelBtn = document.createElement("button");
  cancelBtn.type = "button";
  cancelBtn.className = "chip-btn small";
  cancelBtn.textContent = "Batal";
  cancelBtn.addEventListener("click", closeSimpleDialog);
  const okBtn = document.createElement("button");
  okBtn.type = "button";
  okBtn.className = "chip-btn small primary";
  okBtn.textContent = confirmLabel || "Simpan";
  okBtn.addEventListener("click", () => {
    const val = getValue();
    if (val === null || val === undefined) return;
    closeSimpleDialog();
    onConfirm(val);
  });
  actions.appendChild(cancelBtn);
  actions.appendChild(okBtn);
  box.appendChild(actions);

  overlay.appendChild(box);
  overlay.addEventListener("click", (e) => { if (e.target === overlay) closeSimpleDialog(); });
  document.addEventListener("keydown", function escHandler(e) {
    // SHORTCUT: Esc = tutup kotak dialog sederhana. Tetap (tidak ada di ⚙️).
    if (e.key === "Escape") { closeSimpleDialog(); document.removeEventListener("keydown", escHandler); }
  });
  document.body.appendChild(overlay);
  return box;
}

// Dulu pakai prompt() polos (ketik nama, rawan salah ketik/beda kapital
// dari kumpulan yang sudah ada). Sekarang: kumpulan yang sudah ada tampil
// sebagai KUMPULAN YANG BISA DIPILIH (dropdown) -- kalau mau kumpulan lain,
// tinggal pilih dari daftar; kalau memang beda/baru, pilih "Buat kumpulan
// baru…" lalu ketik namanya.
function handleAddToCollection(verse) {
  if (!verse) return;
  const collections = loadCollections(currentUser);
  // Diurutkan TERBARU DI ATAS (pakai updatedAt, jatuh ke createdAt kalau
  // belum pernah diupdate) -- dulu sempat alfabetis nama (localeCompare),
  // makanya "17 agustus" nongol di atas "23 Agustus" walau yang terakhir
  // itu yang lebih baru dipakai/diisi.
  const ids = Object.keys(collections).sort(
    (a, b) => new Date(collections[b].updatedAt || collections[b].createdAt || 0)
      - new Date(collections[a].updatedAt || collections[a].createdAt || 0)
  );

  showSimpleDialog("📚 Simpan ke Kumpulan Ayat", (box) => {
    const field1 = document.createElement("div");
    field1.className = "simple-dialog-field";
    const label1 = document.createElement("label");
    label1.textContent = "Kumpulan ayat:";
    field1.appendChild(label1);
    const select = document.createElement("select");
    ids.forEach((id) => {
      const opt = document.createElement("option");
      opt.value = id;
      const n = (collections[id].items || collections[id].verseIds || []).length;
      opt.textContent = `${collections[id].name} (${n} item)`;
      select.appendChild(opt);
    });
    const newOpt = document.createElement("option");
    newOpt.value = "__new__";
    newOpt.textContent = "+ Buat kumpulan baru…";
    select.appendChild(newOpt);
    field1.appendChild(select);
    box.appendChild(field1);

    const field2 = document.createElement("div");
    field2.className = "simple-dialog-field";
    const label2 = document.createElement("label");
    label2.textContent = "Nama kumpulan baru:";
    field2.appendChild(label2);
    const input = document.createElement("input");
    input.type = "text";
    input.placeholder = 'mis. "SPR 17 Agustus 2026"';
    field2.appendChild(input);
    box.appendChild(field2);

    function syncFieldVisibility() {
      field2.hidden = select.value !== "__new__";
      if (!field2.hidden) input.focus();
    }
    if (!ids.length) select.value = "__new__";
    select.addEventListener("change", syncFieldVisibility);
    syncFieldVisibility();

    return () => {
      if (select.value === "__new__") {
        const name = input.value.trim();
        if (!name) { input.focus(); return null; }
        return name;
      }
      return collections[select.value].name;
    };
  }, (name) => {
    addVerseToCollection(currentUser, name, verse.id);
    logActivity("Simpan ke Kumpulan Ayat");
    alert(`Ayat disimpan ke kumpulan "${name}".`);
  }, "Simpan");
}

// Mengganti nama kumpulan (mis. kalau salah ketik) lewat dialog kecil,
// bukan prompt() polos, supaya nama lama tetap terlihat sebagai isian awal.
function handleRenameCollection(id, col) {
  showSimpleDialog("✏️ Ganti Nama Kumpulan", (box) => {
    const field = document.createElement("div");
    field.className = "simple-dialog-field";
    const label = document.createElement("label");
    label.textContent = "Nama baru:";
    field.appendChild(label);
    const input = document.createElement("input");
    input.type = "text";
    input.value = col.name;
    field.appendChild(input);
    box.appendChild(field);
    setTimeout(() => { input.focus(); input.select(); }, 0);
    return () => {
      const val = input.value.trim();
      return val ? val : null;
    };
  }, (newName) => {
    renameCollection(currentUser, id, newName);
    renderCollectionsPanel(id);
  }, "Ganti Nama");
}

function handleShareCollection(id, col) {
  if (typeof Sync === "undefined" || !Sync.enabled()) {
    alert("Berbagi ke pengguna lain butuh sambungan ke server -- sinkronisasi belum aktif di aplikasi ini.");
    return;
  }
  openShareTargetPicker_(col.name, currentUser, async (targetUsername) => {
    const res = await shareCollectionToUser(currentUser, id, targetUsername);
    if (res && res.ok) alert(`Kumpulan "${col.name}" sudah dikirim ke "${targetUsername}" -- menunggu mereka menekan "✅ Terima" (lihat 🔔 di panel Kumpulan Ayat mereka).`);
    else alert("Gagal membagikan: " + ((res && res.error) || "Terjadi kesalahan tidak dikenal."));
  });
}

function showCollectionsPanel() {
  hideAllPanels();
  el("collectionsPanel").hidden = false;
  logActivity("Kumpulan Ayat");
  renderCollectionsPanel();
}

// BARU -- isi kartu 🔔 "Kiriman Menunggu Persetujuan" di atas panel
// Kumpulan Ayat (dipanggil dari renderCollectionsPanel() di atas).
// `wrap` dikosongkan & diisi ulang tiap kali dipanggil (dipanggil lagi
// sendiri setelah Terima/Tolak supaya kartu yang sudah direspons hilang
// dari daftar tanpa perlu buka-tutup panel).
async function renderPendingSharesInto(wrap) {
  wrap.innerHTML = "";
  if (typeof checkPendingCollectionShares !== "function") return;
  const shares = await checkPendingCollectionShares(currentUser);
  if (!shares || !shares.length) return;
  const box = document.createElement("div");
  box.className = "collection-pending-box";
  const h = document.createElement("h3");
  h.className = "collection-pending-title";
  h.textContent = `🔔 ${shares.length} Kiriman Menunggu Persetujuan`;
  box.appendChild(h);
  // book259 -- PEMBERSIH kiriman ganda: satu kiriman yang terkirim berkali-kali (nama + pengirim sama) tampil berkali-kali.
  // Ditolak SATU PER SATU (berurutan, bukan serentak -- server menghapus baris Sheet dan serentak bisa saling geser); kegagalan dilaporkan dengan pesan aslinya.
  const rejectSeq_ = async (list, statusEl) => {
    let ok = 0; const fails = [];
    for (let i = 0; i < list.length; i++) {
      statusEl.textContent = `Membersihkan ${i + 1}/${list.length}…`;
      const res = await respondToCollectionShare(currentUser, list[i].id, "reject");
      if (res && res.ok) ok++; else fails.push((res && res.error) || "tanpa pesan");
    }
    return { ok, fails };
  };
  const seen_ = {}; const dupes_ = [];
  shares.forEach((sh) => { const k = (sh.fromUsername || "") + "|" + (sh.name || ""); if (seen_[k]) dupes_.push(sh); else seen_[k] = true; });
  const tools = document.createElement("div");
  tools.style.cssText = "display:flex; flex-wrap:wrap; gap:8px; align-items:center; margin:6px 0 10px;";
  const status = document.createElement("span"); status.className = "collection-pending-info";
  const finish_ = (r, what) => {
    if (r.fails.length) alert(`${what}: ${r.ok} berhasil, ${r.fails.length} gagal.\n\nPesan dari server:\n${r.fails[0]}\n\nKalau pesannya \"tidak ditemukan\", kiriman itu sudah tidak ada di server -- muat ulang panel ini (🔄 Sinkron Sekarang).`);
    renderPendingSharesInto(wrap);
  };
  if (dupes_.length) {
    const dupBtn = document.createElement("button");
    dupBtn.type = "button"; dupBtn.className = "chip-btn small";
    dupBtn.textContent = `🧹 Hapus ${dupes_.length} kiriman ganda (sisakan 1)`;
    dupBtn.title = "Menolak semua kiriman yang nama & pengirimnya sama, kecuali yang pertama.";
    dupBtn.addEventListener("click", async () => {
      if (!confirm(`Tolak ${dupes_.length} kiriman ganda? Satu kiriman tiap nama tetap disisakan.`)) return;
      tools.querySelectorAll("button").forEach((b) => { b.disabled = true; });
      finish_(await rejectSeq_(dupes_, status), "Bersihkan ganda");
    });
    tools.appendChild(dupBtn);
  }
  if (shares.length > 1) {
    const allBtn = document.createElement("button");
    allBtn.type = "button"; allBtn.className = "chip-btn small danger";
    allBtn.textContent = `❌ Tolak semua (${shares.length})`;
    allBtn.addEventListener("click", async () => {
      if (!confirm(`Tolak SEMUA ${shares.length} kiriman ini? Tidak bisa dibatalkan.`)) return;
      tools.querySelectorAll("button").forEach((b) => { b.disabled = true; });
      finish_(await rejectSeq_(shares.slice(), status), "Tolak semua");
    });
    tools.appendChild(allBtn);
  }
  tools.appendChild(status);
  if (tools.querySelector("button")) box.appendChild(tools);
  shares.forEach((share) => {
    const card = document.createElement("div");
    card.className = "collection-pending-card";
    const info = document.createElement("span");
    info.className = "collection-pending-info";
    info.innerHTML = `<b>${escapeHtml(share.name)}</b><br>dari <b>${escapeHtml(share.fromUsername)}</b>`;
    card.appendChild(info);
    const btnRow = document.createElement("span");
    btnRow.className = "collection-pending-actions";
    const acceptBtn = document.createElement("button");
    acceptBtn.type = "button";
    acceptBtn.className = "chip-btn small primary";
    acceptBtn.textContent = "✅ Terima";
    acceptBtn.addEventListener("click", async () => {
      acceptBtn.disabled = true;
      const res = await respondToCollectionShare(currentUser, share.id, "accept");
      if (res && res.ok) { renderCollectionsPanel(); } // muat ulang seluruh panel -- kumpulan baru sudah harus ikut tampil
      else { alert("Gagal menerima: " + ((res && res.error) || "Terjadi kesalahan.")); acceptBtn.disabled = false; }
    });
    const rejectBtn = document.createElement("button");
    rejectBtn.type = "button";
    rejectBtn.className = "chip-btn small danger";
    rejectBtn.textContent = "❌ Tolak";
    rejectBtn.addEventListener("click", async () => {
      if (!confirm(`Tolak kiriman "${share.name}" dari ${share.fromUsername}?`)) return;
      rejectBtn.disabled = true;
      const res = await respondToCollectionShare(currentUser, share.id, "reject");
      if (res && res.ok) { renderPendingSharesInto(wrap); }
      else { alert("Gagal menolak: " + ((res && res.error) || "Terjadi kesalahan.")); rejectBtn.disabled = false; }
    });
    btnRow.appendChild(acceptBtn);
    btnRow.appendChild(rejectBtn);
    card.appendChild(btnRow);
    box.appendChild(card);
  });
  wrap.appendChild(box);
}

function renderCollectionsPanel(openId) {
  const container = el("collectionsPanel");
  container.innerHTML = "";
  const collections = loadCollections(currentUser);

  if (openId && collections[openId]) {
    renderCollectionDetailInto(container, openId, collections[openId]);
    return;
  }

  const titleRow0 = document.createElement("div");
  titleRow0.className = "collection-title-row";
  const title = document.createElement("h2");
  title.textContent = "📚 Kumpulan Ayat Saya";
  titleRow0.appendChild(title);
  // BARU (18 Sep 2026, permintaan operator: "gimana caranya supaya bisa
  // sinkron ke yang paling baru?") -- sebelumnya kumpulan HANYA ditarik
  // dari server (refreshCollectionsFromRemote(), js/collections.js)
  // SEKALI diam-diam saat aplikasi pertama dibuka/login (lihat
  // startApp(), di atas berkas ini) -- kalau HP dibuka lebih dulu lalu
  // dibiarkan terbuka/tidak ditutup-buka lagi (mis. PWA/"Add to Home
  // Screen" yang tetap berjalan di latar), sedangkan komputer baru
  // menambah slide BELAKANGAN, HP itu tidak akan pernah tahu ada
  // perubahan sampai dibuka ulang/login ulang. Tombol ini memberi cara
  // MANUAL, kapan saja, menarik ulang versi TERBARU dari server tanpa
  // perlu keluar aplikasi -- dipasang di panel ini (bukan cuma di
  // startApp()) supaya operator bisa memicunya persis saat sedang
  // melihat/curiga datanya ketinggalan.
  if (currentUser) {
    const syncBtn = document.createElement("button");
    syncBtn.className = "chip-btn small";
    syncBtn.type = "button";
    syncBtn.textContent = "🔄 Sinkron Sekarang";
    syncBtn.title = "Tarik ulang Kumpulan Ayat versi TERBARU dari server (berguna kalau perangkat ini belum melihat perubahan yang dibuat di perangkat lain)";
    syncBtn.addEventListener("click", async () => {
      if (typeof Sync === "undefined" || !Sync.enabled()) {
        alert("Sinkron belum aktif di aplikasi ini (CONFIG.APPS_SCRIPT_URL kosong).");
        return;
      }
      syncBtn.disabled = true;
      const originalLabel = syncBtn.textContent;
      syncBtn.textContent = "🔄 Menyinkron…";
      try {
        const changed = await refreshCollectionsFromRemote(currentUser);
        renderCollectionsPanel(); // gambar ulang panel ini (baik ada perubahan atau tidak, supaya tombol kembali normal)
        if (!changed) {
          // Panel sudah digambar ulang di atas (kehilangan tombol lama
          // ini) -- beri tahu lewat alert singkat karena tidak ada
          // indikator lain yang terlihat kalau memang tidak ada yang
          // berubah (sudah paling baru).
          setTimeout(() => alert("Sudah versi paling baru -- tidak ada perubahan dari server."), 50);
        }
      } catch (e) {
        syncBtn.disabled = false;
        syncBtn.textContent = originalLabel;
        alert("Gagal menyinkron: periksa sambungan internet, lalu coba lagi.");
      }
    });
    titleRow0.appendChild(syncBtn);
  }
  // book227 -- simpan SEMUA kumpulan ke file .bvp / impor dari file .bvp (js/collection-bvp.js). Ada di HP & mode 1 layar.
  if (window.BVP) {
    const impBtn = document.createElement("button");
    impBtn.type = "button"; impBtn.className = "chip-btn small"; impBtn.id = "collectionsBvpImportBtn";
    impBtn.textContent = "📥 Impor .bvp"; impBtn.title = "Impor Kumpulan Ayat dari file .bvp (Book Versi Pemulihan)";
    impBtn.addEventListener("click", () => window.BVP.openImport({ username: currentUser, onDone: () => renderCollectionsPanel() }));
    titleRow0.appendChild(impBtn);
    if (Object.keys(collections).length) {
      const expBtn = document.createElement("button");
      expBtn.type = "button"; expBtn.className = "chip-btn small"; expBtn.id = "collectionsBvpExportBtn";
      expBtn.textContent = "📤 Simpan .bvp"; expBtn.title = "Simpan Kumpulan Ayat ke file .bvp (bisa dibaca di Notepad)";
      expBtn.addEventListener("click", () => window.BVP.openExport({ username: currentUser }));
      titleRow0.appendChild(expBtn);
    }
  }
  container.appendChild(titleRow0);

  // BARU -- 🔔 kartu "Kiriman Menunggu Persetujuan" (kalau ada), lihat
  // checkPendingCollectionShares()/respondToCollectionShare() di
  // js/collections.js. Dimuat async (butuh 1x panggilan server) supaya
  // panel utama tetap langsung tampil tanpa menunggu -- kartu ini
  // "menyusul" begitu selesai diambil.
  const pendingWrap = document.createElement("div");
  pendingWrap.id = "collectionsPendingWrap";
  container.appendChild(pendingWrap);
  renderPendingSharesInto(pendingWrap);

  const ids = Object.keys(collections);
  if (!ids.length) {
    const p = document.createElement("p");
    p.className = "media-empty";
    p.textContent = 'Belum ada kumpulan ayat. Buka catatan pada ayat mana pun (klik ayatnya saat membaca), lalu tekan "📚 Simpan ke Kumpulan Ayat".';
    container.appendChild(p);
    return;
  }

  const list = document.createElement("div");
  list.className = "collections-list";
  // PERBAIKAN -- dulu diurutkan pakai createdAt saja (kapan kumpulan itu
  // PERTAMA dibuat), jadi kumpulan lama yang baru saja ditambah/diubah
  // isinya tidak ikut naik ke atas. Sekarang pakai updatedAt (jatuh ke
  // createdAt kalau belum pernah ada updatedAt) supaya kumpulan yang
  // BARU SAJA disimpan/diubah -- oleh sebab apa pun (tambah item, atur
  // ulang urutan, ganti nama, dst) -- selalu tampil PALING ATAS.
  ids
    .sort((a, b) =>
      new Date(collections[b].updatedAt || collections[b].createdAt || 0)
      - new Date(collections[a].updatedAt || collections[a].createdAt || 0)
    )
    .forEach((id) => {
      const col = collections[id];
      const row = document.createElement("div");
      row.className = "collection-card";

      const openBtn = document.createElement("button");
      openBtn.className = "collection-card-open";
      // PERBAIKAN (Kumpulan Ayat generik): kumpulan sekarang bisa berisi
      // campuran ayat/kidung/pengumuman/teks bebas (col.items), bukan cuma
      // ayat (col.verseIds) -- lihat js/collections.js. Label jumlah item
      // disesuaikan supaya tidak menyesatkan (mis. "3 ayat" padahal isinya
      // 1 ayat + 2 pengumuman).
      const itemCount = (col.items || col.verseIds || []).length;
      openBtn.innerHTML = `<div class="plan-option-title">${escapeHtml(col.name)}</div><div class="plan-option-sub">${itemCount} item</div>`;
      openBtn.addEventListener("click", () => renderCollectionsPanel(id));

      const renameBtn = document.createElement("button");
      renameBtn.className = "icon-btn";
      renameBtn.title = "Ganti nama kumpulan ini";
      renameBtn.textContent = "✏️";
      renameBtn.addEventListener("click", () => handleRenameCollection(id, col));

      const delBtn = document.createElement("button");
      delBtn.className = "icon-btn";
      delBtn.title = "Hapus kumpulan ini";
      delBtn.textContent = "🗑️";
      delBtn.addEventListener("click", () => {
        if (confirm(`Hapus kumpulan "${col.name}"? Tidak bisa dibatalkan.`)) {
          deleteCollection(currentUser, id);
          renderCollectionsPanel();
        }
      });

      row.appendChild(openBtn);
      row.appendChild(renameBtn);
      row.appendChild(delBtn);
      list.appendChild(row);
    });
  container.appendChild(list);
}

function renderCollectionDetailInto(container, id, col) {
  const backBtn = document.createElement("button");
  backBtn.className = "chip-btn";
  backBtn.textContent = "← Semua Kumpulan";
  backBtn.addEventListener("click", () => { stopCollectionVersePlayback(); renderCollectionsPanel(); });
  container.appendChild(backBtn);

  const titleRow = document.createElement("div");
  titleRow.className = "collection-title-row";
  const title = document.createElement("h2");
  title.textContent = "📚 " + col.name;
  titleRow.appendChild(title);
  const titleBtns = document.createElement("div");
  titleBtns.className = "collection-title-row-btns";
  const renameBtn = document.createElement("button");
  renameBtn.className = "chip-btn small";
  renameBtn.textContent = "✏️ Ganti Nama";
  renameBtn.addEventListener("click", () => handleRenameCollection(id, col));
  titleBtns.appendChild(renameBtn);
  // book227 -- simpan kumpulan INI ke file .bvp (js/collection-bvp.js)
  if (window.BVP) {
    const bvpBtn = document.createElement("button");
    bvpBtn.type = "button"; bvpBtn.className = "chip-btn small"; bvpBtn.id = "collectionBvpExportOneBtn";
    bvpBtn.textContent = "📤 Simpan .bvp"; bvpBtn.title = "Simpan kumpulan ini ke file .bvp (bisa dibaca di Notepad, bisa diimpor lagi)";
    bvpBtn.addEventListener("click", () => window.BVP.openExport({ username: currentUser, presetId: id }));
    titleBtns.appendChild(bvpBtn);
  }
  // PERBAIKAN (Kumpulan Ayat generik, lihat js/collections.js): kumpulan
  // sekarang bisa berisi campuran ayat/kidung/pengumuman/teks bebas
  // (col.items), bukan cuma ayat (col.verseIds) -- semua pengecekan
  // "kumpulan kosong?" di bawah ini dipindah dari col.verseIds.length ke
  // col.items.length supaya tombol Salin/Layar Penuh & Mode Layar Penuh
  // tetap muncul walau isinya BUKAN ayat sama sekali (mis. cuma
  // pengumuman + teks bebas).
  const items = col.items || [];
  // Tombol "Simpan teks/pengumuman bebas" -- pelengkap "📚 Simpan ke
  // Kumpulan Ayat" yang sudah ada (dipicu dari klik ayat) -- supaya isi
  // campuran ini benar-benar bisa diisi dari panel ini sendiri, bukan
  // cuma kerangka data yang tidak kepakai. Kidung & pengumuman ASLI
  // (bukan teks bebas) akan disambungkan lewat tombol khusus di tab-nya
  // masing-masing pada tahap berikutnya (lihat rencana kerja poin 3 & 4);
  // untuk sekarang jenis "pengumuman" & "teks bebas" bisa diisi manual
  // lewat dialog ini (mis. salin-tempel isi pengumuman yang sedang aktif).
  const addTextBtn = document.createElement("button");
  addTextBtn.className = "chip-btn small";
  addTextBtn.textContent = "➕ Teks / Pengumuman";
  addTextBtn.title = "Tambahkan baris teks bebas atau pengumuman ke kumpulan ini";
  addTextBtn.addEventListener("click", () => handleAddFreeItemToCollection(id, col));
  titleBtns.appendChild(addTextBtn);
  // BARU (5 Sep 2026, atas permintaan) -- "🔗 Tambah Link" (YouTube/Canva/
  // SoundCloud) LANGSUNG dari panel Kumpulan Ayat biasa ini, supaya bisa
  // dipakai dari HP (Mode Layar 1) -- sebelum ini jenis-jenis ini HANYA
  // bisa ditambahkan lewat tab-tab Studio Presentasi (js/presentation-
  // studio.js), yang disembunyikan total di layar sempit (lihat
  // #presentStudioMobileHint di index.html). Lihat
  // handleAddLinkItemToCollection() di bawah untuk detail per jenis.
  const addLinkBtn = document.createElement("button");
  addLinkBtn.className = "chip-btn small";
  addLinkBtn.textContent = "🔗 Tambah Link";
  addLinkBtn.title = "Tambahkan video YouTube, presentasi Canva, atau trek/playlist SoundCloud ke kumpulan ini";
  addLinkBtn.addEventListener("click", () => handleAddLinkItemToCollection(id, col));
  titleBtns.appendChild(addLinkBtn);
  // Tombol "Salin Semua" -- 22 Agu 2026, atas permintaan: bentuk kotak
  // (bukan bulat) disamakan dengan tombol 📋 di layar Kidung, yang
  // sengaja diganti dari .round-media-btn ke .square-media-btn (lihat
  // buildKidungCopyButton() di js/kidung.js, dipakai di js/kidung-ui.js)
  // -- itulah "gambar kotak yang cantik" yang dimaksud (kotak bersudut
  // tumpul, border tipis, bayangan halus). Teksnya sendiri dibangun oleh
  // buildCollectionShareText() di js/collections.js (urut item 1..N
  // sesuai urutan kumpulan, semua jenis -- bukan cuma ayat). Disembunyikan
  // kalau kumpulannya masih kosong.
  if (items.length) {
    const copyAllBtn = document.createElement("button");
    copyAllBtn.type = "button";
    copyAllBtn.className = "square-media-btn collection-copy-btn";
    copyAllBtn.textContent = "📋";
    copyAllBtn.title = "Salin semua item di kumpulan ini ke clipboard (urut 1 sampai terakhir)";
    copyAllBtn.setAttribute("aria-label", "Salin semua item di kumpulan ini");
    copyAllBtn.addEventListener("click", () => {
      const text = buildCollectionShareText(col);
      if (!text) { alert("Tidak ada item yang bisa disalin (mungkin belum ada ayat yang cocok di bahasa saat ini)."); return; }
      copyTextWithFeedback(text, copyAllBtn);
    });
    titleBtns.appendChild(copyAllBtn);

    // Tombol "🔗 Bagikan" -- BARU, kirim SALINAN kumpulan ini (semua
    // item + tema Layar Proyeksi yang sedang dipakai) ke akun pengguna
    // lain, lihat handleShareCollection() & shareCollectionToUser() di
    // js/collections.js. Kumpulan milik Anda sendiri TIDAK berubah.
    const shareBtn = document.createElement("button");
    shareBtn.type = "button";
    shareBtn.className = "chip-btn small";
    shareBtn.textContent = "🔗 Bagikan";
    shareBtn.title = "Bagikan salinan kumpulan ini ke akun pengguna lain";
    shareBtn.addEventListener("click", () => handleShareCollection(id, col));
    titleBtns.appendChild(shareBtn);
  }
  // Tombol "🎨 Terapkan Tema Kiriman" -- BARU, hanya muncul kalau
  // kumpulan INI hasil terima dari 🔗 Bagikan akun lain YANG menyertakan
  // tema Layar Proyeksi mereka (col.theme terisi, lihat
  // shareCollectionToUser_() di apps-script/Code.gs & catatan di
  // refreshCollectionsFromRemote() di js/collections.js). Sebelumnya
  // tema itu cuma tersimpan sebagai data tanpa cara menerapkannya --
  // sekarang klik tombol ini akan menimpa tema Layar Proyeksi MILIK
  // AKUN INI (Studio & Layar 2 kalau sedang terbuka) dengan tema
  // kiriman tadi. Tidak otomatis, harus ditekan sendiri oleh penerima.
  if (col.theme) {
    const applyThemeBtn = document.createElement("button");
    applyThemeBtn.type = "button";
    applyThemeBtn.className = "chip-btn small";
    applyThemeBtn.textContent = "🎨 Terapkan Tema Kiriman";
    applyThemeBtn.title = "Terapkan tema Layar Proyeksi yang disertakan pengirim kumpulan ini ke akun Anda";
    applyThemeBtn.addEventListener("click", () => {
      if (!confirm('Terapkan tema kiriman ini ke Layar Proyeksi Anda? Tema Layar Proyeksi yang sedang Anda pakai sekarang akan diganti.')) return;
      const res = applyCollectionTheme(currentUser, id);
      if (res.ok) {
        alert("✅ Tema kiriman sudah diterapkan ke Layar Proyeksi Anda.");
      } else {
        alert("Gagal menerapkan tema: " + (res.error || "Buka dulu Studio Presentasi (🎛️), lalu coba lagi."));
      }
    });
    titleBtns.appendChild(applyThemeBtn);
  }
  if (items.length) {
    const fsBtn = document.createElement("button");
    fsBtn.className = "chip-btn primary";
    fsBtn.textContent = "⛶ Mode Layar Penuh";
    fsBtn.addEventListener("click", () => openCollectionFullscreen(col, 0));
    titleRow.appendChild(fsBtn); // TETAP di baris judul (bukan ikut dilipat) -- ini aksi utama paling sering dipakai
  }
  container.appendChild(titleRow);

  // BARU (8 Sep 2026, permintaan operator) -- tombol-tombol SEKUNDER
  // (Ganti Nama/Teks-Pengumuman/Tambah Link/Salin Semua/Bagikan/Terapkan
  // Tema, semuanya sudah terkumpul di `titleBtns` di atas) dipindah ke
  // toolbar bisa-dilipat model Kidung (lihat buildCollapsibleToolbar()) --
  // supaya panel Kumpulan Ayat di Mode 1 Layar (HP) tidak dipenuhi
  // sederet tombol begitu dibuka, sesuai contoh "slider seperti di
  // Kidung" yang diminta. "⛶ Mode Layar Penuh" TIDAK ikut dipindah
  // (tetap di titleRow di atas) karena itu aksi yang paling sering
  // langsung ditekan.
  // PERBAIKAN (8 Sep 2026, laporan operator: "di mode HP, masuk Kumpulan
  // Ayat, tombol tambah pengumuman tidak muncul") -- AKAR MASALAH: toolbar
  // ini default TERLIPAT (startCollapsed defaultnya true), jadi di HP yang
  // kelihatan cuma garis tipis + panah kecil di bawah judul, tombol "➕
  // Teks / Pengumuman" dkk jadi tersembunyi di baliknya -- operator
  // menyangka tombolnya hilang/terhapus. SEKARANG dibuka TERBENTANG
  // (startCollapsed: false) begitu panel Kumpulan Ayat dibuka -- seperti
  // sebelum toolbar-bisa-dilipat ini ada -- operator TETAP bisa
  // melipatnya sendiri kalau mau area lebih lega (tekan panahnya), cuma
  // tidak lagi terlipat OTOMATIS di awal.
  container.appendChild(buildCollapsibleToolbar([titleBtns], {
    title: "Sembunyikan/tampilkan tombol Kumpulan Ayat (ganti nama, tambah teks/link, salin, bagikan, dst.)",
    startCollapsed: false,
  }));

  // Baris pilihan "Bahasa suara" (Google Voice) khusus panel Kumpulan Ayat --
  // dipakai oleh tombol ▶️ Google Voice di tiap ayat & di Mode Layar Penuh di bawah.
  // Memakai pengaturan TTS yang SAMA (ttsSettings/pickVoice() dari bagian 13
  // di atas) supaya pilihan suara konsisten dengan menu Pembaca biasa --
  // hanya saja di sini kotak pilihnya ditaruh langsung di panel ini supaya
  // tidak perlu pindah ke menu Pembaca dulu hanya untuk ganti bahasa suara.
  // Bahasa suara hanya relevan kalau ada item AYAT di kumpulan ini (item
  // teks/pengumuman/kidung tidak dibacakan lewat suara ayat) -- lihat
  // hasVerseItems di bawah, dipakai juga di Mode Layar Penuh.
  const hasVerseItems = items.some((it) => it.type === "verse");
  if (hasVerseItems && ttsSupported) {
    const voiceRow = document.createElement("div");
    voiceRow.className = "collection-voice-row";
    const voiceLabel = document.createElement("label");
    voiceLabel.textContent = "🔊 Bahasa suara: ";
    voiceLabel.htmlFor = "colTtsLangSelect";
    const voiceSel = document.createElement("select");
    voiceSel.id = "colTtsLangSelect";
    voiceSel.className = "columns-lang-select";
    [
      { value: "id-ID", label: "Indonesia" },
      { value: "en-US", label: "Inggris" },
      { value: "zh-CN", label: "Mandarin" },
    ].forEach((o) => {
      const opt = document.createElement("option");
      opt.value = o.value;
      opt.textContent = o.label;
      voiceSel.appendChild(opt);
    });
    voiceSel.value = ttsSettings.lang;
    voiceSel.addEventListener("change", () => {
      ttsSettings.lang = voiceSel.value;
      saveTTSSettings(ttsSettings);
      stopCollectionVersePlayback();
      const readerSel = el("ttsLangSelect");
      if (readerSel) readerSel.value = voiceSel.value; // ikut disamakan di menu Pembaca
    });
    voiceLabel.appendChild(voiceSel);
    voiceRow.appendChild(voiceLabel);
    container.appendChild(voiceRow);
  } else if (hasVerseItems && !ttsSupported) {
    const warn = document.createElement("p");
    warn.className = "media-empty";
    warn.textContent = "Perangkat/browser ini tidak mendukung pembacaan suara (Google Voice).";
    container.appendChild(warn);
  }

  if (!items.length) {
    const p = document.createElement("p");
    p.className = "media-empty";
    p.textContent = 'Kumpulan ini masih kosong. Tambahkan ayat lewat "📚 Simpan ke Kumpulan Ayat" saat membaca, atau tekan "➕ Teks / Pengumuman" di atas.';
    container.appendChild(p);
    return;
  }

  // BARU (17 Sep 2026, permintaan operator: "thumbnailnya minta di
  // besar... pakai tombol scroll horizontal bar, sampai selebar HP/layar
  // full") -- slider ukuran pratinjau (thumbnail) YouTube/gambar/PDF di
  // panel Kumpulan Ayat biasa (BUKAN Mode Layar Penuh) -- HANYA muncul
  // kalau kumpulan ini punya minimal 1 item yang punya pratinjau (lihat
  // buildCollectionItemThumbnail_(): youtube_link atau media). Nilainya
  // tersimpan per perangkat (COLLECTION_THUMB_SIZE_KEY) supaya ukuran
  // pilihan terakhir tetap dipakai lain kali panel ini dibuka -- SAMA
  // pola dengan COLLECTION_FS_WIDTH_KEY dkk milik Mode Layar Penuh.
  // Diterapkan lewat CSS custom property --collection-thumb-size (lihat
  // ".collection-item-thumb img" di css/style.css) di `container` ini
  // sendiri supaya berlaku ke SEMUA thumbnail di panel ini sekaligus,
  // termasuk yang gambarnya baru selesai dimuat belakangan (async).
  if (items.some((it) => it.type === "youtube_link" || it.type === "media")) {
    const thumbSizeRow = document.createElement("div");
    thumbSizeRow.className = "collection-thumb-size-row";
    const thumbSizeLabel = document.createElement("label");
    thumbSizeLabel.textContent = "🖼️ Ukuran pratinjau: ";
    thumbSizeLabel.htmlFor = "colThumbSizeSlider";
    const thumbSizeSlider = document.createElement("input");
    thumbSizeSlider.type = "range";
    thumbSizeSlider.id = "colThumbSizeSlider";
    thumbSizeSlider.min = String(COLLECTION_THUMB_SIZE_MIN);
    thumbSizeSlider.max = String(COLLECTION_THUMB_SIZE_MAX);
    thumbSizeSlider.step = "10";
    thumbSizeSlider.value = String(getCollectionThumbSizePx());
    const thumbSizeVal = document.createElement("span");
    thumbSizeVal.className = "collection-thumb-size-value";
    function applyThumbSize(px) {
      container.style.setProperty("--collection-thumb-size", px + "px");
      thumbSizeVal.textContent = px + " px";
    }
    applyThumbSize(getCollectionThumbSizePx());
    thumbSizeSlider.addEventListener("input", () => {
      const px = Number(thumbSizeSlider.value);
      setCollectionThumbSizePx(px);
      applyThumbSize(px);
    });
    thumbSizeLabel.appendChild(thumbSizeSlider);
    thumbSizeRow.appendChild(thumbSizeLabel);
    thumbSizeRow.appendChild(thumbSizeVal);
    container.appendChild(thumbSizeRow);
  }

  // Render 1 baris per item, jenisnya menentukan isi & tombol aksinya --
  // lihat buildCollectionItemRow() di bawah untuk detail per jenis
  // (ayat/teks/pengumuman/kidung).
  const list = document.createElement("div");
  list.className = "collection-verse-list";
  items.forEach((it, i) => {
    const row = buildCollectionItemRow(id, col, it, i, {
      onChanged: () => renderCollectionsPanel(id),
    });
    list.appendChild(row);
  });
  container.appendChild(list);
}

// ------------------------------------------------------------
// Membangun 1 baris item di panel Kumpulan Ayat -- dipakai baik oleh
// renderCollectionDetailInto() di atas MAUPUN openCollectionFullscreen()
// di bawah (Mode Layar Penuh memakai versi ringkasnya sendiri, tapi
// jenis kontennya sama persis, lihat collectionItemDisplayText()).
// Dipisah per `it.type` ("verse" / "text" / "announcement" / "kidung")
// -- kerangka navigasi panah/clicker yang sudah ada dari fitur Mode Layar
// Penuh ayat SEBELUMNYA cukup diperluas render-nya di sini, tidak perlu
// diubah strukturnya.
// ------------------------------------------------------------
// ------------------------------------------------------------
// BARU (18 Sep 2026, permintaan operator "matius 1:1,2,3;yohanes 3:16
// sekarang 4 slide, apa bisa jadi 1 slide isi 4 ayat, atau 2 slide isi
// 2 ayat, terserah operator pilih") -- item Kumpulan Ayat bertipe
// "verse" SEKARANG boleh punya `verseIds` (array, lebih dari 1 id) di
// samping `verseId` lama (dipertahankan = verseIds[0], supaya kode
// LAMA yang cuma baca it.verseId -- dedup addItemToCollection(),
// removeVerseFromCollection(), dst -- tetap jalan tanpa berubah sama
// sekali). Fungsi INI SATU-SATUNYA tempat menggabungkan beberapa ayat
// jadi 1 blok ref+teks siap tayang/tampil -- dipakai baik oleh
// collectionItemRef()/collectionItemBodyText() di bawah (baris daftar,
// Mode Layar Penuh 1-layar) MAUPUN sendGenericItemLive()/
// genericItemRefText() (js/presentation-studio.js, Layar 2) supaya
// format gabungannya SELALU sama persis di mana pun ditampilkan.
// - Kalau semua ayat 1 kitab+1 pasal & berurutan (mis. Matius 1:1,2,3)
//   -> ref dipendekkan jadi rentang "Matius 1:1-3".
// - Kalau ayat lompat pasal/kitab (mis. Matius 1:1,2,3;Yohanes 3:16)
//   -> ref jadi daftar dipisah "; " per kitab (mis.
//   "Matius 1:1-3; Yohanes 3:16"), teks tiap kitab dipisah 1 baris
//   kosong supaya jelas batasnya (bukan 1 paragraf nyambung).
// - Tiap ayat SELALU diberi nomor di depan teksnya (mis. "1 Pada mulanya
//   ...") supaya jelas itu gabungan beberapa ayat, bukan 1 ayat panjang
//   -- konsisten dengan cara resolveRefBlocks() (js/presentation-
//   studio.js, tab Alkitab ketik cepat) menandai rentang ayat.
function combineVerseGroupForSlide(verseIds) {
  const verses = (verseIds || []).map((id) => verseById[id]).filter(Boolean);
  if (!verses.length) return { ref: "", text: "(ayat tidak ditemukan di bahasa saat ini)" };
  if (verses.length === 1) {
    const v = verses[0];
    return { ref: `${v.bookName} ${v.chapter}:${v.verse}`, text: (typeof verseDisplayText === "function" ? verseDisplayText(v) : v.text) };
  }
  // Kelompokkan berurutan per kitab+pasal (TANPA mengurutkan ulang --
  // urutan yang operator ketik/susun sendiri di Kumpulan Ayat tetap
  // dihormati) supaya rentang "1-3" hanya dipakai kalau memang
  // berdekatan di kitab+pasal yang sama.
  const groups = [];
  verses.forEach((v) => {
    const last = groups[groups.length - 1];
    if (last && last.bookName === v.bookName && last.chapter === v.chapter) last.verses.push(v);
    else groups.push({ bookName: v.bookName, chapter: v.chapter, verses: [v] });
  });
  const refParts = groups.map((g) => {
    const nums = g.verses.map((v) => v.verse);
    const lo = nums[0], hi = nums[nums.length - 1];
    const range = lo === hi ? `${lo}` : `${lo}-${hi}`;
    return `${g.bookName} ${g.chapter}:${range}`;
  });
  const textParts = groups.map((g) => g.verses.map((v) => `${v.verse} ${(typeof verseDisplayText === "function" ? verseDisplayText(v) : v.text)}`).join(" "));
  return { ref: refParts.join("; "), text: textParts.join("\n\n") };
}

// BARU (v56, 15 Okt 2026) -- item ayat MULTI-BAHASA di Kumpulan Ayat
// (it.langs = kode bahasa >1, disimpan lewat tombol "➕ Daftar" di Studio,
// lihat addVerseGroupToCollection() di js/collections.js). Ayat tiap bahasa
// dicari ulang dari ayat bahasa pertama (kitab+pasal+nomor ayat), jadi
// SELALU ayat yang sama di semua bahasa. Balikan null kalau bukan item
// multi-bahasa / ayatnya tidak ditemukan -> pemanggil jatuh ke jalur lama.
// Balikan: { ref, groups:[{ref, texts:[{code,label,text}]}], flatTexts, plainText }
// Juga dipakai item gabungan 1 BAHASA yang minta "nama ayat di atas tiap
// ayat" (it.verseIds >1 + it.eachRef === true): langs = [bahasa ayat itu],
// label bahasa dikosongkan (tidak ada tag IND/ENG kalau cuma 1 bahasa).
function isMultiLangVerseItem_(it) {
  return !!(it && it.type === "verse" && Array.isArray(it.langs) && it.langs.length > 1);
}
function isStructuredVerseItem_(it) {
  return isMultiLangVerseItem_(it) || !!(it && it.type === "verse" && it.eachRef === true && it.verseIds && it.verseIds.length > 1);
}
// BARU (v62, 15 Okt 2026, permintaan operator: "bukan nama ayat per ayat, tapi digabung
// Matius 28:18-20 jadi satu saja supaya tidak ribet") -- gabungkan ayat-ayat BERURUTAN dari
// kitab+pasal yang sama jadi SATU blok bernama rentang ("Matius 28:19-20"). Di dalam blok,
// tiap bahasa memuat ayat-ayatnya berurutan (diberi nomor kalau >1 ayat). Dipakai Studio
// (buildMultiLangGroupSlide_) & resolveMultiLangVerseItem_ di bawah.
// `groups`: [{ texts:[{code,label,text}], _bk, _ch, _vs, _bn }] (1 elemen = 1 ayat, urutan tampil).
// Balikan: [{ ref, texts:[{code,label,text}] }] -- ref = "Kitab pasal:ayat" / "Kitab pasal:awal-akhir".
function mergeSlideGroupsByRange_(groups) {
  const merged = [];
  groups.forEach((g) => {
    const last = merged[merged.length - 1];
    if (last && last.bk === g._bk && last.ch === g._ch) last.items.push(g);
    else merged.push({ bk: g._bk, ch: g._ch, bn: g._bn, items: [g] });
  });
  return merged.map((m) => {
    const lo = m.items[0]._vs, hi = m.items[m.items.length - 1]._vs;
    const many = m.items.length > 1;
    const codes = [];
    m.items.forEach((it) => it.texts.forEach((t) => { if (codes.indexOf(t.code) < 0) codes.push(t.code); }));
    const texts = codes.map((code) => {
      let label = "";
      const parts = [];
      m.items.forEach((it) => {
        const t = it.texts.find((x) => x.code === code);
        if (t) { label = t.label; parts.push(many ? `${it._vs} ${t.text}` : t.text); }
      });
      return { code, label, text: parts.join(" ") };
    });
    return { ref: `${m.bn} ${m.ch}:${lo === hi ? lo : lo + "-" + hi}`, texts };
  });
}

function resolveMultiLangVerseItem_(it) {
  if (!isStructuredVerseItem_(it)) return null;
  const ids = it.verseIds && it.verseIds.length ? it.verseIds : [it.verseId];
  const base = ids.map((id) => verseById[id]).filter(Boolean);
  if (!base.length) return null;
  const multi = isMultiLangVerseItem_(it);
  const langs = multi ? it.langs : [base[0].lang];
  const labels = (typeof BIBLE_VERSION_SHORT_LABELS !== "undefined") ? BIBLE_VERSION_SHORT_LABELS : {};
  const labelOf = (code) => (multi ? (labels[code] || String(code).toUpperCase()) : "");
  const eachRef = it.eachRef !== false && base.length > 1; // 1 ayat saja: nama ayat cukup di atas
  const groups = [];
  base.forEach((v) => {
    const texts = [];
    langs.forEach((code) => {
      const hit = (getChapterVerses(code, v.bookNumber, v.chapter) || []).find((x) => x.verse === v.verse);
      if (hit) texts.push({ code, label: labelOf(code), text: (typeof verseDisplayText === "function" ? verseDisplayText(hit) : hit.text), _n: v.verse });
    });
    if (texts.length) groups.push({ ref: eachRef ? `${v.bookName} ${v.chapter}:${v.verse}` : "", texts, _bk: v.bookNumber, _ch: v.chapter, _vs: v.verse, _bn: v.bookName });
  });
  if (!groups.length) return null;
  const ref = combineVerseGroupForSlide(base.map((v) => v.id)).ref;
  const single = groups.length === 1;
  const flatTexts = langs.map((code) => {
    const parts = groups.map((g) => { const t = g.texts.find((x) => x.code === code); return t ? (single ? t.text : `${t._n} ${t.text}`) : ""; }).filter(Boolean);
    return parts.length ? { code, label: labelOf(code), text: parts.join(" ") } : null;
  }).filter(Boolean);
  groups.forEach((g) => g.texts.forEach((t) => { delete t._n; }));
  // v62: nama di atas blok = rentang gabungan (Matius 28:19-20), bukan per ayat.
  if (eachRef) {
    const mergedGroups = mergeSlideGroupsByRange_(groups.map((g) => ({ texts: g.texts, _bk: g._bk, _ch: g._ch, _vs: g._vs, _bn: g._bn })));
    groups.length = 0;
    mergedGroups.forEach((g) => groups.push(g));
  } else {
    groups.forEach((g) => { delete g._bk; delete g._ch; delete g._vs; delete g._bn; });
  }
  const plainText = groups.map((g) => (g.ref ? g.ref + "\n" : "") + g.texts.map((t) => (t.label ? `[${t.label}] ` : "") + (typeof stripStrongMarkers === "function" ? stripStrongMarkers(t.text) : t.text)).join("\n")).join("\n\n");
  return { ref, groups, flatTexts, plainText };
}

function collectionItemRef(it) {
  if (it.type === "verse" && it.notesPage) { // book233 -- halaman catatan kaki
    const v0 = verseById[it.verseId];
    const baseRef = (it.verseIds && it.verseIds.length > 1) ? combineVerseGroupForSlide(it.verseIds).ref : (v0 ? `${v0.bookName} ${v0.chapter}:${v0.verse}` : it.verseId); // book240: gabungan
    return baseRef + ` 📝 Catatan ${it.notesPage.i}/${it.notesPage.n}`;
  }
  if (it.type === "verse") {
    // BARU (18 Sep 2026) -- it.verseIds (>1 ayat digabung 1 slide),
    // lihat combineVerseGroupForSlide() di atas.
    if (it.verseIds && it.verseIds.length > 1) return combineVerseGroupForSlide(it.verseIds).ref;
    const v = verseById[it.verseId];
    return v ? `${v.bookName} ${v.chapter}:${v.verse}` : it.verseId;
  }
  if (it.type === "text") return "📝 Teks Bebas";
  if (it.type === "announcement") return it.title ? `📢 ${it.title}` : "📢 Pengumuman";
  if (it.type === "kidung") {
    const bukuLabel = it.buku && String(it.buku).trim().toLowerCase() !== "kidung" ? it.buku + " " : "";
    const noLabel = typeof formatKidungNo === "function" ? formatKidungNo(it.buku || "Kidung", it.kidungNo) : it.kidungNo;
    // PERMINTAAN OPERATOR (28 Agu 2026): ikon di depan "No. XXX -- Judul"
    // ini SEKARANG diambil dari kolom "ikon" di Google Sheet Kidung
    // (lihat normalizeKidungRecord() di js/csv.js), BUKAN lagi ditulis
    // tetap di kode ("🎵" dulu, sering tampil sebagai glyph polos "♪"
    // di sebagian layar/monitor dan terlihat seperti "gambar musik").
    // Kalau kolom itu masih kosong/belum ditambahkan di Sheet, dipakai
    // fallback "♪" (karakter not musik polos, BUKAN emoji berwarna) --
    // supaya kidung yang belum diisi kolom "ikon"-nya tetap tampil wajar.
    let ikon = it.ikon || "♪";
    // book188 -- ikon berupa HURUF kode buku (K/S/Y...) + nama buku ("Suplemen") dulu tampil dobel
    // ("SSuplemen 200", "YYoung People 7"). Kalau ikon huruf itu sama dengan awal nama bukunya,
    // ikon dibuang -- nama buku cukup tampil 1x ("Suplemen 200"). Kidung biasa tetap "K169".
    if (bukuLabel && /^[A-Za-z]{1,3}$/.test(String(ikon).trim()) && bukuLabel.toLowerCase().startsWith(String(ikon).trim().toLowerCase())) ikon = "";
    // PERMINTAAN OPERATOR (28 Agu 2026, revisi lagi hari yang sama): tulisan
    // "No." dulu selalu ditulis di antara ikon & nomor (mis. "K No. 169"),
    // membuat baris judul di Layar 2 (present.html) terasa panjang &
    // bertele-tele. Sekarang "No." DIHAPUS dan ikon disambung LANGSUNG ke
    // nomornya tanpa spasi (mis. "K169") -- kalau bukunya bukan "Kidung"
    // (mis. "Suplemen"), nama bukunya tetap tampil di antara ikon & nomor
    // seperti sebelumnya (mis. "♪Suplemen 200"), cuma "No." -nya yang
    // hilang. Ref ini dipakai ULANG di mana pun kidung ditampilkan (baris
    // daftar di sini, pratinjau Studio, MAUPUN judul besar di Layar 2 --
    // lihat genericItemRefText() di js/presentation-studio.js), jadi
    // perubahan ini otomatis konsisten di semua tempat sekaligus.
    return `${ikon}${bukuLabel}${noLabel}${it.title ? " — " + it.title : ""}`;
  }
  // BARU (27 Agu 2026) -- item PDF/gambar dari Media Tersimpan, lihat
  // addMediaToCollection() di js/collections.js.
  if (it.type === "media") {
    const pageLabel = it.pageCount > 1 ? ` (hal ${(it.pageIndex || 0) + 1}/${it.pageCount})` : "";
    return `📎 ${it.name || "Berkas"}${pageLabel}`;
  }
  // BARU (4 Sep 2026) -- item Canva & SoundCloud (roadmap
  // ROADMAP-ai-presentation.md Bagian 3 & 4, tab "🔗 Link" Studio
  // Presentasi). Judul dipakai kalau operator sempat mengisinya saat
  // menempel link; kalau kosong, fallback ke label generik supaya baris
  // daftar tetap masuk akal.
  if (it.type === "canva") return `🖼️ Canva${it.title ? ": " + it.title : ""}`;
  if (it.type === "soundcloud") return `🎧 SoundCloud${it.title ? ": " + it.title : ""}`;
  // BARU (18 Sep 2026) -- item MP3/Audio (link langsung atau Google
  // Drive), lihat addMp3ToCollection() (js/collections.js).
  if (it.type === "mp3") return `🎵 MP3/Audio${it.title ? ": " + it.title : ""}`;
  // BARU (book190) -- item 🎬 Video Lokal (MP4 dari komputer, tidak diunggah). Cuma menyimpan NAMA berkasnya;
  // videonya dicari lagi di folder/berkas yang terhubung di Studio saat ditayangkan.
  if (it.type === "localvideo") return `🎬 Video Lokal: ${it.name || it.title || "(tanpa nama)"}`;
  // BARU (5 Sep 2026) -- item YouTube portabel (addYoutubeLinkToCollection(),
  // js/collections.js), ditambahkan lewat tombol "🔗 Tambah Link" di panel
  // ini sendiri (bisa dari HP) -- beda dari it.type==="media" yang jadi
  // referensi Media Tersimpan Studio.
  if (it.type === "youtube_link") return `▶️ YouTube${it.title ? ": " + it.title : ""}`;
  // BARU (9 Sep 2026) -- item "🖥️ Mode Layar" (Welcome/Next Up) & "🗺️ Peta".
  if (it.type === "modescreen") {
    const meta = (window.MODE_SCREEN_KIND_META && window.MODE_SCREEN_KIND_META[it.kind]) || { icon: "👋", label: "Welcome" };
    return `${meta.icon} ${meta.label}${it.title ? ": " + it.title : ""}`;
  }
  if (it.type === "map") return `🗺️ Peta${it.mapName ? ": " + it.mapName : ""}`;
  return "(jenis tidak dikenal)";
}

// Dipakai dimana pun teks POLOS (bukan HTML) dibutuhkan -- baris daftar
// kumpulan (buildCollectionItemRow di atas) & sebagai dasar untuk
// collectionItemBodyHtml() di bawah (Mode Layar Penuh, yang menambahkan
// highlight kuning khusus untuk koor kidung, meniru tampilan Layar 2 --
// lihat js/presentation-studio.js untuk versi Studio 2 Layarnya).
function collectionItemBodyText(it) {
  if (it.type === "verse" && it.notesPage) return `📝 Catatan kaki${it.verseIds && it.verseIds.length > 1 ? " gabungan" : ""} ${it.notesPage.lang === "eng" ? "(Inggris)" : "(Indonesia)"} — halaman ${it.notesPage.i} dari ${it.notesPage.n}`; // book233 (+ book240 gabungan)
  if (it.type === "verse") {
    if (it.textOverride) return it.textOverride; // BARU (22 Nov 2026) -- teks hasil edit di Kumpulan Ayat
    // BARU (v56) -- item multi-bahasa: tampilkan semua bahasa (IND lalu ENG dst) per ayat.
    const ml = resolveMultiLangVerseItem_(it);
    if (ml) return ml.plainText;
    // BARU (18 Sep 2026) -- lihat catatan combineVerseGroupForSlide() di atas.
    if (it.verseIds && it.verseIds.length > 1) return combineVerseGroupForSlide(it.verseIds).text;
    const v = verseById[it.verseId];
    return v ? v.text : "(ayat tidak ditemukan di bahasa saat ini)";
  }
  if (it.type === "text") return it.text;
  if (it.type === "announcement") return it.text;
  if (it.type === "kidung") {
    // Item kidung sekarang menyimpan SNAPSHOT 1 slide (bait + koorTeks
    // milik slide itu) -- lihat catatan bentuk data di js/collections.js
    // (addKidungToCollection) & tab Kidung Studio Presentasi
    // (js/presentation-studio.js, wireKidungTab()) yang mengisinya.
    const baitText = (it.bait || []).map((b) => (b.noBait ? b.noBait + ". " : "") + b.teks).join("\n\n");
    if (!baitText && !it.koorTeks) return "(syair kidung tidak tersedia untuk slide ini)";
    return it.koorTeks ? `${baitText}${baitText ? "\n\n" : ""}Koor:\n${it.koorTeks}` : baitText;
  }
  // BARU (27 Agu 2026) -- item "media" (PDF/gambar) TIDAK punya bentuk
  // teks yang masuk akal (isinya gambar, bukan syair/ayat) -- di sini
  // (dipakai daftar teks polos & Mode Layar Penuh 1-monitor, js/app.js)
  // cuma ditampilkan sebagai keterangan singkat. Untuk MENAYANGKANNYA
  // sungguhan (gambarnya, bukan cuma keterangan ini), pakai Studio
  // Presentasi (js/presentation-studio.js, sendGenericItemLive() sudah
  // menangani jenis ini dengan mengambil gambarnya dari Media Tersimpan).
  // PERBAIKAN (17 Sep 2026, permintaan operator: "tulisan itu ganggu,
  // mendingan kosong saja") -- dulu ketiga jenis ini (media/canva/
  // soundcloud) menampilkan tulisan keterangan "(...-- tayangkan lewat
  // Studio Presentasi)" di baris daftar Kumpulan Ayat biasa. SEKARANG
  // dikosongkan saja (bukan diganti tulisan lain) -- ketiganya SUDAH
  // punya pratinjau/thumbnail sendiri di baris itu (lihat
  // buildCollectionItemThumbnail_()) dan SUDAH bisa langsung tayang
  // sungguhan (bukan cuma keterangan) di Mode Layar Penuh
  // (isEmbeddableCollectionItem() -> buildCollectionFsEmbed(), bukan
  // lewat fungsi ini) -- jadi tulisan placeholder ini sudah tidak
  // dibutuhkan sama sekali di kedua tempat, aman dikosongkan total.
  if (it.type === "media") return "";
  if (it.type === "canva") return "";
  if (it.type === "soundcloud") return "";
  if (it.type === "mp3") return "";
  if (it.type === "localvideo") return ""; // book190
  // BARU (5 Sep 2026) -- lihat catatan di collectionItemRef() di atas.
  // Beda dari "media"/"canva"/"soundcloud" (yang keterangannya menyuruh
  // pindah ke Studio Presentasi), video YouTube portabel ini SUDAH bisa
  // langsung tayang di Mode Layar Penuh 1-layar ini sendiri (lihat
  // buildCollectionFsEmbed() di bawah) -- keterangan ini cuma tampil di
  // daftar teks polos (bukan Mode Layar Penuh).
  if (it.type === "youtube_link") return "(video YouTube)";
  // BARU (9 Sep 2026) -- lihat catatan collectionItemRef() di atas.
  if (it.type === "modescreen") {
    const parts = [];
    if (it.subtitle) parts.push(it.subtitle);
    if (Array.isArray(it.bullets) && it.bullets.length) parts.push(it.bullets.join("\n"));
    return parts.length ? parts.join("\n\n") : "(layar Welcome/Next Up -- tayangkan lewat Studio Presentasi)";
  }
  if (it.type === "map") return "(peta interaktif -- tayangkan lewat Studio Presentasi)";
  return "";
}

// Versi HTML dari collectionItemBodyText() -- SATU-SATUNYA perbedaan:
// khusus item "kidung", baris koor ditandai kelas .collection-fs-koor
// (kuning, lihat css/style.css) supaya Mode Layar Penuh 1-monitor ini
// terasa SAMA seperti tampilan Layar 2 di Studio Presentasi walau
// dipakai TANPA monitor kedua sama sekali. Item jenis lain apa adanya
// (di-escape, baris baru -> <br>), tidak ada styling tambahan.
function collectionItemBodyHtml(it) {
  if (it.type === "kidung" && ((it.bait && it.bait.length) || it.koorTeks)) {
    const baitHtml = (it.bait || [])
      .map((b) => `<div>${escapeHtml((b.noBait ? b.noBait + ". " : "") + b.teks).replace(/\n/g, "<br>")}</div>`)
      .join('<div class="collection-fs-gap">&nbsp;</div>');
    // PERMINTAAN OPERATOR (5 Sep 2026): dulu SELURUH blok koor (label
    // "Koor:" MAUPUN isinya) diwarnai kuning sekaligus (lihat CSS lama
    // .collection-fs-koor di css/style.css). Sekarang dipecah 2 bagian --
    // label "Koor:" tetap kuning (.collection-fs-koor-label), isi
    // koornya sendiri BALIK ke warna teks dasar (.collection-fs-koor-body,
    // var(--ink), ikut tema yang sedang aktif) -- supaya hanya labelnya
    // saja yang menonjol kuning, bukan seluruh baris koor.
    const koorHtml = it.koorTeks
      ? `<div class="collection-fs-gap">&nbsp;</div><div class="collection-fs-koor"><b class="collection-fs-koor-label">Koor:</b><br><span class="collection-fs-koor-body">${escapeHtml(it.koorTeks).replace(/\n/g, "<br>")}</span></div>`
      : "";
    return baitHtml + koorHtml;
  }
  return escapeHtml(collectionItemBodyText(it)).replace(/\n/g, "<br>");
}

// ------------------------------------------------------------
// BARU (5 Sep 2026, permintaan operator) -- Canva, SoundCloud, MAUPUN
// YouTube sekarang bisa DITAYANGKAN LANGSUNG (bukan cuma tulisan
// keterangan "tayangkan lewat Studio Presentasi") di Mode Layar Penuh
// 1-layar Kumpulan Ayat (openCollectionFullscreen() di bawah) -- dipakai
// TANPA perlu Studio Presentasi/monitor kedua sama sekali, cocok untuk
// dipakai sendirian lewat HP.
// ------------------------------------------------------------
// Item mana saja yang punya bentuk embed (bukan teks polos) di Mode
// Layar Penuh -- dipakai openCollectionFullscreen() untuk memutuskan
// apakah menampilkan .collection-fs-text (teks biasa) ATAU kotak embed.
function isEmbeddableCollectionItem(it) {
  return !!it && (it.type === "canva" || it.type === "soundcloud" || it.type === "mp3" || it.type === "media" || it.type === "youtube_link");
}

// Sama PERSIS logikanya dengan resolveSoundCloudSrc() di present.html
// (Layar 2 Studio Presentasi) -- lihat catatan panjang di sana & Bagian 8
// ROADMAP-ai-presentation.md soal kenapa link pendek "on.soundcloud.com/..."
// butuh diterjemahkan dulu lewat oEmbed resmi SoundCloud sebelum dipasang
// ke widget publik. Sengaja DISALIN (bukan dipakai bareng lewat 1 fungsi)
// karena present.html berjalan di jendela/dokumen terpisah (popup Layar 2)
// -- tidak bisa saling memanggil fungsi antar dokumen. auto_play sengaja
// SELALU false di sini (beda dari Layar 2 yang defaultnya true) -- Mode
// Layar Penuh ini dipakai perorangan lewat HP, memutar audio otomatis
// tanpa diminta dianggap kurang sopan di banyak browser (Chrome/Safari HP
// biasanya memblokirnya diam-diam pula), operator/jemaat menekan ▶️ pada
// widgetnya sendiri kalau mau memutar.
async function resolveSoundCloudSrcForCollection(trackUrl) {
  if (window.SCLink) trackUrl = window.SCLink.clean(trackUrl) || trackUrl; // book200: bersihkan link (teks Bagikan, m.soundcloud.com, ?si=...) sebelum ke widget
  const paramsTail = "&auto_play=false&color=%23d8b45c&show_user=true&visual=false&buying=false&sharing=false&download=false";
  // book205 -- lapis utama js/sclink.js (alias -> cache -> oEmbed -> Apps Script); gagal -> cara lama di bawah
  if (window.SCLink && window.SCLink.resolve) { try { const r = await window.SCLink.resolve(trackUrl); if (r.ok) return window.SCLink.playerSrc(r.url, paramsTail); } catch (e) { /* lanjut */ } }
  try {
    const oembedUrl = "https://soundcloud.com/oembed?format=json&iframe=true&url=" + encodeURIComponent(trackUrl);
    const res = await fetch(oembedUrl);
    if (res.ok) {
      const json = await res.json();
      const html = (json && json.html) || "";
      const srcMatch = /src="([^"]+)"/.exec(html);
      if (srcMatch) srcMatch[1] = srcMatch[1].replace(/&amp;/g, "&"); // book202: jawaban oEmbed bisa memakai "&amp;" -- dinormalkan dulu supaya parameter url= tetap terbaca
      if (srcMatch && srcMatch[1]) {
        const urlParamMatch = /[?&]url=([^&]+)/.exec(srcMatch[1]);
        if (urlParamMatch && urlParamMatch[1]) return "https://w.soundcloud.com/player/?url=" + urlParamMatch[1] + paramsTail;
        return srcMatch[1]; // fallback: pakai src dari oEmbed apa adanya kalau pola "url=" tidak ketemu
      }
    }
  } catch (err) {
    // Jaringan gagal / oEmbed tidak bisa dihubungi -- lanjut ke fallback di bawah, JANGAN throw
  }
  return "https://w.soundcloud.com/player/?url=" + encodeURIComponent(trackUrl) + paramsTail;
}

// ------------------------------------------------------------
// BARU (17 Sep 2026, permintaan operator) -- pratinjau kotak kecil
// (thumbnail) utk item YouTube (link portabel MAUPUN dari Media
// Tersimpan)/gambar/PDF di panel Kumpulan Ayat BIASA (Mode 1 Layar,
// SEBELUM masuk Mode Layar Penuh) -- meniru fitur serupa yang sudah ada
// di daftar Kumpulan Ayat Studio Presentasi (`.ps-verse-thumb`,
// fillCollectionThumbnails_(), js/presentation-studio.js), tapi versi
// panel ini SENGAJA disalin sendiri (bukan dipanggil lintas file) --
// sama alasannya dengan normalizeCanvaLinkSimple_() di atas: supaya
// panel ini tetap bisa dipakai TANPA presentation-studio.js dimuat sama
// sekali (dipakai dari HP, tab Studio disembunyikan di layar sempit).
// Rasio ASLI otomatis terjaga (potret tetap potret, lanskap tetap
// lanskap, 1:1 otomatis ikut persegi) lewat CSS
// ".collection-item-thumb img" (height tetap, width menyesuaikan,
// dibatasi max-width) -- TIDAK perlu deteksi orientasi manual.
// ------------------------------------------------------------
// BARU (17 Sep 2026, permintaan operator) -- ukuran (tinggi) pratinjau/
// thumbnail YouTube/gambar/PDF di panel Kumpulan Ayat biasa (Mode 1
// Layar), diatur lewat slider (lihat renderCollectionDetailInto()) --
// tersimpan per perangkat, rentang dari sekecil tampilan lama (96px)
// sampai cukup besar utk hampir selebar layar HP tegak (lanskap akan
// otomatis ikut selebar itu juga, lihat CSS ".collection-item-thumb img",
// rasio asli tetap terjaga lewat width:auto + object-fit:contain).
const COLLECTION_THUMB_SIZE_KEY = "bible_app_collection_thumb_size_v1";
const COLLECTION_THUMB_SIZE_DEFAULT = 96;
const COLLECTION_THUMB_SIZE_MIN = 60;
const COLLECTION_THUMB_SIZE_MAX = 640;
function getCollectionThumbSizePx() {
  const v = parseInt(localStorage.getItem(COLLECTION_THUMB_SIZE_KEY), 10);
  return (v && v >= COLLECTION_THUMB_SIZE_MIN && v <= COLLECTION_THUMB_SIZE_MAX) ? v : COLLECTION_THUMB_SIZE_DEFAULT;
}
function setCollectionThumbSizePx(px) {
  localStorage.setItem(COLLECTION_THUMB_SIZE_KEY, String(Math.max(COLLECTION_THUMB_SIZE_MIN, Math.min(COLLECTION_THUMB_SIZE_MAX, Math.round(px)))));
}
function extractYoutubeIdSimple_(url) {
  if (!url) return null;
  const s = String(url).trim();
  const patterns = [
    /youtu\.be\/([A-Za-z0-9_-]{6,})/,
    /youtube\.com\/watch\?[^#]*v=([A-Za-z0-9_-]{6,})/,
    /youtube\.com\/shorts\/([A-Za-z0-9_-]{6,})/,
    /youtube\.com\/embed\/([A-Za-z0-9_-]{6,})/,
  ];
  for (const re of patterns) {
    const m = s.match(re);
    if (m) return m[1];
  }
  if (/^[A-Za-z0-9_-]{10,15}$/.test(s)) return s;
  return null;
}
function buildCollectionItemThumbnail_(it) {
  if (it.type === "youtube_link" && it.embedUrl) {
    const ytId = extractYoutubeIdSimple_(it.embedUrl);
    if (!ytId) return null;
    const wrap = document.createElement("div");
    wrap.className = "collection-item-thumb";
    const img = document.createElement("img");
    img.src = `https://i.ytimg.com/vi/${ytId}/mqdefault.jpg`;
    img.alt = it.title || "Pratinjau video YouTube";
    wrap.appendChild(img);
    return wrap;
  }
  if (it.type === "media" && it.mediaItemId && typeof loadMediaItems === "function") {
    const wrap = document.createElement("div");
    wrap.className = "collection-item-thumb collection-item-thumb-loading";
    loadMediaItems(currentUser).then((mediaItems) => {
      const mediaItem = (mediaItems || []).find((m) => m.id === it.mediaItemId);
      const pageIndex = it.pageIndex || 0;
      const raw = mediaItem && Array.isArray(mediaItem.images) ? mediaItem.images[pageIndex] : null;
      let src = null;
      if (raw && mediaItem.type === "youtube") {
        const ytId = extractYoutubeIdSimple_(raw);
        src = ytId ? `https://i.ytimg.com/vi/${ytId}/mqdefault.jpg` : null;
      } else if (raw) {
        src = raw;
      }
      wrap.classList.remove("collection-item-thumb-loading");
      if (!src) { wrap.remove(); return; }
      const img = document.createElement("img");
      img.src = src;
      img.alt = it.name || "Pratinjau berkas";
      wrap.appendChild(img);
    }).catch(() => wrap.remove());
    return wrap;
  }
  return null;
}

function buildCollectionItemRow(id, col, it, i, opts) {
  const v = it.type === "verse" ? verseById[it.verseId] : null;
  const noteText = v ? getPersonalNote(currentUser, it.verseId) : "";
  const ref = collectionItemRef(it);
  const bodyText = collectionItemBodyText(it);

  // BARU (4 Sep 2026, permintaan operator) -- lihat catatan panjang di
  // removeKidungGroupFromCollection() (js/collections.js): kidung yang
  // ditambahkan lewat "➕ Semua" tersimpan sebagai BANYAK item terpisah
  // (1 per bait) -- menghapusnya dulu berarti menekan "Hapus" satu per
  // satu sebanyak jumlah baitnya. Kalau baris ini kidung DAN ada lebih
  // dari 1 bait kidung yang sama tersimpan DAN ini kemunculan PERTAMA-nya
  // (supaya tombolnya cuma muncul 1x, bukan di tiap baris bait), tampilkan
  // tombol tambahan utk menghapus SEMUA bait kidung itu sekaligus.
  let groupRemoveBtnHtml = "";
  let groupCount = 0;
  if (it.type === "kidung") {
    const sameGroupIdx = [];
    col.items.forEach((x, xi) => {
      if (x && x.type === "kidung" && x.buku === it.buku && String(x.kidungNo) === String(it.kidungNo)) sameGroupIdx.push(xi);
    });
    groupCount = sameGroupIdx.length;
    if (groupCount > 1 && sameGroupIdx[0] === i) {
      groupRemoveBtnHtml = `<button type="button" class="chip-btn small danger col-remove-group-btn">🗑️ Hapus ${groupCount} Bait Kidung Ini</button>`;
    }
  }
  // BARU (12 Sep 2026, permintaan operator "hapus langsung seluruh isi
  // PDF, dulu bisa sekarang tidak") -- SAMA PERSIS pola kidung di atas,
  // tapi untuk item "media" (PDF/gambar dari "➕ Semua Halaman") yang
  // mediaItemId-nya sama -- lihat removeMediaGroupFromCollection()
  // (js/collections.js).
  let mediaGroupRemoveBtnHtml = "";
  let mediaGroupCount = 0;
  if (it.type === "media" && it.mediaItemId) {
    const sameMediaIdx = [];
    col.items.forEach((x, xi) => {
      if (x && x.type === "media" && x.mediaItemId === it.mediaItemId) sameMediaIdx.push(xi);
    });
    mediaGroupCount = sameMediaIdx.length;
    if (mediaGroupCount > 1 && sameMediaIdx[0] === i) {
      mediaGroupRemoveBtnHtml = `<button type="button" class="chip-btn small danger col-remove-mediagroup-btn">🗑️ Hapus Semua ${mediaGroupCount} Halaman Ini</button>`;
    }
  }

  // BARU (18 Sep 2026, permintaan operator "kidung typo/kedobelan, mau
  // dibenerin langsung dari app") -- tombol edit HANYA untuk item kidung
  // (bukan ayat/teks/media/dst -- yang lain punya sumber berbeda-beda,
  // lihat catatan updateKidungItemTextInCollection() di js/collections.js
  // untuk kenapa fitur ini dibatasi ke kidung dulu).
  const editKidungBtnHtml = it.type === "kidung" ? '<button type="button" class="chip-btn small col-edit-kidung-btn">✏️ Edit Teks</button>' : "";

  const item = document.createElement("div");
  item.className = "collection-verse-item";
  item.innerHTML = `
    <div class="collection-verse-num">${i + 1}</div>
    <div class="collection-verse-body">
      <div class="result-ref">${escapeHtml(ref)}</div>
      <div class="result-text"></div>
      <div class="collection-verse-actions">
        <button type="button" class="chip-btn small primary col-openhere-btn" title="Buka Mode Layar Penuh, mulai LANGSUNG dari item ini (tidak perlu tekan Selanjutnya berkali-kali dari awal)">▶️ Buka di Sini</button>
        ${v && ttsSupported ? '<button type="button" class="chip-btn small col-play-btn">▶️ Google Voice</button>' : ""}
        <button type="button" class="chip-btn small col-move-top-btn" title="Pindahkan ke paling awal">⏮️ Awal</button>
        <button type="button" class="chip-btn small col-move-up-btn" title="Naikkan urutan">⬆️</button>
        <button type="button" class="chip-btn small col-move-down-btn" title="Turunkan urutan">⬇️</button>
        <button type="button" class="chip-btn small col-move-bottom-btn" title="Pindahkan ke paling akhir">⏭️ Akhir</button>
        ${noteText ? '<button type="button" class="chip-btn small col-note-toggle">📝 Lihat Catatan</button>' : ""}
        ${v ? '<button type="button" class="chip-btn small col-open-btn">📖 Buka di Pembaca</button>' : ""}
        ${editKidungBtnHtml}
        ${groupRemoveBtnHtml}
        ${mediaGroupRemoveBtnHtml}
        <button type="button" class="chip-btn small danger col-remove-btn">Hapus</button>
      </div>
      ${noteText ? '<div class="collection-verse-note" hidden></div>' : ""}
    </div>
  `;
  // BARU (17 Sep 2026, permintaan operator "user baru bingung cara pindah
  // ke bagian yang sudah disimpan, kalau mau acak") -- "▶️ Buka di Sini"
  // di atas membuka Mode Layar Penuh (openCollectionFullscreen(), lihat
  // di bawah) LANGSUNG mulai dari item BARIS INI (index `i`), bukan
  // selalu dari item pertama seperti tombol "⛶ Mode Layar Penuh" di
  // judul panel -- begitu di dalam Mode Layar Penuh, panah kiri/kanan
  // papan ketik TETAP jalan seperti biasa dari titik ini sampai ke ujung
  // kumpulan (tidak berubah sama sekali, lihat goPrev()/goNext()).
  item.querySelector(".col-openhere-btn").addEventListener("click", () => openCollectionFullscreen(col, i));
  // BARU (17 Sep 2026, permintaan operator) -- pratinjau kotak kecil
  // (thumbnail) khusus item YouTube/gambar/PDF, ditaruh di antara
  // referensi & isi teks -- lihat buildCollectionItemThumbnail_() di atas.
  // Kidung/ayat/teks/pengumuman tidak punya bentuk visual, jadi fungsi
  // ini otomatis mengembalikan null (tidak ada yang disisipkan) untuk
  // jenis-jenis itu.
  const thumb = buildCollectionItemThumbnail_(it);
  if (thumb) {
    item.querySelector(".collection-verse-body").insertBefore(thumb, item.querySelector(".result-text"));
  }
  // Kontrol "Pindah ke urutan ke-#" (untuk kumpulan >2 item -- kalau cuma
  // 1-2 item, ⏮️/⬆️/⬇️/⏭️ saja sudah cukup) ditambahkan terpisah di sini
  // (bukan di dalam template literal di atas) supaya tidak perlu backtick
  // bersarang.
  if (col.items.length > 2) {
    const moveToWrap = document.createElement("div");
    moveToWrap.className = "collection-verse-moveto";
    moveToWrap.innerHTML =
      `<label>Pindah ke urutan ke- <input type="number" class="col-move-to-input" min="1" max="${col.items.length}" value="${i + 1}" /></label>` +
      `<button type="button" class="chip-btn small col-move-to-btn">Pindah</button>`;
    item.querySelector(".collection-verse-body").appendChild(moveToWrap);
  }
  // BARU (17 Sep 2026) -- kalau bodyText kosong (item media/canva/
  // soundcloud, lihat collectionItemBodyText()), baris tulisan ini
  // disembunyikan total (bukan cuma dikosongkan) supaya tidak
  // menyisakan celah/garis kosong di baris daftar.
  const resultTextEl = item.querySelector(".result-text");
  if (bodyText) { resultTextEl.textContent = bodyText; } else { resultTextEl.hidden = true; }
  if (noteText) item.querySelector(".collection-verse-note").textContent = noteText;

  const toggleBtn = item.querySelector(".col-note-toggle");
  if (toggleBtn) {
    toggleBtn.addEventListener("click", () => {
      const noteEl = item.querySelector(".collection-verse-note");
      noteEl.hidden = !noteEl.hidden;
      toggleBtn.textContent = noteEl.hidden ? "📝 Lihat Catatan" : "📝 Sembunyikan Catatan";
    });
  }
  const openBtn = item.querySelector(".col-open-btn");
  if (openBtn) {
    openBtn.addEventListener("click", () => {
      if (!v) return;
      stopCollectionVersePlayback();
      currentLang = v.lang;
      if (el("langSelect")) el("langSelect").value = v.lang;
      renderChapter(v.bookNumber, v.chapter, v.verse);
    });
  }
  item.querySelector(".col-remove-btn").addEventListener("click", () => {
    if (removeItemFromCollection(currentUser, id, i)) opts.onChanged();
  });
  const groupRemoveBtn = item.querySelector(".col-remove-group-btn");
  if (groupRemoveBtn) {
    groupRemoveBtn.addEventListener("click", () => {
      if (!confirm(`Hapus SEMUA ${groupCount} bait kidung "${it.title || ("No. " + it.kidungNo)}" dari kumpulan "${col.name}"?\n\nTindakan ini tidak bisa dibatalkan.`)) return;
      if (removeKidungGroupFromCollection(currentUser, id, it.buku, it.kidungNo) > 0) opts.onChanged();
    });
  }
  // BARU (18 Sep 2026, permintaan operator "kidung typo/kedobelan, mau
  // dibenerin langsung dari app") -- lihat catatan panjang di
  // updateKidungItemTextInCollection() (js/collections.js). Dialog
  // sederhana: 1 kotak teks per bait (+ 1 kotak Koor kalau ada), simpan
  // lewat showSimpleDialog() yang sudah ada. Setelah disimpan, operator
  // ditanya mau langsung dikirim ulang ke Layar 2 SEKARANG atau tidak
  // (Presentation.sendKidung() sama persis dipakai sendKidungSlide() di
  // js/presentation-studio.js) -- supaya kalau kidung ini KEBETULAN
  // sedang tayang saat itu, perbaikannya langsung kelihatan tanpa perlu
  // operator mencari-cari cara menayangkan ulang.
  const editKidungBtn = item.querySelector(".col-edit-kidung-btn");
  if (editKidungBtn) {
    editKidungBtn.addEventListener("click", () => {
      const baitList = Array.isArray(it.bait) ? it.bait : [];
      showSimpleDialog(`✏️ Edit Teks Kidung — ${it.title || ("No. " + it.kidungNo)}`, (box) => {
        const baitInputs = [];
        baitList.forEach((b) => {
          const field = document.createElement("div");
          field.className = "simple-dialog-field";
          const label = document.createElement("label");
          label.textContent = b.noBait != null ? `Bait ${b.noBait}:` : "Baris:";
          field.appendChild(label);
          const ta = document.createElement("textarea");
          ta.rows = 3;
          ta.style.width = "100%";
          ta.value = b.teks || "";
          field.appendChild(ta);
          box.appendChild(field);
          baitInputs.push(ta);
        });
        let koorInput = null;
        if (it.koorTeks) {
          const field = document.createElement("div");
          field.className = "simple-dialog-field";
          const label = document.createElement("label");
          label.textContent = "Koor:";
          field.appendChild(label);
          koorInput = document.createElement("textarea");
          koorInput.rows = 3;
          koorInput.style.width = "100%";
          koorInput.value = it.koorTeks;
          field.appendChild(koorInput);
          box.appendChild(field);
        }
        const hint = document.createElement("p");
        hint.className = "simple-dialog-hint";
        hint.textContent = "Perbaikan ini HANYA berlaku di kumpulan ini (tidak mengubah Sheet Kidung aslinya) -- kalau memang salah di sumbernya, benarkan juga di Sheet Kidung supaya tidak muncul lagi lain kali.";
        box.appendChild(hint);
        return () => ({
          bait: baitList.map((b, idx) => ({ noBait: b.noBait, teks: baitInputs[idx].value })),
          koorTeks: koorInput ? koorInput.value : (it.koorTeks || null),
        });
      }, (val) => {
        if (!updateKidungItemTextInCollection(currentUser, id, i, val)) { alert("Gagal menyimpan perubahan."); return; }
        opts.onChanged();
        if (typeof Presentation !== "undefined" && Presentation.sendKidung &&
            confirm("Teks sudah disimpan. Kirim ulang ke Layar 2 SEKARANG (supaya perbaikan langsung terlihat kalau kidung ini sedang tayang)?")) {
          Presentation.sendKidung({
            ref: ref, bait: val.bait, koorTeks: val.koorTeks,
            pengarang: it.pengarang || "", birama: it.birama || "", jumlahBait: it.jumlahBait || 0,
            koorMid: !!it.koorMid,
          });
        }
      }, "Simpan");
    });
  }
  const mediaGroupRemoveBtn = item.querySelector(".col-remove-mediagroup-btn");
  if (mediaGroupRemoveBtn) {
    mediaGroupRemoveBtn.addEventListener("click", () => {
      if (!confirm(`Hapus SEMUA ${mediaGroupCount} halaman "${it.name || "berkas ini"}" dari kumpulan "${col.name}"?\n\nTindakan ini tidak bisa dibatalkan.`)) return;
      if (removeMediaGroupFromCollection(currentUser, id, it.mediaItemId) > 0) opts.onChanged();
    });
  }
  const moveTopBtn = item.querySelector(".col-move-top-btn");
  const moveBottomBtn = item.querySelector(".col-move-bottom-btn");
  const moveUpBtn = item.querySelector(".col-move-up-btn");
  const moveDownBtn = item.querySelector(".col-move-down-btn");
  if (i === 0) { moveUpBtn.disabled = true; moveTopBtn.disabled = true; }
  if (i === col.items.length - 1) { moveDownBtn.disabled = true; moveBottomBtn.disabled = true; }
  moveTopBtn.addEventListener("click", () => {
    if (moveItemToStart(currentUser, id, i)) opts.onChanged();
  });
  moveBottomBtn.addEventListener("click", () => {
    if (moveItemToEnd(currentUser, id, i)) opts.onChanged();
  });
  moveUpBtn.addEventListener("click", () => {
    if (moveItemInCollection(currentUser, id, i, -1)) opts.onChanged();
  });
  moveDownBtn.addEventListener("click", () => {
    if (moveItemInCollection(currentUser, id, i, 1)) opts.onChanged();
  });
  const moveToInput = item.querySelector(".col-move-to-input");
  const moveToBtn = item.querySelector(".col-move-to-btn");
  if (moveToBtn && moveToInput) {
    moveToBtn.addEventListener("click", () => {
      const wanted = parseInt(moveToInput.value, 10);
      if (!wanted || wanted < 1) { alert("Isi nomor urutan tujuan dulu (1 sampai " + col.items.length + ")."); return; }
      if (moveItemToPosition(currentUser, id, i, wanted - 1)) opts.onChanged();
    });
  }
  const playBtn = item.querySelector(".col-play-btn");
  if (playBtn && v) {
    playBtn.addEventListener("click", () => toggleCollectionVersePlayback(v, playBtn));
  }

  // Tombol BULAT 🎵MP3/🎬MP4/▶️YouTube (kalau kitab+pasal ayat ini ada di
  // salah satu sheet Bacaan Bersuara) -- HANYA untuk item bertipe "verse".
  // dicari di latar belakang supaya daftar kumpulan tetap tampil instan,
  // tombolnya menyusul begitu ketemu. Lihat findMediaLinkForReference()/
  // buildInlineMediaBlock() di js/media.js -- pemutarnya muncul LANGSUNG
  // di sini, bukan tab baru.
  if (v && typeof findMediaLinkForReference === "function") {
    findMediaLinkForReference(v.bookNumber, v.chapter, v.lang).then((media) => {
      if (!mediaBlockHasContent(media)) return;
      const actions = item.querySelector(".collection-verse-actions");
      if (!actions) return;
      actions.appendChild(buildInlineMediaBlock(media, `${v.bookName} ${v.chapter}:${v.verse}`));
    }).catch(() => {});
  }

  return item;
}

// Dialog kecil "➕ Teks / Pengumuman" -- pelengkap alur yang sudah ada
// (klik ayat -> "📚 Simpan ke Kumpulan Ayat") supaya item NON-ayat
// (teks bebas / pengumuman) benar-benar bisa diisi dari panel Kumpulan
// Ayat itu sendiri, bukan cuma kerangka data yang tidak terpakai.
function handleAddFreeItemToCollection(id, col) {
  showSimpleDialog("➕ Tambah ke Kumpulan", (box) => {
    const field1 = document.createElement("div");
    field1.className = "simple-dialog-field";
    const label1 = document.createElement("label");
    label1.textContent = "Jenis:";
    field1.appendChild(label1);
    const typeSel = document.createElement("select");
    [
      { value: "text", label: "📝 Teks Bebas" },
      { value: "announcement", label: "📢 Pengumuman" },
    ].forEach((o) => {
      const opt = document.createElement("option");
      opt.value = o.value;
      opt.textContent = o.label;
      typeSel.appendChild(opt);
    });
    field1.appendChild(typeSel);
    box.appendChild(field1);

    // BARU (8 Sep 2026, permintaan operator) -- "Template cepat": tombol
    // siap-pakai yang langsung mengisi kotak "Isi" di bawah dengan pola
    // kalimat umum (bagian "____" tinggal diketik timpa) -- supaya tidak
    // perlu mengetik dari nol tiap kali mau umumkan acara, kidung yang
    // akan dinyanyikan, dst. Menekan salah satu tombol ini JUGA otomatis
    // memilih Jenis = "📢 Pengumuman" di atas (semuanya memang biasanya
    // diumumkan, bukan teks bebas) -- operator tetap bebas ganti
    // Jenis-nya lagi sesudahnya kalau mau. Template "📅 Acara" SENGAJA
    // pakai "\n" (baris baru sungguhan, bukan cuma koma) di antara tiap
    // baris ikon supaya begitu ditampilkan di Layar 2 / Mode Layar Penuh,
    // tanggal/jam/tempat/tim masing-masing jadi baris SENDIRI (gampang
    // dibaca dari jauh), bukan menyambung jadi 1 baris panjang. Daftar
    // templatenya sengaja ditaruh di sini (bukan menu terpisah) supaya
    // gampang ditambah/diedit sendiri kalau operator perlu pola lain --
    // SAMA persis 6 template yang juga tersedia sebagai tombol frasa
    // cepat di Studio Presentasi (lihat #psAnnQuickPhraseRow di
    // index.html & wireAnnouncementQuickPhrases_() di js/presentation-
    // studio.js), supaya konsisten dipakai dari HP maupun komputer.
    const QUICK_TEMPLATES = [
      { label: "📅 Acara", text: "📅 Acara: 17-  -2026\n⏰ 09.00 WIB\n📍 di Tempat\n👥 Semua Tim datang" },
      { label: "🎵 Kidung", text: "🎵 Kidung No. ____ ____, syair ____ bait." },
      { label: "🙏 Doa Pembuka", text: "🙏 Doa Pembuka: ____" },
      { label: "🎤 MC bertugas", text: "🎤 MC bertugas: ____" },
      { label: "✅ Bawa Buku Alkitab", text: "✅ Bawa Buku Alkitab / Catatan" },
      { label: "🎶 Pujian", text: "🎶 Pujian: ____" },
    ];
    const tplField = document.createElement("div");
    tplField.className = "simple-dialog-field";
    const tplLabel = document.createElement("label");
    tplLabel.textContent = "Template cepat:";
    tplField.appendChild(tplLabel);
    const tplBtnRow = document.createElement("div");
    tplBtnRow.style.display = "flex";
    tplBtnRow.style.gap = "8px";
    tplBtnRow.style.flexWrap = "wrap";
    QUICK_TEMPLATES.forEach((tpl) => {
      const tplBtn = document.createElement("button");
      tplBtn.type = "button";
      tplBtn.className = "chip-btn small";
      tplBtn.textContent = tpl.label;
      tplBtn.title = `Isi kotak "Isi" di bawah dengan: "${tpl.text}" -- bagian "____" tinggal diketik timpa`;
      tplBtn.addEventListener("click", () => {
        textarea.value = tpl.text;
        typeSel.value = "announcement";
        textarea.focus();
        // Sorot bagian "____" PERTAMA supaya operator tinggal ketik
        // langsung menimpanya, tidak perlu hapus manual dulu.
        const blankStart = tpl.text.indexOf("____");
        if (blankStart >= 0) textarea.setSelectionRange(blankStart, blankStart + 4);
      });
      tplBtnRow.appendChild(tplBtn);
    });
    tplField.appendChild(tplBtnRow);
    box.appendChild(tplField);

    const field2 = document.createElement("div");
    field2.className = "simple-dialog-field";
    const label2 = document.createElement("label");
    label2.textContent = "Isi:";
    field2.appendChild(label2);
    const textarea = document.createElement("textarea");
    textarea.rows = 6;
    textarea.placeholder = "Ketik isinya di sini…";
    field2.appendChild(textarea);
    box.appendChild(field2);
    setTimeout(() => textarea.focus(), 0);

    return () => {
      const val = textarea.value.trim();
      return val ? { type: typeSel.value, text: val } : null;
    };
  }, (val) => {
    const ok = val.type === "announcement"
      ? addAnnouncementToCollection(currentUser, col.name, val.text)
      : addTextToCollection(currentUser, col.name, val.text);
    if (ok) renderCollectionsPanel(id);
  }, "Tambahkan");
}

// Versi ringkas normalizeCanvaLink() (js/presentation-studio.js) -- SENGAJA
// disalin (bukan diimpor), sama alasannya dengan STUDIO_THEME_KEY_FOR_SHARE_
// di js/collections.js: supaya panel Kumpulan Ayat biasa (file ini) tetap
// bisa dipakai TANPA presentation-studio.js dimuat (mis. suatu saat mau
// dipisah), dan supaya fitur ini bisa dipakai dari HP walau seluruh
// #presentStudio disembunyikan di layar sempit.
function normalizeCanvaLinkSimple_(raw) {
  const url = String(raw || "").trim();
  if (!url) return { url: "", needsEmbedShare: false };
  const looksLikeShortLink = /canva\.link\//i.test(url) || (/canva\.com/i.test(url) && !/\/design\//i.test(url));
  if (/canva\.com/i.test(url) && !looksLikeShortLink) {
    if (/[?&]embed(\b|=)/i.test(url)) return { url, needsEmbedShare: false };
    const sep = url.includes("?") ? "&" : "?";
    return { url: url + sep + "embed", needsEmbedShare: false };
  }
  return { url, needsEmbedShare: looksLikeShortLink };
}

// BARU (5 Sep 2026, atas permintaan) -- versi SEDERHANA untuk menambahkan
// YouTube/Canva/SoundCloud ke Kumpulan Ayat langsung dari panel biasa ini
// (jalan di HP/Mode Layar 1, TIDAK perlu Studio Presentasi). 1 dialog,
// dropdown jenis + kotak link + judul opsional -- sengaja jauh lebih
// ringkas dari tab-tab Studio (yang punya pratinjau live Layar 2, "Tampilkan
// SEKARANG" dual-monitor, dst -- semua itu memang tidak relevan lagi kalau
// cuma 1 layar HP, cukup tersimpan ke kumpulan seperti item lain).
function handleAddLinkItemToCollection(id, col) {
  showSimpleDialog("🔗 Tambah Link ke Kumpulan", (box) => {
    const field1 = document.createElement("div");
    field1.className = "simple-dialog-field";
    const label1 = document.createElement("label");
    label1.textContent = "Jenis:";
    field1.appendChild(label1);
    const typeSel = document.createElement("select");
    [
      { value: "youtube_link", label: "▶️ YouTube" },
      { value: "canva", label: "🎨 Canva" },
      { value: "soundcloud", label: "🎵 SoundCloud" },
    ].forEach((o) => {
      const opt = document.createElement("option");
      opt.value = o.value;
      opt.textContent = o.label;
      typeSel.appendChild(opt);
    });
    field1.appendChild(typeSel);
    box.appendChild(field1);

    const field2 = document.createElement("div");
    field2.className = "simple-dialog-field";
    const label2 = document.createElement("label");
    label2.textContent = "Link:";
    field2.appendChild(label2);
    const linkInput = document.createElement("input");
    linkInput.type = "text";
    linkInput.placeholder = "Tempel link di sini…";
    field2.appendChild(linkInput);
    box.appendChild(field2);

    const field3 = document.createElement("div");
    field3.className = "simple-dialog-field";
    const label3 = document.createElement("label");
    label3.textContent = "Judul (opsional):";
    field3.appendChild(label3);
    const titleInput = document.createElement("input");
    titleInput.type = "text";
    titleInput.placeholder = "mis. Pujian Pembuka";
    field3.appendChild(titleInput);
    box.appendChild(field3);

    const hint = document.createElement("p");
    hint.className = "simple-dialog-hint";
    hint.textContent = "YouTube: tempel link biasa (youtube.com/watch..., youtu.be/..., atau Shorts). Canva: pakai link \"Bagikan → Sematkan (Embed)\" (berakhiran \"view?embed\") -- link pendek \"canva.link/...\" biasa sering diblokir Canva sendiri. SoundCloud: tempel link trek/playlist biasa (soundcloud.com/... atau on.soundcloud.com/...).";
    box.appendChild(hint);

    setTimeout(() => linkInput.focus(), 0);

    return () => {
      const link = linkInput.value.trim();
      if (!link) return null;
      return { type: typeSel.value, link, title: titleInput.value.trim() };
    };
  }, (val) => {
    let ok = null;
    if (val.type === "youtube_link") {
      const embedUrl = typeof youTubeEmbedUrl === "function" ? youTubeEmbedUrl(val.link) : null;
      if (!embedUrl) {
        alert('Link YouTube tidak dikenali -- pastikan link "youtube.com/watch...", "youtu.be/...", atau link Shorts yang valid.');
        return;
      }
      ok = addYoutubeLinkToCollection(currentUser, col.name, { embedUrl, sourceUrl: val.link, title: val.title });
    } else if (val.type === "canva") {
      const norm = normalizeCanvaLinkSimple_(val.link);
      if (norm.needsEmbedShare) {
        alert('Peringatan: link ini sepertinya link Canva pendek biasa ("canva.link/..."), BUKAN link "Bagikan → Sematkan (Embed)" -- kemungkinan tidak akan tampil. Tetap disimpan, tapi sebaiknya buka desain di Canva -> Bagikan -> Sematkan (Embed) -> salin link itu (berakhiran "view?embed") lalu tambahkan ulang.');
      }
      ok = addCanvaToCollection(currentUser, col.name, { embedUrl: norm.url, title: val.title });
    } else if (val.type === "soundcloud") {
      ok = addSoundCloudToCollection(currentUser, col.name, { trackUrl: val.link, title: val.title });
    }
    if (ok) renderCollectionsPanel(id);
    else alert("Gagal menambahkan -- periksa lagi link-nya.");
  }, "Tambahkan");
}

// ------------------------------------------------------------
// 8c-3) MODE LAYAR PENUH — KUMPULAN AYAT
//     Membuka satu ayat per layar (besar & fokus), dengan:
//       - tombol A+/A- sendiri (tidak ikut ukuran huruf pembaca biasa,
//         supaya bisa dibuat jauh lebih besar khusus di sini)
//       - navigasi panah ⬅️➡️ di layar, ATAU tombol panah kiri/kanan
//         di papan ketik (keyboard) untuk pindah ke ayat berikutnya/
//         sebelumnya di kumpulan yang sama
//       - catatan pribadi (kalau ada) ikut ditampilkan di bawah ayatnya
// ------------------------------------------------------------
const COLLECTION_FS_FONT_KEY = "bible_app_collection_fs_font_v1";
const COLLECTION_FS_FONT_MIN = 16;
const COLLECTION_FS_FONT_MAX = 96;
const COLLECTION_FS_FONT_STEP = 4;
const COLLECTION_FS_FONT_DEFAULT = 32;
// Lebar mode layar penuh: "narrow" (lebar HP, teks di tengah, nyaman
// dibaca) atau "wide" (memakai lebar penuh layar komputer). Tersimpan
// supaya pilihan terakhir tetap dipakai lain kali dibuka.
const COLLECTION_FS_WIDTH_KEY = "bible_app_collection_fs_width_v1";
// Jenis huruf khusus mode layar penuh Kumpulan Ayat -- terpisah dari jenis
// huruf pembaca biasa (FONT_FAMILIES di bagian 11), supaya bisa diganti
// bebas di sini tanpa mengubah tampilan baca pasal biasa.
const COLLECTION_FS_FONT_FAMILY_KEY = "bible_app_collection_fs_font_family_v1";
// BARU (17 Sep 2026, permintaan operator) -- mode lebar KHUSUS gambar/PDF
// (Canva/media gambar) di Mode Layar Penuh: "contain" (Asli, rasio asli
// dijaga persis seperti #slideView di present.html/Layar 2 -- potret
// tetap potret, lanskap tetap lanskap) ATAU "wide" (Lebar Penuh, lebar
// dipaksa penuh mengikuti pola #slideView.ps-slide-fitwidth di sana).
// Tersimpan per perangkat (bukan per item) sama seperti COLLECTION_FS_WIDTH_KEY.
const COLLECTION_FS_MEDIA_FIT_KEY = "bible_app_collection_fs_media_fit_v1";

function openCollectionFullscreen(col, startIndex) {
  let overlay = el("collectionFsOverlay");
  if (!overlay) {
    overlay = document.createElement("div");
    overlay.id = "collectionFsOverlay";
    overlay.className = "collection-fs-overlay";
    document.body.appendChild(overlay);
  }

  let idx = startIndex || 0;
  const total = (col.items || []).length;

  function currentFontSize() {
    return parseInt(localStorage.getItem(COLLECTION_FS_FONT_KEY), 10) || COLLECTION_FS_FONT_DEFAULT;
  }

  function setFontSize(px) {
    const clamped = Math.max(COLLECTION_FS_FONT_MIN, Math.min(COLLECTION_FS_FONT_MAX, px));
    localStorage.setItem(COLLECTION_FS_FONT_KEY, String(clamped));
    const textEl = overlay.querySelector(".collection-fs-text");
    if (textEl) textEl.style.fontSize = clamped + "px";
  }

  function currentWidthMode() {
    return localStorage.getItem(COLLECTION_FS_WIDTH_KEY) === "wide" ? "wide" : "narrow";
  }
  function setWidthMode(mode) {
    localStorage.setItem(COLLECTION_FS_WIDTH_KEY, mode);
    overlay.classList.toggle("fs-wide", mode === "wide");
    if (widthBtnRef) {
      widthBtnRef.textContent = mode === "wide" ? "📱 Lebar HP" : "🖥️ Lebar Komputer";
      widthBtnRef.title = mode === "wide" ? "Pakai lebar sempit (ala HP)" : "Pakai lebar penuh layar komputer";
    }
  }
  let widthBtnRef = null;

  // BARU (17 Sep 2026, permintaan operator) -- status tampilan slide
  // gambar/PDF/video (Canva/media/YouTube) di Mode Layar Penuh. SEMUANYA
  // di-RESET tiap pindah slide (lihat awal render()) -- ini murni
  // pengaturan "lagi dilihat sekarang", bukan preferensi permanen lintas
  // slide seperti punya Studio Presentasi/Layar 2 (yang dipakai operator
  // mengatur tayangan jemaat). mediaFitMode SENGAJA tetap dibaca dari
  // localStorage (per perangkat) karena itu murni pilihan "Asli vs Lebar
  // Penuh" yang wajar diingat, beda dari zoom/geser yang memang harus
  // selalu mulai dari 100%/tengah tiap slide baru dibuka.
  let mediaZoomPct = 100;
  let mediaPanX = 0, mediaPanY = 0;
  // (currentMediaFitMode() sekarang didefinisikan dekat MEDIA_FIT_MODES/
  // wireMediaImageControls_() di bawah -- lihat catatan panjang di sana,
  // 17 Sep 2026, sudah mendukung 4 mode, bukan cuma "wide"/"contain".)
  // Video YouTube yang SEDANG tayang di slide ini (kalau ada) + status
  // "sudah mulai diputar" -- dipakai goNext() supaya tombol/panah "next"
  // yang PERTAMA kali ditekan di slide video memutar dulu videonya
  // (lewat YouTube IFrame API/postMessage), baru tekan lagi utk sungguh
  // pindah slide. Direset tiap render() (lihat di sana).
  let currentEmbedVideoIframe = null;
  let ytStartedForCurrentSlide = false;

  // ------------------------------------------------------------
  // BARU (18 Sep 2026, permintaan operator "checklist mainkan lagu
  // otomatis (mp3/mp4/YouTube), 1 saja yang aktif, otomatis nyala pas
  // masuk slide, panah atas/bawah pindah slide") -- versi Mode Layar
  // Penuh (1 layar/HP, openCollectionFullscreen ini) dari fitur `bgAudio`
  // yang SUDAH ada di Studio Presentasi 2 layar (lihat autoplayBgAudioIfEnabled_()
  // & catatan panjang di sekitarnya, js/presentation-studio.js). DATA-nya
  // (it.bgAudio = {url, kind:"mp3"|"mp4"|"yt", label, autoplay}) SAMA
  // PERSIS -- disimpan lewat tombol "🎧 Audio Latar" di panel Kumpulan
  // Ayat biasa (openBgAudioDialog_(), sudah jalan utk item APA SAJA
  // termasuk halaman PDF/gambar "media"), jadi TIDAK perlu dialog baru
  // di sini, tinggal DIBACA & diputar sendiri karena Mode Layar Penuh ini
  // TIDAK punya jendela Layar 2 terpisah (postMessage) -- audio harus
  // diputar LANGSUNG di halaman yang sama.
  //
  // 2 elemen tersembunyi ini SENGAJA ditaruh di document.body (BUKAN di
  // dalam `overlay`) karena render() di bawah melakukan
  // `overlay.innerHTML = ""` tiap ganti slide -- kalau elemen audio ada
  // di dalam overlay, ia ikut terhapus & audio terputus paksa tiap
  // pindah slide walau lagunya belum selesai. kind "mp3"/"mp4" sama-sama
  // lewat <audio> (mp4 Drive dipakai suaranya saja, videonya tidak
  // ditampilkan -- sama seperti perilaku Studio), kind "yt" lewat
  // <iframe> YouTube tersembunyi 1x1px dengan ?autoplay=1.
  let fsBgAudioEl = null;
  let fsBgYtEl = null;
  let fsBgBlobUrl_ = ""; // BARU (20 Sep 2026, tahap 3) -- URL blob dari berkas UPLOAD (pustaka js/bg-audio-library.js) yang sedang diputar; di-revoke saat berhenti
  let fsBgAudioActiveUrl_ = null; // url yang SEDANG dimuat -- supaya tidak dimuat ulang (yg bikin lagu balik ke awal) kalau operator kebetulan lompat ke slide yg link audionya SAMA
  // BARU (18 Sep 2026, port dari Studio Presentasi/js/presentation-studio.js
  // -- permintaan operator "fitur YouTube latar per-slide yang sudah ada
  // di Mode 2 Layar dipakai juga di Mode 1 Layar/HP") -- 3 tambahan:
  //   1) armStart -- slide dgn audio YouTube latar yg dicentang "perlu 1x
  //      klik panah lagi" TIDAK langsung main begitu slide masuk, harus
  //      ditandai dulu (fsYtArmed_) lalu menunggu 1x tekan "Selanjutnya"/
  //      panah maju LAGI (lihat goNext() di bawah) -- SAMA PERSIS pola
  //      pendingBgArrowStart_ di Studio.
  //   2) continuePrev ("↩️ Lanjutkan") -- slide ini SAMA SEKALI tidak
  //      menyentuh audio latar yg sedang main (tidak mulai/hentikan apa
  //      pun), itulah cara 1 lagu YouTube menembus beberapa slide
  //      berturut-turut tanpa direstart.
  //   3) loopFile/loopAll+extraUrls -- 1 video diulang terus, ATAU 1
  //      PAKET beberapa video YouTube BERBEDA (lewat parameter resmi
  //      YouTube playlist=id1,id2,... sama seperti Studio).
  // `fsBgHandledForItem_` menyimpan REFERENSI objek item (bukan url) yg
  // TERAKHIR sudah "diputuskan" oleh handleFsBgAudioForItem_() di bawah --
  // dipakai supaya render() ulang utk SLIDE YANG SAMA (mis. operator ganti
  // tema/ukuran huruf, bukan pindah slide) TIDAK ikut merestart/mem-fade
  // lagu yang sedang main. col.items[idx] selalu objek yg SAMA selama idx
  // tidak berubah, jadi perbandingan `===` ini aman & murah.
  let fsBgHandledForItem_ = null;
  let fsYtArmed_ = null; // null ATAU objek item -- item aktif SEKARANG yang audio YouTube latarnya sudah "diarm" tapi BELUM dimulai, menunggu 1x klik Selanjutnya/panah maju lagi
  function ensureFsBgAudioEls_() {
    if (!fsBgAudioEl) {
      fsBgAudioEl = document.createElement("audio");
      fsBgAudioEl.id = "collectionFsBgAudio";
      fsBgAudioEl.preload = "auto";
      fsBgAudioEl.hidden = true;
      document.body.appendChild(fsBgAudioEl);
    }
    if (!fsBgYtEl) {
      fsBgYtEl = document.createElement("iframe");
      fsBgYtEl.id = "collectionFsBgYt";
      fsBgYtEl.style.cssText = "position:fixed; left:-9999px; top:-9999px; width:1px; height:1px; opacity:0; pointer-events:none; border:0;";
      fsBgYtEl.setAttribute("allow", "autoplay");
      document.body.appendChild(fsBgYtEl);
    }
  }
  // Turunkan volume sedikit demi sedikit selama `durationMs` (bukan
  // berhenti mendadak) -- SAMA PERSIS pola fadeOutYtBg_()/fadeOutMp3Bg_()
  // di present.html (Layar 2 Studio). Iframe YouTube perlu enablejsapi=1
  // (lihat buildFsYtBgEmbedUrl_() di bawah) supaya perintah "setVolume"
  // ini didengarkan.
  function fadeOutFsYtBg_(durationMs) {
    if (!fsBgYtEl || !fsBgYtEl.src) return;
    const steps = 10;
    const stepMs = Math.max(30, Math.floor(durationMs / steps));
    let i = 0;
    const timer = setInterval(() => {
      i++;
      const vol = Math.max(0, Math.round(100 * (1 - i / steps)));
      try { if (fsBgYtEl.contentWindow) fsBgYtEl.contentWindow.postMessage(JSON.stringify({ event: "command", func: "setVolume", args: [vol] }), "*"); } catch (e) {}
      if (i >= steps) clearInterval(timer);
    }, stepMs);
  }
  function fadeOutFsMp3Bg_(durationMs) {
    if (!fsBgAudioEl || !fsBgAudioEl.src) return;
    const steps = 10;
    const stepMs = Math.max(30, Math.floor(durationMs / steps));
    const startVol = typeof fsBgAudioEl.volume === "number" ? fsBgAudioEl.volume : 1;
    let i = 0;
    const timer = setInterval(() => {
      i++;
      try { fsBgAudioEl.volume = Math.max(0, startVol * (1 - i / steps)); } catch (e) {}
      if (i >= steps) clearInterval(timer);
    }, stepMs);
  }
  function stopFsBgAudioNow_() {
    if (fsBgAudioEl) { try { fsBgAudioEl.pause(); } catch (e) {} fsBgAudioEl.removeAttribute("src"); try { fsBgAudioEl.load(); } catch (e) {} fsBgAudioEl.volume = 1; fsBgAudioEl.loop = false; }
    if (fsBgYtEl) fsBgYtEl.src = "";
    if (fsBgBlobUrl_) { try { URL.revokeObjectURL(fsBgBlobUrl_); } catch (e) {} fsBgBlobUrl_ = ""; }
    fsBgAudioActiveUrl_ = null;
  }
  // `opts.fade` (opsional, ~1 detik) -- dipakai saat berpindah slide yang
  // TIDAK mencentang "↩️ Lanjutkan" (lihat handleFsBgAudioForItem_()
  // di bawah); pemanggilan LAMA tanpa argumen (tombol "⏹ Berhenti" manual,
  // atau menutup Mode Layar Penuh) tetap berhenti seketika seperti semula.
  function stopFsBgAudio_(opts) {
    const fade = !!(opts && opts.fade) && !!fsBgAudioActiveUrl_;
    if (fade) {
      fadeOutFsYtBg_(1000);
      fadeOutFsMp3Bg_(1000);
      setTimeout(stopFsBgAudioNow_, 1000);
    } else {
      stopFsBgAudioNow_();
    }
  }
  function removeFsBgAudioEls_() {
    stopFsBgAudioNow_();
    if (fsBgAudioEl && fsBgAudioEl.parentNode) fsBgAudioEl.parentNode.removeChild(fsBgAudioEl);
    if (fsBgYtEl && fsBgYtEl.parentNode) fsBgYtEl.parentNode.removeChild(fsBgYtEl);
    fsBgAudioEl = null; fsBgYtEl = null;
    fsBgHandledForItem_ = null; fsYtArmed_ = null;
  }
  // enablejsapi=1+origin -- supaya fadeOutFsYtBg_() di atas bisa mengirim
  // perintah "setVolume" ke iframe ini. loop/playlist -- SAMA PERSIS
  // parameter resmi YouTube yg dipakai Studio (loadSharedBgAudio_(),
  // js/presentation-studio.js): 1 id (loopFile) atau beberapa id berbeda
  // digabung (loopAll, `extraIds` = daftar id video LAIN dari bg.extraUrls).
  function buildFsYtBgEmbedUrl_(url, loop, extraIds) {
    const base = typeof youTubeEmbedUrl === "function" ? youTubeEmbedUrl(url) : null;
    if (!base) return null;
    let embed = base + "?autoplay=1&mute=0&playsinline=1&enablejsapi=1&origin=" + encodeURIComponent(location.origin);
    if (loop) {
      const id = extractYoutubeIdSimple_(url);
      const queueIds = [id].concat(Array.isArray(extraIds) ? extraIds : []).filter(Boolean);
      if (queueIds.length) embed += "&loop=1&playlist=" + queueIds.join(",");
    }
    return embed;
  }
  // BARU (19 Sep 2026, permintaan operator "link SoundCloud latar belakang") --
  // versi Mode Layar Penuh dari Audio Latar SoundCloud (kind "sc") di Studio
  // (lihat "sc_bg" di present.html). Link pendek on.soundcloud.com/xxx TIDAK
  // diterima langsung oleh widget w.soundcloud.com, jadi diselesaikan dulu
  // lewat oEmbed publik SoundCloud (SAMA seperti resolveSoundCloudSrc() di
  // present.html); kalau oEmbed gagal (offline dst) -> fallback link apa
  // adanya. auto_play=true karena di sini "mulai" = klik/panah operator.
  // Keterbatasan (disengaja, versi sederhana): TIDAK ada redup halus &
  // tidak ada "ulang terus" di mode ini -- lagu langsung berhenti saat
  // pindah slide / ⏹, dan main 1x.
  async function resolveScBgSrcFs_(trackUrl) {
    if (window.SCLink) trackUrl = window.SCLink.clean(trackUrl) || trackUrl; // book200
    const tail = "&auto_play=true&color=%23d8b45c&show_user=true&visual=false&buying=false&sharing=false&download=false";
    // book205 -- lapis utama js/sclink.js (alias -> cache -> oEmbed -> Apps Script); gagal -> cara lama di bawah
    if (window.SCLink && window.SCLink.resolve) { try { const r = await window.SCLink.resolve(trackUrl); if (r.ok) return window.SCLink.playerSrc(r.url, tail); } catch (e) { /* lanjut */ } }
    try {
      const res = await fetch("https://soundcloud.com/oembed?format=json&iframe=true&url=" + encodeURIComponent(trackUrl));
      if (res.ok) {
        const json = await res.json();
        const m = /src="([^"]+)"/.exec((json && json.html) || "");
        if (m) m[1] = m[1].replace(/&amp;/g, "&"); // book202: jawaban oEmbed bisa memakai "&amp;" -- dinormalkan dulu supaya parameter url= tetap terbaca
        if (m && m[1]) {
          const u = /[?&]url=([^&]+)/.exec(m[1]);
          if (u && u[1]) return "https://w.soundcloud.com/player/?url=" + u[1] + tail;
          return m[1];
        }
      }
    } catch (e) { /* jaringan gagal -- lanjut ke fallback di bawah */ }
    return "https://w.soundcloud.com/player/?url=" + encodeURIComponent(trackUrl) + tail;
  }
  // Sungguh memuat + memutar audio latar milik `it` SEKARANG JUGA -- dipanggil
  // baik oleh handleFsBgAudioForItem_() (kalau autoplay tercentang) MAUPUN
  // goNext() (kalau operator menekan panah konfirmasi ke-2 utk item yang
  // armStart-nya tercentang).
  function startFsBgAudioForItem_(it) {
    ensureFsBgAudioEls_();
    const bg = it && it.bgAudio;
    if (!bg || !bg.url) return;
    if (fsBgAudioActiveUrl_ === bg.url) { fsYtArmed_ = null; return; } // sudah jalan persis link yg sama -- jangan dimuat ulang (lagu tidak balik ke awal)
    stopFsBgAudioNow_();
    fsBgAudioActiveUrl_ = bg.url;
    fsYtArmed_ = null;
    if (bg.kind === "sc") {
      // BARU (19 Sep 2026) -- SoundCloud lewat iframe tersembunyi yang SAMA dengan YouTube (fsBgYtEl).
      // Ukuran dibuat 300x166 (di luar layar) -- widget SoundCloud lebih andal di ukuran normal daripada 1x1px.
      fsBgYtEl.style.width = "300px"; fsBgYtEl.style.height = "166px";
      const urlNow = bg.url;
      resolveScBgSrcFs_(urlNow).then((src) => {
        if (fsBgAudioActiveUrl_ !== urlNow || !fsBgYtEl) return; // sudah pindah/berhenti selagi menunggu oEmbed
        fsBgYtEl.src = src;
      });
    } else if (bg.kind === "yt") {
      fsBgYtEl.style.width = "1px"; fsBgYtEl.style.height = "1px";
      let extraIds = [];
      if (bg.loopAll && Array.isArray(bg.extraUrls) && bg.extraUrls.length) {
        extraIds = bg.extraUrls.map((u) => extractYoutubeIdSimple_(u)).filter(Boolean);
      }
      const loop = !!bg.loopFile || !!bg.loopAll;
      const embed = buildFsYtBgEmbedUrl_(bg.url, loop, extraIds);
      if (embed) fsBgYtEl.src = embed;
    } else if (window.BgAudioLibrary && window.BgAudioLibrary.isUploadUrl(bg.url)) {
      // BARU (20 Sep 2026, tahap 3) -- berkas UPLOAD dari pustaka perangkat ini.
      const keyNow = bg.url;
      window.BgAudioLibrary.getBlob(window.BgAudioLibrary.idFromUploadUrl(keyNow)).then((blob) => {
        if (fsBgAudioActiveUrl_ !== keyNow || !fsBgAudioEl) return; // sudah pindah/berhenti selagi membaca berkas
        if (!blob) { console.warn("Audio latar upload tidak ditemukan di perangkat ini:", keyNow); return; }
        if (fsBgBlobUrl_) { try { URL.revokeObjectURL(fsBgBlobUrl_); } catch (e) {} }
        fsBgBlobUrl_ = URL.createObjectURL(blob);
        fsBgAudioEl.volume = 1;
        fsBgAudioEl.loop = !!bg.loopFile;
        fsBgAudioEl.src = fsBgBlobUrl_;
        const p = fsBgAudioEl.play();
        if (p && p.catch) p.catch(() => {});
      });
    } else {
      // mp3/mp4 -- link Drive dinormalisasi ke "uc?export=download" dulu
      // (driveDownloadUrl(), sudah ada di app.js) supaya bisa dipasang
      // langsung sebagai src <audio>, sama seperti resolveBellAudioUrl_()
      // di present.html/Layar 2.
      const src = (typeof isDriveUrl === "function" && isDriveUrl(bg.url) && typeof driveDownloadUrl === "function")
        ? driveDownloadUrl(bg.url) : bg.url;
      fsBgAudioEl.volume = 1;
      fsBgAudioEl.loop = !!bg.loopFile; // "Ulang Semua" (loopAll) khusus paket YouTube berbeda-beda -- mp3/mp4 tunggal cukup ulang bawaan <audio>
      fsBgAudioEl.src = src;
      const p = fsBgAudioEl.play();
      if (p && p.catch) p.catch(() => {}); // browser kadang menolak autoplay -- operator sudah "berinteraksi" (buka Mode Layar Penuh), jadi biasanya lolos; kalau tetap ditolak, operator bisa buka dialog "🎧 Audio Latar" item ini & tekan Simpan lagi, atau tambahkan kontrol manual bila perlu.
    }
  }
  // Dipanggil tiap render() (tiap kali slide berganti, termasuk PERTAMA
  // kali dibuka) -- checklist "Otomatis"/armStart/continuePrev/loop dibaca
  // & diputuskan di sini. Defaultnya semua YouTube MATI -- kalau item ini
  // TIDAK punya bgAudio, TIDAK dicentang apa pun, atau bukan "↩️ Lanjutkan",
  // audio yang mungkin masih menyala dari slide SEBELUMNYA dihentikan
  // (fade halus ~1 detik, SAMA seperti Studio) sebelum (mungkin) memuat
  // yang baru.
  function handleFsBgAudioForItem_(it) {
    ensureFsBgAudioEls_();
    if (fsBgHandledForItem_ === it) return; // slide yg SAMA (re-render biasa, mis. ganti tema/ukuran huruf) -- JANGAN diulang/direstart, lihat catatan panjang di deklarasi fsBgHandledForItem_ di atas
    fsBgHandledForItem_ = it;
    fsYtArmed_ = null; // slide (benar-benar) baru -- lupakan status "menunggu klik" milik slide SEBELUMNYA, batal begitu saja, TIDAK otomatis mulai
    const bg = it && it.bgAudio;
    if (bg && bg.continuePrev) return; // DIUBAH (20 Sep 2026): "Lanjutkan" berlaku untuk jenis apa pun (dialog baru menyimpannya dengan jenis mp3) // "↩️ Lanjutkan" -- JANGAN sentuh apa pun, biarkan audio yang sedang main (kalau ada) tetap jalan apa adanya
    // BARU (19 Sep 2026) -- LAGU YANG SAMA sudah jalan (mis. semua bait 1 kidung
    // membawa link yang sama, dari tab Kidung Studio): JANGAN dihentikan/
    // dimuat ulang tiap pindah bait, sama seperti aturan di Studio
    // (handleBgForActiveItem_()).
    if (bg && bg.url && fsBgAudioActiveUrl_ === bg.url) return;
    if (fsBgAudioActiveUrl_) stopFsBgAudio_({ fade: true }); // default: hentikan (fade halus) audio yang sedang main sebelum (mungkin) memuat yang baru di bawah
    if (!bg || !bg.url) return; // slide ini sendiri tidak punya audio latar -> selesai, tetap diam
    if (bg.armStart) { fsYtArmed_ = it; return; } // perlu 1x klik Selanjutnya/panah lagi -- lihat goNext() (DIUBAH 19 Sep 2026: berlaku utk jenis apa pun, bukan cuma YouTube)
    if (bg.autoplay) startFsBgAudioForItem_(it); // otomatis, tanpa perlu konfirmasi klik tambahan
  }

  // Menambahkan enablejsapi=1 + origin=<asal halaman ini> ke link embed
  // YouTube -- KEDUANYA wajib ada supaya YouTube IFrame API mengizinkan
  // perintah (play/pause) datang dari luar iframe lewat postMessage
  // (lihat playCurrentEmbedVideo() & goNext() di bawah). Tidak mengubah
  // apa pun kalau parameter itu sudah ada / link tidak valid.
  function youTubeApiEmbedUrl_(rawEmbedUrl) {
    if (!rawEmbedUrl) return rawEmbedUrl;
    try {
      const u = new URL(rawEmbedUrl, location.href);
      if (!u.searchParams.has("enablejsapi")) u.searchParams.set("enablejsapi", "1");
      if (!u.searchParams.has("origin")) u.searchParams.set("origin", location.origin);
      if (!u.searchParams.has("playsinline")) u.searchParams.set("playsinline", "1");
      return u.toString();
    } catch (e) { return rawEmbedUrl; }
  }
  // Memutar video YouTube yang sedang tayang di slide ini lewat YouTube
  // IFrame API (postMessage) -- dipanggil dari goNext() begitu tombol/
  // panah "next" ditekan PERTAMA KALI di slide video (lihat catatan di
  // sana), supaya operator/jemaat yang memakai panah keyboard/clicker
  // presentasi tidak perlu menyentuh video secara langsung utk memulainya.
  function playCurrentEmbedVideo() {
    if (!currentEmbedVideoIframe || !currentEmbedVideoIframe.contentWindow) return false;
    try {
      currentEmbedVideoIframe.contentWindow.postMessage(JSON.stringify({ event: "command", func: "playVideo", args: [] }), "*");
      return true;
    } catch (e) { return false; }
  }

  function currentFontFamily() {
    const id = localStorage.getItem(COLLECTION_FS_FONT_FAMILY_KEY) || "default";
    return FONT_FAMILIES.find((f) => f.id === id) || FONT_FAMILIES[0];
  }
  function setFontFamily(id) {
    localStorage.setItem(COLLECTION_FS_FONT_FAMILY_KEY, id);
    const f = FONT_FAMILIES.find((x) => x.id === id) || FONT_FAMILIES[0];
    const textEl = overlay.querySelector(".collection-fs-text");
    if (textEl) { textEl.style.fontFamily = f.body; textEl.style.fontWeight = f.weight; }
  }

  // BARU (5 Sep 2026, permintaan operator) -- Mode Layar Penuh Kumpulan
  // Ayat sekarang JUGA meminta Fullscreen API sungguhan (bukan cuma
  // overlay yang menutupi layar lewat CSS `position: fixed; inset: 0`
  // seperti sebelumnya) -- supaya sambungan ke proyektor/monitor kedua
  // benar-benar bebas dari bilah alamat/tab browser. Overlay CSS lama
  // tetap dipertahankan APA ADANYA sebagai jaring pengaman: kalau
  // Fullscreen API ditolak/tidak didukung browser (mis. dibuka di dalam
  // <iframe> tanpa izin, atau operator menekan "Batal" pada dialog izin),
  // tampilan tetap terlihat penuh layar seperti biasa lewat CSS, cuma
  // tanpa menyembunyikan bilah alamat -- TIDAK ada fitur yang rusak.
  // fsApiActive menandai APAKAH kita sendiri yang memicu permintaan ini
  // (supaya closeOverlay() hanya keluar dari fullscreen kalau memang kita
  // yang memasukinya -- tidak mengganggu tombol "⛶ Layar Penuh" umum di
  // header aplikasi, lihat initFullscreenControl(), kalau itu yang
  // sedang aktif alih-alih punya kita).
  let fsApiActive = false;
  function requestRealFullscreen() {
    const fn = overlay.requestFullscreen || overlay.webkitRequestFullscreen;
    if (!fn) return; // browser tidak dukung -- diamkan saja, overlay CSS sudah cukup
    if (document.fullscreenElement || document.webkitFullscreenElement) return; // sudah ada yg fullscreen (mis. lewat tombol header) -- jangan diganggu
    try {
      const p = fn.call(overlay);
      if (p && typeof p.then === "function") {
        p.then(() => { fsApiActive = true; updateFsBtnLabel(); }).catch(() => {});
      } else {
        // Safari lama: webkitRequestFullscreen tidak balikan Promise --
        // anggap berhasil (fullscreenchange di bawah akan tetap
        // memperbaiki fsApiActive kalau ternyata gagal).
        fsApiActive = true;
      }
    } catch (err) { /* diamkan -- degradasi ke overlay CSS biasa */ }
  }
  function exitRealFullscreenIfOurs() {
    if (!fsApiActive) return;
    fsApiActive = false;
    const exitFn = document.exitFullscreen || document.webkitExitFullscreen;
    if (exitFn && (document.fullscreenElement === overlay || document.webkitFullscreenElement === overlay)) {
      const ret = exitFn.call(document);
      if (ret && typeof ret.catch === "function") ret.catch(() => {});
    }
  }
  let fsToggleBtnRef = null;
  function updateFsBtnLabel() {
    const active = !!(document.fullscreenElement || document.webkitFullscreenElement);
    if (fsToggleBtnRef) {
      fsToggleBtnRef.textContent = active ? "⤢ Keluar Layar Penuh" : "⛶ Layar Penuh";
      fsToggleBtnRef.title = active ? "Keluar dari mode layar penuh sungguhan" : "Masuk mode layar penuh sungguhan (sembunyikan bilah browser)";
    }
  }
  function onFullscreenChange() {
    // Kalau fullscreen keluar sendiri (mis. operator menekan Esc, atau
    // menekan tombol "Exit fullscreen" bawaan browser) TANPA menutup
    // overlay ini -- fsApiActive diturunkan supaya closeOverlay() nanti
    // tidak salah mencoba keluar fullscreen lagi, dan label tombol ikut
    // diperbarui.
    if (!document.fullscreenElement && !document.webkitFullscreenElement) fsApiActive = false;
    updateFsBtnLabel();
  }
  document.addEventListener("fullscreenchange", onFullscreenChange);
  document.addEventListener("webkitfullscreenchange", onFullscreenChange);

  // BARU (5 Sep 2026, permintaan operator) -- panel kecil ganti tema
  // (memakai ulang THEMES/applyTheme() yang sudah ada di Bagian 11b di
  // bawah berkas ini) supaya tema bisa diganti TANPA keluar dulu dari
  // Mode Layar Penuh. Statusnya (terbuka/tertutup) sengaja disimpan di
  // closure ini (bukan dibaca ulang tiap render()) supaya tetap
  // konsisten selama overlay ini dibuka, sama pola dengan widthBtnRef.
  let themePanelOpen = false;

  // BARU (5 Sep 2026) -- lihat catatan panjang di atas dekat
  // isEmbeddableCollectionItem()/resolveSoundCloudSrcForCollection().
  // renderToken dinaikkan tiap render() dipanggil -- dipakai sebagai
  // "nomor tiket" supaya hasil permintaan async (oEmbed SoundCloud,
  // loadMediaItems() utk YouTube) yang datang TERLAMBAT (operator sudah
  // keburu pindah slide lain sebelum permintaan itu selesai) tidak salah
  // menimpa DOM slide yang SEDANG tayang sekarang.
  let renderToken = 0;
  // BARU (17 Sep 2026, permintaan operator) -- panel kecil "Asli/Lebar
  // Penuh" + zoom (-, %, +) + geser (drag/seret), khusus utk slide
  // gambar/PDF (BUKAN video/Canva/SoundCloud) di Mode Layar Penuh --
  // meniru fungsi 3 mode ukuran ("Asli/Sesuai Lebar/Zoom") milik Layar 2
  // Studio Presentasi (lihat wireSlideDisplayModeControls_(),
  // js/presentation-studio.js), tapi versi perorangan lewat 1 layar/HP
  // sendiri: tombol zoom + roda mouse (komputer, tidak punya cubit dua
  // jari) DAN geser 1 jari/mouse saat sudah diperbesar (>100%) --
  // cubit dua jari bawaan browser di HP tetap bisa dipakai apa adanya
  // (tidak diblokir/dimatikan di sini sama sekali).
  // PERBAIKAN (17 Sep 2026, permintaan operator: "tulisan di atas nutupin,
  // tombol kanan-bawah dipindah ke dalam garis") -- panel ini dulu SELALU
  // ditaruh melayang di sudut kanan-bawah `wrap` (gambar/PDF). Sekarang
  // menerima `controlsHost` opsional (topRow tipis-transparan di atas,
  // lihat topRow & CSS ".collection-fs-top-row" dekat render()) -- kalau
  // ada, panel dipasang DI SITU (jadi satu garis dengan tombol Sebelumnya/
  // Selanjutnya/Tutup) alih-alih melayang sendiri di atas gambar. Kalau
  // tidak diberikan (dipanggil dari tempat lain kelak), tetap jatuh ke
  // perilaku lama (nempel di `wrap`) supaya tidak ada yang rusak.
  // PERBAIKAN (17 Sep 2026, permintaan operator: "gambar landscape
  // kepotong bawah waktu full screen", "PDF potret minta bisa sampai
  // 10%", "bisa digeser turun") -- 3 perubahan dari versi sebelumnya:
  // (1) mode "Asli/Lebar Penuh" (2 pilihan) diperluas jadi 4 pilihan
  // (Asli/Lebar Penuh/Tinggi Penuh/Lebar+Tinggi Penuh, lihat
  // MEDIA_FIT_MODES di bawah) supaya gambar lanskap yang kepotong bisa
  // dipilih mode "Tinggi Penuh" (utuh secara tinggi, lebar boleh
  // melebihi layar -- makanya geser jadi penting, lihat poin 3);
  // (2) rentang zoom diperlebar dari 50–400% jadi 10–1000% + slider
  // (bukan cuma tombol -/+ langkah 25%) supaya PDF potret bisa
  // diperkecil jauh sampai 10%; (3) geser (drag/seret) SEKARANG selalu
  // aktif di SEMUA zoom/mode (dulu hanya aktif kalau zoom > 100%) --
  // supaya bagian gambar yang "kepotong" (baik karena mode Tinggi
  // Penuh/Lebar+Tinggi Penuh, maupun sekadar digeser turun/naik) bisa
  // selalu dijangkau, di HP maupun komputer.
  const MEDIA_FIT_MODES = [
    { id: "contain", label: "▭ Asli", title: "Ukuran asli, rasio dijaga -- mengecil di kedua sisi seperlunya supaya muat penuh di dalam ruang yang ada, tanpa terpotong" },
    { id: "wide", label: "↔️ Lebar Penuh", title: "Lebar SELALU dipaksa 100% (rasio tetap dijaga, tidak gepeng) -- tinggi mengikuti apa adanya, boleh melebihi layar (geser naik/turun kalau perlu)" },
    { id: "tall", label: "↕️ Tinggi Penuh", title: "Tinggi SELALU dipaksa 100% (rasio tetap dijaga, tidak gepeng) -- lebar mengikuti apa adanya, boleh melebihi layar (geser kiri/kanan kalau perlu)" },
    { id: "cover", label: "⛶ Lebar+Tinggi", title: "Mengisi PENUH layar di kedua sisi (lebar DAN tinggi) sekaligus -- tidak kepotong, tidak mengecil, tapi gambar boleh melar/gepeng (rasio TIDAK dijaga) supaya keduanya pas 100%" },
  ];
  function currentMediaFitMode() {
    const saved = localStorage.getItem(COLLECTION_FS_MEDIA_FIT_KEY);
    return MEDIA_FIT_MODES.some((m) => m.id === saved) ? saved : "contain";
  }
  function wireMediaImageControls_(img, wrap, controlsHost) {
    const controls = document.createElement("div");
    controls.className = "collection-fs-media-controls" + (controlsHost ? " collection-fs-media-controls-inline" : "");

    const fitBtn = document.createElement("button");
    fitBtn.type = "button";
    fitBtn.className = "chip-btn small";
    function refreshFitBtn() {
      const mode = currentMediaFitMode();
      const def = MEDIA_FIT_MODES.find((m) => m.id === mode) || MEDIA_FIT_MODES[0];
      fitBtn.textContent = def.label;
      fitBtn.title = def.title + " (tekan utk ganti ke mode berikutnya)";
      img.classList.toggle("fs-fit-wide", mode === "wide");
      img.classList.toggle("fs-fit-tall", mode === "tall");
      img.classList.toggle("fs-fit-cover", mode === "cover");
    }
    refreshFitBtn();
    fitBtn.addEventListener("click", () => {
      const idx = MEDIA_FIT_MODES.findIndex((m) => m.id === currentMediaFitMode());
      const next = MEDIA_FIT_MODES[(idx + 1) % MEDIA_FIT_MODES.length];
      localStorage.setItem(COLLECTION_FS_MEDIA_FIT_KEY, next.id);
      refreshFitBtn();
      // Ganti mode = titik awal baru -- geseran (pan) lama direset
      // supaya tidak salah posisi mengikuti mode sebelumnya. Sekaligus
      // jadi cara cepat "reset posisi" kalau operator sudah menggeser
      // terlalu jauh (tekan tombol ini 4x -- balik ke mode Asli lagi).
      mediaPanX = 0; mediaPanY = 0;
      refreshZoomUi();
    });

    const zoomOutBtn = document.createElement("button");
    zoomOutBtn.type = "button"; zoomOutBtn.className = "chip-btn small"; zoomOutBtn.textContent = "🔍−";
    const zoomValEl = document.createElement("span");
    zoomValEl.className = "collection-fs-zoom-value";
    // Slider (10%-1000%) -- pelengkap tombol -/+ untuk lompat jauh
    // sekali seret (mis. dari 100% langsung ke 10% utk PDF potret, atau
    // ke 1000% utk memeriksa detail kecil), tanpa perlu menekan tombol
    // -/+ berkali-kali.
    const zoomSlider = document.createElement("input");
    zoomSlider.type = "range";
    zoomSlider.className = "collection-fs-zoom-slider";
    zoomSlider.min = "10"; zoomSlider.max = "1000"; zoomSlider.step = "5";
    const zoomInBtn = document.createElement("button");
    zoomInBtn.type = "button"; zoomInBtn.className = "chip-btn small"; zoomInBtn.textContent = "🔍+";

    function refreshZoomUi() {
      zoomValEl.textContent = mediaZoomPct + "%";
      zoomSlider.value = String(mediaZoomPct);
      img.style.transform = `translate(${mediaPanX}px, ${mediaPanY}px) scale(${mediaZoomPct / 100})`;
      img.classList.toggle("zoomed", mediaZoomPct !== 100);
    }
    function setZoom(pct) {
      const prev = mediaZoomPct;
      mediaZoomPct = Math.max(10, Math.min(1000, Math.round(pct)));
      if (mediaZoomPct === 100 && prev !== 100) { mediaPanX = 0; mediaPanY = 0; } // kembali tepat 100% -- geseran direset biar rapi lagi
      refreshZoomUi();
    }
    zoomOutBtn.addEventListener("click", () => setZoom(mediaZoomPct - 25));
    zoomInBtn.addEventListener("click", () => setZoom(mediaZoomPct + 25));
    zoomSlider.addEventListener("input", () => setZoom(Number(zoomSlider.value)));
    refreshZoomUi();

    controls.appendChild(fitBtn);
    controls.appendChild(zoomOutBtn);
    controls.appendChild(zoomSlider);
    controls.appendChild(zoomValEl);
    controls.appendChild(zoomInBtn);
    // Ditaruh SEBELUM tombol "✕ Tutup" kalau controlsHost (topRow)
    // diberikan -- supaya urutan garis tipisnya: toolbar … panel zoom …
    // Tutup, closeBtn tetap paling ujung kanan seperti sebelumnya.
    if (controlsHost) {
      const closeRef = controlsHost.querySelector(".collection-fs-close");
      if (closeRef) controlsHost.insertBefore(controls, closeRef);
      else controlsHost.appendChild(controls);
    } else {
      wrap.appendChild(controls);
    }

    // Roda mouse (komputer) langsung memperbesar/mengecilkan -- tanpa
    // perlu tombol -- persis kebiasaan lihat peta/gambar pada umumnya.
    wrap.addEventListener("wheel", (e) => {
      e.preventDefault();
      setZoom(mediaZoomPct + (e.deltaY < 0 ? 15 : -15));
    }, { passive: false });

    // Seret utk menggeser (pan) -- SEKARANG selalu aktif (dulu hanya
    // kalau zoom > 100%, lihat catatan panjang di atas dekat
    // MEDIA_FIT_MODES) -- 1 jari di HP ATAU mouse di komputer, di zoom
    // DAN mode fit apa pun. Sengaja MENANDAI
    // overlay._collectionFsSwipeSuspended supaya attachCollectionFsSwipeNav()
    // (navigasi geser kiri/kanan pindah slide) tidak ikut membaca
    // gerakan geser ini sebagai "pindah slide" selama sedang menggeser
    // gambar.
    let dragging = false, dragStartX = 0, dragStartY = 0, panStartX = 0, panStartY = 0;
    function dragStart(clientX, clientY) {
      dragging = true;
      dragStartX = clientX; dragStartY = clientY;
      panStartX = mediaPanX; panStartY = mediaPanY;
      img.classList.add("dragging");
    }
    function dragMove(clientX, clientY) {
      if (!dragging) return;
      mediaPanX = panStartX + (clientX - dragStartX);
      mediaPanY = panStartY + (clientY - dragStartY);
      refreshZoomUi();
    }
    function dragEnd() { dragging = false; img.classList.remove("dragging"); }
    img.addEventListener("mousedown", (e) => { e.preventDefault(); dragStart(e.clientX, e.clientY); });
    window.addEventListener("mousemove", (e) => dragMove(e.clientX, e.clientY));
    window.addEventListener("mouseup", dragEnd);
    img.addEventListener("touchstart", (e) => {
      if (e.touches.length === 1) { overlay._collectionFsSwipeSuspended = true; dragStart(e.touches[0].clientX, e.touches[0].clientY); }
    }, { passive: true });
    img.addEventListener("touchmove", (e) => { if (e.touches.length === 1) dragMove(e.touches[0].clientX, e.touches[0].clientY); }, { passive: true });
    img.addEventListener("touchend", () => { dragEnd(); overlay._collectionFsSwipeSuspended = false; });
  }

  function buildCollectionFsEmbed(it, myToken, controlsHost) {
    if (it.type === "youtube_link" && it.embedUrl) {
      // BARU (5 Sep 2026) -- item YouTube PORTABEL (embedUrl tersimpan
      // langsung di item, lihat addYoutubeLinkToCollection() di
      // js/collections.js), jadi TIDAK perlu menunggu loadMediaItems()
      // async seperti it.type==="media" di bawah -- langsung dibuat.
      // BARU (17 Sep 2026) -- sekarang benar-benar penuh 1 layar (lihat
      // "collection-fs-embed-wrap.fs-media-full" di CSS, ditambahkan
      // lewat overlay.classList "fs-media-mode" di render()) & bisa
      // diputar lewat tombol/panah "next" (lihat playCurrentEmbedVideo()/
      // goNext()) berkat enablejsapi=1 dari youTubeApiEmbedUrl_().
      const wrap = document.createElement("div");
      wrap.className = "collection-fs-embed-wrap collection-fs-embed-youtube fs-media-full";
      const iframe = document.createElement("iframe");
      iframe.src = youTubeApiEmbedUrl_(it.embedUrl);
      iframe.setAttribute("allow", "autoplay; fullscreen; encrypted-media");
      iframe.setAttribute("allowfullscreen", "true");
      iframe.className = "collection-fs-embed-iframe fs-media-full";
      wrap.appendChild(iframe);
      currentEmbedVideoIframe = iframe;
      return wrap;
    }
    if (it.type === "canva" && it.embedUrl) {
      const wrap = document.createElement("div");
      wrap.className = "collection-fs-embed-wrap collection-fs-embed-canva fs-media-full";
      const iframe = document.createElement("iframe");
      iframe.src = it.embedUrl;
      iframe.setAttribute("allow", "fullscreen");
      iframe.setAttribute("allowfullscreen", "true");
      iframe.loading = "lazy";
      iframe.className = "collection-fs-embed-iframe fs-media-full";
      wrap.appendChild(iframe);
      return wrap;
    }
    if (it.type === "soundcloud" && it.trackUrl) {
      const wrap = document.createElement("div");
      wrap.className = "collection-fs-embed-wrap collection-fs-embed-soundcloud";
      const iframe = document.createElement("iframe");
      iframe.setAttribute("allow", "autoplay");
      iframe.className = "collection-fs-embed-iframe collection-fs-embed-iframe-audio";
      wrap.appendChild(iframe);
      const openLink = document.createElement("a");
      openLink.href = it.trackUrl;
      openLink.target = "_blank";
      openLink.rel = "noopener noreferrer";
      openLink.className = "collection-fs-embed-openlink";
      openLink.textContent = "🔗 Buka di SoundCloud";
      wrap.appendChild(openLink);
      resolveSoundCloudSrcForCollection(it.trackUrl).then((src) => {
        if (myToken !== renderToken) return; // sudah pindah slide -- diamkan
        iframe.src = src;
      });
      return wrap;
    }
    if (it.type === "mp3" && it.audioUrl) {
      // BARU (18 Sep 2026) -- item MP3/Audio (link langsung ATAU Google
      // Drive, lihat addMp3ToCollection()/js/collections.js). Link Drive
      // TIDAK bisa dipasang langsung ke <audio src> (itu halaman HTML,
      // bukan berkas mentah) -- pakai iframe ".../preview" seperti pola
      // kidungMp3Square() (js/kidung-ui.js). Link biasa pakai <audio
      // controls autoplay> bawaan browser (pola sama seperti kotak embed
      // SoundCloud di atas: audio-nya diputar di sini, BUKAN mengganti
      // seluruh layar).
      const wrap = document.createElement("div");
      wrap.className = "collection-fs-embed-wrap collection-fs-embed-soundcloud";
      const isDrive = typeof isDriveUrl === "function" && isDriveUrl(it.audioUrl);
      if (isDrive && typeof driveEmbedPreviewUrl === "function") {
        const src = driveEmbedPreviewUrl(it.audioUrl);
        const iframe = document.createElement("iframe");
        iframe.setAttribute("allow", "autoplay");
        iframe.className = "collection-fs-embed-iframe collection-fs-embed-iframe-audio";
        iframe.src = src || it.audioUrl;
        wrap.appendChild(iframe);
      } else {
        const audio = document.createElement("audio");
        audio.controls = true;
        audio.autoplay = true;
        audio.src = it.audioUrl;
        audio.className = "collection-fs-embed-iframe-audio";
        audio.style.width = "100%";
        wrap.appendChild(audio);
      }
      const openLink = document.createElement("a");
      openLink.href = it.audioUrl;
      openLink.target = "_blank";
      openLink.rel = "noopener noreferrer";
      openLink.className = "collection-fs-embed-openlink";
      openLink.textContent = isDrive ? "🔗 Buka di Google Drive" : "🔗 Buka link MP3";
      wrap.appendChild(openLink);
      return wrap;
    }
    if (it.type === "media" && it.mediaItemId) {
      const wrap = document.createElement("div");
      wrap.className = "collection-fs-embed-wrap collection-fs-embed-media";
      const loadingMsg = document.createElement("div");
      loadingMsg.className = "collection-fs-embed-loading";
      loadingMsg.textContent = "Memuat pratinjau berkas…";
      wrap.appendChild(loadingMsg);
      if (typeof loadMediaItems === "function" && currentUser) {
        loadMediaItems(currentUser).then((items) => {
          if (myToken !== renderToken) return;
          const mediaItem = (items || []).find((m) => m.id === it.mediaItemId);
          const pageIndex = it.pageIndex || 0;
          wrap.innerHTML = "";
          if (mediaItem && mediaItem.type === "youtube" && Array.isArray(mediaItem.images) && mediaItem.images[pageIndex]) {
            // Video YouTube -- ditayangkan langsung di sini (BARU), dulu
            // cuma tulisan "tayangkan lewat Studio Presentasi".
            // BARU (17 Sep 2026) -- penuh 1 layar + bisa diputar lewat
            // tombol/panah "next", sama seperti item type "youtube_link"
            // di atas (lihat catatan panjang di sana).
            wrap.classList.add("fs-media-full");
            const iframe = document.createElement("iframe");
            iframe.src = youTubeApiEmbedUrl_(mediaItem.images[pageIndex]);
            iframe.setAttribute("allow", "autoplay; fullscreen; encrypted-media");
            iframe.setAttribute("allowfullscreen", "true");
            iframe.className = "collection-fs-embed-iframe fs-media-full";
            wrap.appendChild(iframe);
            currentEmbedVideoIframe = iframe;
          } else if (mediaItem && Array.isArray(mediaItem.images) && mediaItem.images[pageIndex]) {
            // Bonus (sekalian, bukan diminta): gambar/halaman PDF biasa
            // juga langsung ditampilkan di sini, bukan cuma keterangan --
            // konsisten dengan Canva/SoundCloud/YouTube yang sudah bisa
            // langsung tayang.
            // PERBAIKAN (17 Sep 2026, laporan operator: "tampilannya
            // hanya kotak kecil di tengah") -- dulu dibatasi
            // `max-height:70vh` & lebar kotak induk (760px/1400px),
            // sekarang memakai pola PERSIS #slideView di present.html
            // (Layar 2): max-width/max-height 100% dari ruang yang
            // tersedia, object-fit:contain -- rasio ASLI dijaga (potret
            // tetap tinggi-sempit, lanskap tetap lebar-pendek), memenuhi
            // layar semaksimal mungkin tanpa gepeng. Ditambah tombol
            // Asli/Lebar Penuh + zoom/geser (wireMediaImageControls_(),
            // lihat catatan panjang di sana).
            wrap.classList.add("fs-media-full");
            // BARU (18 Sep 2026) -- lapisan backdrop blur, lihat catatan
            // panjang di .collection-fs-embed-backdrop, css/style.css.
            const backdrop = document.createElement("div");
            backdrop.className = "collection-fs-embed-backdrop";
            backdrop.style.backgroundImage = "url(" + JSON.stringify(mediaItem.images[pageIndex]) + ")";
            wrap.appendChild(backdrop);
            const img = document.createElement("img");
            img.src = mediaItem.images[pageIndex];
            img.alt = it.name || "Berkas";
            img.className = "collection-fs-embed-image fs-media-full";
            wrap.appendChild(img);
            wireMediaImageControls_(img, wrap, controlsHost);
          } else {
            wrap.textContent = "(berkas tidak ditemukan -- mungkin sudah dihapus dari Media Tersimpan)";
          }
        }).catch(() => {
          if (myToken !== renderToken) return;
          wrap.textContent = "(gagal memuat pratinjau berkas)";
        });
      } else {
        wrap.textContent = "(berkas -- perlu masuk akun untuk memuat pratinjau)";
      }
      return wrap;
    }
    return null;
  }

  function render() {
    renderToken += 1;
    const myToken = renderToken;
    overlay.innerHTML = "";
    overlay.classList.toggle("fs-wide", currentWidthMode() === "wide");
    // BARU (17 Sep 2026) -- semua status "sedang dilihat sekarang" milik
    // slide gambar/PDF/video (zoom/geser/video-sudah-diputar) direset tiap
    // pindah slide -- lihat catatan panjang di deklarasinya masing-masing
    // dekat `widthBtnRef` di atas.
    mediaZoomPct = 100;
    mediaPanX = 0; mediaPanY = 0;
    currentEmbedVideoIframe = null;
    ytStartedForCurrentSlide = false;
    overlay._collectionFsSwipeSuspended = false;
    // PERBAIKAN (Kumpulan Ayat generik): dulu hanya col.verseIds[idx] (item
    // ayat). Sekarang col.items[idx] bisa berjenis ayat/teks/pengumuman/
    // kidung -- `v` hanya terisi untuk jenis "verse" (dipakai TTS/catatan/
    // tombol "Buka di Pembaca" di bawah, semuanya sudah menjaga v ? ... : ...
    // seperti sebelumnya, jadi jenis lain otomatis melewati bagian itu).
    const it = col.items[idx];
    // BARU (18 Sep 2026) -- checklist audio latar otomatis (+ armStart/
    // continuePrev/loopFile/loopAll, port dari Studio), lihat catatan
    // panjang di handleFsBgAudioForItem_() dekat awal fungsi ini.
    handleFsBgAudioForItem_(it);
    const v = it && it.type === "verse" ? verseById[it.verseId] : null;
    const noteText = v ? getPersonalNote(currentUser, it.verseId) : "";
    const ref = it ? collectionItemRef(it) : "";
    // BARU (17 Sep 2026, permintaan operator) -- slide video/gambar
    // (YouTube/Canva/media) SEKARANG tampil BENAR-BENAR penuh 1 layar
    // (lihat CSS ".collection-fs-overlay.fs-media-mode"), jadi baris
    // navigasi Sebelumnya/Selanjutnya dipindah ke baris ATAS (sejajar
    // "✕ Tutup") supaya tetap kelihatan & terjangkau -- baris BAWAH lama
    // akan tertutup video/gambar yang memenuhi layar. Item ayat/teks/
    // kidung/pengumuman biasa TIDAK berubah sama sekali (tetap di bawah
    // seperti sebelumnya).
    const isVisualEmbed = !!it && (it.type === "youtube_link" || it.type === "canva" || it.type === "media");
    overlay.classList.toggle("fs-media-mode", isVisualEmbed);

    const closeBtn = document.createElement("button");
    closeBtn.className = "collection-fs-close";
    closeBtn.textContent = "✕ Tutup";
    closeBtn.addEventListener("click", closeOverlay);

    const fontRow = document.createElement("div");
    fontRow.className = "collection-fs-font-row";
    const minusBtn = document.createElement("button");
    minusBtn.className = "chip-btn small";
    minusBtn.textContent = "A-";
    minusBtn.addEventListener("click", () => setFontSize(currentFontSize() - COLLECTION_FS_FONT_STEP));
    const plusBtn = document.createElement("button");
    plusBtn.className = "chip-btn small";
    plusBtn.textContent = "A+";
    plusBtn.addEventListener("click", () => setFontSize(currentFontSize() + COLLECTION_FS_FONT_STEP));
    fontRow.appendChild(minusBtn);
    fontRow.appendChild(plusBtn);

    // Toggle lebar layar penuh: lebar HP (sempit, di tengah) <-> lebar
    // penuh layar komputer -- supaya di komputer tidak lagi terlihat
    // sempit/tidak maksimal.
    const widthBtn = document.createElement("button");
    widthBtn.className = "chip-btn small";
    widthBtnRef = widthBtn;
    widthBtn.addEventListener("click", () => setWidthMode(currentWidthMode() === "wide" ? "narrow" : "wide"));
    setWidthMode(currentWidthMode());
    fontRow.appendChild(widthBtn);

    // Ganti jenis huruf khusus tampilan ini.
    const fontSel = document.createElement("select");
    fontSel.className = "columns-lang-select collection-fs-font-select";
    fontSel.title = "Ganti jenis huruf";
    FONT_FAMILIES.forEach((f) => {
      const opt = document.createElement("option");
      opt.value = f.id;
      opt.textContent = f.name;
      fontSel.appendChild(opt);
    });
    fontSel.value = currentFontFamily().id;
    fontSel.addEventListener("change", () => setFontFamily(fontSel.value));
    fontRow.appendChild(fontSel);

    // BARU (5 Sep 2026) -- tombol masuk/keluar Fullscreen API sungguhan
    // (lihat requestRealFullscreen()/exitRealFullscreenIfOurs() di atas).
    // Auto-diminta sekali begitu overlay ini dibuka (di bawah, dekat
    // document.addEventListener("keydown", ...)) -- tombol ini cuma
    // jaring pengaman kalau operator ingin masuk/keluar manual, atau
    // kalau permintaan otomatis tadi gagal/ditolak browser.
    const fsToggleBtn = document.createElement("button");
    fsToggleBtn.className = "chip-btn small";
    fsToggleBtnRef = fsToggleBtn;
    fsToggleBtn.addEventListener("click", () => {
      if (document.fullscreenElement || document.webkitFullscreenElement) exitRealFullscreenIfOurs();
      else requestRealFullscreen();
    });
    updateFsBtnLabel();
    fontRow.appendChild(fsToggleBtn);

    // BARU (5 Sep 2026) -- tombol "🎨 Tema" supaya operator bisa ganti
    // tema tampilan TANPA keluar dari Mode Layar Penuh (panel swatch-nya
    // dibangun di bawah, dekat navRow, memakai ulang THEMES/applyTheme()
    // dari Bagian 11b -- lihat komentar di atas dekat `themePanelOpen`).
    const themeBtn = document.createElement("button");
    themeBtn.className = "chip-btn small";
    themeBtn.textContent = "🎨 Tema";
    themeBtn.title = "Ganti tema tampilan";
    themeBtn.addEventListener("click", () => { themePanelOpen = !themePanelOpen; render(); });
    fontRow.appendChild(themeBtn);

    // PERBAIKAN (8 Sep 2026, permintaan operator: "garis toolbar melayang
    // di tengah & menutupi tulisan") -- AKAR MASALAH: `.collection-fs-overlay`
    // adalah flex-column dengan `align-items: center`, jadi toolbar
    // bisa-dilipat ini (kalau ditaruh sebagai elemen SENDIRIAN di situ)
    // ikut menyusut selebar ISINYA saja lalu ditengahkan -- bukan garis
    // penuh selebar layar seperti di Kidung/Pembaca Alkitab, makanya
    // kelihatan seperti kotak kecil melayang di tengah menutupi ayat.
    // SOLUSI: closeBtn ("✕ Tutup") & toolbar ini SEKARANG digabung jadi
    // SATU baris (.collection-fs-top-row, lihat CSS -- diberi
    // `align-self: stretch` supaya baris ini SENDIRI yang selebar penuh,
    // menembus align-items:center milik induknya), ditaruh PALING ATAS
    // overlay (sebelum apa pun lain) -- jadi garis toolbar ini persis
    // SEJAJAR (sama posisi Y) dengan tombol "✕ Tutup" di kanan, SAMA
    // baik di HP maupun komputer (posisi "sticky di bawah" milik
    // `.collapsible-toolbar` versi HP sengaja DIMATIKAN khusus di sini
    // lewat `.collection-fs-top-row .collapsible-toolbar`, lihat CSS --
    // supaya tidak malah nempel ke BAWAH lagi di HP, beda dari tampilan
    // komputer).
    // BARU (17 Sep 2026) -- tombol Sebelumnya/Selanjutnya (versi ringkas,
    // ikon saja) dibuat DI SINI (dulu hanya ada di navRow bawah) supaya
    // bisa dipasang ke baris ATAS untuk slide video/gambar (lihat
    // `isVisualEmbed` & CSS ".fs-media-mode" di atas) -- goPrev()/goNext()
    // yang dipakai SAMA PERSIS dengan tombol besar di navRow bawah punya
    // item biasa, jadi perilaku (termasuk "next" pertama memutar video
    // dulu, lihat goNext()) tetap konsisten di mana pun tombolnya tampil.
    const prevBtnTop = document.createElement("button");
    prevBtnTop.className = "chip-btn small collection-fs-nav-top-btn";
    prevBtnTop.textContent = "⬅️";
    prevBtnTop.title = "Sebelumnya";
    prevBtnTop.disabled = idx <= 0;
    prevBtnTop.addEventListener("click", goPrev);
    const nextBtnTop = document.createElement("button");
    nextBtnTop.className = "chip-btn small collection-fs-nav-top-btn";
    nextBtnTop.textContent = "➡️";
    nextBtnTop.title = "Selanjutnya";
    nextBtnTop.disabled = idx >= total - 1;
    nextBtnTop.addEventListener("click", goNext);

    const topRow = document.createElement("div");
    topRow.className = "collection-fs-top-row";
    topRow.appendChild(buildCollapsibleToolbar([fontRow], {
      title: "Sembunyikan/tampilkan pengaturan tampilan (ukuran huruf, lebar, jenis huruf, layar penuh, tema)",
    }));
    if (isVisualEmbed) {
      topRow.appendChild(prevBtnTop);
      topRow.appendChild(nextBtnTop);
      // BARU (17 Sep 2026, permintaan operator) -- dulu judul lengkap
      // ("Tenang 3 - ... (hal 19/26) · 28/45") ditaruh besar-besar di
      // dalam kotak, menutupi bagian atas video/gambar. Sekarang, KHUSUS
      // slide video/gambar (isVisualEmbed), diganti tulisan ringkas
      // "28 / 45" (posisi slide ke berapa dari berapa) di garis tipis
      // ini, sebelah tombol "✕ Tutup" -- judul lengkapnya TIDAK hilang,
      // cuma dipindah jadi tooltip (arahkan/tekan lama tulisan ini).
      const topRefEl = document.createElement("div");
      topRefEl.className = "collection-fs-ref collection-fs-ref-compact";
      topRefEl.textContent = `${idx + 1} / ${total}`;
      topRefEl.title = ref;
      topRow.appendChild(topRefEl);
    }
    // BARU (18 Sep 2026) -- indikator kecil + tombol berhenti manual,
    // tampil HANYA kalau audio latar item ini sedang menyala (checklist
    // "Otomatis" tercentang & sedang diputar, lihat handleFsBgAudioForItem_()
    // di atas) -- supaya operator tetap bisa membungkam lagu sewaktu-waktu
    // tanpa harus keluar dari Mode Layar Penuh dulu.
    if (fsBgAudioActiveUrl_) {
      const bgStopBtn = document.createElement("button");
      bgStopBtn.className = "chip-btn small";
      bgStopBtn.textContent = "🎧 ⏹ Berhenti";
      bgStopBtn.title = (it && it.bgAudio && it.bgAudio.label) ? `Hentikan audio latar: ${it.bgAudio.label}` : "Hentikan audio latar";
      bgStopBtn.addEventListener("click", () => { stopFsBgAudio_(); bgStopBtn.remove(); });
      topRow.appendChild(bgStopBtn);
    }
    // BARU (18 Sep 2026, port dari Studio) -- slide ini punya audio YouTube
    // latar yg armStart-nya tercentang & sedang menunggu 1x klik konfirmasi
    // (fsYtArmed_, lihat handleFsBgAudioForItem_()/goNext()) -- tampilkan
    // penanda supaya operator tahu harus tekan Selanjutnya/panah maju SEKALI
    // LAGI (TANPA pindah slide) baru musiknya sungguh mulai.
    if (fsYtArmed_ && fsYtArmed_ === it) {
      const armBadge = document.createElement("div");
      armBadge.className = "chip-btn small";
      armBadge.style.cssText = "background:#fef3c7; color:#92400e; font-weight:600;";
      armBadge.textContent = "🎵 Tekan Selanjutnya/panah maju sekali lagi untuk mulai musik latar";
      topRow.appendChild(armBadge);
    }
    topRow.appendChild(closeBtn);
    overlay.appendChild(topRow);

    // Panel swatch tema -- HANYA dibangun kalau themePanelOpen true (tombol
    // "🎨 Tema" di atas ditekan). Memakai ulang array THEMES & fungsi
    // applyTheme() yang sudah ada (Bagian 11b, lebih bawah di berkas ini)
    // supaya daftar & warna temanya selalu 100% sama dengan menu Tema utama
    // -- tidak ada daftar tema kedua yang perlu dirawat terpisah.
    if (themePanelOpen) {
      const themePanel = document.createElement("div");
      themePanel.className = "collection-fs-theme-panel theme-picker";
      const savedThemeId = parseInt(localStorage.getItem(THEME_STORAGE_KEY), 10) || 1;
      THEMES.forEach((t) => {
        const sw = document.createElement("button");
        sw.type = "button";
        sw.className = "theme-swatch" + (t.id === savedThemeId ? " active" : "");
        sw.title = t.name;
        sw.setAttribute("aria-label", "Tema " + t.name);
        sw.style.background = t.swatch;
        sw.style.color = t.ink;
        sw.addEventListener("click", () => { applyTheme(t.id); render(); });
        themePanel.appendChild(sw);
      });
      overlay.appendChild(themePanel);
    }

    const box = document.createElement("div");
    box.className = "collection-fs-box" + (isVisualEmbed ? " fs-media-box" : "");

    // Judul lengkap + posisi slide -- HANYA utk item biasa (ayat/teks/
    // kidung/pengumuman). Utk video/gambar (isVisualEmbed) versi
    // ringkasnya sudah dipasang di topRow (lihat catatan di sana), jadi
    // TIDAK diulang di sini supaya tidak menutupi bagian atas media.
    if (!isVisualEmbed) {
      const refEl = document.createElement("div");
      refEl.className = "collection-fs-ref";
      refEl.textContent = `${ref}  ·  ${idx + 1} / ${total}`;
      box.appendChild(refEl);
    }

    if (v && ttsSupported) {
      const fsPlayBtn = document.createElement("button");
      fsPlayBtn.type = "button";
      fsPlayBtn.className = "chip-btn small col-play-btn";
      fsPlayBtn.textContent = "▶️ Google Voice";
      fsPlayBtn.addEventListener("click", () => toggleCollectionVersePlayback(v, fsPlayBtn));
      box.appendChild(fsPlayBtn);
    }

    // BARU (5 Sep 2026) -- item Canva/SoundCloud/YouTube(media) sekarang
    // menampilkan KOTAK EMBED sungguhan (lihat buildCollectionFsEmbed()
    // di atas) alih-alih tulisan keterangan biasa. Item jenis lain (ayat/
    // teks/pengumuman/kidung/gambar-PDF-tanpa-embed) TETAP memakai
    // .collection-fs-text seperti sebelumnya, tidak berubah.
    if (isEmbeddableCollectionItem(it)) {
      const embedBox = buildCollectionFsEmbed(it, myToken, topRow);
      if (embedBox) box.appendChild(embedBox);
    } else {
      const textEl = document.createElement("div");
      textEl.className = "collection-fs-text";
      textEl.style.fontSize = currentFontSize() + "px";
      textEl.style.fontFamily = currentFontFamily().body;
      textEl.style.fontWeight = currentFontFamily().weight;
      // innerHTML (bukan textContent) khusus supaya item "kidung" bisa
      // menyorot barisnya koor warna kuning (lihat collectionItemBodyHtml()
      // di atas) -- item jenis lain tetap sama persis (di-escape dulu).
      textEl.innerHTML = it ? collectionItemBodyHtml(it) : "";
      box.appendChild(textEl);
    }

    if (noteText) {
      const noteEl = document.createElement("div");
      noteEl.className = "collection-fs-note";
      noteEl.innerHTML = `<div class="collection-fs-note-label">📝 Catatan Anda</div>`;
      const noteBody = document.createElement("div");
      noteBody.textContent = noteText;
      noteEl.appendChild(noteBody);
      box.appendChild(noteEl);
    }
    overlay.appendChild(box);

    // BARU (23 Nov 2026, permintaan operator) -- tombol ⭐ Favorit / 🔗 Tautan (diatur di Kumpulan Ayat Studio,
    // js/collections.js resolveItemLinks): ketuk untuk loncat ke slide favorit (mis. Home / Kidung / Pengumuman).
    if (typeof resolveItemLinks === "function") {
      const fsLinks = resolveItemLinks(col.items, idx, !col.favHide).filter((l) => !l.cur);
      if (fsLinks.length) {
        const bar = document.createElement("div");
        bar.className = "collection-fs-links";
        fsLinks.forEach((l) => {
          const b = document.createElement("button");
          b.type = "button";
          b.className = "chip-btn";
          b.textContent = "🔗 " + (l.no ? l.no + " · " : "") + l.label;
          b.addEventListener("click", () => { stopCollectionVersePlayback(); idx = l.index; render(); });
          bar.appendChild(b);
        });
        overlay.appendChild(bar);
      }
    }

    // BARU (17 Sep 2026) -- baris Sebelumnya/Selanjutnya besar di BAWAH
    // ini sekarang HANYA dibuat utk item biasa (ayat/teks/kidung/
    // pengumuman) -- untuk video/gambar (isVisualEmbed) tombolnya sudah
    // dipasang di baris ATAS (prevBtnTop/nextBtnTop, lihat topRow di
    // atas) supaya tidak tertutup video/gambar yang memenuhi layar.
    if (!isVisualEmbed) {
      const navRow = document.createElement("div");
      navRow.className = "collection-fs-nav";
      const prevBtn = document.createElement("button");
      prevBtn.className = "chip-btn primary";
      prevBtn.textContent = "⬅️ Sebelumnya";
      prevBtn.disabled = idx <= 0;
      prevBtn.addEventListener("click", goPrev);
      const nextBtn = document.createElement("button");
      nextBtn.className = "chip-btn primary";
      nextBtn.textContent = "Selanjutnya ➡️";
      nextBtn.disabled = idx >= total - 1;
      nextBtn.addEventListener("click", goNext);
      navRow.appendChild(prevBtn);
      navRow.appendChild(nextBtn);
      overlay.appendChild(navRow);

      const hint = document.createElement("div");
      hint.className = "collection-fs-hint";
      hint.textContent = "Gunakan tombol panah kiri/kanan (atau Page Up/Down, atas/bawah, spasi) di papan ketik / alat pointer presentasi untuk pindah ayat.";
      overlay.appendChild(hint);
    }
  }

  function goPrev() {
    if (idx > 0) { stopCollectionVersePlayback(); idx -= 1; render(); }
  }
  function goNext() {
    // BARU (17 Sep 2026, permintaan operator) -- kalau slide SEKARANG
    // adalah video YouTube yang BELUM mulai diputar, tombol/panah "next"
    // yang PERTAMA memutar videonya dulu (lewat playCurrentEmbedVideo(),
    // YouTube IFrame API) -- BUKAN langsung lompat ke item Kumpulan Ayat
    // berikutnya. Tekan "next" SEKALI LAGI (kapan saja, tidak perlu
    // menunggu video selesai) baru sungguh pindah slide, persis seperti
    // yang diminta. Tidak berlaku utk Canva/SoundCloud (tidak punya API
    // kontrol resmi jarak-jauh) atau item bukan video.
    if (currentEmbedVideoIframe && !ytStartedForCurrentSlide) {
      if (playCurrentEmbedVideo()) { ytStartedForCurrentSlide = true; return; }
    }
    // BARU (18 Sep 2026, port dari Studio "playlistNext()") -- audio latar
    // YouTube slide ini "diarm" (armStart tercentang, lihat
    // handleFsBgAudioForItem_()) & belum dimulai -- klik/panah maju
    // PERTAMA di sini memulai musiknya dulu, BUKAN langsung pindah slide
    // (SAMA pola dengan video isVisualEmbed di atas). Klik/panah lagi
    // (kapan saja) baru sungguh pindah slide.
    if (fsYtArmed_ && fsYtArmed_ === col.items[idx]) {
      startFsBgAudioForItem_(fsYtArmed_);
      render();
      return;
    }
    if (idx < total - 1) { stopCollectionVersePlayback(); idx += 1; render(); }
  }
  function onKeyDown(e) {
    // Tombol panah kiri/kanan SELALU aktif -- ini juga yang dipakai oleh
    // kebanyakan "clicker"/pointer presentasi nirkabel (mis. Logitech dkk),
    // karena alat itu meniru tombol panah kiri/kanan di papan ketik.
    // SHORTCUT (aplikasi utama, Mode Layar Penuh Kumpulan): ← / → = slide sebelumnya/berikutnya (juga clicker); PageUp/PageDown/↑/↓/Spasi = sama; Esc = tutup. Tetap (tidak ada di ⚙️ Studio).
    if (e.key === "ArrowLeft") { goPrev(); return; }
    if (e.key === "ArrowRight") { goNext(); return; }
    if (e.key === "Escape") { closeOverlay(); return; }

    // Sebagian clicker/pointer lain meniru Page Up/Page Down, atau panah
    // atas/bawah, atau tombol spasi, alih-alih panah kiri/kanan -- jadi
    // semuanya didukung juga di sini supaya cocok dengan berbagai merek.
    // Dikecualikan kalau fokus sedang di kotak pilih/input (mis. jenis
    // huruf) supaya tidak mengganggu penggunaan normal kotak itu.
    const tag = (document.activeElement && document.activeElement.tagName) || "";
    if (tag === "SELECT" || tag === "INPUT" || tag === "TEXTAREA") return;
    if (e.key === "PageDown" || e.key === "ArrowDown" || e.key === " ") { e.preventDefault(); goNext(); }
    else if (e.key === "PageUp" || e.key === "ArrowUp") { e.preventDefault(); goPrev(); }
  }
  function closeOverlay() {
    stopCollectionVersePlayback();
    removeFsBgAudioEls_(); // BARU (18 Sep 2026) -- hentikan & buang elemen audio latar tersembunyi, jangan biarkan nyangkut/nyala setelah Mode Layar Penuh ditutup
    exitRealFullscreenIfOurs();
    overlay.hidden = true;
    overlay.innerHTML = "";
    document.removeEventListener("keydown", onKeyDown);
    document.removeEventListener("fullscreenchange", onFullscreenChange);
    document.removeEventListener("webkitfullscreenchange", onFullscreenChange);
  }

  document.addEventListener("keydown", onKeyDown);
  // BARU (8 Sep 2026, permintaan operator: "bisa juga swipe kiri swipe
  // kanan seperti mode kidung") -- simpan referensi goPrev/goNext
  // TERKINI di elemen overlay itu sendiri (`overlay` dipakai ULANG
  // lintas pemanggilan openCollectionFullscreen() yang berbeda-beda,
  // lihat `let overlay = el(...) || document.createElement(...)` di
  // atas -- kalau goPrev/goNext langsung "ditutup" oleh listener
  // touch, listener yang dipasang SEKALI di pembukaan PERTAMA akan
  // nyangkut ke closure LAMA & rusak begitu Kumpulan Ayat lain dibuka
  // -- sama persis bug yang pernah diperbaiki di attachKidungSwipeNav(),
  // js/kidung-ui.js, makanya di sini dipakai pola SAMA: baca lewat
  // referensi yang di-update tiap panggilan, bukan closure langsung).
  overlay._collectionFsGoPrev = goPrev;
  overlay._collectionFsGoNext = goNext;
  attachCollectionFsSwipeNav(overlay);
  overlay.hidden = false;
  render();
  // Diminta SETELAH render() pertama supaya overlay sudah ada isinya di
  // DOM saat requestFullscreen() dipanggil -- tetap dalam tumpukan
  // panggilan (call stack) yang sama dengan klik tombol "Layar Penuh" di
  // panel Kumpulan Ayat, jadi masih terhitung "gesture pengguna" oleh
  // browser (syarat wajib API ini, lihat requestRealFullscreen() di
  // atas). Navigasi Sebelumnya/Selanjutnya sesudah ini TIDAK memanggil
  // ulang fungsi ini -- overlay yang sama tetap berada di dalam
  // fullscreen sepanjang dipindah slide (goPrev()/goNext() cuma
  // menjalankan render() ulang, tidak menyentuh status fullscreen).
  requestRealFullscreen();
}

// ------------------------------------------------------------
//  SWIPE KIRI/KANAN (HP) mode Layar Penuh Kumpulan Ayat -- BARU (8 Sep
//  2026, permintaan operator: "seperti mode kidung"). Pola & ambang
//  batasnya PERSIS SAMA dengan attachKidungSwipeNav() (js/kidung-ui.js)
//  supaya rasanya konsisten di seluruh aplikasi -- termasuk ATURAN ARAH
//  yang sama: swipe KE KANAN (dx>0) = Selanjutnya (➡️), swipe KE KIRI
//  (dx<0) = Sebelumnya (⬅️). Dipasang SEKALI SAJA seumur hidup elemen
//  `overlay` (dijaga lewat flag `_collectionFsSwipeAttached`, sama
//  seperti kidung) -- overlay ini dipakai ULANG setiap kali Kumpulan
//  Ayat manapun dibuka lewat Layar Penuh, jadi goPrev/goNext yang
//  dipanggil di touchend SELALU diambil dari `overlay._collectionFsGoPrev`/
//  `_collectionFsGoNext` (di-update tiap kali openCollectionFullscreen()
//  dipanggil, lihat di atas), bukan lewat closure langsung -- supaya
//  tidak nyangkut ke Kumpulan Ayat yang SEBELUMNYA dibuka.
function attachCollectionFsSwipeNav(overlay) {
  if (!overlay || overlay._collectionFsSwipeAttached) return;
  overlay._collectionFsSwipeAttached = true;

  const THRESHOLD = 60;
  const MAX_OFF_AXIS = 70;
  const MAX_MS = 800;
  let startX = null, startY = null, startT = 0, swiping = false;

  overlay.addEventListener("touchstart", (e) => {
    // BARU (17 Sep 2026) -- dimatikan sementara saat gambar/PDF sedang
    // diperbesar (>100%, lihat wireMediaImageControls_()) supaya menggeser
    // gambar utk melihat bagian yang terpotong TIDAK ikut terbaca sebagai
    // "geser pindah slide" oleh listener ini.
    if (overlay._collectionFsSwipeSuspended) return;
    if (e.touches.length !== 1) return;
    startX = e.touches[0].clientX;
    startY = e.touches[0].clientY;
    startT = Date.now();
    swiping = true;
  }, { passive: true });

  overlay.addEventListener("touchend", (e) => {
    if (overlay._collectionFsSwipeSuspended) return;
    if (!swiping || startX == null) return;
    swiping = false;
    const touch = e.changedTouches[0];
    const dx = touch.clientX - startX;
    const dy = touch.clientY - startY;
    const dt = Date.now() - startT;
    startX = null;
    if (Math.abs(dy) > MAX_OFF_AXIS) return; // gerak vertikal -> scroll biasa (mis. di dalam kotak teks panjang)
    if (Math.abs(dx) < THRESHOLD) return;
    if (dt > MAX_MS) return;
    if (dx > 0) { if (overlay._collectionFsGoNext) overlay._collectionFsGoNext(); }
    else { if (overlay._collectionFsGoPrev) overlay._collectionFsGoPrev(); }
  }, { passive: true });
}
//     (menu yang dibuka, pencarian, tanggal/jam, OS, IP) yang sudah
//     dikumpulkan js/activitylog.js, dengan filter & tombol simpan (CSV).
// ------------------------------------------------------------
function escapeHtml(s) {
  return String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  }[c]));
}

function saveLogAsCsv(rows) {
  if (!rows || !rows.length) {
    alert("Tidak ada data log untuk disimpan.");
    return;
  }
  const header = ["Username", "Tanggal", "Jam", "OS", "IP", "Kota", "Negara", "Menu", "Pencarian"];
  const escCsv = (v) => {
    const s = String(v == null ? "" : v);
    return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  };
  const lines = [header.join(",")].concat(
    rows.map((l) => [l.username, cleanLogDateTimeStr(l.date), cleanLogDateTimeStr(l.time), l.os, l.ip, l.city, l.country, l.menu, l.search].map(escCsv).join(","))
  );
  const csv = lines.join("\r\n");
  const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" }); // BOM supaya Excel baca UTF-8 dgn benar
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `log-aktivitas-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

// state filter + urutan panel log disimpan di luar fungsi supaya tetap
// diingat selama sesi ini kalau panel dibuka-tutup berkali-kali.
// sortField: "updatedAt" (jam server, paling akurat untuk urutan waktu
// asli) / "username" / "city" / "country" / "menu". sortDir: "asc"/"desc".
// Defaultnya "updatedAt" + "desc" supaya YANG PALING BARU tampil PALING
// ATAS begitu panel dibuka -- lihat _sortLogRows_() di bawah.
const _logPanelState = {
  days: "30", userFilter: "", textFilter: "", timeFilter: "",
  sortField: "updatedAt", sortDir: "desc", rows: [],
};

// Kolom tabel yang boleh diklik header-nya untuk diurutkan, beserta label
// tampilan (dipakai baik untuk <th> maupun tanda panah ▲▼ urutan aktif).
const LOG_TABLE_COLUMNS = [
  { field: "updatedAt", label: "Tanggal" },
  { field: "updatedAt", label: "Jam" }, // sengaja field sama dgn Tanggal: satu-satunya sumber waktu yang akurat urutannya adalah jam server (updatedAt), bukan teks lokal "Tanggal"/"Jam" terpisah yang formatnya bisa beda antar HP.
  { field: "username", label: "Pengguna" },
  { field: "os", label: "OS" },
  { field: "ip", label: "IP" },
  { field: "city", label: "Kota" },
  { field: "country", label: "Negara" },
  { field: "menu", label: "Menu" },
  { field: "search", label: "Pencarian" },
];

function _sortLogRows_(rows, field, dir) {
  const sorted = rows.slice();
  sorted.sort((a, b) => {
    let av, bv;
    if (field === "updatedAt") {
      av = new Date(a.updatedAt).getTime() || 0;
      bv = new Date(b.updatedAt).getTime() || 0;
    } else {
      av = String(a[field] || "").toLowerCase();
      bv = String(b[field] || "").toLowerCase();
    }
    const cmp = av < bv ? -1 : av > bv ? 1 : 0;
    return dir === "asc" ? cmp : -cmp;
  });
  return sorted;
}

async function showLogPanel() {
  hideAllPanels();
  el("logPanel").hidden = false;
  logActivity("Log Aktivitas (Admin)");
  await loadAndRenderLogPanel();
}

async function loadAndRenderLogPanel(daysOverride) {
  const container = el("logPanel");
  container.innerHTML = "";
  const title = document.createElement("h2");
  title.textContent = "📊 Log Aktivitas";
  container.appendChild(title);

  // Menu ini HANYA untuk level administrator -- termasuk kolom Kota/Negara
  // dari IP di dalamnya, jadi tidak perlu pengecekan level terpisah lagi
  // untuk kolom itu; seluruh panel ini memang sudah dikunci di sini.
  if (!isAdministrator()) {
    const p = document.createElement("p");
    p.className = "media-empty";
    p.textContent = "Menu ini hanya untuk administrator.";
    container.appendChild(p);
    return;
  }
  if (!Sync.enabled()) {
    const p = document.createElement("p");
    p.className = "media-empty";
    p.textContent = "Sinkronisasi (Apps Script) belum dikonfigurasi, jadi log belum bisa diambil.";
    container.appendChild(p);
    return;
  }

  if (daysOverride !== undefined) _logPanelState.days = daysOverride;

  const controls = document.createElement("div");
  controls.className = "log-controls";
  controls.innerHTML = `
    <label>Rentang:
      <select id="logDaysSelect">
        <option value="1">Hari ini</option>
        <option value="7">7 hari terakhir</option>
        <option value="30">30 hari terakhir</option>
        <option value="90">90 hari terakhir</option>
        <option value="0">Semua</option>
      </select>
    </label>
    <label>Pengguna: <input type="text" id="logUserFilter" placeholder="mis. budi" /></label>
    <label>Cari menu/kata: <input type="text" id="logTextFilter" placeholder="mis. Kejadian, Pengumuman" /></label>
    <label>Cari waktu: <input type="text" id="logTimeFilter" placeholder="mis. 14/08/2026 atau 09:" /></label>
    <button id="logApplyBtn" class="chip-btn primary" type="button">Terapkan</button>
    <button id="logSaveBtn" class="chip-btn" type="button">💾 Simpan sebagai CSV</button>
  `;
  container.appendChild(controls);
  controls.querySelector("#logDaysSelect").value = _logPanelState.days;
  controls.querySelector("#logUserFilter").value = _logPanelState.userFilter;
  controls.querySelector("#logTextFilter").value = _logPanelState.textFilter;
  controls.querySelector("#logTimeFilter").value = _logPanelState.timeFilter;

  const tableWrap = document.createElement("div");
  tableWrap.className = "log-table-wrap";
  tableWrap.innerHTML = `<p class="media-empty">Memuat log…</p>`;
  container.appendChild(tableWrap);

  controls.querySelector("#logApplyBtn").addEventListener("click", () => {
    _logPanelState.userFilter = controls.querySelector("#logUserFilter").value.trim().toLowerCase();
    _logPanelState.textFilter = controls.querySelector("#logTextFilter").value.trim().toLowerCase();
    _logPanelState.timeFilter = controls.querySelector("#logTimeFilter").value.trim().toLowerCase();
    loadAndRenderLogPanel(controls.querySelector("#logDaysSelect").value);
  });
  controls.querySelector("#logSaveBtn").addEventListener("click", () => saveLogAsCsv(_logPanelState.rows));

  const daysNum = Number(_logPanelState.days) || 0;
  const logs = await Sync.pullLogs(currentUser, daysNum); // sudah terurut TERBARU DULU dari server (lihat readLogs_ di Code.gs)
  let filtered = logs;
  if (_logPanelState.userFilter) {
    filtered = filtered.filter((l) => (l.username || "").toLowerCase().indexOf(_logPanelState.userFilter) !== -1);
  }
  if (_logPanelState.textFilter) {
    filtered = filtered.filter((l) =>
      (String(l.menu || "") + " " + String(l.search || "")).toLowerCase().indexOf(_logPanelState.textFilter) !== -1
    );
  }
  if (_logPanelState.timeFilter) {
    filtered = filtered.filter((l) =>
      (String(l.date || "") + " " + String(l.time || "")).toLowerCase().indexOf(_logPanelState.timeFilter) !== -1
    );
  }
  _logPanelState.rows = filtered;

  renderLogTable(tableWrap);
}

// Menggambar ULANG tabel log dari _logPanelState.rows (yang sudah difilter),
// diurutkan sesuai _logPanelState.sortField/sortDir -- dipanggil ulang saat
// header kolom diklik (TANPA perlu memanggil server lagi, cukup urut ulang
// di browser supaya terasa instan).
function renderLogTable(tableWrap) {
  const filtered = _logPanelState.rows;
  tableWrap.innerHTML = "";
  const count = document.createElement("p");
  count.className = "log-count";
  count.textContent = `${filtered.length.toLocaleString("id-ID")} baris log ditemukan (jumlah persis sesuai filter di atas).`;
  tableWrap.appendChild(count);

  if (!filtered.length) {
    const p = document.createElement("p");
    p.className = "media-empty";
    p.textContent = "Tidak ada log yang cocok.";
    tableWrap.appendChild(p);
    return;
  }

  const sorted = _sortLogRows_(filtered, _logPanelState.sortField, _logPanelState.sortDir);
  const shown = sorted.slice(0, 500);

  const table = document.createElement("table");
  table.className = "log-table";
  const theadHtml =
    "<thead><tr>" +
    LOG_TABLE_COLUMNS.map((c) => {
      const isActive = c.field === _logPanelState.sortField;
      const arrow = isActive ? (_logPanelState.sortDir === "asc" ? " ▲" : " ▼") : "";
      return `<th class="log-sortable-th${isActive ? " is-sorted" : ""}" data-field="${c.field}">${escapeHtml(c.label)}${arrow}</th>`;
    }).join("") +
    "</tr></thead>";
  table.innerHTML =
    theadHtml +
    "<tbody>" +
    shown.map((l) => `
      <tr>
        <td>${escapeHtml(cleanLogDateTimeStr(l.date))}</td>
        <td>${escapeHtml(cleanLogDateTimeStr(l.time))}</td>
        <td>${escapeHtml(l.username)}</td>
        <td>${escapeHtml(l.os)}</td>
        <td>${escapeHtml(l.ip)}</td>
        <td>${escapeHtml(l.city)}</td>
        <td>${escapeHtml(l.country)}</td>
        <td>${escapeHtml(l.menu)}</td>
        <td>${escapeHtml(l.search)}</td>
      </tr>`).join("") +
    "</tbody>";
  tableWrap.appendChild(table);

  // Klik header kolom -> urutkan berdasar kolom itu (klik lagi kolom yang
  // sama untuk membalik arah naik/turun), lalu gambar ulang tabelnya saja.
  table.querySelectorAll(".log-sortable-th").forEach((th) => {
    th.addEventListener("click", () => {
      const field = th.getAttribute("data-field");
      if (_logPanelState.sortField === field) {
        _logPanelState.sortDir = _logPanelState.sortDir === "asc" ? "desc" : "asc";
      } else {
        _logPanelState.sortField = field;
        // Waktu: default TERBARU dulu (desc). Kolom teks lain: default A-Z (asc).
        _logPanelState.sortDir = field === "updatedAt" ? "desc" : "asc";
      }
      renderLogTable(tableWrap);
    });
  });

  if (filtered.length > shown.length) {
    const note = document.createElement("p");
    note.className = "media-empty";
    const sortedCol = LOG_TABLE_COLUMNS.find((c) => c.field === _logPanelState.sortField);
    note.textContent = `Menampilkan ${shown.length} baris (urutan "${sortedCol ? sortedCol.label : ""}") dari ${filtered.length}. Persempit dengan filter di atas, atau tekan "💾 Simpan sebagai CSV" untuk mendapat semuanya.`;
    tableWrap.appendChild(note);
  }
}

// ------------------------------------------------------------
// TAHAP 6 (ROADMAP-drive-sync.md) -- panel admin "📦 Pemakaian
// Penyimpanan Drive". Pola SAMA seperti showLogPanel()/
// loadAndRenderLogPanel() di atas (khusus administrator, div kosong
// diisi innerHTML), TAPI datanya diambil dari 1 permintaan saja
// (Sync.driveUsage(), lihat getDriveUsageReport_() di
// apps-script/Code.gs) -- tidak perlu filter/rentang tanggal seperti
// Log Aktivitas karena datanya memang cuma "kondisi SEKARANG", bukan
// riwayat dari waktu ke waktu.
function formatBytesHuman_(bytes) {
  const n = Number(bytes) || 0;
  if (n < 1024) return n + " B";
  if (n < 1024 * 1024) return (n / 1024).toFixed(1) + " KB";
  if (n < 1024 * 1024 * 1024) return (n / 1024 / 1024).toFixed(1) + " MB";
  return (n / 1024 / 1024 / 1024).toFixed(2) + " GB";
}

async function showDriveUsagePanel() {
  hideAllPanels();
  el("driveUsagePanel").hidden = false;
  logActivity("Pemakaian Drive (Admin)");
  await loadAndRenderDriveUsagePanel();
}

async function loadAndRenderDriveUsagePanel() {
  const container = el("driveUsagePanel");
  container.innerHTML = "";
  const title = document.createElement("h2");
  title.textContent = "📦 Pemakaian Penyimpanan Drive";
  container.appendChild(title);

  // Sama seperti loadAndRenderLogPanel() -- panel ini HANYA untuk
  // administrator, dikunci di sini juga (bukan cuma disembunyikan
  // tombolnya) supaya tidak bisa dibuka lewat cara lain.
  if (!isAdministrator()) {
    const p = document.createElement("p");
    p.className = "media-empty";
    p.textContent = "Menu ini hanya untuk administrator.";
    container.appendChild(p);
    return;
  }
  if (typeof Sync === "undefined" || !Sync.enabled()) {
    const p = document.createElement("p");
    p.className = "media-empty";
    p.textContent = "Sinkronisasi (Apps Script) belum dikonfigurasi, jadi pemakaian Drive belum bisa diambil.";
    container.appendChild(p);
    return;
  }

  const controls = document.createElement("div");
  controls.className = "log-controls";
  controls.innerHTML = `<button id="driveUsageRefreshBtn" class="chip-btn primary" type="button">🔄 Segarkan</button>`;
  container.appendChild(controls);
  controls.querySelector("#driveUsageRefreshBtn").addEventListener("click", () => loadAndRenderDriveUsagePanel());

  const bodyWrap = document.createElement("div");
  bodyWrap.className = "log-table-wrap";
  bodyWrap.innerHTML = `<p class="media-empty">Memuat data pemakaian Drive…</p>`;
  container.appendChild(bodyWrap);

  const report = await Sync.driveUsage(currentUser);
  bodyWrap.innerHTML = "";

  if (!report || !report.ok) {
    const p = document.createElement("p");
    p.className = "media-empty";
    const errTxt = String((report && report.error) || "tidak diketahui sebabnya.");
    const isPerm = /DriveApp|izin|permission|authorization/i.test(errTxt);
    p.textContent = isPerm
      ? "⚠️ Apps Script belum diberi izin mengakses Google Drive. Buka editor Apps Script → pilih fungsi getDriveRootFolder_ → tekan ▷ Run → klik Izinkan (Allow), lalu Deploy → Manage deployments → Edit → Versi baru → Deploy. Setelah itu tekan 🔄 Segarkan. (Detail teknis: " + errTxt + ")"
      : "Gagal mengambil data: " + errTxt;
    bodyWrap.appendChild(p);
    return;
  }

  const summary = document.createElement("p");
  summary.innerHTML = `Total <strong>${formatBytesHuman_(report.totalBytes)}</strong> dipakai oleh <strong>${report.totalFiles}</strong> berkas dari <strong>${report.userCount}</strong> akun.`;
  bodyWrap.appendChild(summary);

  if (report.truncated) {
    const warn = document.createElement("p");
    warn.className = "media-empty";
    warn.textContent = "⚠️ Terlalu banyak akun untuk dihitung semuanya sekaligus -- angka di atas belum mencakup SEMUA akun (lihat DRIVE_USAGE_MAX_FOLDERS_ di apps-script/Code.gs kalau perlu dinaikkan).";
    bodyWrap.appendChild(warn);
  }

  if (!report.perUser || !report.perUser.length) {
    const p = document.createElement("p");
    p.className = "media-empty";
    p.textContent = "Belum ada berkas media yang tersinkron ke Drive dari akun mana pun.";
    bodyWrap.appendChild(p);
    return;
  }

  const table = document.createElement("table");
  table.className = "log-table";
  const thead = document.createElement("thead");
  thead.innerHTML = "<tr><th>Akun</th><th>Jumlah berkas</th><th>Ukuran</th><th></th></tr>";
  table.appendChild(thead);
  const tbody = document.createElement("tbody");
  report.perUser.forEach((u) => {
    const tr = document.createElement("tr");
    const detailId = "driveUsageDetail_" + u.username.replace(/[^a-z0-9]/gi, "_");
    tr.innerHTML = `<td>${escapeHtml(u.username)}</td><td>${u.files}</td><td>${formatBytesHuman_(u.bytes)}</td><td><button type="button" class="chip-btn small" data-toggle="${detailId}">📄 Rincian</button></td>`;
    tbody.appendChild(tr);

    // BARU (27 Agu 2026) -- baris rincian per FILE (bisa dibuka/tutup),
    // tiap file punya tombol "🗑️" yang memakai alur PERSETUJUAN yang
    // sama seperti di panel "🖼️ Media Tersimpan" (lihat
    // requestDeleteMediaFromDrive()/getMediaFileUsers() di
    // js/collections.js) -- administrator TIDAK diistimewakan di sini:
    // kalau dia BUKAN pengunggah pertama file itu, permintaannya juga
    // cuma jadi PERMINTAAN TERTUNDA seperti pengguna biasa, sesuai
    // aturan yang diminta ("hanya pemilik mula-mula yang boleh
    // menyetujui").
    const detailTr = document.createElement("tr");
    detailTr.id = detailId;
    detailTr.hidden = true;
    const detailTd = document.createElement("td");
    detailTd.colSpan = 4;
    if (!u.fileList || !u.fileList.length) {
      detailTd.innerHTML = `<em>Tidak ada berkas.</em>`;
    } else {
      const list = document.createElement("ul");
      list.className = "drive-usage-file-list";
      u.fileList.forEach((f) => {
        const li = document.createElement("li");
        li.innerHTML = `<span>${escapeHtml(f.name)} <em>(${formatBytesHuman_(f.bytes)})</em></span> <button type="button" class="chip-btn small danger" data-del-file="${escapeHtml(f.fileId)}" data-del-name="${escapeHtml(f.name)}">🗑️ Hapus</button>`;
        list.appendChild(li);
      });
      detailTd.appendChild(list);
      if (u.filesTruncated) {
        const note = document.createElement("p");
        note.className = "media-empty";
        note.textContent = `Menampilkan ${u.fileList.length} dari ${u.files} berkas (dibatasi supaya laporan tidak terlalu besar).`;
        detailTd.appendChild(note);
      }
    }
    detailTr.appendChild(detailTd);
    tbody.appendChild(detailTr);

    tr.querySelector("[data-toggle]").addEventListener("click", () => {
      detailTr.hidden = !detailTr.hidden;
    });
    detailTr.querySelectorAll("[data-del-file]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const fileId = btn.getAttribute("data-del-file");
        const fileName = btn.getAttribute("data-del-name");
        btn.disabled = true;
        btn.textContent = "⏳ Memeriksa…";
        const info = (typeof getMediaFileUsers === "function") ? await getMediaFileUsers(fileId) : null;
        const others = ((info && info.users) || []).filter((x) => String(x.owner).toLowerCase() !== String(u.username).toLowerCase());
        let msg = `Hapus PERMANEN "${fileName}" (akun: ${u.username}) dari Drive?\n\nTindakan ini TIDAK BISA dibatalkan.`;
        if (others.length) msg += `\n\nBerkas ini juga dipakai oleh: ${others.map((x) => x.owner).join(", ")}.`;
        const originalOwner = info && info.originalOwner;
        const isOriginalOwner = !originalOwner || String(originalOwner).toLowerCase() === String(currentUser).toLowerCase();
        if (!isOriginalOwner) msg += `\n\nAnda (${currentUser}) BUKAN pengunggah pertama berkas ini (pengunggah pertama: ${originalOwner}) -- permintaan ini akan MENUNGGU PERSETUJUAN mereka dulu.`;
        if (!confirm(msg)) { btn.disabled = false; btn.textContent = "🗑️ Hapus"; return; }
        btn.textContent = "⏳ Mengirim…";
        const res = (typeof requestDeleteMediaFromDrive === "function") ? await requestDeleteMediaFromDrive(currentUser, fileId, fileName, "") : { ok: false, error: "Fungsi tidak tersedia." };
        if (!res || !res.ok) { alert("Gagal: " + ((res && res.error) || "Terjadi kesalahan.")); btn.disabled = false; btn.textContent = "🗑️ Hapus"; return; }
        if (res.deleted) alert(`"${fileName}" sudah dihapus permanen dari Drive.`);
        else if (res.pending) alert(`Permintaan dikirim ke pengunggah pertama (${res.originalOwner}) -- menunggu persetujuan.`);
        loadAndRenderDriveUsagePanel();
      });
    });
  });
  table.appendChild(tbody);
  bodyWrap.appendChild(table);
}

// ------------------------------------------------------------
// 8e) PANTAU PEMBACAAN (7 HARI) — untuk level administrator, penatua,
//     gembala distrik, gembala, pra gembala, inti (bukan Kaum Saleh).
//     Aturan bertingkat siapa-boleh-lihat-siapa memakai canViewLevel()
//     dari js/levels.js. "Sudah membaca" dihitung dari log yang menunya
//     diawali "Baca: " (dicatat tiap kali membuka satu pasal).
//
//     "Domba-domba pilihan": tiap pemantau (administrator/gembala dst.)
//     bisa memilih SEBAGIAN SAJA dari orang yang boleh ia pantau untuk
//     dijadikan daftar pendek yang lebih rapi (mis. gembala distrik yang
//     hanya mau fokus ke jemaat wilayahnya sendiri). Ini murni penyaring
//     TAMPILAN di atas hak akses yang sudah ada -- tidak pernah menambah
//     orang yang boleh dilihat di luar aturan canViewLevel().
// ------------------------------------------------------------
async function getMonitorableUsers() {
  const users = await LocalDB.getAllUsers();
  return users
    .filter((u) => u.username === currentUser || canViewLevel(currentUserLevels, u.levels))
    .sort((a, b) => (a.displayName || a.username).localeCompare(b.displayName || b.username, "id"));
}

// ------------------------------------------------------------
//  KUNCI TANGGAL KANONIS (dateKey) -- PERBAIKAN BUG "hasil pembacaan
//  tidak tampil di level atas".
//
//  Sebelumnya, hari dicocokkan dengan MEMBANDINGKAN TEKS hasil
//  `date.toLocaleDateString("id-ID")` antara log yang tersimpan (ditulis
//  dari HP/komputer orang yang membaca) dan tanggal yang dihitung ulang
//  di layar orang yang memantau. Masalahnya: format tanggal locale
//  "id-ID" TIDAK dijamin identik di semua browser/OS (mis. sebagian
//  Safari/iPhone bisa menulis "14/08/2026" sementara Chrome/Android
//  menulis "14/8/2026" -- beda satu karakter "0" saja sudah membuat
//  perbandingan teks gagal cocok), sehingga baris yang sebenarnya ADA
//  di data server jadi terlihat "belum membaca" (X) di panel pemantauan.
//
//  Perbaikannya: turunkan kunci tanggal SELALU dari `updatedAt` (jam
//  server, format ISO -- sudah pasti sama persis di semua perangkat),
//  lalu format ulang jadi "YYYY-MM-DD" dengan zona waktu TETAP
//  Asia/Jakarta (WIB) untuk SEMUA orang, siapa pun yang memantau atau
//  yang dipantau -- supaya satu hari kalender selalu berarti hari yang
//  sama untuk semua orang, tidak tergantung locale/zona waktu perangkat
//  masing-masing.
// ------------------------------------------------------------
function dateKeyFromDate(d) {
  try {
    // "en-CA" kebetulan format bawaannya persis YYYY-MM-DD -- dipakai
    // murni sebagai trik format, BUKAN berarti tanggalnya "orang Kanada".
    return new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Jakarta", year: "numeric", month: "2-digit", day: "2-digit",
    }).format(d);
  } catch (e) {
    // Fallback kalau timeZone Asia/Jakarta entah kenapa tidak didukung
    // (sangat jarang) -- lebih baik tetap jalan pakai waktu lokal
    // perangkat daripada gagal total.
    const y = d.getFullYear(), m = String(d.getMonth() + 1).padStart(2, "0"), dd = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${dd}`;
  }
}
function dateKeyFromLog(l) {
  const d = new Date(l.updatedAt);
  return isNaN(d.getTime()) ? null : dateKeyFromDate(d);
}
function dateKeyLabel(key) {
  // key = "YYYY-MM-DD" -> label ramah dibaca, mis. "Kam, 14 Agu"
  const [y, m, d] = key.split("-").map(Number);
  const dt = new Date(y, m - 1, d, 12); // jam 12 siang supaya aman dari pergeseran zona waktu lokal browser saat format label
  return dt.toLocaleDateString("id-ID", { weekday: "short", day: "2-digit", month: "short" });
}
// Menghasilkan 7 dateKey berturutan untuk satu jendela minggu, MUNDUR
// dari hari ini. weekOffset 0 = 7 hari terakhir (termasuk hari ini),
// weekOffset 1 = 7 hari sebelum itu, dst -- tidak terbatas ("unlimited"
// mundur ke belakang, sesuai permintaan tombol "berikutnya").
function monitorWindowDateKeys(weekOffset) {
  const todayKey = dateKeyFromDate(new Date());
  const [ty, tm, td] = todayKey.split("-").map(Number);
  const todayNoon = new Date(ty, tm - 1, td, 12);
  const keys = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(todayNoon);
    d.setDate(d.getDate() - (weekOffset * 7 + i));
    keys.push(dateKeyFromDate(d));
  }
  return keys; // urut dari HARI PALING BARU ke paling lama di jendela ini
}

function monitorPinsKey() {
  return "bible_app_monitor_pins_v1_" + (currentUser || "guest");
}
function loadMonitorPins() {
  try {
    return JSON.parse(localStorage.getItem(monitorPinsKey()) || "[]");
  } catch (e) {
    return [];
  }
}
function saveMonitorPins(usernames) {
  localStorage.setItem(monitorPinsKey(), JSON.stringify(usernames));
}

async function showMonitorPanel() {
  hideAllPanels();
  el("monitorPanel").hidden = false;
  logActivity("Pantau Pembacaan");
  await renderMonitorPanel();
}

// Format detik jadi teks ramah dibaca dalam JAM, MENIT, dan DETIK, mis.
// 3725 -> "1 jam 2 menit 5 detik", 125 -> "2 menit 5 detik", 40 -> "40
// detik". Dipakai untuk kolom "Total Waktu" (selisih jam akhir - jam awal
// baca pada hari itu) di panel Pantau Pembacaan.
function formatDurationSeconds(totalSec) {
  if (!totalSec || totalSec <= 0) return "-";
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = Math.round(totalSec % 60);
  if (h > 0) {
    return `${h} jam${m ? " " + m + " menit" : ""}${s ? " " + s + " detik" : ""}`;
  }
  if (m > 0) {
    return `${m} menit${s ? " " + s + " detik" : ""}`;
  }
  return `${s} detik`;
}

// Menyusun ringkasan pembacaan (per tanggal dalam jendela minggu yang
// diminta) dari daftar log mentah SATU orang. Dipakai baik oleh tabel
// Ringkasan (hanya butuh V/X) maupun tabel Detail (butuh jam+durasi juga).
function buildReadRowsForUser(logsForUser, dateKeys) {
  return dateKeys.map((key) => {
    const entries = logsForUser.filter((l) => dateKeyFromLog(l) === key);
    if (!entries.length) return { key, read: false, start: "-", end: "-", count: 0, durationSec: 0 };
    const times = entries
      .map((e) => new Date(e.updatedAt))
      .filter((d) => !isNaN(d.getTime()))
      .sort((a, b) => a - b);
    const fmt = (d) => d.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" });
    const durationSec = times.length > 1 ? (times[times.length - 1] - times[0]) / 1000 : 0;
    return {
      key,
      read: true,
      start: times.length ? fmt(times[0]) : "-",
      end: times.length ? fmt(times[times.length - 1]) : "-",
      count: entries.length,
      durationSec,
    };
  });
}

// Judul jendela minggu yang sedang ditampilkan, mis. "8 Agu - 14 Agu 2026".
function monitorWindowTitle(dateKeys) {
  // dateKeys[0] = paling baru, dateKeys[6] = paling lama di jendela ini.
  const oldest = dateKeys[dateKeys.length - 1];
  const newest = dateKeys[0];
  const label = (key) => {
    const [y, m, d] = key.split("-").map(Number);
    return new Date(y, m - 1, d, 12).toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "numeric" });
  };
  return `${label(oldest)} – ${label(newest)}`;
}

// state jendela minggu & mode tampilan diingat di luar fungsi supaya tetap
// sama selama panel dibuka-tutup/ganti orang (tidak balik ke minggu ini
// terus tiap kali ganti dropdown).
const _monitorState = { weekOffset: 0, view: "summary" };

async function showMonitorPanel() {
  hideAllPanels();
  el("monitorPanel").hidden = false;
  logActivity("Pantau Pembacaan");
  await renderMonitorPanel();
}

async function renderMonitorPanel(selectedUsername, showPinEditor) {
  const container = el("monitorPanel");
  container.innerHTML = "";
  const title = document.createElement("h2");
  title.textContent = "👀 Pantau Pembacaan Alkitab";
  container.appendChild(title);

  if (!hasAnyLevel()) {
    const p = document.createElement("p");
    p.className = "media-empty";
    p.textContent = "Menu ini hanya untuk level administrator/penatua/gembala distrik/gembala/pra gembala/inti.";
    container.appendChild(p);
    return;
  }
  if (!Sync.enabled()) {
    const p = document.createElement("p");
    p.className = "media-empty";
    p.textContent = "Sinkronisasi (Apps Script) belum dikonfigurasi, jadi data pembacaan belum bisa diambil.";
    container.appendChild(p);
    return;
  }

  const allUsers = await getMonitorableUsers();
  if (!allUsers.length) {
    const p = document.createElement("p");
    p.className = "media-empty";
    p.textContent = "Tidak ada pengguna yang bisa dipantau dari akun Anda.";
    container.appendChild(p);
    return;
  }

  const pins = loadMonitorPins().filter((u) => allUsers.some((au) => au.username === u));
  const pinEditorWrap = document.createElement("div");
  pinEditorWrap.className = "monitor-pin-editor";
  const pinToggleBtn = document.createElement("button");
  pinToggleBtn.className = "chip-btn small";
  pinToggleBtn.type = "button";
  pinToggleBtn.textContent = showPinEditor ? "✓ Selesai Memilih" : "⭐ Pilih Domba-domba yang Dipantau";
  pinToggleBtn.addEventListener("click", () => renderMonitorPanel(selectedUsername, !showPinEditor));
  container.appendChild(pinToggleBtn);

  if (showPinEditor) {
    pinEditorWrap.innerHTML = `<p class="media-empty">Centang siapa saja yang mau dijadikan daftar pendek pantauan Anda. Kosongkan semua centang untuk kembali menampilkan SEMUA orang yang boleh Anda pantau.</p>`;
    allUsers.forEach((u) => {
      if (u.username === currentUser) return;
      const row = document.createElement("label");
      row.className = "monitor-pin-row";
      const cb = document.createElement("input");
      cb.type = "checkbox";
      cb.checked = pins.includes(u.username);
      cb.addEventListener("change", () => {
        let next = loadMonitorPins();
        if (cb.checked) {
          if (!next.includes(u.username)) next.push(u.username);
        } else {
          next = next.filter((x) => x !== u.username);
        }
        saveMonitorPins(next);
      });
      const lvl = (u.levels && u.levels.length) ? u.levels.map(levelLabel).join(", ") : (CONFIG.NO_LEVEL_LABEL || "Kaum Saleh");
      row.appendChild(cb);
      row.appendChild(document.createTextNode(` ${u.displayName || u.username} — ${lvl}`));
      pinEditorWrap.appendChild(row);
    });
    container.appendChild(pinEditorWrap);
  }

  // Daftar "domba" yang ditampilkan: daftar pilihan (kalau ada isinya),
  // atau semua orang yang boleh dipantau kalau belum memilih.
  const users = pins.length ? allUsers.filter((u) => pins.includes(u.username) || u.username === currentUser) : allUsers;

  // ---------------- Tab Ringkasan / Detail ----------------
  const viewTabs = document.createElement("div");
  viewTabs.className = "monitor-view-tabs";
  const summaryTabBtn = document.createElement("button");
  summaryTabBtn.type = "button";
  summaryTabBtn.className = "chip-btn small" + (_monitorState.view === "summary" ? " active" : "");
  summaryTabBtn.textContent = "📋 Ringkasan (Semua Domba)";
  summaryTabBtn.addEventListener("click", () => { _monitorState.view = "summary"; renderMonitorPanel(selectedUsername, showPinEditor); });
  const detailTabBtn = document.createElement("button");
  detailTabBtn.type = "button";
  detailTabBtn.className = "chip-btn small" + (_monitorState.view === "detail" ? " active" : "");
  detailTabBtn.textContent = "🔍 Detail 1 Orang";
  detailTabBtn.addEventListener("click", () => { _monitorState.view = "detail"; renderMonitorPanel(selectedUsername, showPinEditor); });
  viewTabs.appendChild(summaryTabBtn);
  viewTabs.appendChild(detailTabBtn);
  container.appendChild(viewTabs);

  // ---------------- Navigasi jendela minggu (mundur/maju, tanpa batas) ----------------
  const dateKeys = monitorWindowDateKeys(_monitorState.weekOffset);
  const nav = document.createElement("div");
  nav.className = "monitor-week-nav";
  const prevBtn = document.createElement("button");
  prevBtn.type = "button";
  prevBtn.className = "chip-btn small";
  prevBtn.textContent = "◀ 7 Hari Sebelumnya";
  prevBtn.title = "Lihat 7 hari lebih lama lagi ke belakang";
  prevBtn.addEventListener("click", () => { _monitorState.weekOffset += 1; renderMonitorPanel(selectedUsername, showPinEditor); });
  const windowLabel = document.createElement("span");
  windowLabel.className = "monitor-week-label";
  windowLabel.textContent = monitorWindowTitle(dateKeys) + (_monitorState.weekOffset === 0 ? " (7 hari terakhir)" : "");
  const nextBtn = document.createElement("button");
  nextBtn.type = "button";
  nextBtn.className = "chip-btn small";
  nextBtn.textContent = "7 Hari Berikutnya ▶";
  nextBtn.title = "Lihat 7 hari lebih baru (menuju hari ini)";
  nextBtn.disabled = _monitorState.weekOffset === 0;
  nextBtn.addEventListener("click", () => { _monitorState.weekOffset = Math.max(0, _monitorState.weekOffset - 1); renderMonitorPanel(selectedUsername, showPinEditor); });
  nav.appendChild(prevBtn);
  nav.appendChild(windowLabel);
  nav.appendChild(nextBtn);
  if (_monitorState.weekOffset !== 0) {
    const todayBtn = document.createElement("button");
    todayBtn.type = "button";
    todayBtn.className = "chip-btn small";
    todayBtn.textContent = "⏱️ Kembali ke Hari Ini";
    todayBtn.addEventListener("click", () => { _monitorState.weekOffset = 0; renderMonitorPanel(selectedUsername, showPinEditor); });
    nav.appendChild(todayBtn);
  }
  container.appendChild(nav);

  const tableWrap = document.createElement("div");
  tableWrap.className = "monitor-table-wrap";
  tableWrap.innerHTML = `<p class="media-empty">Memuat…</p>`;
  container.appendChild(tableWrap);

  // Ambil buffer log secukupnya dari server sesuai seberapa jauh jendela
  // minggu yang sedang dilihat (bukan selalu 8 hari tetap seperti dulu --
  // supaya tombol "7 Hari Sebelumnya" bisa terus mundur "unlimited").
  const daysNeeded = (_monitorState.weekOffset + 1) * 7 + 2; // +2 hari buffer aman
  const logs = await Sync.pullLogs(currentUser, daysNeeded);
  const readLogsByUser = {};
  users.forEach((u) => {
    readLogsByUser[u.username] = logs.filter(
      (l) => (l.username || "").toLowerCase() === u.username && String(l.menu || "").indexOf("Baca: ") === 0
    );
  });

  tableWrap.innerHTML = "";

  if (_monitorState.view === "summary") {
    // ---------------- MODE RINGKASAN: semua domba x tanggal, 1 layar ----------------
    const info = document.createElement("p");
    info.className = "media-empty";
    info.textContent = pins.length
      ? `Menampilkan ${users.length} dari ${allUsers.length} yang boleh Anda pantau — daftar pendek Anda.`
      : `Menampilkan semua ${users.length} orang yang boleh Anda pantau.`;
    tableWrap.appendChild(info);

    const table = document.createElement("table");
    table.className = "monitor-table monitor-summary-table";
    // dateKeys sudah urut dari HARI INI (paling baru) -> mundur ke paling
    // lama (lihat monitorWindowDateKeys()). Dipakai APA ADANYA (TANPA
    // reverse()) di sini supaya kolom paling KIRI = hari ini, kolom paling
    // KANAN = 7 hari yang lalu, sesuai permintaan urutan tabel ringkasan.
    const headCells = dateKeys.map((key) => `<th>${escapeHtml(dateKeyLabel(key))}</th>`).join("");
    const bodyRows = users.map((u) => {
      const rows = buildReadRowsForUser(readLogsByUser[u.username] || [], dateKeys);
      const readCount = rows.filter((r) => r.read).length;
      const cells = rows.map((r) => `<td class="monitor-symbol ${r.read ? "monitor-cell-read" : "monitor-cell-unread"}">${r.read ? "V" : "X"}</td>`).join("");
      const lvl = (u.levels && u.levels.length) ? u.levels.map(levelLabel).join(", ") : (CONFIG.NO_LEVEL_LABEL || "Kaum Saleh");
      return `<tr data-username="${escapeHtml(u.username)}" class="monitor-summary-row" title="Klik untuk lihat detail ${escapeHtml(u.displayName || u.username)}">
        <td class="monitor-summary-name">${escapeHtml(u.displayName || u.username)}<span class="monitor-summary-level">${escapeHtml(lvl)}</span></td>
        ${cells}
        <td class="monitor-summary-count">${readCount}/7</td>
      </tr>`;
    }).join("");
    table.innerHTML =
      `<thead><tr><th>Nama Domba</th>${headCells}<th>Total</th></tr></thead><tbody>${bodyRows}</tbody>`;
    tableWrap.appendChild(table);

    table.querySelectorAll("tr[data-username]").forEach((row) => {
      row.addEventListener("click", () => {
        _monitorState.view = "detail";
        renderMonitorPanel(row.getAttribute("data-username"), showPinEditor);
      });
    });

    const note = document.createElement("p");
    note.className = "media-empty";
    note.textContent = `Klik salah satu baris nama untuk melihat detail pasal, jam awal/akhir, dan total waktu baca orang itu. Dihitung dari log "Baca: …" (minimal membuka 1 pasal pada hari itu).`;
    tableWrap.appendChild(note);
    return;
  }

  // ---------------- MODE DETAIL: 1 orang, lengkap dengan jam & durasi ----------------
  const target = (selectedUsername && users.some((u) => u.username === selectedUsername))
    ? selectedUsername
    : users[0].username;

  const controls = document.createElement("div");
  controls.className = "monitor-controls";
  const select = document.createElement("select");
  select.id = "monitorUserSelect";
  users.forEach((u) => {
    const opt = document.createElement("option");
    opt.value = u.username;
    const lvl = (u.levels && u.levels.length) ? u.levels.map(levelLabel).join(", ") : (CONFIG.NO_LEVEL_LABEL || "Kaum Saleh");
    opt.textContent = `${u.displayName || u.username} — ${lvl}`;
    select.appendChild(opt);
  });
  select.value = target;
  select.addEventListener("change", () => renderMonitorPanel(select.value, showPinEditor));
  const label = document.createElement("label");
  label.textContent = "Pantau: ";
  label.appendChild(select);
  controls.appendChild(label);
  if (pins.length) {
    const countNote = document.createElement("span");
    countNote.className = "monitor-pin-count";
    countNote.textContent = ` (menampilkan ${users.length} dari ${allUsers.length} yang boleh Anda pantau — daftar pendek Anda)`;
    controls.appendChild(countNote);
  }
  tableWrap.appendChild(controls);

  const targetUser = users.find((u) => u.username === target);
  const rows = buildReadRowsForUser(readLogsByUser[target] || [], dateKeys).map((r) => ({
    ...r,
    label: dateKeyLabel(r.key),
  }));
  const readCount = rows.filter((r) => r.read).length;

  const summary = document.createElement("p");
  summary.className = "monitor-summary";
  summary.textContent = `${targetUser ? (targetUser.displayName || targetUser.username) : target}: membaca ${readCount} dari 7 hari pada jendela ini.`;
  tableWrap.appendChild(summary);

  const table = document.createElement("table");
  table.className = "monitor-table";
  table.innerHTML =
    "<thead><tr><th>Tanggal</th><th>Baca?</th><th>Jam Awal</th><th>Jam Akhir</th><th>Jml Pasal</th><th>Total Waktu</th></tr></thead>" +
    "<tbody>" +
    rows.map((r) => `
      <tr class="${r.read ? "monitor-row-read" : "monitor-row-unread"}">
        <td>${escapeHtml(r.label)}</td>
        <td class="monitor-symbol">${r.read ? "V" : "X"}</td>
        <td>${escapeHtml(r.start)}</td>
        <td>${escapeHtml(r.end)}</td>
        <td>${r.count || ""}</td>
        <td>${escapeHtml(formatDurationSeconds(r.durationSec))}</td>
      </tr>`).join("") +
    "</tbody>";
  tableWrap.appendChild(table);

  const note = document.createElement("p");
  note.className = "media-empty";
  note.textContent = `Dihitung dari log "Baca: …" (minimal membuka 1 pasal pada hari itu). "Total Waktu" = selisih jam log TERAKHIR dikurangi jam log PERTAMA pada hari itu (perkiraan lama membaca, bukan pengukuran per detik yang presisi). Jam mengikuti waktu perangkat yang dipakai membaca, tanggal sudah dicocokkan pakai zona waktu tetap (WIB) supaya tidak meleset lintas perangkat.`;
  tableWrap.appendChild(note);
}

// ------------------------------------------------------------
// 9) TAMPILAN / PANEL
// ------------------------------------------------------------
function hideAllPanels() {
  // Lepas penanda "lagi di Kidung" (lihat showKidungPanel() di
  // js/kidung-ui.js) setiap kali pindah ke panel LAIN -- supaya kotak
  // "Cari Alkitab" di header balik muncul lagi di HP begitu keluar dari
  // Kidung, apa pun jalan keluarnya (tombol "📖 Alkitab", "← Kembali"
  // berkali-kali, atau buka menu lain langsung).
  document.body.classList.remove("kidung-active");
  if (typeof syncKidungHeaderToggle === "function") syncKidungHeaderToggle();
  if (typeof teardownKidungReaderKeyNav === "function") teardownKidungReaderKeyNav();
  el("chapterPicker").hidden = true;
  el("searchResults").hidden = true;
  el("reader").hidden = true;
  try { updateTTSFloat_(); } catch (e) { /* belum siap saat awal muat */ }
  el("emptyState").hidden = true;
  el("planPanel").hidden = true;
  if (el("announcementPanel")) el("announcementPanel").hidden = true;
  if (el("notesPanel")) el("notesPanel").hidden = true;
  if (el("collectionsPanel")) el("collectionsPanel").hidden = true;
  if (el("kidungPanel")) el("kidungPanel").hidden = true;
  if (el("lifeStudyPanel")) el("lifeStudyPanel").hidden = true;
  if (el("logPanel")) el("logPanel").hidden = true;
  if (el("driveUsagePanel")) el("driveUsagePanel").hidden = true;
  if (el("monitorPanel")) el("monitorPanel").hidden = true;
  if (el("curhatPanel")) el("curhatPanel").hidden = true;
  if (el("gembalaanPanel")) el("gembalaanPanel").hidden = true; // book264
  if (el("aiChatPanel")) el("aiChatPanel").hidden = true;
  if (el("langCheckPanel")) el("langCheckPanel").hidden = true;
  if (el("kidungVerseRefPanel")) el("kidungVerseRefPanel").hidden = true;
  if (el("bookInfoPanel")) el("bookInfoPanel").hidden = true;
  if (el("allPokokPanel")) el("allPokokPanel").hidden = true;
  if (el("allMapsPanel")) el("allMapsPanel").hidden = true;
  if (el("allMediaPanel")) el("allMediaPanel").hidden = true;
  // BARU (21 Sep 2026) -- panel Penanda Saya & Riwayat Edit Ayat (dibuat dinamis)
  if (el("annoPanel")) el("annoPanel").hidden = true;
  if (el("khiPanel")) el("khiPanel").hidden = true; // book230 -- halaman baca Kata-kata Hari Ini (js/khi.js)
  if (el("bibleEditPanel")) el("bibleEditPanel").hidden = true;
  if (el("revisiPanel")) el("revisiPanel").hidden = true;
}
function showEmptyState() {
  hideAllPanels();
  el("emptyState").querySelector("p").textContent = "Pilih kitab di sebelah kiri, atau cari ayat / kata di atas.";
  el("emptyState").hidden = false;
}

// ------------------------------------------------------------
// 10) KONTROL LEBAR TAMPILAN (HP / Tablet / Komputer / Penuh / bebas)
// ------------------------------------------------------------
const WIDTH_PRESETS = { mobile: "420px", tablet: "720px", desktop: "1100px", full: "100%" };

function applyWidth(value) {
  // value bisa angka piksel dari slider, atau string CSS dari tombol preset
  // (termasuk "100%" untuk tombol ↔️ Penuh — benar-benar selebar layar,
  // bukan dibatasi angka piksel tetap seperti sebelumnya).
  const cssValue = /^\d+$/.test(String(value)) ? value + "px" : String(value);
  el("contentInner").style.setProperty("--content-width", cssValue);
  localStorage.setItem("bible_app_width", cssValue);
  if (/^\d+px$/.test(cssValue)) el("widthSlider").value = parseInt(cssValue, 10);
  document.querySelectorAll(".width-btn").forEach((b) => {
    b.classList.toggle("active", WIDTH_PRESETS[b.dataset.width] === cssValue);
  });
}

function initWidthControl() {
  const saved = localStorage.getItem("bible_app_width") || WIDTH_PRESETS.tablet;
  applyWidth(saved);

  document.querySelectorAll(".width-btn").forEach((btn) => {
    btn.addEventListener("click", () => applyWidth(WIDTH_PRESETS[btn.dataset.width]));
  });
  el("widthSlider").addEventListener("input", (e) => applyWidth(e.target.value));
}

// ------------------------------------------------------------
// 11) UKURAN HURUF AYAT (tombol A- / A+)
// ------------------------------------------------------------
function applyFontSize(px) {
  const clamped = Math.max(CONFIG.FONT_SIZE_MIN, Math.min(CONFIG.FONT_SIZE_MAX, px));
  document.documentElement.style.setProperty("--verse-font-size", clamped + "px");
  localStorage.setItem(CONFIG.FONT_SIZE_STORAGE_KEY, clamped);
  return clamped;
}

function initFontSizeControl() {
  const saved = parseInt(localStorage.getItem(CONFIG.FONT_SIZE_STORAGE_KEY), 10) || CONFIG.FONT_SIZE_DEFAULT;
  applyFontSize(saved);

  el("fontIncrease").addEventListener("click", () => {
    const current = parseInt(localStorage.getItem(CONFIG.FONT_SIZE_STORAGE_KEY), 10) || CONFIG.FONT_SIZE_DEFAULT;
    applyFontSize(current + CONFIG.FONT_SIZE_STEP);
  });
  el("fontDecrease").addEventListener("click", () => {
    const current = parseInt(localStorage.getItem(CONFIG.FONT_SIZE_STORAGE_KEY), 10) || CONFIG.FONT_SIZE_DEFAULT;
    applyFontSize(current - CONFIG.FONT_SIZE_STEP);
  });

  // Tombol A-/A+ di panel hasil pencarian (lihat .search-font-size-control
  // di css/style.css) -- sama persis fungsinya dengan yang di header,
  // supaya besar/kecil huruf tetap satu pengaturan yang sama di mana pun
  // dipakai, hanya saja yang ini tetap kelihatan di HP saat sedang mencari.
  if (el("searchFontIncrease")) {
    el("searchFontIncrease").addEventListener("click", () => {
      const current = parseInt(localStorage.getItem(CONFIG.FONT_SIZE_STORAGE_KEY), 10) || CONFIG.FONT_SIZE_DEFAULT;
      applyFontSize(current + CONFIG.FONT_SIZE_STEP);
    });
  }
  if (el("searchFontDecrease")) {
    el("searchFontDecrease").addEventListener("click", () => {
      const current = parseInt(localStorage.getItem(CONFIG.FONT_SIZE_STORAGE_KEY), 10) || CONFIG.FONT_SIZE_DEFAULT;
      applyFontSize(current - CONFIG.FONT_SIZE_STEP);
    });
  }

  // DIHAPUS (8 Sep 2026, permintaan operator) -- tombol A-/A+ jalan-
  // pintas kedua di toolbar bawah pasal (#readerNavBottomWrap) sudah
  // dilepas dari index.html (kebanyakan tombol A-/A+ bikin bingung mau
  // pakai yang mana) -- blok listener readerBottomFontIncrease/Decrease
  // yang dulu di sini ikut dihapus. Pengaturan ukuran huruf itu sendiri
  // TIDAK hilang, tombolnya di header atas (#fontIncrease/#fontDecrease
  // di atas) tetap jalan seperti biasa & SEKARANG memang benar-benar
  // mengubah ukuran teks ayat di 1/2/3-kolom (lihat perbaikan
  // `.verse-text-wrap` di css/style.css).
}

// BARU (8 Sep 2026, permintaan operator) -- pasang tombol buka/tutup
// toolbar bawah pasal (#readerNavBottomWrap, lihat index.html), pola
// SAMA seperti garis tipis+panah "v"/"^" di layar Kidung
// (buildKidungToolbar()) & 3-kolom Sync/Kumpulan Ayat
// (buildCollapsibleToolbar()) -- bedanya elemen ini STATIS (sudah ada
// di index.html, bukan dibangun ulang tiap ganti pasal), jadi cukup
// SEKALI dipasang di sini saat aplikasi mulai (dipanggil dari initApp(),
// dekat initFontSizeControl()/initFullscreenControl()), bukan tiap
// renderChapter(). Mulai TERLIPAT (cuma garis tipis) supaya area baca
// pasal langsung lega/"fullscreen" begitu dibuka, operator tinggal tekan
// garis itu kalau perlu pindah pasal atau ubah ukuran huruf.
function initReaderBottomToolbar() {
  const wrap = el("readerNavBottomWrap");
  const toggleBtn = el("readerNavBottomToggle");
  if (!wrap || !toggleBtn) return;
  toggleBtn.addEventListener("click", () => {
    const collapsed = wrap.classList.toggle("collapsed");
    toggleBtn.querySelector(".collapsible-toolbar-toggle-arrow").textContent = collapsed ? "^" : "v";
  });
}

// ------------------------------------------------------------
// 11b) TEMA TAMPILAN (10 pilihan, lewat menu ⋮ → Tema)
// ------------------------------------------------------------
const THEME_STORAGE_KEY = "bible_app_theme_v1";
const THEMES = [
  { id: 1, name: "Manuskrip (bawaan)", swatch: "#F7F2E7", ink: "#2B2118" },
  { id: 2, name: "Terang Klasik", swatch: "#FFFFFF", ink: "#1A1A1A" },
  { id: 3, name: "Malam Gelap", swatch: "#14161A", ink: "#EDEDEF" },
  { id: 4, name: "Sepia Hangat", swatch: "#F4ECD8", ink: "#3A2E1F" },
  { id: 5, name: "Hitam Pekat", swatch: "#000000", ink: "#F2F2F2" },
  { id: 6, name: "Hijau Zaitun", swatch: "#F3F5EC", ink: "#26301F" },
  { id: 7, name: "Biru Malam", swatch: "#0F1B2D", ink: "#E7EEF7" },
  { id: 8, name: "Merah Marun", swatch: "#FBF3F1", ink: "#2E1512" },
  { id: 9, name: "Abu-abu Lembut", swatch: "#EDEEF0", ink: "#24262B" },
  { id: 10, name: "Ungu Senja", swatch: "#17131F", ink: "#EDE7F5" },
  { id: 11, name: "Putih - Biru", swatch: "#FFFFFF", ink: "#1846C4" },
  { id: 12, name: "Hitam - Kuning", swatch: "#000000", ink: "#FFE55A" },
  { id: 13, name: "Pink Pastel", swatch: "#FFEAF3", ink: "#A3225F" },
  { id: 14, name: "Biru Pastel Muda", swatch: "#DCEBFF", ink: "#1F3E7A" },
  { id: 15, name: "Merah Tua", swatch: "#6E1414", ink: "#FFFFFF" },
  { id: 16, name: "Hijau Tua Pastel", swatch: "#1F3A28", ink: "#FFE98A" },
  { id: 17, name: "Kuning - Oranye Pastel", swatch: "#FFF3B0", ink: "#C6712B" },
  // BARU -- sesuai contoh tampilan Layar Proyeksi (slide K169 dsb):
  // latar biru navy pekat, tulisan PUTIH murni (beda dari tema 7 "Biru
  // Malam" yang inknya off-white #E7EEF7 -- ini sengaja #FFFFFF supaya
  // persis meniru contoh). Warna sama dengan tema "biru" bawaan Studio
  // Presentasi Layar 2 (lihat THEMES di js/presentation-studio.js) biar
  // konsisten dipakai dengan/tanpa monitor kedua. Baris "Koor:" TIDAK
  // perlu diatur di sini -- sudah otomatis kuning (#ffd84a) di tema
  // apa pun, lihat .collection-fs-koor & .kidung-koor-line di css/style.css.
  { id: 18, name: "Biru Navy - Putih (Layar Proyeksi)", swatch: "#0B1730", ink: "#FFFFFF" },
];

function applyTheme(id) {
  // PENTING: class tema dipasang di <html> (document.documentElement),
  // BUKAN di <body>. Variabel CSS (--paper, --ink, dst.) cuma mengalir
  // ke bawah lewat DOM, jadi kalau class cuma di <body>, elemen <html>
  // tetap memakai warna tema lama -- itulah sebabnya dulu cuma
  // "separuh layar bagian atas" yang kelihatan berubah warna, terutama
  // di komputer/layar lebar. Dipasang di <html> supaya seluruh layar
  // (termasuk area di luar kotak <body>) ikut berubah.
  const root = document.documentElement;
  for (let i = 2; i <= 18; i++) root.classList.remove("theme-" + i);
  if (id && id !== 1) root.classList.add("theme-" + id);
  localStorage.setItem(THEME_STORAGE_KEY, id);
  document.querySelectorAll("#themePicker .theme-swatch").forEach((btn) => {
    btn.classList.toggle("active", parseInt(btn.dataset.theme, 10) === id);
  });
}

function initThemeControl() {
  const picker = el("themePicker");
  if (!picker) return;
  picker.innerHTML = "";
  THEMES.forEach((t) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "theme-swatch";
    btn.dataset.theme = t.id;
    btn.title = t.name;
    btn.setAttribute("aria-label", "Tema " + t.name);
    btn.style.background = t.swatch;
    btn.style.color = t.ink;
    btn.addEventListener("click", () => applyTheme(t.id));
    picker.appendChild(btn);
  });
  const saved = parseInt(localStorage.getItem(THEME_STORAGE_KEY), 10) || 1;
  applyTheme(saved);
}

// ------------------------------------------------------------
// 11c) JENIS HURUF (Roboto / tebal ala Arial Black / Comic Sans anak-anak)
//     — mengubah --font-body (dipakai teks ayat) & --font-ui di seluruh
//     app, tersimpan per perangkat lewat localStorage.
// ------------------------------------------------------------
const FONT_FAMILY_STORAGE_KEY = "bible_app_font_family_v1";
const FONT_FAMILIES = [
  { id: "default", name: "Bawaan (Literata)", body: '"Literata", Georgia, serif', ui: '"Inter", -apple-system, BlinkMacSystemFont, sans-serif', weight: "400" },
  { id: "roboto", name: "Roboto", body: '"Roboto", Arial, sans-serif', ui: '"Roboto", Arial, sans-serif', weight: "400" },
  { id: "tebal", name: "Tebal (ala Arial Black)", body: '"Arial Black", "Arial Bold", Arial, sans-serif', ui: '"Arial Black", "Arial Bold", Arial, sans-serif', weight: "900" },
  { id: "comic", name: "Comic Sans (huruf lucu anak-anak)", body: '"Comic Sans MS", "Comic Neue", cursive', ui: '"Comic Sans MS", "Comic Neue", cursive', weight: "400" },
];

function applyFontFamily(id) {
  const f = FONT_FAMILIES.find((x) => x.id === id) || FONT_FAMILIES[0];
  document.documentElement.style.setProperty("--font-body", f.body);
  document.documentElement.style.setProperty("--font-ui", f.ui);
  document.documentElement.style.setProperty("--font-body-weight", f.weight);
  localStorage.setItem(FONT_FAMILY_STORAGE_KEY, f.id);
  document.querySelectorAll("#fontFamilyPicker .font-family-option").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.font === f.id);
  });
}

function initFontFamilyControl() {
  const picker = el("fontFamilyPicker");
  if (!picker) return;
  picker.innerHTML = "";
  FONT_FAMILIES.forEach((f) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "font-family-option";
    btn.dataset.font = f.id;
    btn.style.fontFamily = f.body;
    btn.textContent = "Aa — " + f.name;
    btn.addEventListener("click", () => applyFontFamily(f.id));
    picker.appendChild(btn);
  });
  const saved = localStorage.getItem(FONT_FAMILY_STORAGE_KEY) || "default";
  applyFontFamily(saved);
}

// ------------------------------------------------------------
// 11c-2) JENIS HURUF KHUSUS CATATAN (Note) -- SEBELUMNYA font catatan
// tidak konsisten: catatan dari Sheet Alkitab (📝 Catatan pada ayat ini)
// ikut warisan font UI (--font-ui, Inter/sans) karena tidak diatur
// sendiri, sedangkan kotak catatan pribadi (🖊️) memakai font baca
// (--font-body, Literata/serif) -- dua tampilan beda dalam SATU panel
// yang sama. Sekarang KEDUANYA diseragamkan lewat SATU variabel CSS
// khusus (--font-note, lihat css/style.css: .note-modal-admin-text &
// .inline-note-textarea), dan jenis hurufnya bisa dipilih sendiri
// (terpisah dari jenis huruf ayat) lewat menu ⋮ -> "📝 Jenis huruf
// Catatan (Note)". Daftar pilihannya sama persis dengan FONT_FAMILIES di
// atas supaya konsisten, tapi tersimpan di localStorage TERPISAH
// (NOTE_FONT_FAMILY_STORAGE_KEY) -- jadi jenis huruf ayat & jenis huruf
// catatan bisa diatur beda-beda sesuai selera.
// ------------------------------------------------------------
const NOTE_FONT_FAMILY_STORAGE_KEY = "bible_app_note_font_family_v1";

function applyNoteFontFamily(id) {
  const f = FONT_FAMILIES.find((x) => x.id === id) || FONT_FAMILIES[0];
  document.documentElement.style.setProperty("--font-note", f.body);
  localStorage.setItem(NOTE_FONT_FAMILY_STORAGE_KEY, f.id);
  document.querySelectorAll("#noteFontFamilyPicker .font-family-option").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.font === f.id);
  });
}

function initNoteFontFamilyControl() {
  const picker = el("noteFontFamilyPicker");
  if (!picker) return;
  picker.innerHTML = "";
  FONT_FAMILIES.forEach((f) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "font-family-option";
    btn.dataset.font = f.id;
    btn.style.fontFamily = f.body;
    btn.textContent = "Aa — " + f.name;
    btn.addEventListener("click", () => applyNoteFontFamily(f.id));
    picker.appendChild(btn);
  });
  const saved = localStorage.getItem(NOTE_FONT_FAMILY_STORAGE_KEY) || "default";
  applyNoteFontFamily(saved);
}

// ------------------------------------------------------------
// 12) LAYAR PENUH (Fullscreen API)
// ------------------------------------------------------------
// book167 (16 Okt 2026) -- MODE BACA PENUH di HP. Tombol ⛶ sekarang: (1) Fullscreen API seperti biasa, DAN
// (2) body.reader-clean -> header (menu, cari, A+/A-, tema, dst) dan toolbar bawah Kidung/Alkitab disembunyikan,
// pemutar lagu mini ikut disembunyikan, sehingga teks kidung/ayat memenuhi 1 layar penuh tanpa terpotong.
// Memunculkan tombol-tombol lagi: ketuk 3x cepat di mana saja pada teks, ATAU ketuk 2x cepat di pinggir atas/bawah
// layar (body.reader-chrome-show). Ulangi untuk menyembunyikan lagi. Di iPhone (tanpa Fullscreen API) mode ini
// tetap jalan lewat CSS saja. Hanya aktif di HP/layar sempit/layar sentuh; di komputer ⛶ berperilaku seperti dulu.
function readerCleanEligible() {
  try { return !!(window.matchMedia && window.matchMedia("(max-width: 859px), (pointer: coarse)").matches); }
  catch (e) { return false; }
}
function isReaderClean() { return document.body.classList.contains("reader-clean"); }
function syncFullscreenBtn() {
  const btn = el("fullscreenToggle");
  if (!btn) return;
  const active = !!(document.fullscreenElement || document.webkitFullscreenElement) || isReaderClean();
  btn.classList.toggle("active", active);
  btn.textContent = active ? "⤢" : "⛶";
  btn.title = active ? "Keluar layar penuh" : "Layar penuh";
  btn.setAttribute("aria-label", btn.title);
}
function setReaderClean(on) {
  on = !!on;
  if (on === isReaderClean()) return;
  document.body.classList.toggle("reader-clean", on);
  if (!on) document.body.classList.remove("reader-chrome-show");
  syncFullscreenBtn();
  try { document.dispatchEvent(new CustomEvent("reader-clean-change", { detail: { on } })); } catch (e) { /* abaikan */ }
  recalcReaderPanesHeight();
  setTimeout(recalcReaderPanesHeight, 260);
}
function toggleReaderChrome() {
  if (!isReaderClean()) return;
  const show = !document.body.classList.contains("reader-chrome-show");
  document.body.classList.toggle("reader-chrome-show", show);
  recalcReaderPanesHeight(); // book170: kotak kolom penuh-layar bergeser turun di bawah header saat tombol muncul
  setTimeout(recalcReaderPanesHeight, 200);
  if (!show) { try { const a = document.activeElement; if (a && a.blur && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) a.blur(); } catch (e) { /* abaikan */ } }
}
function initReaderMultiTap() {
  let taps = [];
  let suppressUntil = 0;
  const TAP_WINDOW = 450, TAP_MOVE = 30;
  document.addEventListener("pointerup", (e) => {
    if (!isReaderClean()) return;
    if (e.pointerType === "mouse" && e.button !== 0) return;
    const t = e.target;
    // tombol/isian/tautan & header/toolbar sendiri tidak ikut dihitung (A+ ditekan 2x harus tetap A+ 2x).
    if (t && t.closest && t.closest("button, a, input, select, textarea, label, summary, [role='button'], .app-header, .kidung-toolbar, .collapsible-toolbar, .sidebar, .ml-player-overlay, .ml-player-pill")) { taps = []; return; }
    const now = Date.now();
    taps = taps.filter((p) => now - p.t < TAP_WINDOW && Math.hypot(p.x - e.clientX, p.y - e.clientY) < TAP_MOVE);
    taps.push({ t: now, x: e.clientX, y: e.clientY });
    const h = window.innerHeight || 800;
    const edge = e.clientY < h * 0.14 || e.clientY > h * 0.86;
    if (taps.length >= 3) {
      taps = [];
      suppressUntil = now + 400; // ketukan ke-3 tidak boleh ikut memilih ayat/membuka sesuatu
      toggleReaderChrome();
    } else if (taps.length === 2 && edge) {
      taps = [];
      toggleReaderChrome(); // 2 ketukan pada 1 ayat saling membatalkan, jadi aman
    }
  }, true);
  document.addEventListener("click", (e) => {
    if (Date.now() < suppressUntil) { suppressUntil = 0; e.stopPropagation(); e.preventDefault(); }
  }, true);
}

function initFullscreenControl() {
  const btn = el("fullscreenToggle");
  const requestFn = document.documentElement.requestFullscreen || document.documentElement.webkitRequestFullscreen;
  const exitFn = document.exitFullscreen || document.webkitExitFullscreen;
  initReaderMultiTap();

  if ((!requestFn || !exitFn) && !readerCleanEligible()) {
    btn.disabled = true;
    btn.title = "Layar penuh tidak didukung di browser ini";
    return;
  }

  // BARU (book199, laporan operator: layar HITAM ±3 dtk saat masuk layar penuh di HP). Dua hal:
  //  (1) UKUR: waktu klik -> layar penuh sistem aktif (sys) -> gambar pertama tampil (paint); disimpan di localStorage "reader_fs_last"
  //      dan, kalau total > 1,5 dtk, muncul petunjuk (maks 2x) -- supaya jelas apakah lambatnya di Android/Chrome (sys) atau di halaman (paint).
  //  (2) MODE CEPAT: localStorage "reader_fs_mode" = "css" (diatur dari tombol 📖 > "Layar penuh: ⚡ Cepat") -> ⛶ hanya menyalakan mode baca penuh
  //      (body.reader-clean, header & toolbar tersembunyi) SEGERA, TANPA Fullscreen API sistem -- tidak ada layar hitam peralihan.
  //      Hanya berlaku bila mode baca penuh tersedia (HP/layar sempit/sentuh); di komputer tetap layar penuh biasa.
  let fsT0 = 0;
  btn.addEventListener("click", () => {
    const inFs = !!(document.fullscreenElement || document.webkitFullscreenElement);
    if (!inFs && !isReaderClean()) {
      const cssOnly = (function () { try { return localStorage.getItem("reader_fs_mode") === "css" && readerCleanEligible(); } catch (e) { return false; } })();
      fsT0 = cssOnly ? 0 : performance.now();
      if (readerCleanEligible()) setReaderClean(true);
      if (requestFn && !cssOnly) {
        try { const p = requestFn.call(document.documentElement); if (p && p.catch) p.catch(() => {}); } catch (e) { /* mode CSS tetap jalan */ }
      }
    } else {
      setReaderClean(false);
      if (inFs && exitFn) exitFn.call(document);
    }
  });
  let ourFs = false; // layar penuh milik tombol ⛶ ini (bukan layar penuh pemutar video)
  const onFsChange = () => {
    const fsEl = document.fullscreenElement || document.webkitFullscreenElement;
    const active = !!fsEl;
    if (fsEl === document.documentElement) ourFs = true;
    if (active && fsT0) { // book199: ukur lama masuk layar penuh sistem (lihat catatan di atas)
      const t1 = performance.now(), t0 = fsT0; fsT0 = 0;
      requestAnimationFrame(() => requestAnimationFrame(() => {
        const sys = Math.round(t1 - t0), paint = Math.round(performance.now() - t1);
        try { localStorage.setItem("reader_fs_last", JSON.stringify({ sys, paint, at: Date.now() })); } catch (e) { /* abaikan */ }
        let n = 0; try { n = Number(localStorage.getItem("reader_fs_hint_n") || 0); } catch (e) { /* abaikan */ }
        if (sys + paint > 1500 && n < 2 && window.QuickJump && window.QuickJump.toast) {
          try { localStorage.setItem("reader_fs_hint_n", String(n + 1)); } catch (e) { /* abaikan */ }
          window.QuickJump.toast("⏱ Layar penuh sistem butuh " + ((sys + paint) / 1000).toFixed(1) + " dtk di perangkat ini (sistem " + (sys / 1000).toFixed(1) + " + gambar " + (paint / 1000).toFixed(1) + "). Ketuk 📖 lalu pilih \"Layar penuh: ⚡ Cepat\" untuk masuk instan tanpa layar hitam.", 9000);
        }
      }));
    }
    // keluar dari layar penuh (gestur sistem/Esc) -> mode baca penuh ikut berakhir
    if (!active && ourFs) { ourFs = false; setReaderClean(false); }
    syncFullscreenBtn();
    // PERBAIKAN (9 Sep 2026, sesi ke-9) -- lihat recalcReaderPanesHeight()
    // di bawah & catatan panjang --panes-height di css/style.css. Dipicu
    // di sini (bukan cuma lewat event resize) karena browser HP kadang
    // BELUM selesai menyesuaikan viewport tepat SAAT event fullscreenchange
    // menyala -- 2 percobaan (langsung + sesaat lagi) supaya keduanya tertangkap.
    recalcReaderPanesHeight();
    setTimeout(recalcReaderPanesHeight, 260);
  };
  document.addEventListener("fullscreenchange", onFsChange);
  document.addEventListener("webkitfullscreenchange", onFsChange);
}

// ------------------------------------------------------------
// BARU (9 Sep 2026, sesi ke-9, laporan operator: mode sync 2/3-kolom
// "kegeser ke atas" setelah gulir di mode fullscreen) -- lihat catatan
// panjang `--panes-height` di css/style.css (`.reader-columns.reader-
// columns-panes`) untuk AKAR MASALAHNYA (vh/dvh browser HP telat
// menghitung ulang tepat sesudah transisi Fullscreen API).
//
// Fungsi ini mengukur tinggi viewport SUNGGUHAN detik ini juga (lewat
// window.visualViewport kalau ada -- itu yang paling akurat mengikuti
// bar alamat HP naik-turun, fallback ke window.innerHeight kalau
// browser belum kenal visualViewport), lalu menghitung berapa px yang
// tersisa UNTUK kotak kolom (`.reader-columns.reader-columns-panes`)
// -- dari posisi Y kotak itu sendiri sampai bawah layar, dikurangi
// sedikit jarak aman (var(--panes-bottom-gap), 44px) supaya garis
// toolbar navigasi pasal yang collapsed (#readerNavBottomWrap) di
// bawahnya tidak ikut tertutup/terdesak. Hasilnya ditulis ke CSS custom
// property `--panes-height` (di <html>, jadi berlaku global) dalam
// satuan PX PASTI -- jauh lebih bisa diandalkan daripada vh/dvh yang
// terbukti telat di skenario ini.
//
// TIDAK melakukan apa pun (aman dipanggil kapan saja/berkali-kali)
// kalau elemen kolomnya sedang tidak ada di layar (mis. sedang di mode
// 1-kolom biasa, atau belum masuk halaman baca Alkitab sama sekali).
// ------------------------------------------------------------
function recalcReaderPanesHeight() {
  const panes = document.querySelector(".reader-columns.reader-columns-panes");
  if (!panes) return;
  const vpHeight = (window.visualViewport && window.visualViewport.height) || window.innerHeight;
  // PERBAIKAN (bug "kotak mengecil kalau sudah digulir ke bawah, tidak
  // pernah membesar lagi"): SEBELUMNYA dihitung dari
  // `panes.getBoundingClientRect().top` -- posisi kotak ITU SENDIRI di
  // layar saat fungsi ini dijalankan. Masalahnya fungsi ini cuma dipicu
  // oleh resize/orientationchange/fullscreenchange/visualViewport-
  // resize, BUKAN oleh gulir halaman biasa -- jadi kalau saat dipicu
  // (mis. baru masuk halaman baca, sebelum sempat digulir) posisi kotak
  // masih jauh di bawah (banyak konten di atasnya: kartu "Pokok Kitab",
  // dll.), angka `top` yang besar itu membuat `h` kecil, lalu "terkunci"
  // kecil begitu untuk seterusnya -- tidak pernah dihitung ulang cuma
  // karena user menggulir, walau kotaknya sekarang sudah ada tepat di
  // bawah header (sticky).
  //
  // PERBAIKI: pakai tinggi header (--header-h / .app-header, sudah
  // diukur & dijaga tetap akurat oleh updateHeaderHeightVar()) sebagai
  // acuan, BUKAN posisi kotak yang berubah-ubah tergantung sudah
  // digulir berapa jauh. Header-nya position:sticky;top:0, jadi
  // tingginya konstan di layar kapan pun -- hasilnya, tinggi kotak
  // SELALU = "sisa tinggi layar di bawah header", konsisten berapa pun
  // sudah digulir, tidak perlu event scroll tambahan.
  const header = document.querySelector(".app-header");
  let headerH = header ? header.offsetHeight : 0;
  // BARU (book170, 17 Okt 2026) -- MODE BACA PENUH di HP: kotak kolom dibuat position:fixed memenuhi layar
  // (lihat CSS "book170" di css/style.css). Header sudah disembunyikan (translateY) tapi offsetHeight-nya TETAP
  // terhitung -- itulah sebab kotak dulu tidak sampai ke tepi atas layar. Di mode ini: atas = 0 (atau setinggi
  // header kalau tombol lagi dimunculkan lewat ketuk 3x), bawah = setinggi toolbar navigasi pasal kalau sedang tampil.
  const clean = isReaderClean();
  if (clean) {
    const showChrome = document.body.classList.contains("reader-chrome-show");
    const topPx = showChrome ? headerH : 0;
    const nw = document.getElementById("readerNavBottomWrap");
    const botPx = (showChrome && nw && getComputedStyle(nw).display !== "none") ? nw.offsetHeight : 0;
    const hc = Math.round(vpHeight - topPx - botPx);
    document.documentElement.style.setProperty("--panes-top", topPx + "px");
    if (hc > 120) document.documentElement.style.setProperty("--panes-height", hc + "px");
    return;
  }
  document.documentElement.style.setProperty("--panes-top", "0px");
  // PERBAIKAN (laporan operator: "3-kolom cuma 80% tinggi layar, minta
  // sampai 100%") -- SEBELUMNYA `BOTTOM_GAP` angka tebakan tetap (44px)
  // yang mengasumsikan toolbar navigasi pasal (#readerNavBottomWrap)
  // SELALU makan ruang segitu, padahal toolbar itu HANYA "docked"
  // (position:fixed, nempel dasar layar) di layar SEMPIT (lihat @media
  // max-width:640px di css/style.css) -- di layar lebih lebar dia
  // normal ikut alur dokumen (TIDAK fixed), jadi sama sekali tidak
  // perlu ruang cadangan. Sekarang diukur LANGSUNG dari elemen
  // sungguhannya: kalau memang lagi fixed di dasar layar, cadangkan
  // persis setinggi dia (+ sedikit jarak aman) -- kalau tidak fixed,
  // cadangkan 0 supaya kotak kolom bisa turun sampai betul-betul dasar
  // layar (mendekati 100%).
  const navWrap = document.getElementById("readerNavBottomWrap");
  let bottomGap = 0;
  if (navWrap && getComputedStyle(navWrap).position === "fixed") {
    bottomGap = navWrap.offsetHeight + 6;
  }
  const h = Math.round(vpHeight - headerH - bottomGap);
  if (h > 160) { // jaga-jaga: kalau hasil hitungnya tidak masuk akal (mis. header belum sempat terukur), jangan dipaksakan -- biarkan fallback vh/dvh CSS yang berlaku
    document.documentElement.style.setProperty("--panes-height", h + "px");
  }
}
(function initReaderPanesHeightRecalc_() {
  let raf = null;
  const scheduleRecalc = () => {
    if (raf) return;
    raf = requestAnimationFrame(() => { raf = null; recalcReaderPanesHeight(); });
  };
  window.addEventListener("resize", scheduleRecalc);
  window.addEventListener("orientationchange", scheduleRecalc);
  if (window.visualViewport) {
    window.visualViewport.addEventListener("resize", scheduleRecalc);
    // "scroll" milik visualViewport (BUKAN window) menyala saat bar
    // alamat HP naik/turun akibat gulir, walau ukuran layar CSS-nya
    // sendiri tidak berubah -- persis momen "ditarik dari bawah sampai
    // ke atas" yang dilaporkan operator.
    window.visualViewport.addEventListener("scroll", scheduleRecalc);
  }
  document.addEventListener("webkitfullscreenchange", scheduleRecalc);
})();

// ------------------------------------------------------------
// 12b) WAKE LOCK — mencegah layar HP mati sendiri (yang otomatis
//     menghentikan suara: TTS Google Voice maupun audio/video MP3/MP4
//     sebaris) selama sedang memutar sesuatu. Dipakai bareng oleh TTS
//     (bagian 13 di bawah) dan pemutar media sebaris (js/media.js).
//     CATATAN JUJUR: Wake Lock API hanya menjaga LAYAR TETAP MENYALA
//     (tidak mengunci sendiri) selama tab ini aktif di depan -- ini
//     BUKAN solusi supaya suara tetap jalan kalau pengguna sendiri yang
//     menekan tombol kunci layar HP atau berpindah ke aplikasi lain;
//     itu tetap batasan sistem operasi HP yang tidak bisa dijamin penuh
//     dari sisi web biasa. Didukung sebagian besar Chrome/Android &
//     Safari/iOS versi baru; browser yang tidak mendukung akan otomatis
//     dilewati tanpa error.
// ------------------------------------------------------------
let activeWakeLock = null;
let wakeLockWantedCount = 0; // berapa pemutar (TTS/media) yang sedang minta layar tetap menyala

async function requestWakeLock() {
  wakeLockWantedCount++;
  if (activeWakeLock || !("wakeLock" in navigator)) return;
  try {
    activeWakeLock = await navigator.wakeLock.request("screen");
    activeWakeLock.addEventListener("release", () => { activeWakeLock = null; });
  } catch (e) {
    activeWakeLock = null; // ditolak (mis. tab tidak aktif di depan) -- diabaikan, pemutaran tetap jalan seperti biasa
  }
}

function releaseWakeLock() {
  wakeLockWantedCount = Math.max(0, wakeLockWantedCount - 1);
  if (wakeLockWantedCount === 0 && activeWakeLock) {
    activeWakeLock.release().catch(() => {});
    activeWakeLock = null;
  }
}

// Wake Lock otomatis dilepas browser saat tab disembunyikan (pindah app
// sebentar/layar dikunci) -- begitu tab terlihat lagi DAN masih ada yang
// minta (TTS/media sedang jalan), coba minta ulang otomatis.
if (typeof document !== "undefined") {
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible" && wakeLockWantedCount > 0 && !activeWakeLock) {
      navigator.wakeLock && navigator.wakeLock.request("screen")
        .then((wl) => { activeWakeLock = wl; wl.addEventListener("release", () => { activeWakeLock = null; }); })
        .catch(() => {});
    }
  });
}

// ------------------------------------------------------------
// 13) PEMBACAAN SUARA (Web Speech API — memakai suara Google
//     bawaan browser/Android bila tersedia). Tombol Play/Pause
//     membacakan pasal yang sedang terbuka, ayat demi ayat, sambil
//     menyorot ayat yang sedang dibacakan.
// ------------------------------------------------------------
let ttsPlaying = false;
let ttsRun = null, ttsRunSeq = 0;
const TTS_CAL_KEY = "bible_app_tts_cal_v1";
let ttsCal = {};
try { ttsCal = JSON.parse(localStorage.getItem(TTS_CAL_KEY) || "{}") || {}; } catch (e) { ttsCal = {}; }
let ttsSupported = typeof window !== "undefined" && "speechSynthesis" in window;

// Pengaturan suara pembacaan (bahasa, jenis suara, kecepatan) — tersimpan
// di localStorage supaya bertahan untuk kunjungan berikutnya.
const TTS_SETTINGS_KEY = "bible_app_tts_settings_v1";
function loadTTSSettings() {
  try {
    const raw = JSON.parse(localStorage.getItem(TTS_SETTINGS_KEY) || "{}");
    return {
      lang: raw.lang || CONFIG.TTS_LANG || "id-ID",
      gender: raw.gender || "any",
      rate: typeof raw.rate === "number" ? raw.rate : 1.0,
      readNotes: !!raw.readNotes,
      // "Rapikan artikulasi" -- membersihkan tanda kurung penanda footnote
      // (mis. "(a)") & merapikan referensi ayat gaya OSIS (mis. "Psa_74:16"
      // -> "Mazmur 74:16") supaya lebih enak didengar. Default AKTIF karena
      // tanpa ini pembacaan catatan kaki jadi aneh (huruf per huruf).
      parseArticulation: raw.parseArticulation === undefined ? true : !!raw.parseArticulation,
    };
  } catch (e) {
    return { lang: CONFIG.TTS_LANG || "id-ID", gender: "any", rate: 1.0, readNotes: false, parseArticulation: true };
  }
}
function saveTTSSettings(settings) {
  localStorage.setItem(TTS_SETTINGS_KEY, JSON.stringify(settings));
}
let ttsSettings = loadTTSSettings();

// Nama-nama suara yang umum dikenal sebagai wanita/pria pada mesin TTS
// bawaan Chrome/Android/Windows/macOS — dipakai sebagai penebak (heuristik)
// karena Web Speech API tidak selalu memberi info gender langsung.
const TTS_FEMALE_HINTS = /female|wanita|perempuan|zira|susan|samantha|siri|google.*(id|us|uk).*female|xiaoxiao|yaoyao|ting-ting|mei-jia|anna|amelie/i;
const TTS_MALE_HINTS = /male|pria|laki|david|fred|daniel|alex|yunjian|kangkang|arthur/i;

function initTTS() {
  if (!ttsSupported) {
    el("ttsToggle").disabled = true;
    el("ttsToggle").title = "Perangkat/browser ini tidak mendukung pembacaan suara";
    return;
  }
  wireTtsFollowGuard_();
  // beberapa browser memuat daftar suara secara asinkron
  window.speechSynthesis.onvoiceschanged = () => {};
  el("ttsToggle").addEventListener("click", toggleTTS);
  window.addEventListener("beforeunload", stopTTS);
  initTTSControls();
}

function initTTSControls() {
  const langSel = el("ttsLangSelect");
  const genderSel = el("ttsGenderSelect");
  const rateVal = el("ttsRateValue");
  if (!langSel || !genderSel || !rateVal) return;

  langSel.value = ttsSettings.lang;
  genderSel.value = ttsSettings.gender;
  rateVal.textContent = ttsSettings.rate.toFixed(1) + "x";

  langSel.addEventListener("change", () => {
    ttsSettings.lang = langSel.value;
    saveTTSSettings(ttsSettings);
    if (ttsPlaying) { stopTTS(); playTTS(); }
  });
  genderSel.addEventListener("change", () => {
    ttsSettings.gender = genderSel.value;
    saveTTSSettings(ttsSettings);
    if (ttsPlaying) { stopTTS(); playTTS(); }
  });
  el("ttsRateDown").addEventListener("click", () => {
    ttsSettings.rate = Math.max(0.5, Math.round((ttsSettings.rate - 0.1) * 10) / 10);
    rateVal.textContent = ttsSettings.rate.toFixed(1) + "x";
    saveTTSSettings(ttsSettings);
    if (ttsPlaying) { stopTTS(); playTTS(); }
  });
  el("ttsRateUp").addEventListener("click", () => {
    ttsSettings.rate = Math.min(2.0, Math.round((ttsSettings.rate + 0.1) * 10) / 10);
    rateVal.textContent = ttsSettings.rate.toFixed(1) + "x";
    saveTTSSettings(ttsSettings);
    if (ttsPlaying) { stopTTS(); playTTS(); }
  });

  const readNotesToggle = el("ttsReadNotesToggle");
  if (readNotesToggle) {
    readNotesToggle.checked = !!ttsSettings.readNotes;
    readNotesToggle.addEventListener("change", () => {
      ttsSettings.readNotes = readNotesToggle.checked;
      saveTTSSettings(ttsSettings);
      if (ttsPlaying) { stopTTS(); playTTS(); }
    });
  }

  const parseToggle = el("ttsParseArticulationToggle");
  if (parseToggle) {
    parseToggle.checked = !!ttsSettings.parseArticulation;
    parseToggle.addEventListener("change", () => {
      ttsSettings.parseArticulation = parseToggle.checked;
      saveTTSSettings(ttsSettings);
      if (ttsPlaying) { stopTTS(); playTTS(); }
    });
  }

  const recordBtn = el("ttsRecordBtn");
  if (recordBtn && !recordBtn.dataset.wired) {
    recordBtn.dataset.wired = "1";
    if (!("mediaDevices" in navigator) || !navigator.mediaDevices.getDisplayMedia || typeof MediaRecorder === "undefined") {
      recordBtn.disabled = true;
      recordBtn.title = "Rekam ke MP3 tidak didukung di perangkat/browser ini (coba Chrome di komputer)";
    } else {
      recordBtn.addEventListener("click", toggleTTSRecording);
    }
  }
}

function pickVoice() {
  const voices = window.speechSynthesis.getVoices();
  if (!voices.length) return null;
  const langPrefix = ttsSettings.lang.slice(0, 2).toLowerCase();
  const inLang = voices.filter(
    (v) => v.lang && v.lang.toLowerCase().startsWith(langPrefix)
  );
  const pool = inLang.length ? inLang : voices;

  if (ttsSettings.gender === "female") {
    const f = pool.find((v) => TTS_FEMALE_HINTS.test(v.name));
    if (f) return f;
  } else if (ttsSettings.gender === "male") {
    const m = pool.find((v) => TTS_MALE_HINTS.test(v.name));
    if (m) return m;
  }

  return (
    pool.find((v) => v.lang && v.lang.toLowerCase() === ttsSettings.lang.toLowerCase()) ||
    pool.find((v) => /google/i.test(v.name)) ||
    pool[0]
  );
}

// "Rapikan artikulasi" -- dipakai khusus untuk teks CATATAN KAKI (kolom
// Note) sebelum dibacakan TTS, supaya markup penanda footnote & referensi
// silang gaya OSIS tidak dibaca huruf per huruf / tanda baca per tanda
// baca. Contoh isi Note asli (setelah noteHtmlToPlainText membuang tag
// <p>/<br> dst): "(a)siang,  Psa_74:16; Jer_33:20 (b)jadilah,  Gen_1:8, …"
//   - "(a)" / "(b)" dst -> dibuang (cuma penanda huruf footnote, tidak
//     berarti apa-apa kalau dibaca "buka kurung a tutup kurung").
//   - "Psa_74:16" -> "Mazmur 74:16" (nama kitab Indonesia + tanpa garis
//     bawah), dicocokkan lewat OSIS_ABBR_INDEX di js/books.js.
//   - "Luk_3:23-28" (rentang ayat) -> "Lukas 3 ayat 23 sampai 28" --
//     SEBELUMNYA akhir rentang ("-28") tidak ditangkap regex-nya sama
//     sekali, jadi terbaca aneh apa adanya ("Lukas 3 ayat 23 -28").
function cleanArticulationForSpeech(text) {
  if (!text) return text;
  let out = text.replace(/\([a-zA-Z]{1,2}\)/g, " ");
  out = out.replace(/\b([1-3]?[A-Za-z]{2,4})_(\d+):(\d+)(?:-(\d+))?\b/g, (m, abbr, chapter, verseStart, verseEnd) => {
    const book = OSIS_ABBR_INDEX[abbr.toLowerCase()];
    const name = book ? book.name : abbr;
    return verseEnd
      ? `${name} ${chapter} ayat ${verseStart} sampai ${verseEnd}`
      : `${name} ${chapter} ayat ${verseStart}`;
  });
  return out.replace(/\s{2,}/g, " ").trim();
}

// ------------------------------------------------------------
// book172 (17 Okt 2026) -- LAYAR MENGIKUTI SUARA, TAPI TIDAK MENARIK PEMBACA.
// Masalah lama: (1) scrollIntoView(block:"center") hanya memusatkan SATU bahasa; di mode Nempel/Atas-bawah
// (3 bahasa menumpuk per ayat) bahasa ke-2/ke-3 terpotong di bawah layar, (2) angka batas 90/100px tidak
// memperhitungkan header & bilah navigasi yang menempel, (3) layar ditarik lagi tiap pindah ayat/kata walau
// pembaca sedang menggeser sendiri untuk membaca bahasa ke-3.
// Sekarang: seluruh kelompok bahasa 1 ayat dijaga tampil UTUH di area aman (di antara header & bilah bawah);
// kalau pembaca menyentuh/menggulir sendiri, layar TIDAK digeser otomatis selama TTS_FOLLOW_PAUSE_MS.
// ------------------------------------------------------------
const TTS_FOLLOW_PAUSE_MS = 6000;
let ttsUserTouchAt_ = 0, ttsUserTouching_ = false, ttsFollowWired_ = false, ttsTouchMoved_ = false;
// book180: dulu SETIAP ketukan/klik/tombol (termasuk ketukan ▶️ untuk mulai baca) dianggap "pembaca menggulir sendiri"
// dan menahan layar selama 15 detik -> ayat 4-5 hilang karena layar tidak ikut. Sekarang hanya GERAKAN gulir nyata
// (roda mouse, geser jari, tombol panah/PageUp/PageDown/Spasi) yang menahan, dan hanya 6 detik.
function wireTtsFollowGuard_() {
  if (ttsFollowWired_) return;
  ttsFollowWired_ = true;
  const mark = () => { ttsUserTouchAt_ = Date.now(); };
  const opt = { capture: true, passive: true };
  document.addEventListener("wheel", mark, opt);
  document.addEventListener("keydown", (e) => { if (/^(ArrowUp|ArrowDown|PageUp|PageDown|Home|End| )$/.test(e.key)) mark(); }, opt);
  document.addEventListener("touchstart", () => { ttsTouchMoved_ = false; }, opt);
  document.addEventListener("touchmove", () => { ttsTouchMoved_ = true; ttsUserTouching_ = true; mark(); }, opt);
  ["touchend", "touchcancel"].forEach((evt) => document.addEventListener(evt, () => { ttsUserTouching_ = false; if (ttsTouchMoved_) mark(); ttsTouchMoved_ = false; }, opt));
}
function ttsFollowBlocked_() { return ttsUserTouching_ || (Date.now() - ttsUserTouchAt_ < TTS_FOLLOW_PAUSE_MS); }

function ttsScrollParent_(node) {
  const list = ttsScrollers_(node);
  return list.length ? list[0] : null; // halaman (window)
}
// book179: SEMUA pembungkus yang benar-benar bisa menggulir, dari yang terdalam. Dulu hanya yang pertama dipakai;
// pembungkus ber-overflow-x:auto (mis. .reader-columns) otomatis ber-overflow-y:auto juga dan bisa terpilih
// padahal tidak menggulir -> layar tidak mengikuti suara (ayat 1-3 masih terlihat, ayat 4-5 hilang di bawah).
function ttsScrollers_(node) {
  const out = [];
  for (let p = node && node.parentElement; p && p !== document.body && p !== document.documentElement; p = p.parentElement) {
    const cs = getComputedStyle(p);
    if (/(auto|scroll)/.test(cs.overflowY) && p.scrollHeight > p.clientHeight + 2) out.push(p);
  }
  return out;
}
function ttsSafeArea_(container) {
  const H = window.innerHeight || 800;
  let top = 0, bottom = H;
  if (container) { const r = container.getBoundingClientRect(); top = Math.max(top, r.top); bottom = Math.min(bottom, r.bottom); }
  const visible = (n) => { if (!n) return null; const cs = getComputedStyle(n); if (cs.display === "none" || cs.visibility === "hidden") return null; const r = n.getBoundingClientRect(); return r.height > 0 ? r : null; };
  [document.querySelector(".app-header"), document.querySelector(".current-reading-indicator")].forEach((n) => {
    const r = visible(n);
    if (r && r.bottom > top && r.top < H * 0.45) top = Math.max(top, r.bottom); // menempel di atas (sticky)
  });
  const tb = visible(el("readerNavBottomWrap"));
  if (tb && tb.top > H * 0.5 && getComputedStyle(el("readerNavBottomWrap")).position === "fixed") bottom = Math.min(bottom, tb.top);
  return { top: top + 6, bottom: Math.max(top + 60, bottom - 6) };
}
function ttsScrollBy_(container, delta, node) {
  if (!delta || Math.abs(delta) < 2) return;
  const smooth = (box, top) => { try { box.scrollTo({ top, behavior: "smooth" }); } catch (e) { box.scrollTop = top; } };
  let rest = delta;
  // book179: bagikan gulir ke pembungkus yang MASIH punya sisa ruang gulir; sisanya diserahkan ke halaman (window).
  const boxes = node ? ttsScrollers_(node) : (container ? [container] : []);
  for (const b of boxes) {
    const max = Math.max(0, b.scrollHeight - b.clientHeight);
    const want = Math.min(max, Math.max(0, b.scrollTop + rest));
    const room = want - b.scrollTop;
    if (Math.abs(room) >= 2) { smooth(b, want); rest -= room; }
    if (Math.abs(rest) < 2) return;
  }
  try { window.scrollBy({ top: rest, behavior: "smooth" }); } catch (e) { window.scrollBy(0, rest); }
}
// Semua blok bahasa milik ayat yang sama (mode Nempel / Atas-bawah menumpuknya berurutan).
function ttsVerseGroup_(block) {
  const parent = block && block.parentElement;
  if (!parent || !parent.classList.contains("reader-columns-stacked") || !block.dataset || !block.dataset.verse) return [block];
  const vn = block.dataset.verse;
  const out = Array.from(parent.children).filter((ch) => ch.dataset && ch.dataset.verse === vn && (ch.classList.contains("verse-block") || ch.classList.contains("verse-ruby-block")));
  return out.length ? out : [block];
}
function ttsEnsureGroupVisible_(first, last) {
  if (!first || ttsFollowBlocked_()) return;
  const container = ttsScrollParent_(first);
  const area = ttsSafeArea_(container);
  const top = first.getBoundingClientRect().top, bottom = (last || first).getBoundingClientRect().bottom;
  const avail = area.bottom - area.top, h = bottom - top;
  let delta = 0;
  if (h <= avail) {
    if (top < area.top) delta = top - area.top;                 // ujung atas terpotong
    else if (bottom > area.bottom) delta = bottom - area.bottom; // bahasa paling bawah terpotong
  } else if (top < area.top || top > area.top + avail * 0.3) {
    delta = top - area.top; // terlalu tinggi untuk muat: sejajarkan bagian atas; sisanya diikuti per kata
  }
  ttsScrollBy_(container, delta, first);
}
function ttsEnsureWordVisible_(rect, node) {
  if (!rect || !rect.height || ttsFollowBlocked_()) return;
  const container = ttsScrollParent_(node);
  const area = ttsSafeArea_(container);
  if (rect.top >= area.top && rect.bottom <= area.bottom) return; // kata masih di area aman
  ttsScrollBy_(container, rect.top - (area.top + (area.bottom - area.top) * 0.3), node);
}

function setSpeakingHighlight(block) {
  document.querySelectorAll(".verse-block.speaking").forEach((b) => b.classList.remove("speaking"));
  if (block) {
    block.classList.add("speaking");
    const g = ttsVerseGroup_(block);
    ttsEnsureGroupVisible_(g[0], g[g.length - 1]);
  }
}

// book172 -- POSISI TERAKHIR BACA. Dulu setelah jeda lalu ▶️ (atau pembacaan terhenti) selalu kembali ke ayat 1.
// Sekarang tiap ayat yang mulai dibacakan dicatat (per kitab+pasal, tersimpan di perangkat); ▶️ tanpa
// pembacaan aktif melanjutkan dari ayat terakhir itu. ⏹ di kontrol melayang = hapus catatan (mulai dari ayat 1).
const TTS_LASTPOS_KEY = "bible_app_tts_lastpos_v1";
let ttsLastPos = null, ttsLastSrc = null;
try { ttsLastPos = JSON.parse(localStorage.getItem(TTS_LASTPOS_KEY) || "null"); } catch (e) { ttsLastPos = null; }
function ttsSavePos_(v) {
  if (!v || !v.verse) return;
  ttsLastPos = { book: v.bookNumber, chapter: v.chapter, verse: v.verse };
  try { localStorage.setItem(TTS_LASTPOS_KEY, JSON.stringify(ttsLastPos)); } catch (e) { /* abaikan */ }
}
function ttsClearPos_() {
  ttsLastPos = null; ttsLastSrc = null;
  try { localStorage.removeItem(TTS_LASTPOS_KEY); } catch (e) { /* abaikan */ }
}
function ttsResumeInfo_() {
  if (!ttsLastPos || typeof currentChapterVerses === "undefined" || !currentChapterVerses.length) return null;
  if (ttsLastPos.book !== currentBookNum || ttsLastPos.chapter !== currentChapter) return null;
  return currentChapterVerses.some((v) => v.verse === ttsLastPos.verse) ? ttsLastPos : null;
}

// book174 (17 Okt 2026, permintaan operator) -- kontrol melayang BISA DIGESER (HP & komputer): sentuh/tahan lalu seret
// di bagian mana pun (tombol ⏸ ⏹ tetap bisa ditekan biasa -- hanya gerakan >6px yang dianggap menggeser). Posisi diingat.
const TTS_FLOAT_POS_KEY = "bible_app_tts_float_pos_v1";
function ttsFloatClamp_(box, x, y) {
  const w = box.offsetWidth || 160, h = box.offsetHeight || 48;
  return { x: Math.min(Math.max(0, x), Math.max(0, window.innerWidth - w)), y: Math.min(Math.max(0, y), Math.max(0, window.innerHeight - h)) };
}
function ttsFloatPlace_(box, x, y) {
  const c = ttsFloatClamp_(box, x, y);
  box.style.left = c.x + "px"; box.style.top = c.y + "px"; box.style.bottom = "auto"; box.style.right = "auto";
  return c;
}
function wireTtsFloatDrag_(box) {
  try {
    const sv = JSON.parse(localStorage.getItem(TTS_FLOAT_POS_KEY) || "null");
    if (sv && Number.isFinite(sv.x) && Number.isFinite(sv.y)) setTimeout(() => ttsFloatPlace_(box, sv.x, sv.y), 0);
  } catch (e) { /* abaikan */ }
  let start = null, moved = false;
  // pointermove/up dipasang di WINDOW (bukan di kotak) supaya seretan tetap terbaca saat jari/kursor keluar dari kotak,
  // tanpa setPointerCapture (yang bisa membelokkan klik tombol ⏸ ⏹ di dalamnya).
  const onMove = (e) => {
    if (!start || e.pointerId !== start.id) return;
    const dx = e.clientX - start.px, dy = e.clientY - start.py;
    if (!moved && Math.hypot(dx, dy) < 6) return;
    if (!moved) { moved = true; box.classList.add("dragging"); }
    ttsFloatPlace_(box, start.x + dx, start.y + dy);
    e.preventDefault();
  };
  const end = (e) => {
    window.removeEventListener("pointermove", onMove);
    window.removeEventListener("pointerup", end);
    window.removeEventListener("pointercancel", end);
    if (!start) return;
    if (moved) {
      const r = box.getBoundingClientRect();
      try { localStorage.setItem(TTS_FLOAT_POS_KEY, JSON.stringify({ x: Math.round(r.left), y: Math.round(r.top) })); } catch (err) { /* abaikan */ }
      box.classList.remove("dragging");
      // klik yang menyusul setelah geser jangan memicu ⏸/⏹
      const swallow = (ev) => { ev.stopPropagation(); ev.preventDefault(); };
      box.addEventListener("click", swallow, { capture: true, once: true });
      setTimeout(() => box.removeEventListener("click", swallow, { capture: true }), 50);
    }
    start = null; moved = false;
  };
  box.addEventListener("pointerdown", (e) => {
    const r = box.getBoundingClientRect();
    start = { px: e.clientX, py: e.clientY, x: r.left, y: r.top, id: e.pointerId };
    moved = false;
    window.addEventListener("pointermove", onMove, { passive: false });
    window.addEventListener("pointerup", end);
    window.addEventListener("pointercancel", end);
  });
  window.addEventListener("resize", () => {
    if (box.style.left) { const r = box.getBoundingClientRect(); ttsFloatPlace_(box, r.left, r.top); }
  });
}

// Kontrol melayang (HP: header bisa tersembunyi di mode layar penuh) -- ⏸/▶️ + nomor ayat + ⏹.
function updateTTSFloat_() {
  let box = el("ttsFloat");
  const reader = el("reader");
  const rp = ttsResumeInfo_();
  const cur = ttsRun && ttsRun.item && ttsRun.item.v ? ttsRun.item.v : null;
  const show = ttsSupported && reader && !reader.hidden && (ttsRun || rp);
  if (!show) { if (box) box.hidden = true; return; }
  if (!box) {
    box = document.createElement("div");
    box.id = "ttsFloat";
    box.className = "tts-float";
    box.innerHTML = '<button type="button" class="tts-float-play" aria-label="Jeda / lanjutkan pembacaan"></button>' +
      '<span class="tts-float-label"></span>' +
      '<button type="button" class="tts-float-stop" title="Berhenti (pembacaan berikutnya mulai dari ayat 1)" aria-label="Berhenti">⏹</button>';
    box.querySelector(".tts-float-play").addEventListener("click", (e) => { e.stopPropagation(); toggleTTS(); });
    // book179: ketuk "Ayat N" = layar langsung kembali ke ayat yang sedang dibacakan (dan mengikuti lagi).
    box.querySelector(".tts-float-label").addEventListener("click", (e) => {
      e.stopPropagation();
      ttsUserTouchAt_ = 0; ttsUserTouching_ = false;
      const b = document.querySelector(".verse-block.speaking");
      if (!b) return;
      const g = ttsVerseGroup_(b);
      ttsEnsureGroupVisible_(g[0], g[g.length - 1]);
    });
    box.querySelector(".tts-float-stop").addEventListener("click", (e) => { e.stopPropagation(); stopTTS(); ttsClearPos_(); updateTTSFloat_(); });
    document.body.appendChild(box);
    wireTtsFloatDrag_(box);
  }
  const q0 = ttsRun && ttsRun.queue && ttsRun.queue.find((it) => it.v);
  const verseNo = cur ? cur.verse : (rp ? rp.verse : (q0 ? q0.v.verse : "")); // run baru mulai: item belum berjalan
  box.hidden = false;
  box.querySelector(".tts-float-play").textContent = ttsPlaying ? "⏸" : "▶️";
  // book181: saat berjalan tulis "Hak 3:1", saat dijeda "Lanjut Hak 3:1" (singkatan LAI).
  const abbr181 = (typeof laiAbbr === "function" && typeof currentBookNum !== "undefined") ? laiAbbr(currentBookNum) : "";
  const ref181 = (abbr181 && typeof currentChapter !== "undefined") ? abbr181 + " " + currentChapter + ":" + verseNo : "";
  box.querySelector(".tts-float-label").textContent = ttsPlaying
    ? (ref181 || "Ayat " + verseNo)
    : (ref181 ? "Lanjut " + ref181 : "Lanjut ayat " + verseNo);
}

function updateTTSButton() {
  const btn = el("ttsToggle");
  btn.textContent = ttsPlaying ? "⏸" : "▶️";
  btn.classList.toggle("playing", ttsPlaying);
  const rp = !ttsPlaying && !ttsRun ? ttsResumeInfo_() : null;
  btn.title = ttsPlaying ? "Jeda pembacaan" : (ttsRun && ttsRun.paused ? "Lanjutkan pembacaan" : (rp ? "Lanjutkan baca dari ayat " + rp.verse : "Putar pembacaan ayat"));
  updateTTSFloat_();
}

// BARU (8 Sep 2026, permintaan operator) -- kata "Ayat"/"Pasal" yang
// diucapkan TTS sebelumnya SELALU Bahasa Indonesia walau suara yang
// dipilih di kotak "Bahasa suara" (ttsSettings.lang) Inggris/Mandarin --
// jadi suara Inggris tetap bilang "Ayat 5" bukan "Verse 5". Sekarang kata
// itu (dan pengumuman nama kitab+pasal di awal pembacaan, lihat
// spokenChapterAnnouncement() & playTTS() di bawah) ikut menyesuaikan
// ttsSettings.lang:
//   - id-ID -> "Ayat 5." / "Bilangan Pasal 1."
//   - en-US -> "Verse 5." / "Numbers Chapter 1."
//   - zh-CN -> "第5节" / "民数记第1章" (gaya baca Alkitab Mandarin: nomor
//     didahului "第", tanpa spasi, "章"=pasal & "节"=ayat)
// TIDAK mengubah data ayat/kitab itu sendiri -- cuma kata pembungkus yang
// diucapkan sebelum teksnya. Dipakai oleh speakVerseList(), playTTS(), dan
// toggleCollectionVersePlayback() supaya konsisten di semua tombol
// "▶️ Google Voice".
function spokenVerseLabel(verseNum) {
  const p = (ttsSettings.lang || "id-ID").slice(0, 2).toLowerCase();
  if (p === "zh") return `第${verseNum}节`;
  if (p === "en") return `Verse ${verseNum}.`;
  return `Ayat ${verseNum}.`;
}

// Pengumuman awal pasal ("Bilangan Pasal 1." / "Numbers Chapter 1." /
// "民数记第1章") -- dipakai HANYA saat mulai membaca dari ayat 1 lewat
// tombol ▶️/⏸️ di kepala halaman (lihat playTTS()), BUKAN saat "▶️ Baca
// dari sini" (playTTSFromVerse()) supaya nama kitab tidak diulang-ulang
// tiap kali operator lompat ke ayat tertentu di tengah pasal.
function spokenChapterAnnouncement(bookName, chapterNum) {
  if (!bookName || !chapterNum) return "";
  const p = (ttsSettings.lang || "id-ID").slice(0, 2).toLowerCase();
  if (p === "zh") return `${bookName}第${chapterNum}章`;
  if (p === "en") return `${bookName} Chapter ${chapterNum}.`;
  return `${bookName} Pasal ${chapterNum}.`;
}

// BARU (6 Sep 2026, permintaan operator) -- logika "bicarakan daftar ayat
// ini" DIPISAH dari playTTS() supaya bisa dipakai ULANG oleh
// playTTSFromVerse() (baca mulai dari ayat tertentu, lihat tombol
// "▶️ Baca dari sini" di buildNoteQuickActionsRow()) TANPA menyalin-nyalin
// kode yang sama. playTTS() (tombol ▶️/⏸️ di kepala halaman) TETAP
// berperilaku SAMA PERSIS seperti sebelumnya -- selalu dari ayat 1
// `currentChapterVerses` -- TIDAK ada yang berubah di sana, cuma badannya
// dipindah ke sini.
// diperbarui (8 Sep 2026): terima `opts.announce` opsional -- kalau diisi,
// diucapkan sebagai kalimat pembuka (nama kitab+pasal) SEBELUM ayat 1.
function speakVerseList(verses, opts) {
  if (!ttsSupported || !verses || !verses.length) return;
  ttsLastSrc = (opts && opts.src) || null;
  ttsUserTouchAt_ = 0; ttsUserTouching_ = false; // pembaca baru menekan tombol -> layar boleh mengikuti lagi
  ttsKillRun_();
  window.speechSynthesis.cancel();
  const run = { id: ++ttsRunSeq, queue: buildTtsQueue_(verses, opts), i: 0, item: null, cur: null, active: null, paused: false, waiting: false, t0: 0, pauseAt: 0, timer: null };
  ttsRun = run;
  const hadWake_ = ttsPlaying; // book252: sudah memegang wake lock? jangan hitung dua kali (kalau tidak, layar tidak pernah dilepas)
  ttsPlaying = true;
  if (!hadWake_) requestWakeLock();
  updateTTSButton();
  run.timer = setInterval(() => ttsTick_(run), 100);
  ttsNext_(run);
}

// ------------------------------------------------------------
// MESIN PEMBACAAN BARU (17 Okt 2026, book168, permintaan operator: "tanda tidak sama dengan suara;
// minta tanda bergeser PER KATA, di mode 1 kolom maupun Nempel").
// Cara lama mengantre SEMUA ayat sekaligus lalu menyorot ayat lewat utter.onstart -- di banyak HP kejadian
// onstart datang TERLAMBAT satu ayat (tanda baru pindah ke ayat 1 ketika suara sudah di ayat 2), dan tanda
// cuma per ayat. Sekarang: (1) tiap ayat dipecah jadi potongan kalimat, DIBACAKAN SATU-SATU (urut, tidak
// diantre), tanda dipasang SAAT potongan dimulai (tidak menunggu onstart); (2) di dalam potongan tanda per
// kata/karakter: pakai onboundary kalau mesin suara mengirimnya, kalau tidak diperkirakan dari panjang
// kalimat & kecepatan bicara yang dipelajari dari potongan sebelumnya; (3) selesainya potongan dideteksi
// dari onend ATAU speechSynthesis.speaking=false (tidak tergantung onend yang telat). Jeda/lanjut ikut
// membekukan hitungan waktu. "Baca dari sini" (loncat ke ayat 10 dst) tetap lewat playTTSFromVerse().
// ------------------------------------------------------------
function ttsLangPrefix_() { return (ttsSettings.lang || "id-ID").slice(0, 2).toLowerCase(); }
function ttsMsPerChar_(p) { return ttsCal[p] || (p === "zh" ? 230 : p === "ja" ? 200 : 75); }
function ttsRate_() { const r = Number(ttsSettings.rate); return r > 0 ? r : 1; }

function findVerseBlock_(v) {
  if (!v) return null;
  const byId = el("v-" + v.id);
  if (byId) return byId;
  const wrap = el("readerVerses");
  if (!wrap) return null;
  const sel = '[data-verse="' + v.verse + '"]';
  return wrap.querySelector(".verse-ruby-block" + sel) || wrap.querySelector(".verse-block" + sel);
}

function buildTtsQueue_(verses, opts) {
  const q = [];
  if (opts && opts.announce) q.push({ kind: "announce", text: opts.announce, v: verses[0] });
  verses.forEach((v) => {
    const label = spokenVerseLabel(v.verse);
    const text = String(v.text || "");
    const segs = typeof TtsSync !== "undefined" ? TtsSync.splitSegments(text) : (text ? [{ start: 0, end: text.length, text }] : []);
    if (!segs.length) q.push({ kind: "seg", v, seg: null, first: true, lead: label, text: label });
    segs.forEach((seg, k) => q.push({ kind: "seg", v, seg, first: k === 0, lead: k === 0 ? label : "", text: (k === 0 ? label + " " : "") + seg.text }));
    if (ttsSettings.readNotes && v.note && v.note.trim()) {
      let noteSpoken = noteHtmlToPlainText(v.note);
      if (ttsSettings.parseArticulation) noteSpoken = cleanArticulationForSpeech(noteSpoken);
      q.push({ kind: "note", v, text: `Catatan. ${noteSpoken}` });
    }
  });
  return q;
}

function ttsClearUnit_(run) {
  if (run && run.active) { if (run.active.el) run.active.el.classList.remove("tts-cur"); run.active = null; }
  try { if (window.CSS && CSS.highlights) CSS.highlights.delete("tts-word"); } catch (e) { /* abaikan */ }
}
function ttsSetUnit_(run, u) {
  if (run.active === u) return;
  ttsClearUnit_(run);
  if (!u) return;
  run.active = u;
  let target = null;
  if (u.el) { u.el.classList.add("tts-cur"); target = u.el; }
  else if (u.makeRange) {
    try {
      const r = u.makeRange();
      if (window.CSS && CSS.highlights && typeof Highlight !== "undefined") CSS.highlights.set("tts-word", new Highlight(r));
      target = r;
    } catch (e) { /* abaikan */ }
  }
  if (!target) return;
  try { // kata keluar dari area aman (baris baru di ayat panjang) -> gulir, KECUALI pembaca sedang menggeser sendiri
    const node = u.el || (target.startContainer && target.startContainer.parentElement);
    ttsEnsureWordVisible_(target.getBoundingClientRect(), node);
  } catch (e) { /* abaikan */ }
}

function ttsKillRun_() {
  if (!ttsRun) return;
  clearInterval(ttsRun.timer);
  ttsClearUnit_(ttsRun);
  ttsRun = null;
}
function ttsFinish_(run) {
  if (run !== ttsRun) return;
  ttsKillRun_();
  ttsPlaying = false;
  ttsClearPos_(); // pasal selesai dibacakan -> pembacaan berikutnya mulai dari ayat 1 lagi
  releaseWakeLock();
  setSpeakingHighlight(null);
  updateTTSButton();
}

function ttsNext_(run) {
  if (run !== ttsRun) return;
  if (run.paused) { run.waiting = true; return; }
  const item = run.queue[run.i++];
  if (!item) { ttsFinish_(run); return; }
  run.item = item;
  item.done = false; item.boundary = false; item.units = null;
  if (item.v) setTimeout(updateTTSFloat_, 0); // nomor ayat di kontrol melayang ikut berganti
  if (item.kind === "announce") {
    ttsClearUnit_(run);
    setSpeakingHighlight(findVerseBlock_(item.v)); // tanda sudah di ayat pertama sejak pengumuman nama kitab
  } else if (item.kind === "seg") {
    if (item.first || !run.cur || run.cur.v !== item.v) {
      ttsSavePos_(item.v);
      const block = findVerseBlock_(item.v);
      const tw = block && block.querySelector(".verse-text-wrap");
      run.cur = { v: item.v, block, units: tw && typeof TtsSync !== "undefined" ? TtsSync.domUnits(tw, String(item.v.text || "")) : [] };
      ttsClearUnit_(run);
      setSpeakingHighlight(block);
    }
    if (item.seg && run.cur.units.length) {
      const su = TtsSync.segmentUnits(run.cur.units, String(item.v.text || ""), item.seg);
      item.units = su.units; item.weights = su.weights; item.segW = su.total;
    } else { item.segW = 0; }
    item.off = item.first ? item.lead.length + 1 : 0;
  } else {
    ttsClearUnit_(run); // membaca catatan: tanda per kata dilepas, tanda ayat tetap
  }
  item.leadW = item.kind === "seg" && item.first && typeof TtsSync !== "undefined" ? TtsSync.spanWeight(item.lead, 0, item.lead.length) : 0;
  const p = ttsLangPrefix_();
  const W = (item.leadW || 0) + (item.segW || (item.kind === "seg" ? 0 : String(item.text).length));
  item.est = Math.max(600, W * ttsMsPerChar_(p) / ttsRate_());

  const utter = new SpeechSynthesisUtterance(item.text);
  const voice = pickVoice();
  if (voice) utter.voice = voice;
  utter.lang = ttsSettings.lang;
  utter.rate = ttsSettings.rate;
  utter.onstart = () => {
    if (item.done || run !== ttsRun) return;
    // onstart yang datang wajar (bukan telat) dipakai untuk meluruskan jam awal
    if (performance.now() - run.t0 < 0.6 * item.est + 1200) run.t0 = performance.now();
  };
  utter.onboundary = (e) => {
    if (item.done || run !== ttsRun || run.paused || (e.name && e.name !== "word")) return;
    if (item.kind !== "seg" || !item.units || !item.units.length) return;
    item.boundary = true;
    const idx = e.charIndex - item.off;
    if (idx < 0) { ttsClearUnit_(run); return; }
    const k = TtsSync.unitAtChar(item.units, item.seg.start + idx);
    if (k >= 0) ttsSetUnit_(run, item.units[k]);
  };
  utter.onend = () => ttsItemDone_(run, item);
  utter.onerror = () => ttsItemDone_(run, item);
  run.t0 = performance.now();
  window.speechSynthesis.speak(utter);
}

function ttsItemDone_(run, item) {
  if (item.done || run !== ttsRun) return;
  item.done = true;
  if (item.kind === "seg" && item.seg) { // belajar kecepatan bicara suara ini
    const real = performance.now() - run.t0, W = (item.leadW || 0) + (item.segW || 0);
    if (W > 0 && real > 300 && real < item.est * 3) {
      const p = ttsLangPrefix_(), sample = real * ttsRate_() / W;
      ttsCal[p] = ttsCal[p] ? ttsCal[p] * 0.6 + sample * 0.4 : sample * 0.7 + ttsMsPerChar_(p) * 0.3;
      try { localStorage.setItem(TTS_CAL_KEY, JSON.stringify(ttsCal)); } catch (e) { /* abaikan */ }
    }
  }
  if (item.units && item.units.length) ttsSetUnit_(run, item.units[item.units.length - 1]);
  ttsNext_(run);
}

function ttsTick_(run) {
  if (run !== ttsRun) { clearInterval(run.timer); return; }
  const item = run.item;
  if (run.paused || !item || item.done) return;
  const el_ = performance.now() - run.t0;
  const ss = window.speechSynthesis;
  // selesai tapi onend tidak datang / telat: suara sudah berhenti
  if ((el_ > 1500 && !ss.speaking && !ss.pending) || el_ > item.est * 3 + 6000) { ttsItemDone_(run, item); return; }
  if (item.kind === "seg" && item.units && item.units.length && !item.boundary) {
    const W = (item.leadW || 0) + item.segW;
    const prog = Math.min(0.985, Math.max(0, el_ / item.est)) * W - (item.leadW || 0);
    if (prog >= 0) ttsSetUnit_(run, item.units[TtsSync.pickIndex(item.weights, prog)]);
  }
}

function playTTS() {
  if (!ttsSupported) return;

  // Kalau sebelumnya dijeda (bukan dihentikan), lanjutkan dari situ
  if (ttsRun && ttsRun.paused) {
    ttsRun.t0 += performance.now() - ttsRun.pauseAt; // waktu jeda tidak dihitung
    ttsRun.paused = false;
    ttsUserTouchAt_ = 0; ttsUserTouching_ = false;
    if (window.speechSynthesis.paused) window.speechSynthesis.resume();
    ttsPlaying = true;
    requestWakeLock();
    updateTTSButton();
    if (ttsRun.waiting) { ttsRun.waiting = false; ttsNext_(ttsRun); }
    return;
  }
  if (window.speechSynthesis.paused && window.speechSynthesis.pending === false && window.speechSynthesis.speaking) {
    window.speechSynthesis.resume();
    ttsPlaying = true;
    requestWakeLock();
    updateTTSButton();
    return;
  }

  if (!currentChapterVerses.length) return;

  // book172 -- tidak ada pembacaan aktif tapi ada ayat terakhir yang tercatat di pasal ini -> lanjutkan dari situ.
  const rp = ttsResumeInfo_();
  if (rp && rp.verse !== currentChapterVerses[0].verse) {
    const srcOk = ttsLastSrc && ttsLastSrc.length && ttsLastSrc[0].bookNumber === currentBookNum && ttsLastSrc[0].chapter === currentChapter;
    const src = srcOk ? ttsLastSrc : currentChapterVerses;
    const idx = src.findIndex((v) => v.verse === rp.verse);
    if (idx > 0) { speakVerseList(src.slice(idx), { src }); return; }
  }

  // BARU (8 Sep 2026, permintaan operator) -- umumkan nama kitab + nomor
  // pasal sebelum ayat 1 (lihat spokenChapterAnnouncement()). Nama kitab
  // diambil dari v.bookName ayat pertama (mengikuti bahasa kolom yang
  // sedang ditampilkan/dibaca -- lihat kolom "Book Name" di Google Sheet,
  // sama seperti label "Numbers 1" yang tampil di kepala halaman), dengan
  // fallback ke BOOKS[].name (nama Indonesia) kalau kolom itu kosong.
  const firstVerse = currentChapterVerses[0];
  const fallbackBook = BOOKS.find((b) => b.num === currentBookNum);
  const announceBookName = (firstVerse && firstVerse.bookName) || (fallbackBook ? fallbackBook.name : "");
  const announce = spokenChapterAnnouncement(announceBookName, currentChapter);

  speakVerseList(currentChapterVerses, { announce });
}

// BARU (6 Sep 2026, permintaan operator) -- "▶️ Baca dari sini": mulai
// bacakan `verses` (array SATU BAHASA/KOLOM -- lihat sourceVerses di
// buildVerseBlock()) dari ayat bernomor `startVerseNum` SAMPAI AKHIR
// pasal itu (BUKAN cuma 1 ayat) -- kalau tidak ketemu nomor itu di array
// (harusnya tidak pernah terjadi, tapi jaga-jaga), fallback membacakan
// semuanya dari awal. Tombol ▶️/⏸️ di kepala halaman TETAP bisa dipakai
// untuk jeda/lanjut pembacaan ini (ttsPlaying/updateTTSButton() dipakai
// SAMA seperti playTTS() biasa, lewat speakVerseList() bersama).
function playTTSFromVerse(verses, startVerseNum) {
  if (!ttsSupported || !verses || !verses.length) return;
  const idx = verses.findIndex((v) => v.verse === startVerseNum);
  const toRead = idx >= 0 ? verses.slice(idx) : verses;
  speakVerseList(toRead, { src: verses });
}

function pauseTTS() {
  if (!ttsSupported) return;
  const run = ttsRun;
  if (run && !run.paused) {
    run.paused = true; run.pauseAt = performance.now();
    // book172: speechSynthesis.pause()/resume() tidak andal di HP (Android/iOS: suara berhenti total atau lanjutnya
    // kembali ke awal). Jadi jeda = berhenti sungguhan; antrean TETAP di posisi sekarang & potongan kalimat yang
    // sedang dibacakan diulang saat ▶️ (lihat playTTS). Posisi ayat juga tercatat -> aman walau halaman dimuat ulang.
    if (run.item && !run.item.done) { run.item.done = true; run.i = Math.max(0, run.i - 1); }
    run.waiting = true;
    window.speechSynthesis.cancel();
    if (run.item && run.item.v) ttsSavePos_(run.item.v);
  } else if (!run && window.speechSynthesis.speaking) {
    window.speechSynthesis.pause();
  }
  if (ttsPlaying) releaseWakeLock();
  ttsPlaying = false;
  updateTTSButton();
}

function stopTTS() {
  if (!ttsSupported) return;
  ttsKillRun_();
  window.speechSynthesis.cancel();
  if (ttsPlaying) releaseWakeLock();
  ttsPlaying = false;
  setSpeakingHighlight(null);
  updateTTSButton();
}

function toggleTTS() {
  // book245/246 -- bila halaman baca ATAU kartu depan Kata-kata Hari Ini (js/khi.js) sedang tampil, tombol ▶️ di header membacakan kata-kata itu
  if (window.KHI && KHI.canSpeak && KHI.canSpeak() && KHI.toggleSpeech()) return;
  // book253 -- ▶️ sekarang milik Alkitab: pastikan suara KHI / YouTube / SoundCloud KHI tidak ikut bunyi
  try { if (window.KHI) { KHI.stopSpeech && KHI.stopSpeech(); KHI.mediaStop && KHI.mediaStop(); } } catch (e) { /* abaikan */ }
  if (ttsPlaying) pauseTTS();
  else playTTS();
}

// ------------------------------------------------------------
// 13a-2) PUTAR SUARA 1 AYAT (dipakai di panel Kumpulan Ayat / "SPR ...")
//   Beda dari playTTS() di atas (yang membacakan SATU PASAL PENUH dari
//   currentChapterVerses): fungsi ini membacakan SATU AYAT SAJA lewat
//   tombol "▶️ Google Voice" di tiap kartu ayat kumpulan, sesuai suara Google
//   (id-ID/en-US/zh-CN) yang dipilih di kotak "🔊 Bahasa suara" panel itu.
//   Memakai ttsSettings & pickVoice() yang sama supaya pilihan bahasa/
//   jenis suara/kecepatan tetap konsisten dengan menu Pembaca biasa.
// ------------------------------------------------------------
let collectionVersePlayingBtn = null; // tombol yang sedang aktif memutar (kalau ada)

function stopCollectionVersePlayback() {
  if (!ttsSupported) return;
  window.speechSynthesis.cancel();
  if (collectionVersePlayingBtn) {
    collectionVersePlayingBtn.textContent = "▶️ Google Voice";
    collectionVersePlayingBtn.classList.remove("playing");
    collectionVersePlayingBtn = null;
  }
  releaseWakeLock();
}

// BARU (8 Sep 2026, permintaan operator) -- versi LENGKAP spokenVerseLabel()
// di atas: dipakai KHUSUS oleh toggleCollectionVersePlayback() (tombol
// "▶️ Google Voice" per-ayat di panel Kumpulan Ayat & Mode Layar Penuh
// 1-layar Kumpulan Ayat, lihat openCollectionFullscreen()) -- BEDA dari
// spokenVerseLabel() biasa (cuma "Ayat 5.") karena ayat-ayat di sebuah
// Kumpulan Ayat bisa berasal dari kitab/pasal yang BEDA-BEDA satu sama
// lain (bukan 1 pasal berurutan seperti di Pembaca biasa yang sudah
// diumumkan sekali oleh spokenChapterAnnouncement()), jadi nama kitab +
// nomor pasal + nomor ayat perlu disebut LENGKAP setiap kali supaya
// pendengar tahu sedang di mana. Contoh:
//   - id-ID -> "2 Raja-raja Pasal 25 Ayat 27."
//   - en-US -> "2 Kings Chapter 25 Verse 27."
//   - zh-CN -> "列王纪下第25章第27节"
function spokenFullVerseLabel(v) {
  if (!v) return "";
  const bookName = v.bookName || (BOOKS.find((b) => b.num === v.bookNumber) || {}).name || "";
  const p = (ttsSettings.lang || "id-ID").slice(0, 2).toLowerCase();
  if (p === "zh") return `${bookName}第${v.chapter}章第${v.verse}节`;
  if (p === "en") return `${bookName} Chapter ${v.chapter} Verse ${v.verse}.`;
  return `${bookName} Pasal ${v.chapter} Ayat ${v.verse}.`;
}

function toggleCollectionVersePlayback(v, btn) {
  if (!ttsSupported || !v) return;

  // Kalau tombol yang diklik sedang jalan -> hentikan (berfungsi sebagai jeda).
  if (collectionVersePlayingBtn === btn) {
    stopCollectionVersePlayback();
    return;
  }

  // Hentikan dulu: pembacaan pasal penuh (kalau ada) & ayat lain yang
  // sedang diputar, supaya suaranya tidak bertumpuk.
  stopTTS();
  stopCollectionVersePlayback();

  const voice = pickVoice();
  // diperbarui (8 Sep 2026): sekarang mengumumkan nama kitab + pasal +
  // ayat LENGKAP di depan (lihat spokenFullVerseLabel() di atas), bukan
  // cuma "Ayat 27." -- supaya jelas ayat ini dari mana saat dibacakan di
  // tengah Kumpulan Ayat campuran.
  const utter = new SpeechSynthesisUtterance(`${spokenFullVerseLabel(v)} ${v.text}`);
  if (voice) utter.voice = voice;
  utter.lang = ttsSettings.lang;
  utter.rate = ttsSettings.rate;
  utter.onend = () => stopCollectionVersePlayback();
  utter.onerror = () => stopCollectionVersePlayback();

  btn.textContent = "⏸ Jeda";
  btn.classList.add("playing");
  collectionVersePlayingBtn = btn;
  requestWakeLock();
  window.speechSynthesis.speak(utter);
}

// ------------------------------------------------------------
// 13b) REKAM PEMBACAAN SUARA -> MP3 (eksperimental)
//   Web Speech API TIDAK punya cara resmi memberi berkas audio mentahnya
//   (suaranya diputar langsung oleh sistem operasi/browser, bukan lewat
//   berkas yang bisa diambil). Satu-satunya cara merekamnya dari sisi web
//   adalah lewat izin "rekam audio tab ini" (getDisplayMedia) -- makanya
//   tombol ini akan memunculkan kotak pilih tab/layar dari browser; pilih
//   TAB INI dan WAJIB centang "Bagikan audio tab" supaya suaranya ikut
//   terekam. Paling didukung di Chrome versi komputer.
//   Rekaman mentahnya (webm) lalu diubah ke MP3 di perangkat sendiri
//   memakai encoder lamejs (dimuat dari CDN hanya saat tombol ini dipakai).
// ------------------------------------------------------------
let ttsRecordState = null; // { recorder, stream } selama sedang merekam

function loadLamejs() {
  if (window.lamejs) return Promise.resolve(window.lamejs);
  return new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = "https://cdn.jsdelivr.net/npm/lamejs@1.2.1/lame.min.js";
    s.onload = () => resolve(window.lamejs);
    s.onerror = () => reject(new Error("Gagal memuat encoder MP3 (perlu koneksi internet)"));
    document.head.appendChild(s);
  });
}

function floatTo16BitPCM(float32Array) {
  const out = new Int16Array(float32Array.length);
  for (let i = 0; i < float32Array.length; i++) {
    const s = Math.max(-1, Math.min(1, float32Array[i]));
    out[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
  }
  return out;
}

async function encodeBlobToMp3(webmBlob) {
  const lamejs = await loadLamejs();
  const arrayBuffer = await webmBlob.arrayBuffer();
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  const audioCtx = new AudioCtx();
  const audioBuffer = await audioCtx.decodeAudioData(arrayBuffer);
  const sampleRate = audioBuffer.sampleRate;
  const samples = floatTo16BitPCM(audioBuffer.getChannelData(0));
  const encoder = new lamejs.Mp3Encoder(1, sampleRate, 128);
  const blockSize = 1152;
  const mp3Chunks = [];
  for (let i = 0; i < samples.length; i += blockSize) {
    const chunk = samples.subarray(i, i + blockSize);
    const buf = encoder.encodeBuffer(chunk);
    if (buf.length > 0) mp3Chunks.push(new Int8Array(buf));
  }
  const end = encoder.flush();
  if (end.length > 0) mp3Chunks.push(new Int8Array(end));
  audioCtx.close();
  return new Blob(mp3Chunks, { type: "audio/mp3" });
}

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 3000);
}

function updateTTSRecordButton(recording, busy) {
  const btn = el("ttsRecordBtn");
  if (!btn) return;
  btn.classList.toggle("recording", !!recording);
  btn.textContent = busy ? "⏳" : recording ? "⏺️ Berhenti" : "🎙️ Rekam MP3";
  btn.title = busy
    ? "Sedang memproses rekaman menjadi MP3…"
    : recording
    ? "Berhenti merekam"
    : "Rekam pembacaan pasal ini & unduh sebagai MP3";
}

function toggleTTSRecording() {
  if (ttsRecordState) stopTTSRecording();
  else startTTSRecording();
}

async function startTTSRecording() {
  if (!currentChapterVerses.length) {
    alert("Buka pasal yang mau dibaca dulu.");
    return;
  }
  let stream;
  try {
    stream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: true });
  } catch (e) {
    return; // dibatalkan pengguna di kotak pilih tab -- diamkan saja
  }
  const audioTracks = stream.getAudioTracks();
  if (!audioTracks.length) {
    alert('Tidak ada audio yang terekam. Ulangi, lalu pastikan mencentang "Bagikan audio tab/sistem" saat memilih tab.');
    stream.getTracks().forEach((t) => t.stop());
    return;
  }
  stream.getVideoTracks().forEach((t) => t.stop()); // video tidak dipakai, cukup ditutup

  const audioOnlyStream = new MediaStream(audioTracks);
  let recorder;
  try {
    recorder = new MediaRecorder(audioOnlyStream);
  } catch (e) {
    alert("Perekaman tidak didukung di browser ini.");
    stream.getTracks().forEach((t) => t.stop());
    return;
  }
  const chunks = [];
  recorder.ondataavailable = (e) => { if (e.data && e.data.size) chunks.push(e.data); };
  recorder.onstop = async () => {
    stream.getTracks().forEach((t) => t.stop());
    updateTTSRecordButton(false, true);
    try {
      const webmBlob = new Blob(chunks, { type: "audio/webm" });
      const mp3Blob = await encodeBlobToMp3(webmBlob);
      downloadBlob(mp3Blob, `bacaan-${new Date().toISOString().slice(0, 10)}.mp3`);
    } catch (err) {
      alert("Gagal mengubah rekaman ke MP3: " + err.message);
    } finally {
      updateTTSRecordButton(false, false);
    }
  };
  // Kalau pengguna menutup kotak share dari UI browser (bukan tombol kita)
  audioTracks[0].addEventListener("ended", () => stopTTSRecording());

  ttsRecordState = { recorder, stream };
  recorder.start();
  updateTTSRecordButton(true);
  ttsClearPos_(); // rekaman selalu dari ayat 1
  stopTTS();
  playTTS();

  const watchInterval = setInterval(() => {
    if (!ttsPlaying) {
      clearInterval(watchInterval);
      setTimeout(() => stopTTSRecording(), 600); // jeda kecil biar ekor suara ikut rekam
    }
  }, 300);
  ttsRecordState.watchInterval = watchInterval;
}

function stopTTSRecording() {
  if (!ttsRecordState) return;
  if (ttsRecordState.watchInterval) clearInterval(ttsRecordState.watchInterval);
  if (ttsRecordState.recorder && ttsRecordState.recorder.state !== "inactive") {
    ttsRecordState.recorder.stop();
  }
  ttsRecordState = null;
  stopTTS();
}

// ------------------------------------------------------------
// 14) MODAL CATATAN AYAT — muncul saat sebuah ayat diklik.
//     Menampilkan catatan dari Sheet Alkitab (kalau ada) DAN
//     catatan pribadi milik pengguna (bisa ditulis & disimpan,
//     tersinkron ke Google Sheet lewat js/sync.js + js/notes.js).
// ------------------------------------------------------------
// (Catatan ayat sekarang ditampilkan SEBARIS di dalam blok ayatnya --
// lihat buildInlineNoteCardEl()/toggleInlineNote() di bagian atas file
// ini. Modal/jendela terapung yang dulu dipakai untuk ini sudah dilepas.)

// ------------------------------------------------------------
// 15) ANIMASI PROGRES MEMBACA — notifikasi otomatis (tanpa perlu
//     diklik/ditekan) saat pengguna sudah membaca separuh, tiga
//     perempat, dan seluruh pasal yang sedang dibuka, ditutup
//     dengan animasi kembang api saat selesai. Bisa dimatikan lewat
//     menu ⋮ → "Animasi progres membaca" (default: aktif),
//     tersimpan per pengguna (lokal + Google Sheet tab "Settings").
// ------------------------------------------------------------
let readingProgressFlags = { half: false, threeQuarters: false, complete: false };
let readingProgressShortChapterTimer = null;
let readingToastHideTimer = null;

function resetReadingProgressFlags() {
  readingProgressFlags = { half: false, threeQuarters: false, complete: false };
  if (readingProgressShortChapterTimer) {
    clearTimeout(readingProgressShortChapterTimer);
    readingProgressShortChapterTimer = null;
  }
}

function isReadingProgressEnabled() {
  return getSetting(currentUser, "readingProgressAnimation") !== false;
}

// Dipanggil setiap kali pasal baru dibuka (dari renderChapter).
function initReadingProgressForChapter() {
  resetReadingProgressFlags();
  if (!isReadingProgressEnabled()) return;

  // Kalau seluruh pasal sudah muat di layar (tidak perlu di-scroll sama
  // sekali), anggap "terbaca" setelah jeda singkat, supaya pengguna tetap
  // dapat pengalaman yang sama walau pasalnya pendek.
  requestAnimationFrame(() => {
    const scrollable = document.documentElement.scrollHeight - window.innerHeight;
    if (scrollable <= 40) {
      readingProgressShortChapterTimer = setTimeout(() => {
        handleReadingProgressCheckpoint(100);
      }, 3500);
    }
  });
}

function computeReadingProgressPercent() {
  const scrollable = document.documentElement.scrollHeight - window.innerHeight;
  if (scrollable <= 0) return 100;
  const percent = (window.scrollY / scrollable) * 100;
  return Math.max(0, Math.min(100, percent));
}

function handleScrollForReadingProgress() {
  if (el("reader").hidden) return;
  if (!isReadingProgressEnabled()) return;
  const percent = computeReadingProgressPercent();
  if (percent >= 50) handleReadingProgressCheckpoint(50);
  if (percent >= 75) handleReadingProgressCheckpoint(75);
  if (percent >= 99) handleReadingProgressCheckpoint(100);
}

function handleReadingProgressCheckpoint(threshold) {
  if (threshold === 50 && !readingProgressFlags.half) {
    readingProgressFlags.half = true;
    showReadingToast("📖 Sudah separuh pasal ini terbaca…");
  } else if (threshold === 75 && !readingProgressFlags.threeQuarters) {
    readingProgressFlags.threeQuarters = true;
    showReadingToast("🌟 Tiga perempat lagi, sedikit lagi selesai!");
  } else if (threshold === 100 && !readingProgressFlags.complete) {
    readingProgressFlags.complete = true;
    showReadingToast("🎉 Selamat! Anda sudah menyelesaikan pembacaan pasal ini.", true);
    launchFireworks();
    // Catat KHUSUS event "selesai membaca" (bukan cuma "dibuka") -- supaya
    // laporan Pantau Pembacaan bisa membedakan pasal yang benar-benar
    // digulir sampai akhir dari yang sekadar dibuka sebentar lalu
    // ditinggal. "Baca: " (dicatat saat pasal dibuka) tetap dipakai untuk
    // menghitung V/X harian seperti sebelumnya (README/pola lama tidak
    // diubah supaya kompatibel); ini catatan TAMBAHAN untuk detail.
    if (currentBookNum && currentChapter) {
      const book = BOOKS.find((b) => b.num === currentBookNum);
      const displayName = book ? book.name : "";
      logActivity(`Selesai Baca: ${displayName} ${currentChapter}`);
    }
  }
}

function showReadingToast(text, celebrate) {
  const toast = el("readingProgressToast");
  el("readingProgressToastText").textContent = text;
  toast.classList.toggle("celebrate", !!celebrate);
  toast.hidden = false;
  // paksa reflow supaya transisi "show" selalu jalan walau toast sebelumnya baru saja ditutup
  void toast.offsetWidth;
  toast.classList.add("show");

  if (readingToastHideTimer) clearTimeout(readingToastHideTimer);
  readingToastHideTimer = setTimeout(() => {
    toast.classList.remove("show");
    setTimeout(() => { toast.hidden = true; }, 400);
  }, celebrate ? 4200 : 2600);
}

// Animasi kembang api ringan pakai <canvas>, murni dekoratif & otomatis
// hilang sendiri -- tidak perlu diklik/ditekan sama sekali.
function launchFireworks() {
  const canvas = document.createElement("canvas");
  canvas.id = "fireworksCanvas";
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  document.body.appendChild(canvas);
  const ctx = canvas.getContext("2d");

  const colors = ["#e0b354", "#2f6f63", "#c65b4e", "#f2d98a", "#7fb3a3", "#e88a6d"];
  let particles = [];

  function spawnBurst(x, y) {
    const count = 32;
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count;
      const speed = 2 + Math.random() * 3.5;
      particles.push({
        x, y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 1,
        color: colors[Math.floor(Math.random() * colors.length)],
      });
    }
  }

  // 4 letusan menyebar dengan sedikit jeda, seperti kembang api sungguhan
  const burstPoints = [
    [0.25, 0.35], [0.7, 0.25], [0.5, 0.5], [0.35, 0.65],
  ];
  burstPoints.forEach(([fx, fy], i) => {
    setTimeout(() => spawnBurst(canvas.width * fx, canvas.height * fy), i * 350);
  });

  const startedAt = Date.now();
  const duration = burstPoints.length * 350 + 1800;

  function tick() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    particles.forEach((p) => {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.05; // gravitasi ringan
      p.life -= 0.015;
      ctx.globalAlpha = Math.max(p.life, 0);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 3, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.globalAlpha = 1;
    particles = particles.filter((p) => p.life > 0);

    if (Date.now() - startedAt < duration || particles.length > 0) {
      requestAnimationFrame(tick);
    } else {
      canvas.remove();
    }
  }
  requestAnimationFrame(tick);
}

function initReadingProgressControl() {
  const enabled = isReadingProgressEnabled();
  el("readingAnimToggle").checked = enabled;
  window.addEventListener("scroll", handleScrollForReadingProgress, { passive: true });
}

// Warna biru pada tanda catatan kaki ("1a", "2", dst di dalam teks ayat --
// lihat js/footnotes.js & .footnote-marker di css/style.css). Disimpan
// PER PENGGUNA seperti pengaturan lain di file ini (lihat js/settings.js).
function isFootnoteAccentBlueEnabled() {
  return getSetting(currentUser, "footnoteAccentBlue") !== false;
}

function applyFootnoteAccentSetting(enabled) {
  document.body.classList.toggle("footnote-accent-off", !enabled);
}

function initFootnoteAccentControl() {
  const enabled = isFootnoteAccentBlueEnabled();
  if (el("footnoteAccentToggle")) el("footnoteAccentToggle").checked = enabled;
  applyFootnoteAccentSetting(enabled);
  // v69 -- nomor Strong KJV (pengaturan perangkat, lihat strongEnabled_() di js/footnotes.js)
  if (typeof strongEnabled_ === "function") {
    const on = strongEnabled_();
    if (el("strongToggle")) el("strongToggle").checked = on;
    document.body.classList.toggle("strong-off", !on);
  }
}

// Header di HP bisa melipat jadi 2-3 baris (lihat @media 640px di CSS)
// tergantung lebar layar/besar huruf antarmuka, jadi tingginya TIDAK selalu
// sama. Sidebar (laci daftar kitab) dulunya diset mulai dari paling atas
// layar (top:0) padahal header ada DI ATASNYA dengan z-index lebih tinggi
// -- akibatnya kitab pertama ("Kejadian") & judul "Perjanjian Lama" suka
// ketutup header dan tidak kelihatan/tidak bisa ditekan. Perbaikannya:
// ukur tinggi header sebenarnya lewat JS, simpan sebagai CSS variable
// --header-h, lalu sidebar (khusus tampilan HP) mulai persis di bawahnya.
function updateHeaderHeightVar() {
  const header = document.querySelector(".app-header");
  if (!header) return;
  document.documentElement.style.setProperty("--header-h", header.offsetHeight + "px");
  // book170: tinggi header SUNGGUHAN (body.reader-clean menimpa --header-h jadi 0) -- dipakai penanda pasal saat tombol dimunculkan
  document.documentElement.style.setProperty("--hdr-px", header.offsetHeight + "px");
}

// ------------------------------------------------------------
// 16) EVENT UI UMUM
// ------------------------------------------------------------
function closeSidebarOnMobile() {
  if (window.innerWidth <= 859) {
    el("sidebar").classList.remove("open");
    el("sidebarBackdrop").hidden = true;
  }
}

// Tombol ☰ di header: di HP membuka/menutup laci sidebar (perilaku lama),
// di layar lebar (komputer/tablet besar) menyembunyikan/menampilkan kolom
// daftar kitab supaya area baca lebih lebar — pilihan ini diingat untuk
// kunjungan berikutnya (localStorage).
const SIDEBAR_HIDDEN_KEY = "bible_app_sidebar_hidden_v1";
function toggleSidebar() {
  if (window.innerWidth <= 859) {
    el("sidebar").classList.toggle("open");
    el("sidebarBackdrop").hidden = !el("sidebar").classList.contains("open");
  } else {
    const hidden = document.body.classList.toggle("sidebar-hidden");
    localStorage.setItem(SIDEBAR_HIDDEN_KEY, hidden ? "1" : "0");
  }
}
function initSidebarCollapsedState() {
  if (localStorage.getItem(SIDEBAR_HIDDEN_KEY) === "1") {
    document.body.classList.add("sidebar-hidden");
  }
}

// Indikator kecil yang tampil melekat (sticky) di bagian atas layar saat
// pengguna menggulir ke bawah, menunjukkan kitab & pasal yang sedang dibaca
// sekarang (berguna di pasal panjang supaya tidak lupa sedang membaca apa).
let currentReadingLabel = "";
function updateCurrentReadingIndicator(label) {
  currentReadingLabel = label || "";
  const indEl = el("currentReadingIndicator");
  if (indEl) indEl.textContent = "📖 " + currentReadingLabel;
}
function handleScrollForReadingIndicator() {
  const indEl = el("currentReadingIndicator");
  if (!indEl || !currentReadingLabel) return;
  const readerVisible = !el("reader").hidden;
  indEl.hidden = !readerVisible || window.scrollY < 260;
}

function initUIEvents() {
  initSidebarCollapsedState();
  initGlobalOutlineSidebarButtons();

  updateHeaderHeightVar();
  window.addEventListener("resize", updateHeaderHeightVar);
  window.addEventListener("orientationchange", () => setTimeout(updateHeaderHeightVar, 200));
  // Header bisa berubah tinggi setelah font antarmuka/tema diganti atau
  // sesaat setelah halaman selesai memuat gambar/font web -- ukur ulang
  // sesaat kemudian supaya --header-h selalu akurat.
  setTimeout(updateHeaderHeightVar, 500);

  el("sidebarToggle").addEventListener("click", () => {
    toggleSidebar();
    updateHeaderHeightVar();
  });
  el("sidebarBackdrop").addEventListener("click", closeSidebarOnMobile);
  window.addEventListener("scroll", handleScrollForReadingIndicator, { passive: true });

  el("searchForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const query = el("searchInput").value;
    if (!query || !query.trim()) return;

    // MODE TAMU -- setiap kali tombol pencarian ditekan dihitung 1x,
    // dicek + dicatat PUSAT lewat Apps Script (lihat js/guest.js
    // checkAndLog() & apps-script/Code.gs type=guest_search). Kalau
    // sudah kena batas (10x/perangkat/hari ATAU 100x gabungan semua
    // tamu/hari), pencarian DIBATALKAN dan modal penjelasan muncul --
    // tidak lanjut ke handleSearch().
    if (CONFIG.GUEST_MODE_ENABLED && typeof Guest !== "undefined" && Guest.isGuest()) {
      const searchBtn = el("searchForm").querySelector(".search-btn");
      if (searchBtn) searchBtn.disabled = true;
      let result;
      try {
        result = await Guest.checkAndLog();
      } finally {
        if (searchBtn) searchBtn.disabled = false;
      }
      if (!result || !result.allowed) {
        Guest.showLimitReached(result || { reason: "daily", dailyLimit: CONFIG.GUEST_DAILY_LIMIT_PER_DEVICE, totalLimit: CONFIG.GUEST_TOTAL_DAILY_LIMIT });
        return;
      }
    }

    handleSearch(query);
    closeSidebarOnMobile();
  });

  if (el("guestBannerLoginBtn")) {
    el("guestBannerLoginBtn").addEventListener("click", () => {
      if (confirm("Keluar dari Mode Tamu untuk masuk / daftar akun?")) logout();
    });
  }

  el("planToggle").addEventListener("click", () => {
    showPlanPanel();
    closeSidebarOnMobile();
  });

  if (el("announcementBtn")) {
    el("announcementBtn").addEventListener("click", () => {
      el("moreMenu").hidden = true;
      showAnnouncementPanel();
      closeSidebarOnMobile();
    });
  }
  if (el("infoKamiBtn")) {
    el("infoKamiBtn").addEventListener("click", () => {
      el("moreMenu").hidden = true;
      if (typeof InfoKami !== "undefined") InfoKami.open();
      closeSidebarOnMobile();
    });
  }
  if (el("collectionsMenuBtn")) {
    el("collectionsMenuBtn").addEventListener("click", () => {
      el("moreMenu").hidden = true;
      showCollectionsPanel();
      closeSidebarOnMobile();
    });
  }
  if (el("kidungMenuBtn")) {
    el("kidungMenuBtn").addEventListener("click", () => {
      el("moreMenu").hidden = true;
      showKidungPanel();
      closeSidebarOnMobile();
    });
  }
  // BARU (6 Sep 2026, permintaan operator) -- lihat js/lifestudy.js untuk
  // seluruh logika panel ini (daftar 66 kitab, link asli bibleread.online,
  // catatan "terakhir dibaca" lokal per akun).
  if (el("lifeStudyMenuBtn")) {
    el("lifeStudyMenuBtn").addEventListener("click", () => {
      el("moreMenu").hidden = true;
      if (typeof showLifeStudyPanel === "function") showLifeStudyPanel();
      closeSidebarOnMobile();
    });
  }
  // Jalan pintas header (☝️ lihat index.html #kidungHeaderBtn) -- SEKARANG
  // jadi tombol TOGGLE 2 arah (permintaan 21 Agu 2026): saat sedang di
  // Alkitab tombolnya "🎵 Buka Kidung" (masuk ke Kidung), begitu sudah di
  // dalam Kidung tombol YANG SAMA berubah jadi "📖 Alkitab" (balik keluar
  // ke bacaan Alkitab terakhir) -- jadi tombol pill "📖 Alkitab" yang
  // dulu terpisah di setiap layar Kidung (kidungAlkitabButton(), dulu di
  // kidungTopRow()) sudah TIDAK dipasang lagi, cukup 1 tombol ini saja.
  // Tampilan tombolnya disinkronkan lewat syncKidungHeaderToggle() di
  // js/kidung-ui.js, dipanggil dari sini + showKidungPanel() + tiap kali
  // hideAllPanels() dipanggil (lihat di bawah).
  if (el("kidungHeaderBtn")) {
    el("kidungHeaderBtn").addEventListener("click", () => {
      if (el("moreMenu")) el("moreMenu").hidden = true;
      if (document.body.classList.contains("kidung-active")) {
        if (typeof goToAlkitabFromKidung === "function") goToAlkitabFromKidung();
      } else {
        showKidungPanel();
      }
      closeSidebarOnMobile();
    });
  }
  if (el("notesMenuBtn")) {
    el("notesMenuBtn").addEventListener("click", () => {
      el("moreMenu").hidden = true;
      showNotesMenuPanel();
      closeSidebarOnMobile();
    });
  }
  if (el("monitorBtn")) {
    el("monitorBtn").addEventListener("click", () => {
      el("moreMenu").hidden = true;
      showMonitorPanel();
      closeSidebarOnMobile();
    });
  }
  if (el("curhatBtn")) {
    el("curhatBtn").addEventListener("click", () => {
      el("moreMenu").hidden = true;
      showCurhatPanel();
      closeSidebarOnMobile();
    });
  }
  if (el("aiChatBtn")) {
    el("aiChatBtn").addEventListener("click", () => {
      el("moreMenu").hidden = true;
      showAiChatPanel();
      closeSidebarOnMobile();
    });
  }
  if (el("logViewerBtn")) {
    el("logViewerBtn").addEventListener("click", () => {
      el("moreMenu").hidden = true;
      showLogPanel();
      closeSidebarOnMobile();
    });
  }
  if (el("driveUsageBtn")) {
    // TAHAP 6 (ROADMAP-drive-sync.md) -- lihat showDriveUsagePanel() di atas.
    el("driveUsageBtn").addEventListener("click", () => {
      el("moreMenu").hidden = true;
      showDriveUsagePanel();
      closeSidebarOnMobile();
    });
  }
  if (el("mediaLibraryBtn")) {
    // BARU (11 Sep 2026) -- lihat js/media-library.js (MediaLibrary.open()).
    el("mediaLibraryBtn").addEventListener("click", () => {
      el("moreMenu").hidden = true;
      if (typeof MediaLibrary !== "undefined") MediaLibrary.open();
      closeSidebarOnMobile();
    });
  }
  if (el("langCheckBtn")) {
    el("langCheckBtn").addEventListener("click", () => {
      el("moreMenu").hidden = true;
      showLangCheckPanel();
      closeSidebarOnMobile();
    });
  }

  el("menuToggle").addEventListener("click", () => {
    el("moreMenu").hidden = !el("moreMenu").hidden;
  });
  document.addEventListener("click", (e) => {
    if (!el("moreMenu").hidden && !el("moreMenu").contains(e.target) && e.target !== el("menuToggle")) {
      el("moreMenu").hidden = true;
    }
  });

  // Dulu ada 2 tombol terpisah ("Sinkronkan ulang Alkitab" & "Unduh Data
  // Alkitab") yang ternyata memanggil fungsi persis sama begitu data lokal
  // sudah ada (kondisi normal) -- digabung jadi SATU tombol saja supaya
  // tidak membingungkan. Kalau data lokal masih kosong sama sekali,
  // otomatis diperlakukan sebagai unduhan PERTAMA KALI (pesan & progres
  // sesuai); kalau sudah ada data, ini jadi sinkron ulang biasa.
  el("resyncBtn").addEventListener("click", () => {
    el("moreMenu").hidden = true;
    confirmAndSync(!bibleData.length);
  });
  el("resyncUsersBtn").addEventListener("click", async () => {
    el("moreMenu").hidden = true;
    try {
      await syncUsersFromServer();
      // PENTING: syncUsersFromServer() cuma menulis data BARU (termasuk
      // kolom "Tipe"/premium & "Level") ke penyimpanan lokal (IndexedDB) --
      // tidak otomatis menyegarkan currentUserLevels/currentUserType milik
      // sesi yang SEDANG login di memori. Tanpa baris ini, pengguna yang
      // baru saja ditandai "premium" di Sheet TIDAK akan melihat tab
      // "🕘 Riwayat" atau perubahan level lain sampai logout-login ulang,
      // walau tombol ini sudah menarik data terbaru. Lihat isPremiumUser()
      // di js/levels.js & renderAiChatPanel() di js/aichat.js.
      if (currentUser) await resolveCurrentUserLevels(currentUser);
      updateStatusPanel();
      // Kalau panel AI Chat sedang terbuka saat resync ini ditekan, gambar
      // ulang supaya tab "🕘 Riwayat" langsung muncul/hilang sesuai status
      // premium TERBARU tanpa perlu menutup-buka panel lagi. Cache riwayat
      // lama (_aiChatState.historySessions) dikosongkan supaya kalau tab
      // Riwayat dibuka, datanya ditarik ulang dari server (bukan basi).
      if (el("aiChatPanel") && !el("aiChatPanel").hidden && typeof renderAiChatPanel === "function") {
        if (typeof _aiChatState !== "undefined") {
          _aiChatState.historySessions = null;
          _aiChatState.historyError = "";
        }
        renderAiChatPanel();
      }
      alert("Daftar pengguna berhasil disinkronkan ulang.");
    } catch (e) {
      alert("Gagal menyinkronkan daftar pengguna: " + e.message);
    }
  });
  // Tombol gabungan "🔄 Sinkronkan ulang" (syncAllBtn) ditangani js/sync-checklist.js
  el("readingAnimToggle").addEventListener("change", (e) => {
    setSetting(currentUser, "readingProgressAnimation", e.target.checked);
    resetReadingProgressFlags(); // supaya tidak langsung "nembak" toast kalau baru dinyalakan lagi
  });
  if (el("strongToggle")) {
    el("strongToggle").addEventListener("change", (e) => {
      if (typeof setStrongEnabled_ === "function") setStrongEnabled_(e.target.checked);
      // gambar ulang pasal yang sedang dibuka supaya nomor langsung muncul/hilang
      if (currentBookNum && currentChapter) renderChapter(currentBookNum, currentChapter, highlightVerse);
    });
  }
  if (el("footnoteAccentToggle")) {
    el("footnoteAccentToggle").addEventListener("change", (e) => {
      setSetting(currentUser, "footnoteAccentBlue", e.target.checked);
      applyFootnoteAccentSetting(e.target.checked);
    });
  }
  if (typeof wireBibleLangFilterUi === "function") wireBibleLangFilterUi();
  if (typeof wireDataDownloadUi_ === "function") wireDataDownloadUi_();
  if (typeof wireSoundFxDownloadUi_ === "function") wireSoundFxDownloadUi_();
  initChangePasswordUI();
  el("logoutBtn").addEventListener("click", () => {
    const guestNow = typeof Guest !== "undefined" && Guest.isGuest();
    const msg = guestNow
      ? "Keluar dari Mode Tamu? Anda akan kembali ke layar Masuk."
      : "Keluar dari aplikasi? Anda perlu memasukkan username & password lagi saat kembali.";
    if (confirm(msg)) logout();
  });
  initScrollTopFloatButton();
}

// ------------------------------------------------------------
// GANTI PASSWORD (menu ⋮) — kosongkan kedua kolom = tidak diganti sama
// sekali (tidak melakukan apa-apa, bukan error). Kalau diisi, harus diisi
// KEDUANYA dan harus SAMA PERSIS sebelum disimpan. Password baru dikirim
// ke Apps Script (tab "PasswordOverrides") supaya berlaku di HP/komputer
// lain juga, dan sekaligus disimpan cadangannya secara lokal di perangkat
// ini supaya bisa langsung dipakai login lagi walau sedang offline.
// ------------------------------------------------------------
function initChangePasswordUI() {
  const btn = el("changePasswordBtn");
  if (!btn) return;
  const newEl = el("changePasswordNew");
  const confirmEl = el("changePasswordConfirm");
  const msgEl = el("changePasswordMsg");

  function showMsg(text, isError) {
    msgEl.hidden = false;
    msgEl.textContent = text;
    msgEl.style.color = isError ? "var(--danger)" : "var(--petrol)";
  }

  btn.addEventListener("click", async () => {
    const a = newEl.value;
    const b = confirmEl.value;
    msgEl.hidden = true;

    // Kosong semua -> tidak ada perubahan sama sekali, bukan error.
    if (!a && !b) {
      showMsg("Kolom dikosongkan, password TIDAK diganti.", false);
      return;
    }
    if (!a || !b) {
      showMsg("Isi kedua kolom (password baru & pengulangannya) untuk mengganti password.", true);
      return;
    }
    if (a !== b) {
      showMsg("Password baru dan pengulangannya tidak sama. Coba lagi.", true);
      return;
    }
    if (a.length < 6 || a === CONFIG.PASSWORD_AWAL) {
      showMsg("Password baru minimal 6 karakter dan bukan password awal.", true);
      return;
    }
    if (!Sync.enabled()) {
      showMsg("Sinkronisasi (Apps Script) belum dikonfigurasi, jadi password tidak bisa diganti dari sini.", true);
      return;
    }

    btn.disabled = true;
    btn.textContent = "Menyimpan…";
    let lama = localStorage.getItem(passwordOverrideCacheKey(currentUser));
    if (!lama) lama = ((await LocalDB.getAllUsers()).find((u) => u.username === currentUser) || {}).password || "";
    const ok = await kirimPassword_(currentUser, a, lama);
    btn.disabled = false;
    btn.textContent = "Simpan Password Baru";

    if (ok) {
      // Simpan cadangan lokal juga supaya login berikutnya di perangkat ini
      // langsung bisa pakai password baru walau lagi offline.
      localStorage.setItem(passwordOverrideCacheKey(currentUser), a);
      newEl.value = "";
      confirmEl.value = "";
      showMsg("✓ Password berhasil diganti. Dipakai mulai login berikutnya.", false);
    } else {
      showMsg("Gagal menyimpan password baru. Periksa sambungan internet Anda, lalu coba lagi.", true);
    }
  });
}

// ------------------------------------------------------------
// TOMBOL MELAYANG "TOP" -- lihat #scrollTopFloatBtn di index.html.
// Muncul otomatis setelah scroll ke bawah SAAT sedang membaca pasal
// (article #reader terlihat), tap -> geser layar ke atas (sampai strip
// nomor ayat #verseJumpBar kelihatan lagi) supaya bisa langsung tap
// nomor/titik ayat tanpa scroll manual dulu. Posisi kiri/kanan-bawah
// pindah sendiri menjauhi menu yang sedang terbuka (laci daftar kitab
// di kiri / menu ⋮ di kanan) supaya tidak pernah ketutupan.
// ------------------------------------------------------------
function initScrollTopFloatButton() {
  const btn = el("scrollTopFloatBtn");
  if (!btn) return;

  // PERBAIKAN: tombol ini mulai dengan atribut HTML "hidden" di index.html
  // (supaya tidak kelihatan sekilas sebelum JS siap), tapi kode di bawah
  // ini SEBELUMNYA hanya menambah/melepas class ".visible" & TIDAK PERNAH
  // melepas atribut "hidden" itu sendiri. Karena CSS punya aturan
  // "[hidden] { display: none !important; }", !important itu SELALU
  // menang dari opacity/transform class ".visible" manapun -- akibatnya
  // tombol ini tidak akan pernah benar-benar muncul walau sudah discroll
  // sejauh apa pun. Dilepas SEKALI di sini, sesudahnya tampil/sembunyi
  // sepenuhnya diatur lewat class ".visible" saja (lihat updateVisibility()).
  btn.hidden = false;

  const SHOW_AFTER_PX = 260; // baru muncul setelah scroll turun sejauh ini

  function updatePosition() {
    const sidebarOpen = window.innerWidth <= 859 && el("sidebar") && el("sidebar").classList.contains("open");
    const moreMenuOpen = el("moreMenu") && !el("moreMenu").hidden;
    // Menu ⋮ ada di KANAN -> tombol pindah ke KIRI supaya tidak ketutupan.
    // Laci daftar kitab ada di KIRI -> tombol tetap/pindah ke KANAN.
    // Kalau kebetulan dua-duanya (jarang terjadi) -> ikut menu ⋮ (paling
    // sering dibuka saat sedang scroll baca) supaya tetap terlihat.
    const goLeft = moreMenuOpen && !sidebarOpen;
    btn.classList.toggle("pos-left", goLeft);
    btn.classList.toggle("pos-right", !goLeft);
  }

  function updateVisibility() {
    const readerVisible = el("reader") && !el("reader").hidden;
    if (!readerVisible) {
      btn.classList.remove("visible");
      return;
    }
    btn.classList.toggle("visible", window.scrollY > SHOW_AFTER_PX);
  }

  window.addEventListener("scroll", updateVisibility, { passive: true });
  window.addEventListener("resize", updatePosition);
  btn.addEventListener("click", () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  });

  // Pantau buka/tutup laci & menu ⋮ lewat MutationObserver (bukan menambah
  // listener di setiap tombol yang membuka/menutupnya satu-satu, supaya
  // tetap benar walau nanti ada tombol baru yang membuka/menutup menu yang
  // sama) -- lihat toggleSidebar()/closeSidebarOnMobile() (class "open"
  // di #sidebar) & menuToggle (atribut "hidden" di #moreMenu).
  if (el("sidebar")) {
    new MutationObserver(updatePosition).observe(el("sidebar"), { attributes: true, attributeFilter: ["class"] });
  }
  if (el("moreMenu")) {
    new MutationObserver(updatePosition).observe(el("moreMenu"), { attributes: true, attributeFilter: ["hidden"] });
  }
  // #reader ganti hidden/tidak setiap pindah menu (baca <-> panel lain) --
  // pantau juga supaya tombol langsung hilang begitu keluar dari halaman baca.
  if (el("reader")) {
    new MutationObserver(updateVisibility).observe(el("reader"), { attributes: true, attributeFilter: ["hidden"] });
  }

  updatePosition();
  updateVisibility();
}

// ------------------------------------------------------------
// MULAI
// ------------------------------------------------------------
// DIUBAH (20 Sep 2026) -- tiap inisialisasi dijalankan TERPISAH di dalam try/catch.
// Dulu satu berkas yang gagal dimuat (mis. presentation-studio.js) membuat
// `typeof PresentationStudio` melempar ReferenceError (const yang belum terisi),
// sehingga baris-baris sesudahnya -- Signup, UserApproval, AdminBell (NOTIFIKASI)
// -- tidak pernah dijalankan. Sekarang galat satu bagian hanya dicatat di Console
// dan bagian lain tetap hidup.
function safeInit_(name, fn) {
  try { fn(); } catch (e) { console.error("Inisialisasi gagal (" + name + "):", e); }
}
document.addEventListener("DOMContentLoaded", () => {
  safeInit_("initUIEvents", () => initUIEvents());
  safeInit_("initAuth", () => initAuth());
  safeInit_("Presentation", () => { if (typeof Presentation !== "undefined") Presentation.init(); });
  safeInit_("PresentationStudio", () => { if (typeof PresentationStudio !== "undefined") PresentationStudio.init(); });
  safeInit_("Signup", () => { if (typeof Signup !== "undefined") Signup.init(); });
  safeInit_("UserApproval", () => { if (typeof UserApproval !== "undefined") UserApproval.init(); });
  safeInit_("AdminBell", () => { if (typeof AdminBell !== "undefined") AdminBell.init(); });
  // BARU (21 Sep 2026) -- 🖍️ Penanda berkategori & ✏️ Edit Ayat Administrator
  safeInit_("Anno", () => { if (typeof Anno !== "undefined") Anno.init(); });
  safeInit_("BibleEdit", () => { if (typeof BibleEdit !== "undefined") BibleEdit.init(); });
  safeInit_("Revisi", () => { if (typeof Revisi !== "undefined") Revisi.init(); });
});
