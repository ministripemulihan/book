// ============================================================
//  MODE PRESENTASI 2 LAYAR (baru)
// ============================================================
// Fitur:
//  1. Toggle "1 Layar" (biasa, seperti sekarang) <-> "2 Layar" (menu ⋮ ->
//     panel "🖥️ Mode Presentasi"). Saat diaktifkan, membuka jendela BARU
//     (present.html) yang isinya bisa dikendalikan dari jendela utama.
//     Jendela utama TETAP bebas mencari/membaca seperti biasa -- kirim ke
//     Layar 2 hanya terjadi saat tombol kirim ditekan (bukan otomatis
//     tiap pindah ayat), supaya bisa "menyiapkan" tayangan berikutnya
//     tanpa mengganggu apa yang sedang tampil di layar proyektor.
//  2. Tombol "📤" kecil di tiap ayat (muncul HANYA saat mode 2 Layar
//     aktif, di sebelah tombol salin 📋) -- kirim ayat itu ke Layar 2.
//  3. Kotak "Tulisan Bebas" di panel Mode Presentasi -- ketik apa saja,
//     kirim ke Layar 2, dan bisa DISIMPAN untuk dipakai lagi kapan saja
//     (disimpan lokal di perangkat ini, localStorage).
//  4. Kotak pratinjau (preview) di jendela utama yang mencerminkan persis
//     apa yang sedang tampil di Layar 2, supaya operator tidak perlu
//     bolak-balik lihat proyektor.
//
// Khusus pengguna yang SUDAH LOGIN (bukan Mode Tamu) -- lihat
// refreshGuestGate(), dipanggil dari applyGuestModeUi() di js/app.js.
// ============================================================

const Presentation = (() => {
  const MODE_KEY = "bible_app_present_mode_v1"; // "1" | "2"
  const SAVED_KEY = "bible_app_present_saved_texts_v1";
  const WIN_NAME = "bibleAppPresentWindow2";
  // Ukuran/rasio Layar 2 yang dipilih di Studio Presentasi (16:9 / 4:3 +
  // resolusi detail, lihat js/presentation-studio.js: SCREEN_RES_KEY).
  // Dibaca langsung dari localStorage (bukan lewat referensi ke modul
  // PresentationStudio) supaya file ini tetap bisa dipakai sendirian
  // (mis. panel ⋮ biasa di HP, yang tidak memuat Studio sama sekali).
  const SCREEN_RES_KEY = "bible_app_studio_screen_res_v1";
  const DEFAULT_SCREEN_W = 1280;
  const DEFAULT_SCREEN_H = 720;

  let winRef = null;
  let lastPayload = null; // { type: "verse"|"text"|"clear", ref, text }
  // BARU (26 Sep 2026, permintaan operator "🚫 Dilarang lihat HP/bicara
  // selama Beribadah, bukan efek sekali tembak, tapi muncul TERUS seperti
  // logo") -- badge overlay PERSISTEN (lihat OVERLAY_TYPES & catatan
  // panjang postRaw() di bawah, & showFocusModeBadge_()/present.html) --
  // status nyala/mati TERAKHIR disimpan di sini (terpisah dari
  // `lastPayload`, pola SAMA seperti overlay lain: theme/warta/dst) supaya
  // kalau Layar 2 ditutup lalu dibuka ulang, badge-nya ikut otomatis
  // muncul lagi tanpa operator perlu menekan tombolnya sekali lagi.
  let lastFocusMode_ = null;
  let lastCornerLogo_ = null; // BARU (18 Okt 2026, book178) -- status Logo Pojok Kiri Atas, dikirim ulang saat Layar 2 dibuka ulang
  let pollTimer = null;
  // BARU (10 Sep 2026, sesi ke-10, "Monitor 3 -- Monitor Pembicara") --
  // jendela KE-3, TERPISAH TOTAL dari winRef (Layar 2, yang dilihat
  // jemaat). Pola ready/antrean pesannya SENGAJA disalin identik dari
  // winRef/winReady/msgQueue di bawah (lihat sendToWindow/flushQueue) --
  // monitor.html mengabari "speaker_ready" begitu siap (persis
  // "present_ready" milik Layar 2), supaya status pertama yang terkirim
  // SEBELUM halaman itu selesai dimuat tidak hilang begitu saja.
  let monitorWinRef = null;
  let monitorReady = false;
  let monitorMsgQueue = [];
  let monitorPollTimer = null;
  const MONITOR_WIN_NAME = "bibleAppMonitorWindow3";
  // Layar 2 (present.html) butuh waktu untuk memuat skripnya sendiri
  // setelah window.open() -- kirim pesan SEBELUM itu selesai membuat
  // pesan hilang begitu saja (contoh nyata: timer "Mulai"/"X" tidak
  // pernah sampai kalau Layar 2 baru saja dibuka). winReady jadi true
  // hanya setelah present.html mengabari "present_ready"; sebelum itu,
  // semua pesan ditahan dulu di msgQueue lalu dikirim berurutan begitu
  // siap -- jadi tidak ada perintah timer/warta/dll yang hilang.
  let winReady = false;
  let msgQueue = [];

  function sendToWindow(payload) {
    if (!winRef || winRef.closed) return;
    if (winReady) {
      winRef.postMessage({ source: "bibleAppPresenter", payload }, location.origin);
    } else {
      msgQueue.push(payload);
    }
  }

  function flushQueue() {
    if (!winRef || winRef.closed) { msgQueue = []; return; }
    while (msgQueue.length) {
      winRef.postMessage({ source: "bibleAppPresenter", payload: msgQueue.shift() }, location.origin);
    }
  }

  function isTwoScreenMode() {
    return localStorage.getItem(MODE_KEY) === "2";
  }

  function el(id) {
    return document.getElementById(id);
  }

  // ------------------------------------------------------------
  // Ukuran jendela Layar 2 -- dibaca dari resolusi tersimpan (Studio
  // Presentasi), lalu diskalakan turun (menjaga rasio) supaya tidak
  // pernah melebihi area layar yang tersedia di perangkat operator.
  // ------------------------------------------------------------
  function getStoredScreenSize() {
    let w = DEFAULT_SCREEN_W, h = DEFAULT_SCREEN_H;
    try {
      const raw = localStorage.getItem(SCREEN_RES_KEY);
      if (raw) {
        const r = JSON.parse(raw);
        if (r && Number(r.w) > 0 && Number(r.h) > 0) { w = Number(r.w); h = Number(r.h); }
      }
    } catch (e) {}
    return { w, h };
  }

  function clampToScreen(w, h) {
    const maxW = Math.max(320, (window.screen.availWidth || 1280) - 60);
    const maxH = Math.max(240, (window.screen.availHeight || 800) - 80);
    const scale = Math.min(1, maxW / w, maxH / h);
    return { width: Math.round(w * scale), height: Math.round(h * scale) };
  }

  function getDesiredWindowSize() {
    const { w, h } = getStoredScreenSize();
    return clampToScreen(w, h);
  }

  // Bentuk (rasio) kotak pratinjau ("#presentPreviewBox" di panel ⋮ biasa
  // dan "#psPreviewBoxWrap" di Studio Presentasi) dikunci lewat CSS var
  // ini, diperbarui otomatis begitu Layar 2 melaporkan ukurannya yang
  // SUNGGUH aktif (lihat "present_geometry" di present.html) -- jadi
  // preview SELALU sama bentuk dengan Layar 2 sesungguhnya, tanpa
  // operator perlu memilih resolusi apa pun secara manual.
  //
  // PERBAIKAN (28 Agu 2026, laporan operator): rasio kotak (bentuknya)
  // sudah lama akurat, TAPI ukuran huruf di dalamnya TERNYATA masih
  // bisa meleset dari Layar 2 sungguhan -- inilah sebab kotak pratinjau
  // sering terlihat "kepotong"/perlu discroll padahal isi yang SAMA
  // muat sempurna tanpa terpotong di Layar 2 asli. Penyebabnya: rumus
  // #ref/#text di present.html memakai `clamp(min, N vw/vh, MAKS px)`
  // -- di layar/proyektor lebar (>~1200px, umum utk Layar 2), bagian
  // "N vw/vh"-nya SERING keburu lebih besar dari batas atas (mis. 68px
  // utk #text), jadi yang sungguh dipakai Layar 2 ya batas atas itu,
  // BUKAN proporsi murni N%. Kotak pratinjau Studio jauh lebih kecil
  // dari Layar 2, jadi versi cqw/cqh-nya (lihat css/style.css) nyaris
  // TIDAK PERNAH mentok ke batas atas yang sama -- akibatnya kotak
  // pratinjau memakai huruf RELATIF LEBIH BESAR (dibanding lebarnya
  // sendiri) daripada Layar 2 sungguhan, sehingga baris kalimat patah
  // lebih banyak & makan lebih banyak ruang vertikal -> terlihat
  // "kepotong"/perlu discroll di pratinjau walau Layar 2 asli baik-baik
  // saja. Perbaikannya: setiap kali ukuran Layar 2 yang SUNGGUH aktif
  // diketahui, hitung ULANG persentase yang SUNGGUH DIPAKAI di sana
  // (setelah kena batas atas px, kalau kena) lalu simpan sebagai
  // variabel CSS baru (--ps-*-pct) -- css/style.css memakai variabel
  // ini (bukan lagi angka clamp tetap) supaya proporsi hurufnya SELALU
  // sama persis dengan yang SUNGGUH dipakai Layar 2 saat itu, apa pun
  // ukuran kotak pratinjau/Layar 2-nya.
  function effectivePct(minPx, vPct, maxPx, dimensionPx) {
    const raw = (vPct / 100) * dimensionPx;
    const used = Math.min(maxPx, Math.max(minPx, raw));
    return (used / dimensionPx) * 100;
  }
  function applyPreviewRatio(w, h) {
    if (!(w > 0) || !(h > 0)) return;
    document.documentElement.style.setProperty("--ps-preview-ratio", `${w} / ${h}`);
    // Beri tahu Studio (js/presentation-studio.js) supaya splitter pratinjau
    // menghitung ULANG batas atasnya -- rasio Layar 2 yang baru bisa
    // membuat lebar/tinggi maksimum kotak "Berikutnya"/"Tayang" berubah
    // (lihat wirePreviewResize()/maxRowByWidth()), jadi ukuran yang sedang
    // dipakai perlu disesuaikan lagi supaya tidak jadi penyok.
    try { window.dispatchEvent(new CustomEvent("ps-preview-ratio-changed")); } catch (e) {}
    const root = document.documentElement.style;
    root.setProperty("--ps-text-pct", effectivePct(28, 4.6, 68, w).toFixed(3));
    root.setProperty("--ps-ref-pct", effectivePct(16, 2.4, 30, w).toFixed(3));
    root.setProperty("--ps-ref-margin-pct", effectivePct(14, 2.4, 34, h).toFixed(3));
    // Simpan sebagai "ukuran terakhir yang diketahui" supaya lain kali
    // Layar 2 dibuka, ukurannya melanjutkan dari yang terakhir dipakai
    // (bukan selalu balik ke ukuran bawaan 1280×720).
    try { localStorage.setItem(SCREEN_RES_KEY, JSON.stringify({ w, h })); } catch (e) {}
  }

  // ------------------------------------------------------------
  // Buka / tutup Layar 2
  // ------------------------------------------------------------
  // BARU (17 Okt 2026, book173, permintaan operator) -- POSISI jendela Layar 2: tengah / atas / bawah.
  // Dulu posisi dibiarkan ditentukan browser (di komputer lain bisa muncul di bawah/di luar layar & tidak
  // ketemu). Sekarang bawaan = TENGAH layar, bisa diganti lewat tombol ⬆️ ◼ ⬇️ di header Studio
  // (berlaku langsung kalau Layar 2 sedang terbuka; kalau belum, dipakai saat dibuka). Pilihan diingat.
  const WIN_POS_KEY = "bible_app_layar2_pos_v1";
  function getWindowPosition() {
    try { const v = localStorage.getItem(WIN_POS_KEY); if (v === "top" || v === "bottom" || v === "center") return v; } catch (e) {}
    return "center";
  }
  function calcWindowPos(width, height, pos) {
    const sc = window.screen || {};
    const aL = sc.availLeft || 0, aT = sc.availTop || 0;
    const aW = sc.availWidth || 1280, aH = sc.availHeight || 800;
    const left = Math.max(aL, Math.round(aL + (aW - width) / 2));
    let top;
    if (pos === "top") top = aT;
    else if (pos === "bottom") top = Math.max(aT, aT + aH - height);
    else top = Math.max(aT, Math.round(aT + (aH - height) / 2));
    return { left, top };
  }
  function applyWindowPosition() {
    if (!winRef || winRef.closed) return;
    try {
      const w = winRef.outerWidth || winRef.innerWidth || 800, h = winRef.outerHeight || winRef.innerHeight || 600;
      const { left, top } = calcWindowPos(w, h, getWindowPosition());
      winRef.moveTo(left, top);
    } catch (e) { /* browser membatasi moveTo: abaikan */ }
  }
  function setWindowPosition(pos) {
    if (pos !== "top" && pos !== "bottom" && pos !== "center") pos = "center";
    try { localStorage.setItem(WIN_POS_KEY, pos); } catch (e) {}
    applyWindowPosition();
    try { window.dispatchEvent(new CustomEvent("present-window-position", { detail: { pos } })); } catch (e) {}
  }

  // book174 -- posisi TULISAN di dalam Layar 2 (atas/tengah/bawah). Disimpan di localStorage (satu origin dengan
  // present.html, jadi jendela Layar 2 membacanya sendiri saat dibuka) + dikirim langsung kalau Layar 2 sedang terbuka.
  const VPOS_KEY = "bible_app_layar2_vpos_v1";
  function getContentPosition() {
    try { const v = localStorage.getItem(VPOS_KEY); if (v === "top" || v === "bottom") return v; } catch (e) {}
    return "center";
  }
  function setContentPosition(pos) {
    if (pos !== "top" && pos !== "bottom") pos = "center";
    try { localStorage.setItem(VPOS_KEY, pos); } catch (e) {}
    if (winRef && !winRef.closed) { try { postRaw({ type: "vpos", pos }); } catch (e) {} }
    try { window.dispatchEvent(new CustomEvent("present-content-position", { detail: { pos } })); } catch (e) {}
  }

  function openWindow() {
    if (winRef && !winRef.closed) {
      winRef.focus();
      return;
    }
    winReady = false;
    msgQueue = [];
    const { width, height } = getDesiredWindowSize();
    const pos = calcWindowPos(width, height, getWindowPosition());
    winRef = window.open(
      "present.html",
      WIN_NAME,
      `width=${width},height=${height},left=${pos.left},top=${pos.top},menubar=no,toolbar=no,location=no,status=no`
    );
    startPolling();
  }

  // Ubah ukuran Layar 2 yang SEDANG terbuka supaya langsung menyesuaikan
  // begitu operator mengganti pilihan resolusi di Studio -- tanpa perlu
  // menutup & membuka ulang jendelanya. Beberapa browser membatasi
  // resizeTo() untuk jendela yang tidak dibuka lewat skrip; karena
  // Layar 2 selalu dibuka lewat window.open() di atas, ini pada
  // umumnya berhasil, tapi tetap dibungkus try/catch untuk jaga-jaga.
  function resizeWindow(w, h) {
    if (!winRef || winRef.closed) return;
    const { width, height } = clampToScreen(w, h);
    try { winRef.resizeTo(width, height); } catch (e) {}
    try { const pp = calcWindowPos(width, height, getWindowPosition()); winRef.moveTo(pp.left, pp.top); } catch (e) {}
  }

  function closeWindow() {
    stopPolling();
    if (winRef && !winRef.closed) {
      try { winRef.close(); } catch (e) {}
    }
    winRef = null;
    winReady = false;
    msgQueue = [];
  }

  function startPolling() {
    stopPolling();
    pollTimer = setInterval(() => {
      if (winRef && winRef.closed) {
        winRef = null;
        winReady = false;
        msgQueue = [];
        updateStatusUi();
      }
    }, 1000);
  }
  function stopPolling() {
    if (pollTimer) { clearInterval(pollTimer); pollTimer = null; }
  }

  // ------------------------------------------------------------
  // BARU (10 Sep 2026, sesi ke-10, "Monitor 3 -- Monitor Pembicara") --
  // buka/tutup/kirim ke jendela ke-3 (monitor.html). Polanya SENGAJA
  // dibuat SEPARALEL dengan openWindow()/closeWindow()/startPolling()
  // di atas (Layar 2) -- supaya siapa pun yang membaca kode ini nanti
  // langsung kenal polanya, tinggal baca 1x saja. Jendela ini TIDAK
  // wajib terbuka -- kalau operator tidak pernah menekan tombolnya,
  // monitorWinRef tetap null selamanya dan postMonitor() di bawah jadi
  // no-op murah (1 pengecekan if, tidak ada overhead berarti).
  // ------------------------------------------------------------
  function openMonitorWindow() {
    if (monitorWinRef && !monitorWinRef.closed) {
      monitorWinRef.focus();
      return;
    }
    monitorReady = false;
    monitorMsgQueue = [];
    monitorWinRef = window.open(
      "monitor.html",
      MONITOR_WIN_NAME,
      "width=900,height=560,menubar=no,toolbar=no,location=no,status=no"
    );
    startMonitorPolling();
  }
  function closeMonitorWindow() {
    stopMonitorPolling();
    if (monitorWinRef && !monitorWinRef.closed) {
      try { monitorWinRef.close(); } catch (e) {}
    }
    monitorWinRef = null;
    monitorReady = false;
    monitorMsgQueue = [];
  }
  function isMonitorWindowOpen() {
    return !!(monitorWinRef && !monitorWinRef.closed);
  }
  function startMonitorPolling() {
    stopMonitorPolling();
    monitorPollTimer = setInterval(() => {
      if (monitorWinRef && monitorWinRef.closed) {
        monitorWinRef = null;
        monitorReady = false;
        monitorMsgQueue = [];
      }
    }, 1000);
  }
  function stopMonitorPolling() {
    if (monitorPollTimer) { clearInterval(monitorPollTimer); monitorPollTimer = null; }
  }
  // Kirim status "Sekarang"/"Selanjutnya" ke Monitor 3 -- `next: null`
  // (atau tidak diisi) berarti item aktif di Kumpulan Ayat SUDAH yang
  // TERAKHIR, monitor.html sendiri yang menampilkan layar hitam
  // "END OF SLIDE" untuk kasus itu (lihat monitor.html). TIDAK membuka
  // jendela otomatis (beda dari postRaw() Layar 2 di atas) -- Monitor 3
  // memang opsional, cuma dipakai kalau operatornya SENGAJA membukanya
  // lewat tombol "🖥️③ Monitor Pembicara".
  function postMonitorStatus(current, next, currentBody, nextBody, no, total) {
    if (!monitorWinRef || monitorWinRef.closed) return;
    const payload = {
      source: "bibleAppPresenter", type: "speaker_status",
      current: current || "", next: next || null, no: no || 0, total: total || 0,
      // BARU (10 Sep 2026, lanjutan) -- isi lengkap (bukan cuma
      // ref/judul), lihat catatan panjang di pushMonitorStatus_()
      // js/presentation-studio.js.
      currentBody: currentBody || "", nextBody: nextBody || "",
    };
    if (monitorReady) {
      try { monitorWinRef.postMessage(payload, location.origin); } catch (e) {}
    } else {
      monitorMsgQueue.push(payload);
    }
  }
  function flushMonitorQueue() {
    if (!monitorWinRef || monitorWinRef.closed) { monitorMsgQueue = []; return; }
    while (monitorMsgQueue.length) {
      try { monitorWinRef.postMessage(monitorMsgQueue.shift(), location.origin); } catch (e) { break; }
    }
  }
  // BARU (10 Sep 2026, lanjutan) -- pengiriman generik ke Monitor 3,
  // dipakai untuk hal LAIN selain status teks Sekarang/Selanjutnya di
  // atas (postMonitorStatus). Sekarang dipakai untuk mengirim CUPLIKAN
  // VIDEO (YouTube/Video Lokal) yang sedang tayang di Layar 2, supaya
  // pembicara juga bisa MELIHAT videonya di Monitor 3 -- SELALU tanpa
  // suara (lihat monitor.html: elemen video/iframe di sana dipaksa
  // `muted`, terlepas dari status mute/unmute Layar 2) -- suara yang
  // sesungguhnya (untuk jemaat) TETAP hanya dari Layar 2/sound system
  // venue, logiknya SAMA SEKALI TIDAK diubah oleh fitur ini. Pola
  // antre/kirimnya SAMA persis dengan postMonitorStatus() di atas.
  function postMonitorRaw(payload) {
    if (!monitorWinRef || monitorWinRef.closed) return;
    const full = Object.assign({ source: "bibleAppPresenter" }, payload);
    if (monitorReady) {
      try { monitorWinRef.postMessage(full, location.origin); } catch (e) {}
    } else {
      monitorMsgQueue.push(full);
    }
  }
  // `data`: { kind: "none" } untuk menyembunyikan area video (konten
  // yang sedang tayang bukan video -- ayat/kidung/teks/gambar/peta/dst),
  // { kind: "youtube", embedUrl } untuk video YouTube, atau
  // { kind: "localvideo", blob, name } untuk Video Lokal (berkas MP4
  // dikirim APA ADANYA lewat postMessage -- didukung browser modern
  // untuk jendela SATU ORIGIN seperti ini, tidak perlu diunggah kemana
  // pun, tetap 100% offline untuk berkas lokal).
  function postMonitorVideo(data) {
    postMonitorRaw({ type: "speaker_video", kind: (data && data.kind) || "none", embedUrl: (data && data.embedUrl) || "", blob: (data && data.blob) || null, name: (data && data.name) || "", autoplay: !(data && data.autoplay === false) });
  }
  // Meneruskan kontrol PLAY/PAUSE/STOP Video Lokal supaya pratinjau di
  // Monitor 3 tetap SINKRON posisinya dengan Layar 2 -- SENGAJA TIDAK
  // dipakai untuk aksi "mute"/"unmute" (monitor selalu senyap, lihat
  // catatan di atas), jadi js/presentation-studio.js hanya memanggil ini
  // untuk action "play"/"pause"/"stop".
  function postMonitorVideoControl(action) {
    postMonitorRaw({ type: "speaker_video_control", action: action || "" });
  }

  // ------------------------------------------------------------
  // Kirim konten ke Layar 2 + perbarui pratinjau di jendela utama
  // ------------------------------------------------------------
  // book257: konten TERAKHIR dari Kumpulan Ayat / ayat / kidung / teks / slide (BUKAN jam, logo, layar hitam, atau kosong) -- dipakai Alt+7
  // ("kembali ke tayangan terakhir") setelah Layar 2 dipakai untuk Timer / Stopwatch / Jam besar.
  let lastContentPayload_ = null;
  const NOT_CONTENT_TYPES_ = ["timerclock", "logo", "black", "clear", "bgmaster", "effect", "mode", "map"];
  function trackContent_(payload) {
    if (payload && payload.type && NOT_CONTENT_TYPES_.indexOf(payload.type) === -1 && OVERLAY_TYPES.indexOf(payload.type) === -1) lastContentPayload_ = payload;
  }
  function resendLastContent() {
    if (!lastContentPayload_) return false;
    post(Object.assign({}, lastContentPayload_, { navDir: undefined }));
    return true;
  }
  function post(payload) {
    lastPayload = payload;
    trackContent_(payload);
    renderPreview(payload);
    sendToWindow(payload);
  }

  // v57 (15 Okt 2026): parameter `extra` OPSIONAL pada 3 pengirim ayat di bawah
  // (mis. { notes: [...] } -- Notes ayat di Layar 2). Tidak diisi = payload
  // PERSIS seperti sebelumnya.
  function sendVerse(v, bookLabel, extra) {
    if (!isTwoScreenMode()) return;
    if (!winRef || winRef.closed) openWindow();
    const ref = `${bookLabel || v.bookName || ""} ${v.chapter}:${v.verse}`.trim();
    post(Object.assign({ type: "verse", ref, text: (typeof verseDisplayText === "function" ? verseDisplayText(v) : v.text) }, extra || {})); // v69: + nomor Strong KJV
    flashSendFeedback();
  }

  // Sama seperti sendVerse(), tapi untuk beberapa versi/terjemahan
  // sekaligus (checklist versi di Studio Presentasi) -- `versions` adalah
  // [{ code, label, text }, ...]. present.html menyusunnya sebagai
  // beberapa blok bertumpuk, masing-masing dengan label singkat versi
  // (mis. "ITB", "ENG-RCV") di depan teksnya, mirip 1 pasal berbahasa
  // ganda di aplikasi Alkitab pada umumnya.
  function sendVerseMulti(ref, versions, extra) {
    if (!isTwoScreenMode()) return;
    if (!winRef || winRef.closed) openWindow();
    post(Object.assign({ type: "verse", ref, texts: versions }, extra || {}));
    flashSendFeedback();
  }

  // BARU (18 Sep 2026, permintaan operator "gabung beberapa ayat jadi 1
  // slide, bukan 1 ayat 1 slide terus") -- sama seperti sendVerse(),
  // TAPI `ref` & `text` sudah bentuk AKHIR siap tayang (bisa gabungan
  // beberapa ayat/pasal/kitab berbeda sekaligus dalam 1 slide) --
  // dipakai combineVerseGroupForSlide() (js/presentation-studio.js &
  // js/app.js) untuk item Kumpulan Ayat bertipe "verse" yang punya
  // `verseIds` (lebih dari 1 ayat digabung), TIDAK dibangun ulang dari
  // 1 objek v.bookName/chapter/verse tunggal seperti sendVerse().
  function sendVerseCombined(ref, text, extra) {
    if (!isTwoScreenMode()) return;
    if (!winRef || winRef.closed) openWindow();
    post(Object.assign({ type: "verse", ref, text }, extra || {}));
    flashSendFeedback();
  }

  function sendFreeText(text, align) {
    if (!text || !text.trim()) return;
    if (!isTwoScreenMode()) return;
    if (!winRef || winRef.closed) openWindow();
    // BARU (7 Sep 2026, permintaan operator) -- `align` opsional (kiri/
    // tengah/kanan/justify), dipakai panel 📢 Pengumuman (Studio
    // Presentasi) untuk mengirim rata teks yang dipilih ke Layar 2 --
    // lihat present.html (kind "text") yang membaca data.align. Tidak
    // diisi = tetap "text" polos seperti sebelumnya (bawaan lama, dibaca
    // sebagai "center" di sisi Layar 2).
    const payload = { type: "text", text: text.trim() };
    if (align) payload.align = align;
    post(payload);
    flashSendFeedback();
  }

  // Kirim 1 slide Kidung (bait + koor milik slide itu) ke Layar 2 --
  // dipakai js/presentation-studio.js (tab "🎵 Kidung / Hymn" & item
  // kumpulan bertipe "kidung", lihat sendGenericItemLive()/sendKidungSlide()
  // di sana). `data`: { ref, bait: [{noBait,teks}], koorTeks }. Dikirim
  // sebagai payload BARU ("kidung", bukan "text" polos) supaya
  // present.html bisa menyorot baris koornya warna kuning terpisah dari
  // bait, meniru tampilan mockup (lihat #kidungKoor di present.html) --
  // kalau cuma digabung jadi 1 blok teks polos, pembedaan warna itu
  // tidak mungkin dilakukan.
  function sendKidung(data) {
    if (!data) return;
    if (!isTwoScreenMode()) return;
    if (!winRef || winRef.closed) openWindow();
    // BARU (4 Sep 2026) -- pengarang/birama/jumlahBait diteruskan apa
    // adanya ke present.html (kosong/0 kalau memang tidak ada) supaya
    // baris kecil "Pengarang Birama (N Bait)" bisa disusun di sana, lihat
    // showMain() kind "kidung" di present.html.
    post({
      type: "kidung", ref: data.ref || "", bait: data.bait || [], koorTeks: data.koorTeks || null,
      pengarang: data.pengarang || "", birama: data.birama || "", jumlahBait: data.jumlahBait || 0,
      // BARU (13 Sep 2026, permintaan operator) -- "Koor di tengah"
      // (lihat showMain() kind "kidung" di present.html & koorMid di
      // splitKidungIntoSlides()/js/kidung.js).
      koorMid: !!data.koorMid,
    });
    flashSendFeedback();
  }

  function clearScreen() {
    post({ type: "clear" });
  }

  // Kirim payload APA SAJA ke Layar 2 (dipakai js/presentation-studio.js
  // untuk tipe baru: theme/warta/footnote/timer/black/logo/pointer/pen).
  // Tidak menimpa `lastPayload` untuk tipe "overlay" (theme/warta/
  // footnote/timer/pointer/pen) supaya "kirim ulang konten terakhir"
  // saat Layar 2 dibuka ulang tetap berupa konten utama (verse/text/
  // black/logo), bukan overlay sesaat.
  // PERBAIKAN (4 Sep 2026, audit roadmap Bagian 4): "sc_control"
  // (Play/Pause SoundCloud dari Studio) HARUS ikut masuk daftar ini,
  // sama seperti "yt_control" -- kalau tidak, tiap klik tombol
  // ▶️/⏸️ SoundCloud akan MENIMPA `lastPayload` (yang seharusnya
  // tetap berisi {type:"soundcloud", trackUrl:...}) dengan payload
  // kontrolnya sendiri, sehingga "kirim ulang konten terakhir" saat
  // Layar 2 dibuka ulang jadi salah (mengirim ulang perintah play/
  // pause, bukan trek SoundCloud-nya).
  // PERBAIKAN (7 Sep 2026, laporan operator "pesan posisi Tengah aneh") --
  // "msgmid" (lapisan pesan posisi Tengah, lihat js/presentation-studio.js
  // wireMessage()) SEBELUMNYA tidak ikut terdaftar di sini -- akibatnya
  // postRaw() di bawah menganggapnya sebagai konten UTAMA biasa (bukan
  // lapisan mengambang), lalu menimpa `lastPayload` dengan overlay pesan
  // itu. Efeknya: begitu Layar 2 dibuka ulang / disegarkan, yang dikirim
  // ulang sebagai "konten terakhir" adalah overlay pesan (kadang malah
  // yang show:false dari hideAllMessageBars_()), bukan ayat/kidung/dst
  // yang sesungguhnya sedang tayang. "warta" & "footnote" (Atas & Bawah)
  // sudah benar terdaftar dari awal -- "msgmid" (Tengah) yang terlewat.
  // PERBAIKAN (18 Sep 2026, ikut ditemukan saat menambah Audio Latar MP3
  // kidung) -- "yt_bg"/"yt_bg_control"/"yt_bg_clear" (Audio Latar YouTube,
  // sudah ada sebelumnya) TERNYATA belum pernah didaftarkan di sini, sama
  // seperti "msgmid" dulu (lihat catatan PERBAIKAN di atas) -- akibatnya
  // tiap kali operator menekan Play/Pause/dst audio latar, `lastPayload`
  // ikut tertimpa payload kontrol itu, jadi "kirim ulang konten terakhir"
  // saat Layar 2 dibuka ulang salah (bukan ayat/kidung yg sesungguhnya
  // sedang tayang). "mp3_bg"/"mp3_bg_control"/"mp3_bg_clear" (BARU, Audio
  // Latar MP3) ikut didaftarkan sekalian di sini dari awal.
  // BARU (19 Sep 2026) -- "sc_bg"/"sc_bg_control"/"sc_bg_clear" (Audio Latar
  // SoundCloud) ikut didaftarkan di sini dari awal, alasannya SAMA dengan
  // yt_bg/mp3_bg di atas (tidak boleh menimpa `lastPayload`).
  // BARU (18 Sep 2026 v6) -- "yt_bg_armed" (badge kecil "🎵 Tekan panah
  // lagi" di Layar 2, lihat setYtArmedIndicator_() js/presentation-studio.js
  // & present.html) ikut didaftarkan di sini dari awal, SAMA seperti
  // yt_bg/yt_bg_control dkk di atas -- supaya TIDAK menimpa `lastPayload`
  // (lihat catatan PERBAIKAN panjang di atas persis utk alasan yang sama).
  // BARU (26 Sep 2026) -- "focusmode" (badge "🚫 Dilarang HP/Bicara")
  // ditambahkan ke daftar overlay, pola SAMA persis dengan theme/warta/dst
  // di atas -- supaya toggle nyala/mati badge ini TIDAK menimpa
  // `lastPayload` (yang harus tetap berisi ayat/kidung/dst yang
  // sesungguhnya sedang tayang).
  const OVERLAY_TYPES = ["theme", "warta", "footnote", "msgmid", "timer", "stopwatch", "pointer", "pen", "magnify", "yt_control", "sc_control", "yt_bg", "yt_bg_control", "yt_bg_clear", "yt_bg_armed", "mp3_bg", "mp3_bg_control", "mp3_bg_clear", "sc_bg", "sc_bg_control", "sc_bg_clear", "focusmode", "vpos", "cornerlogo", "annoverlay"];
  function postRaw(payload) {
    if (!isTwoScreenMode()) return;
    if (payload.type === "cornerlogo") lastCornerLogo_ = payload; // book178
    if (payload.type === "focusmode") lastFocusMode_ = payload; // BARU (26 Sep 2026) -- lihat catatan panjang di deklarasi lastFocusMode_
    if (!winRef || winRef.closed) {
      // Overlay (pointer/pen/tick timer) tidak perlu memaksa buka jendela
      // baru berkali-kali; hanya buka untuk aksi yang jelas disengaja.
      if (OVERLAY_TYPES.indexOf(payload.type) === -1 || payload.type === "theme" || payload.type === "timer" || payload.type === "stopwatch" || payload.type === "warta" || payload.type === "footnote" || payload.type === "msgmid" || payload.type === "yt_bg" || payload.type === "mp3_bg" || payload.type === "sc_bg" || payload.type === "focusmode") {
        openWindow();
      } else {
        return;
      }
    }
    // BARU (book187) -- arah navigasi (maju/mundur) untuk animasi pindah slide di Layar 2.
    // Studio menandai window.__psNavDir = {dir:"next"|"prev", t:waktu} tepat sebelum mengirim
    // (lihat playlistNext/playlistPrev & tombol ◀ ▶ halaman file di js/presentation-studio.js);
    // dipakai SEKALI untuk tayangan isi pertama sesudahnya, kedaluwarsa 2 detik.
    if (OVERLAY_TYPES.indexOf(payload.type) === -1 && window.__psNavDir) {
      const nd = window.__psNavDir;
      window.__psNavDir = null;
      if (nd && nd.dir && (Date.now() - (nd.t || 0)) < 2000) payload = Object.assign({}, payload, { navDir: nd.dir });
    }
    if (OVERLAY_TYPES.indexOf(payload.type) === -1) {
      lastPayload = payload;
      trackContent_(payload);
      renderPreview(payload);
    }
    sendToWindow(payload);
  }

  function flashSendFeedback() {
    const status = el("presentStatusText");
    if (!status) return;
    const old = status.textContent;
    status.textContent = "✅ Terkirim ke Layar 2";
    setTimeout(() => { updateStatusUi(); }, 1200);
  }

  // ------------------------------------------------------------
  // Pratinjau (mini) di jendela utama -- mencerminkan Layar 2
  // ------------------------------------------------------------
  function renderPreview(payload) {
    const box = el("presentPreviewBox");
    if (!box) return;
    if (!payload || payload.type === "clear") {
      box.innerHTML = '<div class="present-preview-idle">Belum ada tayangan</div>';
      return;
    }
    if (payload.type === "slide") {
      box.innerHTML = payload.imageUrl
        ? `<img src="${payload.imageUrl}" style="max-width:100%; max-height:100%; object-fit:contain; display:block;" />`
        : '<div class="present-preview-idle">🖼️ Slide</div>';
      return;
    }
    const refHtml = payload.type === "verse" && payload.ref
      ? `<div class="present-preview-ref">${escapeHtmlLocal(payload.ref)}</div>` : "";
    if (payload.type === "verse" && Array.isArray(payload.texts) && payload.texts.length) {
      const versionsHtml = payload.texts.map((t) => `<div class="present-preview-version"><span class="present-preview-version-tag">${escapeHtmlLocal(t.label || "")}</span> ${escapeHtmlLocal(t.text || "")}</div>`).join("");
      box.innerHTML = `${refHtml}${versionsHtml}`;
      return;
    }
    if (payload.type === "kidung") {
      // Pratinjau mini di panel ⋮ biasa (bukan Studio -- Studio punya
      // pratinjaunya sendiri, lihat renderStudioPreview() di
      // js/presentation-studio.js, dengan penanganan "kidung" yang sama).
      const kRefHtml = payload.ref ? `<div class="present-preview-ref">${escapeHtmlLocal(payload.ref)}</div>` : "";
      const baitHtml = (payload.bait || []).map((b) => `<div class="present-preview-text">${escapeHtmlLocal((b.noBait ? b.noBait + ". " : "") + (b.teks || ""))}</div>`).join("");
      const koorHtml = payload.koorTeks ? `<div class="present-preview-text" style="color:var(--ps-preview-koor, #ffd84a); font-weight:600; margin-top:6px;"><b>Koor:</b> ${escapeHtmlLocal(payload.koorTeks)}</div>` : "";
      box.innerHTML = `${kRefHtml}${baitHtml}${koorHtml}`;
      return;
    }
    box.innerHTML = `${refHtml}<div class="present-preview-text">${escapeHtmlLocal(payload.text || "")}</div>`;
  }

  function escapeHtmlLocal(s) {
    return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }

  // ------------------------------------------------------------
  // Simpan & tarik kembali tulisan bebas
  // ------------------------------------------------------------
  function loadSavedTexts() {
    try { return JSON.parse(localStorage.getItem(SAVED_KEY) || "[]"); } catch (e) { return []; }
  }
  function storeSavedTexts(list) {
    localStorage.setItem(SAVED_KEY, JSON.stringify(list));
  }
  function saveCurrentText() {
    const ta = el("presentFreeText");
    if (!ta || !ta.value.trim()) return;
    const list = loadSavedTexts();
    list.unshift({ id: "pt_" + Date.now().toString(36), text: ta.value.trim(), savedAt: new Date().toISOString() });
    storeSavedTexts(list.slice(0, 100)); // batasi 100 biar tidak menumpuk
    renderSavedList();
  }
  function deleteSavedText(id) {
    storeSavedTexts(loadSavedTexts().filter((it) => it.id !== id));
    renderSavedList();
  }
  function renderSavedList() {
    const wrap = el("presentSavedList");
    if (!wrap) return;
    const list = loadSavedTexts();
    if (!list.length) {
      wrap.innerHTML = '<p class="present-saved-empty">Belum ada tulisan yang disimpan.</p>';
      return;
    }
    wrap.innerHTML = "";
    list.forEach((item) => {
      const row = document.createElement("div");
      row.className = "present-saved-row";
      const preview = item.text.length > 60 ? item.text.slice(0, 60) + "…" : item.text;
      row.innerHTML = `
        <span class="present-saved-text" title="${escapeHtmlLocal(item.text)}">${escapeHtmlLocal(preview)}</span>
        <span class="present-saved-actions">
          <button type="button" class="chip-btn small" data-act="send">📤 Kirim</button>
          <button type="button" class="chip-btn small" data-act="load">✏️ Muat</button>
          <button type="button" class="chip-btn small danger" data-act="del">🗑️</button>
        </span>`;
      row.querySelector('[data-act="send"]').addEventListener("click", () => sendFreeText(item.text));
      row.querySelector('[data-act="load"]').addEventListener("click", () => {
        if (el("presentFreeText")) el("presentFreeText").value = item.text;
      });
      row.querySelector('[data-act="del"]').addEventListener("click", () => deleteSavedText(item.id));
      wrap.appendChild(row);
    });
  }

  // ------------------------------------------------------------
  // Pengumuman & Timer sederhana -- versi ringkas dari kontrol yang
  // sama di Studio Presentasi (js/presentation-studio.js), supaya
  // tetap bisa dipakai dari panel ⋮ biasa (HP / layar sempit) tanpa
  // wajib buka Studio (yang khusus laptop/komputer, layar ≥1100px).
  // Payload yang dikirim SAMA PERSIS formatnya dengan punya Studio
  // (type "text" utk pengumuman, type "timer" utk timer) supaya
  // present.html tidak perlu logic tambahan sama sekali.
  // ------------------------------------------------------------
  let simpleTimerTotal = 0;
  let simpleTimerEndAt = null;
  let simpleTimerInterval = null;

  function fmtMMSSLocal(totalSec) {
    const s = Math.max(0, Math.round(totalSec));
    return String(Math.floor(s / 60)).padStart(2, "0") + ":" + String(s % 60).padStart(2, "0");
  }

  function wireAnnouncementSimple() {
    if (el("presentAnnClearBtn")) {
      el("presentAnnClearBtn").addEventListener("click", () => {
        if (el("presentAnnTitle")) el("presentAnnTitle").value = "";
        if (el("presentAnnBody")) el("presentAnnBody").value = "";
      });
    }
    if (el("presentAnnShowBtn")) {
      el("presentAnnShowBtn").addEventListener("click", () => {
        const title = (el("presentAnnTitle") && el("presentAnnTitle").value.trim()) || "";
        const body = (el("presentAnnBody") && el("presentAnnBody").value.trim()) || "";
        if (!title && !body) return;
        const full = title ? `${title}\n\n${body}` : body;
        sendFreeText(full);
      });
    }
  }

  // BARU (7 Sep 2026) -- 🔔 pemilih Suara Bel untuk panel sederhana (HP),
  // pola & key localStorage SAMA PERSIS dengan versi Studio (lihat
  // TIMER_BELL_CHOICE_KEY di js/presentation-studio.js) supaya pilihan
  // operator ikut sama di kedua panel, tidak perlu dipilih ulang.
  const TIMER_BELL_CHOICE_KEY_SIMPLE = "ps_timer_bell_choice_v1";

  function getSelectedBellKeySimple_() {
    const sel = el("presentTimerBellSelect");
    if (sel && sel.value) return sel.value;
    return (typeof CONFIG !== "undefined" && CONFIG.TIMER_BELL_DEFAULT_KEY) || "bell1";
  }

  function populateBellSelectSimple_() {
    const sel = el("presentTimerBellSelect");
    if (!sel) return;
    // BARU (12 Sep 2026) -- numpang SoundFX.bellChoices() (js/soundfx.js),
    // SAMA seperti getBellChoices_() versi Studio (js/presentation-studio.js)
    // -- lihat komentar panjang di bellChoices() untuk detailnya.
    const list = (typeof SoundFX !== "undefined" && SoundFX.bellChoices) ? SoundFX.bellChoices() : ((typeof CONFIG !== "undefined" && Array.isArray(CONFIG.BELL_SOUNDS) && CONFIG.BELL_SOUNDS.length) ? CONFIG.BELL_SOUNDS : [{ key: "bell1", label: "🔔 Bel 1 (Bawaan)", url: "" }]);
    let saved = "";
    try { saved = localStorage.getItem(TIMER_BELL_CHOICE_KEY_SIMPLE) || ""; } catch (e) {}
    const fallback = (typeof CONFIG !== "undefined" && CONFIG.TIMER_BELL_DEFAULT_KEY) || list[0].key;
    sel.innerHTML = list.map((b) => `<option value="${escapeHtmlLocal(b.key)}">${escapeHtmlLocal(b.label)}</option>`).join("");
    sel.value = list.some((b) => b.key === saved) ? saved : fallback;
    sel.addEventListener("change", () => {
      try { localStorage.setItem(TIMER_BELL_CHOICE_KEY_SIMPLE, sel.value); } catch (e) {}
    });
  }

  function wireTimerSimple() {
    const presetBtns = Array.from(document.querySelectorAll("[data-present-timer-preset]"));
    function setDisplay(sec) {
      simpleTimerTotal = sec;
      const disp = el("presentTimerDisplay");
      if (disp) {
        disp.textContent = fmtMMSSLocal(sec);
        disp.classList.remove("done");
        disp.classList.toggle("ps-timer-idle", sec > 0);
      }
    }
    function markActivePreset(activeBtn) {
      presetBtns.forEach((b) => b.classList.toggle("active", b === activeBtn));
    }
    presetBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        setDisplay(Number(btn.dataset.presentTimerPreset));
        markActivePreset(btn);
      });
    });
    function applyCustom() {
      const v = Number(el("presentTimerCustom") && el("presentTimerCustom").value);
      if (v > 0) { setDisplay(v); markActivePreset(null); }
    }
    if (el("presentTimerCustomBtn")) el("presentTimerCustomBtn").addEventListener("click", applyCustom);
    if (el("presentTimerCustom")) el("presentTimerCustom").addEventListener("keydown", (e) => { if (e.key === "Enter") applyCustom(); });

    function stopDisplayLoop() {
      if (simpleTimerInterval) { clearInterval(simpleTimerInterval); simpleTimerInterval = null; }
    }
    function startTimer() {
      if (!(simpleTimerTotal > 0)) return;
      stopDisplayLoop();
      simpleTimerEndAt = Date.now() + simpleTimerTotal * 1000;
      const label = (el("presentTimerLabel") && el("presentTimerLabel").value.trim()) || "Sesi Bagi Nikmat";
      const bell = !!(el("presentTimerBell") && el("presentTimerBell").checked);
      const bellKey = getSelectedBellKeySimple_();
      postRaw({ type: "timer", action: "start", label, totalSeconds: simpleTimerTotal, endAt: simpleTimerEndAt, bell, bellKey });
      const disp = el("presentTimerDisplay");
      if (disp) disp.classList.remove("ps-timer-idle");
      simpleTimerInterval = setInterval(() => {
        const remain = (simpleTimerEndAt - Date.now()) / 1000;
        if (disp) { disp.textContent = fmtMMSSLocal(remain); disp.classList.toggle("done", remain <= 0); }
        if (remain <= 0) stopDisplayLoop();
      }, 250);
    }
    function stopTimer() {
      stopDisplayLoop();
      postRaw({ type: "timer", action: "stop" });
      const disp = el("presentTimerDisplay");
      if (disp) { disp.textContent = "00:00"; disp.classList.remove("done"); disp.classList.add("ps-timer-idle"); }
    }
    if (el("presentTimerStartBtn")) el("presentTimerStartBtn").addEventListener("click", startTimer);
    if (el("presentTimerStopBtn")) el("presentTimerStopBtn").addEventListener("click", stopTimer);
    // BARU (7 Sep 2026) -- "🔇 Stop Bel": hentikan SUARA bel di Layar 2
    // tanpa menghentikan timer-nya sendiri (beda dari presentTimerStopBtn
    // di atas, yang menghentikan timer-nya).
    if (el("presentTimerStopBellBtn")) el("presentTimerStopBellBtn").addEventListener("click", () => postRaw({ type: "timer", action: "stopBell" }));
    populateBellSelectSimple_();
  }

  // ------------------------------------------------------------
  // BARU (27 Agu 2026) -- ⏱️ Stopwatch, versi panel sederhana (HP / layar
  // sempit) -- pola & payload SAMA PERSIS dengan versi Studio
  // (wireStopwatch() di js/presentation-studio.js), lihat komentar
  // panjang di sana untuk arti `baseStartAt`/`action`.
  // ------------------------------------------------------------
  let simpleSwBaseStartAt = null;
  let simpleSwAccumulatedMs = 0;
  let simpleSwRunning = false;
  let simpleSwInterval = null;

  function fmtStopwatchLocal(totalSec) {
    const s = Math.max(0, Math.floor(totalSec));
    const hh = Math.floor(s / 3600);
    const mm = Math.floor((s % 3600) / 60);
    const ss = s % 60;
    const pad2 = (n) => String(n).padStart(2, "0");
    return hh > 0 ? `${hh}:${pad2(mm)}:${pad2(ss)}` : `${pad2(mm)}:${pad2(ss)}`;
  }

  function wireStopwatchSimple() {
    const disp = el("presentStopwatchDisplay");
    function tick() {
      if (!simpleSwRunning || simpleSwBaseStartAt == null) return;
      if (disp) disp.textContent = fmtStopwatchLocal((Date.now() - simpleSwBaseStartAt) / 1000);
    }
    function start() {
      if (simpleSwRunning) return;
      simpleSwBaseStartAt = Date.now() - simpleSwAccumulatedMs;
      simpleSwRunning = true;
      const label = (el("presentStopwatchLabel") && el("presentStopwatchLabel").value.trim()) || "";
      postRaw({ type: "stopwatch", action: "start", label, baseStartAt: simpleSwBaseStartAt });
      if (simpleSwInterval) clearInterval(simpleSwInterval);
      simpleSwInterval = setInterval(tick, 250);
      tick();
    }
    function pause() {
      if (!simpleSwRunning) return;
      simpleSwRunning = false;
      simpleSwAccumulatedMs = Date.now() - simpleSwBaseStartAt;
      if (simpleSwInterval) { clearInterval(simpleSwInterval); simpleSwInterval = null; }
      postRaw({ type: "stopwatch", action: "stop" });
    }
    function reset() {
      simpleSwRunning = false;
      simpleSwBaseStartAt = null;
      simpleSwAccumulatedMs = 0;
      if (simpleSwInterval) { clearInterval(simpleSwInterval); simpleSwInterval = null; }
      if (disp) disp.textContent = "00:00";
      postRaw({ type: "stopwatch", action: "reset" });
    }
    if (el("presentStopwatchStartBtn")) el("presentStopwatchStartBtn").addEventListener("click", start);
    if (el("presentStopwatchStopBtn")) el("presentStopwatchStopBtn").addEventListener("click", pause);
    if (el("presentStopwatchResetBtn")) el("presentStopwatchResetBtn").addEventListener("click", reset);
  }

  // ------------------------------------------------------------
  // UI: toggle 1/2 Layar + wiring tombol panel
  // ------------------------------------------------------------
  // Tombol "🖥️ Buka Layar 2" cuma relevan untuk laptop/komputer yang
  // punya monitor kedua sungguhan -- di HP tidak ada gunanya (tidak ada
  // layar kedua untuk dibuka) dan cuma memenuhi layar kecil. Pakai
  // ambang lebar yang sama dengan Studio Presentasi (1100px, lihat
  // DESKTOP_MIN_WIDTH di js/presentation-studio.js) supaya konsisten.
  function isDesktopScreen_() { return window.innerWidth >= 1100; }

  function updateStatusUi() {
    document.body.classList.toggle("present-mode-on", isTwoScreenMode());
    const status = el("presentStatusText");
    if (status) {
      if (!isTwoScreenMode()) {
        status.textContent = "Mode 1 Layar aktif.";
      } else if (winRef && !winRef.closed) {
        status.textContent = "🟢 Layar 2 terbuka.";
      } else {
        status.textContent = "⚪ Layar 2 belum dibuka — tekan tombol di bawah.";
      }
    }
    if (el("presentModeToggle")) el("presentModeToggle").checked = isTwoScreenMode();
    if (el("presentOpenWindowBtn")) el("presentOpenWindowBtn").hidden = !isTwoScreenMode() || !isDesktopScreen_();
    if (el("presentControlsBody")) el("presentControlsBody").hidden = !isTwoScreenMode();
  }

  window.addEventListener("resize", () => { if (el("presentOpenWindowBtn")) updateStatusUi(); });


  function setMode(twoScreen) {
    localStorage.setItem(MODE_KEY, twoScreen ? "2" : "1");
    if (twoScreen) {
      openWindow();
    } else {
      closeWindow();
    }
    updateStatusUi();
  }

  // Disembunyikan total untuk Mode Tamu (fitur ini butuh login) --
  // dipanggil dari applyGuestModeUi() di js/app.js tiap status login berubah.
  function refreshGuestGate() {
    const isGuestNow = typeof Guest !== "undefined" && Guest.isGuest();
    const row = el("presentModeRow");
    if (row) row.hidden = isGuestNow;
    // Jalan pintas header (🎛️, lihat index.html & PresentationStudio.init())
    // -- disembunyikan juga untuk Mode Tamu, sama seperti presentModeRow.
    const headerBtn = el("headerStudioBtn");
    if (headerBtn) headerBtn.hidden = isGuestNow;
    if (isGuestNow && isTwoScreenMode()) {
      // Kalau entah bagaimana sempat aktif lalu masuk sebagai tamu, matikan.
      setMode(false);
    }
  }

  // book224 -- PINTASAN MEMBUKA STUDIO dari layar biasa (sebelum masuk Studio), permintaan operator: "shortcut sebelum masuk presentation-studio".
  // SHORTCUT: Alt+1  (atau Ctrl+Alt+1) = buka Studio Presentasi (sama dengan klik tombol 🎛️ di header). Hanya komputer/laptop & bukan Mode Tamu
  //   (tombol 🎛️ tersembunyi di HP/Tamu -> pintasan ikut diam). Sengaja BUKAN Ctrl+1: Chrome/Edge/Firefox memakai Ctrl+angka untuk pindah tab browser
  //   dan halaman web tidak bisa menimpanya.
  // SHORTCUT-GANTI: ubah baris "e.code !== \"Digit1\"" di bawah (mis. \"Digit2\" = Alt+2) -- lalu naikkan angka ?v= js/presentation.js di index.html.
  //   Setelah Studio terbuka, Alt+1..9 kembali jadi lonceng cepat seperti biasa (lihat js/shortcuts.js) -- makanya pintasan ini diam kalau Studio sudah terbuka.
  function wireOpenStudioShortcut_() {
    if (window.__psOpenShortcutWired) return;
    window.__psOpenShortcutWired = true;
    document.addEventListener("keydown", (e) => {
      if (e.defaultPrevented || e.repeat) return;
      if (window.PSShortcuts && window.PSShortcuts.handlesOpenStudio) return; // book225: js/shortcuts.js memegang pintasan ini (bisa diganti lewat ⚙️); kode di bawah hanya cadangan kalau shortcuts.js gagal dimuat
      if (!e.altKey || e.shiftKey || e.metaKey) return;
      if (e.code !== "Digit1" && e.code !== "Numpad1") return;
      const studio = el("presentStudio");
      if (studio && !studio.hidden) return; // Studio sudah terbuka: Alt+1 = lonceng cepat, bukan buka Studio
      const btn = el("headerStudioBtn");
      if (!btn || btn.hidden || btn.offsetParent === null) return; // HP / Mode Tamu / belum masuk aplikasi
      e.preventDefault();
      btn.click();
    });
  }

  function initUi() {
    updateStatusUi();
    wireOpenStudioShortcut_(); // book224
    renderSavedList();
    renderPreview(lastPayload);
    wireAnnouncementSimple();
    wireTimerSimple();
    wireStopwatchSimple();

    if (el("presentModeToggle")) {
      el("presentModeToggle").addEventListener("change", (e) => setMode(e.target.checked));
    }
    if (el("presentOpenWindowBtn")) {
      el("presentOpenWindowBtn").addEventListener("click", () => openWindow());
    }
    if (el("presentClearBtn")) {
      el("presentClearBtn").addEventListener("click", () => clearScreen());
    }
    if (el("presentSendFreeTextBtn")) {
      el("presentSendFreeTextBtn").addEventListener("click", () => {
        const ta = el("presentFreeText");
        sendFreeText(ta ? ta.value : "");
      });
    }
    if (el("presentSaveFreeTextBtn")) {
      el("presentSaveFreeTextBtn").addEventListener("click", () => saveCurrentText());
    }

    // Begitu Layar 2 memberi tahu sudah siap (script di present.html),
    // kirim ulang konten TERAKHIR (kalau ada) supaya operator tidak perlu
    // menekan kirim lagi kalau Layar 2 sempat dimuat ulang / baru dibuka.
    window.addEventListener("message", (e) => {
      if (e.origin !== location.origin) return;
      const data = e.data || {};
      if (data.source !== "bibleAppPresenter") return;
      if (data.type === "present_geometry") {
        applyPreviewRatio(data.width, data.height);
        return;
      }
      // BARU (28 Agu 2026) -- 🎥 Kamera Latar: Layar 2 (present.html)
      // melaporkan hasil nyata menyalakan/mematikan kamera (berhasil,
      // atau gagal + pesan errornya -- mis. izin ditolak / tidak ada
      // kamera) lewat pesan ini. Diteruskan sebagai CustomEvent di
      // window supaya js/presentation-studio.js (tab "🎥 Kamera") bisa
      // memperbarui status/tombolnya TANPA file ini perlu tahu apa-apa
      // soal markup tab tersebut -- pola sama persis dengan
      // "ps-preview-ratio-changed" di atas untuk present_geometry.
      if (data.type === "present_camera_status") {
        try { window.dispatchEvent(new CustomEvent("ps-camera-status", { detail: { on: data.on, error: data.error || null } })); } catch (e) {}
        return;
      }
      // BARU (4 Sep 2026 v2) -- posisi & durasi video YouTube utama yang
      // SUNGGUH sedang tayang di Layar 2 (lihat reportYtProgress() di
      // present.html), diteruskan sebagai CustomEvent supaya progress bar +
      // kolom waktu LIVE di js/presentation-studio.js (#psYtLiveBar,
      // wireYtControls()) bisa memperbaruinya -- pola sama persis dengan
      // "ps-camera-status" di atas.
      // BARU (4 Okt 2026) -- kecepatan video YouTube di Layar 2 berubah sendiri
      // (mis. kembali ke 1x di video baru), diteruskan ke slider di Studio.
      if (data.type === "present_yt_rate") {
        try { window.dispatchEvent(new CustomEvent("ps-yt-rate", { detail: { rate: data.rate } })); } catch (e) {}
        return;
      }
      if (data.type === "present_yt_progress") {
        try {
          window.dispatchEvent(new CustomEvent("ps-yt-progress", {
            detail: { currentTime: data.currentTime, duration: data.duration, state: data.state },
          }));
        } catch (e) {}
        return;
      }
      // BARU (4 Sep 2026) -- status main/jeda SoundCloud (lihat
      // reportScState() di present.html), diteruskan sebagai CustomEvent
      // supaya tombol ▶️/⏸️ tab "🔗 Link" (js/presentation-studio.js) bisa
      // menampilkan status yang sesungguhnya, termasuk kalau operator
      // mengeklik langsung tombol bawaan di bilah SoundCloud sendiri.
      if (data.type === "present_sc_state") {
        try { window.dispatchEvent(new CustomEvent("ps-sc-state", { detail: { isPlaying: !!data.isPlaying } })); } catch (e) {}
        return;
      }
      if (data.type === "present_ready") {
        winReady = true;
        updateStatusUi();
        // Kirim dulu semua pesan yang tertahan (mis. perintah timer
        // "Mulai"/"Stop" yang terkirim SEBELUM Layar 2 selesai dimuat --
        // itu penyebab timer "tidak jalan" / "tidak hilang saat X").
        flushQueue();
        if (lastPayload) post(lastPayload);
        // BARU (26 Sep 2026) -- kirim ulang status badge "🚫 Dilarang
        // HP/Bicara" juga (lihat catatan panjang lastFocusMode_ di atas),
        // LEWAT sendToWindow() langsung (BUKAN post(), supaya TIDAK ikut
        // menimpa lastPayload yang baru saja dikirim ulang di atas).
        if (lastFocusMode_) sendToWindow(lastFocusMode_);
        if (lastCornerLogo_) sendToWindow(lastCornerLogo_); // book178
      }
      // BARU (10 Sep 2026, sesi ke-10) -- lihat catatan panjang
      // openMonitorWindow()/postMonitorStatus() di atas.
      if (data.type === "speaker_ready") {
        monitorReady = true;
        flushMonitorQueue();
      }
    });
  }

  function init() {
    initUi();
    refreshGuestGate();
    // Terapkan proporsi huruf pratinjau dari ukuran Layar 2 TERAKHIR
    // yang diketahui (localStorage) SEJAK AWAL -- supaya kotak
    // "Berikutnya"/"Tayang" langsung memakai proporsi yang benar sedari
    // pertama kali Studio dibuka, tanpa menunggu Layar 2 benar-benar
    // dibuka ulang & melaporkan ukurannya lagi lewat "present_geometry".
    try {
      const { w, h } = getStoredScreenSize();
      applyPreviewRatio(w, h);
    } catch (e) {}
    // Kalau mode 2 Layar tersimpan dari kunjungan sebelumnya, jangan
    // otomatis membuka jendela baru sendiri (browser akan memblokir
    // popup yang tidak berasal dari aksi klik pengguna) -- cukup
    // tampilkan tombol "Buka Layar 2" supaya pengguna yang menekannya.
  }

  return { resendLastContent, init, refreshGuestGate, sendVerse, sendVerseMulti, sendVerseCombined, sendFreeText, sendKidung, clearScreen, isTwoScreenMode, openWindow, closeWindow, getWindowPosition, setWindowPosition, getContentPosition, setContentPosition, postRaw, resizeWindow, openMonitorWindow, closeMonitorWindow, isMonitorWindowOpen, postMonitorStatus, postMonitorVideo, postMonitorVideoControl };
})();