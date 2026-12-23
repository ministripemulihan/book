// ============================================================
//  STUDIO PRESENTASI (Mode 2 Layar) — layout 3 kolom ala OBS,
//  KHUSUS laptop/komputer (layar lebar). Menggantikan panel kecil
//  lama yang "turun terus ke bawah" di menu ⋮ untuk kasus 2 layar --
//  panel lama (js/presentation.js) tetap dipakai apa adanya untuk
//  HP / mode 1 layar & sebagai mesin pengiriman pesan (postMessage)
//  ke present.html, supaya tidak menduplikasi logic buka/tutup
//  jendela Layar 2.
//
//  STATUS (lihat jawaban chat untuk detail per tahap):
//   0b) BARU 19 Agu 2026: saat menyimpan ayat ke Kumpulan Ayat lewat
//      tombol "➕ Daftar" di tab Alkitab (tanpa kumpulan aktif dipilih
//      di dropdown kiri), dulu pakai prompt() browser polos yang cuma
//      minta ketik nama dari nol. Sekarang muncul dialog kecil
//      (#collectionNamePicker di index.html) yang menyarankan nama
//      kumpulan yang SUDAH ADA -- diurutkan dari yang paling BARU
//      dipakai (chip paling kiri/menyala) -- tinggal diklik, atau
//      tetap bisa ketik nama baru. Lihat promptCollectionName() &
//      getRecentCollectionNames() (js/collections.js).
//   0) PERBAIKAN 19 Agu 2026: pratinjau mini video YouTube di Studio
//      (kotak "Tayang") dulu bisa diklik langsung (kontrol bawaan
//      YouTube-nya) -- operator kira menjeda di situ ikut menjeda
//      Layar 2, padahal itu iframe/pemutar TERPISAH. Sekarang
//      pratinjau itu tidak bisa diklik (pointer-events:none) + label
//      kecil, dan tombol ▶️/⏸️/🔇 di atasnya sekarang mengontrol
//      KEDUANYA (Layar 2 & pratinjau) sekaligus lewat postMessage --
//      lihat renderStudioPreview() (kasus "youtube") & wireYtControls().
//   1) Struktur & layout 3 kolom — SELESAI.
//   2) Timer/Countdown — SELESAI.
//   3) Checklist 8 versi Alkitab (IND/ITB, IND-RCV, ENG, ENG-RCV, MDR,
//      MDR-S, KJV, JAWA) tersambung ke data ayat asli, tayang
//      bertumpuk sekaligus di Layar 2 — SELESAI.
//   4) File tab: gambar (jpg/png/webp/gif) & PDF (dikonversi per
//      halaman jadi gambar lewat pdf.js, dimuat lazy dari CDN) —
//      SELESAI, termasuk navigasi ◀ ▶ antar halaman/slide per file.
//      pptx TIDAK dirender asli (butuh mesin render PowerPoint yang
//      berat) — diarahkan simpan sebagai PDF dulu untuk hasil persis.
//   5) Pengumuman/Pesan berjalan/Pointer/Pen/Warta/FootNote/Aksi
//      Cepat/Tema — sudah fungsional dari tahap sebelumnya.
//   6) Tombol "➕ Daftar" di tab File — SELESAI. Menyimpan file/slide
//      (gambar & PDF-jadi-gambar) ke tab baru "🖼️ Media Tersimpan" di
//      kolom kiri (lihat addMediaItem() dkk. di js/collections.js).
//      Lokal per-perangkat saja (tidak disinkron ke Sheet -- data-URL
//      gambar terlalu besar untuk itu).
//   7) BARU 26 Agu 2026: Tab Kidung/Hymn — SELESAI (tersambung ke
//      sumber data Kidung yang SAMA dengan menu 🎵 Kidung biasa,
//      js/kidung.js -- tidak butuh Sheet/sumber data baru, sumbernya
//      sudah ada). Operator cari buku/nomor/judul, pilih mode pemecah
//      slide (1 bait, 1+koor, 2+koor, 3+koor, koor saja -- lihat
//      splitKidungIntoSlides() di js/kidung.js), lalu per-slide bisa
//      "▶️ Tayangkan" (langsung live ke Layar 2) atau "➕ Daftar"
//      (simpan ke Kumpulan Ayat sebagai snapshot -- lihat
//      addKidungToCollection() di js/collections.js, item type
//      "kidung" sekarang menyimpan bait+koor per slide, bukan cuma
//      nomor). Lihat wireKidungTab() di bawah.
//   8) BARU 20 Agu 2026: "Media Tersimpan" (PDF/gambar/daftar YouTube)
//      dipindah dari localStorage ke IndexedDB (LocalDB di js/db.js,
//      store "studioMedia") -- ini yang memperbaiki bug "Gagal
//      menyimpan (penyimpanan perangkat penuh?)" pada PDF yang bahkan
//      di bawah 25MB: akar masalahnya BUKAN batas 25MB itu (itu cuma
//      mengecek file ASLI sebelum dirender), tapi kuota localStorage
//      per origin yang cuma ~5-10MB TOTAL, sedangkan hasil render PDF
//      jadi gambar (skala 2x + base64) gampang lebih besar dari itu.
//      Data lama otomatis dipindahkan sekali (lihat
//      migrateLegacyMediaItemsIfNeeded() di js/collections.js), tidak
//      hilang. Sekaligus tombol "➕ Daftar" (tab File) & "💾 Simpan ke
//      Media Tersimpan" (tab YouTube) sekarang JUGA pakai dialog
//      rekomendasi nama terakhir (promptSaveName("media", ...)) --
//      sebelumnya cuma tersedia di tab Alkitab (Kumpulan Ayat).
//      Kumpulan Ayat & Media Tersimpan SENGAJA TETAP 2 penyimpanan
//      terpisah (bukan digabung 1 nama) -- lihat penjelasan di
//      jawaban chat kenapa ini pilihan yang lebih aman.
//   9) BARU 26 Agu 2026: Kumpulan Ayat (kiri) & tab Kidung (tengah)
//      SEKARANG SATU PLAYLIST -- klik item mana pun di salah satu
//      daftar itu langsung tayang LIVE ke Layar 2 (bukan lagi 2 langkah
//      "Berikutnya" -> "▶ Tayangkan" khusus untuk daftar ini) sekaligus
//      menjadikannya "playlist aktif": tombol panah kiri/kanan papan
//      ketik, ATAU clicker/stylus presentasi nirkabel yang meniru
//      tombol itu, langsung menggerakkan Layar 2 dari slide pertama
//      sampai terakhir & bisa kembali dengan sempurna -- persis seperti
//      openCollectionFullscreen() (js/app.js) untuk mode 1 layar, tapi
//      sekarang berlaku juga di mode 2 Layar/Studio. Kumpulan Ayat juga
//      sudah mendaftar item GENERIK (ayat/teks/pengumuman/kidung),
//      bukan cuma ayat lagi. Lihat activePlaylist, setActivePlaylist(),
//      sendGenericItemLive(), wirePlaylistKeyNav().
// ============================================================

// ------------------------------------------------------------
// window.PSCore & window.GameOffline -- BARU (15 Sep 2026), dibuat saat
// memindahkan 🎡 Roda Undian ke js/games/roda-putar.js sebagai modul
// "Game Offline" pertama yang berdiri sendiri. Tujuan 2 objek ini:
// supaya presentation-studio.js TIDAK perlu tahu nama game satu-satu
// (dan tidak perlu diedit lagi tiap kali ada game offline baru), dan
// supaya file game (js/games/*.js) punya cara resmi memakai
// el()/rawPost()/renderStudioPreview() milik Studio tanpa menulis
// ulang sendiri. Dideklarasikan di LUAR closure PresentationStudio
// (jadi tersedia global) tapi diisi (PSCore) di AKHIR file ini,
// setelah semua fungsi terkait sudah terdefinisi -- lihat
// "Object.assign(window.PSCore, ...)" di dekat "return {...}" di
// bawah.
//
// Cara pakai dari file game baru (lihat js/games/roda-putar.js untuk
// contoh lengkap):
//   1. Muat file game itu di index.html SESUDAH presentation-studio.js.
//   2. Di dalam file game: const { el, rawPost, renderStudioPreview } = window.PSCore;
//   3. Di akhir file game: window.GameOffline.register({ id, label, wireTab, handleMessage });
//      - wireTab() dipanggil otomatis oleh init() (lihat GameOffline.wireAll()).
//      - handleMessage(data) dipanggil tiap ada pesan postMessage dari
//        Layar 2 (present.html) -- modul game WAJIB menyaring sendiri
//        pesan yang bukan buat dia (cek data.type).
// ------------------------------------------------------------
window.PSCore = window.PSCore || {};
window.GameOffline = window.GameOffline || {
  _games: [],
  register(game) { this._games.push(game); },
  wireAll() {
    this._games.forEach((g) => {
      try { g.wireTab && g.wireTab(); }
      catch (e) { console.error("[GameOffline] wireTab gagal:", g.id, e); }
    });
  },
  handleMessage(data) {
    this._games.forEach((g) => {
      try { g.handleMessage && g.handleMessage(data); }
      catch (e) { console.error("[GameOffline] handleMessage gagal:", g.id, e); }
    });
  },
};

const PresentationStudio = (() => {
  const THEME_KEY = "bible_app_studio_theme_v1";
  const LOGO_KEY = "bible_app_studio_logo_url_v1";
  const BLANK_MSG_KEY = "bible_app_studio_blank_msg_v1";
  const UI_THEME_KEY = "bible_app_studio_ui_theme_v1"; // "dark" | "light" -- tema PANEL Studio (bukan Layar Proyeksi)
  const DESKTOP_MIN_WIDTH = 1100;

  // Catatan: bentuk (rasio) kotak pratinjau tidak lagi diatur manual di
  // sini -- js/presentation.js mengunci CSS var --ps-preview-ratio
  // secara OTOMATIS begitu Layar 2 melaporkan ukuran jendelanya yang
  // sesungguhnya (lihat applyPreviewRatio() & pesan "present_geometry"
  // di present.html). Dulu ada pemilih resolusi manual (16:9/4:3 +
  // daftar resolusi) di sini -- dihapus supaya panel tidak makin
  // panjang & supaya pratinjau selalu mengikuti kenyataan tanpa
  // operator perlu mengatur apa pun.

  // PENTING (perbaikan bug "ayat/tulisan tidak kelihatan"): setiap tema
  // Layar Proyeksi WAJIB punya pasangan `ink` (warna tulisan) yang
  // kontras dengan `bg`-nya. Sebelumnya hanya `bg` yang dikirim ke
  // present.html, jadi tema terang/sepia (latar cerah) memakai warna
  // tulisan bawaan yang juga terang -- tulisan jadi nyaris tak
  // kelihatan (bukan berarti "tidak tayang", tapi kelihatan kosong).
  const THEMES = {
    gelap:  { bg: "#05070c", ink: "#f5f2e8" },
    terang: { bg: "#fdfaf3", ink: "#1a1a1a" },
    emas:   { bg: "#1a1206", ink: "#e9c977" },
    biru:   { bg: "#0b1730", ink: "#ffffff" },
    sepia:  { bg: "#f4e8d0", ink: "#3a2c17" },
    // BARU (4 Sep 2026, permintaan operator) -- 2 tema baru:
    // "Putih" (latar putih bersih) & "Krem" (latar kuning krem lembut).
    // DIPERBAIKI (12 Sep 2026 v3, laporan operator "putih-biru kurang
    // kontras, maunya putih-hitam") -- "Putih" SEBELUMNYA pakai tulisan
    // biru tegas (#173f91); sekarang diganti hitam pekat supaya
    // kontrasnya maksimal (putih-hitam), sesuai permintaan. "Krem"
    // dibiarkan seperti semula (tulisan biru muda) karena tidak
    // disebut bermasalah.
    putih:  { bg: "#ffffff", ink: "#111111" },
    krem:   { bg: "#fdf1cf", ink: "#2f6fb3" },
  };

  let msgColor = "#ffffff";
  let msgPos = "top";
  let msgRunning = false;
  // BARU (7 Sep 2026, permintaan operator) -- stroke/kontur huruf & jenis
  // font untuk tab "💬 Pesan", lihat wireMessage() di bawah.
  let msgStrokeOn = false;
  let msgStrokeColor = "#ffffff";
  let msgStrokeWidth = 2;
  let msgFont = "'Inter', Arial, sans-serif";
  // BARU (7 Sep 2026 v2, permintaan operator) -- mode tampil pesan:
  //   "static" -- diam total (bawaan)
  //   "scroll" -- geser kanan->kiri (marquee lama, gantikan checkbox
  //               "Berjalan" yang sebelumnya berdiri sendiri)
  //   "pulse"  -- diam DI TEMPAT tapi ukurannya berdenyut 100% <-> 150%
  //               berulang terus sampai pesan ditutup/diganti.
  let msgMode = "static";
  let msgPulseSeconds = 2;
  // Border di sekeliling LATAR/BACKGROUND bar pesan (checklist warna) --
  // "" berarti tanpa border sama sekali.
  let msgBorderColor = "";
  let msgBorderWidth = 4;
  // BARU (8 Sep 2026, permintaan operator) -- LATAR/BACKGROUND bar pesan
  // bisa diwarnai PENUH SOLID (mis. Merah penuh untuk pesan darurat),
  // beda dari msgBorderColor di atas yang cuma garis tepi tipis. "" =
  // balik ke latar gelap solid bawaan (lihat applyTicker(), present.html).
  let msgBgColor = "";
  // BARU (7 Sep 2026 v3, permintaan operator) -- kecepatan mode
  // "➡️ Berjalan" (detik MINIMAL per 1 putaran, lihat #psMsgSpeedRow &
  // applyTicker() di present.html -- rumus SAMA PERSIS dipakai di dua
  // tempat supaya progress bar simulasi lokal di bawah akurat), dan
  // A+/A- ukuran huruf pesan (--p-msg-scale).
  let msgScrollBaseSec = 12;
  let msgScale = 1;
  let msgScrollProgressTimer_ = null;

  // (BARU 6 Sep 2026 -- boolean timerRunning lama digantikan timerState_,
  // dideklarasikan sendiri di dekat fmtMMSS() di bawah, supaya berdekatan
  // dengan sisa kode Timer yang memakainya.)
  let timerDisplayInterval = null;
  let timerEndAt = null;
  let timerTotal = 0;

  let pointerActive = false;
  let penActive = false;
  // BARU (21 Sep 2026, permintaan operator) -- 🧹 Penghapus (mencoret utk
  // menghapus): mode ke-6 yang saling eksklusif dengan Penunjuk/Pen/Kaca
  // Pembesar/Efek Fokus/Perbesar Kotak. `penStrokeId` = id unik tiap
  // goresan (dikirim di pesan "begin" supaya present.html tahu goresan
  // mana yang sedang berjalan -- lihat js/ink-engine.js & wirePointerPen()
  // di bawah untuk protokol lengkap "begin"/"append"/"end"/"undo"/"redo").
  let eraserActive = false;
  let penStrokeId = 0;
  // BARU (27 Agu 2026) -- 🔍 Kaca Pembesar, lihat wirePointerPen() di bawah.
  let magnifyActive = false;
  // BARU (12 Sep 2026) -- 🎯 Efek Fokus (klik = lingkaran mengembang di
  // Layar 2), lihat wirePointerPen() di bawah & playFocusRipple_()
  // (present.html). Mode ke-4 yang saling eksklusif dengan Penunjuk/Pen/
  // Kaca Pembesar di atas (cuma 1 yang boleh aktif dalam 1 waktu, sama
  // pola-nya dengan 3 yang sudah ada).
  let focusClickActive = false;
  // BARU (12 Sep 2026, permintaan operator "kotak lebih terang, klik utk
  // mengunci perbesaran") -- 🔲 Perbesar Kotak, mode ke-5 yang sama-sama
  // saling eksklusif dengan 4 mode di atas. `boxZoomActive` = tombolnya
  // sedang dinyalakan (mode ini yang aktif dipilih operator);
  // `boxZoomLocked` = SUDAH diklik sekali & sedang mengunci perbesaran
  // (beda dari `boxZoomActive` -- bisa aktif tapi BELUM dikunci, sedang
  // "mencari" posisi kotak). Lihat wirePointerPen() di bawah.
  let boxZoomActive = false;
  let boxZoomLocked = false;

  function el(id) { return document.getElementById(id); }
  function isDesktop() { return window.innerWidth >= DESKTOP_MIN_WIDTH; }

  function post(payload) {
    // Delegasikan pengiriman & preview-mirroring ke Presentation
    // (js/presentation.js) supaya satu sumber kebenaran untuk jendela
    // Layar 2 + status buka/tutup, sekaligus mengisi kotak pratinjau
    // milik Studio (#psPreviewBox) di sini.
    if (typeof Presentation === "undefined") return;
    if (payload.type === "text") Presentation.sendFreeText(payload.text, payload.align);
    else if (payload.type === "clear") Presentation.clearScreen();
    else Presentation.postRaw ? Presentation.postRaw(payload) : rawPost(payload);
    renderStudioPreview(payload);
    syncMonitorVideoForPayload_(payload); // BARU (10 Sep 2026, lanjutan) -- lihat catatan di fungsi ini
  }

  // Kirim tipe payload baru (theme/warta/footnote/timer/black/logo/
  // pointer/pen) lewat Presentation.postRaw() (js/presentation.js) --
  // supaya jendela Layar 2 & status buka/tutupnya tetap 1 sumber
  // kebenaran, dan supaya gerakan Penunjuk/Pen (dikirim tiap mousemove)
  // TIDAK membuka jendela baru / merebut fokus berkali-kali.
  // BARU (12 Sep 2026 v4, laporan operator "sudah pilih Sesuai Lebar
  // tapi gambar yang SEDANG tayang tidak berubah, harus pindah halaman
  // dulu baru kelihatan") -- disimpan di sini SETIAP kali sebuah slide
  // gambar/PDF berhasil dikirim ke Layar 2, supaya tombol mode ukuran
  // di panel "🎨 Tampilan" (wireSlideDisplayModeControls_() di bawah)
  // bisa langsung MENGIRIM ULANG slide yang sama dengan displayMode
  // baru begitu diklik -- operator tidak perlu ◀ ▶ dulu untuk melihat
  // hasilnya di slide yang sedang tayang saat itu juga.
  let lastSlidePayload_ = null;
  function rawPost(payload) {
    if (typeof Presentation === "undefined" || !Presentation.postRaw) return;
    // book222 -- OFFLINE: video YouTube memang tidak bisa diputar tanpa internet. Jangan dikirim ke Layar 2 (supaya tidak muncul kotak
    // error peramban di layar jemaat); Layar 2 tetap di tayangan sebelumnya dan operator diberi tahu. Slide jenis lain tetap jalan normal.
    if (payload && payload.type === "youtube" && typeof navigator !== "undefined" && navigator.onLine === false) {
      psOfflineYoutubeNotice_();
      return;
    }
    // BARU (12 Sep 2026, permintaan operator "3 model ukuran gambar/PDF
    // ... saat di klik next zoomnya tetap di posisi itu") -- disadap DI
    // SATU TEMPAT ini (persis pola syncMonitorVideoForPayload_ di bawah)
    // supaya SEMUA jalur yang mengirim {type:"slide", imageUrl} (tab
    // File, Media Tersimpan, Kumpulan Ayat, ◀ ▶ ganti halaman, dst --
    // ada beberapa titik berbeda di file ini) otomatis ikut membawa
    // pengaturan tampilan yang SEDANG dipilih operator (lihat
    // getSlideDisplayMode_() & panel "🎨 Tampilan"), TANPA perlu
    // menyisipkan kode serupa di tiap titik itu satu per satu -- dan
    // karena pengaturannya dibaca ulang setiap kali (bukan disimpan di
    // payload sekali saja), otomatis tetap "nempel" ke posisi/mode yang
    // sama waktu operator pindah ◀ ▶ ke halaman berikutnya.
    if (payload && payload.type === "slide") {
      if (!payload.displayMode) {
        const mode = getSlideDisplayMode_();
        payload.displayMode = mode.displayMode;
        payload.zoomPct = mode.zoomPct;
      }
      lastSlidePayload_ = payload;
    }
    Presentation.postRaw(payload);
    syncMonitorVideoForPayload_(payload); // BARU (10 Sep 2026, lanjutan) -- lihat catatan di fungsi ini
  }

  // ------------------------------------------------------------
  // BARU (book194) -- pintasan keyboard EFEK LAYAR (Amin, Seru Nama Tuhan, Matahari, tulisan timbul). Didaftarkan ke pusat pintasan
  // (js/shortcuts.js) supaya bisa dilihat & diganti lewat ikon ⚙️ di bar atas Studio. Bawaan memakai Alt+Shift+huruf (bukan F5 --
  // F5 = refresh browser, dan bukan huruf polos -- supaya tidak pernah menyala sendiri waktu mengetik).
  // ------------------------------------------------------------
  // BARU (book195) -- SATU perintah "hentikan semuanya": semua efek layar (Amin, Matahari, tulisan timbul, es krim, dst) + suara berkas + lagu efek
  // + efek suara + bel di Layar 2. Dipakai tombol "⏹ HENTIKAN SEMUA" (Panel Efek), tombol merah di bar atas Studio, dan pintasan keyboard "fx-stop".
  // (Audio Latar / YouTube / video TIDAK ikut dihentikan -- itu punya tombol sendiri.)
  window.__psStopAllFx = function () {
    rawPost({ type: "funfx", name: "stop" });   // Layar 2: FunFX.stopAll() -> layer efek + lagu + SoundFX.stopAllPlayback()
    rawPost({ type: "bell", action: "stop" });  // bel (Timer/Bel Cepat)
  };
  (function registerEffectShortcuts_() {
    // SHORTCUT: tombol merah "⏹ Stop Efek" (bar atas Studio) = sama dengan pintasan "fx-stop" (bawaan Alt+Shift+Q) = hentikan SEMUA efek, suara, lagu, bel di Layar 2.
    const topStop = el("psFxStopTop");
    if (topStop) topStop.addEventListener("click", () => window.__psStopAllFx());
    if (!window.PSShortcuts || typeof FunFX === "undefined") return;
    if (topStop) topStop.addEventListener("mouseenter", () => { topStop.title = "Hentikan SEMUA efek, suara, lagu & bel di Layar 2 (pintasan: " + window.PSShortcuts.pretty(window.PSShortcuts.getCombo("fx-stop")) + ")"; });
    const send = (id) => { if (id === "stop") { window.__psStopAllFx(); return; } const qk = FunFX.quick ? FunFX.quick(id) : null; let txt = ""; if (id === "word-custom") { txt = (FunFX.customWord ? FunFX.customWord.resolve(FunFX.getText && FunFX.getText()) : ((FunFX.getText && FunFX.getText()) || prompt("Tulisan timbul apa?") || "")); if (!txt.trim()) return; } if (qk) rawPost({ type: "funfx", name: qk.name, src: qk.src, text: txt, seconds: 12, wstyle: FunFX.getWordStyle ? FunFX.getWordStyle() : undefined, apos: FunFX.getAmenPos ? FunFX.getAmenPos() : undefined, vopt: FunFX.getVehicleOpts ? FunFX.getVehicleOpts() : undefined }); };
    [
      // SHORTCUT-DAFTAR-EFEK: tiap baris = [id, nama di dialog ⚙️, id efek, kombinasi BAWAAN]. Format kombinasi: huruf kecil digabung "+", urutan ctrl, alt, shift, meta, tombol (mis. "alt+shift+z", "ctrl+1", "f9").
      // SHORTCUT-GANTI: ubah teks kombinasi (elemen ke-4) di baris di bawah. Pintasan efek TIDAK memakai logika lama, jadi cukup diubah di sini (atau lewat ⚙️). Hindari F5/Ctrl+R/Ctrl+W (dipakai browser).
      // SHORTCUT: Z/X/C/V = Amin bersama/pria/wanita/anak · L = Seru nama Tuhan · S = Matahari · A/H/O/P = tulisan timbul AMIN/HALELUYA/O TUHAN YESUS/PUJI TUHAN · U = tulisan CUSTOM (isi dari kolom teks Panel Efek) · N = tutup pita Announcement · Q = HENTIKAN SEMUA  (semuanya dengan Alt+Shift).
      ["fx-amen-all", "Amin bersama (suara + gambar)", "amen-all", "alt+shift+z"],
      ["fx-amen-male", "Amin pria", "amen-male", "alt+shift+x"],
      ["fx-amen-female", "Amin wanita", "amen-female", "alt+shift+c"],
      ["fx-amen-kids", "Amin anak-anak", "amen-kids", "alt+shift+v"],
      ["fx-call-lord", "Seru nama Tuhan (🙌 O Tuhan Yesus!)", "call-lord", "alt+shift+l"],
      ["fx-sun", "Matahari: kilauan + tulisan 3D (tanpa suara)", "sun", "alt+shift+s"],
      ["fx-word-amen", "Tulisan AMIN timbul besar (silau 3D)", "word-amen", "alt+shift+a"],
      ["fx-word-haleluya", "Tulisan HALELUYA timbul besar (silau 3D)", "word-haleluya", "alt+shift+h"],
      ["fx-word-lord", "Tulisan O TUHAN YESUS timbul besar (silau 3D)", "word-lord", "alt+shift+o"],
      ["fx-word-puji", "Tulisan PUJI TUHAN timbul besar (silau 3D)", "word-puji", "alt+shift+p"],
      ["fx-word-custom", "Tulisan CUSTOM timbul (isi dari kolom teks Panel Efek)", "word-custom", "alt+shift+u"],
      ["fx-veh-train", "🚂 Kereta api berasap (Berjalan bersama Yesus)", "veh-train", "alt+shift+4"],
      ["fx-veh-carriage", "🐴 Kereta kuda (Berjalan bersama Yesus)", "veh-carriage", "alt+shift+5"],
      ["fx-veh-car", "🚗 Mobil (Berjalan bersama Yesus)", "veh-car", "alt+shift+6"],
      ["fx-veh-heli", "🚁 Helikopter (Terbang bersama Tuhan Yesus)", "veh-heli", "alt+shift+7"],
      ["fx-veh-plane", "✈️ Pesawat terbang (Terbang bersama Tuhan Yesus)", "veh-plane", "alt+shift+8"],
      ["fx-veh-balloon", "🎈 Balon udara (Terbang bersama Tuhan Yesus)", "veh-balloon", "alt+shift+9"],
      ["fx-veh-minibus", "🚙 Minibus hijau (Berjalan bersama Yesus)", "veh-minibus", "alt+shift+i"],
      ["fx-veh-motor", "🏍️ Sepeda motor (Berjalan bersama Yesus)", "veh-motor", "alt+shift+t"],
      ["fx-veh-bus", "🚌 Bus biru (Berjalan bersama Yesus)", "veh-bus", "alt+shift+b"],
      ["fx-veh-ship", "🚢 Kapal laut putih (Berlayar bersama Yesus)", "veh-ship", "alt+shift+f"],
      ["fx-veh-becak", "🛺 Becak (Berjalan bersama Yesus)", "veh-becak", "alt+shift+e"],
      ["fx-veh-bike", "🚲 Sepeda (Berjalan bersama Yesus)", "veh-bike", "alt+shift+d"],
      ["fx-stop", "⏹ HENTIKAN SEMUA efek, suara, lagu & bel", "stop", "alt+shift+q"],
    ].forEach(([id, label, fx, def]) => window.PSShortcuts.registerAction({ id, group: "Efek Layar", label, def, run: () => send(fx) }));
    // SHORTCUT: Alt+Shift+4..9 = kereta api / kereta kuda / mobil / helikopter / pesawat / balon udara · book206: Alt+Shift+I/T/B/F/E/D = minibus hijau / motor / bus biru / kapal laut / becak / sepeda · Alt+Shift+0 = MUTE / UNMUTE suara kendaraan (bawaan: suara NYALA).
    // SHORTCUT-GANTI: ubah teks kombinasi di baris "fx-veh-*" di atas dan di baris "fx-vmute" di bawah (atau lewat ⚙️).
    window.PSShortcuts.registerAction({ id: "fx-vmute", group: "Efek Layar", label: "🔇/🔊 Mute atau nyalakan suara kendaraan (langsung)", def: "alt+shift+0", run: () => { const nx = localStorage.getItem("funfx_song_vmuted") !== "1"; try { localStorage.setItem("funfx_song_vmuted", nx ? "1" : "0"); } catch (e) { /* abaikan */ } rawPost({ type: "funfx", name: "vmute", mute: nx }); } });
    // SHORTCUT: Alt+Shift+N = tutup pita Announcement (tumpuk / sisakan ruang) di Layar 2 dan kembalikan ukuran layar. SHORTCUT-GANTI: ubah teks kombinasi di bawah ini (atau lewat ⚙️).
    window.PSShortcuts.registerAction({ id: "ann-close", group: "Efek Layar", label: "Tutup pita Announcement (tumpuk / sisakan ruang)", def: "alt+shift+n", run: () => rawPost({ type: "annoverlay", show: false }) });
  })();
  // Dipakai wireSlideDisplayModeControls_() supaya klik tombol
  // Asli/Sesuai Lebar/Zoom langsung terlihat di slide yang SEDANG
  // tayang (bukan cuma berlaku utk slide berikutnya).
  function reapplyCurrentSlideDisplayMode_() {
    if (!lastSlidePayload_ || lastSlidePayload_.type !== "slide") return;
    const mode = getSlideDisplayMode_();
    const resend = Object.assign({}, lastSlidePayload_, {
      displayMode: mode.displayMode,
      zoomPct: mode.zoomPct,
    });
    rawPost(resend);
  }

  // BARU (12 Sep 2026) -- pengaturan "🎨 Tampilan" -> "Ukuran Gambar/PDF
  // (Layar 2)": tersimpan per perangkat (localStorage), dibaca ulang di
  // rawPost() di atas tiap kali ada slide dikirim. `displayMode`: salah
  // satu dari "original" (bawaan), "fitwidth", "zoom". `zoomPct`: 100-400,
  // hanya dipakai kalau displayMode==="zoom".
  const SLIDE_DISPLAY_MODE_KEY = "ps_slide_display_mode_v1";
  const SLIDE_ZOOM_PCT_KEY = "ps_slide_zoom_pct_v1";
  function getSlideDisplayMode_() {
    const displayMode = localStorage.getItem(SLIDE_DISPLAY_MODE_KEY) || "original";
    const zoomPct = parseInt(localStorage.getItem(SLIDE_ZOOM_PCT_KEY), 10) || 150;
    return { displayMode, zoomPct };
  }
  function setSlideDisplayMode_(mode) {
    localStorage.setItem(SLIDE_DISPLAY_MODE_KEY, mode);
  }
  function setSlideZoomPct_(pct) {
    localStorage.setItem(SLIDE_ZOOM_PCT_KEY, String(pct));
  }
  window.getSlideDisplayMode_ = getSlideDisplayMode_; // dipakai wireSlideDisplayModeControls_() di bawah

  // BARU (10 Sep 2026, lanjutan permintaan operator) -- "Monitor
  // Pembicara" (Monitor 3, monitor.html) sekarang juga bisa menampilkan
  // CUPLIKAN VIDEO dari apa yang sedang tayang di Layar 2 -- HANYA
  // gambarnya, TANPA suara sama sekali (monitor.html memaksa semua
  // video/iframe di sana `muted`, apa pun status mute Layar 2). Suara
  // yang sesungguhnya untuk jemaat TETAP 100% memakai jalur/logika lama
  // (Layar 2 -> sound system venue) -- fungsi ini TIDAK pernah menyentuh
  // itu, cuma menyalin info video-nya SAJA ke jendela ke-3.
  //
  // rawPost()/post() adalah 2 jalur TUNGGAL yang dipakai SEMUA pengiriman
  // ke Layar 2 di seluruh file ini (youtube, localvideo, canva,
  // soundcloud, map, modescreen, slide gambar, teks, clear, dst) --
  // jadi cukup disadap DI SINI SAJA, tidak perlu menyisipkan kode
  // serupa di puluhan tempat lain. Pengecualian: Presentation.sendVerse/
  // sendVerseMulti/sendKidung/sendFreeText yang dipanggil LANGSUNG (tidak
  // lewat rawPost/post) di sendGenericItemLive()/sendKidungSlide()/tab
  // Ayat Cepat -- lokasi itu memanggil clearMonitorVideo_() sendiri
  // secara eksplisit (lihat catatan di situ), karena semuanya memang
  // konten NON-video.
  function syncMonitorVideoForPayload_(payload) {
    if (typeof Presentation === "undefined" || !Presentation.postMonitorVideo || !payload) return;
    if (payload.type === "youtube") {
      Presentation.postMonitorVideo({ kind: "youtube", embedUrl: payload.embedUrl || "" });
    } else if (payload.type === "localvideo") {
      if (payload.action === "stop") clearMonitorVideo_();
      else Presentation.postMonitorVideo({ kind: "localvideo", blob: payload.blob || null, name: payload.name || "", autoplay: payload.autoplay !== false });
    } else if (payload.type === "localvideo_control") {
      // Monitor 3 selalu senyap -- hanya teruskan play/pause/stop
      // (posisi pemutaran), JANGAN mute/unmute (tidak relevan, dan
      // supaya tidak pernah tanpa sengaja membunyikan Monitor 3).
      if (payload.action === "play" || payload.action === "pause" || payload.action === "stop") {
        if (typeof Presentation.postMonitorVideoControl === "function") Presentation.postMonitorVideoControl(payload.action);
      }
    } else {
      // Semua tipe lain (teks, ayat, kidung, slide gambar/PDF, canva,
      // soundcloud, peta, mode layar, clear, black, dst) BUKAN video --
      // sembunyikan area video di Monitor 3, balik ke tampilan teks
      // Sekarang/Selanjutnya biasa.
      clearMonitorVideo_();
    }
  }
  function clearMonitorVideo_() {
    if (typeof Presentation !== "undefined" && Presentation.postMonitorVideo) Presentation.postMonitorVideo({ kind: "none" });
  }

  // ------------------------------------------------------------
  // AUDIO LATAR (SoundCloud / YouTube / MP3) -- DIPINDAH ke js/bg-audio.js
  // (19 Sep 2026, permintaan operator: setting audio di dalam berkas
  // raksasa ini "agak sulit"). Berkas itu dimuat SEBELUM ini (lihat urutan
  // <script> di index.html). Nama-nama fungsi di bawah SAMA PERSIS dengan
  // dulu, jadi semua pemanggilnya di file ini tidak berubah. Status bersama
  // dibaca lewat BG.shared (lagu yang sedang dimuat/null), BG.error dan
  // BG.pendingArrow (bait yang "siap", menunggu panah kanan).
  // Peta lengkap "mau ubah apa -> fungsi mana": lihat kepala js/bg-audio.js.
  // ------------------------------------------------------------
  // ------------------------------------------------------------
  // DIUBAH (20 Sep 2026, perbaikan "Studio & notifikasi tidak bisa dibuka") --
  // Dulu baris `window.BgAudioModule.create(...)` di sini melempar TypeError
  // kalau js/bg-audio.js tidak termuat (belum ter-upload / 404 / cache
  // campuran). Akibatnya SELURUH file ini gagal dimuat -> Studio tidak bisa
  // dibuka, dan js/app.js ikut error di DOMContentLoaded (typeof pada `const`
  // yang belum terisi = ReferenceError) sehingga inisialisasi sesudahnya
  // (termasuk AdminBell = notifikasi) tidak pernah jalan.
  // Sekarang: modul Audio Latar dicoba dibuat dalam try/catch. Kalau gagal
  // ATAU versinya tidak cocok (fungsi yang dibutuhkan tidak ada), dipakai
  // "pengganti kosong" (makeBgAudioFallback_) -- Studio TETAP terbuka normal,
  // hanya fitur Audio Latar yang nonaktif, plus banner peringatan yang
  // menyebut berkas mana yang bermasalah (showBgAudioModuleWarning_()).
  // ------------------------------------------------------------
  const BG_FN_REQUIRED_ = [
    "normBgKind_", "isManagedBgKind_", "isManagedBg_", "guessBgKindFromUrl_", "loadSharedBgAudio_",
    "controlSharedBgAudio_", "autoplayBgAudioIfEnabled_", "handleBgForActiveItem_", "startBgForItem_",
    "onSharedBgAudioChange_", "bgNowState_", "bgKindName_", "refreshBgRowBadges_", "showBgAudioErrorToast_",
    "bgAudioRowIconHtml_", "bgAudioControlsHtml_", "wireBgAudioControlsInBox_", "openBgAudioDialog_",
  ];
  let bgAudioModuleProblem_ = ""; // teks masalah (kosong = modul sehat)
  function makeBgAudioFallback_() {
    const noop = () => {};
    const noopWarn = () => { showBgAudioModuleWarning_(true); };
    return {
      isFallback: true,
      shared: null, error: null, pendingArrow: null,
      clearPreviewRefresh: noop, onChange: noop, onProgress: noop, handlePresenterMessage: () => false,
      BG_STATE_TEXT_: { none: ["⚪", "AUDIO LATAR NONAKTIF"], loaded: ["⚪", ""], armed: ["⚪", ""], connecting: ["⚪", ""], playing: ["⚪", ""], paused: ["⚪", ""], error: ["⚪", ""] },
      fn: {
        normBgKind_: (k) => (k === "yt" ? "yt" : (k === "sc" ? "sc" : "mp3")),
        isManagedBgKind_: (k) => k === "yt" || k === "sc",
        isManagedBg_: () => false,
        guessBgKindFromUrl_: () => "mp3",
        loadSharedBgAudio_: noopWarn, controlSharedBgAudio_: noop, autoplayBgAudioIfEnabled_: noop,
        handleBgForActiveItem_: noop, startBgForItem_: noop, onSharedBgAudioChange_: noop,
        bgNowState_: () => ({ key: "none", label: "", kind: "" }), bgKindName_: () => "",
        refreshBgRowBadges_: noop, showBgAudioErrorToast_: noop, showBgAudioInfoToast_: noop,
        bgAudioRowIconHtml_: () => "", bgAudioControlsHtml_: () => "", wireBgAudioControlsInBox_: noop,
        openBgAudioDialog_: noopWarn,
      },
    };
  }
  function showBgAudioModuleWarning_(useAlert) {
    if (!bgAudioModuleProblem_) return;
    const msg = "⚠️ Fitur Audio Latar NONAKTIF (Studio tetap bisa dipakai untuk yang lain).\n" + bgAudioModuleProblem_ +
      "\n\nSolusi: pastikan SEMUA berkas di folder js/ (termasuk yang baru: bg-audio.js, bg-audio-dialog.js, bg-audio-library.js, bg-audio-source-kidung.js, bg-audio-source-upload.js) ter-upload ke hosting, lalu muat ulang dengan Ctrl+Shift+R.";
    if (useAlert) { alert(msg); return; }
    if (document.getElementById("psBgAudioWarn") || !document.body) return;
    const bar = document.createElement("div");
    bar.id = "psBgAudioWarn";
    bar.style.cssText = "position:fixed; left:12px; right:12px; bottom:12px; z-index:100000; background:#3a1414; color:#fecaca; border:2px solid #ef4444; border-radius:10px; padding:10px 14px; font-size:13px; line-height:1.4; white-space:pre-wrap;";
    bar.textContent = msg + "\n";
    const x = document.createElement("button");
    x.type = "button"; x.textContent = "Tutup"; x.style.cssText = "margin-top:6px;";
    x.addEventListener("click", () => bar.remove());
    bar.appendChild(x);
    document.body.appendChild(bar);
  }
  let BG;
  try {
    if (!window.BgAudioModule || typeof window.BgAudioModule.create !== "function") {
      throw new Error("Berkas js/bg-audio.js tidak termuat (belum ter-upload, 404, atau urutan <script> di index.html salah -- harus SEBELUM presentation-studio.js).");
    }
    BG = window.BgAudioModule.create({ rawPost, el, escapeHtml, extractYoutubeId, buildYoutubeEmbedUrl });
    const missingFns = BG_FN_REQUIRED_.filter((n) => !BG || !BG.fn || typeof BG.fn[n] !== "function");
    if (missingFns.length) {
      throw new Error("Berkas js/bg-audio.js versinya tidak cocok dengan presentation-studio.js (fungsi hilang: " + missingFns.join(", ") + "). Kemungkinan berkas lama masih tersimpan di cache browser/hosting -- salah satu berkas belum ter-upload versi terbarunya.");
    }
  } catch (e) {
    console.error("Audio Latar dinonaktifkan:", e);
    bgAudioModuleProblem_ = String((e && e.message) || e);
    BG = makeBgAudioFallback_();
    setTimeout(() => showBgAudioModuleWarning_(false), 1500); // banner muncul beberapa detik setelah halaman siap
  }
  const {
    normBgKind_,
    isManagedBgKind_,
    isManagedBg_,
    guessBgKindFromUrl_,
    loadSharedBgAudio_,
    controlSharedBgAudio_,
    autoplayBgAudioIfEnabled_,
    handleBgForActiveItem_,
    startBgForItem_,
    onSharedBgAudioChange_,
    bgNowState_,
    bgKindName_,
    refreshBgRowBadges_,
    showBgAudioErrorToast_,
    showBgAudioInfoToast_ = () => {}, // BARU (30 Sep 2026) -- default aman kalau bg-audio.js lama masih ter-cache
    bgAudioRowIconHtml_,
    bgAudioControlsHtml_,
    wireBgAudioControlsInBox_,
    // BARU (1 Okt 2026) -- default aman kalau bg-audio.js lama masih ter-cache
    toggleBgPlayPause_ = () => controlSharedBgAudio_("play"),
    bgIsRunning_ = () => false,
    adoptSharedBgAudio_ = () => {},
    syncArmForItem_ = () => {},
  } = BG.fn;
  const BG_STATE_TEXT_ = BG.BG_STATE_TEXT_; // teks + ikon tiap status (dipakai kotak status di panel Kidung)

  // ------------------------------------------------------------
  // BARU (book200, permintaan operator: "menjalankan YouTube/musik di latar belakang bingung -- buat yang mudah, dan bisa MENGHAPUS
  // YouTube/berkas musik yang berjalan di latar, tidak perlu visual") -- 🎧 MUSIK LATAR (cara mudah).
  // Dulu satu-satunya jalan: buka Kidung dulu (panel Audio Latar baru muncul), atau pasang 🎧 per slide lalu atur mode panah. Sekarang
  // satu tombol "🎧 Musik" di bar atas Studio -> kotak kecil: tempel link YouTube / SoundCloud / MP3 ATAU pilih berkas dari perangkat ->
  // ▶ Putar. Hanya SUARA (YouTube dimuat tersembunyi di Layar 2 -- tidak ada gambar). ⏯ Jeda/Lanjut, ⏹ Hentikan (bisa diputar lagi dari awal),
  // 🗑 Hapus (berhenti + dilupakan; berkas upload boleh ikut dihapus dari perangkat). Daftar "Tadi diputar" untuk memutar ulang cepat.
  // Memakai SALURAN AUDIO LATAR YANG SAMA (satu audio sekali waktu) -- jadi tetap selaras dengan 🎧 per slide & panel Kidung.
  // Pintasan: "music-panel" (buka kotak) & "music-stop" (hentikan) -- lihat js/shortcuts.js / ⚙️.
  // ------------------------------------------------------------
  (function initQuickMusic_() {
    const REC_KEY = "ps_music_recent_v1";
    const loadRec = () => { try { const a = JSON.parse(localStorage.getItem(REC_KEY) || "[]"); return Array.isArray(a) ? a : []; } catch (e) { return []; } };
    const saveRec = (a) => { try { localStorage.setItem(REC_KEY, JSON.stringify(a.slice(0, 10))); } catch (e) { /* abaikan */ } };
    const rememberRec = (r) => saveRec([r].concat(loadRec().filter((x) => x.url !== r.url)));
    const user = () => (typeof currentUser !== "undefined" && currentUser) ? currentUser : "tamu";
    const lib = () => window.BgAudioLibrary || null;
    let overlay = null, timer = null;

    function ensureStyle() {
      if (document.getElementById("psMusicStyle")) return;
      const st = document.createElement("style"); st.id = "psMusicStyle";
      st.textContent = `
#psMusicOverlay{position:fixed;inset:0;z-index:100020;background:#000a;display:flex;align-items:center;justify-content:center;padding:12px}
#psMusicOverlay .psm-panel{width:min(560px,100%);max-height:92vh;overflow:auto;background:#fffaf0;color:#3b2a14;border-radius:14px;box-shadow:0 10px 40px #0008;padding:14px 16px;font:14px/1.4 system-ui,sans-serif}
#psMusicOverlay .psm-head{display:flex;align-items:center;gap:8px;margin-bottom:4px}
#psMusicOverlay .psm-head b{font-size:17px;flex:1}
#psMusicOverlay .psm-steps{margin:6px 0 10px;padding-left:18px;font-size:12.5px;color:#6b5a3a}
#psMusicOverlay .psm-row{display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin:6px 0}
#psMusicOverlay input[type=text]{flex:1;min-width:150px;padding:8px 10px;border:1px solid #c9a95a;border-radius:8px;font-size:14px}
#psMusicOverlay .psm-btn{padding:8px 12px;border-radius:9px;border:1px solid #b8860b;background:#fff3d6;cursor:pointer;font-weight:700;color:#3b2a14}
#psMusicOverlay .psm-btn.pri{background:#b8860b;color:#fff}
#psMusicOverlay .psm-btn.red{background:#c0392b;color:#fff;border-color:#922b21}
#psMusicOverlay .psm-now{margin:10px 0;padding:10px 12px;border-radius:10px;background:#1b1b1b;color:#eee;border-left:6px solid #777;font-weight:700}
#psMusicOverlay .psm-now[data-k=playing]{border-left-color:#2ecc71}#psMusicOverlay .psm-now[data-k=connecting],#psMusicOverlay .psm-now[data-k=loaded]{border-left-color:#3b82f6}
#psMusicOverlay .psm-now[data-k=paused]{border-left-color:#f1c40f}#psMusicOverlay .psm-now[data-k=error]{border-left-color:#e74c3c}
#psMusicOverlay .psm-lab{margin:12px 0 4px;font-size:12px;font-weight:800;color:#8a5a00;text-transform:uppercase;letter-spacing:.04em}
#psMusicOverlay .psm-rec{display:flex;gap:6px;align-items:center;padding:4px 0;border-bottom:1px dashed #ead9b5}
#psMusicOverlay .psm-rec span{flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}`;
      document.head.appendChild(st);
    }

    function nowText_() {
      if (BG.isFallback) return ["k", "none", "⚠️ Audio Latar nonaktif: berkas js/bg-audio.js belum termuat/versinya tidak cocok."];
      const stt = bgNowState_();
      const t = (BG_STATE_TEXT_ && BG_STATE_TEXT_[stt.key]) || ["⚪", stt.key];
      const lab = stt.key === "none" ? "Belum ada musik latar. Tempel link atau pilih berkas di atas." : (stt.label || "");
      return [stt.key, stt.key, (stt.key === "none" ? "⚪ " : t[0] + " ") + (stt.key === "none" ? lab : t[1] + (lab ? " — " + lab : "")) + (stt.guess ? " (perkiraan)" : "") + (stt.message ? " — " + stt.message : "")];
    }
    function refresh_() {
      if (!overlay) return;
      const [, k, txt] = nowText_();
      const now = overlay.querySelector(".psm-now"); now.setAttribute("data-k", k); now.textContent = txt;
      const running = k === "playing" || k === "connecting";
      const toggle = overlay.querySelector('[data-a="toggle"]'); if (toggle) toggle.textContent = running ? "⏸ Jeda" : "▶ Putar / Lanjut";
      const has = !!BG.shared;
      ["toggle", "stop", "forget", "loop"].forEach((a) => { const b = overlay.querySelector('[data-a="' + a + '"]'); if (b) b.disabled = !has; });
      const loop = overlay.querySelector('[data-a="loop"]'); if (loop) loop.textContent = BG.shared && BG.shared.loop ? "🔁 Ulang: NYALA" : "🔁 Ulang: mati";
      syncTop_();
    }
    function syncTop_() {
      const stopTop = el("psMusicStopTop"), btn = el("psMusicBtn");
      const has = !!BG.shared;
      if (stopTop) stopTop.hidden = !has;
      if (btn) { const k = BG.isFallback ? "none" : bgNowState_().key; btn.textContent = (k === "playing" || k === "connecting") ? "🎧 Musik ▶" : "🎧 Musik"; }
    }
    function renderRecent_() {
      if (!overlay) return;
      const box = overlay.querySelector(".psm-list"); box.innerHTML = "";
      const rec = loadRec();
      if (!rec.length) { box.textContent = "Belum ada."; return; }
      rec.forEach((r) => {
        const row = document.createElement("div"); row.className = "psm-rec";
        const sp = document.createElement("span"); sp.textContent = (r.kind === "yt" ? "📺 " : r.kind === "sc" ? "☁️ " : r.upload ? "📁 " : "🎵 ") + (r.label || r.url); sp.title = r.url;
        const pb = document.createElement("button"); pb.type = "button"; pb.className = "psm-btn"; pb.textContent = "▶"; pb.title = "Putar lagi";
        pb.addEventListener("click", () => playLoaded_(r.kind, r.url, r.label, !!(overlay.querySelector('[data-a="loopchk"]') || {}).checked));
        const xb = document.createElement("button"); xb.type = "button"; xb.className = "psm-btn"; xb.textContent = "✕"; xb.title = r.upload ? "Hapus dari daftar DAN dari perangkat" : "Hapus dari daftar";
        xb.addEventListener("click", async () => {
          if (r.upload && lib() && r.id) { if (!confirm("Hapus berkas \"" + (r.label || "musik") + "\" dari perangkat ini juga?")) return; try { await lib().remove(user(), r.id); } catch (e) { /* abaikan */ } if (BG.shared && BG.shared.url === r.url) controlSharedBgAudio_("stop", { silent: true }); }
          saveRec(loadRec().filter((x) => x.url !== r.url)); renderRecent_(); refresh_();
        });
        row.appendChild(sp); row.appendChild(pb); row.appendChild(xb); box.appendChild(row);
      });
    }

    // muat + putar: memakai saluran Audio Latar yang sama (loadSharedBgAudio_ lalu "play", seperti startBgForItem_)
    function playLoaded_(kind, url, label, loop, extra) {
      if (BG.isFallback) { alert("Audio Latar nonaktif: berkas js/bg-audio.js belum termuat. Upload ulang semua berkas lalu muat ulang dengan Ctrl+Shift+R."); return false; }
      loadSharedBgAudio_(kind, url, label || "Musik latar", !!loop);
      if (!BG.shared || BG.shared.url !== url) return false; // gagal dimuat (mis. link YouTube tidak dikenali) -- pesan sudah muncul
      controlSharedBgAudio_("play");
      rememberRec(Object.assign({ kind, url, label: label || "" }, extra || {}));
      renderRecent_(); refresh_();
      return true;
    }
    function playLink_() {
      const inp = overlay.querySelector('[data-a="link"]');
      let url = String(inp.value || "").trim();
      if (!url) { inp.focus(); return; }
      const m = /https?:\/\/[^\s<>"']+/i.exec(url);
      if (!m) { alert("Itu bukan link. Tempel link YouTube / SoundCloud / MP3 yang diawali https:// — atau pilih berkas lewat tombol 📁."); inp.focus(); return; }
      url = m[0].replace(/[)\].,;:!?]+$/, "");
      const kind = guessBgKindFromUrl_(url);
      let label = kind === "yt" ? "YouTube" : kind === "sc" ? "SoundCloud" : decodeURIComponent((url.split("?")[0].split("/").pop() || "MP3")).slice(0, 40);
      if (kind === "sc" && window.SCLink) url = window.SCLink.clean(url) || url;
      if (playLoaded_(kind, url, label, overlay.querySelector('[data-a="loopchk"]').checked)) inp.value = "";
    }
    async function pickFile_(file) {
      if (!file) return;
      if (!lib()) { alert("Pustaka berkas audio (js/bg-audio-library.js) belum termuat."); return; }
      try {
        const entry = await lib().add(user(), file, {});
        playLoaded_("mp3", lib().uploadUrl(entry.id), entry.name, overlay && overlay.querySelector('[data-a="loopchk"]').checked, { upload: true, id: entry.id });
      } catch (e) { alert((e && e.message) || "Gagal memuat berkas musik."); }
    }
    function forget_() {
      const sh = BG.shared; if (!sh) return;
      const r = loadRec().find((x) => x.url === sh.url);
      controlSharedBgAudio_("stop", { silent: true }); // tanpa keep = berhenti + dilupakan (saluran dikosongkan)
      if (r && r.upload && lib() && r.id && confirm("Berkas \"" + (r.label || "musik") + "\" ini tersimpan di perangkat. Hapus juga dari perangkat?")) {
        lib().remove(user(), r.id).catch(() => {}); saveRec(loadRec().filter((x) => x.url !== r.url));
      }
      renderRecent_(); refresh_();
    }
    function close_() { if (overlay) { overlay.remove(); overlay = null; } if (timer) { clearInterval(timer); timer = null; } syncTop_(); }
    function open_() {
      if (overlay) return;
      ensureStyle();
      overlay = document.createElement("div"); overlay.id = "psMusicOverlay";
      overlay.innerHTML = `<div class="psm-panel" role="dialog" aria-label="Musik Latar">
        <div class="psm-head"><b>🎧 Musik Latar</b><button type="button" class="psm-btn" data-a="close" aria-label="Tutup">✕</button></div>
        <div style="font-size:12.5px;color:#6b5a3a">Hanya SUARA di belakang layar — tidak ada gambar/video yang tampil.</div>
        <ol class="psm-steps"><li>Tempel link <b>YouTube / SoundCloud / MP3</b> — <i>atau</i> pilih berkas musik dari perangkat.</li><li>Tekan <b>▶ Putar</b>.</li><li><b>⏹ Hentikan</b> = berhenti (bisa diputar lagi dari awal). <b>🗑 Hapus</b> = berhenti &amp; dilupakan.</li></ol>
        <div class="psm-row"><input type="text" data-a="link" placeholder="Tempel link YouTube / SoundCloud / MP3 di sini" /><button type="button" class="psm-btn pri" data-a="playlink">▶ Putar</button></div>
        <div class="psm-row"><button type="button" class="psm-btn" data-a="pickfile">📁 Pilih berkas musik…</button><input type="file" data-a="file" accept="audio/*" hidden /><label style="display:flex;gap:4px;align-items:center"><input type="checkbox" data-a="loopchk" /> 🔁 ulang terus</label></div>
        <div class="psm-now" data-k="none" role="status" aria-live="polite"></div>
        <div class="psm-row"><button type="button" class="psm-btn pri" data-a="toggle">▶ Putar / Lanjut</button><button type="button" class="psm-btn" data-a="stop">⏹ Hentikan</button><button type="button" class="psm-btn red" data-a="forget">🗑 Hapus</button><button type="button" class="psm-btn" data-a="loop">🔁 Ulang: mati</button></div>
        <div class="psm-lab">Tadi diputar</div><div class="psm-list"></div></div>`;
      document.body.appendChild(overlay);
      const q = (a) => overlay.querySelector('[data-a="' + a + '"]');
      q("close").addEventListener("click", close_);
      overlay.addEventListener("mousedown", (e) => { if (e.target === overlay) close_(); });
      q("playlink").addEventListener("click", playLink_);
      q("link").addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); playLink_(); } });
      q("pickfile").addEventListener("click", () => q("file").click());
      q("file").addEventListener("change", () => { const f = q("file").files && q("file").files[0]; q("file").value = ""; pickFile_(f); });
      q("toggle").addEventListener("click", () => { toggleBgPlayPause_(); setTimeout(refresh_, 200); });
      q("stop").addEventListener("click", () => { controlSharedBgAudio_("stop", { keep: true }); refresh_(); });
      q("forget").addEventListener("click", forget_);
      q("loop").addEventListener("click", () => { controlSharedBgAudio_("toggleloop"); setTimeout(refresh_, 200); });
      renderRecent_(); refresh_();
      timer = setInterval(refresh_, 1200);
      setTimeout(() => { try { q("link").focus(); } catch (e) { /* abaikan */ } }, 50);
    }
    document.addEventListener("keydown", (e) => { if (e.key === "Escape" && overlay) { e.preventDefault(); e.stopPropagation(); close_(); } }, true);
    const btn = el("psMusicBtn"); if (btn) btn.addEventListener("click", open_);
    const stopTop = el("psMusicStopTop");
    if (stopTop) stopTop.addEventListener("click", () => { if (BG.shared) controlSharedBgAudio_("stop", { keep: true }); syncTop_(); });
    setInterval(syncTop_, 2000);
    window.__psMusic = { open: open_, close: close_, stop: () => { if (BG.shared) controlSharedBgAudio_("stop", { keep: true }); syncTop_(); }, playLoaded: playLoaded_ };
    // SHORTCUT: pintasan "music-panel" (bawaan Alt+Shift+M = buka kotak Musik Latar) & "music-stop" (bawaan Alt+Shift+K = hentikan musik latar).
    // SHORTCUT-GANTI: ubah teks kombinasi di dua baris di bawah (atau lewat ⚙️).
    if (window.PSShortcuts) {
      window.PSShortcuts.registerAction({ id: "music-panel", group: "Efek Layar", label: "Buka kotak 🎧 Musik Latar (YouTube / MP3 di belakang layar)", def: "alt+shift+m", run: () => open_() });
      window.PSShortcuts.registerAction({ id: "music-stop", group: "Efek Layar", label: "⏹ Hentikan musik latar", def: "alt+shift+k", run: () => window.__psMusic.stop() });
    }
  })();

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }

  // BARU (4 Sep 2026 v2, permintaan operator) -- tampilkan/sembunyikan
  // progress bar + kolom waktu LIVE (#psYtLiveBar, lihat wireYtControls())
  // sesuai apakah yang SEDANG tayang video YouTube atau bukan, DAN reset
  // tampilannya ke 00:00:00/durasi belum diketahui setiap kali video yang
  // ditayangkan BERGANTI (embedUrl beda dari sebelumnya) -- supaya sisa
  // posisi/durasi video LAMA tidak nyangkut kelihatan di video BARU
  // sebelum laporan posisi pertamanya (present_yt_progress) tiba.
  let lastYtEmbedUrlForLiveBar = null;
  function syncYtLiveBarVisibility(payload) {
    const wrap = el("psYtLiveBar");
    if (!wrap) return;
    const wasHidden = wrap.hidden;
    if (payload && payload.type === "youtube") {
      wrap.hidden = false;
      if (payload.embedUrl && payload.embedUrl !== lastYtEmbedUrlForLiveBar) {
        lastYtEmbedUrlForLiveBar = payload.embedUrl;
        if (typeof window.resetYtLiveBar === "function") window.resetYtLiveBar();
        // FIX (27 Sep 2026, laporan operator "ganti link YouTube, tombol
        // Play/Pause tidak balik ke awal") -- video BARU yang baru saja
        // dimuat BELUM main (menunggu operator menekan ▶️ sendiri, lihat
        // catatan "needsSoundUnlock" di wireYtControls()), tapi `ytIsPlaying`
        // (status tombol gabungan Play/Pause) dulu TIDAK pernah direset di
        // sini -- kalau video SEBELUMNYA sempat diputar (ytIsPlaying=true),
        // status itu "nyangkut" ikut terbawa ke video baru, tombol jadi
        // tampil "⏸️ Pause" padahal video barunya belum pernah ditekan main
        // sama sekali -- operator harus klik Pause dulu (tidak berefek)
        // baru klik Play. Reset di sini (SETIAP video baru, sama seperti
        // resetYtLiveBar() di atas) supaya tombol selalu mulai dari
        // "▶️ Play" yang benar untuk video yang baru dimuat.
        if (typeof window.resetYtPlayPauseState_ === "function") window.resetYtPlayPauseState_();
      }
    } else {
      wrap.hidden = true;
      lastYtEmbedUrlForLiveBar = null;
    }
    // BARU (4 Sep 2026, permintaan operator) -- lihat catatan panjang di
    // window.refreshPreviewSplitterSpacing() (wirePreviewResize(), bawah
    // file ini): begitu livebar berganti tampil/sembunyi, kotak
    // Berikutnya/Tayang perlu langsung menyesuaikan tinggi supaya tidak
    // kepotong. requestAnimationFrame supaya diukur SETELAH `wrap.hidden`
    // di atas benar-benar diterapkan browser (getBoundingClientRect
    // livebar butuh itu sudah ter-render).
    if (wasHidden !== wrap.hidden && typeof window.refreshPreviewSplitterSpacing === "function") {
      requestAnimationFrame(() => window.refreshPreviewSplitterSpacing());
    }
  }

  // book169 -- sel "nempel": karakter Mandarin di atas, 1 suku kata pinyin tepat di bawahnya.
  function rubyCellsHtml_(cells) {
    return '<span class="rb-line">' + (cells || []).map((c) =>
      '<span class="rb-cell">' + (c.num ? '<sup class="rb-num">' + escapeHtml(String(c.num)) + '</sup>' : '') +
      '<span class="rb-han">' + escapeHtml(c.han || "") + '</span><span class="rb-py">' + escapeHtml(c.py || "") + '</span></span>').join("") + '</span>';
  }
  function renderStudioPreview(payload) {
    const box = el("psPreviewBox");
    if (!box) return;
    syncYtLiveBarVisibility(payload);
    // BARU (18 Sep 2026 v3) -- reset di sini, BUKAN cuma di cabang
    // "kidung" di bawah (lihat wireBgAudioControlsInBox_()) -- supaya
    // begitu pindah dari slide kidung yang PUNYA mini-kontrol Audio
    // Latar ke jenis tayangan lain (ayat/YouTube/dst, semuanya `return`
    // lebih awal dari cabang kidung), slot ini tidak nyangkut menunjuk
    // ke tombol lama yang sudah tidak ada lagi di kotak ini.
    BG.clearPreviewRefresh();
    if (!payload || payload.type === "clear") {
      box.innerHTML = '<div class="present-preview-idle">Belum ada tayangan</div>';
      return;
    }
    if (payload.type === "black") { box.innerHTML = '<div class="present-preview-black">⬛ Layar Hitam</div>'; return; }
    if (payload.type === "logo") { box.innerHTML = '<div class="present-preview-idle">◆ Logo ditampilkan</div>'; return; }
    if (payload.type === "youtube") {
      // BARU (4 Sep 2026 v3) -- setiap kali video BARU ditayangkan (baik
      // ke Layar 2 maupun kotak pratinjau ini), tandai bahwa ▶️ Play
      // BERIKUTNYA yang ditekan operator perlu "trik" mute->play->unmute
      // otomatis (lihat wireYtControls()) supaya suara langsung terdengar
      // dari 1x tekan saja -- lihat catatan panjang di sana kenapa perlu.
      if (payload.embedUrl && typeof window.markYtNeedsSoundUnlock === "function") window.markYtNeedsSoundUnlock();
      // PERBAIKAN (laporan operator, 19 Agu 2026): kotak pratinjau ini
      // adalah iframe YouTube TERPISAH dari yang sungguh tayang di Layar 2
      // (present.html) -- 2 pemutar video yang berlainan sepenuhnya.
      // Sebelumnya iframe ini dibiarkan bisa diklik langsung (kontrol
      // bawaan YouTube-nya sendiri), jadi operator yang menekan ⏸️ pada
      // video di sini MENGIRA itu ikut menjeda Layar 2 -- padahal tidak,
      // karena 2 iframe itu tidak saling tersambung. Sekarang iframe ini
      // dibuat tidak bisa diklik (pointer-events:none) + label kecil,
      // supaya operator SELALU pakai tombol ▶️/⏸️/🔇 di atas (baris
      // wireYtControls()) -- dan tombol itu sekarang ikut mengontrol
      // pratinjau mini ini juga (lihat syncPreviewYtControl()), supaya
      // keduanya (pratinjau & Layar 2) selalu terlihat sinkron.
      box.innerHTML = payload.embedUrl
        ? `<div style="position:absolute; inset:0;">
             <iframe id="psYtPreviewFrame" src="${escapeHtml(toStudioPreviewEmbedUrl(payload.embedUrl))}" style="position:absolute; inset:0; width:100%; height:100%; border:0; pointer-events:none;" allow="autoplay; encrypted-media" title="Pratinjau video"></iframe>
             <div style="position:absolute; left:0; right:0; bottom:0; padding:3px 8px; font-size:11px; background:rgba(0,0,0,.55); color:#fff; pointer-events:none;">${ytPreviewSoundMode ? "🔊 Pratinjau (bersuara -- mode uji coba 1 laptop) — tekan ▶️/⏸️/🔇 di atas" : "🔇 Pratinjau (bisu) — pakai ▶️/⏸️/🔇 di atas untuk Layar 2"}</div>
           </div>`
        : '<div class="present-preview-idle">▶️ Video YouTube</div>';
      return;
    }
    if (payload.type === "slide") {
      box.innerHTML = payload.imageUrl
        ? `<img src="${payload.imageUrl}" style="max-width:100%; max-height:100%; object-fit:contain; display:block;" />`
        : '<div class="present-preview-idle">🖼️ Slide</div>';
      return;
    }
    // BARU (4 Sep 2026) -- pratinjau ringkas untuk Canva/SoundCloud (tab
    // "🔗 Link"). TIDAK dibuat iframe hidup di sini (beda dari pratinjau
    // YouTube di atas) -- Canva tidak boleh diklik 2x sembarangan dari
    // kotak kecil ini (bisa membingungkan mana yang "sungguh Layar 2"),
    // dan SoundCloud lebih jelas cukup 1 sumber SC.Widget (di Layar 2
    // sendiri) supaya kontrol Play/Pause Studio selalu sinkron dengan
    // 1 widget yang sama, bukan 2 widget terpisah yang bisa berbeda.
    if (payload.type === "canva") {
      box.innerHTML = `<div class="present-preview-idle">🖼️ Canva${payload.title ? ": " + escapeHtml(payload.title) : ""} — tayang di Layar 2</div>`;
      return;
    }
    if (payload.type === "soundcloud") {
      box.innerHTML = `<div class="present-preview-idle">🎧 SoundCloud${payload.title ? ": " + escapeHtml(payload.title) : ""} — putar di Layar 2</div>`;
      return;
    }
    if (payload.type === "mp3") {
      box.innerHTML = `<div class="present-preview-idle">🎵 MP3/Audio${payload.title ? ": " + escapeHtml(payload.title) : ""} — putar di Layar 2</div>`;
      return;
    }
    // BARU (7 Sep 2026, permintaan operator) -- 🎬 Video Lokal (MP4).
    // TIDAK dibuat pratinjau video hidup di kotak kecil ini (beda dari
    // YouTube di atas) -- Blob-nya SUDAH dikirim ke Layar 2 lewat
    // postMessage (lihat wireLocalVideoTab()), membuat pemutar KEDUA di
    // sini cuma buang-buang memori untuk video yang sama persis.
    if (payload.type === "localvideo") {
      box.innerHTML = `<div class="present-preview-idle">🎬 Video Lokal${payload.name ? ": " + escapeHtml(payload.name) : ""} — tayang di Layar 2</div>`;
      return;
    }
    // BARU (9 Sep 2026) -- pratinjau ringkas untuk "🖥️ Mode & Peta"
    // (Welcome/Next Up & Peta Interaktif) di kotak "Tayang" Studio.
    if (payload.type === "modescreen") {
      const kindMeta = (window.MODE_SCREEN_KIND_META && window.MODE_SCREEN_KIND_META[payload.kind]) || { icon: "👋", label: "Welcome" };
      box.innerHTML = `<div class="present-preview-idle">${kindMeta.icon} ${kindMeta.label}${payload.title ? ": " + escapeHtml(payload.title) : ""} — tayang di Layar 2</div>`;
      return;
    }
    if (payload.type === "map") {
      box.innerHTML = `<div class="present-preview-idle">🗺️ Peta${payload.pin ? " — fokus: " + escapeHtml(payload.pin.label || "") : ""} — tayang di Layar 2</div>`;
      return;
    }
    // BARU (9 Sep 2026) -- pratinjau ringkas untuk "🎡 Roda Undian" di
    // kotak "Tayang" Studio (dipanggil dari js/games/roda-putar.js).
    if (payload.type === "wheel") {
      box.innerHTML = `<div class="present-preview-idle">🎡 Roda Undian — tayang di Layar 2</div>`;
      return;
    }
    // PERBAIKAN (16 Sep 2026, laporan operator) -- 🧩 Kuis 9 Kotak &
    // 📊 Survei Membuktikan sebelumnya TIDAK punya blok di sini sama
    // sekali, padahal broadcast_() di kedua file game (js/games/
    // kuis-9-kotak.js & js/games/survei-membuktikan.js) SELALU memanggil
    // renderStudioPreview({type:"quiz9"|"survei"}) tiap ada perubahan.
    // Akibatnya kotak pratinjau "Tayang" di panel Studio diam saja tidak
    // ter-update sama sekali untuk 2 game ini (padahal Layar 2 sendiri
    // sudah benar) -- terlihat seperti gamenya "tidak tampil".
    if (payload.type === "quiz9") {
      box.innerHTML = `<div class="present-preview-idle">🧩 Kuis 9 Kotak — tayang di Layar 2</div>`;
      return;
    }
    if (payload.type === "survei") {
      box.innerHTML = `<div class="present-preview-idle">📊 Survei Membuktikan — tayang di Layar 2</div>`;
      return;
    }
    // BARU (17 Sep 2026, permintaan operator) -- 🌱 Penciptaan (7 hari),
    // dipanggil dari js/games/penciptaan.js. Pemandangannya SVG animasi
    // penuh layar di Layar 2 (js/book-scene.js), jadi di kotak kecil ini
    // cukup keterangan hari keberapa yang sedang tayang.
    if (payload.type === "penciptaan") {
      box.innerHTML = payload.action === "awal"
        ? `<div class="present-preview-idle">🌱 Penciptaan — Tampilan Awal (7 hari) di Layar 2</div>`
        : `<div class="present-preview-idle">🌱 Penciptaan — tayang di Layar 2</div>`;
      return;
    }
    // BARU (19 Sep 2026) -- 🔤 Slogan Karakter (js/games/slogankarakter.js).
    // Dulu TIDAK punya blok di sini sama sekali, jadi setiap kali dipanggil
    // kotak "Tayang" jatuh ke bawah dan tampil "Belum ada tayangan"
    // -- padahal Layar 2 sendiri tayang (lihat catatan PERBAIKAN Kuis 9
    // Kotak/Survei di atas untuk pola masalah yang sama).
    if (payload.type === "slogankarakter") {
      if (payload.action === "grid") {
        box.innerHTML = `<div class="present-preview-idle">🔤 Slogan Karakter — Tampilan Awal (10 kotak)${payload.kelompok ? " · kotak " + escapeHtml(String(payload.kelompok)) + " disorot" : ""}</div>`;
        return;
      }
      const D = window.SLOGAN_KARAKTER_DATA;
      const info = D && D.CHARS ? D.CHARS[payload.karakter] : null;
      const fields = Array.isArray(payload.fields) ? payload.fields : [];
      if (!info) { box.innerHTML = `<div class="present-preview-idle">🔤 Slogan Karakter — tayang di Layar 2</div>`; return; }
      const refHtml = `<div class="present-preview-ref">KARAKTER ${escapeHtml(String(payload.karakter).toUpperCase())}</div>`;
      // BARU (23 Sep 2026) -- kolom video (videoShort/videoLong): kotak
      // pratinjau mini ini terlalu kecil untuk iframe video sungguhan
      // (dan sama seperti pratinjau YouTube di atas, biar tidak ada 2
      // pemutar aktif sekaligus) -- cukup tampilkan label kecil, video
      // aslinya tayang penuh di Layar 2 (lihat present.html).
      const blocks = fields.map((k) => {
        const fieldDef = D && D.FIELDS ? D.FIELDS.find((f) => f.key === k) : null;
        if (fieldDef && fieldDef.isVideo) {
          const has = info[k] && String(info[k]).trim();
          return `<div class="present-preview-text">🎬 ${escapeHtml(fieldDef.label)}${has ? "" : " (belum diisi)"}</div>`;
        }
        return `<div class="present-preview-text">${escapeHtml(info[k] || "")}</div>`;
      }).join("");
      box.innerHTML = refHtml + blocks;
      return;
    }
    if (payload.type === "verse" || payload.type === "text") {
      const refHtml = payload.ref ? `<div class="present-preview-ref">${escapeHtml(payload.ref)}</div>` : "";
      if (payload.type === "verse" && Array.isArray(payload.groups) && payload.groups.length) {
        // v54 -- slide gabungan multi-bahasa: tiap ayat berpasangan dengan terjemahannya.
        const groupsHtml = payload.groups.map((g) => {
          const head = g.ref ? `<div class="present-preview-ref" style="font-size:0.8em;">${escapeHtml(g.ref)}</div>` : "";
          const rows = (g.texts || []).map((t) => `<div class="present-preview-version"><span class="present-preview-version-tag">${escapeHtml(t.label || "")}</span>${t.ruby ? rubyCellsHtml_(t.ruby) : strongTextToHtml(t.text || "")}</div>`).join("");
          return `<div class="present-preview-group">${head}${rows}</div>`;
        }).join("");
        const hasGroupHeads = payload.groups.some((g) => g && g.ref); // v61: nama gabungan disembunyikan kalau tiap ayat punya nama sendiri
        box.innerHTML = `${hasGroupHeads ? "" : refHtml}${groupsHtml}`;
        return;
      }
      if (payload.type === "verse" && Array.isArray(payload.texts) && payload.texts.length) {
        const versionsHtml = payload.texts.map((t) => `<div class="present-preview-version"><span class="present-preview-version-tag">${escapeHtml(t.label || "")}</span>${t.ruby ? rubyCellsHtml_(t.ruby) : strongTextToHtml(t.text || "")}</div>`).join("");
        box.innerHTML = `${refHtml}${versionsHtml}`;
        return;
      }
      box.innerHTML = `${refHtml}<div class="present-preview-text">${payload.type === "verse" ? strongTextToHtml(payload.text || "") : escapeHtml(payload.text || "")}</div>`;
      return;
    }
    if (payload.type === "kidung") {
      // Pratinjau mini kidung di kotak "Tayang" Studio -- meniru persis
      // yang tampil di Layar 2 (lihat #kidungStage di present.html):
      // bait apa adanya + baris koor disorot kuning kalau ada.
      // book204 -- HEADER SATU BARIS, sama persis dengan Layar 2 (present.html showMain() kind "kidung"):
      // no - judul - birama - pengarang - jumlah bait (bagian kosong dilewati).
      const subText = kidungSubLine(payload.pengarang, payload.birama, payload.jumlahBait, payload.ref);
      const headerText = [payload.ref || "", subText].filter(Boolean).join(" - ");
      const refHtml = headerText ? `<div class="present-preview-ref">${escapeHtml(headerText)}</div>` : "";
      const subHtml = "";
      // BARU (13 Sep 2026, permintaan operator) -- pratinjau mini ini
      // sekarang ikut mencerminkan 2 hal baru di Layar 2 (lihat showMain()
      // kind "kidung" di present.html untuk versi lengkapnya): (1) cuma
      // label "Koor:" yang kuning, teks syair koor-nya sendiri warna
      // normal (dulu satu blok kuning semua); (2) "Koor di tengah"
      // (payload.koorMid) -- koor disisipkan sesudah bait pertama,
      // bukan ditempel di akhir.
      const baits = payload.bait || [];
      const baitLine = (b) => `<div class="present-preview-text">${b.noBait ? `<b style="color:var(--ps-preview-koor,#ffd84a);">${escapeHtml(b.noBait)}.</b> ` : ""}${escapeHtml(b.teks || "")}</div>`;
      const koorBlock = payload.koorTeks
        ? `<div class="present-preview-text" style="margin-top:6px;"><b style="color:#ffd84a;">Koor:</b> ${escapeHtml(payload.koorTeks)}</div>`
        : "";
      let bodyHtml;
      if (payload.koorMid && payload.koorTeks && baits.length > 1) {
        bodyHtml = baitLine(baits[0]) + koorBlock + baits.slice(1).map(baitLine).join("");
      } else {
        bodyHtml = baits.map(baitLine).join("") + koorBlock;
      }
      // BARU (18 Sep 2026 v3, permintaan operator "link mp3/youtube/mp4
      // kidung nempel di 1 syair, ada tombol ulang") -- kalau slide
      // kidung INI (baik dari tab "🎵 Kidung" langsung MAUPUN dari
      // "📋 Kumpulan Ayat" -- keduanya lewat sendKidungSlide()) punya
      // `payload.bgAudio`, tampilkan mini kontrol di bawah pratinjau.
      // Memakai channel BERSAMA (sharedBgAudio_ dkk, lihat catatan
      // panjang dekat clearMonitorVideo_() atas file ini) -- jadi kalau
      // link ini KEBETULAN sudah dimuat/sedang main (mis. dari panel
      // tab Kidung), kontrolnya langsung sinkron, bukan mulai dari nol.
      box.innerHTML = `${refHtml}${subHtml}${bodyHtml}${bgAudioControlsHtml_(payload.bgAudio)}`;
      wireBgAudioControlsInBox_(box, payload.bgAudio);
    }
  }


  // ------------------------------------------------------------
  // "Berikutnya" (next-up) -- HANYA aktif saat mode dual monitor
  // (Layar 2 sungguh terbuka, lihat ps-dual-live). Di 1 monitor,
  // klik ayat/kidung di daftar langsung tayang seperti sebelumnya
  // (tidak ada perubahan perilaku di situ).
  //
  // Di mode dual: klik item DI-ANTREKAN dulu ke kotak "Berikutnya",
  // operator lihat dulu isinya, baru tekan "▶ Tayangkan" untuk
  // mendorongnya ke "Tayang" (live, tampil di Layar 2).
  // ------------------------------------------------------------
  let nextItem = null; // { ref, text, send: fn() }

  function isDualLive() {
    const s = el("presentStudio");
    return !!(s && s.classList.contains("ps-dual-live"));
  }

  function renderNextPreview() {
    const slot = el("psNextSlot");
    const box = el("psNextBox");
    const btn = el("psNextShowBtn");
    if (!slot) return;
    // PERBAIKAN (4 Sep 2026, permintaan operator) -- dulu kotak
    // "Berikutnya" HANYA muncul di mode dual monitor. Sekarang tombol
    // baru "👁️ Pratinjau" (Kidung & YouTube) bisa menaruh item ke sini
    // walau Layar 2 belum/tidak dibuka terpisah (1 monitor) -- supaya
    // "standby" itu tetap kelihatan & bisa ditekan "▶ Tayangkan"-nya,
    // kotak ini SEKARANG juga ditampilkan kalau memang ada nextItem
    // yang sedang menunggu, terlepas dari mode dual atau tidak.
    slot.hidden = !isDualLive() && !nextItem;
    if (!box || !btn) return;
    if (!nextItem) {
      box.innerHTML = '<div class="present-preview-idle">Belum ada antrean</div>';
      btn.disabled = true;
      return;
    }
    const refHtml = nextItem.ref ? `<div class="present-preview-ref">${escapeHtml(nextItem.ref)}</div>` : "";
    box.innerHTML = `${refHtml}<div class="present-preview-text">${escapeHtml(nextItem.text || "")}</div>`;
    btn.disabled = false;
  }

  function stageNext(ref, text, sendFn) {
    nextItem = { ref, text: (typeof stripStrongMarkers === "function" ? stripStrongMarkers(text) : text), send: sendFn };
    renderNextPreview();
  }

  function pushNextLive() {
    if (!nextItem) return;
    nextItem.send();
    nextItem = null;
    renderNextPreview();
  }

  // Dipakai oleh handler klik item (Kumpulan Ayat, Alkitab cepat, dst.):
  // di 1 monitor kirim langsung seperti biasa; di dual monitor, antre dulu.
  function stageOrSend(ref, text, sendFn) {
    if (isDualLive()) stageNext(ref, text, sendFn);
    else sendFn();
  }

  function wireNextBox() {
    if (el("psNextShowBtn")) el("psNextShowBtn").addEventListener("click", pushNextLive);
  }

  // ------------------------------------------------------------
  // Buka / tutup Studio
  // ------------------------------------------------------------
  function openStudio() {
    if (!isDesktop()) {
      alert("Studio Presentasi (3 panel) khusus laptop/komputer. Di HP, gunakan kotak \"Tulisan Bebas\" seperti biasa.");
      return;
    }
    if (typeof Presentation !== "undefined" && !Presentation.isTwoScreenMode()) {
      // Aktifkan mode 2 layar dulu (ini juga yang membuka jendela Layar 2).
      if (el("presentModeToggle")) {
        el("presentModeToggle").checked = true;
        el("presentModeToggle").dispatchEvent(new Event("change"));
      } else {
        localStorage.setItem("bible_app_present_mode_v1", "2");
        Presentation.openWindow();
      }
    }
    if (el("presentStudio")) el("presentStudio").hidden = false;
    if (typeof logActivity === "function") logActivity("Studio Presentasi");
    if (bgAudioModuleProblem_) showBgAudioModuleWarning_(false); // Audio Latar nonaktif -- ingatkan lagi tiap Studio dibuka
    document.body.classList.add("ps-open");
    document.documentElement.classList.add("ps-open"); // jaring tambahan untuk <html>, lihat CSS body.ps-open
    refreshStatusUi();
    renderCollectionSelect();
    // PERBAIKAN: js/collections.js sebelumnya hilang total dari proyek,
    // jadi migrateLegacyMediaItemsIfNeeded() tidak pernah ada/terpanggil.
    // Sekarang dipanggil sekali tiap Studio dibuka (aman dipanggil
    // berkali-kali -- lihat komentarnya di js/collections.js), BARU
    // renderMediaList() supaya Media Tersimpan lama (kalau ada, dari versi
    // sebelum pindah ke IndexedDB) ikut tampil, bukan cuma disimpan diam-diam.
    migrateLegacyMediaItemsIfNeeded().then(() => renderMediaList());
    applyStoredTheme();
    watchDualLayout();
  }

  function closeStudio() {
    if (el("presentStudio")) el("presentStudio").hidden = true;
    document.body.classList.remove("ps-open");
    document.documentElement.classList.remove("ps-open");
    stopWatchDualLayout();
  }

  function refreshStatusUi() {
    const t = el("psStatusText");
    if (!t || typeof Presentation === "undefined") return;
    const live = Presentation.isTwoScreenMode();
    t.textContent = live ? "🟢 Layar 2 aktif." : "⚪ Layar 2 belum dibuka.";
    // Saat Layar 2 (jendela terpisah, biasanya di monitor kedua) benar-benar
    // terbuka, ubah tata letak studio ke gaya "dual monitor" (pratinjau besar
    // di atas, kontrol di bawah). Saat belum dibuka (dipakai di 1 monitor
    // saja), tetap pakai tata letak 3-kolom seperti biasa -- TIDAK berubah.
    if (el("presentStudio")) el("presentStudio").classList.toggle("ps-dual-live", live);
    renderNextPreview();
  }

  // Status Layar 2 bisa berubah tanpa lewat tombol di Studio (mis. jendela
  // ditutup langsung oleh operator / lewat menu ⋮), jadi dicek berkala
  // selama Studio terbuka supaya layout dual-monitor otomatis mengikuti.
  let dualLayoutWatcher = null;
  function watchDualLayout() {
    stopWatchDualLayout();
    dualLayoutWatcher = setInterval(refreshStatusUi, 1000);
  }
  function stopWatchDualLayout() {
    if (dualLayoutWatcher) { clearInterval(dualLayoutWatcher); dualLayoutWatcher = null; }
  }

  // ------------------------------------------------------------
  // Tabs (kiri & tengah)
  // ------------------------------------------------------------
  function wireTabs(tabSelector, panelAttr, tabAttr) {
    document.querySelectorAll(tabSelector).forEach((btn) => {
      btn.addEventListener("click", () => {
        const group = btn.parentElement;
        group.querySelectorAll(".ps-tab").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        const key = btn.getAttribute(tabAttr);
        const panels = document.querySelectorAll(`[${panelAttr}]`);
        panels.forEach((p) => { p.hidden = p.getAttribute(panelAttr) !== key; });
      });
    });
  }

  // ------------------------------------------------------------
  // Kumpulan Ayat (kiri) -- pakai data js/collections.js yang sudah ada
  // ------------------------------------------------------------
  function renderCollectionSelect() {
    const sel = el("psCollectionSelect");
    if (!sel || typeof loadCollections !== "function") return;
    const username = typeof currentUser !== "undefined" ? currentUser : null;
    const collections = loadCollections(username);
    // BARU -- diurutkan updatedAt (jatuh ke createdAt) TERBARU DULUAN,
    // sama seperti panel Kumpulan Ayat biasa (js/app.js renderCollectionsPanel())
    // -- supaya kumpulan yang baru saja disimpan/diubah operator selalu
    // ada di paling atas dropdown ini, tidak perlu dicari-cari.
    const prevValue = sel.value;
    const ids = Object.keys(collections).sort((a, b) =>
      new Date(collections[b].updatedAt || collections[b].createdAt || 0)
      - new Date(collections[a].updatedAt || collections[a].createdAt || 0)
    );
    // PERBAIKAN (Kumpulan Ayat generik): jumlah item dulu selalu
    // col.verseIds.length (cuma ayat) -- sekarang pakai col.items.length
    // supaya kumpulan yang isinya campuran (teks/pengumuman/kidung) ikut
    // terhitung, bukan cuma yang jenis "verse".
    sel.innerHTML = ids.length
      ? ids.map((id) => `<option value="${id}">${escapeHtml(collections[id].name)} (${(collections[id].items || collections[id].verseIds || []).length} item)</option>`).join("")
      : `<option value="">Belum ada Kumpulan Ayat</option>`;
    // Pertahankan kumpulan yang sedang dipilih operator (kalau masih ada)
    // -- PENTING sekarang karena urutan bisa berubah tiap render (baru
    // diurutkan terbaru-dulu di atas), jadi tanpa ini operator bisa
    // "terlempar" balik ke kumpulan lain begitu urutan bergeser (mis.
    // tepat setelah menambah 1 item, yang otomatis membuat kumpulan itu
    // naik ke atas).
    if (prevValue && ids.includes(prevValue)) sel.value = prevValue;
    sel.onchange = renderCollectionList;
    renderCollectionList();
  }

  // PERBAIKAN (poin 4, Kumpulan Ayat <-> Layar 2): dulu hanya mendaftar
  // col.verseIds (ayat saja) & klik-nya memakai stageOrSend() (2 langkah
  // "Berikutnya" -> "▶ Tayangkan" di mode dual monitor). Sekarang
  // mendaftar col.items GENERIK (ayat/teks/pengumuman/kidung, sama
  // seperti panel Kumpulan Ayat biasa di js/app.js -- lihat
  // collectionItemRef()/collectionItemBodyText()), dan klik LANGSUNG
  // menayangkan LIVE ke Layar 2 sekaligus menjadikan kumpulan ini
  // "playlist aktif" (lihat setActivePlaylist() & wirePlaylistKeyNav()
  // di bawah) -- supaya panah kiri/kanan papan ketik / clicker & stylus
  // presentasi bisa langsung menggerakkan Layar 2 dari item yang baru
  // diklik ini sampai ke ujung kumpulan, dan bisa kembali dengan
  // sempurna (persis seperti openCollectionFullscreen() di js/app.js
  // untuk mode 1 layar).
  //
  // BARU -- tombol "✎ Atur Urutan" (di atas daftar, index.html) menyalakan
  // 4 tombol mini ⏮️⬆️⬇️⏭️ per baris di sini supaya urutan bisa diatur
  // TANPA meninggalkan Studio -- memanggil fungsi yang SAMA (moveItemIn
  // Collection/moveItemToStart/moveItemToEnd di js/collections.js) yang
  // dipakai panel Kumpulan Ayat biasa, jadi hasilnya juga otomatis
  // berlaku di Mode Layar Penuh 1 monitor.
  // ------------------------------------------------------------------
  //  BARU (22 Nov 2026, permintaan operator) -- ✏️ Edit item kidung/ayat langsung di Kumpulan Ayat.
  //  Menimpa SNAPSHOT teks item itu saja (posisi, audio latar, dll. tidak berubah). Kotak
  //  "📮 Kirim juga usulan ke pusat" (js/revisi.js) meneruskan perbaikan yang sama ke tab
  //  Revisi_Kidung / Revisi_Ayat untuk disetujui administrator -> Sheet asli ikut benar.
  // ------------------------------------------------------------------
  function stripFootMarks_(t) { return String(t || "").replace(/\[\[[^\]\[]{1,12}\]\]/g, "").replace(/[ \t]{2,}/g, " "); }

  function dlgLabel_(box, text) {
    const l = document.createElement("div");
    l.style.cssText = "font-weight:600; margin:10px 0 4px;";
    l.textContent = text;
    box.appendChild(l);
  }

  // ------------------------------------------------------------------
  //  BARU (23 Nov 2026) -- dialog ⭐ Favorit & 🔗 Tautan (data: js/collections.js)
  // ------------------------------------------------------------------
  function editFavNameDialog_(it, idx, username, colId) {
    let inp = null;
    let catSel = null;
    showSimpleDialog("⭐ Nama favorit slide no. " + (idx + 1), (box) => {
      const hint = document.createElement("p");
      hint.className = "simple-dialog-hint";
      hint.textContent = "Beri nama pendek (mis. Home, Kidung, Pengumuman) supaya slide ini bisa dituju dari tombol tautan di layar. Kosongkan untuk menghapus nama. Nama tidak ikut berubah walau urutan slide dipindah.";
      box.appendChild(hint);
      inp = document.createElement("input");
      inp.type = "text"; inp.maxLength = 40; inp.className = "columns-lang-select";
      inp.style.cssText = "width:100%;";
      inp.value = it.favName || "";
      inp.placeholder = "Home";
      box.appendChild(inp);
      // book221 -- sub-kategori favorit (tab di bilah ⭐ atas & panel favorit Layar 2) + info batas maksimal.
      const catLab = document.createElement("p");
      catLab.className = "simple-dialog-hint";
      const nowCount = (((loadCollections(username)[colId] || {}).items) || []).filter((x) => x && x.favName).length;
      catLab.textContent = "Kategori (untuk mengelompokkan favorit; \"Otomatis\" = dari jenis slide). Favorit di kumpulan ini: " + nowCount + " dari maksimal " + FAV_MAX + ".";
      box.appendChild(catLab);
      catSel = document.createElement("select");
      catSel.className = "columns-lang-select";
      catSel.style.cssText = "width:100%;";
      const autoCat = favCategoryOf(Object.assign({}, it, { favCat: "" }));
      const optA = document.createElement("option"); optA.value = ""; optA.textContent = "Otomatis (" + autoCat + ")"; catSel.appendChild(optA);
      const catList = FAV_CATS.slice();
      if (it.favCat && catList.indexOf(it.favCat) < 0) catList.push(it.favCat);
      catList.forEach((c) => { const o = document.createElement("option"); o.value = c; o.textContent = c; catSel.appendChild(o); });
      catSel.value = it.favCat || "";
      box.appendChild(catSel);
      // 27 Nov 2026 -- jalan pintas: ketuk nama favorit yang sudah ada (di slide lain) untuk MEMINDAHKANNYA ke slide ini,
      // dan tombol untuk mengosongkan nama (= hapus favorit slide ini).
      const others = [];
      ((loadCollections(username)[colId] || {}).items || []).forEach((x, i) => { if (x && x.favName && i !== idx) others.push({ name: x.favName, no: i + 1 }); });
      if (others.length) {
        const lab = document.createElement("p");
        lab.className = "simple-dialog-hint";
        lab.textContent = "Atau pindahkan favorit yang sudah ada ke slide ini (ketuk, lalu Simpan):";
        box.appendChild(lab);
        const wrap = document.createElement("div");
        wrap.style.cssText = "display:flex; flex-wrap:wrap; gap:6px; max-height:120px; overflow:auto;";
        others.forEach((o) => {
          const b = document.createElement("button");
          b.type = "button"; b.className = "chip-btn small";
          b.textContent = o.name + " (no. " + o.no + ")";
          b.addEventListener("click", () => { inp.value = o.name; inp.focus(); });
          wrap.appendChild(b);
        });
        box.appendChild(wrap);
      }
      if (it.favName) {
        const del = document.createElement("button");
        del.type = "button"; del.className = "chip-btn small danger"; del.style.marginTop = "8px";
        del.textContent = "🗑️ Hapus favorit \"" + it.favName + "\" dari slide ini";
        del.addEventListener("click", () => { inp.value = ""; inp.focus(); });
        box.appendChild(del);
      }
      setTimeout(() => inp.focus(), 30);
      return () => ({ name: inp.value, cat: catSel ? catSel.value : "" });
    }, (val) => {
      let r = setItemFavName(username, colId, idx, val.name);
      if (!r.ok && r.conflict) {
        const nm = String(val.name || "").trim();
        if (!confirm("Favorit \"" + nm + "\" sekarang ada di slide no. " + (r.otherIndex + 1) + ".\n\nPindahkan ke slide ini (no. " + (idx + 1) + ")?")) return;
        r = setItemFavName(username, colId, idx, val.name, true);
      }
      if (!r.ok) { alert(r.error); return; }
      if (String(val.name || "").trim()) setItemFavCat(username, colId, idx, val.cat || ""); // book221: kategori manual (kosong = otomatis)
      renderCollectionSelect();
      resyncActivePlaylistAfterFavEdit_(username, colId);
    }, "Simpan");
  }

  function editLinksDialog_(it, idx, username, colId) {
    const col = (loadCollections(username)[colId]) || { items: [] };
    const ROWS = 6;
    const rows = [];
    let favBarCb = null;
    showSimpleDialog("🔗 Tautan di layar — slide no. " + (idx + 1) + (it.favName ? " (" + it.favName + ")" : ""), (box) => {
      const hint = document.createElement("p");
      hint.className = "simple-dialog-hint";
      hint.textContent = "Tombol yang muncul di layar saat slide ini tayang (Layar 2 / Mode Layar Penuh). Isi TUJUAN dengan nama favorit, atau ketik NOMOR urut slide (mis. 50) — slide itu otomatis diberi nama favorit \"Slide 50\" kalau belum bernama. Kolom teks boleh dikosongkan (pakai nama tujuan).";
      box.appendChild(hint);
      const dl = document.createElement("datalist");
      dl.id = "psLinkTargets";
      (col.items || []).forEach((x, k) => {
        if (x && x.favName && k !== idx) { const o = document.createElement("option"); o.value = x.favName; o.label = "no. " + (k + 1); dl.appendChild(o); }
      });
      box.appendChild(dl);
      const existing = Array.isArray(it.links) ? it.links : [];
      for (let r = 0; r < ROWS; r++) {
        const line = document.createElement("div");
        line.style.cssText = "display:flex; gap:6px; margin:6px 0;";
        const lab = document.createElement("input");
        lab.type = "text"; lab.maxLength = 40; lab.placeholder = "Teks tombol"; lab.className = "columns-lang-select";
        lab.style.cssText = "flex:1 1 40%; min-width:0;";
        const to = document.createElement("input");
        to.type = "text"; to.maxLength = 40; to.placeholder = "Tujuan: nama favorit / nomor"; to.className = "columns-lang-select";
        to.setAttribute("list", "psLinkTargets");
        to.style.cssText = "flex:1 1 55%; min-width:0;";
        if (existing[r]) { lab.value = existing[r].label || ""; to.value = existing[r].to || ""; }
        line.appendChild(lab); line.appendChild(to);
        box.appendChild(line);
        rows.push({ lab, to });
      }
      const lb = document.createElement("label");
      lb.style.cssText = "display:flex; gap:6px; align-items:center; margin-top:10px; font-size:13px;";
      favBarCb = document.createElement("input");
      favBarCb.type = "checkbox";
      favBarCb.checked = !col.favHide;
      lb.appendChild(favBarCb);
      lb.appendChild(document.createTextNode(" Tampilkan SEMUA favorit (dengan nomor slide) di kiri bawah Layar 2"));
      box.appendChild(lb);
      return () => ({ rows: rows.map((r) => ({ label: r.lab.value, to: r.to.value })), favBar: favBarCb.checked });
    }, (val) => {
      const items = ((loadCollections(username)[colId]) || {}).items || [];
      const links = [];
      for (const r of val.rows) {
        let to = String(r.to || "").trim();
        if (!to) continue;
        if (/^\d+$/.test(to)) {
          const n = parseInt(to, 10);
          const target = items[n - 1];
          if (!target) { alert("Nomor " + n + " tidak ada di kumpulan ini (jumlah item: " + items.length + ")."); return; }
          if (!target.favName) {
            const nm = "Slide " + n;
            const rr = setItemFavName(username, colId, n - 1, nm);
            if (!rr.ok) { alert(rr.error); return; }
          }
          to = ((loadCollections(username)[colId] || {}).items || [])[n - 1].favName;
        } else if (findFavIndex(items, to) < 0) {
          alert("Tujuan \"" + to + "\" belum menjadi nama favorit slide mana pun. Beri nama dulu lewat tombol ⭐ Favorit di slide tujuan, atau ketik nomor urutnya.");
          return;
        }
        links.push({ label: r.label, to });
      }
      setItemLinks(username, colId, idx, links, val.favBar);
      renderCollectionSelect();
      resyncActivePlaylistAfterFavEdit_(username, colId);
    }, "Simpan tautan");
  }

  function editKidungItemInCollection_(it, idx, username, colId) {
    const baits = Array.isArray(it.bait) ? it.bait : [];
    const inputs = [];
    let koorInput = null;
    let reqBox = null;
    const meta = { buku: it.buku, noKidung: it.kidungNo };
    showSimpleDialog("Edit syair slide ini", (box) => {
      const hint = document.createElement("p");
      hint.className = "simple-dialog-hint";
      hint.textContent = (it.buku || "Kidung") + " " + it.kidungNo + " — " + (it.title || "") + ". Perubahan langsung berlaku di item ini; klik barisnya untuk tayang ulang.";
      box.appendChild(hint);
      baits.forEach((b) => {
        dlgLabel_(box, b.noBait ? "Bait " + b.noBait : "Teks");
        const t = document.createElement("textarea");
        t.className = "columns-lang-select"; t.rows = Math.min(10, Math.max(3, String(b.teks || "").split("\n").length + 1));
        t.style.cssText = "width:100%; resize:vertical;";
        t.value = b.teks || "";
        box.appendChild(t); inputs.push(t);
      });
      if (it.koorTeks) {
        dlgLabel_(box, "Koor");
        koorInput = document.createElement("textarea");
        koorInput.className = "columns-lang-select"; koorInput.rows = 4;
        koorInput.style.cssText = "width:100%; resize:vertical;";
        koorInput.value = it.koorTeks;
        box.appendChild(koorInput);
      }
      reqBox = (window.Revisi && window.Revisi.buildKidungRequestBox) ? window.Revisi.buildKidungRequestBox(box, meta) : null;
      return () => ({ baits: inputs.map((t) => t.value), koor: koorInput ? koorInput.value : null, send: !!(reqBox && reqBox.isOn()), reason: reqBox ? reqBox.reason() : "" });
    }, (val) => {
      const changes = [];
      baits.forEach((b, k) => {
        if (String(val.baits[k]).trim() === String(b.teks || "").trim()) return;
        changes.push({ jenis: b.noBait ? "bait" : "koor", noBait: b.noBait || "", koorGroup: "", orig: b.teks || "", proposed: val.baits[k] });
      });
      if (koorInput && String(val.koor).trim() !== String(it.koorTeks || "").trim()) {
        changes.push({ jenis: "koor", noBait: "", koorGroup: "", orig: it.koorTeks || "", proposed: val.koor });
      }
      if (updateKidungItemInCollection(username, colId, idx, val.baits, val.koor)) renderCollectionSelect();
      if (val.send && window.Revisi) {
        if (!changes.length) { alert("Tidak ada teks yang berubah, jadi tidak ada usulan yang dikirim."); return; }
        window.Revisi.submitKidungChanges(meta, changes, val.reason).then((res) => {
          const parts = [];
          if (res.sent) parts.push(res.sent + " usulan terkirim ke pusat (menunggu persetujuan administrator)");
          if (res.dup) parts.push(res.dup + " usulan sama sudah ada");
          if (res.errors.length) parts.push("Gagal: " + res.errors[0]);
          alert(parts.join(". ") + ".");
        });
      }
    }, "Simpan perubahan");
  }

  function editVerseItemInCollection_(it, idx, username, colId) {
    const BE = window.BibleEdit && window.BibleEdit.helpers;
    const v = (typeof verseById !== "undefined") ? verseById[it.verseId] : null;
    const multiOrGroup = (it.verseIds && it.verseIds.length > 1) || (typeof isMultiLangVerseItem_ === "function" && isMultiLangVerseItem_(it));
    const canReq = !!(BE && v && !multiOrGroup);
    let ta = null, resetCb = null, reqBox = null;
    const startText = it.textOverrideSrc || it.textOverride || (canReq ? BE.editor(BE.raw(v)) : genericItemBodyText(it));
    showSimpleDialog("Edit teks ayat slide ini", (box) => {
      const hint = document.createElement("p");
      hint.className = "simple-dialog-hint";
      hint.textContent = genericItemRefText(it) + ". Hanya mengubah tulisan di item ini (Alkitab-nya sendiri tidak berubah)." + (canReq ? " Tanda catatan kaki ditulis [[1a]] — biarkan di tempatnya." : "");
      box.appendChild(hint);
      ta = document.createElement("textarea");
      ta.className = "columns-lang-select"; ta.rows = 8;
      ta.style.cssText = "width:100%; resize:vertical;";
      ta.value = startText;
      box.appendChild(ta);
      setTimeout(() => ta.focus(), 30);
      if (it.textOverride) {
        const lab = document.createElement("label");
        lab.style.cssText = "display:flex; gap:6px; align-items:center; margin-top:8px; font-size:13px;";
        resetCb = document.createElement("input"); resetCb.type = "checkbox";
        lab.appendChild(resetCb);
        lab.appendChild(document.createTextNode(" ↩️ Kembalikan ke teks asli Alkitab (hapus perubahan di item ini)"));
        box.appendChild(lab);
      }
      reqBox = (window.Revisi && window.Revisi.buildRequestBox)
        ? window.Revisi.buildRequestBox(box, { supported: canReq, note: "Hanya ayat tunggal satu bahasa yang bisa diusulkan ke pusat; ayat gabungan/multi-bahasa cukup diedit di sini." })
        : null;
      return () => ({ text: ta.value, reset: !!(resetCb && resetCb.checked), send: !!(reqBox && reqBox.isOn()), reason: reqBox ? reqBox.reason() : "" });
    }, async (val) => {
      if (val.reset) {
        if (updateVerseTextInCollection(username, colId, idx, null)) renderCollectionSelect();
        return;
      }
      const raw = String(val.text || "").trim();
      if (!raw) { alert("Teks ayat tidak boleh kosong."); return; }
      if (updateVerseTextInCollection(username, colId, idx, stripFootMarks_(raw), raw)) renderCollectionSelect();
      if (val.send && window.Revisi && canReq) {
        const r = await window.Revisi.submit({
          kind: "ayat", lang: v.lang, verseId: String(v.verseId), bookName: v.bookName || "", chapter: v.chapter, verse: v.verse,
          orig: BE.raw(v), proposed: BE.toRaw(raw), reason: val.reason,
        });
        alert(r.ok ? (r.duplicate ? "Usulan yang sama sudah ada dan masih menunggu persetujuan." : "Usulan terkirim ke pusat (menunggu persetujuan administrator).") : "Usulan gagal dikirim: " + r.error);
      }
    }, "Simpan perubahan");
  }

  // BARU (27 Nov 2026, permintaan operator) -- bilah ⭐ Favorit di ATAS daftar Kumpulan Ayat: tiap slide yang
  // diberi nama favorit (mis. "Home") jadi tombol + nomor slidenya; ketuk = langsung pindah & tayang di Layar 2
  // (sama seperti mengetuk barisnya). Saklar "📺 Layar 2" = tampil/sembunyikan bilah favorit di kiri bawah present.html.
  let psFavQuery_ = "";
  function renderFavTopBar_(col, items, colId, username, targetBar) {
    // book216 -- targetBar opsional: dok kembar di Pustaka Media (#mlFavDock) memakai fungsi yang sama.
    // book219 -- WADAH-nya sendiri yang jadi carousel: seluruh bilah = 1 strip yang digeser ke samping (overflow-x), tinggi lega 60px,
    // TANPA gulir vertikal. Kiri (▾ judul + ‹) dan kanan (› + saklar Layar 2) menempel (sticky), chip di tengah yang bergeser.
    // Gaya ditulis LANGSUNG dari sini (inline, !important) supaya tidak tergantung versi css/style.css yang tersimpan di cache.
    const bar = targetBar || el("psFavTopBar");
    if (!bar) return;
    const isDockCopy = !!targetBar;
    const favs = [];
    (items || []).forEach((it, i) => { if (it && it.favName) favs.push({ name: it.favName, index: i }); });
    // book221 -- nomor URUT favorit (1..30, mengikuti urutan nomor slide = dasar pintasan Ctrl+Alt+angka) + sub-kategori.
    favs.forEach((f, k) => { f.ord = k + 1; f.cat = favCategoryOf(items[f.index]); });
    const catCount = {};
    favs.forEach((f) => { catCount[f.cat] = (catCount[f.cat] || 0) + 1; });
    const catNames = Object.keys(catCount).sort((a, b) => {
      const ia = FAV_CATS.indexOf(a), ib = FAV_CATS.indexOf(b);
      return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib) || a.localeCompare(b);
    });
    const showCats = favs.length >= 3 && catNames.length >= 2; // book223: tab kategori langsung terlihat (dulu baru muncul kalau favorit > 6)
    let selCat = null;
    try { selCat = localStorage.getItem("ps_fav_cat_v1"); } catch (e) { /* abaikan */ }
    if (!selCat) {
      // belum pernah memilih: kalau favorit banyak (> 12) jangan langsung tampil semua -> mulai dari kategori slide yang sedang tayang (atau kategori pertama)
      let actCat = "";
      if (activePlaylist && activePlaylist.label === col.name) { const af = favs.find((f) => f.index === activePlaylist.index); if (af) actCat = af.cat; }
      selCat = favs.length > 12 ? (actCat || catNames[0] || "*") : "*";
    }
    if (selCat !== "*" && !catCount[selCat]) selCat = "*";
    bar.textContent = "";
    if (!isDockCopy) { const slot0 = el("psFavTopSlot"); if (slot0) slot0.textContent = ""; } // book220: tombol header ikut hilang bila tak ada favorit
    if (!col || !favs.length) { bar.hidden = true; bar.removeAttribute("style"); return; }
    bar.hidden = false;
    let collapsed = false;
    try { collapsed = localStorage.getItem("ps_fav_dock_collapsed_v1") === "1"; } catch (e) { /* abaikan */ }
    const BG = "#fff8e1";
    const barCss = (h) => "display:flex!important;flex:0 0 " + h + "px!important;height:" + h + "px!important;min-height:" + h + "px!important;max-height:" + h + "px!important;"
      + "overflow:hidden!important;align-items:center!important;gap:8px!important;padding:0 12px!important;margin:0!important;"
      + "box-sizing:border-box!important;white-space:nowrap;background:" + BG + "!important;border:0!important;"
      + "border-bottom:1px solid #e6c374!important;border-radius:0!important;position:relative;z-index:6;color:#3a2b00;";
    const track = document.createElement("div");
    track.className = "ps-fav-track";
    track.style.cssText = "position:relative;display:flex;flex:1 1 0;min-width:0;align-items:center;gap:8px;overflow-x:auto;overflow-y:hidden;scrollbar-width:none;scroll-behavior:smooth;height:100%;padding:0 2px;";
    // Geser per HALAMAN: ‹ › memindahkan carousel ke chip pertama (›) / terakhir (‹) yang tadinya terpotong di tepi,
    // jadi tidak ada chip yang berhenti separuh di pinggir.
    const pageMove = (dir) => {
      const vis = chips.map((c) => c.btn).filter((x) => x.style.display !== "none");
      const L = track.scrollLeft, R = L + track.clientWidth;
      if (dir > 0) {
        const nx = vis.find((x) => x.offsetLeft + x.offsetWidth > R + 1);
        if (nx) track.scrollTo({ left: nx.offsetLeft - 2, behavior: "smooth" });
      } else {
        let pv = null; vis.forEach((x) => { if (x.offsetLeft < L - 1) pv = x; });
        if (pv) track.scrollTo({ left: Math.max(0, pv.offsetLeft + pv.offsetWidth - track.clientWidth + 2), behavior: "smooth" });
      }
    };
    const mkArrow = (txt, dir, ttl) => {
      const ab = document.createElement("button");
      ab.type = "button"; ab.textContent = txt; ab.title = ttl; ab.className = "ps-fav-arrow";
      ab.style.cssText = "flex:0 0 auto;width:36px;height:36px;border-radius:50%;border:1px solid #e6c374;background:#fffdf4;color:#7a5b00;font:700 24px/1 system-ui,sans-serif;cursor:pointer;padding:0;";
      ab.addEventListener("click", () => pageMove(dir));
      return ab;
    };
    const leftBox = document.createElement("div");
    leftBox.className = "ps-fav-left";
    leftBox.style.cssText = "display:flex;align-items:center;gap:6px;flex:0 0 auto;height:100%;";
    const toggleBtn = document.createElement("button");
    toggleBtn.type = "button";
    toggleBtn.className = "ps-fav-dock-toggle";
    // book220 -- di Studio, tombol ⭐ Favorit (N) pindah ke HEADER paling atas (#psFavTopSlot) supaya ringkas;
    // bilah chip di bawahnya hanya ada saat dibuka. Dok kembar Pustaka Media tetap memakai tombol di dalam bilah.
    const topSlot = (!isDockCopy) ? el("psFavTopSlot") : null;
    const toggleInHeader = !!topSlot;
    toggleBtn.style.cssText = toggleInHeader
      ? "flex:0 0 auto;font:700 13px system-ui,sans-serif;color:#7a5b00;background:#ffefb5;border:1px solid #e6c374;border-radius:999px;padding:4px 12px;cursor:pointer;white-space:nowrap;"
      : "flex:0 0 auto;font:700 14px system-ui,sans-serif;color:#7a5b00;background:#ffefb5;border:1px solid #e6c374;border-radius:999px;padding:8px 14px;cursor:pointer;white-space:nowrap;";
    const prevArrow = mkArrow("‹", -1, "Geser ke kiri");
    if (toggleInHeader) { topSlot.textContent = ""; topSlot.appendChild(toggleBtn); leftBox.appendChild(prevArrow); }
    else { leftBox.appendChild(toggleBtn); leftBox.appendChild(prevArrow); }
    bar.appendChild(leftBox);
    let favSearch = null;
    const chips = [];
    let lb = null;
    let catBox = null; // book221: tab sub-kategori
    const applyFavFilter = () => {
      const q = favSearch ? favSearch.value.trim().toLowerCase() : "";
      let firstDone = false;
      chips.forEach((c) => {
        // book221: mencari (ketik) selalu menyisir SEMUA kategori; tanpa ketikan -> hanya kategori yang dipilih.
        const catOk = !showCats || selCat === "*" || c.cat === selCat;
        const hit = q ? (c.name.toLowerCase().indexOf(q) !== -1 || String(c.index + 1) === q || String(c.ord) === q) : catOk;
        c.btn.style.display = (hit && !collapsed) ? "" : "none";
        c.btn.classList.toggle("first", !!q && hit && !firstDone);
        if (hit) firstDone = true;
      });
    };
    const paintToggle = () => {
      toggleBtn.textContent = (collapsed ? "▸ " : "▾ ") + "⭐ Favorit (" + favs.length + ")";
      toggleBtn.setAttribute("aria-expanded", collapsed ? "false" : "true");
      toggleBtn.title = (collapsed ? "Buka daftar favorit (muncul di bawah)" : "Tutup daftar favorit (lebih ringkas)") + " · " + favs.length + " dari maksimal " + FAV_MAX + " favorit";
      bar.classList.toggle("collapsed", collapsed);
      bar.style.cssText = barCss(collapsed ? 46 : 60);
      if (toggleInHeader) { // book220: terlipat = tidak ada baris sendiri sama sekali (hanya tombol di header)
        toggleBtn.style.background = collapsed ? "#ffefb5" : "#ffd966";
        if (collapsed) bar.style.cssText = "display:none!important;";
      }
      prevArrow.style.display = collapsed ? "none" : "";
      if (favSearch) favSearch.style.display = collapsed ? "none" : "";
      if (lb) lb.style.display = collapsed ? "none" : "";
      if (catBox) catBox.style.display = collapsed ? "none" : "flex";
      if (nextArrow) nextArrow.style.display = collapsed ? "none" : "";
      track.style.display = collapsed ? "none" : "flex";
      applyFavFilter();
    };
    toggleBtn.addEventListener("click", () => {
      collapsed = !collapsed;
      try { localStorage.setItem("ps_fav_dock_collapsed_v1", collapsed ? "1" : "0"); } catch (e) { /* abaikan */ }
      paintToggle();
    });
    // 27 Nov 2026 (v2) -- kalau favorit banyak: kolom cari (nama atau nomor slide); Enter = ke yang pertama yang cocok.
    if (favs.length > 5) {
      favSearch = document.createElement("input");
      favSearch.type = "text";
      favSearch.className = "ps-fav-search";
      favSearch.style.cssText = "flex:0 0 170px;font-size:13px;padding:7px 10px;border:1px solid #e6c374;border-radius:8px;background:#fff;color:#3a2b00;";
      favSearch.placeholder = "🔍 cari favorit / no. slide";
      favSearch.value = psFavQuery_;
      favSearch.addEventListener("input", () => { psFavQuery_ = favSearch.value; applyFavFilter(); });
      favSearch.addEventListener("keydown", (ev) => {
        if (ev.key === "Enter") { ev.preventDefault(); const c = chips.find((x) => x.btn.style.display !== "none"); if (c) c.btn.click(); }
        ev.stopPropagation(); // panah/tombol lain jangan memindah slide saat mengetik
      });
      bar.appendChild(favSearch);
    }
    if (showCats) {
      // book221 -- SUB-KATEGORI: [Semua 30] [Kidung 12] [Alkitab 8] ... -> ketuk satu = carousel hanya berisi kategori itu
      // (tidak lagi langsung 30 chip). Kategori otomatis dari jenis slide; bisa diubah di dialog ⭐ Favorit per slide.
      catBox = document.createElement("div");
      catBox.className = "ps-fav-cats";
      catBox.style.cssText = "display:flex;flex:0 0 auto;align-items:center;gap:4px;";
      const paintCats = () => {
        catBox.textContent = "";
        [["*", "Semua", favs.length]].concat(catNames.map((n) => [n, n, catCount[n]])).forEach(([key, label, cnt]) => {
          const cb2 = document.createElement("button");
          cb2.type = "button";
          cb2.className = "ps-fav-cat";
          const on = selCat === key;
          const tc = key === "*" ? { bd: "#e6c374", bg: "#fffdf4", fg: "#7a5b00", badge: "#7a5b00" } : favCatColors(key); // book222: tab ikut warna kategori
          cb2.style.cssText = "flex:0 0 auto;border-radius:999px;cursor:pointer;white-space:nowrap;font:700 12.5px system-ui,sans-serif;padding:4px 10px;border:1.5px solid " + (on ? tc.badge : tc.bd) + ";background:" + (on ? tc.badge : tc.bg) + ";color:" + (on ? "#fff" : tc.fg) + ";";
          cb2.textContent = label + " " + cnt;
          cb2.title = key === "*" ? "Tampilkan semua favorit" : "Hanya favorit kategori " + label;
          cb2.addEventListener("click", () => {
            selCat = key;
            try { localStorage.setItem("ps_fav_cat_v1", key); } catch (e) { /* abaikan */ }
            paintCats(); applyFavFilter();
            try { track.scrollLeft = 0; } catch (e) { /* abaikan */ }
          });
          catBox.appendChild(cb2);
        });
      };
      paintCats();
      bar.appendChild(catBox);
    }
    bar.appendChild(track);
    favs.forEach((f) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "chip-btn small ps-fav-chip";
      b.style.cssText = "flex:0 0 auto;white-space:nowrap;font-size:14px;padding:7px 13px;line-height:1.2;";
      const isActChip = !!(activePlaylist && activePlaylist.label === col.name && activePlaylist.index === f.index);
      if (isActChip) b.classList.add("active");
      // book222 -- WARNA per kategori: Kidung biru, Alkitab hijau, Pengumuman oranye, Berkas ungu, Video merah, Musik hijau-biru, Teks abu, Lainnya emas.
      const cc = favCatColors(f.cat);
      b.style.background = isActChip ? cc.badge : cc.bg;
      b.style.border = "1.5px solid " + cc.bd;
      b.style.borderLeft = "6px solid " + cc.bd;
      b.style.color = isActChip ? "#fff" : cc.fg;
      const scKey = (window.PSShortcuts && window.PSShortcuts.getCombo) ? window.PSShortcuts.pretty(window.PSShortcuts.getCombo("fav-" + f.ord)) : "";
      b.title = "Favorit ke-" + f.ord + " · slide no. " + (f.index + 1) + " · kategori " + f.cat + (scKey && scKey !== "(kosong)" ? " · pintasan " + scKey : " · pintasan: Ctrl+Alt+F lalu ketik " + f.ord) + " — ketuk untuk langsung tayang di Layar 2";
      if (favs.length > 1) {
        const ordEl = document.createElement("span");
        ordEl.className = "ps-fav-ord";
        ordEl.textContent = String(f.ord);
        ordEl.style.cssText = "display:inline-block;min-width:18px;height:18px;padding:0 3px;box-sizing:border-box;margin-right:6px;border-radius:9px;background:" + (isActChip ? "rgba(0,0,0,.35)" : cc.badge) + ";color:#fff;font:700 11px/18px system-ui,sans-serif;text-align:center;vertical-align:1px;";
        b.appendChild(ordEl);
      }
      b.appendChild(document.createTextNode(f.name + " "));
      const no = document.createElement("span");
      no.className = "ps-fav-no";
      no.textContent = "no. " + (f.index + 1);
      b.appendChild(no);
      const xDel = document.createElement("span");
      xDel.className = "ps-fav-x"; xDel.textContent = "✕"; xDel.title = "Hapus favorit ini (slidenya tidak dihapus)";
      xDel.addEventListener("click", (ev) => {
        ev.stopPropagation();
        if (!confirm("Hapus favorit \"" + f.name + "\" (slide no. " + (f.index + 1) + ")?\nSlidenya tetap ada, hanya namanya dilepas.")) return;
        setItemFavName(username, colId, f.index, "");
        renderCollectionSelect();
        resyncActivePlaylistAfterFavEdit_(username, colId);
        if (isDockCopy) { try { window.PSCore.fillFavDock(targetBar); } catch (e) { /* tidak fatal */ } }
      });
      b.appendChild(xDel);
      b.addEventListener("click", () => {
        setActivePlaylist(items, f.index, col.name);
        sendGenericItemLive(items[f.index]);
        renderFavTopBar_(col, items, colId, username, targetBar);
        if (isDockCopy) renderFavTopBar_(col, items, colId, username); // dok Studio ikut menandai chip aktif
      });
      track.appendChild(b);
      chips.push({ name: f.name, index: f.index, cat: f.cat, ord: f.ord, btn: b });
    });
    const rightBox = document.createElement("div");
    rightBox.className = "ps-fav-right";
    rightBox.style.cssText = "display:flex;align-items:center;gap:8px;flex:0 0 auto;height:100%;";
    const nextArrow = mkArrow("›", 1, "Geser ke kanan");
    lb = document.createElement("label");
    lb.className = "ps-fav-top-toggle";
    lb.style.cssText = "display:inline-flex;align-items:center;gap:4px;cursor:pointer;font:13px system-ui,sans-serif;color:#5a4300;white-space:nowrap;margin:0;";
    const cb = document.createElement("input");
    cb.type = "checkbox";
    cb.checked = !col.favHide;
    cb.addEventListener("change", () => {
      setCollectionFavHide(username, colId, !cb.checked);
      const fresh = (loadCollections(username) || {})[colId];
      if (fresh && activePlaylist && activePlaylist.label === fresh.name) { activePlaylist.items = fresh.items; const cur = activePlaylist.items[activePlaylist.index]; if (cur) pushItemLinks_(cur); }
      renderFavTopBar_(fresh || col, (fresh || col).items, colId, username, targetBar);
    });
    lb.appendChild(cb);
    lb.appendChild(document.createTextNode(" 📺 Tampil di Layar 2"));
    rightBox.appendChild(nextArrow); rightBox.appendChild(lb);
    bar.appendChild(rightBox);
    paintToggle();
    try { const act = track.querySelector(".ps-fav-chip.active"); if (act && !collapsed) setTimeout(() => { track.scrollLeft = act.offsetLeft - (track.clientWidth - act.offsetWidth) / 2; }, 0); } catch (e) { /* tidak fatal */ }
  }

  // ------------------------------------------------------------------
  // book221 -- PINTASAN KEYBOARD FAVORIT (bilah ⭐ atas) + "Cari favorit" cepat.
  //   Urutan = urutan nomor slide favorit di kumpulan yang sedang dipilih (sama dengan angka kecil di tiap chip).
  //   SHORTCUT: Ctrl+Alt+1..9, Ctrl+Alt+0 = favorit ke-1..10 · Ctrl+Alt+Shift+1..9,0 = favorit ke-11..20.
  //   Favorit ke-21..30: tidak ada kombinasi bawaan (kombinasi di keyboard memang habis) -> pakai Ctrl+Alt+F (ketik nomor
  //   urut / nama, Enter), ATAU beri kombinasi sendiri di ⚙️ (grup "Favorit (bilah atas)").
  //   SHORTCUT: Ctrl+Alt+F = kotak "cari favorit": ketik nomor urut (mis. 27) / nama / kategori (mis. kidung), Enter = tayangkan yang pertama.
  //   SHORTCUT-GANTI: ⚙️ di Studio -> grup "Favorit (bilah atas)", atau ubah kolom def di registerFavShortcuts_() di bawah.
  //   Ctrl+angka polos TIDAK dipakai (dipakai browser untuk pindah tab); angka polos = Mode Cepat; Alt+angka = Bel Cepat; Alt+Shift+angka = efek.
  // ------------------------------------------------------------------
  function psFavCurrent_() {
    const username = typeof currentUser !== "undefined" ? currentUser : null;
    const sel = el("psCollectionSelect");
    if (!sel || typeof loadCollections !== "function") return null;
    const col = (loadCollections(username) || {})[sel.value];
    if (!col || !Array.isArray(col.items)) return null;
    const favs = [];
    col.items.forEach((it, i) => { if (it && it.favName) favs.push({ name: it.favName, index: i, cat: favCategoryOf(it) }); });
    favs.forEach((f, k) => { f.ord = k + 1; });
    return { username, colId: sel.value, col, items: col.items, favs };
  }
  function psFavGo_(ctx, f) {
    setActivePlaylist(ctx.items, f.index, ctx.col.name);
    sendGenericItemLive(ctx.items[f.index]);
    renderFavTopBar_(ctx.col, ctx.items, ctx.colId, ctx.username);
    try { const d = el("mlFavDock"); if (d && !d.hidden) fillFavDock_(d); } catch (e) { /* tidak fatal */ }
    showPsToast_("⭐ " + f.ord + ". " + f.name + " (slide no. " + (f.index + 1) + ")");
  }
  function psFavGoOrd_(n) {
    const ctx = psFavCurrent_();
    if (!ctx) { showPsToast_("⭐ Belum ada Kumpulan Ayat yang dipilih."); return; }
    const f = ctx.favs[n - 1];
    if (!f) { showPsToast_("⭐ Favorit ke-" + n + " belum ada (jumlah favorit: " + ctx.favs.length + ")."); return; }
    psFavGo_(ctx, f);
  }
  function psFavJump_() {
    const old = document.getElementById("psFavJumpBox");
    if (old) { old.remove(); return; }
    const ctx = psFavCurrent_();
    if (!ctx || !ctx.favs.length) { showPsToast_("⭐ Belum ada favorit di kumpulan ini."); return; }
    const wrap = document.createElement("div");
    wrap.id = "psFavJumpBox";
    wrap.style.cssText = "position:fixed;inset:0;z-index:100001;background:#0007;display:flex;align-items:flex-start;justify-content:center;padding-top:12vh;";
    const box = document.createElement("div");
    box.style.cssText = "width:min(560px,92vw);max-height:70vh;display:flex;flex-direction:column;gap:8px;background:#fffaf0;color:#3b2a14;border-radius:14px;padding:12px;box-shadow:0 10px 40px #0008;font:14px system-ui,sans-serif;";
    const inp = document.createElement("input");
    inp.type = "text"; inp.autocomplete = "off"; inp.spellcheck = false;
    inp.placeholder = "⭐ ketik nomor urut (1–" + ctx.favs.length + "), nama, atau kategori — Enter = tayangkan";
    inp.style.cssText = "padding:9px 12px;border:1px solid #c9a95a;border-radius:9px;font:600 16px system-ui,sans-serif;outline:none;";
    const list = document.createElement("div");
    list.style.cssText = "display:flex;flex-wrap:wrap;gap:6px;overflow:auto;";
    const hint = document.createElement("div");
    hint.style.cssText = "font-size:12px;color:#8a7a5a;";
    hint.textContent = "Enter = ke yang pertama · Esc atau klik di luar kotak = tutup";
    box.appendChild(inp); box.appendChild(list); box.appendChild(hint); wrap.appendChild(box);
    const close = () => { wrap.remove(); document.removeEventListener("keydown", onKey, true); };
    const matches = () => {
      const q = inp.value.trim().toLowerCase();
      return ctx.favs.filter((f) => !q || String(f.ord) === q || f.name.toLowerCase().indexOf(q) !== -1 || f.cat.toLowerCase().indexOf(q) !== -1 || String(f.index + 1) === q);
    };
    const paint = () => {
      list.textContent = "";
      const m = matches();
      m.forEach((f, k) => {
        const b = document.createElement("button");
        b.type = "button";
        b.style.cssText = "cursor:pointer;border-radius:999px;padding:6px 12px;font:600 14px system-ui,sans-serif;border:1.5px solid " + (k === 0 && inp.value.trim() ? "#b8860b" : "#d9c590") + ";background:" + (k === 0 && inp.value.trim() ? "#ffe9a8" : "#fff") + ";color:#3b2a14;";
        b.textContent = f.ord + ". " + f.name + "  · " + f.cat + " · no. " + (f.index + 1);
        b.addEventListener("click", () => { close(); psFavGo_(ctx, f); });
        list.appendChild(b);
      });
      if (!m.length) { const d = document.createElement("div"); d.textContent = "Tidak ada favorit yang cocok."; d.style.color = "#8a7a5a"; list.appendChild(d); }
    };
    function onKey(e) {
      if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); close(); }
      else if (e.key === "Enter" && document.activeElement === inp) { e.preventDefault(); e.stopPropagation(); const f = matches()[0]; if (f) { close(); psFavGo_(ctx, f); } }
    }
    document.addEventListener("keydown", onKey, true);
    wrap.addEventListener("mousedown", (e) => { if (e.target === wrap) close(); });
    inp.addEventListener("input", paint);
    document.body.appendChild(wrap);
    paint();
    setTimeout(() => { try { inp.focus(); } catch (e) { /* abaikan */ } }, 20);
  }
  function registerFavShortcuts_() {
    if (!window.PSShortcuts || !window.PSShortcuts.registerAction || registerFavShortcuts_.done) return;
    registerFavShortcuts_.done = true;
    const G = "Favorit (bilah atas)";
    for (let n = 1; n <= FAV_MAX; n++) {
      const def = n <= 10 ? "ctrl+alt+" + (n % 10) : (n <= 20 ? "ctrl+alt+shift+" + (n % 10) : ""); // 21..30: kosong (atur sendiri di ⚙️ / pakai Ctrl+Alt+F)
      window.PSShortcuts.registerAction({
        id: "fav-" + n, group: G, label: "Favorit ke-" + n, def,
        labelFn: () => { try { const c = psFavCurrent_(); const f = c && c.favs[n - 1]; return "Favorit ke-" + n + (f ? " — " + f.name + " (slide no. " + (f.index + 1) + ")" : " (belum ada)"); } catch (e) { return "Favorit ke-" + n; } },
        run: () => psFavGoOrd_(n),
      });
    }
    window.PSShortcuts.registerAction({ id: "fav-jump", group: G, label: "Cari favorit: ketik nomor urut / nama / kategori, Enter", def: "ctrl+alt+f", run: () => psFavJump_() });
  }
  registerFavShortcuts_();

  // book216 -- dipakai Pustaka Media (js/media-library.js): isi dok favorit kembar dengan favorit kumpulan yang
  // sedang dipilih di Studio. Aman dipanggil kapan saja (Studio belum dibuka -> dok disembunyikan).
  function fillFavDock_(targetBar) {
    if (!targetBar) return;
    try {
      const sel = el("psCollectionSelect");
      const username = typeof currentUser !== "undefined" ? currentUser : null;
      if (!sel || typeof loadCollections !== "function") { targetBar.hidden = true; return; }
      const col = (loadCollections(username) || {})[sel.value];
      renderFavTopBar_(col, col && Array.isArray(col.items) ? col.items : [], sel.value, username, targetBar);
    } catch (e) { targetBar.hidden = true; }
  }

  // ------------------------------------------------------------------
  // book222 -- MODE OFFLINE Studio (permintaan operator: Studio harus bisa dibuka offline; lagu dari YouTube ya tidak bisa diputar).
  //   Studio + Layar 2 + Alkitab + Kidung + gambar/PDF tersimpan + teks SUDAH bisa dibuka tanpa internet (js/sw.js menyimpan semua berkasnya,
  //   data Alkitab/Kidung/Media ada di IndexedDB perangkat). Yang ditambahkan di sini hanya KEJELASAN:
  //   - lencana "📡 Offline" di header Studio (kelihatan bila koneksi putus, hilang otomatis saat online lagi);
  //   - baris kumpulan bertipe YouTube dipudarkan + tanda "📡 butuh internet";
  //   - menayangkan YouTube saat offline TIDAK dikirim ke Layar 2, hanya pesan singkat di Studio (lihat penjaga di rawPost()).
  //   Yang tetap butuh internet: YouTube, SoundCloud/Canva/embed, sinkron & unggah ke Drive (unggahan masuk antrean, terkirim saat online).
  // ------------------------------------------------------------------
  let psOfflineToastAt_ = 0;
  function psIsOffline_() { return typeof navigator !== "undefined" && navigator.onLine === false; }
  function psOfflineYoutubeNotice_() {
    const now = Date.now();
    if (now - psOfflineToastAt_ < 2500) return; // jangan membanjiri saat panah ditekan berulang
    psOfflineToastAt_ = now;
    showPsToast_("📡 Offline — video YouTube tidak bisa diputar. Layar 2 tetap di tayangan sebelumnya; slide lain jalan seperti biasa.");
  }
  function psItemNeedsNet_(it) { return !!(it && it.type === "youtube_link"); }
  function wireOfflineBadge_() {
    const st = el("psStatusText");
    if (st && !el("psOfflineBadge")) {
      const b = document.createElement("span");
      b.id = "psOfflineBadge"; b.className = "ps-offline-badge";
      b.textContent = "📡 Offline";
      b.title = "Tidak ada internet. Tetap jalan: Alkitab, Kidung, teks, gambar/PDF tersimpan, Layar 2. Tidak bisa: YouTube, SoundCloud/Canva, sinkron Drive (unggahan menunggu dalam antrean).";
      st.insertAdjacentElement("afterend", b);
    }
    const apply = (announce) => {
      const off = psIsOffline_();
      document.body.classList.toggle("ps-is-offline", off);
      try { renderCollectionList(); } catch (e) { /* tidak fatal */ }
      if (announce) showPsToast_(off ? "📡 Offline — Studio tetap jalan; YouTube tidak bisa diputar." : "🌐 Online lagi.");
    };
    window.addEventListener("offline", () => apply(true));
    window.addEventListener("online", () => apply(true));
    document.body.classList.toggle("ps-is-offline", psIsOffline_());
  }

  // ------------------------------------------------------------------
  // book224 -- PEMBEDA OFFLINE di nama menu (tab) Studio (permintaan operator: "buat pembeda supaya tahu dengan mudah yang bisa offline").
  //   ✅ = bisa dipakai TANPA internet (setelah data Alkitab/Kidung pernah diunduh)  ·  🟡 = sebagian (ada bagian yang butuh internet)  ·  🌐 = butuh internet.
  //   Tanda ditempel otomatis di akhir tulisan tiap tab oleh wireOfflineTabTags_() -- jadi tidak perlu mengubah index.html.
  //   ★ MENGUBAH PENILAIAN: edit tabel PS_TAB_OFFLINE_ di bawah (kunci = nilai data-ps-left-tab / data-ps-mid-tab / data-ps-right-tab,
  //     isi = [ "off" | "part" | "online", "keterangan singkat (muncul saat kursor di atas tab)" ]). Tab baru yang belum ada di tabel = tanpa tanda.
  //   Saat internet putus, tab 🌐 dipudarkan otomatis (css: body.ps-is-offline .ps-tab[data-offline="online"]).
  // ------------------------------------------------------------------
  const PS_TAB_OFFLINE_ = {
    left: {
      kumpulan: ["off", "Daftar Kumpulan Ayat tersimpan di perangkat ini. Baris bertipe YouTube tetap butuh internet."],
      media: ["part", "Gambar/PDF/berkas yang sudah tersimpan di perangkat bisa dipakai. \"Muat dari Drive\" & unggah ke Drive butuh internet (unggahan menunggu di antrean)."],
      pengumuman: ["part", "Pengumuman yang sudah ada & penulisan/penayangan di Layar 2 jalan offline. Mengambil/menyimpan ke server butuh internet."],
      pesan: ["off", "Pesan berjalan ke Layar 2 dikirim langsung antar-jendela, tanpa internet."],
    },
    mid: {
      alkitab: ["off", "Alkitab (baca, cari ayat, cari kata) memakai data yang sudah diunduh ke perangkat."],
      kidung: ["off", "Kidung & Kidung Anak yang sudah diunduh/tersimpan (termasuk cari isi syair). Tombol video/lagu YouTube di dalamnya butuh internet."],
      file: ["off", "Gambar & PDF (pdf.js tersimpan di perangkat) bisa dibuka & ditayangkan tanpa internet."],
      youtube: ["online", "Video YouTube hanya bisa diputar saat ada internet. Daftarnya tetap bisa dilihat dari simpanan (komputer)."],
      videolocal: ["off", "Video MP4 dibaca langsung dari komputer ini -- cocok tanpa internet sama sekali."],
      link: ["online", "Canva, SoundCloud, dan tautan MP3/embed butuh internet."],
      ai: ["online", "AI Presentation memakai layanan AI di internet."],
    },
    right: {
      teks: ["off", "Teks cepat ke Layar 2 -- tanpa internet."],
      warta: ["off", "Warta berjalan & catatan kaki -- tanpa internet."],
      pointer: ["off", "Penunjuk & Pen (coret-coret) -- tanpa internet."],
      tampilan: ["off", "Pengaturan tampilan Layar 2 -- tanpa internet."],
      kamera: ["off", "Kamera perangkat sendiri -- tanpa internet."],
      mode: ["part", "Mode layar (Welcome/Next Up) & peta dari gambar sendiri jalan offline. Peta dasar \"online\" & data kota otomatis (Wikidata) butuh internet."],
      efek: ["part", "Efek visual & suara sintesis jalan offline. Efek suara MP3 harus sudah diunduh sekali (menu ⋮ → unduh efek suara). Efek dari link luar butuh internet."],
      roda: ["off", "Roda Undian -- game offline."],
      kuis9: ["off", "Kuis 9 Kotak (+ Tak Tik Boom) -- game offline."],
      survei: ["off", "Survei Membuktikan (Family 100) -- game offline, pertanyaan diisi sebelum acara."],
      penciptaan: ["off", "Penciptaan -- game offline."],
      slogankarakter: ["off", "Slogan Karakter -- game offline."],
    },
  };
  // ------------------------------------------------------------------
  // book231 -- MODE MUDAH (show / hide sederhana untuk PENGGUNA BARU; target: anak SD kelas 3 bisa langsung paham)
  //
  //  Prinsip: tampilkan HANYA yang dipakai 90% acara -- cari ayat/lagu -> klik -> tampil di Layar 2 -- sembunyikan sisanya
  //  (tidak dihapus! tombol "🛠️ Semua Menu" mengembalikan semuanya, pintasan keyboard tetap jalan).
  //
  //  TAMPIL di Mode Mudah (kunci = nilai data-ps-*-tab / id tombol atas):
  //    kiri  : kumpulan (📚 Kumpulan Ayat = daftar yang akan tayang), pengumuman
  //    tengah: alkitab, kidung, file (gambar/PDF)
  //    kanan : teks (Teks Cepat), pointer (Penunjuk & Pen), roda (Roda Undian = satu game yang mudah & seru)
  //    atas  : 🖥️ Buka Layar 2, ⏹ Stop, 🎧 Musik, ✖️ Tutup Studio, jam, tombol pindah mode
  //  DISEMBUNYIKAN (lanjutan): Media Tersimpan, Pesan, Video Lokal, Link, AI, Warta/FootNote, Tampilan, Kamera, Mode & Peta,
  //    4 game lain, ⚡ Menu Cepat, posisi tulisan/jendela, Monitor ③, ⚙️ pintasan, ⭐ Favorit, tema terang/gelap.
  //  PENGGUNA BARU = perangkat yang belum punya jejak pemakaian Studio & belum punya Kumpulan Ayat -> otomatis Mode Mudah.
  //  Pengguna LAMA tetap melihat semua menu (tidak dikagetkan); mereka bisa memilih Mode Mudah lewat tombol di bilah atas.
  //  ★ MENGUBAH daftar tampil: edit PS_EASY_SHOW_ di bawah. Pilihan disimpan di localStorage "ps_ui_mode_v1" ("easy" | "all").
  // ------------------------------------------------------------------
  const PS_EASY_KEY = "ps_ui_mode_v1", PS_EASY_GUIDE_KEY = "ps_easy_guide_closed_v1";
  const PS_EASY_SHOW_ = {
    left: ["kumpulan", "pengumuman"],
    mid: ["alkitab", "kidung", "file", "youtube"],
    right: ["teks", "efek", "pointer", "roda"],
    top: ["psOpenWindowBtn", "psFxStopTop", "psMusicBtn", "psMusicStopTop", "psCloseStudioBtn", "psEasyToggleBtn"],
  };
  const PS_EASY_TOP_ALL_ = ["psUiThemeToggle", "psQuickMenuToggleBtn", "psOpenWindowBtn", "psVPos", "psWinPos", "psOpenMonitorBtn", "psMusicBtn", "psMusicStopTop", "psFxStopTop", "psShortcutBtn", "psCloseStudioBtn", "psFavTopSlot"];
  function psIsNewUser_() {
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i) || "";
        if (k === PS_EASY_KEY || k === PS_EASY_GUIDE_KEY) continue;
        // CATATAN: kunci "bible_app_studio_preview_row_h_v1", "bible_app_studio_screen_res_v1" & "bible_app_present_mode_v1" ditulis OTOMATIS
        // oleh aplikasi pada pemuatan/pembukaan pertama -> BUKAN tanda pemakaian; yang dihitung hanya jejak pilihan/pemakaian nyata di bawah.
        if (/^ps_/.test(k) || k === "bible_app_studio_maps_v1" || k === "funfx_song_vmuted") return false;
      }
      if (typeof loadCollections === "function") {
        const u = typeof currentUser !== "undefined" ? currentUser : null;
        if (Object.keys(loadCollections(u) || {}).length) return false;
      }
    } catch (e) { /* abaikan */ }
    return true;
  }
  function psEasyMode_() {
    let v = ""; try { v = localStorage.getItem(PS_EASY_KEY) || ""; } catch (e) { /* abaikan */ }
    if (v === "easy" || v === "all") return v;
    return psIsNewUser_() ? "easy" : "all";
  }
  function applyEasyMode_(mode, opts) {
    opts = opts || {};
    const root = el("presentStudio"); if (!root) return;
    const easy = mode === "easy";
    root.classList.toggle("ps-easy", easy);
    // tandai (sekali) elemen yang disembunyikan di Mode Mudah
    ["left", "mid", "right"].forEach((g) => {
      root.querySelectorAll("[data-ps-" + g + "-tab]").forEach((b) => {
        if (PS_EASY_SHOW_[g].indexOf(b.getAttribute("data-ps-" + g + "-tab")) < 0) b.setAttribute("data-ps-easy-hide", "1");
      });
    });
    PS_EASY_TOP_ALL_.forEach((id) => { const b = el(id); if (b && PS_EASY_SHOW_.top.indexOf(id) < 0) b.setAttribute("data-ps-easy-hide", "1"); });
    const fav = el("psFavTopBar"); if (fav) fav.setAttribute("data-ps-easy-hide", "1");
    const lgd = el("psOffLegend"); if (lgd) lgd.setAttribute("data-ps-easy-hide", "1"); // legenda ✅🟡🌐 di bilah atas = istilah teknis, disembunyikan untuk pemula
    // tab aktif yang ikut tersembunyi -> pindah ke tab pertama yang terlihat (supaya panel tidak kosong)
    if (easy) {
      ["left", "mid", "right"].forEach((g) => {
        const act = root.querySelector("[data-ps-" + g + "-tab].active");
        if (act && act.hasAttribute("data-ps-easy-hide")) {
          const first = root.querySelector("[data-ps-" + g + "-tab]:not([data-ps-easy-hide])");
          if (first) first.click();
        }
      });
    }
    const t = el("psEasyToggleBtn");
    if (t) {
      t.textContent = easy ? "🛠️ Lengkap" : "🙂 Mudah"; t.title = easy ? "Mode Lengkap -- tampilkan semua menu" : "Mode Mudah -- menu sederhana untuk pemula";
      t.title = easy ? "Mode Lengkap = SEMUA menu Studio seperti yang lama (untuk yang sudah mahir)" : "Mode Mudah = menu lanjutan disembunyikan, tinggal yang paling dipakai (cocok untuk pemula)";
      t.setAttribute("aria-pressed", easy ? "true" : "false");
    }
    const gd = el("psEasyGuide");
    if (gd) { let closed = false; try { closed = localStorage.getItem(PS_EASY_GUIDE_KEY) === "1"; } catch (e) { /* abaikan */ } gd.hidden = !easy || closed; }
    if (opts.save) { try { localStorage.setItem(PS_EASY_KEY, mode); } catch (e) { /* abaikan */ } }
  }
  function wireEasyMode_() {
    const root = el("presentStudio"), actions = root && root.querySelector(".ps-topbar-actions");
    if (!root || !actions || el("psEasyToggleBtn")) return;
    const t = document.createElement("button");
    t.type = "button"; t.id = "psEasyToggleBtn"; t.className = "chip-btn small ps-easy-toggle";
    t.addEventListener("click", () => {
      const next = root.classList.contains("ps-easy") ? "all" : "easy";
      if (next === "easy") { try { localStorage.removeItem(PS_EASY_GUIDE_KEY); } catch (e) { /* abaikan */ } }
      applyEasyMode_(next, { save: true });
    });
    actions.insertBefore(t, actions.firstChild);
    // petunjuk 3 langkah (hanya di Mode Mudah; bisa ditutup)
    const gd = document.createElement("div");
    gd.id = "psEasyGuide"; gd.className = "ps-easy-guide"; gd.hidden = true;
    const steps = document.createElement("div"); steps.className = "ps-easy-steps";
    [["1", "🖥️ Klik “Buka Layar 2”"], ["2", "📖 Pilih Alkitab atau 🎵 Kidung"], ["3", "👆 Klik ayat / lagunya — langsung tampil!"]].forEach((st, i) => {
      if (i) { const a = document.createElement("span"); a.className = "ps-easy-arrow"; a.textContent = "➜"; steps.appendChild(a); }
      const d = document.createElement("span"); d.className = "ps-easy-step";
      const n = document.createElement("b"); n.textContent = st[0]; d.appendChild(n); d.appendChild(document.createTextNode(" " + st[1])); steps.appendChild(d);
    });
    const stop = document.createElement("span"); stop.className = "ps-easy-stop"; stop.textContent = "Salah pencet? Klik ⏹ Stop (merah).";
    const x = document.createElement("button"); x.type = "button"; x.className = "ps-easy-x"; x.textContent = "✕"; x.title = "Tutup petunjuk"; x.setAttribute("aria-label", "Tutup petunjuk");
    x.addEventListener("click", () => { gd.hidden = true; try { localStorage.setItem(PS_EASY_GUIDE_KEY, "1"); } catch (e) { /* abaikan */ } });
    gd.appendChild(steps); gd.appendChild(stop); gd.appendChild(x);
    const bar = root.querySelector(".ps-topbar"); bar.insertAdjacentElement("afterend", gd);
    applyEasyMode_(psEasyMode_(), { save: false });
  }

  // book251 -- A- / A+ UKURAN HURUF seluruh Studio (operator). Memakai CSS `zoom` pada #presentStudio supaya SEMUA teks & tombol ikut membesar/mengecil
  // (bukan hanya header). Disimpan di perangkat (ps_ui_zoom_v1). Tombol "100%" = kembali normal. Tidak mengubah tampilan Layar 2 (jemaat).
  const PS_UIZOOM_KEY = "ps_ui_zoom_v1", PS_UIZOOM_STEPS_ = [70, 80, 90, 100, 110, 120, 135, 150];
  function psUiZoom_() { let v = 100; try { v = parseInt(localStorage.getItem(PS_UIZOOM_KEY) || "100", 10); } catch (e) { /* abaikan */ } return PS_UIZOOM_STEPS_.indexOf(v) >= 0 ? v : 100; }
  function applyUiZoom_(pct, opts) {
    const root = el("presentStudio"); if (!root) return;
    pct = PS_UIZOOM_STEPS_.indexOf(pct) >= 0 ? pct : 100;
    root.style.zoom = pct === 100 ? "" : String(pct / 100);
    const lab = el("psUiZoomLabel"); if (lab) { lab.textContent = pct + "%"; lab.title = "Ukuran huruf Studio " + pct + "% -- klik untuk kembali 100%"; }
    const m = el("psUiZoomMinus"), pl = el("psUiZoomPlus"); if (m) m.disabled = pct <= PS_UIZOOM_STEPS_[0]; if (pl) pl.disabled = pct >= PS_UIZOOM_STEPS_[PS_UIZOOM_STEPS_.length - 1];
    if (!opts || opts.save !== false) { try { localStorage.setItem(PS_UIZOOM_KEY, String(pct)); } catch (e) { /* abaikan */ } }
    // kotak pratinjau mengukur ulang ruang yang tersedia
    try { window.dispatchEvent(new Event("resize")); } catch (e) { /* abaikan */ }
  }
  function wireUiZoom_() {
    const root = el("presentStudio"), actions = root && root.querySelector(".ps-topbar-actions");
    if (!root || !actions || el("psUiZoomGroup")) return;
    const g = document.createElement("span"); g.id = "psUiZoomGroup"; g.className = "ps-uizoom"; g.setAttribute("role", "group"); g.setAttribute("aria-label", "Ukuran huruf Studio");
    const mk = (id, txt, title) => { const b = document.createElement("button"); b.type = "button"; b.id = id; b.className = "chip-btn small"; b.textContent = txt; b.title = title; return b; };
    const minus = mk("psUiZoomMinus", "A-", "Perkecil huruf Studio (supaya semua tombol muat)"), lab = mk("psUiZoomLabel", "100%", "Kembali ke 100%"), plus = mk("psUiZoomPlus", "A+", "Perbesar huruf Studio");
    const step = (d) => { const i = PS_UIZOOM_STEPS_.indexOf(psUiZoom_()); applyUiZoom_(PS_UIZOOM_STEPS_[Math.max(0, Math.min(PS_UIZOOM_STEPS_.length - 1, i + d))]); };
    minus.addEventListener("click", () => step(-1)); plus.addEventListener("click", () => step(1)); lab.addEventListener("click", () => applyUiZoom_(100));
    g.appendChild(minus); g.appendChild(lab); g.appendChild(plus);
    const sc = el("psShortcutBtn"); if (sc && sc.parentNode === actions) actions.insertBefore(g, sc); else actions.insertBefore(g, el("psCloseStudioBtn") || null);
    applyUiZoom_(psUiZoom_(), { save: false });
  }

  function wireOfflineTabTags_() {
    const LV = {
      off: { icon: "✅", name: "Bisa offline", cls: "ps-off-yes" },
      part: { icon: "🟡", name: "Sebagian offline", cls: "ps-off-part" },
      online: { icon: "🌐", name: "Butuh internet", cls: "ps-off-net" },
    };
    ["left", "mid", "right"].forEach((g) => {
      const m = PS_TAB_OFFLINE_[g] || {};
      Object.keys(m).forEach((k) => {
        const b = document.querySelector('[data-ps-' + g + '-tab="' + k + '"]');
        if (!b || b.querySelector(".ps-off-tag")) return;
        const lv = LV[m[k][0]];
        if (!lv) return;
        const t = document.createElement("span");
        t.className = "ps-off-tag " + lv.cls;
        t.textContent = lv.icon;
        t.setAttribute("aria-label", lv.name);
        b.appendChild(t);
        b.dataset.offline = m[k][0];
        b.title = lv.icon + " " + lv.name + " — " + m[k][1];
      });
    });
    const st = el("psStatusText");
    if (st && !el("psOffLegend")) {
      const lg = document.createElement("span");
      lg.id = "psOffLegend"; lg.className = "ps-off-legend";
      lg.textContent = "✅ offline · 🟡 sebagian · 🌐 internet";
      lg.title = "Tanda di nama menu: ✅ bisa dipakai tanpa internet · 🟡 sebagian bisa (arahkan kursor ke menunya untuk keterangan) · 🌐 butuh internet. Alkitab/Kidung harus sudah pernah diunduh sekali.";
      (el("psOfflineBadge") || st).insertAdjacentElement("afterend", lg);
    }
  }

  // ------------------------------------------------------------------
  // book222 -- PILIH BANYAK ITEM lalu PINDAHKAN (permintaan operator: "pilih 12 nomor berurutan dan dipindahkan ke sebelum no 6").
  //   Tombol "☑ Pilih Beberapa" (#psCollectionMultiToggle) -> tiap baris dapat kotak centang; klik baris = centang/lepas (tombol di dalam baris tetap
  //   jalan seperti biasa), Shift+klik = rentang dari centang terakhir. Bilah alat lengket di atas daftar: pilih rentang nomor (dari–sampai), Semua,
  //   Kosongkan, "Pindahkan ke SEBELUM no. N" (data: moveItemsToPosition() di js/collections.js; urutan relatif item terpilih dipertahankan).
  //   Setelah dipindah, item yang sama tetap terpilih di posisi barunya (bisa dipindah lagi). Pilihan hilang bila kumpulan diganti.
  // ------------------------------------------------------------------
  const psMulti_ = { on: false, sel: new Set(), anchor: -1, colId: "", dest: "" };
  function psMultiRangesText_() {
    const a = Array.from(psMulti_.sel).sort((x, y) => x - y);
    if (!a.length) return "";
    const parts = []; let st = a[0], pv = a[0];
    for (let k = 1; k <= a.length; k++) {
      if (k < a.length && a[k] === pv + 1) { pv = a[k]; continue; }
      parts.push(st === pv ? String(st + 1) : (st + 1) + "–" + (pv + 1));
      if (k < a.length) { st = a[k]; pv = a[k]; }
    }
    return "no. " + parts.join(", ");
  }
  function psMultiPaint_() {
    const wrap = el("psCollectionList");
    if (!wrap) return;
    wrap.querySelectorAll(".ps-verse-row").forEach((r) => {
      const i = Number(r.dataset.playlistIdx);
      const on = psMulti_.sel.has(i);
      r.classList.toggle("ps-multi-sel", on);
      const c = r.querySelector(".ps-multi-cb");
      if (c) c.checked = on;
    });
    const lab = el("psMultiCount");
    if (lab) lab.textContent = "☑ " + psMulti_.sel.size + " terpilih" + (psMulti_.sel.size ? " (" + psMultiRangesText_() + ")" : "");
  }
  function psMultiToggle_(i, shift, forceVal) {
    if (shift && psMulti_.anchor >= 0) {
      const a = Math.min(psMulti_.anchor, i), b = Math.max(psMulti_.anchor, i);
      for (let k = a; k <= b; k++) psMulti_.sel.add(k);
    } else {
      const has = psMulti_.sel.has(i);
      const want = forceVal === undefined ? !has : !!forceVal;
      if (want) psMulti_.sel.add(i); else psMulti_.sel.delete(i);
      psMulti_.anchor = i;
    }
    psMultiPaint_();
  }
  function psMultiToolbar_(items, username, colId) {
    const bar = document.createElement("div");
    bar.className = "ps-multi-bar";
    bar.style.cssText = "position:sticky;top:0;z-index:5;display:flex;flex-wrap:wrap;gap:6px;align-items:center;padding:8px;margin:0 0 8px;background:#fff8e1;border:1px solid #e6c374;border-radius:8px;box-shadow:0 2px 8px #0002;font:13px system-ui,sans-serif;color:#3a2b00;";
    const total = items.length;
    const mkBtn = (txt, ttl, fn) => { const b = document.createElement("button"); b.type = "button"; b.className = "chip-btn small"; b.textContent = txt; b.title = ttl || ""; b.addEventListener("click", (e) => { e.stopPropagation(); fn(); }); return b; };
    const mkNum = (ph, w, val) => {
      const n = document.createElement("input");
      n.type = "number"; n.min = "1"; n.max = String(total + 1); n.placeholder = ph; n.value = val || "";
      n.style.cssText = "width:" + w + "px;padding:4px 6px;border:1px solid #c9a95a;border-radius:6px;font-size:13px;";
      n.addEventListener("keydown", (e) => e.stopPropagation());
      return n;
    };
    const cnt = document.createElement("strong"); cnt.id = "psMultiCount"; cnt.style.cssText = "min-width:120px;";
    bar.appendChild(cnt);
    // pilih rentang nomor
    const l1 = document.createElement("span"); l1.textContent = "Pilih no.";
    const from = mkNum("dari", 62), to = mkNum("sampai", 62);
    const l2 = document.createElement("span"); l2.textContent = "–";
    bar.appendChild(l1); bar.appendChild(from); bar.appendChild(l2); bar.appendChild(to);
    bar.appendChild(mkBtn("＋ Pilih rentang", "Tambahkan semua nomor dari–sampai ke pilihan", () => {
      let a = parseInt(from.value, 10), b = parseInt(to.value, 10);
      if (!(a >= 1)) { showPsToast_("Isi nomor awal rentang."); return; }
      if (!(b >= 1)) b = a;
      if (a > b) { const t = a; a = b; b = t; }
      a = Math.max(1, a); b = Math.min(total, b);
      for (let k = a; k <= b; k++) psMulti_.sel.add(k - 1);
      psMulti_.anchor = b - 1;
      psMultiPaint_();
      const r = el("psCollectionList") && el("psCollectionList").querySelector('.ps-verse-row[data-playlist-idx="' + (a - 1) + '"]');
      if (r && r.scrollIntoView) r.scrollIntoView({ block: "center", behavior: "smooth" });
    }));
    bar.appendChild(mkBtn("Semua", "Pilih semua item", () => { for (let k = 0; k < total; k++) psMulti_.sel.add(k); psMultiPaint_(); }));
    bar.appendChild(mkBtn("Kosongkan", "Batalkan semua pilihan", () => { psMulti_.sel.clear(); psMulti_.anchor = -1; psMultiPaint_(); }));
    // pindahkan
    const sep = document.createElement("span"); sep.style.cssText = "flex-basis:100%;height:0;";
    bar.appendChild(sep);
    const l3 = document.createElement("span"); l3.textContent = "Pindahkan ke SEBELUM no.";
    const dest = mkNum("tujuan", 70, psMulti_.dest);
    dest.title = "Nomor tujuan (1 – " + total + "); " + (total + 1) + " = paling akhir";
    dest.addEventListener("input", () => { psMulti_.dest = dest.value; });
    const doMove = () => {
      if (!psMulti_.sel.size) { showPsToast_("Pilih dulu item yang mau dipindah."); return; }
      const n = parseInt(dest.value, 10);
      if (!(n >= 1)) { alert("Isi nomor tujuan (1 sampai " + total + "; " + (total + 1) + " = paling akhir)."); dest.focus(); return; }
      const r = moveItemsToPosition(username, colId, Array.from(psMulti_.sel), n);
      if (!r.ok) { showPsToast_("↪️ " + r.error); return; }
      psMulti_.sel = new Set(Array.from({ length: r.count }, (_, k) => r.newStart + k));
      psMulti_.anchor = r.newStart;
      psMulti_.dest = "";
      activePlaylist = null; // urutan berubah -> daftar putar aktif direset (sama seperti "Pindah…" satu item)
      renderCollectionSelect();
      showPsToast_("↪️ " + r.count + " item dipindah ke sebelum no. " + n + " — kini no. " + (r.newStart + 1) + (r.count > 1 ? "–" + (r.newStart + r.count) : ""));
      setTimeout(() => { const w = el("psCollectionList"); const row = w && w.querySelector('.ps-verse-row[data-playlist-idx="' + r.newStart + '"]'); if (row && row.scrollIntoView) row.scrollIntoView({ block: "center", behavior: "smooth" }); }, 60);
    };
    dest.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); doMove(); } });
    bar.appendChild(l3); bar.appendChild(dest);
    bar.appendChild(mkBtn("↪️ Pindahkan", "Pindahkan semua item terpilih ke sebelum nomor tujuan (urutan relatif dipertahankan)", doMove));
    bar.appendChild(mkBtn("✕ Selesai", "Tutup mode pilih beberapa", () => {
      psMulti_.on = false; psMulti_.sel.clear(); psMulti_.anchor = -1;
      const tb = el("psCollectionMultiToggle"); if (tb) tb.classList.remove("active");
      renderCollectionList();
    }));
    return bar;
  }
  function wireCollectionMultiToggle() {
    const btn = el("psCollectionMultiToggle");
    if (!btn) return;
    btn.addEventListener("click", () => {
      psMulti_.on = !psMulti_.on;
      btn.classList.toggle("active", psMulti_.on);
      if (!psMulti_.on) { psMulti_.sel.clear(); psMulti_.anchor = -1; }
      renderCollectionList();
    });
  }

  function renderCollectionList() {
    const wrap = el("psCollectionList");
    const sel = el("psCollectionSelect");
    if (!wrap || !sel || typeof loadCollections !== "function") return;
    const username = typeof currentUser !== "undefined" ? currentUser : null;
    const collections = loadCollections(username);
    const col = collections[sel.value];
    const items = col && Array.isArray(col.items) ? col.items : [];
    // BARU (4 Sep 2026 v3, permintaan operator) -- tulisan jumlah total
    // item/slide di kumpulan yang sedang dipilih (ayat, kidung/bait,
    // pengumuman, teks, file/slide -- SEMUA jenis dihitung jadi 1 angka
    // yang sama seperti di dropdown, cuma lebih kelihatan tanpa perlu
    // buka dropdown dulu). Kosong (tidak ada kumpulan dipilih) -> kosong.
    const countEl = el("psCollectionCount");
    if (countEl) {
      countEl.textContent = col ? `📄 ${items.length} slide/item di kumpulan ini.` : "";
    }
    renderFavTopBar_(col, items, sel.value, username);
    const deleteAllBtn = el("psCollectionDeleteAllBtn");
    if (deleteAllBtn) deleteAllBtn.disabled = !col;
    if (!items.length) {
      wrap.innerHTML = '<p class="present-saved-empty">Belum ada item di kumpulan ini.</p>';
      return;
    }
    const reorderBtn = el("psCollectionReorderToggle");
    const reorderOn = !!(reorderBtn && reorderBtn.classList.contains("active"));
    // BARU (4 Sep 2026, permintaan operator) -- lihat catatan panjang di
    // removeKidungGroupFromCollection() (js/collections.js): kidung yang
    // ditambahkan lewat "➕ Semua" tersimpan sebagai BANYAK item terpisah
    // (1 per bait). Di sini dihitung dulu, per kidung (kunci buku+no),
    // berapa banyak item bait-nya & di index berapa kemunculan PERTAMA-nya
    // -- supaya tombol "🗑️ Hapus N Bait" cuma muncul SEKALI per kidung
    // (di baris pertamanya), bukan di setiap baris bait (yang akan
    // berulang/membingungkan).
    const kidungGroupCount = {};
    const kidungGroupFirstIdx = {};
    items.forEach((it, i) => {
      if (it && it.type === "kidung") {
        const key = (it.buku || "") + "|" + it.kidungNo;
        kidungGroupCount[key] = (kidungGroupCount[key] || 0) + 1;
        if (!(key in kidungGroupFirstIdx)) kidungGroupFirstIdx[key] = i;
      }
    });
    // BARU (12 Sep 2026, laporan operator "hapus 26 halaman PDF sekaligus,
    // dulu bisa sekarang tidak") -- SAMA PERSIS pola di atas (kidung), tapi
    // untuk item "media" (PDF/gambar dari "➕ Daftar Semua"), dikelompokkan
    // per mediaItemId -- lihat removeMediaGroupFromCollection() (js/collections.js).
    const mediaGroupCount = {};
    const mediaGroupFirstIdx = {};
    items.forEach((it, i) => {
      if (it && it.type === "media" && it.mediaItemId) {
        mediaGroupCount[it.mediaItemId] = (mediaGroupCount[it.mediaItemId] || 0) + 1;
        if (!(it.mediaItemId in mediaGroupFirstIdx)) mediaGroupFirstIdx[it.mediaItemId] = i;
      }
    });
    // book173 -- kelompok ayat per kitab+pasal (untuk "🗑️ Hapus N ayat Matius 3" sekali klik)
    const verseGroupCount = {}, verseGroupFirstIdx = {}, verseGroupName = {};
    items.forEach((it, i) => {
      if (it && it.type === "verse" && it.verseId && typeof verseById !== "undefined" && verseById[it.verseId]) {
        const vv = verseById[it.verseId];
        const key = vv.bookNumber + "|" + vv.chapter;
        verseGroupCount[key] = (verseGroupCount[key] || 0) + 1;
        if (!(key in verseGroupFirstIdx)) { verseGroupFirstIdx[key] = i; verseGroupName[key] = (vv.bookName || "") + " " + vv.chapter; }
      }
    });
    wrap.innerHTML = "";
    if (psMulti_.colId !== sel.value) { psMulti_.sel.clear(); psMulti_.anchor = -1; psMulti_.colId = sel.value; psMulti_.dest = ""; }
    Array.from(psMulti_.sel).forEach((k) => { if (k >= items.length) psMulti_.sel.delete(k); });
    if (psMulti_.on) wrap.appendChild(psMultiToolbar_(items, username, sel.value));
    items.forEach((it, i) => {
      const ref = genericItemRefText(it);
      const snippet = genericItemBodyText(it).slice(0, 50);
      const row = document.createElement("div");
      row.className = "ps-verse-row";
      row.dataset.playlistIdx = String(i);
      const isKidung = it && it.type === "kidung";
      const kKey = isKidung ? (it.buku || "") + "|" + it.kidungNo : null;
      const groupN = isKidung ? kidungGroupCount[kKey] : 0;
      const showGroupDelete = isKidung && groupN > 1 && kidungGroupFirstIdx[kKey] === i;
      const isMedia = it && it.type === "media" && it.mediaItemId;
      const mediaGroupN = isMedia ? mediaGroupCount[it.mediaItemId] : 0;
      const showMediaGroupDelete = isMedia && mediaGroupN > 1 && mediaGroupFirstIdx[it.mediaItemId] === i;
      const vv_ = (it && it.type === "verse" && it.verseId && typeof verseById !== "undefined") ? verseById[it.verseId] : null;
      const vKey_ = vv_ ? vv_.bookNumber + "|" + vv_.chapter : null;
      const showVerseGroupDelete = !!vKey_ && verseGroupCount[vKey_] > 1 && verseGroupFirstIdx[vKey_] === i;
      const isAnn_ = !!(it && it.type === "announcement");
      // BARU (16 Sep 2026, permintaan operator "kumpulan ayat yang sudah
      // tersimpan youtubenya, yang pakai link, apa bisa dibuat gambar
      // thumbnailnya youtube tampil di sana, jadi tidak hanya tulisan")
      // -- item "youtube_link" (lihat addYoutubeLinkToCollection(), js/
      // collections.js) SUDAH menyimpan `embedUrl` LANGSUNG di dalam
      // item itu sendiri (bukan referensi ke Media Tersimpan seperti
      // "media"), jadi thumbnail-nya BISA langsung disusun SINKRON di
      // sini juga (tidak perlu nunggu async fillCollectionThumbnails_()
      // seperti "media" yang baca IndexedDB) -- pakai thumbnail resmi
      // YouTube (i.ytimg.com/vi/<id>/mqdefault.jpg), id videonya
      // diekstrak dari embedUrl lewat extractYoutubeId() yang sudah ada
      // (dipakai juga oleh tab "▶️ YouTube").
      const ytLinkId = it && it.type === "youtube_link" ? extractYoutubeId(it.embedUrl) : null;
      const thumbHtml = isMedia
        ? `<img class="ps-verse-thumb" alt="" data-thumb-media-id="${escapeHtml(it.mediaItemId)}" data-thumb-page="${it.pageIndex || 0}" hidden />`
        : ytLinkId
        ? `<img class="ps-verse-thumb" alt="" src="https://i.ytimg.com/vi/${escapeHtml(ytLinkId)}/mqdefault.jpg" />`
        : "";
      // BARU (17 Sep 2026, permintaan operator "user baru bingung cara
      // pindah ke bagian yang sudah disimpan, kalau mau acak") -- ikon
      // "▶️" (.ps-verse-jump-icon) ditambah di depan ref/judul + atribut
      // title di bawah -- SEKEDAR penanda visual/tooltip supaya lebih
      // jelas seluruh baris ini BISA diklik langsung utk tayang LIVE
      // dari sini (perilaku klik row.querySelector(".ps-verse-row-body")
      // di bawah SUDAH ada sejak lama, tidak berubah -- begitu juga
      // navigasi panah kiri/kanan papan ketik lewat wirePlaylistKeyNav(),
      // yang tetap jalan berurutan dari titik manapun terakhir diklik
      // sampai ke ujung kumpulan, TIDAK terpengaruh perubahan ini).
      row.innerHTML =
        thumbHtml +
        // DIUBAH (18 Sep 2026) -- ikon kecil "🎧" dulu HANYA muncul utk
        // item kidung (satu-satunya tipe yang bisa punya bgAudio saat
        // itu). Sekarang bgAudio bisa dilampirkan ke item APA SAJA
        // (lihat updateItemBgAudioInCollection(), js/collections.js) --
        // jadi syaratnya digeneralkan ke "punya it.bgAudio.url", TIDAK
        // lagi disyaratkan type==="kidung". Kalau autoplay-nya TERCENTANG,
        // ikonnya diganti "🎧▶️" (SEKEDAR penanda visual mana yang akan
        // otomatis bunyi begitu dilangkahi panah/stylus -- lihat blok
        // ".ps-verse-row-bgaudio" di bawah utk checkbox sungguhannya).
        `<div class="ps-verse-row-body" title="Klik untuk langsung tayang dari item ini"><span class="ps-verse-jump-icon" aria-hidden="true">▶️</span><span class="ps-verse-ref">${escapeHtml(ref)}${bgAudioRowIconHtml_(it)}</span><span class="ps-verse-snippet">${escapeHtml(snippet)}</span></div>` +
        // BARU (18 Sep 2026, permintaan operator "checklist mainkan lagu
        // mp3 unggahan/mp4/YouTube otomatis saat masuk slide, dengan 2
        // tombol mudah panah atas/bawah") -- baris kecil per item: tombol
        // "🎧 Audio Latar" (buka dialog pasang/ganti/lepas link mp3/mp4/
        // YouTube, lihat openBgAudioDialog_() di bawah) + kalau item ini
        // SUDAH punya bgAudio, ikut ditampilkan checkbox "▶️ Otomatis"
        // (data-bgauto) -- itulah "checklist"-nya: dicentang = audio ini
        // otomatis main begitu item masuk slide aktif lewat panah kiri/
        // kanan, PageUp/PageDown, ATAU stylus/clicker presentasi yang
        // meniru tombol itu (lihat wirePlaylistKeyNav() & catatan
        // autoplayBgAudioIfEnabled_() dekat sendGenericItemLive()).
        `<div class="ps-verse-row-bgaudio" ${(it && it.bgAudio && it.bgAudio.url) ? `data-bgurl="${escapeHtml(it.bgAudio.url)}" data-bgkind="${normBgKind_(it.bgAudio.kind)}"` : ""} style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
           <button type="button" class="chip-btn small ps-bg-editbtn" data-bgaudio-edit data-bgset="${(it && it.bgAudio && it.bgAudio.url) ? "filled" : ((it && it.bgAudio && it.bgAudio.continuePrev) ? "continue" : "empty")}" title="${(it && it.bgAudio && it.bgAudio.url) ? "✅ Item ini SUDAH punya audio latar. Klik untuk ganti / lepas." : ((it && it.bgAudio && it.bgAudio.continuePrev) ? "🔗 Item ini melanjutkan lagu dari slide sebelumnya. Klik untuk mengubah." : "⚠️ KOSONG — belum ada audio latar untuk item ini. Klik untuk memasang (MP3 / YouTube / SoundCloud).")}">🎧 ${(it && it.bgAudio && it.bgAudio.url) ? "Ganti ✓" : ((it && it.bgAudio && it.bgAudio.continuePrev) ? "Lanjutan" : "Audio Latar (kosong)")}</button>
           ${(it && it.bgAudio && it.bgAudio.url) ? '<span class="ps-bg-state" hidden></span>' : ""}
           ${(it && it.bgAudio && it.bgAudio.url && !isManagedBg_(it.bgAudio) && !it.bgAudio.armStart) ? `<label class="ps-pointer-hint" style="display:flex; align-items:center; gap:4px; cursor:pointer;" title="Kalau dicentang, audio ini OTOMATIS diputar begitu item ini masuk slide (panah/PageUp-Down/stylus) -- tidak perlu tekan ▶ Play manual lagi."><input type="checkbox" data-bgauto ${it.bgAudio.autoplay ? "checked" : ""} /> ▶️ Otomatis saat masuk slide</label>` : ""}
         </div>` +
        `<div class="ps-verse-row-del">
           ${showGroupDelete ? `<button type="button" class="chip-btn small danger" data-del="group" title="Hapus SEMUA ${groupN} bait kidung ini dari kumpulan, sekali klik">🗑️ Hapus ${groupN} Bait Kidung Ini</button>` : ""}
           ${showMediaGroupDelete ? `<button type="button" class="chip-btn small danger" data-del="mediagroup" title="Hapus SEMUA ${mediaGroupN} halaman berkas ini dari kumpulan, sekali klik">🗑️ Hapus Semua ${mediaGroupN} Halaman Ini</button>` : ""}
           ${isAnn_ ? `<button type="button" class="chip-btn small" data-edit-ann title="Ubah judul/isi pengumuman ini (kalau salah ketik)">✏️ Edit</button>` : ""}
           ${(it && (it.type === "kidung" || it.type === "verse")) ? `<button type="button" class="chip-btn small" data-edit-item title="Ubah tulisan slide ini langsung di sini (tanpa hapus & tambah ulang)">✏️ Edit</button>` : ""}
           <button type="button" class="chip-btn small" data-fav title="Beri nama favorit slide ini (mis. Home) supaya bisa dituju dari tombol tautan di layar">⭐ Favorit</button>
           <button type="button" class="chip-btn small" data-links title="Tombol tautan yang tampil di layar saat slide ini tayang (mis. ke Kidung, Pengumuman, Home)">🔗 Tautan</button>
           ${showVerseGroupDelete ? `<button type="button" class="chip-btn small danger" data-del="versegroup" title="Hapus SEMUA ${verseGroupCount[vKey_]} item ayat ${escapeHtml(verseGroupName[vKey_])} dari kumpulan, sekali klik">🗑️ Hapus ${verseGroupCount[vKey_]} item ${escapeHtml(verseGroupName[vKey_])}</button>` : ""}
           <button type="button" class="chip-btn small danger" data-del="one" title="Hapus item ini saja dari kumpulan">🗑️ Hapus Item Ini</button>
         </div>` +
        (reorderOn
          ? `<div class="ps-verse-row-reorder">
              <button type="button" class="chip-btn small" data-mv="top" title="Ke paling awal"${i === 0 ? " disabled" : ""}>⏮️</button>
              <button type="button" class="chip-btn small" data-mv="up" title="Naikkan"${i === 0 ? " disabled" : ""}>⬆️</button>
              <button type="button" class="chip-btn small" data-mv="down" title="Turunkan"${i === items.length - 1 ? " disabled" : ""}>⬇️</button>
              <button type="button" class="chip-btn small" data-mv="bottom" title="Ke paling akhir"${i === items.length - 1 ? " disabled" : ""}>⏭️</button>
            </div>`
          : "");
      row.querySelector(".ps-verse-row-body").addEventListener("click", () => {
        setActivePlaylist(items, i, col.name);
        sendGenericItemLive(items[i]);
      });
      // BARU (book198, permintaan operator) -- NOMOR urut tiap item + "↪️ Pindah…" (pindah ke SEBELUM nomor yang diketik) + "⧉ Duplikat"
      // (salinan persis disisipkan TEPAT SESUDAH item ini, lalu langsung tayang di Layar 2 dan jadi slide aktif).
      (function addRowTools_() {
        const bodyEl = row.querySelector(".ps-verse-row-body");
        if (bodyEl && !bodyEl.querySelector(".ps-verse-no")) {
          const nEl = document.createElement("span");
          nEl.className = "ps-verse-no"; nEl.textContent = (i + 1) + ".";
          nEl.style.cssText = "font-weight:800; min-width:2.4em; display:inline-block; color:#8a5a00;";
          bodyEl.insertBefore(nEl, bodyEl.firstChild);
        }
        const delBox = row.querySelector(".ps-verse-row-del");
        if (!delBox) return;
        const mvBtn = document.createElement("button");
        mvBtn.type = "button"; mvBtn.className = "chip-btn small"; mvBtn.textContent = "↪️ Pindah…";
        mvBtn.title = "Pindahkan item ini ke SEBELUM nomor yang Anda ketik";
        const dupBtn = document.createElement("button");
        dupBtn.type = "button"; dupBtn.className = "chip-btn small"; dupBtn.textContent = "⧉ Duplikat";
        dupBtn.title = "Salin persis item ini, disisipkan tepat sesudahnya, belum ditayangkan";
        delBox.insertBefore(dupBtn, delBox.firstChild); delBox.insertBefore(mvBtn, delBox.firstChild);
        if (window.KhiPecah) {
          const mkB_ = (t, fn) => { const x = document.createElement("button"); x.type = "button"; x.className = "chip-btn small"; x.textContent = t; x.addEventListener("click", (e) => { e.stopPropagation(); fn(); }); delBox.insertBefore(x, delBox.firstChild); };
          if (KhiPecah.canSplit(it)) mkB_("✂️ Pecah slide", () => KhiPecah.openSplit(username, sel.value, i, () => { activePlaylist = null; renderCollectionSelect(); }));
          if (it.type === "text") mkB_("✏️ Edit", () => KhiPecah.openEdit(username, sel.value, i, () => { activePlaylist = null; renderCollectionSelect(); }));
          mkB_("👁️ Pratinjau", () => KhiPecah.preview(KhiPecah.bodyOf(it), () => { setActivePlaylist(items, i, col.name); sendGenericItemLive(it); highlightActivePlaylistRow(); }));
        }
        mvBtn.addEventListener("click", (e) => {
          e.stopPropagation();
          const total = items.length;
          const ans = prompt("Item no. " + (i + 1) + " dipindah ke SEBELUM nomor berapa?\n(1 - " + total + "; isi " + (total + 1) + " = paling akhir)", String(Math.max(1, i)));
          if (ans === null) return;
          const n = parseInt(ans, 10);
          if (!(n >= 1)) return;
          const target = n > total ? total - 1 : (n - 1 > i ? n - 2 : n - 1); // indeks akhir item setelah dipindah
          if (target === i) return;
          if (moveItemToPosition(username, sel.value, i, target)) { activePlaylist = null; renderCollectionSelect(); }
        });
        dupBtn.addEventListener("click", (e) => {
          e.stopPropagation();
          const ni = duplicateItemInCollection(username, sel.value, i);
          if (ni < 0) return;
          renderCollectionSelect();
          const items2 = ((loadCollections(username)[sel.value]) || {}).items || [];
          // tidak langsung tayang: cek dulu lewat 👁️ Pratinjau
        });
      })();
      // "🎧 Audio Latar"/"🎧 Ganti" -- buka dialog pasang/ganti/lepas link.
      row.querySelector("[data-bgaudio-edit]").addEventListener("click", (e) => {
        e.stopPropagation();
        openBgAudioDialog_(username, sel.value, i, it);
      });
      // Checkbox "▶️ Otomatis saat masuk slide" -- langsung tersimpan
      // begitu diklik (tidak perlu tombol Simpan terpisah), pola sama
      // seperti checkbox lain di app ini (mis. "Koor di tengah").
      const bgAutoCb = row.querySelector("[data-bgauto]");
      if (bgAutoCb) {
        bgAutoCb.addEventListener("click", (e) => e.stopPropagation());
        bgAutoCb.addEventListener("change", () => {
          if (!it.bgAudio || !it.bgAudio.url) return;
          const updated = Object.assign({}, it.bgAudio, { autoplay: bgAutoCb.checked });
          if (updateItemBgAudioInCollection(username, sel.value, i, updated)) {
            it.bgAudio = updated; // supaya autoplayBgAudioIfEnabled_() lihat status terbaru tanpa perlu render ulang
            renderCollectionList(); // segarkan ikon 🎧/🎧▶️ di baris ini
          }
        });
      }
      // "🗑️ Hapus Item Ini" -- hapus 1 item (1 bait, kalau kidung) saja.
      row.querySelector('[data-del="one"]').addEventListener("click", (e) => {
        e.stopPropagation();
        if (!confirm(`Hapus "${ref}" dari kumpulan "${col.name}"?`)) return;
        if (removeItemFromCollection(username, sel.value, i)) {
          activePlaylist = null;
          renderCollectionSelect();
        }
      });
      // book173 -- "🗑️ Hapus N item Matius 3": hapus semua item ayat kitab+pasal yang sama sekaligus.
      const verseGroupBtn = row.querySelector('[data-del="versegroup"]');
      if (verseGroupBtn) {
        verseGroupBtn.addEventListener("click", (e) => {
          e.stopPropagation();
          if (!confirm(`Hapus SEMUA ${verseGroupCount[vKey_]} item ayat "${verseGroupName[vKey_]}" dari kumpulan "${col.name}"?\n\nTindakan ini tidak bisa dibatalkan.`)) return;
          const removed = removeVerseChapterGroupFromCollection(username, sel.value, vv_.bookNumber, vv_.chapter);
          if (removed > 0) { activePlaylist = null; renderCollectionSelect(); }
        });
      }
      // book173 -- ✏️ Edit pengumuman (judul + isi) langsung dari Kumpulan Ayat.
      const editAnnBtn = row.querySelector("[data-edit-ann]");
      if (editAnnBtn && typeof showSimpleDialog === "function") {
        editAnnBtn.addEventListener("click", (e) => {
          e.stopPropagation();
          showSimpleDialog("Edit pengumuman", (box) => {
            const t = document.createElement("input");
            t.type = "text"; t.className = "columns-lang-select"; t.placeholder = "Judul (boleh kosong)"; t.value = it.title || ""; t.style.width = "100%";
            const b = document.createElement("textarea");
            b.className = "columns-lang-select"; b.rows = 8; b.placeholder = "Isi pengumuman"; b.value = it.text || ""; b.style.cssText = "width:100%; margin-top:8px; resize:vertical;";
            box.appendChild(t); box.appendChild(b);
            setTimeout(() => b.focus(), 30);
            return () => { const body = b.value.trim(), title = t.value.trim(); return (body || title) ? { body, title } : null; };
          }, (val) => {
            if (updateAnnouncementInCollection(username, sel.value, i, val.body, val.title)) { renderCollectionSelect(); }
          }, "Simpan perubahan");
        });
      }
      // BARU (22 Nov 2026) -- ✏️ Edit kidung / ayat LANGSUNG di Kumpulan Ayat (tanpa ubah di luar, tambah, pindah, hapus yang lama).
      const editItemBtn = row.querySelector("[data-edit-item]");
      if (editItemBtn && typeof showSimpleDialog === "function") {
        editItemBtn.addEventListener("click", (e) => {
          e.stopPropagation();
          if (it.type === "kidung") editKidungItemInCollection_(it, i, username, sel.value);
          else editVerseItemInCollection_(it, i, username, sel.value);
        });
      }
      // BARU (23 Nov 2026) -- ⭐ Favorit (nama slide) & 🔗 Tautan (tombol di layar), lihat catatan di js/collections.js
      const favBtn = row.querySelector("[data-fav]");
      const linksBtn = row.querySelector("[data-links]");
      if (favBtn) {
        favBtn.textContent = it.favName ? "⭐ " + it.favName : "⭐ Favorit";
        favBtn.addEventListener("click", (e) => { e.stopPropagation(); editFavNameDialog_(it, i, username, sel.value); });
      }
      if (linksBtn) {
        const nLinks = Array.isArray(it.links) ? it.links.length : 0;
        linksBtn.textContent = "🔗 Tautan" + (nLinks ? " (" + nLinks + ")" : "");
        linksBtn.addEventListener("click", (e) => { e.stopPropagation(); editLinksDialog_(it, i, username, sel.value); });
      }
      // "🗑️ Hapus N Bait Kidung Ini" -- hapus SEMUA bait kidung yang sama
      // sekaligus (permintaan operator: dulu harus hapus satu-satu).
      const groupBtn = row.querySelector('[data-del="group"]');
      if (groupBtn) {
        groupBtn.addEventListener("click", (e) => {
          e.stopPropagation();
          if (!confirm(`Hapus SEMUA ${groupN} bait kidung "${it.title || ("No. " + it.kidungNo)}" dari kumpulan "${col.name}"?\n\nTindakan ini tidak bisa dibatalkan.`)) return;
          const removed = removeKidungGroupFromCollection(username, sel.value, it.buku, it.kidungNo);
          if (removed > 0) {
            activePlaylist = null;
            renderCollectionSelect();
          }
        });
      }
      // "🗑️ Hapus Semua N Halaman Ini" -- hapus SEMUA halaman berkas PDF/
      // gambar yang sama sekaligus (permintaan operator: dulu bisa, lalu
      // hilang -- lihat removeMediaGroupFromCollection(), js/collections.js).
      const mediaGroupBtn = row.querySelector('[data-del="mediagroup"]');
      if (mediaGroupBtn) {
        mediaGroupBtn.addEventListener("click", (e) => {
          e.stopPropagation();
          if (!confirm(`Hapus SEMUA ${mediaGroupN} halaman "${it.name || "berkas ini"}" dari kumpulan "${col.name}"?\n\nTindakan ini tidak bisa dibatalkan.`)) return;
          const removed = removeMediaGroupFromCollection(username, sel.value, it.mediaItemId);
          if (removed > 0) {
            activePlaylist = null;
            renderCollectionSelect();
          }
        });
      }
      if (reorderOn) {
        row.querySelectorAll("[data-mv]").forEach((btn) => {
          btn.addEventListener("click", (e) => {
            e.stopPropagation();
            let changed = false;
            if (btn.dataset.mv === "top") changed = moveItemToStart(username, sel.value, i);
            else if (btn.dataset.mv === "up") changed = moveItemInCollection(username, sel.value, i, -1);
            else if (btn.dataset.mv === "down") changed = moveItemInCollection(username, sel.value, i, 1);
            else if (btn.dataset.mv === "bottom") changed = moveItemToEnd(username, sel.value, i);
            if (changed) {
              // Urutan berubah -> playlist aktif (kalau sedang menunjuk
              // ke kumpulan ini) direset supaya tidak nyasar ke index
              // lama yang sekarang menunjuk item berbeda -- operator
              // tinggal klik salah satu baris lagi untuk melanjutkan
              // dengan panah/clicker dari situ.
              activePlaylist = null;
              renderCollectionSelect();
            }
          });
        });
      }
      if (psIsOffline_() && psItemNeedsNet_(it)) {
        row.classList.add("ps-needs-net");
        const nb = row.querySelector(".ps-verse-row-body");
        if (nb && !nb.querySelector(".ps-net-badge")) { const sp = document.createElement("span"); sp.className = "ps-net-badge"; sp.textContent = "📡 butuh internet"; nb.appendChild(sp); }
      }
      if (psMulti_.on) {
        // book222 -- mode "Pilih Beberapa": kotak centang di depan nomor; klik baris (di luar tombol) = centang/lepas, Shift+klik = rentang.
        const bodyEl2 = row.querySelector(".ps-verse-row-body");
        const cb = document.createElement("input");
        cb.type = "checkbox"; cb.className = "ps-multi-cb"; cb.checked = psMulti_.sel.has(i);
        cb.style.cssText = "margin:0 8px 0 0;transform:scale(1.35);vertical-align:middle;cursor:pointer;";
        cb.title = "Centang untuk dipilih (Shift+klik = rentang)";
        if (bodyEl2) bodyEl2.insertBefore(cb, bodyEl2.firstChild);
        row.classList.add("ps-multi-row");
        if (cb.checked) row.classList.add("ps-multi-sel");
        cb.addEventListener("click", (e) => { e.stopPropagation(); psMultiToggle_(i, e.shiftKey, cb.checked); });
        row.addEventListener("click", (e) => {
          if (e.target === cb) return;
          if (e.target.closest("button, a, input, select, textarea, label")) return; // tombol di dalam baris tetap bekerja
          e.preventDefault(); e.stopPropagation(); // jangan ikut menayangkan slide saat memilih
          psMultiToggle_(i, e.shiftKey);
        }, true);
      }
      wrap.appendChild(row);
    });
    if (psMulti_.on) psMultiPaint_();
    highlightActivePlaylistRow();
    fillCollectionThumbnails_(wrap, username); // isi <img> thumbnail halaman PDF/gambar (lihat catatan di atas)
    refreshBgRowBadges_(); // BARU (19 Sep 2026) -- kotak status gelap "🔊 SEDANG MAIN" dst di baris yang membawa lagu aktif
  }

  // BARU (18 Sep 2026, permintaan operator "PDF 26 halaman diupload +
  // link mp3/mp4/YouTube, checklist pilih 1 aktif, otomatis mainkan pas
  // masuk slide") -- dialog kecil (numpang showSimpleDialog(), js/app.js,
  // pola sama dgn dialog Edit Syair Kidung) untuk pasang/ganti/lepas
  // `bgAudio` di ITEM APA SAJA di Kumpulan Ayat -- termasuk halaman PDF/
  // gambar (type "media") yang sebelumnya SAMA SEKALI tidak bisa dikasih
  // audio latar (fitur 18 Sep v1-v3 sebelumnya cuma menjangkau item
  // "kidung"). `it` di sini REFERENSI LANGSUNG ke item di array
  // `items`/`col.items` yang sedang dipakai renderCollectionList() --
  // begitu tersimpan, `it.bgAudio` ditimpa juga di memori supaya kalau
  // item ini KEBETULAN sedang jadi playlist aktif, tidak perlu menunggu
  // render ulang dulu baru autoplay-nya "sadar" ada lampiran baru.
  // (Dialog "🎧 Audio Latar": formulirnya sekarang di js/bg-audio.js -> openBgAudioDialog_(opts).
  //  Yang tersisa di sini hanya pembungkus yang menyimpan hasilnya ke Kumpulan Ayat.)
  // DIUBAH (20 Sep 2026, tahap 2) -- sekarang async: kalau item ini kidung,
  // data Sheet-nya (link MP3/YouTube/SoundCloud/MIDI) dibaca dulu untuk sumber
  // "🎼 Dari kidung ini", dan dihitung ada berapa slide kidung yang SAMA di
  // Kumpulan ini (untuk kotak "Terapkan ke semua slide kidung ini").
  // BARU (1 Okt 2026, laporan operator "pilih Manual tapi tulisan 'Tekan panah lagi untuk mulai
  // musik' masih muncul di Layar 2") -- dulu simpan dialog TIDAK menyentuh status "menunggu panah"
  // slide yang sedang tayang, jadi badge tetap tampil (dan panah berikutnya malah menyalakan
  // lagu padahal sudah Manual). Sekarang: setelah Simpan, item di playlist aktif yang sama ikut
  // diperbarui lalu status menunggu-panah + badge disesuaikan (Tunggu panah -> muncul; selain itu -> hilang).
  function bgItemSig_(x) {
    if (!x) return "";
    const c = Object.assign({}, x); delete c.bgAudio;
    try { return JSON.stringify(c); } catch (e) { return String(Math.random()); }
  }
  function applySavedBgToActivePlaylist_(isSame, newBgAudio) {
    if (!activePlaylist || !Array.isArray(activePlaylist.items)) return;
    activePlaylist.items.forEach((x) => { if (x && isSame(x)) x.bgAudio = newBgAudio; });
    const act = activePlaylist.items[activePlaylist.index];
    if (act && isSame(act)) syncArmForItem_(act);
  }
  // book175 -- "📌 Pasang ke Item": jadikan lagu (SoundCloud/YouTube) dari Playlist Video sebagai Audio Latar item
  // Kumpulan yang SEDANG TERPILIH (baris yang disorot di kolom kiri). Tanpa buka dialog, tanpa salin-tempel.
  function attachBgToActiveItem_(kind, url, title) {
    const sel = el("psCollectionSelect");
    if (!activePlaylist || !sel || !sel.value || !activePlaylist.items[activePlaylist.index]) {
      alert("Klik dulu satu item di Kumpulan Ayat (kolom kiri) -- itu yang akan diberi Audio Latar, lalu tekan tombol ini lagi.");
      return false;
    }
    const username = typeof currentUser !== "undefined" ? currentUser : null;
    const i = activePlaylist.index;
    const it = activePlaylist.items[i];
    const col = loadCollections(username)[sel.value];
    if (!col || !col.items || !col.items[i]) { alert("Item tidak ditemukan di kumpulan ini."); return false; }
    const bg = { url, kind, label: title || "", source: "link", managed: true, armStart: true, autoplay: false,
      continuePrev: false, loopFile: false, loopAll: false, extraUrls: [], mediaId: "" };
    let targets = [i];
    if (it.type === "kidung") {
      const same = [];
      col.items.forEach((x, k) => { if (x && x.type === "kidung" && x.buku === it.buku && String(x.kidungNo) === String(it.kidungNo)) same.push(k); });
      if (same.length > 1 && confirm(`Pasang juga ke semua ${same.length} slide kidung yang sama di kumpulan ini?\n\nOK = semua slide kidung ini (lagu tidak putus antar bait)\nBatal = hanya item yang dipilih`)) targets = same;
    }
    const n = updateItemsBgAudioInCollection(username, sel.value, targets.map((k) => ({ index: k, bgAudio: bg })));
    if (!n) { alert("Gagal menyimpan Audio Latar."); return false; }
    const norm = typeof normalizeBgAudio === "function" ? normalizeBgAudio(bg) : bg;
    targets.forEach((k) => { if (activePlaylist.items[k]) activePlaylist.items[k].bgAudio = norm; });
    renderCollectionList();
    return true;
  }
  async function openBgAudioDialog_(username, colId, index, it) {
    if (!colId) return;
    const sameKidung = (x) => !!(it && x && x.type === "kidung" && it.type === "kidung" && x.buku === it.buku && String(x.kidungNo) === String(it.kidungNo));
    let kidungMeta = null;
    let groupCount = 0;
    if (it && it.type === "kidung") {
      try {
        if (typeof getKidungList === "function") {
          const list = await getKidungList(it.buku);
          kidungMeta = (list || []).find((k) => String(k.noKidung) === String(it.kidungNo)) || null;
        }
      } catch (e) { kidungMeta = null; } // data Sheet tidak terbaca -- sumber "Dari kidung" saja yang hilang, sisanya tetap jalan
      const col = (typeof loadCollections === "function" ? loadCollections(username) : {})[colId];
      groupCount = ((col && col.items) || []).filter(sameKidung).length;
    }
    BG.fn.openBgAudioDialog_({
      existing: (it && it.bgAudio) || null,
      item: it,
      username, // BARU (20 Sep 2026, tahap 3) -- pustaka upload per pengguna (sumber "📁 Dari upload")
      kidungMeta,
      groupCount,
      title: `🎧 Audio Latar — ${genericItemRefText(it)}`,
      onSave: (val) => {
        const newBgAudio = val ? (typeof normalizeBgAudio === "function" ? normalizeBgAudio(val) : val) : null; // (normalizeBgAudio ada di js/collections.js)
        if (val && val.applyToGroup && it && it.type === "kidung") {
          // "Terapkan ke semua slide kidung ini": SATU kali simpan untuk semua slide kidung yang sama
          const col = loadCollections(username)[colId];
          const changes = [];
          ((col && col.items) || []).forEach((x, i) => { if (sameKidung(x)) changes.push({ index: i, bgAudio: newBgAudio }); });
          let changed = 0;
          if (typeof updateItemsBgAudioInCollection === "function") {
            changed = updateItemsBgAudioInCollection(username, colId, changes);
          } else {
            // js/collections.js versi lama (belum punya simpan-massal): simpan satu per satu
            changes.forEach((c) => { if (updateItemBgAudioInCollection(username, colId, c.index, c.bgAudio)) changed++; });
          }
          if (changed) {
            if (it) it.bgAudio = newBgAudio;
            applySavedBgToActivePlaylist_((x) => sameKidung(x), newBgAudio);
            renderCollectionList();
          }
          return;
        }
        if (updateItemBgAudioInCollection(username, colId, index, newBgAudio)) {
          if (it) it.bgAudio = newBgAudio; // `it` = REFERENSI LANGSUNG ke item yg dipakai renderCollectionList() -- kalau item ini kebetulan sedang jadi playlist aktif, tidak perlu render ulang dulu supaya "sadar" ada lampiran baru
          const sig = bgItemSig_(it);
          applySavedBgToActivePlaylist_((x) => x === it || bgItemSig_(x) === sig, newBgAudio);
          renderCollectionList();
        }
      },
    });
  }

  // BARU (12 Sep 2026 v6) -- lihat catatan panjang di renderCollectionList()
  // di atas ("thumbHtml"). Dipanggil SEKALI per render (bukan per baris)
  // supaya loadMediaItems() (baca IndexedDB, lumayan berat kalau Media
  // Tersimpan isinya banyak) cuma jalan SEKALI, hasilnya dipakai untuk
  // SEMUA baris thumbnail sekaligus. Async & tidak diawait oleh pemanggil
  // (renderCollectionList() TETAP sinkron seperti sebelumnya) -- begitu
  // datanya siap, <img> yang masih ada di DOM (belum keburu di-render
  // ulang lagi oleh klik lain) langsung diisi `src`+dimunculkan.
  let collectionThumbToken_ = 0;
  async function fillCollectionThumbnails_(wrap, username) {
    const thumbEls = Array.from(wrap.querySelectorAll("img.ps-verse-thumb[data-thumb-media-id]"));
    if (!thumbEls.length || typeof loadMediaItems !== "function") return;
    const myToken = ++collectionThumbToken_; // batalkan hasil lama kalau render lain sudah menyusul duluan
    let mediaItems;
    try {
      mediaItems = await loadMediaItems(username);
    } catch (e) {
      return;
    }
    if (myToken !== collectionThumbToken_) return; // sudah usang, render lain sudah menggantikan
    const byId = {};
    (mediaItems || []).forEach((m) => { byId[m.id] = m; });
    thumbEls.forEach((imgEl) => {
      const found = byId[imgEl.dataset.thumbMediaId];
      if (!found) return;
      // DIUBAH (16 Sep 2026, permintaan operator, lihat catatan
      // "ytLinkId" di renderCollectionList() di atas) -- dulu item
      // Media Tersimpan bertipe "youtube" SENGAJA dilewati di sini
      // (baris ini dulu langsung `return`) karena `images[pageIdx]`
      // isinya embed-URL video, bukan URL gambar biasa -- jadi kalau
      // dipasang apa adanya ke <img src>, rusak/kosong. Sekarang: kalau
      // jenisnya "youtube", ekstrak video-ID dari embed-URL itu dulu
      // (extractYoutubeId(), fungsi yang sama dipakai tab "▶️ YouTube"),
      // baru susun thumbnail resmi YouTube-nya -- pola SAMA dgn
      // "ytLinkId" untuk item "youtube_link" di renderCollectionList().
      if (found.type === "youtube") {
        const pageIdx = Math.min(parseInt(imgEl.dataset.thumbPage, 10) || 0, (found.images || []).length - 1);
        const embedUrl = (found.images || [])[pageIdx];
        const vid = embedUrl ? extractYoutubeId(embedUrl) : null;
        if (!vid) return;
        imgEl.src = `https://i.ytimg.com/vi/${vid}/mqdefault.jpg`;
        imgEl.hidden = false;
        return;
      }
      if (!found.images || !found.images.length) return;
      const pageIdx = Math.min(parseInt(imgEl.dataset.thumbPage, 10) || 0, found.images.length - 1);
      const src = found.images[pageIdx];
      if (!src) return;
      imgEl.src = src;
      imgEl.hidden = false;
    });
  }

  // BARU (12 Sep 2026 v8, laporan operator "thumbnail kok kecil banget") --
  // "🖼️ Ukuran Thumbnail" di atas daftar Kumpulan Ayat: 2 tombol preset
  // cepat (44px "Kecil" bawaan / 176px "Besar", persis 4x lipat) + 1
  // slider manual (32-500px) untuk operator yang mau ukuran di antaranya.
  // Diterapkan lewat 1 variabel CSS `--ps-thumb-size` di :root (dibaca
  // .ps-verse-thumb, lihat css/style.css) -- SATU tempat ini cukup untuk
  // semua thumbnail yang sudah ada di DOM sekaligus, TANPA perlu
  // renderCollectionList() ulang (beda dari pengaturan lain yang baru
  // berlaku di render berikutnya). Tersimpan per perangkat (localStorage),
  // sama seperti getSlideDisplayMode_() di atas.
  const COLLECTION_THUMB_SIZE_KEY = "ps_collection_thumb_size_v1";
  function getCollectionThumbSizePx_() {
    const v = parseInt(localStorage.getItem(COLLECTION_THUMB_SIZE_KEY), 10);
    return Number.isFinite(v) && v >= 32 && v <= 500 ? v : 44;
  }
  function applyCollectionThumbSizePx_(px) {
    document.documentElement.style.setProperty("--ps-thumb-size", px + "px");
  }
  function wireCollectionThumbSize_() {
    const slider = el("psCollectionThumbSizeSlider");
    const valueInput = el("psCollectionThumbSizeValue");
    const presetBtns = Array.from(document.querySelectorAll("#psCollectionThumbSizePresetRow [data-thumb-size-preset]"));
    const initialPx = getCollectionThumbSizePx_();
    applyCollectionThumbSizePx_(initialPx); // langsung terapkan begitu Studio dibuka, bukan menunggu slider disentuh
    if (slider) slider.value = initialPx;
    if (valueInput) valueInput.value = initialPx;
    function refreshPresetActive(px) {
      presetBtns.forEach((b) => b.classList.toggle("active", Number(b.dataset.thumbSizePreset) === px));
    }
    refreshPresetActive(initialPx);
    function setSize(px) {
      px = Math.max(32, Math.min(500, Math.round(px)));
      localStorage.setItem(COLLECTION_THUMB_SIZE_KEY, String(px));
      applyCollectionThumbSizePx_(px);
      if (slider) slider.value = px;
      if (valueInput) valueInput.value = px;
      refreshPresetActive(px);
    }
    presetBtns.forEach((btn) => {
      btn.addEventListener("click", () => setSize(Number(btn.dataset.thumbSizePreset)));
    });
    if (slider) slider.addEventListener("input", () => setSize(Number(slider.value)));
    wireManualValueInput("psCollectionThumbSizeValue", "psCollectionThumbSizeSlider"); // Enter/blur di kotak angka otomatis memicu "input" slider di atas (lihat commit() di wireManualValueInput)
  }

  // Tombol "✎ Atur Urutan" di atas daftar Kumpulan Ayat -- cuma
  // menyalakan/mematikan tampilnya tombol mini ⏮️⬆️⬇️⏭️ (lihat
  // renderCollectionList() di atas), TIDAK mengubah data apa pun sendiri.
  function wireCollectionReorderToggle() {
    const btn = el("psCollectionReorderToggle");
    if (!btn) return;
    btn.addEventListener("click", () => {
      btn.classList.toggle("active");
      renderCollectionList();
    });
  }

  // BARU (28 Agu 2026) -- tombol "＋ Buat Baru" di panel Kumpulan Ayat:
  // buka dialog nama yang sama dipakai jalur lama (promptCollectionName(),
  // dengan daftar nama terbaru sebagai chip), lalu buat kumpulan KOSONG
  // lewat createEmptyCollection() (js/collections.js) -- TANPA perlu
  // menambah 1 item dulu lewat tab lain. Kumpulan baru langsung dipilih
  // di dropdown & naik ke paling atas (diurutkan terbaru-dulu, lihat
  // renderCollectionSelect() di atas).
  function wireCollectionNewButton() {
    const btn = el("psCollectionNewBtn");
    if (!btn) return;
    btn.addEventListener("click", async () => {
      const username = typeof currentUser !== "undefined" ? currentUser : null;
      if (typeof promptCollectionName !== "function" || typeof createEmptyCollection !== "function") return;
      const name = await promptCollectionName(username, "");
      if (!name) return;
      const id = createEmptyCollection(username, name);
      if (!id) return;
      renderCollectionSelect();
      const sel = el("psCollectionSelect");
      if (sel) sel.value = id; // langsung pilih kumpulan baru ini
      renderCollectionList();
    });
  }

  // Tombol "🔗 Bagikan" -- membagikan SALINAN kumpulan yang sedang
  // dipilih di dropdown ke akun pengguna lain (mengetik username lewat
  // prompt() sederhana di sini -- panel Kumpulan Ayat biasa di js/app.js
  // punya dialog yang lebih rapi kalau operator sempat pindah ke situ,
  // tapi supaya tetap bisa langsung dari Studio tanpa pindah tab, di sini
  // cukup prompt() saja). Lihat shareCollectionToUser() di js/collections.js.
  // book227 -- 📤 Simpan .bvp / 📥 Impor .bvp di tab Kumpulan Ayat (js/collection-bvp.js). Sumber data SAMA dengan mode 1 layar/HP.
  function wireCollectionBvpButtons() {
    const exp = el("psCollectionBvpExportBtn"), imp = el("psCollectionBvpImportBtn"), sel = el("psCollectionSelect");
    if (!exp || !imp || !sel || !window.BVP) return;
    const user = () => (typeof currentUser !== "undefined" ? currentUser : null);
    exp.addEventListener("click", () => window.BVP.openExport({ username: user(), presetId: sel.value || null }));
    imp.addEventListener("click", () => window.BVP.openImport({
      username: user(),
      onDone: (ids) => { renderCollectionSelect(); if (ids && ids[0]) { sel.value = ids[0]; if (sel.value === ids[0]) renderCollectionList(); } },
    }));
  }

  function wireCollectionShareButton() {
    const btn = el("psCollectionShareBtn");
    const sel = el("psCollectionSelect");
    if (!btn || !sel) return;
    btn.addEventListener("click", async () => {
      if (!sel.value) { alert("Pilih dulu Kumpulan Ayat yang mau dibagikan."); return; }
      if (typeof Sync === "undefined" || !Sync.enabled()) {
        alert("Berbagi ke pengguna lain butuh sambungan ke server -- sinkronisasi belum aktif.");
        return;
      }
      const username = typeof currentUser !== "undefined" ? currentUser : null;
      const collections = loadCollections(username);
      const col = collections[sel.value];
      const colId = sel.value;
      openShareTargetPicker_(col ? col.name : colId, username, async (target) => {
        const res = await shareCollectionToUser(username, colId, target);
        if (res && res.ok) alert(`Kumpulan "${col ? col.name : colId}" berhasil dikirim ke "${target}" -- menunggu mereka menekan "✅ Terima".`);
        else alert("Gagal membagikan: " + ((res && res.error) || "Terjadi kesalahan tidak dikenal."));
      });
    });
  }

  // ------------------------------------------------------------
  // BARU (4 Sep 2026 v3, permintaan operator) -- dialog konfirmasi
  // kustom untuk tindakan yang TIDAK BISA DIBATALKAN (mis. hapus
  // seluruh kumpulan) -- BUKAN confirm() bawaan browser, supaya:
  // 1. Tombolnya jelas "Ya, Hapus" vs "Tidak, Batalkan" (bukan OK/
  //    Cancel yang ambigu), dan
  // 2. Tombol "Tidak, Batalkan" yang jadi PILIHAN DEFAULT (mendapat
  //    fokus begitu dialog terbuka) -- kalau operator tidak sengaja
  //    menekan Enter/Spasi (mis. jari masih di keyboard bekas mengetik
  //    sesuatu), yang ke-klik adalah BATAL, bukan HAPUS.
  // Mengembalikan Promise<boolean> (true = operator menekan "Ya, Hapus").
  // ------------------------------------------------------------
  function confirmDangerAction(title, message, confirmLabel) {
    return new Promise((resolve) => {
      const overlay = document.createElement("div");
      overlay.className = "simple-dialog-overlay";
      const box = document.createElement("div");
      box.className = "simple-dialog-box";
      const h = document.createElement("h3");
      h.textContent = title;
      box.appendChild(h);
      const p = document.createElement("p");
      p.className = "simple-dialog-hint";
      p.textContent = message;
      box.appendChild(p);
      const actions = document.createElement("div");
      actions.className = "simple-dialog-actions";
      const noBtn = document.createElement("button");
      noBtn.type = "button";
      noBtn.className = "chip-btn small";
      noBtn.textContent = "Tidak, Batalkan";
      const yesBtn = document.createElement("button");
      yesBtn.type = "button";
      yesBtn.className = "chip-btn small danger";
      yesBtn.textContent = confirmLabel || "Ya, Hapus";
      actions.appendChild(noBtn);
      actions.appendChild(yesBtn);
      box.appendChild(actions);
      overlay.appendChild(box);
      function cleanup(result) {
        overlay.remove();
        document.removeEventListener("keydown", onKeydown);
        resolve(result);
      }
      function onKeydown(e) {
        // SHORTCUT: Esc = batalkan kotak konfirmasi ini. TETAP (tidak bisa diganti di ⚙️).
        if (e.key === "Escape") cleanup(false);
        // SENGAJA Enter TIDAK dipetakan ke "Ya, Hapus" di sini -- fokus
        // sudah ada di tombol "Tidak, Batalkan" (lihat noBtn.focus() di
        // bawah), jadi Enter bawaan browser pada tombol yang fokus itu
        // sendiri yang menjalankan pembatalan -- tidak perlu ditangani
        // manual, dan tidak ada jalan Enter "meloncat" ke Hapus.
      }
      noBtn.addEventListener("click", () => cleanup(false));
      yesBtn.addEventListener("click", () => cleanup(true));
      overlay.addEventListener("click", (e) => { if (e.target === overlay) cleanup(false); });
      document.addEventListener("keydown", onKeydown);
      document.body.appendChild(overlay);
      // Default fokus ke "Tidak, Batalkan" -- lihat catatan panjang di atas.
      setTimeout(() => noBtn.focus(), 30);
    });
  }

  // Tombol "🗑️ Hapus Master" -- menghapus SELURUH kumpulan yang sedang
  // dipilih di dropdown (semua item di dalamnya sekaligus), BEDA dari
  // "🗑️ Hapus Item Ini" per baris (yang cuma hapus 1 item). Dipakai
  // kalau operator mau bersihkan/buang total 1 kumpulan (mis. sudah
  // lewat acaranya & tidak dipakai lagi).
  // book175 -- "🧹 Hapus Banyak": centang beberapa Kumpulan sekaligus lalu hapus (tidak bisa dibatalkan).
  function wireCollectionBulkDelete_() {
    const btn = el("psCollectionBulkDeleteBtn");
    if (!btn) return;
    btn.addEventListener("click", () => {
      if (typeof loadCollections !== "function" || typeof deleteCollection !== "function" || typeof showSimpleDialog !== "function") return;
      const username = typeof currentUser !== "undefined" ? currentUser : null;
      const collections = loadCollections(username);
      const ids = Object.keys(collections).sort((a, b) =>
        new Date(collections[b].updatedAt || collections[b].createdAt || 0) - new Date(collections[a].updatedAt || collections[a].createdAt || 0));
      if (!ids.length) { alert("Belum ada Kumpulan."); return; }
      const fmt = (d) => { try { return d ? new Date(d).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" }) : "-"; } catch (e) { return "-"; } };
      showSimpleDialog("🧹 Hapus Banyak Kumpulan", (box) => {
        const hint = document.createElement("p");
        hint.className = "simple-dialog-hint";
        hint.textContent = `Centang Kumpulan yang tidak dipakai lagi (${ids.length} Kumpulan). Yang dihapus hilang permanen beserta semua itemnya.`;
        box.appendChild(hint);
        const tools = document.createElement("div");
        tools.className = "ps-btn-row";
        const search = document.createElement("input");
        search.type = "text"; search.placeholder = "🔍 Cari nama..."; search.style.cssText = "flex:1; min-width:120px;";
        tools.appendChild(search);
        const mkBtn = (t, fn) => { const b = document.createElement("button"); b.type = "button"; b.className = "chip-btn small"; b.textContent = t; b.addEventListener("click", fn); tools.appendChild(b); return b; };
        box.appendChild(tools);
        const list = document.createElement("div");
        list.style.cssText = "max-height:320px; overflow:auto; border:1px solid rgba(128,128,128,.35); border-radius:8px; padding:4px 8px; margin-top:6px;";
        box.appendChild(list);
        const info = document.createElement("div");
        info.style.cssText = "margin-top:6px; font-weight:600;";
        box.appendChild(info);
        const checks = new Map();
        ids.forEach((id) => {
          const c = collections[id]; const n = (c.items || c.verseIds || []).length;
          const row = document.createElement("label");
          row.style.cssText = "display:flex; align-items:center; gap:8px; margin:4px 0; cursor:pointer;";
          const cb = document.createElement("input"); cb.type = "checkbox"; cb.addEventListener("change", upd);
          const t = document.createElement("span");
          t.textContent = `${c.name || "(tanpa nama)"} — ${n} item · ${fmt(c.updatedAt || c.createdAt)}`;
          row.appendChild(cb); row.appendChild(t); list.appendChild(row);
          checks.set(id, { cb, row, name: String(c.name || "").toLowerCase(), n });
        });
        function upd() { const k = ids.filter((id) => checks.get(id).cb.checked).length; info.textContent = k ? `${k} Kumpulan dipilih` : "Belum ada yang dipilih"; }
        function visible() { return ids.filter((id) => !checks.get(id).row.hidden); }
        search.addEventListener("input", () => { const q = search.value.trim().toLowerCase(); ids.forEach((id) => { const e = checks.get(id); e.row.hidden = !!q && !e.name.includes(q); }); });
        mkBtn("☑️ Semua", () => { visible().forEach((id) => { checks.get(id).cb.checked = true; }); upd(); });
        mkBtn("⬜ Kosongkan", () => { ids.forEach((id) => { checks.get(id).cb.checked = false; }); upd(); });
        mkBtn("📭 Yang kosong (0 item)", () => { visible().forEach((id) => { if (checks.get(id).n === 0) checks.get(id).cb.checked = true; }); upd(); });
        upd();
        return () => {
          const picked = ids.filter((id) => checks.get(id).cb.checked);
          if (!picked.length) { alert("Centang dulu Kumpulan yang mau dihapus."); return null; }
          return picked;
        };
      }, async (picked) => {
        const ok = await confirmDangerAction("Hapus " + picked.length + " Kumpulan?", `${picked.length} Kumpulan beserta SEMUA item di dalamnya akan dihapus permanen. Tindakan ini tidak bisa dibatalkan.`, "Ya, Hapus");
        if (!ok) return;
        picked.forEach((id) => deleteCollection(username, id));
        activePlaylist = null;
        renderCollectionSelect();
      }, "Hapus yang dicentang");
    });
  }

  function wireCollectionDeleteAllButton() {
    const btn = el("psCollectionDeleteAllBtn");
    const sel = el("psCollectionSelect");
    if (!btn || !sel) return;
    btn.addEventListener("click", async () => {
      if (!sel.value || typeof loadCollections !== "function" || typeof deleteCollection !== "function") {
        alert("Pilih dulu Kumpulan Ayat yang mau dihapus.");
        return;
      }
      const username = typeof currentUser !== "undefined" ? currentUser : null;
      const collections = loadCollections(username);
      const col = collections[sel.value];
      if (!col) return;
      const n = (col.items || col.verseIds || []).length;
      const ok = await confirmDangerAction(
        "Hapus Seluruh Kumpulan?",
        `Kumpulan "${col.name}" beserta SEMUA ${n} item/slide di dalamnya akan dihapus permanen. Tindakan ini tidak bisa dibatalkan.`,
        "Ya, Hapus Semua"
      );
      if (!ok) return;
      deleteCollection(username, sel.value);
      activePlaylist = null;
      renderCollectionSelect();
    });
  }

  // ------------------------------------------------------------
  // "Playlist aktif" -- dipakai BERSAMA oleh daftar Kumpulan Ayat (di
  // atas) & daftar slide Kidung (wireKidungTab() di bawah), supaya
  // panah kiri/kanan papan ketik ATAU clicker/stylus presentasi nirkabel
  // (yang meniru tombol panah, lihat catatan yang sama di
  // openCollectionFullscreen() js/app.js) selalu menggerakkan APA SAJA
  // yang TERAKHIR diklik operator -- dari item pertama yang ditampilkan
  // sampai yang terakhir, dan bisa kembali (mundur) dengan sempurna.
  // Item generik yang sama ({type, ...}) dipakai di kedua sumber ini,
  // jadi 1 mesin kirim (sendGenericItemLive) cukup untuk keduanya.
  // ------------------------------------------------------------
  let activePlaylist = null; // { items: [...item generik...], index, label }

  function setActivePlaylist(items, index, label) {
    activePlaylist = { items: items || [], index: index || 0, label: label || "" };
    highlightActivePlaylistRow();
    pushMonitorStatus_();
    // BARU (26 Sep 2026, permintaan operator "simpan jadi gambar, otomatis
    // ditulis sesuai nama kumpulan ayat") -- present.html tidak pernah tahu
    // nama Kumpulan Ayat/daftar yang sedang tayang (cuma menerima isi
    // slide-nya, bukan namanya) -- dikirim terpisah di sini SETIAP kali
    // daftar aktif berganti, disimpan present.html sbg nama BAWAAN utk
    // tombol "💾 Simpan Gambar" (lihat present.html: data.type==="meta" &
    // localInkSaveImage_ di bawah).
    rawPost({ type: "meta", collectionName: label || "" });
  }
  // BARU (10 Sep 2026, sesi ke-10, "Monitor 3 -- Monitor Pembicara") --
  // diambil jadi 1 fungsi terpisah supaya bisa dipanggil dari SEMUA
  // jalur perpindahan item aktif: setActivePlaylist() (klik baris
  // pertama kali/AI Presentation) MAUPUN playlistGoTo() (panah/clicker,
  // yang mengubah activePlaylist.index LANGSUNG tanpa lewat
  // setActivePlaylist() lagi -- lihat playlistGoTo() di bawah). `next`
  // sengaja null kalau item aktif adalah yang TERAKHIR di daftar -- itu
  // yang membuat monitor.html menampilkan layar hitam "END OF SLIDE".
  // DIPERBAIKI (10 Sep 2026, lanjutan, permintaan operator "apa bisa
  // dituliskan isinya... apalagi kalau selanjutnya adalah gambar") --
  // sebelumnya HANYA mengirim ref/judul (mis. "1 Tawarikh 16:34"), jadi
  // pembicara tidak tahu ISI ayat/syairnya tanpa membuka Alkitab sendiri
  // -- sekarang IKUT dikirim isi lengkapnya lewat genericItemBodyText()
  // (fungsi yang SAMA dipakai panel Kumpulan Ayat biasa, lihat
  // collectionItemBodyText() js/app.js) supaya konsisten. Untuk item
  // yang BUKAN teks (gambar/PDF/Canva/SoundCloud/peta/dst),
  // genericItemBodyText() sudah otomatis mengembalikan keterangan jenis
  // berkasnya (mis. "(berkas PDF/gambar -- tayangkan lewat Studio
  // Presentasi)") -- itu sendiri sudah cukup memberi tahu pembicara
  // "selanjutnya bukan teks, melainkan gambar/dst", tanpa perlu logic
  // baru terpisah.
  function pushMonitorStatus_() {
    if (typeof Presentation === "undefined" || !Presentation.postMonitorStatus || !activePlaylist) return;
    const cur = activePlaylist.items[activePlaylist.index];
    const nxt = activePlaylist.items[activePlaylist.index + 1];
    let curLabel = "", nxtLabel = null, curBody = "", nxtBody = "";
    try { curLabel = cur ? genericItemRefText(cur) : ""; } catch (e) {}
    try { nxtLabel = nxt ? genericItemRefText(nxt) : null; } catch (e) {}
    try { curBody = cur ? genericItemBodyText(cur) : ""; } catch (e) {}
    try { nxtBody = nxt ? genericItemBodyText(nxt) : ""; } catch (e) {}
    // Selalu ada label untuk slide berikutnya (label kosong dianggap "END OF SLIDE" oleh monitor).
    if (nxt) { nxtLabel = nxtLabel || "Slide berikutnya"; nxtBody = nxtBody || nxt.url || nxt.title || ""; }
    if (cur) curBody = curBody || cur.url || "";
    Presentation.postMonitorStatus(curLabel, nxtLabel, curBody, nxtBody, activePlaylist.index + 1, activePlaylist.items.length);
  }
  // Kirim berkala, supaya Monitor yang baru dibuka/dimuat ulang langsung terisi.
  setInterval(pushMonitorStatus_, 1500);

  function highlightActivePlaylistRow() {
    document.querySelectorAll("#psCollectionList .ps-verse-row.active, #psKidungSlideList .ps-verse-row.active")
      .forEach((r) => r.classList.remove("active"));
    if (!activePlaylist) return;
    const rowEl = document.querySelector(
      `#psCollectionList [data-playlist-idx="${activePlaylist.index}"], #psKidungSlideList [data-playlist-idx="${activePlaylist.index}"]`
    );
    if (rowEl) { rowEl.classList.add("active"); scrollRowIntoListView_(rowEl); }
    try { // 27 Nov 2026 -- chip favorit di atas ikut menandai slide aktif
      document.querySelectorAll("#psFavTopBar .ps-fav-chip").forEach((c) => c.classList.remove("active"));
      const favChips = document.querySelectorAll("#psFavTopBar .ps-fav-chip");
      const names = []; (activePlaylist.items || []).forEach((x, i) => { if (x && x.favName) names.push(i); });
      names.forEach((ix, k) => { if (ix === activePlaylist.index && favChips[k]) {
        favChips[k].classList.add("active");
        const tr = favChips[k].parentElement; // book218: carousel ikut membawa chip aktif ke tengah (tanpa menggulir halaman)
        if (tr && tr.classList.contains("ps-fav-track")) tr.scrollLeft = favChips[k].offsetLeft - (tr.clientWidth - favChips[k].offsetWidth) / 2;
      } });
    } catch (e) { /* tidak fatal */ }
  }
  // book179 (permintaan operator) -- baris yang sedang tayang di Layar 2 HARUS ikut terlihat di daftar Kumpulan Ayat Studio
  // (dulu daftar tetap di ayat 10 padahal tayangan sudah ayat 20 -- operator harus cari mouse & gulir). Gulir INSTAN
  // (bukan smooth: jendela Studio yang sedang di belakang Layar 2 menahan animasi) hanya pada pembungkus daftarnya,
  // bukan halaman. Sisakan ~1 baris di atas/bawah supaya baris berikutnya ikut kelihatan.
  function scrollRowIntoListView_(row) {
    try {
      for (let p = row.parentElement; p && p !== document.body && p !== document.documentElement; p = p.parentElement) {
        if (!/(auto|scroll)/.test(getComputedStyle(p).overflowY) || p.scrollHeight <= p.clientHeight + 2) continue;
        const pr = p.getBoundingClientRect(), rr = row.getBoundingClientRect();
        const pad = Math.min(rr.height + 8, pr.height / 3);
        if (rr.top < pr.top + pad) p.scrollTop += rr.top - (pr.top + pad);
        else if (rr.bottom > pr.bottom - pad) p.scrollTop += rr.bottom - (pr.bottom - pad);
        return;
      }
      // book181 -- tidak ada pembungkus yang menggulir (halaman/jendela yang menggulir): pakai gulir bawaan browser, instan.
      row.scrollIntoView({ block: "nearest", inline: "nearest" });
    } catch (e) { /* abaikan */ }
  }
  // book181 -- kembali dari Layar 2 (present.html) ke Studio: setelah jendela Studio aktif lagi, baris yang tayang
  // digulirkan ke area terlihat sekali lagi (gulir saat jendela di belakang bisa tidak dipakai browser).
  (function wireListFollowOnReturn_() {
    const again = () => { try { if (!document.hidden && typeof activePlaylist !== "undefined" && activePlaylist) highlightActivePlaylistRow(); } catch (e) { /* abaikan */ } };
    let klik_ = 0;
    document.addEventListener("pointerdown", () => { klik_ = Date.now(); }, true);
    const later_ = () => { const mulai = Date.now(); setTimeout(() => { if (klik_ < mulai - 300) again(); }, 300); };
    window.addEventListener("focus", later_);
    document.addEventListener("visibilitychange", later_);
  })();

  // Ambil ref/teks 1 item generik lewat fungsi yang SAMA dipakai panel
  // Kumpulan Ayat biasa (js/app.js: collectionItemRef/collectionItemBodyText)
  // -- supaya format tampilannya (termasuk kidung: nomor+judul, bait+koor)
  // selalu konsisten di mana pun item itu muncul, tidak perlu logic ganda.
  function genericItemRefText(it) {
    return typeof collectionItemRef === "function" ? collectionItemRef(it) : (it && it.type) || "";
  }
  function genericItemBodyText(it) {
    return typeof collectionItemBodyText === "function" ? collectionItemBodyText(it) : "";
  }

  // BARU (4 Sep 2026) -- susun baris kecil "Pengarang Birama (N Bait)" di
  // bawah judul kidung (mis. "Witness Lee B 4/4 (7 Bait)", meniru mockup
  // yang diminta operator) -- dipakai baik oleh pratinjau Studio
  // (renderStudioPreview) MAUPUN dikirim ke Layar 2 lewat sendKidungSlide()
  // di bawah (present.html menyusun ulang dari field pengarang/birama/
  // jumlahBait, tapi kita pakai fungsi yang SAMA di sini supaya
  // pratinjau selalu 1:1 sama persis). Bagian yang kosong (mis. birama
  // belum diisi di Sheet) otomatis dilewati, tidak ada spasi ganda aneh.
  function kidungSubLine(pengarang, birama, jumlahBait, titleText) {
    // book204 -- URUTAN BARU (permintaan operator): no - judul - BIRAMA - PENGARANG - jumlah bait.
    // Bagian "no - judul" sudah ada di payload.ref; fungsi ini menyusun sisanya (dipisah " - "), bagian kosong dilewati.
    const parts = [];
    if (birama && String(birama).trim()) parts.push(String(birama).trim());
    if (pengarang && String(pengarang).trim()) parts.push(String(pengarang).trim());
    if (Number(jumlahBait) > 0 && !/\bbait\b/i.test(String(titleText || ""))) parts.push(Number(jumlahBait) + " bait");
    return parts.join(" - ");
  }

  // PERBAIKAN (26 Sep 2026, laporan operator "kumpulan ayat sudah benar,
  // videonya bisa lebih dari 1, bisa 2-3 link YouTube, tapi 'Ulang: Semua'
  // tidak bisa berputar semua") -- AKAR MASALAH: setiap kali 1 item YouTube
  // dari Kumpulan Ayat dikirim ke Layar 2 (baik jenis "youtube_link" MAUPUN
  // "media" yang aslinya video YouTube dari Media Tersimpan), kode LAMA
  // SELALU mengirim {type:"youtube", embedUrl} TANPA `queue`/`queueIndex`
  // sama sekali -- present.html lalu menganggap ytQueue cuma berisi 1 video
  // (lihat `ytQueue = Array.isArray(data.queue) && data.queue.length ?
  // data.queue : [{embedUrl:data.embedUrl}]` di present.html), jadi syarat
  // "🔁 Ulang: Semua" untuk lanjut ke video berikutnya (ytQueue.length > 1)
  // TIDAK PERNAH terpenuhi -- padahal Kumpulan Ayat itu sendiri sudah benar
  // berisi 2-3 link YouTube. Fitur "▶️ Playlist Video" (tab terpisah, lihat
  // wireYtPlaylistTab() di bawah) TIDAK kena bug ini karena memang sudah
  // membangun `queue` sendiri dari daftar Sheet-nya.
  //
  // PERBAIKAN: kalau item yang mau dikirim ini bagian dari `activePlaylist`
  // (Kumpulan Ayat yang sedang tayang, lihat setActivePlaylist() di atas),
  // kumpulkan SEMUA item YouTube LAIN di kumpulan yang SAMA (baik
  // "youtube_link" maupun "media" bertipe YouTube) jadi 1 antrean `queue`,
  // URUTANNYA mengikuti urutan aslinya di Kumpulan Ayat -- supaya
  // present.html bisa otomatis lanjut ke video YouTube berikutnya di
  // kumpulan itu begitu video yang sedang tayang selesai & "Ulang: Semua"
  // aktif. Kalau cuma ada 0-1 video YouTube di kumpulan itu (atau item ini
  // tidak sedang bagian dari kumpulan aktif sama sekali, mis. dikirim
  // langsung dari Media Tersimpan), TIDAK ada `queue` dikirim sama sekali
  // -- perilaku LAMA (1 video saja) tetap apa adanya, tidak ada yang rusak.
  // `mediaItemsCache` (opsional): daftar Media Tersimpan yang SUDAH dimuat,
  // dioper dari sendMediaSlideFromCollection() supaya tidak perlu
  // loadMediaItems() dobel -- item "youtube_link" tidak butuh ini sama
  // sekali (embedUrl-nya sudah tersimpan langsung di item).
  function buildYoutubeQueueFromActivePlaylist_(currentIt, mediaItemsCache) {
    if (!activePlaylist || !Array.isArray(activePlaylist.items)) return null;
    if (activePlaylist.items.indexOf(currentIt) === -1) return null;
    const resolved = []; // [{embedUrl, title, __ref: item asli}]
    activePlaylist.items.forEach((x) => {
      if (!x) return;
      if (x.type === "youtube_link" && x.embedUrl) {
        resolved.push({ embedUrl: x.embedUrl, title: x.title || "", __ref: x });
      } else if (x.type === "media" && Array.isArray(mediaItemsCache)) {
        let m = mediaItemsCache.find((mm) => mm.id === x.mediaItemId);
        if (!m && x.mediaType === "youtube" && Array.isArray(x.ytEmbeds) && x.ytEmbeds.length) m = { type: "youtube", name: x.name || "", images: x.ytEmbeds }; // book261
        if (m && m.type === "youtube" && m.images && m.images.length) {
          const eu = m.images[Math.min(x.pageIndex || 0, m.images.length - 1)];
          resolved.push({ embedUrl: eu, title: m.name || "", __ref: x });
        }
      }
    });
    if (resolved.length < 2) return null; // cuma 1 (atau 0) video YouTube di kumpulan ini -- tidak perlu queue
    const queueIndex = resolved.findIndex((r) => r.__ref === currentIt);
    return {
      queue: resolved.map((r) => ({ embedUrl: r.embedUrl, title: r.title })),
      queueIndex: queueIndex === -1 ? 0 : queueIndex,
    };
  }

  // ------------------------------------------------------------
  // v57 (15 Okt 2026, permintaan operator) -- NOTES AYAT di Layar 2.
  // Kotak centang + pilihan bahasa notes (Indonesia / Inggris) ada di tab
  // Alkitab (#psQuickShowNotes, #psQuickNotesLang). Kalau aktif, tiap kali
  // ayat ditayangkan (Tampilkan, atau item ayat dari Kumpulan Ayat / panah),
  // notes ayat itu (kolom Note di Sheet, bahasa pilihan) ikut dikirim di
  // payload `notes` dan ditampilkan present.html di bawah ayat. Bahasa notes
  // BEBAS dari bahasa ayat. Indonesia: Recovery dulu, lalu TB; Inggris:
  // Recovery dulu, lalu ENG/KJV -- dipakai versi pertama yang punya notes.
  // Tidak aktif = payload persis seperti sebelumnya.
  // ------------------------------------------------------------
  const NOTES_PREF_KEY = "ps_layar2_notes_v1";

  // ------------------------------------------------------------------
  // book233 -- CATATAN KAKI SAJA dibagi 2 / 3 / 4 / 5 slide (permintaan operator: "catatan kaki terlalu banyak, bagi jadi 2-5 slide,
  // tetap tulis Matius 5:3 di atas catatan kaki di present.html"). Slide ayat + catatan (perilaku lama) TIDAK berubah.
  //   * Aktif hanya bila "Tampilkan Notes" + "Notes saja" dicentang DAN pilihan "bagi jadi" bukan "1 slide".
  //   * Tiap halaman = 1 slide di Layar 2: judul ayat di atas (mis. "Matius 5:3"), lalu "📝 Catatan 1/3" dan potongan catatan.
  //     Panah kiri/kanan (atau clicker) berjalan antar halaman (memakai daftar putar yang sama dengan Ulang/Langsung).
  //   * Pemotongan memakai batas paragraf/kalimat (tidak memotong di tengah kalimat bila bisa); "Otomatis" = ±520 karakter/slide, maks 5 slide.
  //   * Item halaman bisa disimpan ke Kumpulan Ayat: { type:"verse", verseId, notesPage:{ i, n, lang } } (isi dihitung ulang dari data Alkitab).
  // ------------------------------------------------------------------
  const NOTES_PAGE_CHARS = 520, NOTES_PAGES_MAX = 5, NOTES_TOTAL_MAX = 3200;
  function splitNotesText_(text, pages, maxPages) {
    text = String(text || "").trim();
    const total = text.length;
    let n = pages > 0 ? pages : Math.ceil(total / NOTES_PAGE_CHARS);
    n = Math.max(1, Math.min(maxPages > 0 ? maxPages : NOTES_PAGES_MAX, n));
    if (n === 1 || !total) return [text];
    const target = Math.ceil(total / n);
    const units = [];
    text.split(/\n+/).forEach((p) => {
      p = p.trim(); if (!p) return;
      if (p.length <= target * 1.2) { units.push(p); return; }
      p.split(/(?<=[.!?;:。！？])\s+/).forEach((sent) => {
        if (sent.length <= target * 1.2) { units.push(sent); return; }
        let cur = "";
        sent.split(/\s+/).forEach((w) => { if (cur && (cur + " " + w).length > target) { units.push(cur); cur = w; } else cur = cur ? cur + " " + w : w; });
        if (cur) units.push(cur);
      });
    });
    const out = []; let cur = "";
    units.forEach((u) => {
      const would = cur ? cur + "\n" + u : u;
      if (cur && would.length > target * 1.15 && out.length < n - 1) { out.push(cur); cur = u; } else cur = would;
    });
    if (cur) out.push(cur);
    while (out.length > n) { const last = out.pop(); out[out.length - 1] += "\n" + last; }
    return out;
  }
  // teks catatan lengkap 1 ayat (tanpa batas 800 huruf milik slide ayat+catatan; dibatasi NOTES_TOTAL_MAX) -> { ref, text } | null
  function fullNoteTextForVerse_(v, lang) {
    if (!v || typeof getChapterVerses !== "function") return null;
    const bn = v.bookNum != null ? v.bookNum : v.bookNumber;
    const codes = NOTES_LANG_CODES[lang === "eng" ? "eng" : "ind"];
    for (let k = 0; k < codes.length; k++) {
      const hit = (getChapterVerses(codes[k], bn, v.chapter) || []).find((x) => x.verse === v.verse && x.note && String(x.note).trim());
      if (!hit) continue;
      let text = noteHtmlToPlain_(hit.note);
      if (!text) continue;
      if (text.length > NOTES_TOTAL_MAX) text = text.slice(0, NOTES_TOTAL_MAX).replace(/\s+\S*$/, "") + " …";
      return { ref: `${hit.bookName || v.bookName || ""} ${v.chapter}:${v.verse}`.trim(), text };
    }
    return null;
  }
  // book240 -- CATATAN KAKI beberapa ayat yang DIGABUNG 1 slide (pilihan "Digabung jadi 1" di tab Alkitab > Notes saja).
  //   entries: [{ ref, text }] (1 per ayat yang punya catatan) -> array halaman; 1 halaman = [{ ref, text }, ...] (catatan beberapa ayat bisa
  //   berbagi 1 halaman; catatan 1 ayat yang panjang boleh berlanjut ke halaman berikut dengan nama ayat yang sama).
  //   pages: 0 = otomatis (maks NOTES_JOIN_PAGES_MAX), 1..5 = jumlah slide yang diminta.
  const NOTES_JOIN_PAGES_MAX = 12;
  function mergedNotesPages_(entries, pages) {
    entries = (entries || []).filter((e) => e && e.text);
    if (!entries.length) return [];
    const maxP = pages > 0 ? NOTES_PAGES_MAX : NOTES_JOIN_PAGES_MAX;
    if (entries.length === 1) return splitNotesText_(entries[0].text, pages, maxP).map((t) => [{ ref: entries[0].ref, text: t }]);
    const MK = "\u00a7\u00a7"; // penanda nama ayat di dalam teks gabungan (tanpa spasi supaya tidak terpecah)
    const combined = entries.map((e) => MK + String(e.ref).replace(/\s+/g, "_") + MK + "\n" + e.text).join("\n");
    const raw = splitNotesText_(combined, pages, maxP);
    const out = []; let lastRef = entries[0].ref;
    raw.forEach((pg) => {
      const list = []; let cur = null;
      String(pg).split("\n").forEach((ln) => {
        const m = /^\u00a7\u00a7(.+)\u00a7\u00a7$/.exec(ln.trim());
        if (m) { lastRef = m[1].replace(/_/g, " "); cur = null; return; }
        if (!ln.trim()) return;
        if (!cur) { cur = { ref: lastRef, lines: [] }; list.push(cur); }
        cur.lines.push(ln);
      });
      if (list.length) out.push(list.map((c) => ({ ref: c.ref, text: c.lines.join("\n") })));
    });
    return out.length ? out : [[{ ref: entries[0].ref, text: entries.map((e) => e.text).join("\n") }]];
  }
  // item catatan kaki -> daftar { ref, text } semua ayatnya yang punya catatan (1 ayat biasa, atau beberapa ayat bila it.verseIds)
  function noteEntriesForItem_(it, lang) {
    const ids = it && it.verseIds && it.verseIds.length ? it.verseIds : [it && it.verseId];
    const entries = [];
    ids.forEach((id) => {
      const v = typeof verseById !== "undefined" ? verseById[id] : null; if (!v) return;
      const nt = fullNoteTextForVerse_(v, lang); if (nt) entries.push(nt);
    });
    return entries;
  }
  // it.notesPage = { i, n, lang, join? } -> data halaman untuk dikirim ke Layar 2, atau null bila catatannya tidak ada
  //   Balikan: { ref, text, entries:[{ref,text}], page, pages, lang }  (text = gabungan entries, untuk pratinjau)
  function notesPageData_(it) {
    const np = it && it.notesPage; if (!np) return null;
    const lang = np.lang === "eng" ? "eng" : "ind";
    if (np.join || (it.verseIds && it.verseIds.length > 1)) {
      const entries = noteEntriesForItem_(it, lang); if (!entries.length) return null;
      const rq = np.r != null ? np.r : np.n; // r = jumlah slide yang DIMINTA saat dibuat (0 = otomatis); supaya pembagian ulang selalu sama
      const pages = mergedNotesPages_(entries, rq >= 1 && rq <= NOTES_PAGES_MAX ? rq : 0);
      if (!pages.length) return null;
      const idx = Math.max(0, Math.min(pages.length - 1, (np.i || 1) - 1));
      const pe = pages[idx];
      let ref = pe[0].ref;
      if (pe.length > 1) { try { ref = (typeof combineVerseGroupForSlide === "function" ? combineVerseGroupForSlide(it.verseIds).ref : "") || pe[0].ref; } catch (e) { ref = pe[0].ref; } }
      return { ref, text: pe.map((e) => (pe.length > 1 ? e.ref + ": " : "") + e.text).join("\n"), entries: pe, page: idx + 1, pages: pages.length, lang };
    }
    const v = typeof verseById !== "undefined" ? verseById[it.verseId] : null; if (!v) return null;
    const nt = fullNoteTextForVerse_(v, lang); if (!nt) return null;
    const pages = splitNotesText_(nt.text, np.n);
    const idx = Math.max(0, Math.min(pages.length - 1, (np.i || 1) - 1));
    return { ref: nt.ref, text: pages[idx], entries: [{ ref: nt.ref, text: pages[idx] }], page: idx + 1, pages: pages.length, lang };
  }
  try { window.PSNotesPages = { splitNotesText_, fullNoteTextForVerse_, notesPageData_, mergedNotesPages_ }; } catch (e) { /* abaikan */ } // book233 -- untuk uji/diagnosa
  const NOTES_LANG_CODES = { ind: ["rvind", "ind"], eng: ["rveng", "eng", "kjv"] };
  const NOTES_MAX_CHARS = 800; // batas per ayat supaya tidak membanjiri layar
  function notesPrefs_() {
    const on = el("psQuickShowNotes"), sel = el("psQuickNotesLang"), only = el("psQuickNotesOnly");
    return { on: !!(on && on.checked), lang: sel && sel.value === "eng" ? "eng" : "ind", only: !!(only && only.checked) };
  }
  function noteHtmlToPlain_(html) {
    if (!html) return "";
    const h = String(html).replace(/<br\s*\/?>/gi, "\n").replace(/<\/(p|div|li)>/gi, "\n");
    let t;
    try { t = new DOMParser().parseFromString(h, "text/html").body.textContent || ""; }
    catch (e) { t = h.replace(/<[^>]*>/g, ""); }
    return t.replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
  }
  // verses: [{ bookNum|bookNumber, chapter, verse, bookName }]
  // Balikan: {} (nonaktif / tidak ada notes) atau { notes:[{ref,text}], notesLang }
  function buildVerseNotesExtra_(verses, saved) {
    const pf = saved || notesPrefs_();
    if (!pf.on || typeof getChapterVerses !== "function") return {};
    const seen = {}, notes = [];
    (verses || []).forEach((v) => {
      if (!v) return;
      const bn = v.bookNum != null ? v.bookNum : v.bookNumber;
      const key = bn + ":" + v.chapter + ":" + v.verse;
      if (seen[key]) return;
      seen[key] = 1;
      for (const code of NOTES_LANG_CODES[pf.lang]) {
        const hit = (getChapterVerses(code, bn, v.chapter) || []).find((x) => x.verse === v.verse && x.note && String(x.note).trim());
        if (!hit) continue;
        let text = noteHtmlToPlain_(hit.note);
        if (!text) continue;
        if (text.length > NOTES_MAX_CHARS) text = text.slice(0, NOTES_MAX_CHARS).replace(/\s+\S*$/, "") + " …";
        notes.push({ ref: `${hit.bookName || v.bookName || ""} ${v.chapter}:${v.verse}`.trim(), text });
        break;
      }
    });
    return notes.length ? (pf.only ? { notes, notesLang: pf.lang, notesOnly: true } : { notes, notesLang: pf.lang }) : {};
  }
  // BARU (17 Okt 2026, book169, permintaan operator) -- mode "Nempel per karakter" untuk Mandarin + Pinyin
  // di slide ayat (Layar 2 & pratinjau). Pilihan di #psQuickRubyMode (diingat di perangkat ini).
  // Hanya bekerja kalau Mandarin (MDR / MDR-S) DAN pinyin pasangannya sama-sama ada di slide;
  // bahasa lain (IND, ENG, dst) tidak berubah sama sekali.
  function rubyModeOn_() {
    const sel = el("psQuickRubyMode");
    return !!(sel && sel.value === "nempel");
  }
  function rubyTexts_(texts, force) {
    if (!(force === undefined ? rubyModeOn_() : force) || typeof PinyinRuby === "undefined") return texts;
    return PinyinRuby.mergeTexts(texts);
  }
  function rubyGroups_(groups, force) {
    if (!(force === undefined ? rubyModeOn_() : force) || typeof PinyinRuby === "undefined") return groups;
    return PinyinRuby.mergeGroups(groups);
  }
  function versesFromIds_(ids) {
    if (typeof verseById === "undefined") return [];
    return (ids || []).map((id) => verseById[id]).filter(Boolean);
  }

  // ------------------------------------------------------------
  // BARU (book190, permintaan operator) -- item 🎬 Video Lokal di Kumpulan Ayat.
  // Alur: (1) masuk ke slide ini (klik baris / panah dari slide sebelumnya) -> video HANYA TAMPIL (bingkai pertama,
  // belum main) di Layar 2; (2) panah kanan/next -> video DIPUTAR penuh layar; (3) panah kanan/next lagi (video masih
  // jalan atau sudah selesai) -> pindah ke slide berikutnya (showMain() di present.html otomatis menghentikan video).
  // Pola SAMA dengan "klik panah ke-2 baru main" untuk audio latar (BG.pendingArrow) -- tapi terpisah (LVQ).
  // Item hanya menyimpan NAMA berkas; berkasnya dicari lagi lewat window.__psLocalVideo.getFile() (diisi wireLocalVideoTab()).
  // ------------------------------------------------------------
  const LVQ = { pending: null, token: 0 };
  // book258 -- slide 🔗 YouTube (item "youtube_link") di Kumpulan Ayat: pola SAMA dengan LVQ di atas.
  //   Next ke-1 = slide YouTube tampil di AWAL (diam)  ·  Next ke-2 = videonya DIPUTAR (tidak pindah slide)  ·  Next ke-3 = slide berikutnya.
  //   (Kalau operator sudah menekan ▶ Play sendiri, Next langsung pindah slide -- tidak menjeda video.)
  const YTP = { pending: null };
  async function sendLocalVideoSlide_(it) {
    const my = LVQ.token;
    const api = window.__psLocalVideo;
    const file = api && api.getFile ? await api.getFile(it.name) : null;
    if (LVQ.token !== my) return; // sudah pindah slide selagi mencari berkas
    if (!file) {
      alert(`Video "${it.name}" tidak ditemukan.\n\nBuka tab "🎬 Video Lokal" di kolom tengah lalu "📂 Hubungkan Folder Video" (folder tempat video ini berada) atau "➕ Pilih File Video", kemudian tayangkan slide ini lagi.`);
      return;
    }
    rawPost({ type: "localvideo", action: "play", blob: file, name: it.name, autoplay: false });
    renderStudioPreview({ type: "localvideo", name: it.name });
    if (api.setNowPlaying) api.setNowPlaying(it.name);
    LVQ.pending = { it };
  }

  // Kirim 1 item generik ke Layar 2 SEKARANG JUGA (live langsung, TIDAK
  // lewat antrean "Berikutnya" -- lihat stageOrSend() di atas, yang
  // TETAP dipakai apa adanya oleh Ayat Cepat/File/YouTube, tidak
  // disentuh). Dipakai baik oleh klik daftar (mouse) maupun panah/
  // clicker (wirePlaylistKeyNav()) supaya klik pertama & navigasi
  // sesudahnya selalu terasa 1 alur yang sama, bukan 2 perilaku beda.
  // BARU (23 Nov 2026) -- kirim ke Layar 2 (present.html) daftar tombol tautan untuk slide `it`
  // (kosong = sembunyikan bilah tombol). Hanya slide yang termasuk daftar aktif (Kumpulan Ayat) yang punya tombol.
  function pushItemLinks_(it) {
    let links = [];
    try {
      if (activePlaylist && Array.isArray(activePlaylist.items)) {
        const idx = activePlaylist.items.indexOf(it);
        if (idx >= 0) {
          const user = typeof currentUser !== "undefined" ? currentUser : "";
          const colObj = Object.values(loadCollections(user) || {}).find((c) => c && c.name === activePlaylist.label);
          links = resolveItemLinks(activePlaylist.items, idx, !!colObj && !colObj.favHide).map((l) => ({ label: l.label, name: l.name, no: l.no, cur: !!l.cur, cat: l.cat || "", ord: l.ord || 0 })); // book221: cat (kategori) + ord (nomor urut favorit)
        }
      }
    } catch (e) { links = []; }
    rawPost({ type: "links", links });
  }
  // Setelah nama favorit / tautan diubah: daftar aktif (yang sedang tayang) ikut memakai data terbaru
  // dan tombol di Layar 2 langsung diperbarui, tanpa perlu tayang ulang slidenya.
  function resyncActivePlaylistAfterFavEdit_(username, colId) {
    try {
      const col = (loadCollections(username) || {})[colId];
      if (!col || !activePlaylist || activePlaylist.label !== col.name) return;
      activePlaylist.items = col.items;
      const cur = activePlaylist.items[activePlaylist.index];
      if (cur) pushItemLinks_(cur);
    } catch (e) { /* tidak fatal */ }
  }
  // Ketukan tombol tautan di Layar 2 -> pindah ke slide favorit yang dituju.
  function gotoFavorite_(name) {
    if (!activePlaylist) return;
    const ti = findFavIndex(activePlaylist.items, name);
    if (ti < 0) return;
    window.__psNavDir = { dir: ti >= activePlaylist.index ? "next" : "prev", t: Date.now() };
    playlistGoTo(ti);
  }

  function sendGenericItemLive(it) {
    setTimeout(() => pushItemLinks_(it), 80); // BARU (23 Nov 2026) -- tombol tautan di Layar 2
    if (!it || typeof Presentation === "undefined") return;
    if (window.__annOvFromCollection && !(it.type === "announcement")) { window.__annOvFromCollection = false; rawPost({ type: "annoverlay", show: false }); } // book198: pita dari kumpulan ditutup saat pindah ke slide lain
    YTP.pending = null; // book258 -- pindah slide membatalkan "YouTube menunggu Next"
    LVQ.token++; LVQ.pending = null; // book190 -- pindah slide membatalkan video lokal yang sedang "menunggu panah"
    // BARU (18 Sep 2026, permintaan operator "checklist mainkan lagu
    // otomatis begitu masuk slide, entah mp3 unggahan/mp4/YouTube")
    // -- dipanggil di sini (BUKAN dobel di playlistGoTo() + tiap klik
    // baris terpisah) karena sendGenericItemLive() ADALAH satu-satunya
    // funnel yang dilewati SEMUA jalur "item ini baru jadi slide aktif"
    // (klik baris pertama kali, playlistGoTo() lewat panah/PageUp-Down/
    // stylus presentasi, tombol "▶️ Tayangkan" kidung, dst -- lihat
    // catatan "1 mesin kirim ... cukup untuk keduanya" di atas). Kalau
    // item ini TIDAK punya bgAudio.autoplay tercentang, fungsi di bawah
    // langsung berhenti tanpa efek apa pun -- perilaku LAMA (audio latar
    // manual lewat tombol 🎧/▶ Play) sama sekali tidak berubah.
    autoplayBgAudioIfEnabled_(it);
    if (it.type === "verse" && it.textOverride && Presentation.sendVerseCombined) {
      // BARU (22 Nov 2026) -- teks ayat yang sudah diedit di Kumpulan Ayat (✏️ Edit) ditayangkan apa adanya.
      const ref = genericItemRefText(it);
      Presentation.sendVerseCombined(ref, it.textOverride, {});
      renderStudioPreview({ type: "verse", ref, texts: [{ label: "", text: it.textOverride }] });
      clearMonitorVideo_();
    } else if (it.type === "verse" && it.notesPage && notesPageData_(it)) {
      // book233 -- 1 halaman CATATAN KAKI saja: nama ayat di atas (mis. "Matius 5:3"), lalu "📝 Catatan 1/3" + potongan catatan.
      const d = notesPageData_(it);
      const payload = { type: "verse", ref: d.ref, text: "", notes: d.entries.map((e) => ({ ref: e.ref, text: e.text })), notesLang: d.lang, notesOnly: true, notesPage: d.page, notesPages: d.pages };
      if (Presentation.postRaw) Presentation.postRaw(payload);
      renderStudioPreview({ type: "verse", ref: d.ref, texts: [{ label: "📝 " + d.page + "/" + d.pages, text: d.text }] });
      clearMonitorVideo_();
    } else if (it.type === "verse" && typeof resolveMultiLangVerseItem_ === "function" && resolveMultiLangVerseItem_(it)) {
      // BARU (v56) -- item ayat MULTI-BAHASA dari "➕ Daftar": 1 ayat = semua
      // bahasa bertumpuk (sama seperti "Tampilkan" 1 ayat); >1 ayat = tiap ayat
      // berpasangan dengan terjemahannya (groups, sama seperti slide gabungan v54).
      const ml = resolveMultiLangVerseItem_(it);
      let payload;
      // book169: item tersimpan membawa pilihan Nempel-nya (it.ruby); item lama (tanpa it.ruby) mengikuti pilihan saat ini.
      const rubyForce = it.ruby === true ? true : (it.ruby === false ? false : undefined);
      if (ml.groups.length === 1) {
        payload = { type: "verse", ref: ml.ref, texts: rubyTexts_(ml.groups[0].texts.map((t) => ({ code: t.code, label: t.label, text: t.text })), rubyForce) };
      } else {
        payload = { type: "verse", ref: ml.ref, texts: ml.flatTexts, groups: rubyGroups_(ml.groups, rubyForce) };
      }
      Object.assign(payload, buildVerseNotesExtra_(versesFromIds_(it.verseIds && it.verseIds.length ? it.verseIds : [it.verseId]), it.notesPref || { on: false })); // v57
      if (Presentation.postRaw) Presentation.postRaw(payload);
      renderStudioPreview(payload);
      clearMonitorVideo_();
    } else if (it.type === "verse") {
      // BARU (18 Sep 2026, permintaan operator "gabung beberapa ayat jadi
      // 1 slide") -- it.verseIds (>1 id) = beberapa ayat digabung 1 slide,
      // lihat combineVerseGroupForSlide() (js/app.js) & UI pemilihnya
      // (psQuickGroupSelect, wireQuickVerse() di bawah). Ayat tunggal
      // (verseIds kosong/1, format LAMA) tetap lewat Presentation.sendVerse()
      // apa adanya -- tidak ada yang berubah untuk kumpulan ayat lama.
      if (it.verseIds && it.verseIds.length > 1 && typeof combineVerseGroupForSlide === "function") {
        const combined = combineVerseGroupForSlide(it.verseIds);
        if (Presentation.sendVerseCombined) Presentation.sendVerseCombined(combined.ref, combined.text, buildVerseNotesExtra_(versesFromIds_(it.verseIds), it.notesPref || { on: false })); // v57: + notes
        renderStudioPreview({ type: "verse", ref: combined.ref, texts: [{ label: "", text: combined.text }] });
        clearMonitorVideo_();
      } else {
        const v = typeof verseById !== "undefined" ? verseById[it.verseId] : null;
        if (v) Presentation.sendVerse(v, v.bookName, buildVerseNotesExtra_([v], it.notesPref || { on: false })); // v57: + notes
        renderStudioPreview({ type: "verse", ref: genericItemRefText(it), texts: [{ label: "", text: v ? (typeof verseDisplayText === "function" ? verseDisplayText(v) : v.text) : "" }] });
        clearMonitorVideo_(); // ayat bukan video -- sembunyikan area video Monitor 3
      }
    } else if (it.type === "text") {
      Presentation.sendFreeText(it.text || "");
      renderStudioPreview({ type: "text", text: it.text || "" });
      clearMonitorVideo_();
    } else if (it.type === "announcement") {
      const txt = (it.title ? it.title + "\n\n" : "") + (it.text || "");
      const ovp = window.__psAnnOv ? window.__psAnnOv.read() : { mode: "replace" };
      if (ovp.mode !== "replace") { // book198: pengumuman dari Kumpulan Ayat juga bisa tampil sebagai pita (tumpuk / sisakan ruang)
        rawPost({ type: "annoverlay", show: true, text: txt, pos: ovp.pos, mode: ovp.mode, bg: ovp.bg, alpha: ovp.alpha, color: ovp.color, maxH: ovp.maxH, align: "center" });
        window.__annOvFromCollection = true;
        return;
      }
      Presentation.sendFreeText(txt);
      renderStudioPreview({ type: "text", text: txt });
      clearMonitorVideo_();
    } else if (it.type === "kidung") {
      sendKidungSlide(it);
    } else if (it.type === "media") {
      sendMediaSlideFromCollection(it);
    } else if (it.type === "canva") {
      sendCanvaSlide(it);
    } else if (it.type === "soundcloud") {
      sendSoundCloudSlide(it);
    } else if (it.type === "mp3") {
      sendMp3Slide(it);
    } else if (it.type === "localvideo") {
      sendLocalVideoSlide_(it); // book190
    } else if (it.type === "youtube_link") {
      // BARU (5 Sep 2026) -- item YouTube portabel yang ditambahkan dari
      // panel Kumpulan Ayat biasa/HP (addYoutubeLinkToCollection(),
      // js/collections.js) -- `embedUrl` sudah tersimpan langsung di
      // item, tinggal kirim persis seperti video YouTube lain (pola sama
      // dengan cabang it.type==="media" untuk youtube di
      // sendMediaSlideFromCollection(), cuma tanpa perlu lookup Media
      // Tersimpan sama sekali).
      {
        const payload = { type: "youtube", embedUrl: it.embedUrl };
        // PERBAIKAN (26 Sep 2026) -- lihat catatan panjang
        // buildYoutubeQueueFromActivePlaylist_() di atas untuk kenapa ini
        // ditambahkan (perbaikan "Ulang: Semua" utk >1 link YouTube).
        const q = buildYoutubeQueueFromActivePlaylist_(it, null);
        if (q) { payload.queue = q.queue; payload.queueIndex = q.queueIndex; }
        rawPost(payload);
        if (activePlaylist && activePlaylist.items && activePlaylist.items.indexOf(it) !== -1) YTP.pending = it; // book258: Next berikutnya = PUTAR videonya
      }
      renderStudioPreview({ type: "youtube", embedUrl: it.embedUrl });
    } else if (it.type === "modescreen") {
      // BARU (9 Sep 2026) -- item "🖥️ Mode Layar" (Welcome/Next Up)
      // yang diselipkan ke Kumpulan Ayat, mis. sebelum sesi ke-2,
      // operator taruh "Next Up" di antara ayat-ayat. Payload item
      // SUDAH persis bentuk yang dipahami showModeScreen() di
      // present.html -- lihat addModeScreenToCollection() (js/collections.js).
      rawPost({ type: "modescreen", kind: it.kind, title: it.title, subtitle: it.subtitle, bullets: it.bullets, nextLabel: it.nextLabel || "", endAt: it.endAt || null });
      renderStudioPreview({ type: "modescreen", kind: it.kind, title: it.title });
    } else if (it.type === "map") {
      // BARU (9 Sep 2026) -- item "🗺️ Peta" yang diselipkan ke
      // Kumpulan Ayat -- menyimpan REFERENSI ke peta (mapId), gambar &
      // pin-nya diambil dari Map Library (localStorage, lihat
      // wireMapTab()) saat ditayangkan, pola sama seperti item "media"
      // di atas (referensi, bukan salinan).
      const map = (typeof getStoredMapById === "function") ? getStoredMapById(it.mapId) : null;
      if (map && map.imageDataUrl) {
        const pins = (typeof visibleMapPins_ === "function") ? visibleMapPins_(map) : (map.pins || []);
        const categoryCounts = {};
        pins.forEach((p) => { if (p.category) categoryCounts[p.category] = (categoryCounts[p.category] || 0) + 1; });
        rawPost({ type: "map", action: "show", imageUrl: effectiveMapImage_(map), pinStyle: map.pinStyle || "flat", pins, categoryCounts, nationalPopulation: map.nationalPopulation || null });
        map.everShown = true; // lihat catatan panjang di listener psMapPinStyleSelect di atas
        renderStudioPreview({ type: "map" });
      }
    }
  }

  // BARU (4 Sep 2026) -- kirim item Canva/SoundCloud dari Kumpulan Ayat
  // ke Layar 2 SEKARANG JUGA, pola sama seperti sendKidungSlide() di
  // bawah (rawPost langsung, karena "canva"/"soundcloud" BUKAN tipe
  // overlay -- lihat OVERLAY_TYPES di js/presentation.js -- jadi
  // Presentation.postRaw() otomatis membuka Layar 2 kalau belum
  // terbuka & menyimpannya sebagai `lastPayload`).
  function sendCanvaSlide(it) {
    if (!it || !it.embedUrl) return;
    rawPost({ type: "canva", embedUrl: it.embedUrl });
    renderStudioPreview({ type: "canva", embedUrl: it.embedUrl, title: it.title });
  }
  function sendSoundCloudSlide(it) {
    if (!it || !it.trackUrl) return;
    rawPost({ type: "soundcloud", trackUrl: it.trackUrl });
    renderStudioPreview({ type: "soundcloud", trackUrl: it.trackUrl, title: it.title });
  }
  // BARU (18 Sep 2026) -- kirim item MP3/Audio (link langsung atau Google
  // Drive, lihat catatan panjang di wireLinkTab() -> bagian MP3) dari
  // Kumpulan Ayat ke Layar 2, pola sama persis dengan sendSoundCloudSlide()
  // di atas.
  function sendMp3Slide(it) {
    if (!it || !it.audioUrl) return;
    rawPost({ type: "mp3", audioUrl: it.audioUrl });
    renderStudioPreview({ type: "mp3", audioUrl: it.audioUrl, title: it.title });
  }

  // BARU (27 Agu 2026) -- lihat addMediaToCollection() (js/collections.js)
  // untuk alasan kenapa item "media" cuma simpan REFERENSI (mediaItemId +
  // pageIndex), bukan salinan gambarnya -- jadi di sinilah, saat mau
  // ditayangkan, gambar aslinya baru diambil dari Media Tersimpan
  // (loadMediaItems(), IndexedDB). ASYNC (beda dari cabang lain di
  // sendGenericItemLive yang semuanya sinkron) -- tidak masalah, semua
  // pemanggil (klik baris, playlistGoTo/panah-clicker) tidak menunggu
  // nilai baliknya sama sekali.
  async function sendMediaSlideFromCollection(it) {
    if (typeof loadMediaItems !== "function" || typeof Presentation === "undefined") return;
    const username = typeof currentUser !== "undefined" ? currentUser : null;
    const items = await loadMediaItems(username);
    let found = items.find((m) => m.id === it.mediaItemId);
    // book261 -- kumpulan DIBAGIKAN dari akun lain: video YouTube-nya ikut di dalam item (ytEmbeds), tidak perlu ada di Media Tersimpan penerima.
    if ((!found || !found.images || !found.images.length) && it.mediaType === "youtube" && Array.isArray(it.ytEmbeds) && it.ytEmbeds.length) {
      found = { id: it.mediaItemId, type: "youtube", name: it.name || "", images: it.ytEmbeds };
    }
    if (!found || !found.images || !found.images.length) {
      alert(`"${it.name || "Berkas ini"}" sudah tidak ada lagi di Media Tersimpan (mungkin terhapus) -- tidak bisa ditayangkan. Hapus item ini dari Kumpulan Ayat lalu tambahkan ulang dari Media Tersimpan yang masih ada.`);
      return;
    }
    const url = found.images[Math.min(it.pageIndex || 0, found.images.length - 1)];
    // PERBAIKAN (28 Agu 2026) -- sebelum ini SELALU dikirim sebagai
    // {type:"slide", imageUrl}, padahal untuk item Media Tersimpan
    // bertipe "youtube" isi `images` adalah embed-URL video, BUKAN URL
    // gambar -- akibatnya video YouTube yang ditambahkan ke Kumpulan
    // Ayat (lihat addMediaToCollection(), sekarang juga bisa dipakai
    // untuk video lewat tombol "➕ Daftar" di Media Tersimpan &
    // Playlist Video) gagal tayang (Layar 2 mencoba menampilkannya
    // sebagai <img>). Sekarang dicek dulu jenis aslinya.
    if (found.type === "youtube") {
      const payload = { type: "youtube", embedUrl: url };
      // PERBAIKAN (26 Sep 2026) -- lihat catatan panjang
      // buildYoutubeQueueFromActivePlaylist_() di atas (perbaikan
      // "Ulang: Semua" utk >1 link YouTube dalam 1 Kumpulan Ayat) --
      // `items` di sini SUDAH dimuat sekali di atas (loadMediaItems()),
      // dioper apa adanya supaya item "media" LAIN di kumpulan yang sama
      // ikut terdeteksi tanpa perlu memuat ulang Media Tersimpan lagi.
      const q = buildYoutubeQueueFromActivePlaylist_(it, items);
      if (q) { payload.queue = q.queue; payload.queueIndex = q.queueIndex; }
      rawPost(payload);
      renderStudioPreview({ type: "youtube", embedUrl: url });
    } else {
      rawPost({ type: "slide", imageUrl: url });
      renderStudioPreview({ type: "slide", imageUrl: url });
    }
  }

  function sendKidungSlide(it) {
    if (typeof Presentation === "undefined" || !Presentation.sendKidung) return;
    // BARU (4 Sep 2026) -- pengarang/birama/jumlahBait diteruskan apa
    // adanya (kosong kalau memang tidak ada di item, mis. item lama dari
    // Kumpulan Ayat yang disimpan sebelum kolom ini ada) -- present.html
    // sendiri yang menyusun baris kecilnya & melewati bagian yang kosong.
    const payload = {
      ref: genericItemRefText(it), bait: it.bait || [], koorTeks: it.koorTeks || null,
      pengarang: it.pengarang || "", birama: it.birama || "", jumlahBait: it.jumlahBait || 0,
      koorMid: !!it.koorMid, // BARU (13 Sep 2026) -- lihat catatan "Koor di tengah" di atas
    };
    Presentation.sendKidung(payload);
    // BARU (18 Sep 2026 v3) -- `it.bgAudio` (lihat addKidungToCollection(),
    // js/collections.js) diteruskan ke renderStudioPreview() SEKEDAR
    // supaya kotak "Tayang" tahu perlu menampilkan tombol "🎧 Audio
    // Latar" atau tidak -- TIDAK otomatis diputar (operator yang tekan
    // sendiri kalau memang perlu, lihat renderStudioPreview()).
    renderStudioPreview(Object.assign({ type: "kidung", bgAudio: it.bgAudio || null }, payload));
    clearMonitorVideo_(); // kidung bukan video -- sembunyikan area video Monitor 3
  }

  function playlistGoTo(idx) {
    if (!activePlaylist) return;
    const items = activePlaylist.items;
    if (idx < 0 || idx >= items.length) return;
    activePlaylist.index = idx;
    sendGenericItemLive(items[idx]);
    highlightActivePlaylistRow();
    pushMonitorStatus_(); // BARU (10 Sep 2026, sesi ke-10) -- lihat catatan di pushMonitorStatus_()
  }
  // DIUBAH (18 Sep 2026 v6, permintaan operator "klik panah ke 2 baru
  // main YouTube") -- kalau slide aktif SEKARANG sedang menunggu
  // konfirmasi (pendingBgArrowStart_ terisi, lihat handleBgForActiveItem_()
  // di atas), klik panah MAJU ini SENGAJA "diserap" sebagai tombol mulai
  // audio latar-nya SAJA -- TIDAK berpindah slide sama sekali. Klik
  // panah maju BERIKUTNYA (sesudah audio mulai) baru sungguh pindah ke
  // slide berikutnya seperti biasa. Panah MUNDUR (playlistPrev) TIDAK
  // ikut menyerap klik seperti ini -- mundur selalu langsung pindah
  // slide, status "menunggu" otomatis batal (lihat reset di
  // handleBgForActiveItem_(), dipanggil dari dalam playlistGoTo()).
  function playlistNext() {
    if (!activePlaylist) return;
    if (BG.pendingArrow) { startBgForItem_(BG.pendingArrow.it); return; }
    // BARU (book190) -- slide 🎬 Video Lokal yang baru "tampil" (bingkai pertama, belum main): panah/next BERIKUTNYA
    // memutar videonya (layar penuh di Layar 2) dan TIDAK pindah slide. Panah/next sesudah itu baru pindah ke slide berikutnya.
    if (LVQ.pending) {
      LVQ.pending = null;
      rawPost({ type: "localvideo_control", action: "play" });
      return;
    }
    // book258 -- slide YouTube yang baru tampil (belum diputar): Next memutarnya, TIDAK pindah slide. Next sesudahnya baru pindah.
    if (YTP.pending) {
      YTP.pending = null;
      const pb = el("psYtPlayPauseBtn");
      if (pb && /Play/i.test(pb.textContent || "") && !pb.disabled) { pb.click(); return; }
      // tombolnya sudah "Jeda" (video sudah main) atau tidak tersedia -> lanjut pindah slide seperti biasa
    }
    window.__psNavDir = { dir: "next", t: Date.now() }; // BARU (book187) -- arah animasi pindah slide
    playlistGoTo(activePlaylist.index + 1);
  }
  function playlistPrev() { if (activePlaylist) { window.__psNavDir = { dir: "prev", t: Date.now() }; playlistGoTo(activePlaylist.index - 1); } }

  // Panah kiri/kanan papan ketik (dan Page Up/Down -- sebagian
  // clicker/stylus presentasi meniru tombol ini alih-alih panah, sama
  // seperti catatan di openCollectionFullscreen() js/app.js) HANYA aktif
  // selagi Studio terbuka & sudah ada playlist aktif, dan TIDAK dipakai
  // saat fokus sedang di kotak isian (select/input/textarea) supaya
  // tidak mengganggu pemakaian normal kotak itu.
  // DIUBAH (18 Sep 2026, permintaan operator "2 tombol mudah, seperti
  // stylus pen, panah atas, panah bawah") -- ArrowUp/ArrowDown ditambah
  // sebagai ALIAS panah kanan/kiri (bukan pengganti) -- beberapa stylus
  // pen/clicker presentasi meniru panah ATAS/BAWAH alih-alih KIRI/KANAN
  // untuk maju/mundur slide, jadi keduanya sekarang bekerja sama persis:
  // ArrowDown/ArrowRight/PageDown = maju 1 slide, ArrowUp/ArrowLeft/
  // PageUp = mundur 1 slide. Kalau item yang DITUJU (maju) punya
  // bgAudio.autoplay tercentang, audionya otomatis ikut main -- lihat
  // autoplayBgAudioIfEnabled_() (dipanggil dari dalam sendGenericItemLive(),
  // yang dipanggil playlistGoTo() di bawah).
  function wirePlaylistKeyNav() {
    // book258 -- kalau pemutar (iframe) YouTube/Canva di Studio sempat diklik, fokus keyboard "terkurung" di dalam iframe dan panah/PageDown/stylus
    // TIDAK sampai ke halaman (itulah "Next tidak mau jalan"). Begitu fokus masuk iframe, langsung dikembalikan ke halaman Studio.
    window.addEventListener("blur", () => {
      setTimeout(() => {
        const a = document.activeElement;
        if (a && a.tagName === "IFRAME" && !a.closest("#psModal, .ps-modal") && !a.matches('iframe[src^="sppn/"]')) { try { a.blur(); window.focus(); } catch (x) { /* abaikan */ } }
      }, 0);
    });
    document.addEventListener("keydown", (e) => {
      if (!activePlaylist) return;
      const studio = el("presentStudio");
      if (!studio || studio.hidden) return;
      const tag = (document.activeElement && document.activeElement.tagName) || "";
      if (tag === "SELECT" || tag === "INPUT" || tag === "TEXTAREA") return;
      // SHORTCUT: → / ↓ / PageDown = SLIDE BERIKUTNYA (Kumpulan Ayat/playlist); ← / ↑ / PageUp = SLIDE SEBELUMNYA (juga dipakai clicker presentasi).
      // SHORTCUT-GANTI: ubah di DUA tempat -- (1) angka/huruf di baris kode di bawah ini, (2) `def`/`legacy` entri id "next / prev" di js/shortcuts.js (cari: SHORTCUT-DAFTAR). Cara mudah tanpa menyentuh kode: tombol ⚙️ di bar atas Studio.  (↓ PageDown ↑ PageUp adalah alias tetap, tidak ada di ⚙️).
      if (e.key === "ArrowRight" || e.key === "ArrowDown" || e.key === "PageDown") { e.preventDefault(); playlistNext(); }
      else if (e.key === "ArrowLeft" || e.key === "ArrowUp" || e.key === "PageUp") { e.preventDefault(); playlistPrev(); }
    });
  }

  // ------------------------------------------------------------
  // Tab "🎵 Kidung / Hymn" (tengah) -- tersambung ke sumber data Kidung
  // yang SAMA dengan menu Kidung biasa (js/kidung.js: getKidungBooksOrdered/
  // getKidungList/openKidungByKeypad/splitKidungIntoSlides). Operator
  // cari nomor/judul, pilih mode pemecah slide, lalu per-slide bisa
  // "▶️ Tayangkan" (langsung live + jadi playlist aktif utk panah/
  // clicker) atau "➕ Daftar" (simpan ke Kumpulan Ayat lewat
  // addKidungToCollection() di js/collections.js).
  // ------------------------------------------------------------
  // BARU (28 Sep 2026) -- jembatan dari daftar Video YouTube (kolom
  // KidungRef: K130/S130/KA13) ke tab 🎵 Kidung. Diisi wireKidungTab().
  let kidungTabApi_ = null;
  // opts.audio = { videoId, title } (BARU 28 Sep 2026) -- tombol "📺 Teks":
  // selain membuka kidungnya, video YouTube itu dimuat sebagai Audio Latar
  // (lihat openRef() di wireKidungTab()).
  function openKidungFromRef_(buku, no, opts) {
    const tabBtn = document.querySelector('[data-ps-mid-tab="kidung"]');
    if (tabBtn) tabBtn.click(); // pindah ke tab Kidung (wireTabs)
    if (kidungTabApi_ && typeof kidungTabApi_.openRef === "function") return kidungTabApi_.openRef(buku, no, opts);
    alert("Tab Kidung belum siap.");
  }

  function wireKidungTab() {
    const bookToggleWrap = el("psKidungBookToggle");
    const noInput = el("psKidungNoInput");
    const goBtn = el("psKidungGoBtn");
    const searchInput = el("psKidungSearchInput");
    const resultsWrap = el("psKidungSearchResults");
    const detailWrap = el("psKidungDetail");
    const detailTitle = el("psKidungDetailTitle");
    const backBtn = el("psKidungBackBtn");
    const modeSelect = el("psKidungModeSelect");
    const slideListWrap = el("psKidungSlideList");
    const addAllBtn = el("psKidungAddAllBtn");
    if (!bookToggleWrap || typeof getKidungBooksOrdered !== "function") return;

    let currentBuku = "Kidung";
    let currentMeta = null; // { buku, noKidung, judul, ... } dari getKidungList()
    let currentBaits = [];  // getKidungBaitsWithKoor()
    let currentSlides = []; // splitKidungIntoSlides()
    let currentGenericItems = []; // BARU (18 Sep 2026 v4) -- referensi HIDUP ke array yang sama dipakai renderSlides()/"▶️ Tayangkan"/"➕ Daftar", supaya applyPendingBgAudioToGenericItems_() bisa menempelkan/melepas bgAudio ke item yang SUDAH ada tanpa perlu menggambar ulang daftar bait

    async function renderBookToggle() {
      const books = await getKidungBooksOrdered();
      const list = books.length ? books : ["Kidung"];
      bookToggleWrap.innerHTML = list.map((b) =>
        `<button type="button" class="kidung-book-toggle-btn${b === currentBuku ? " active" : ""}" data-buku="${escapeHtml(b)}">${escapeHtml(b)}</button>`
      ).join("");
      bookToggleWrap.querySelectorAll(".kidung-book-toggle-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
          currentBuku = btn.dataset.buku;
          renderBookToggle();
          renderSearchResults(searchInput ? searchInput.value : "");
        });
      });
    }

    // book223 -- CARI ISI SYAIR (permintaan operator): selain nomor/judul/awal lagu di buku yang dipilih, ketikan >= 3 huruf juga
    // dicari di ISI SYAIR semua buku (Kidung, Suplemen, dst) DAN Kidung Anak; hasilnya muncul di bagian "📜 Ditemukan di isi syair"
    // di bawah daftar, lengkap dengan cuplikan baris yang cocok. Memakai searchKidungFull() (js/kidung.js) + data Kidung Anak yang
    // sudah tersimpan di perangkat (tanpa jaringan). Ditunda 300 ms supaya tidak berat tiap ketikan.
    let syairTimer_ = null, syairSeq_ = 0, syairWrap_ = null;
    function ensureSyairWrap_() {
      if (syairWrap_ && syairWrap_.isConnected) return syairWrap_;
      if (!resultsWrap || !resultsWrap.parentNode) return null;
      syairWrap_ = document.createElement("div");
      syairWrap_.id = "psKidungSyairResults";
      syairWrap_.className = "kidung-list";
      resultsWrap.parentNode.insertBefore(syairWrap_, resultsWrap.nextSibling);
      return syairWrap_;
    }
    function scheduleSyairHits_(q) {
      clearTimeout(syairTimer_);
      const wrap = ensureSyairWrap_(); if (!wrap) return;
      if (q.length < 3 || /^\d+$/.test(q)) { syairSeq_++; wrap.innerHTML = ""; return; }
      syairTimer_ = setTimeout(() => { renderSyairHits_(q); }, 300);
    }
    async function renderSyairHits_(q) {
      const my = ++syairSeq_;
      const wrap = ensureSyairWrap_(); if (!wrap) return;
      const hits = [];
      try {
        if (typeof searchKidungFull === "function") {
          const r = await searchKidungFull(q);
          (r.matches || []).forEach((m) => { if (m.matchExcerpt) hits.push({ kind: "k", buku: m.buku, no: String(m.noKidung), judul: m.judul || "", label: m.matchExcerpt.label || "", snippet: m.matchExcerpt.snippet || "" }); });
        }
      } catch (e) { /* tidak fatal */ }
      try {
        if (typeof LocalDB !== "undefined" && LocalDB && typeof LocalDB.getAllKidungAnakRows === "function") {
          const rows = (await LocalDB.getAllKidungAnakRows()) || [];
          rows.forEach((row) => {
            const syair = String(row.Syair || "");
            if (syair.toLowerCase().indexOf(q) === -1) return;
            const line = syair.split(/\r?\n/).find((l) => l.toLowerCase().indexOf(q) !== -1) || "";
            hits.push({ kind: "a", buku: "Kidung Anak", no: String(row.No), judul: row.Judul || "", label: "", snippet: line.trim().slice(0, 100) });
          });
        }
      } catch (e) { /* tidak fatal */ }
      if (my !== syairSeq_) return; // sudah ada ketikan baru -> hasil ini basi
      if (!hits.length) { wrap.innerHTML = ""; return; }
      const mark = (t) => { const i = t.toLowerCase().indexOf(q); return i < 0 ? escapeHtml(t) : escapeHtml(t.slice(0, i)) + "<mark>" + escapeHtml(t.slice(i, i + q.length)) + "</mark>" + escapeHtml(t.slice(i + q.length)); };
      wrap.innerHTML = '<div class="announcement-compose-hint"><b>📜 Ditemukan di isi syair</b> (' + hits.length + (hits.length > 40 ? ", 40 pertama" : "") + ')</div>'
        + hits.slice(0, 40).map((h, i) => '<button type="button" class="kidung-list-item" data-hit="' + i + '">'
          + escapeHtml(h.kind === "a" ? "👶 Anak " + h.no : (typeof formatKidungNo === "function" ? formatKidungNo(h.buku, h.no) : h.no)) + " — " + escapeHtml(h.judul)
          + '<span class="kidung-list-item-awal">' + (h.label ? escapeHtml(h.label) + ": " : "") + mark(h.snippet) + "</span></button>").join("");
      wrap.querySelectorAll("[data-hit]").forEach((b) => {
        b.addEventListener("click", async () => {
          const h = hits[parseInt(b.dataset.hit, 10)]; if (!h) return;
          if (h.kind === "a") { await openKidungAnak(h.no); }
          else { currentBuku = h.buku; renderBookToggle(); await openKidung(h.buku, h.no); }
        });
      });
    }

    async function renderSearchResults(query) {
      if (!resultsWrap || typeof getKidungList !== "function") return;
      const q = (query || "").trim().toLowerCase();
      scheduleSyairHits_(q);
      const list = await getKidungList(currentBuku);
      const filtered = q ? list.filter((k) => String(k.noKidung).includes(q) || (k.judul || "").toLowerCase().includes(q) || (k.awalLagu || "").toLowerCase().includes(q)) : list;
      resultsWrap.innerHTML = filtered.length
        ? filtered.slice(0, 60).map((k) => `<button type="button" class="kidung-list-item" data-no="${escapeHtml(k.noKidung)}">${escapeHtml(typeof formatKidungNo === "function" ? formatKidungNo(k.buku, k.noKidung) : k.noKidung)} — ${escapeHtml(k.judul || "")}${k.awalLagu ? `<span class="kidung-list-item-awal">${escapeHtml(k.awalLagu)}</span>` : ""}</button>`).join("")
        : '<p class="present-saved-empty">Tidak ada kidung yang cocok.</p>';
      resultsWrap.querySelectorAll(".kidung-list-item").forEach((btn) => {
        btn.addEventListener("click", () => openKidung(currentBuku, btn.dataset.no));
        // BARU (book191, permintaan operator "kidung 4 bait langsung masuk Kumpulan Ayat semuanya, jangan satu-satu") --
        // tombol "➕ Daftar Semua" langsung di baris daftar: membuka kidung itu (mengisi currentSlides sesuai mode tampilan
        // yang dipilih: 1 bait / 2 bait / 4 bait+koor, dst.) lalu menjalankan "➕ Semua Slide ke Kumpulan Ayat" yang sudah ada --
        // jadi SEMUA slide kidung masuk berurutan sekaligus, termasuk pilihan kumpulan & audio latar seperti biasa.
        const wrap = document.createElement("div");
        wrap.style.cssText = "display:flex; gap:4px; align-items:stretch;";
        btn.style.flex = "1";
        btn.parentNode.insertBefore(wrap, btn);
        wrap.appendChild(btn);
        const ab = document.createElement("button");
        ab.type = "button"; ab.className = "chip-btn small";
        ab.textContent = "➕ Daftar Semua";
        ab.title = "Masukkan SEMUA bait kidung ini sekaligus ke Kumpulan Ayat (sesuai mode tampilan bait yang dipilih)";
        ab.addEventListener("click", async () => {
          const ok = await openKidung(currentBuku, btn.dataset.no);
          if (ok !== false && addAllBtn) addAllBtn.click();
        });
        wrap.appendChild(ab);
      });
    }

    async function openKidung(buku, no) {
      const result = typeof openKidungByKeypad === "function" ? await openKidungByKeypad(buku, no) : null;
      if (!result) { alert(`Kidung No. ${no} tidak ditemukan di buku ${buku}.`); return false; }
      currentMeta = Object.assign({ buku }, result.meta || { buku, noKidung: no, judul: "" });
      currentBaits = result.baits || [];
      if (detailWrap) detailWrap.hidden = false;
      if (detailTitle) detailTitle.textContent = `${typeof formatKidungNo === "function" ? formatKidungNo(currentMeta.buku, currentMeta.noKidung) : currentMeta.noKidung} — ${currentMeta.judul || ""}`;
      renderKidungBgLinks(); // BARU (18 Sep 2026) -- lihat catatan panjang di atas fungsi ini
      // BARU (22 Nov 2026) -- tombol pindah ke kidung bahasa lain (tab Kidung_Bahasa, js/revisi.js)
      if (window.Revisi && typeof window.Revisi.renderLanguageLinks === "function") {
        window.Revisi.renderLanguageLinks(el("psKidungLangLinks"), currentMeta.buku, currentMeta.noKidung, (b, n) => { openRef(b, n); }).catch(() => {});
      }
      renderSlides();
      return true;
    }

    // BARU (28 Sep 2026) -- Kidung Anak bukan bagian getKidungBooksOrdered()
    // (modul terpisah, js/kidung-anak.js), jadi dibuka lewat jembatan yang
    // SAMA seperti token "SA..." di AI Presentation (parseAiPresentation()).
    async function openKidungAnak(no) {
      const bridge = (window.KidungAnak && typeof window.KidungAnak.getBaitsForPresentation === "function") ? window.KidungAnak.getBaitsForPresentation : null;
      if (!bridge) { alert("Modul Kidung Anak belum termuat."); return false; }
      let result = null;
      try { result = await bridge(no); } catch (e) { result = null; }
      if (!result || !result.baits || !result.baits.length) { alert(`Kidung Anak No. ${no} tidak ditemukan atau belum punya syair.`); return false; }
      const song = result.song || {};
      currentMeta = {
        buku: "Sidang Anak", noKidung: String(song.No || no), judul: song.Judul || "", ikon: "👶",
        pengarang: song.Pengarang || "", birama: song.Birama || "",
        jumlahBait: result.baits.filter((b) => b.noBait).length || result.baits.length,
      };
      currentBaits = result.baits;
      if (detailWrap) detailWrap.hidden = false;
      if (detailTitle) detailTitle.textContent = `👶 Kidung Anak ${currentMeta.noKidung} — ${currentMeta.judul}`;
      renderKidungBgLinks();
      renderSlides();
      return true;
    }

    // Dipanggil tombol 🎵 K130 / S130 / KA13 di daftar Video YouTube.
    // DIPERBARUI (28 Sep 2026) -- `opts.audio` ({videoId,title}) dari tombol
    // "📺 Teks" di daftar video: sesudah kidung terbuka, video YouTube itu
    // dimuat sebagai Audio Latar BERSAMA (cara yang sama dengan chip link
    // di panel Audio Latar). Teks bait tetap diatur operator seperti biasa
    // (bait per slide, koor tengah/bawah, panah kanan/kiri); lagu jalan
    // terus di antara pindah bait. Nama buku dari kode dicocokkan longgar
    // dengan buku sungguhan di data (Suplemen/Supplemen, Anak-anak, dst).
    async function openRef(buku, no, opts) {
      let ok;
      if (buku === "Kidung Anak") {
        ok = await openKidungAnak(no);
      } else {
        let real = buku;
        try {
          const books = await getKidungBooksOrdered();
          if (window.KidungRef && typeof window.KidungRef.findBuku === "function") real = window.KidungRef.findBuku(buku, books) || buku;
        } catch (e) { /* pakai nama dari kode apa adanya */ }
        currentBuku = real;
        renderBookToggle();
        if (searchInput) renderSearchResults(searchInput.value);
        ok = await openKidung(real, no);
      }
      const a = opts && opts.audio;
      if (ok && a && a.videoId) {
        loadLinkAsBg_("yt", "https://www.youtube.com/watch?v=" + a.videoId, a.title || "Video YouTube");
        // BARU (30 Sep 2026, permintaan operator "YouTube tetap nyala DAN teks tampil") --
        // 📺 Teks sekarang LANGSUNG memutar YouTube-nya (dulu cuma dimuat, operator harus
        // menekan ▶ Play sendiri). Layar 2 mengulang perintah play sampai iframe siap.
        // Teks bait tetap diatur operator (bait per slide, koor, panah); lagu jalan terus
        // di antara pindah bait. Notifikasi "sedang berjalan" muncul dari controlSharedBgAudio_().
        if (BG.shared && BG.shared.url === "https://www.youtube.com/watch?v=" + a.videoId) {
          controlSharedBgAudio_("play");
          bgStatus_("🔊 YouTube berjalan bersama teks: " + (a.title || "Video YouTube") + " -- tekan ▶️ Tampilkan di bait yang diinginkan; lagu tidak putus saat pindah bait.");
        }
      }
      return ok;
    }
    kidungTabApi_ = { openRef };

    // ------------------------------------------------------------
    // BARU (18 Sep 2026, permintaan operator "pas syair kidung jalan,
    // audio mp3 bisa nyala") -- Audio Latar per kidung. `linkMp3_1`/
    // `linkMp3_2`/`linkYoutube` (kolom Sheet Kidung, lihat js/kidung.js)
    // ada di `currentMeta` kalau diisi. TIDAK semua kidung butuh ini --
    // kidung yang cuma butuh teks (linkMp3_1/2/linkYoutube kosong) tidak
    // menampilkan blok ini sama sekali (wrap.hidden = true). Dipisah
    // SENGAJA dari sendKidungSlide()/genericItems (yang mengirim TEKS
    // bait) -- audio latar diputar 1x lewat tombol di sini lalu TERUS
    // jalan walau operator pindah ◀ ▶ antar bait/slide teks (kirim ulang
    // {type:"kidung"} lewat post() TIDAK menyentuh #ytBg/#kidungBgAudio
    // di present.html sama sekali), sampai operator sendiri menekan
    // "⏹ Berhenti" atau membuka kidung lain (renderKidungBgLinks()
    // dipanggil ulang, TAPI TIDAK otomatis mengirim yt_bg_clear/
    // mp3_bg_clear -- audio yang sedang jalan tetap jalan sampai
    // dihentikan manual, supaya lagu tidak putus paksa kalau operator
    // cuma mau intip kidung lain sebentar).
    // BARU (18 Sep 2026 v3) -- panel ini SEKARANG numpang status Audio
    // Latar BERSAMA (sharedBgAudio_/loadSharedBgAudio_/controlSharedBgAudio_,
    // lihat catatan panjang di dekat clearMonitorVideo_() atas file ini)
    // -- yang sebelumnya lokal ke panel ini sendiri. `pendingAttachLabel_`
    // di bawah HANYA dipakai fungsi ini: menandai link MANA yang terakhir
    // dimuat lewat panel ini, supaya bisa "nempel otomatis" ke tombol
    // "➕ Daftar"/"➕ Semua Slide" (lihat addSlideToCollection() &
    // addAllBtn di bawah) -- kidungItem.bgAudio yang tersimpan ke
    // Kumpulan Ayat lewat addKidungToCollection() (js/collections.js).
    let pendingAttachLink_ = null; // null ATAU { kind, url, label, autoplay } -- link TERAKHIR dimuat dari panel ini, siap dilampirkan ke item berikutnya yang di-➕
    // BARU (18 Sep 2026 v4) -- menempelkan/melepas bgAudio ke SEMUA item
    // di currentGenericItems (dipakai bareng oleh "▶️ Tayangkan"/"👁️
    // Pratinjau"/"➕ Daftar", lihat renderSlides() di bawah) sesuai status
    // checkbox #psKidungBgAutoToggle SEKARANG -- dipanggil tiap kali link
    // baru dimuat (chip/manual) ATAU checkbox itu sendiri diganti,
    // sehingga baris "▶️ Tayangkan"/navigasi panah langsung ikut status
    // TERBARU tanpa perlu menggambar ulang daftar bait.
    // DIUBAH (19 Sep 2026, permintaan operator "default TIDAK dimainkan, kalau
    // dicentang cukup panah kanan berikutnya untuk menyalakan lagunya") --
    // link yang dimuat SEKARANG SELALU ditempelkan ke semua bait kidung ini
    // (dulu hanya kalau "Otomatis" dicentang), dengan `armStart` = status
    // checkbox. Gunanya: semua bait "tahu" lagunya sama, jadi
    // handleBgForActiveItem_() TIDAK memutus/memulai ulang lagu tiap pindah
    // bait, dan checkbox cuma menentukan apakah panah kanan berikutnya
    // menyalakan lagunya (armStart) atau tidak (manual lewat ▶ Play).
    function applyPendingBgAudioToGenericItems_() {
      const bg = pendingAttachLink_ || null;
      currentGenericItems.forEach((it) => { it.bgAudio = bg; });
    }
    // Setelah link dimuat / checkbox berubah: kalau slide kidung ini SEDANG
    // tayang, terapkan ulang keputusan audionya SEKARANG (arm / batal arm)
    // supaya operator tidak perlu pindah bait dulu agar checkbox berlaku.
    function syncBgForActiveKidungSlide_() {
      if (!activePlaylist || activePlaylist.items !== currentGenericItems) return;
      const it = activePlaylist.items[activePlaylist.index];
      if (it) handleBgForActiveItem_(it);
    }
    function bgStatus_(text) {
      const s = el("psKidungBgStatus");
      if (s) s.textContent = text || "";
    }
    // BARU (19 Sep 2026) -- kotak status gelap (lihat bgNowState_() di atas file)
    function renderBgNowBar_() {
      const bar = el("psKidungBgNow");
      if (!bar) return;
      const st = bgNowState_();
      const [icon, text] = BG_STATE_TEXT_[st.key];
      bar.setAttribute("data-state", st.key);
      const title = bar.querySelector(".ps-bg-title");
      const sub = bar.querySelector(".ps-bg-sub");
      const ic = bar.querySelector(".ps-bg-icon");
      if (ic) ic.textContent = icon;
      if (title) title.textContent = text + (st.guess ? " (perkiraan)" : "");
      if (sub) {
        if (st.key === "none") sub.textContent = "Muat link lagu di bawah (SoundCloud / YouTube / MP3).";
        else if (st.key === "error") sub.textContent = st.message || "Periksa link-nya.";
        else sub.textContent = `${bgKindName_(st.kind)} · ${st.label}`;
      }
      // chip link dari Sheet yang sedang dimuat -> ikut gelap
      const linksBox = el("psKidungBgLinks");
      if (linksBox) linksBox.querySelectorAll("button[data-bgurl]").forEach((b) => {
        const same = !!(BG.shared && BG.shared.url === b.getAttribute("data-bgurl") && BG.shared.kind === b.getAttribute("data-bgkind"));
        b.classList.toggle("ps-bg-chip-on", same);
        b.setAttribute("data-state", same ? st.key : "");
      });
      // DIUBAH (1 Okt 2026) -- Play & Jeda digabung jadi 1 tombol: "⏸ Pause" saat lagu main, "▶ Play" selain itu.
      const playBtn = el("psKidungBgPlayBtn");
      if (playBtn) {
        const running = st.key === "playing" || st.key === "connecting";
        playBtn.textContent = running ? "⏸ Pause" : "▶ Play";
        playBtn.title = running ? "Jeda lagu (posisi tetap, tekan lagi untuk melanjutkan)" : "Putar / lanjutkan lagu (kalau habis ⏹ Stop = mulai dari awal)";
        playBtn.classList.toggle("ps-bg-chip-on", running);
      }
    }
    let lastRateShared_ = null; // BARU (30 Sep 2026) -- lihat refreshBgControlsUi_()
    function setBgRateBoth_(v) { ["psKidungBgRateSelect", "psYtBgRateSelect"].forEach((id) => { const e = el(id); if (e) e.value = String(v); }); }
    if (el("psKidungBgRateSelect")) el("psKidungBgRateSelect").addEventListener("change", (e) => { setBgRateBoth_(e.target.value); controlSharedBgAudio_("rate", { rate: e.target.value }); });
    function refreshBgControlsUi_() {
      const controlsBox = el("psKidungBgControls");
      const loopBtn = el("psKidungBgLoopBtn");
      renderBgNowBar_();
      if (!controlsBox) return;
      controlsBox.hidden = !BG.shared;
      // BARU (30 Sep 2026) -- pilihan kecepatan: hanya utk lagu YouTube; kembali 1x tiap lagu BARU dimuat.
      const rateWrap = el("psKidungBgRateWrap"), rateSel = el("psKidungBgRateSelect");
      if (rateWrap) rateWrap.hidden = !(BG.shared && BG.shared.kind === "yt");
      if (rateSel && BG.shared !== lastRateShared_) { lastRateShared_ = BG.shared; rateSel.value = "1"; const o = el("psYtBgRateSelect"); if (o) o.value = "1"; }
      if (loopBtn) loopBtn.classList.toggle("active", !!(BG.shared && BG.shared.loop));
      if (!BG.shared) { bgStatus_(pendingAttachLink_ ? "Audio latar dihentikan." : ""); return; }
      // BARU (18 Sep 2026 v5) -- kalau Layar 2 baru saja melaporkan link
      // INI gagal diputar (sharedBgAudioError_), tampilkan pesannya di
      // sini juga (bukan cuma banner sementara showBgAudioErrorToast_())
      // supaya tetap kelihatan operator selama panel Kidung ini terbuka.
      if (BG.error && BG.error.url === BG.shared.url) {
        bgStatus_(`⚠️ ${BG.error.message || "Gagal diputar."}`);
        return;
      }
      const loopNote = BG.shared.loop ? " -- 🔁 akan diulang terus sampai ⏹ Stop ditekan" : " -- main 1x (tekan 🔁 Ulang kalau mau diputar terus)";
      bgStatus_(`🎧 ${BG.shared.label || "Audio latar"}${loopNote}.`);
    }
    onSharedBgAudioChange_(refreshBgControlsUi_);
    // ------------------------------------------------------------
    // BARU (30 Sep 2026) -- PROGRESS BAR lagu latar + geser posisi (YouTube/MP3/SoundCloud).
    // Posisi dilaporkan Layar 2 ~1x/detik (present_bgaudio_progress). Dipakai di 2 tempat:
    // tab 🎵 Kidung & tab 📺 YouTube (elemen .ps-bg-prog). Tombol: ⏪10d, 10d⏩, ⏯ Tengah,
    // dan 🔄 Sambung lagi (muncul kalau lagu terdeteksi macet: seek ke posisi terakhir + play).
    // ------------------------------------------------------------
    function fmtBgTime_(sec) {
      sec = Math.max(0, Math.floor(Number(sec) || 0));
      const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), ss = sec % 60;
      return (h ? h + ":" + String(m).padStart(2, "0") : m) + ":" + String(ss).padStart(2, "0");
    }
    let bgProgDragging_ = false;
    function renderBgProgress_() {
      const a = BG.shared;
      document.querySelectorAll(".ps-bg-prog").forEach((box) => {
        if (!a) { box.hidden = true; return; }
        box.hidden = false;
        const pos = a.pos || 0, dur = a.dur || 0;
        const range = box.querySelector(".ps-bg-prog-range");
        const tEl = box.querySelector(".ps-bg-prog-time"), dEl = box.querySelector(".ps-bg-prog-dur");
        const warn = box.querySelector(".ps-bg-prog-warn"), resume = box.querySelector('[data-bgseek="resume"]');
        if (range && !bgProgDragging_) range.value = dur > 0 ? String(Math.min(1000, Math.round(pos / dur * 1000))) : "0";
        if (tEl && !bgProgDragging_) tEl.textContent = fmtBgTime_(pos);
        if (dEl) dEl.textContent = dur > 0 ? fmtBgTime_(dur) : "--:--";
        // macet: status "main" tapi posisi tidak maju > 6 detik
        const stalled = !!(a.playing && a.posAt && Date.now() - a.posAt > 6000);
        if (warn) warn.textContent = stalled ? "⚠️ Posisi tidak maju — lagu macet? (cek internet)" : (a.pos === undefined && a.started ? "Menunggu laporan posisi dari Layar 2…" : "");
        if (resume) resume.hidden = !(stalled || (a.started && !a.playing && pos > 3));
      });
    }
    if (typeof BG.onProgress === "function") BG.onProgress(renderBgProgress_); // aman kalau bg-audio.js lama masih ter-cache
    onSharedBgAudioChange_(renderBgProgress_);
    setInterval(() => { if (BG.shared) renderBgProgress_(); }, 1000); // supaya deteksi "macet" tetap jalan walau laporan berhenti datang
    document.querySelectorAll(".ps-bg-prog").forEach((box) => {
      const range = box.querySelector(".ps-bg-prog-range");
      if (range) {
        range.addEventListener("input", () => {
          bgProgDragging_ = true;
          const d = (BG.shared && BG.shared.dur) || 0;
          const t = box.querySelector(".ps-bg-prog-time");
          if (t) t.textContent = fmtBgTime_(d * Number(range.value) / 1000);
        });
        range.addEventListener("change", () => {
          const d = (BG.shared && BG.shared.dur) || 0;
          bgProgDragging_ = false;
          if (!(d > 0)) { showBgAudioInfoToast_("⏱ Durasi lagu belum diketahui — tunggu lagu mulai berbunyi dulu.", "warn"); return; }
          controlSharedBgAudio_("seek", { seconds: d * Number(range.value) / 1000 });
        });
      }
      box.querySelectorAll("[data-bgseek]").forEach((btn) => btn.addEventListener("click", () => {
        const a = BG.shared; if (!a) return;
        const mode = btn.getAttribute("data-bgseek");
        const pos = a.pos || 0, dur = a.dur || 0;
        if (mode === "mid") {
          if (!(dur > 0)) { showBgAudioInfoToast_("⏱ Durasi lagu belum diketahui — tunggu lagu mulai berbunyi dulu.", "warn"); return; }
          controlSharedBgAudio_("seek", { seconds: dur / 2 });
          showBgAudioInfoToast_("⏯ Loncat ke tengah lagu (" + fmtBgTime_(dur / 2) + ")", "info");
        } else if (mode === "resume") {
          controlSharedBgAudio_("seek", { seconds: pos });
          controlSharedBgAudio_("play");
        } else {
          const n = Number(mode) || 0;
          controlSharedBgAudio_("seek", { seconds: Math.max(0, dur > 0 ? Math.min(dur - 1, pos + n) : pos + n) });
        }
      }));
    });
    function renderKidungBgLinks() {
      const wrap = el("psKidungBgWrap");
      const linksBox = el("psKidungBgLinks");
      const autoToggle = el("psKidungBgAutoToggle");
      if (!wrap || !linksBox) return;
      const links = [];
      if (currentMeta && currentMeta.linkMp3_1) links.push({ kind: "mp3", url: currentMeta.linkMp3_1, label: "🎵 Latar: MP3" });
      if (currentMeta && currentMeta.linkMp3_2) links.push({ kind: "mp3", url: currentMeta.linkMp3_2, label: "🎧 Latar: MP3 (versi 2)" });
      if (currentMeta && currentMeta.linkYoutube) links.push({ kind: "yt", url: currentMeta.linkYoutube, label: "📺 Latar: Audio YouTube" });
      if (currentMeta && currentMeta.linkSoundcloud) links.push({ kind: "sc", url: currentMeta.linkSoundcloud, label: "🎧 Latar: SoundCloud" }); // BARU (20 Sep 2026) -- kolom Sheet "link_soundcloud"
      // wrap tetap ditampilkan walau kidung ini belum punya link di Sheet
      // sama sekali (kotak link manual di bawah selalu ada) -- links.length
      // === 0 cuma mengosongkan baris tombol otomatis di atasnya.
      wrap.hidden = false;
      pendingAttachLink_ = null;
      // BARU (18 Sep 2026 v4) -- checkbox "Otomatis" SELALU mulai dari
      // KOSONG tiap kali kidung/bait BARU dibuka (openKidung()) -- supaya
      // operator harus SENGAJA mencentang untuk kidung yang sedang
      // dibuka ini, tidak "ke-bawa" tercentang dari kidung sebelumnya.
      if (autoToggle) autoToggle.checked = false;
      applyPendingBgAudioToGenericItems_();
      refreshBgControlsUi_();
      bgStatus_(links.length ? "Pilih salah satu di atas untuk dimuat, lalu tekan ▶ Play (atau tempel link Anda sendiri di bawah, termasuk link SoundCloud)." : "Kidung ini belum punya link MP3/YouTube di Sheet -- tempel link SoundCloud/YouTube/MP3 Anda sendiri di bawah kalau perlu audio latar.");
      linksBox.innerHTML = "";
      links.forEach((lk) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "chip-btn small";
        btn.textContent = lk.label;
        btn.setAttribute("data-bgurl", lk.url);
        btn.setAttribute("data-bgkind", lk.kind);
        btn.addEventListener("click", () => {
          loadLinkAsBg_(lk.kind, lk.url, lk.label.replace(/^\S+\s/, ""));
        });
        linksBox.appendChild(btn);
      });
      renderBgNowBar_(); // chip yang baru dibuat ikut menyesuaikan status lagu yang sedang dimuat
    }
    // BARU (18 Sep 2026 v4) -- disatukan dari 2 tempat yang tadinya
    // hampir sama persis (klik chip Sheet & tombol "Muat sebagai Latar"
    // manual) supaya keduanya SAMA-SAMA menghormati checkbox "Otomatis"
    // (autoToggle) dan menempelkan bgAudio-nya ke currentGenericItems.
    function loadLinkAsBg_(kind, url, label) {
      const autoToggle = el("psKidungBgAutoToggle");
      const armed = !!(autoToggle && autoToggle.checked);
      loadSharedBgAudio_(kind, url, label);
      if (!BG.shared || BG.shared.url !== url) return; // gagal dimuat (mis. link YouTube tidak dikenali -- alert sudah muncul) -- jangan tempelkan link yang salah ke bait-bait
      // DIUBAH (19 Sep 2026) -- TIDAK lagi langsung main walau checkbox
      // tercentang: tercentang = "tunggu panah kanan berikutnya" (armStart),
      // BUKAN "putar sekarang". Default (tidak dicentang) = hanya dimuat,
      // diam sampai operator menekan ▶ Play sendiri.
      pendingAttachLink_ = { kind, url, label, autoplay: false, armStart: armed, managed: true, source: "link" }; // managed (20 Sep 2026): MP3 dari panel ini juga ikut aturan baru
      applyPendingBgAudioToGenericItems_();
      syncBgForActiveKidungSlide_();
      const jenis = kind === "sc" ? "SoundCloud" : (kind === "yt" ? "YouTube" : "MP3");
      const startNote = armed ? "SIAP -- tekan panah kanan ▶ berikutnya SEKALI untuk memulai lagu (panah kanan lagi = pindah bait)" : "tekan ▶ Play untuk mulai";
      const autoNote = armed ? "" : " (Centang \"panah kanan\" di atas kalau lagu mau dinyalakan cukup dengan panah kanan berikutnya.)";
      bgStatus_(`🎧 Dimuat (${jenis}): ${label} -- ${startNote} (teks kidung TETAP tayang seperti biasa).${autoNote} Link ini akan ikut tersimpan kalau Anda tekan "➕ Daftar"/"➕ Daftar Semua" di bawah.`);
    }
    if (el("psKidungBgAutoToggle")) {
      el("psKidungBgAutoToggle").addEventListener("change", (e) => {
        if (!pendingAttachLink_) { // belum ada link yg dimuat sama sekali -- checkbox-nya baru "siap", nanti berlaku begitu link dimuat (lihat loadLinkAsBg_())
          bgStatus_(e.target.checked ? "✔ Dicentang. Muat link lagu (chip di atas atau tempel link SoundCloud/YouTube/MP3 di bawah) -- lalu lagu cukup dinyalakan dengan panah kanan ▶ berikutnya." : "");
          return;
        }
        pendingAttachLink_.armStart = e.target.checked;
        pendingAttachLink_.autoplay = false;
        applyPendingBgAudioToGenericItems_();
        syncBgForActiveKidungSlide_(); // langsung "siap"/batal siap untuk bait yang SEDANG tayang
        if (e.target.checked) {
          const started = !!(BG.shared && BG.shared.url === pendingAttachLink_.url && BG.shared.started);
          bgStatus_(started ? "✔ Dicentang. Lagu ini sudah main -- tetap lanjut di semua bait kidung ini." : "🎬 SIAP: tekan panah kanan ▶ berikutnya SEKALI -> lagu mulai (badge kuning \"Tekan panah lagi\" tampil di Layar 2). Panah kanan sesudahnya = pindah bait seperti biasa.");
        } else {
          bgStatus_("Tidak dicentang: lagu TIDAK menyala dengan panah -- nyalakan manual lewat tombol ▶ Play.");
        }
      });
    }
    if (el("psKidungBgPlayBtn")) el("psKidungBgPlayBtn").addEventListener("click", () => toggleBgPlayPause_());
    // BARU (18 Sep 2026 v3, permintaan operator "1x habis dan minta
    // diulangi lagi sampai bosen yang dengar, tapi bisa jadi hanya 1x
    // saja") -- toggle, BUKAN tombol sekali-pakai: tekan lagi utk
    // matikan. Default MATI (main 1x, perilaku lama) tiap kali audio
    // BARU dimuat -- lihat loadSharedBgAudio_().
    if (el("psKidungBgLoopBtn")) el("psKidungBgLoopBtn").addEventListener("click", () => controlSharedBgAudio_("toggleloop"));
    if (el("psKidungBgStopBtn")) {
      el("psKidungBgStopBtn").addEventListener("click", () => {
        controlSharedBgAudio_("stop", { keep: true }); // keep: lagu tetap tercatat, ▶ Play berikutnya mulai dari awal
        // BARU (19 Sep 2026) -- ⏹ Berhenti = operator SENGAJA mematikan lagu ->
        // lepas juga status "tunggu panah" (kalau tidak, panah kanan berikutnya
        // akan "diserap" lagi utk menyalakan lagu yang baru saja dimatikan).
        const cb = el("psKidungBgAutoToggle");
        if (pendingAttachLink_ && pendingAttachLink_.armStart) {
          pendingAttachLink_.armStart = false;
          if (cb) cb.checked = false;
          applyPendingBgAudioToGenericItems_();
        }
        syncBgForActiveKidungSlide_();
      });
    }
    // BARU (19 Sep 2026, "tetap harus ada navigasi yang mudah") -- tombol ◀ ▶
    // di panel Audio Latar = SAMA PERSIS dengan panah kiri/kanan papan ketik
    // & clicker (playlistPrev()/playlistNext()), termasuk "klik ▶ pertama
    // menyalakan lagu" untuk bait yang sudah "siap" -- berguna kalau operator
    // memakai mouse/layar sentuh, bukan keyboard.
    if (el("psKidungNavPrevBtn")) el("psKidungNavPrevBtn").addEventListener("click", () => playlistPrev());
    if (el("psKidungNavNextBtn")) el("psKidungNavNextBtn").addEventListener("click", () => playlistNext());

    // BARU (18 Sep 2026 v2) -- link manual (#psKidungBgManualInput),
    // dipakai kalau kidung ini BELUM punya linkMp3_1/2/linkYoutube di
    // Sheet (mis. kidung baru, atau operator cuma butuh 1x pakai). Kirim
    // lewat channel SAMA PERSIS ("mp3_bg"/"yt_bg") seperti tombol
    // otomatis di atas -- lihat loadSharedBgAudio_()/present.html
    // window.addEventListener("message") untuk kind "mp3_bg"/"yt_bg" --
    // jadi Play/Jeda/🔁 Ulang/Berhenti di atas ikut bekerja sama persis,
    // tanpa perlu jalur/kode terpisah di present.html. Berlaku juga utk
    // link Google Drive mp4 (video) -- diputar sebagai SUARA latar saja
    // lewat elemen <audio> (#kidungBgAudio di present.html), gambarnya
    // tidak ditampilkan -- kalau memang perlu videonya tampil penuh
    // layar, itu fitur terpisah yang belum ada.
    const kidungBgManualInput = el("psKidungBgManualInput");
    const kidungBgManualLoadBtn = el("psKidungBgManualLoadBtn");
    if (kidungBgManualLoadBtn) {
      kidungBgManualLoadBtn.addEventListener("click", () => {
        const url = (kidungBgManualInput && kidungBgManualInput.value || "").trim();
        if (!url) return;
        // DIUBAH (19 Sep 2026) -- ikut mengenali SoundCloud (soundcloud.com &
        // link pendek on.soundcloud.com/...), selain YouTube & MP3/Drive.
        const kind = guessBgKindFromUrl_(url);
        loadLinkAsBg_(kind, url, kind === "sc" ? "SoundCloud" : (kind === "yt" ? "YouTube" : "Link manual"));
      });
    }

    function renderSlides() {
      if (!slideListWrap) return;
      if (!currentBaits.length) {
        slideListWrap.innerHTML = '<p class="present-saved-empty">Kidung ini belum ada syairnya.</p>';
        currentSlides = [];
        return;
      }
      // BARU (13 Sep 2026, permintaan operator) -- checkbox
      // #psKidungKoorMidToggle ("Koor di tengah"), lihat catatan koorMid
      // di splitKidungIntoSlides() (js/kidung.js).
      const koorMidToggle = el("psKidungKoorMidToggle");
      currentSlides = typeof splitKidungIntoSlides === "function" ? splitKidungIntoSlides(currentBaits, modeSelect ? modeSelect.value : "1+koor", null, !!(koorMidToggle && koorMidToggle.checked)) : [];
      if (!currentSlides.length) {
        slideListWrap.innerHTML = '<p class="present-saved-empty">Tidak ada slide untuk mode ini.</p>';
        return;
      }
      // Slide-slide hasil pemecahan ini SEKALIGUS jadi "item generik"
      // (bentuk yang sama seperti item kumpulan) -- dipakai langsung
      // sebagai playlist aktif saat salah satunya ditayangkan, TANPA
      // perlu disimpan ke Kumpulan Ayat dulu.
      const genericItems = currentSlides.map((s) => ({
        type: "kidung",
        buku: currentMeta.buku,
        kidungNo: currentMeta.noKidung,
        title: currentMeta.judul,
        ikon: currentMeta.ikon || "",
        bait: s.baits,
        koorTeks: s.koorTeks,
        koorMid: !!s.koorMid,
        // BARU (4 Sep 2026) -- pengarang/birama/jumlahBait ikut disimpan di
        // sini (sudah tersedia di currentMeta lewat getKidungList(), lihat
        // js/kidung.js) supaya bisa ditampilkan sebagai baris kecil kedua
        // ("Witness Lee B 4/4 (7 Bait)") di bawah judul kidung di Layar 2 --
        // lihat sendKidungSlide() di bawah & showMain() kind "kidung" di
        // present.html. Kosong ("") kalau memang belum diisi di Sheet,
        // supaya tidak ada baris aneh nempel (present.html melewatinya).
        pengarang: currentMeta.pengarang || "",
        birama: currentMeta.birama || "",
        jumlahBait: currentMeta.jumlahBait || 0,
      }));
      currentGenericItems = genericItems; // BARU (18 Sep 2026 v4) -- lihat catatan panjang di deklarasinya (dekat currentSlides)
      applyPendingBgAudioToGenericItems_(); // BARU (18 Sep 2026 v4) -- mode tampilan slide diganti = genericItems baru dibuat ulang; kalau checkbox "Otomatis" sudah tercentang duluan, tempelkan lagi ke item-item barunya supaya tidak "hilang" begitu operator ganti mode
      slideListWrap.innerHTML = "";
      currentSlides.forEach((slide, i) => {
        const label = slide.onlyKoor ? "Koor" : slide.baits.map((b) => b.noBait || "?").join(",");
        const snippet = (slide.baits.length ? slide.baits[0].teks : slide.koorTeks || "").slice(0, 60);
        const row = document.createElement("div");
        row.className = "ps-verse-row";
        row.dataset.playlistIdx = String(i);
        row.innerHTML = `<span class="ps-verse-ref">Bait ${escapeHtml(String(label))}</span><span class="ps-verse-snippet">${escapeHtml(snippet)}</span>
          <div class="ps-btn-row ps-kidung-slide-actions">
            <button type="button" class="chip-btn small" data-act="show">▶️ Tampilkan</button>
            <button type="button" class="chip-btn small" data-act="preview">👁️ Pratinjau</button>
            <button type="button" class="chip-btn small" data-act="add">➕ Daftar</button>
          </div>`;
        // "▶️ Tayangkan" -- SELALU langsung live ke Layar 2 SEKARANG JUGA
        // (perilaku LAMA, tidak diubah).
        row.querySelector('[data-act="show"]').addEventListener("click", () => {
          setActivePlaylist(genericItems, i, detailTitle ? detailTitle.textContent : "");
          sendGenericItemLive(genericItems[i]);
        });
        // BARU (4 Sep 2026, permintaan operator) -- "👁️ Pratinjau" TIDAK
        // langsung tayang, cuma menaruh slide ini "standby" di kotak
        // "Berikutnya" (stageNext(), lihat juga renderNextPreview() yang
        // sekarang ikut menampilkan kotak itu walau bukan mode dual
        // monitor) -- operator lihat dulu isinya, baru tekan "▶ Tayangkan"
        // di kotak "Berikutnya" itu kalau memang sudah siap.
        row.querySelector('[data-act="preview"]').addEventListener("click", () => {
          const it = genericItems[i];
          stageNext(genericItemRefText(it), genericItemBodyText(it), () => {
            setActivePlaylist(genericItems, i, detailTitle ? detailTitle.textContent : "");
            sendGenericItemLive(it);
          });
        });
        row.querySelector('[data-act="add"]').addEventListener("click", async () => {
          await addSlideToCollection(genericItems[i]);
        });
        slideListWrap.appendChild(row);
      });
      highlightActivePlaylistRow();
    }

    async function addSlideToCollection(genericItem) {
      if (typeof addKidungToCollection !== "function") return;
      const sel = el("psCollectionSelect");
      const username = typeof currentUser !== "undefined" ? currentUser : null;
      const name = (sel && sel.value && loadCollections(username)[sel.value]) ? loadCollections(username)[sel.value].name : await promptCollectionName(username);
      if (!name) return;
      // BARU (18 Sep 2026 v3) -- kalau operator baru saja memuat link
      // Audio Latar dari panel "🎧 Audio Latar" di atas (pendingAttachLink_),
      // link itu ikut nempel ke SLIDE INI SAJA (1 syair yang sedang
      // ditekan ➕-nya) -- bukan ke semua bait kidung ini. Tidak memuat
      // apa pun -> bgAudio kosong, item tersimpan seperti biasa tanpa
      // audio (tidak perlu dilakukan apa-apa).
      addKidungToCollection(username, name, Object.assign({}, genericItem, { bgAudio: pendingAttachLink_ }));
      renderCollectionSelect();
    }

    if (backBtn) backBtn.addEventListener("click", () => { if (detailWrap) detailWrap.hidden = true; });
    // BARU (18 Sep 2026, permintaan operator "kumpulan ayat/kidung ada
    // typo/kedobelan, mau dibenerin langsung dari app") -- edit `teks`
    // per bait + koor kidung yang SEDANG dibuka di panel ini (currentBaits,
    // SUMBER dari getKidungBaitsWithKoor() -- lihat js/kidung.js), lalu
    // renderSlides() dipanggil ulang supaya currentSlides & daftar bait
    // di bawah langsung ikut perbaikannya. SENGAJA cuma mengubah salinan
    // di memori sesi Studio ini (SAMA seperti catatan panjang di
    // updateKidungItemTextInCollection(), js/collections.js) -- Sheet
    // Kidung asli TIDAK ikut berubah, jadi kalau Studio ditutup/dimuat
    // ulang, perbaikan ini hilang -- benarkan juga di Sheet kalau memang
    // salah di sumbernya. Kalau kidung ini KEBETULAN sedang jadi playlist
    // aktif (activePlaylist, artinya slide-nya SEDANG tayang di Layar 2),
    // slide yang sedang tayang otomatis dikirim ulang supaya perbaikan
    // langsung kelihatan SAAT ITU JUGA (termasuk kalau audio latarnya
    // sedang menyala -- audio TIDAK ikut terputus, lihat renderKidungBgLinks()
    // di atas, jalurnya memang terpisah dari pengiriman teks bait).
    const editBtn = el("psKidungEditBtn");
    if (editBtn) {
      editBtn.addEventListener("click", () => {
        if (!currentBaits.length || typeof showSimpleDialog !== "function") return;
        const uniqueKoorTexts = Array.from(new Set(currentBaits.map((b) => b.koorTeks).filter(Boolean)));
        showSimpleDialog(`✏️ Edit Syair — ${detailTitle ? detailTitle.textContent : ""}`, (box) => {
          const baitInputs = [];
          currentBaits.forEach((b, idx) => {
            const field = document.createElement("div");
            field.className = "simple-dialog-field";
            const label = document.createElement("label");
            label.textContent = b.noBait != null ? `Bait ${b.noBait}:` : `Baris ${idx + 1}:`;
            field.appendChild(label);
            const ta = document.createElement("textarea");
            ta.rows = 3;
            ta.style.width = "100%";
            ta.value = b.teks || "";
            field.appendChild(ta);
            box.appendChild(field);
            baitInputs.push(ta);
          });
          const koorInputs = [];
          uniqueKoorTexts.forEach((kt, idx) => {
            const field = document.createElement("div");
            field.className = "simple-dialog-field";
            const label = document.createElement("label");
            label.textContent = uniqueKoorTexts.length > 1 ? `Koor (versi ${idx + 1}):` : "Koor:";
            field.appendChild(label);
            const ta = document.createElement("textarea");
            ta.rows = 3;
            ta.style.width = "100%";
            ta.value = kt;
            field.appendChild(ta);
            box.appendChild(field);
            koorInputs.push(ta);
          });
          const hint = document.createElement("p");
          hint.className = "simple-dialog-hint";
          hint.textContent = "Perbaikan ini HANYA berlaku di perangkat & sesi Studio ini sekarang (tidak mengubah Sheet Kidung aslinya) -- kalau memang salah di sumbernya, benarkan juga di Sheet Kidung supaya tidak muncul lagi lain kali.";
          box.appendChild(hint);
          // BARU (22 Nov 2026) -- kotak "Kirim juga usulan ke pusat" (js/revisi.js): bait/koor yang
          // diubah dikirim ke tab Revisi_Kidung & menunggu persetujuan administrator.
          const reqBox = (window.Revisi && typeof window.Revisi.buildKidungRequestBox === "function")
            ? window.Revisi.buildKidungRequestBox(box, currentMeta) : null;
          return () => ({
            baitTexts: baitInputs.map((t) => t.value), koorTexts: koorInputs.map((t) => t.value),
            sendRequest: !!(reqBox && reqBox.isOn()), requestReason: reqBox ? reqBox.reason() : "",
          });
        }, (val) => {
          // Usulan ke pusat dihitung dari teks SEBELUM perbaikan lokal di bawah ditimpa.
          if (val.sendRequest && window.Revisi) {
            const changes = [];
            currentBaits.forEach((b, idx) => {
              const nt = val.baitTexts[idx];
              if (String(nt).trim() === String(b.teks || "").trim()) return;
              changes.push({ jenis: b.noBait != null ? "bait" : "koor", noBait: b.noBait, koorGroup: b.noBait != null ? "" : (b.koorGroup || ""), orig: b.teks || "", proposed: nt });
            });
            uniqueKoorTexts.forEach((kt, idx) => {
              if (String(val.koorTexts[idx]).trim() === String(kt).trim()) return;
              const owner = currentBaits.find((b) => b.koorTeks === kt);
              changes.push({ jenis: "koor", noBait: "", koorGroup: (owner && owner.koorGroup) || "", orig: kt, proposed: val.koorTexts[idx] });
            });
            if (!changes.length) {
              alert("Tidak ada teks yang berubah, jadi tidak ada usulan yang dikirim.");
            } else {
              window.Revisi.submitKidungChanges(currentMeta, changes, val.requestReason).then((res) => {
                const parts = [];
                if (res.sent) parts.push(res.sent + " usulan terkirim ke pusat (menunggu persetujuan administrator)");
                if (res.dup) parts.push(res.dup + " usulan sama sudah ada");
                if (res.errors.length) parts.push("Gagal: " + res.errors[0]);
                alert(parts.join(". ") + ".");
              });
            }
          }
          const koorMap = {};
          uniqueKoorTexts.forEach((kt, idx) => { koorMap[kt] = val.koorTexts[idx]; });
          currentBaits = currentBaits.map((b, idx) => Object.assign({}, b, {
            teks: val.baitTexts[idx],
            koorTeks: b.koorTeks ? koorMap[b.koorTeks] : b.koorTeks,
          }));
          renderSlides();
          const isThisKidungLive = activePlaylist && activePlaylist.items.length && activePlaylist.items[0].type === "kidung" &&
            activePlaylist.items[0].buku === currentMeta.buku && String(activePlaylist.items[0].kidungNo) === String(currentMeta.noKidung);
          if (isThisKidungLive) {
            const idx = Math.min(activePlaylist.index, currentSlides.length - 1);
            playlistGoTo(idx);
          }
        }, "Simpan");
      });
    }
    if (goBtn) goBtn.addEventListener("click", () => { if (noInput && noInput.value.trim()) openKidung(currentBuku, noInput.value.trim()); });
    if (noInput) noInput.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); goBtn.click(); } });
    if (searchInput) searchInput.addEventListener("input", () => renderSearchResults(searchInput.value));
    if (modeSelect) modeSelect.addEventListener("change", renderSlides);
    // BARU (13 Sep 2026) -- checkbox "Koor di tengah" ikut memicu
    // renderSlides() ulang (sama seperti ganti mode select).
    if (el("psKidungKoorMidToggle")) el("psKidungKoorMidToggle").addEventListener("change", renderSlides);
    if (addAllBtn) {
      addAllBtn.addEventListener("click", async () => {
        if (!currentMeta || !currentSlides.length) return;
        const sel = el("psCollectionSelect");
        const username = typeof currentUser !== "undefined" ? currentUser : null;
        const name = (sel && sel.value && loadCollections(username)[sel.value]) ? loadCollections(username)[sel.value].name : await promptCollectionName(username);
        if (!name) return;
        // BARU (18 Sep 2026 v3) -- kalau ada link Audio Latar yang lagi
        // dimuat (pendingAttachLink_), ditempelkan HANYA ke slide
        // PERTAMA (mis. musik pembuka sebelum bait 1) -- bukan ke semua
        // bait -- supaya tidak dobel/aneh (audio latar sifatnya sekali
        // nyala, terus jalan sendiri di belakang layar walau operator
        // pindah bait, lihat catatan panjang di sharedBgAudio_ atas).
        currentSlides.forEach((slide, idx) => {
          addKidungToCollection(username, name, {
            buku: currentMeta.buku, kidungNo: currentMeta.noKidung, title: currentMeta.judul,
            ikon: currentMeta.ikon || "", bait: slide.baits, koorTeks: slide.koorTeks,
            koorMid: !!slide.koorMid, // BARU (13 Sep 2026) -- lihat catatan "Koor di tengah" di atas
            // book204 -- header kidung (no - judul - birama - pengarang - jumlah bait) butuh 3 field ini juga saat tayang dari Kumpulan Ayat
            pengarang: currentMeta.pengarang || "", birama: currentMeta.birama || "", jumlahBait: currentMeta.jumlahBait || 0,
            bgAudio: idx === 0 ? pendingAttachLink_ : null,
          });
        });
        renderCollectionSelect();
      });
    }

    renderBookToggle();
    renderSearchResults("");
  }

  // ------------------------------------------------------------
  // Media Tersimpan (kiri) -- file (gambar/PDF-jadi-gambar) yang
  // ditekan "➕ Daftar" di tab File (tengah). Lokal per perangkat,
  // lihat addMediaItem()/loadMediaItems() di js/collections.js.
  // Tayang sama seperti tab File: 1 monitor langsung tayang, dual
  // monitor diantre dulu (stageOrSend), dan ◀ ▶ pindah halaman/slide.
  // ------------------------------------------------------------
  // ------------------------------------------------------------
  // BARU -- indikator "⏳N" di tab "🖼️ Media Tersimpan" (lihat CSS
  // .ps-tab-badge di css/style.css) supaya operator tahu ada berkas
  // yang masih menunggu sinkron ke Drive TANPA harus membuka tab itu
  // dulu. Aman dipanggil kapan pun/berkali-kali -- no-op kalau elemen
  // badge-nya belum ada di DOM (mis. dipanggil sebelum Studio dibuka).
  async function updateMediaQueueBadge(username) {
    const badge = el("psMediaQueueBadge");
    if (!badge || typeof LocalDB === "undefined") return;
    try {
      const queued = await LocalDB.getQueuedMediaUploadsByUsername(username || "guest");
      if (queued && queued.length) {
        badge.textContent = "⏳" + queued.length;
        badge.hidden = false;
      } else {
        badge.hidden = true;
      }
    } catch (e) {
      badge.hidden = true;
    }
  }

  // ------------------------------------------------------------
  // BARU (27 Agu 2026) -- lihat catatan di titik pemanggilannya
  // (renderMediaList() di bawah). Pola SAMA seperti
  // renderPendingSharesInto() di js/app.js (kartu 🔔 untuk 🔗 Bagikan
  // Kumpulan Ayat) -- `wrap` diisi ulang tiap dipanggil supaya kartu
  // yang sudah diputuskan (Setujui/Tolak) langsung hilang tanpa perlu
  // buka-tutup panel.
  async function renderPendingMediaDeleteRequestsInto(wrap, username) {
    if (typeof checkPendingMediaDeleteRequests !== "function") return;
    const requests = await checkPendingMediaDeleteRequests(username);
    if (!requests || !requests.length) return;
    const box = document.createElement("div");
    box.className = "collection-pending-box";
    const h = document.createElement("h3");
    h.className = "collection-pending-title";
    h.textContent = `🔔 ${requests.length} Permintaan Hapus Media Menunggu Persetujuan Anda`;
    box.appendChild(h);
    requests.forEach((req) => {
      const card = document.createElement("div");
      card.className = "collection-pending-card";
      const info = document.createElement("span");
      info.className = "collection-pending-info";
      info.innerHTML = `<b>${escapeHtml(req.fileName || "(berkas tanpa nama)")}</b><br>diminta hapus PERMANEN oleh <b>${escapeHtml(req.requestedBy)}</b>${req.reason ? `<br><em>Alasan: ${escapeHtml(req.reason)}</em>` : ""}`;
      card.appendChild(info);
      const btnRow = document.createElement("span");
      btnRow.className = "collection-pending-actions";
      const approveBtn = document.createElement("button");
      approveBtn.type = "button";
      approveBtn.className = "chip-btn small danger";
      approveBtn.textContent = "✅ Setujui (hapus permanen)";
      approveBtn.addEventListener("click", async () => {
        if (!confirm(`Yakin menyetujui penghapusan PERMANEN "${req.fileName}" dari Drive? Tindakan ini TIDAK BISA dibatalkan.`)) return;
        approveBtn.disabled = true;
        const res = await respondToMediaDeleteRequest(username, req.id, true);
        if (res && res.ok) renderMediaList();
        else { alert("Gagal memproses: " + ((res && res.error) || "Terjadi kesalahan.")); approveBtn.disabled = false; }
      });
      const rejectBtn = document.createElement("button");
      rejectBtn.type = "button";
      rejectBtn.className = "chip-btn small";
      rejectBtn.textContent = "❌ Tolak";
      rejectBtn.addEventListener("click", async () => {
        rejectBtn.disabled = true;
        const res = await respondToMediaDeleteRequest(username, req.id, false);
        if (res && res.ok) renderMediaList();
        else { alert("Gagal memproses: " + ((res && res.error) || "Terjadi kesalahan.")); rejectBtn.disabled = false; }
      });
      btnRow.appendChild(approveBtn);
      btnRow.appendChild(rejectBtn);
      card.appendChild(btnRow);
      box.appendChild(card);
    });
    wrap.appendChild(box);
  }

  async function renderMediaList() {
    const wrap = el("psMediaList");
    if (!wrap || typeof loadMediaItems !== "function") return;
    if (typeof window.populateYtBgPicker === "function") window.populateYtBgPicker();
    const username = typeof currentUser !== "undefined" ? currentUser : null;
    // TAHAP 4 (ROADMAP-drive-sync.md) -- sebelum menggambar daftar, coba
    // tarik dulu metadata file Drive milik akun ini yang belum dikenal
    // perangkat ini (lihat syncMediaFromDrive(), js/collections.js).
    // Best-effort & tidak memblokir lama (cuma metadata ringan, bukan
    // isi berkas) -- kalau offline/gagal, daftar lokal tetap tampil
    // seperti biasa seolah Tahap 4 tidak ada.
    if (typeof syncMediaFromDrive === "function") await syncMediaFromDrive(username);
    // TAHAP 7 -- jaring pengaman kedua (selain event "online" yang
    // dipasang wireMediaUploadQueueAutoRetry() di js/app.js): setiap
    // kali panel ini dibuka/disegarkan, coba juga proses antrean upload
    // yang tertunda -- berguna kalau event "online" sempat tidak
    // terpasang/terlewat (mis. app baru dibuka lagi setelah sempat
    // ditutup total saat offline).
    if (typeof processMediaUploadQueue === "function") await processMediaUploadQueue(username);
    await updateMediaQueueBadge(username);
    const items = await loadMediaItems(username);
    wrap.innerHTML = "";
    // BARU (27 Agu 2026) -- kartu "🔔 Permintaan Hapus Media Menunggu
    // Persetujuan" -- muncul kalau AKUN INI adalah pengunggah pertama
    // dari 1/lebih berkas yang orang lain minta hapus permanen (lihat
    // requestDeleteMediaFromDrive()/checkPendingMediaDeleteRequests() di
    // js/collections.js). Ditaruh PALING ATAS (sebelum spanduk antrean
    // sinkron) supaya tidak terlewat -- SENGAJA dicek sebelum
    // "!items.length" di bawah, supaya tetap tampil walau daftar media
    // LOKAL akun ini kosong (mis. item aslinya sudah dihapus lokal, tapi
    // berkas Drive-nya masih ada & masih dipakai orang lain).
    await renderPendingMediaDeleteRequestsInto(wrap, username);
    if (!items.length) {
      const p = document.createElement("p");
      p.className = "present-saved-empty";
      p.textContent = "Belum ada media tersimpan.";
      wrap.appendChild(p);
      return;
    }
    // BARU (indikator antrean sinkron, lihat updateMediaQueueBadge() di
    // bawah) -- spanduk kecil di ATAS daftar Media Tersimpan kalau masih
    // ada item yang menunggu disinkronkan ke Drive, supaya operator
    // langsung tahu tanpa harus menyorot satu-per-satu nama file (status
    // "⏳ menunggu sinkron" di tiap baris tetap ada juga, ini cuma
    // ringkasannya di satu tempat). Tombol "🔄 Coba sekarang" memaksa
    // percobaan ulang seketika, tidak perlu menunggu online lagi/tab
    // ditutup-buka.
    if (typeof LocalDB !== "undefined") {
      const queued = await LocalDB.getQueuedMediaUploadsByUsername(username || "guest").catch(() => []);
      if (queued && queued.length) {
        const banner = document.createElement("div");
        banner.className = "ps-media-queue-banner";
        const offline = typeof navigator !== "undefined" && navigator.onLine === false;
        banner.innerHTML = `<span>⏳ ${queued.length} berkas menunggu disinkronkan ke Drive${offline ? " (sedang offline)" : ""} -- akan dicoba otomatis.</span>
          <button type="button" class="chip-btn small" data-act="retryqueue">🔄 Coba sekarang</button>`;
        banner.querySelector('[data-act="retryqueue"]').addEventListener("click", async (ev) => {
          ev.target.disabled = true;
          ev.target.textContent = "⏳ Mencoba…";
          await processMediaUploadQueue(username);
          renderMediaList();
        });
        wrap.appendChild(banner);
      }
    }
    items.forEach((item) => {
      let idx = 0;
      const isYt = item.type === "youtube";
      const images = item.images || [];
      const multi = images.length > 1;
      const itemWrap = document.createElement("div");
      itemWrap.className = "ps-file-item";
      const row = document.createElement("div");
      row.className = "ps-file-row";

      // TAHAP 4 -- item "stub" yang baru diketahui dari Drive tapi ISINYA
      // BELUM diunduh sama sekali (lihat syncMediaFromDrive() di
      // js/collections.js) tampil dengan baris tombol yang JAUH lebih
      // sederhana: cuma "☁️ Muat dari Drive" (mengunduh isinya on-demand,
      // lihat loadDriveMediaOnDemand() di bawah) & "✖️" hapus dari daftar
      // (TIDAK menghapus file aslinya di Drive, cuma menyembunyikan dari
      // perangkat ini). Tombol lain (▶️ tayang, ⬇️ unduh, dst) baru
      // muncul SETELAH isinya diunduh -- sama seperti item biasa.
      if (item.driveOnly && !images.length) {
        row.innerHTML = `<span class="ps-file-name">☁️ ${escapeHtml(item.name)} <em>(belum diunduh)</em></span>
          <span class="ps-file-actions">
            <button type="button" class="chip-btn small primary" data-act="loaddrive">☁️ Muat dari Drive</button>
            <button type="button" class="chip-btn small danger" data-act="del">✖️</button>
          </span>`;
        itemWrap.appendChild(row);
        const loadBtn = row.querySelector('[data-act="loaddrive"]');
        loadBtn.addEventListener("click", async () => {
          loadBtn.disabled = true;
          loadBtn.textContent = "⏳ Memuat…";
          const ok = await loadDriveMediaOnDemand(item);
          if (!ok) {
            loadBtn.disabled = false;
            loadBtn.textContent = "☁️ Muat dari Drive";
            alert("Gagal memuat berkas dari Drive (periksa sambungan internet, atau berkasnya sudah dihapus di Drive).");
            return;
          }
          renderMediaList();
        });
        row.querySelector('[data-act="del"]').addEventListener("click", async () => {
          if (!confirm(`Sembunyikan "${item.name}" dari daftar perangkat ini? (Berkas aslinya TETAP ada di Drive)`)) return;
          await removeMediaItem(username, item.id);
          renderMediaList();
        });
        wrap.appendChild(itemWrap);
        return; // lewati sisa baris tombol biasa di bawah untuk item ini
      }

      // Tombol "🔳" (grid mini-preview halaman) HANYA untuk item gambar/PDF
      // bertumpuk (bukan YouTube -- video sudah punya sub-daftar judul
      // sendiri di bawah, lihat videoLabels di bawah).
      const showGrid = multi && !isYt;
      // BARU (12 Sep 2026, permintaan operator "saat di upload masuk ke
      // media tersimpan bisa kelihatan gambarnya") -- thumbnail kecil
      // (halaman pertama) ditampilkan LANGSUNG di baris daftar untuk
      // item gambar/PDF (bukan YouTube -- video sudah punya ikon ▶️
      // sendiri), TIDAK perlu menekan "🔳" dulu (tombol itu tetap ada,
      // untuk melihat SEMUA halaman sekaligus kalau berkasnya
      // bertumpuk). `images[0]` selalu berupa data-URL/link gambar
      // (hasil konversi pdfFileToImages()/gambar langsung), aman dipakai
      // langsung sebagai src <img> baik utk item lokal maupun yang
      // sudah diunduh dari Drive.
      const thumbHtml = (!isYt && images[0]) ? `<img src="${images[0]}" class="ps-file-thumb" alt="" loading="lazy" />` : "";
      row.innerHTML = `${thumbHtml}<span class="ps-file-name">${isYt ? "▶️ " : ""}${item.driveFileId ? "☁️ " : ""}${item.publicUrl ? "🔓 " : ""}${escapeHtml(item.name)}</span>
        <span class="ps-file-actions">
          ${multi ? `<button type="button" class="chip-btn small" data-act="prev">◀</button><span class="ps-file-slide-count" data-role="count">1/${images.length}</span><button type="button" class="chip-btn small" data-act="next">▶</button>` : ""}
          ${showGrid ? `<button type="button" class="chip-btn small" data-act="grid" title="Lihat semua halaman sebagai mini-preview">🔳</button>` : ""}
          <button type="button" class="chip-btn small" data-act="play">▶️</button>
          ${isYt ? `<button type="button" class="chip-btn small" data-act="bg" title="Putar sebagai audio latar (video disembunyikan)">🎧</button>` : ""}
          ${!isYt ? `<button type="button" class="chip-btn small" data-act="copyname" title="Salin nama file ini">📋</button>` : ""}
          <button type="button" class="chip-btn small" data-act="addcol" title="${isYt ? "Tambahkan video yang sedang ditampilkan ke Kumpulan Ayat (kolom kiri)" : "Tambahkan halaman yang sedang ditampilkan ke Kumpulan Ayat (kolom kiri)"}">➕ Daftar</button>
          ${multi && !isYt ? `<button type="button" class="chip-btn small" data-act="addcolall" title="Tambahkan SEMUA ${images.length} halaman berkas ini ke Kumpulan Ayat sekaligus, sebagai ${images.length} item terpisah -- supaya panah/stylus bisa maju satu-per-satu lewat semua halamannya saat tayang">➕ Daftar Semua</button>` : ""}
          ${!isYt ? `<button type="button" class="chip-btn small" data-act="download" title="Unduh halaman yang sedang ditampilkan sebagai gambar">⬇️</button>` : ""}
          ${item.originalFile ? `<button type="button" class="chip-btn small" data-act="downloadOriginal" title="Unduh file PDF ASLI (utuh, bukan gambar per halaman)">⬇️ PDF Asli</button>` : ""}
          ${item.driveFileId ? `<button type="button" class="chip-btn small" data-act="publiclink" title="${item.publicUrl ? "Lihat/salin link publik, atau cabut supaya jadi privat lagi" : "Buat link Drive yang bisa dibuka SIAPA SAJA lewat browser mana pun, tanpa login ke aplikasi ini"}">${item.publicUrl ? "🔓 Link Publik" : "🔗 Buat Link Publik"}</button>` : ""}
          ${item.driveFileId ? `<button type="button" class="chip-btn small danger" data-act="deldrive" title="Hapus PERMANEN dari Drive (bukan cuma dari daftar ini)">🗑️ Hapus dari Drive</button>` : ""}
          <button type="button" class="chip-btn small danger" data-act="del">✖️</button>
        </span>`;
      itemWrap.appendChild(row);
      // BARU (5 Sep 2026) -- "🔗 Buat Link Publik" / "🔓 Link Publik".
      // Lihat catatan keamanan panjang di setDriveFileSharingForUser_()
      // (apps-script/Code.gs): sekali dibuat publik, SIAPA PUN yang tahu
      // link itu bisa membukanya lewat browser mana pun TANPA login ke
      // aplikasi ini, sampai dicabut lagi lewat tombol yang sama (ketik
      // "cabut" di kotak yang muncul). Beda dari media_file (endpoint
      // internal aplikasi) yang selalu dicek username-nya dulu.
      const publicLinkBtn = row.querySelector('[data-act="publiclink"]');
      if (publicLinkBtn) publicLinkBtn.addEventListener("click", async () => {
        if (item.publicUrl) {
          const choice = prompt(
            `Link publik "${item.name}" (bisa dibuka siapa saja lewat browser mana pun, tanpa login ke aplikasi):\n\n${item.publicUrl}\n\nKetik "cabut" lalu OK untuk menonaktifkan link ini (jadi privat lagi). Biarkan seperti ini lalu OK/Batal untuk sekadar menutup kotak ini (link tidak berubah).`,
            item.publicUrl
          );
          if (choice === null || choice.trim().toLowerCase() !== "cabut") return;
          publicLinkBtn.disabled = true;
          publicLinkBtn.textContent = "⏳ Mencabut…";
          const res = await setMediaPublicLink(username, item.driveFileId, false);
          publicLinkBtn.disabled = false;
          if (!res || !res.ok) {
            alert("Gagal mencabut link publik: " + ((res && res.error) || "Terjadi kesalahan tidak dikenal."));
            publicLinkBtn.textContent = "🔓 Link Publik";
            return;
          }
          item.publicUrl = null;
          item.updatedAt = new Date().toISOString();
          if (typeof LocalDB !== "undefined") await LocalDB.putMediaItem(item).catch(() => {});
          alert(`Link publik "${item.name}" sudah dicabut -- sekarang privat lagi (hanya bisa diakses lewat aplikasi seperti sebelumnya).`);
          renderMediaList();
          return;
        }
        if (!confirm(`Buat link publik untuk "${item.name}"?\n\nSiapa pun yang punya link ini nanti bisa membukanya LANGSUNG lewat browser apa pun (komputer/HP, tidak perlu login ke aplikasi ini) -- tidak ada kadaluarsa otomatis, tapi bisa dicabut lagi kapan saja lewat tombol yang sama.`)) return;
        publicLinkBtn.disabled = true;
        publicLinkBtn.textContent = "⏳ Membuat…";
        const res = await setMediaPublicLink(username, item.driveFileId, true);
        publicLinkBtn.disabled = false;
        if (!res || !res.ok) {
          alert("Gagal membuat link publik: " + ((res && res.error) || "Terjadi kesalahan tidak dikenal."));
          publicLinkBtn.textContent = "🔗 Buat Link Publik";
          return;
        }
        item.publicUrl = res.url;
        item.updatedAt = new Date().toISOString();
        if (typeof LocalDB !== "undefined") await LocalDB.putMediaItem(item).catch(() => {});
        if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
          navigator.clipboard.writeText(res.url).catch(() => {});
          alert(`Link publik berhasil dibuat & disalin ke clipboard:\n${res.url}`);
        } else {
          alert(`Link publik berhasil dibuat:\n${res.url}`);
        }
        renderMediaList();
      });
      const deleteFromDriveBtn = row.querySelector('[data-act="deldrive"]');
      if (deleteFromDriveBtn) deleteFromDriveBtn.addEventListener("click", async () => {
        // BARU (27 Agu 2026) -- lihat catatan panjang di
        // requestDeleteMediaFromDrive()/getMediaFileUsers() (js/collections.js)
        // & MEDIA_OWNERSHIP_SHEET (apps-script/Code.gs). Alur:
        //   1. Tanya server dulu siapa saja yang masih pakai file ini
        //      (rantai salinan hasil Tahap 5), supaya operator TAHU
        //      sebelum menekan "Ya, hapus" -- bukan cuma "yakin?" polos.
        //   2. Kalau operator ADALAH pengunggah pertama: langsung
        //      terhapus dari Drive begitu dikonfirmasi.
        //   3. Kalau BUKAN: hanya jadi PERMINTAAN tertunda, menunggu
        //      pengunggah pertama menyetujui (lihat kartu 🔔 di atas).
        deleteFromDriveBtn.disabled = true;
        deleteFromDriveBtn.textContent = "⏳ Memeriksa…";
        const info = await getMediaFileUsers(item.driveFileId);
        deleteFromDriveBtn.disabled = false;
        deleteFromDriveBtn.textContent = "🗑️ Hapus dari Drive";
        const others = (info && info.users || []).filter((u) => String(u.owner).toLowerCase() !== String(username).toLowerCase());
        let msg = `Hapus PERMANEN "${item.name}" dari Drive?\n\nTindakan ini TIDAK BISA dibatalkan.`;
        if (others.length) {
          msg += `\n\nBerkas ini juga dipakai oleh: ${others.map((u) => u.owner).join(", ")}.`;
        }
        const originalOwner = info && info.originalOwner;
        const isOriginalOwner = !originalOwner || String(originalOwner).toLowerCase() === String(username).toLowerCase();
        if (!isOriginalOwner) {
          msg += `\n\nAnda BUKAN pengunggah pertama berkas ini (pengunggah pertama: ${originalOwner}) -- permintaan Anda akan MENUNGGU PERSETUJUAN mereka dulu, tidak langsung terhapus.`;
        }
        if (!confirm(msg)) return;
        let reason = "";
        if (!isOriginalOwner) reason = prompt("Alasan (opsional, akan dilihat oleh pengunggah pertama):", "") || "";
        deleteFromDriveBtn.disabled = true;
        deleteFromDriveBtn.textContent = "⏳ Mengirim…";
        const res = await requestDeleteMediaFromDrive(username, item.driveFileId, item.name, reason);
        if (!res || !res.ok) {
          alert("Gagal: " + ((res && res.error) || "Terjadi kesalahan tidak dikenal."));
          deleteFromDriveBtn.disabled = false;
          deleteFromDriveBtn.textContent = "🗑️ Hapus dari Drive";
          return;
        }
        if (res.deleted) {
          alert(`"${item.name}" sudah dihapus permanen dari Drive.`);
        } else if (res.pending) {
          alert(`Permintaan hapus sudah dikirim ke pengunggah pertama (${res.originalOwner}) -- menunggu persetujuan mereka.`);
        }
        renderMediaList();
      });
      const downloadOriginalBtn = row.querySelector('[data-act="downloadOriginal"]');
      if (downloadOriginalBtn) downloadOriginalBtn.addEventListener("click", () => {
        const a = document.createElement("a");
        a.href = item.originalFile;
        a.download = (item.sourceFileName || item.name || "berkas").replace(/\.pdf$/i, "") + ".pdf";
        document.body.appendChild(a);
        a.click();
        a.remove();
      });
      const countEl = row.querySelector('[data-role="count"]');
      function updateCount() { if (countEl) countEl.textContent = `${idx + 1}/${images.length}`; }
      function doSend() {
        const url = images[idx];
        if (!url) return;
        if (isYt) { rawPost({ type: "youtube", embedUrl: url }); renderStudioPreview({ type: "youtube", embedUrl: url }); }
        else { rawPost({ type: "slide", imageUrl: url }); renderStudioPreview({ type: "slide", imageUrl: url }); }
      }
      row.querySelector('[data-act="play"]').addEventListener("click", () => stageOrSend(item.name, item.name, doSend));
      const bgBtn = row.querySelector('[data-act="bg"]');
      if (bgBtn) bgBtn.addEventListener("click", () => {
        const url = images[idx];
        if (url && typeof window.playAsYtBackground === "function") window.playAsYtBackground(url, item.name);
      });
      const prevBtn = row.querySelector('[data-act="prev"]');
      const nextBtn = row.querySelector('[data-act="next"]');
      let thumbApi = null;
      // ◀ ▶ pindah slide/video LANGSUNG (juga saat live di mode dual
      // monitor) -- ini yang dipakai untuk "geser ke video berikutnya"
      // saat presentasi sedang berjalan, sama seperti slide gambar/PDF.
      if (prevBtn) prevBtn.addEventListener("click", () => { window.__psNavDir = { dir: "prev", t: Date.now() }; idx = (idx - 1 + images.length) % images.length; updateCount(); doSend(); if (thumbApi) thumbApi.refreshActive(); });
      if (nextBtn) nextBtn.addEventListener("click", () => { window.__psNavDir = { dir: "next", t: Date.now() }; idx = (idx + 1) % images.length; updateCount(); doSend(); if (thumbApi) thumbApi.refreshActive(); });
      // "📋" Salin NAMA FILE saja (bukan isinya -- PDF/gambar/Word tidak
      // punya bentuk teks yang masuk akal buat disalin, cuma namanya yang
      // berguna, mis. buat ditempel ke rundown acara). Nama yang disalin =
      // nama file ASLI saat diunggah (sourceFileName) kalau ada, jatuh ke
      // nama simpanan (item.name) kalau tidak.
      const copyNameBtn = row.querySelector('[data-act="copyname"]');
      if (copyNameBtn) copyNameBtn.addEventListener("click", () => {
        copyTextWithFeedback(item.sourceFileName || item.name, copyNameBtn);
      });
      // "➕ Daftar" -- BARU (27 Agu 2026), lihat addMediaToCollection()
      // (js/collections.js) & catatan panjang di atasnya untuk kenapa
      // ini dulu tidak ada sama sekali (celah yang dilaporkan pengguna:
      // "+ Daftar" di tab File cuma menyimpan ke Media Tersimpan, tidak
      // pernah masuk ke Kumpulan Ayat, beda dari Kidung yang langsung
      // bisa). Menambahkan HALAMAN YANG SEDANG AKTIF (idx saat tombol
      // diklik, sama seperti "⬇️" download halaman aktif) -- kalau mau
      // beberapa halaman PDF ini masuk semua, klik ◀ ▶ dulu ke halaman
      // lain lalu klik "➕ Daftar" lagi untuk tiap halaman yang diinginkan.
      const addColBtn = row.querySelector('[data-act="addcol"]');
      if (addColBtn) addColBtn.addEventListener("click", async () => {
        if (typeof addMediaToCollection !== "function") return;
        const sel = el("psCollectionSelect");
        const name = (sel && sel.value && typeof loadCollections === "function" && loadCollections(username)[sel.value])
          ? loadCollections(username)[sel.value].name
          : await promptCollectionName(username);
        if (!name) return;
        addMediaToCollection(username, name, item, idx);
        if (typeof renderCollectionSelect === "function") renderCollectionSelect();
        addColBtn.textContent = "✅ Ditambahkan";
        setTimeout(() => { addColBtn.textContent = "➕ Daftar"; }, 1200);
      });
      // "➕ Daftar Semua" -- BARU (12 Sep 2026). Keluhan pengguna: stylus/panah
      // presentasi cuma bisa maju-mundur SEDIKIT (sebanyak item lain di Kumpulan
      // Ayat) karena PDF banyak-halaman biasanya cuma masuk sebagai 1 item lewat
      // "➕ Daftar" di atas (cuma halaman aktif saat itu, lihat catatan panjang
      // di addMediaToCollection(), js/collections.js). Tombol ini memanggil
      // addMediaToCollection() BERULANG untuk SETIAP halaman (pageIndex 0..N-1)
      // sehingga tiap halaman jadi item playlist sendiri-sendiri -- setelah ini,
      // panah kanan/kiri & stylus (wirePlaylistKeyNav(), lihat catatan di sana)
      // otomatis bisa geser satu-per-satu lewat SEMUA halaman berkas ini.
      const addColAllBtn = row.querySelector('[data-act="addcolall"]');
      if (addColAllBtn) addColAllBtn.addEventListener("click", async () => {
        if (typeof addMediaToCollection !== "function") return;
        const sel = el("psCollectionSelect");
        const name = (sel && sel.value && typeof loadCollections === "function" && loadCollections(username)[sel.value])
          ? loadCollections(username)[sel.value].name
          : await promptCollectionName(username);
        if (!name) return;
        if (!confirm(`Tambahkan SEMUA ${images.length} halaman "${item.name}" ke kumpulan "${name}"?\n\nIni akan membuat ${images.length} item terpisah (satu per halaman) di kumpulan itu.`)) return;
        for (let i = 0; i < images.length; i++) {
          addMediaToCollection(username, name, item, i);
        }
        if (typeof renderCollectionSelect === "function") renderCollectionSelect();
        addColAllBtn.textContent = "✅ Ditambahkan";
        setTimeout(() => { addColAllBtn.textContent = "➕ Daftar Semua"; }, 1200);
      });
      // "⬇️" Unduh halaman/gambar yang SEDANG ditampilkan (idx saat ini).
      // PENTING: untuk PDF yang diunggah, aplikasi ini menyimpan hasil
      // RENDER tiap halaman sebagai gambar (lihat catatan "images" di
      // js/collections.js) -- BUKAN berkas .pdf aslinya (tidak disimpan
      // sama sekali, supaya tidak boros ruang IndexedDB). Jadi unduhan
      // untuk item PDF akan berbentuk gambar per halaman (.png), bukan
      // file .pdf utuh -- ini keterbatasan yang disengaja, bukan bug.
      const downloadBtn = row.querySelector('[data-act="download"]');
      if (downloadBtn) downloadBtn.addEventListener("click", () => {
        const url = images[idx];
        if (!url) return;
        const a = document.createElement("a");
        a.href = url;
        const base = (item.sourceFileName || item.name || "berkas").replace(/\.(pdf|docx?|pptx?)$/i, "");
        const ext = (url.match(/^data:image\/(\w+)/) || [, "png"])[1];
        a.download = multi ? `${base} - hal ${idx + 1}.${ext}` : `${base}.${ext}`;
        document.body.appendChild(a);
        a.click();
        a.remove();
      });
      const gridBtn = row.querySelector('[data-act="grid"]');
      if (gridBtn && showGrid) {
        const gridWrap = document.createElement("div");
        gridWrap.className = "ps-thumbgrid";
        gridWrap.hidden = true;
        itemWrap.appendChild(gridWrap);
        thumbApi = wireThumbGrid(gridWrap, images, gridBtn, () => idx, (i) => { idx = i; updateCount(); doSend(); });
      }
      row.querySelector('[data-act="del"]').addEventListener("click", async () => {
        if (!confirm(`Hapus "${item.name}" dari Media Tersimpan?`)) return;
        await removeMediaItem(username, item.id);
        renderMediaList();
      });
      wrap.appendChild(itemWrap);

      // Daftar judul + durasi tiap video (khusus item YouTube yang disimpan
      // dengan videoLabels -- lihat addMediaItem() di js/collections.js).
      // Ditaruh sebagai sub-baris di bawah nama item, supaya operator bisa
      // langsung lihat judul & durasi TANPA harus klik ◀ ▶ satu-satu dulu.
      // Klik salah satu baris = langsung tayang video itu (sama seperti ▶ ▶).
      if (isYt && item.videoLabels && item.videoLabels.length) {
        const sub = document.createElement("div");
        sub.className = "ps-yt-sublist";
        item.videoLabels.forEach((lbl, i) => {
          const subRow = document.createElement("div");
          subRow.className = "ps-yt-subrow-wrap";
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "ps-yt-subrow";
          btn.innerHTML = `<span class="ps-yt-subrow-title">${i + 1}. ${escapeHtml(lbl.title || `Video ${i + 1}`)}</span>${lbl.durationLabel ? `<span class="ps-yt-subrow-dur">${escapeHtml(lbl.durationLabel)}</span>` : ""}`;
          btn.addEventListener("click", () => {
            idx = i;
            updateCount();
            stageOrSend(item.name, item.name, doSend);
          });
          subRow.appendChild(btn);
          const subBg = document.createElement("button");
          subBg.type = "button";
          subBg.className = "ps-yt-subrow-bg";
          subBg.title = "Putar sebagai audio latar (video disembunyikan)";
          subBg.textContent = "🎧";
          subBg.addEventListener("click", () => {
            const url = images[i];
            if (url && typeof window.playAsYtBackground === "function") window.playAsYtBackground(url, lbl.title || item.name);
          });
          subRow.appendChild(subBg);
          sub.appendChild(subRow);
        });
        itemWrap.appendChild(sub);
      }
    });
  }

  // ------------------------------------------------------------
  // Pengumuman (kiri) -- judul 1 baris + isi, sisip ke Kumpulan Ayat
  // sebagai teks bebas (disimpan lewat mekanisme "Tulisan Bebas" yang
  // sudah ada di js/presentation.js supaya muncul juga di daftar itu).
  // ------------------------------------------------------------
  // BARU (7 Sep 2026, permintaan operator) -- rata teks pengumuman
  // dipertahankan di sini (bukan cuma dibaca sekali dari tombol), supaya
  // sisa fungsi (mis. renderStudioPreview di tempat lain) bisa ikut
  // memakainya kalau perlu di kemudian hari. "center" = bawaan lama.
  let psAnnAlign_ = "center";
  function wireAnnouncement() {
    if (el("psAnnClearBtn")) {
      el("psAnnClearBtn").addEventListener("click", () => {
        if (el("psAnnTitle")) el("psAnnTitle").value = "";
        if (el("psAnnBody")) el("psAnnBody").value = "";
      });
    }
    if (el("psAnnInsertBtn")) {
      el("psAnnInsertBtn").addEventListener("click", async () => {
        const title = (el("psAnnTitle") && el("psAnnTitle").value.trim()) || "";
        const body = (el("psAnnBody") && el("psAnnBody").value.trim()) || "";
        if (!title && !body) return;
        const full = title ? `${title}\n\n${body}` : body;
        // PERBAIKAN (12 Sep 2026, laporan operator: "klik ke kumpulan ayat,
        // ternyata tidak tersimpan") -- tombol ini BERTULISKAN "Sisipkan ke
        // Kumpulan Ayat" tapi SEBELUMNYA cuma menyimpan ke daftar "Tulisan
        // Bebas" terpisah (SAVED_KEY di js/presentation.js, localStorage
        // per perangkat, TIDAK tersinkron & TIDAK muncul di tab "📚
        // Kumpulan Ayat" sama sekali) -- itu sebabnya operator tidak
        // menemukannya lagi di sana. SEKARANG ditambahkan LANGSUNG ke
        // kumpulan yang sedang dipilih di dropdown #psCollectionSelect
        // (persis pola addColBtn tab File, lihat sekitar baris 3880) lewat
        // addAnnouncementToCollection() (js/collections.js) -- item masuk
        // sebagai type \"announcement\" beneran (judul & isi terpisah,
        // ditampilkan tebal di Layar 2 saat dikirim ulang), otomatis ikut
        // tersinkron ke akun operator. Kalau belum ada kumpulan yang
        // dipilih, operator diminta nama kumpulan dulu (promptCollectionName,
        // sama seperti tombol "➕ Daftar" di tab lain).
        if (typeof addAnnouncementToCollection === "function") {
          const username = typeof currentUser !== "undefined" ? currentUser : null;
          const sel = el("psCollectionSelect");
          const colName = (sel && sel.value && typeof loadCollections === "function" && loadCollections(username)[sel.value])
            ? loadCollections(username)[sel.value].name
            : await promptCollectionName(username);
          if (colName) {
            addAnnouncementToCollection(username, colName, body, title);
            if (typeof renderCollectionSelect === "function") renderCollectionSelect();
            const btn = el("psAnnInsertBtn");
            if (btn) {
              const original = btn.textContent;
              btn.textContent = "✅ Masuk Daftar";
              setTimeout(() => { btn.textContent = original; }, 1200);
            }
          }
        }
        // Tetap juga disimpan ke daftar "Tulisan Bebas" lama (dipakai di
        // panel ⋮ sederhana/HP, lihat js/presentation.js) -- supaya alur
        // lama yang sudah terbiasa dipakai operator tidak hilang.
        if (el("presentFreeText")) el("presentFreeText").value = full;
        if (el("presentSaveFreeTextBtn")) el("presentSaveFreeTextBtn").click();
        // BARU (7 Sep 2026) -- ikut kirim rata teks yang sedang dipilih
        // (lihat tombol data-ann-align & applyTheme-nya di present.html,
        // kind "text").
        // BARU (7 Sep 2026, permintaan operator) -- judul (kalau diisi)
        // dikirim TERPISAH lewat annTitle/annBody supaya Layar 2 bisa
        // menampilkannya lebih besar & tebal daripada isi pengumuman
        // (lihat kind "text" di present.html). `text` (gabungan lama)
        // tetap ikut dikirim sebagai cadangan untuk penerima yang belum
        // paham field baru ini. CATATAN: kalau pengumuman ini nanti
        // dikirim ULANG dari daftar "Kumpulan Ayat" tersimpan (tombol
        // 📤 Kirim), judul TIDAK ikut tebal lagi -- yang tersimpan di
        // situ cuma teks gabungan biasa (lihat sendFreeText() di js/
        // presentation.js), belum menyimpan mana bagian judulnya.
        // book173 (17 Okt 2026, permintaan operator): "Sisipkan ke Kumpulan Ayat" HANYA menyimpan -- TIDAK lagi
        // langsung menayangkan ke Layar 2 (dulu menimpa isi yang sedang tampil). Mau tampil sekarang: tombol
        // "📺 Tayangkan sekarang" di sebelahnya, atau klik itemnya di Kumpulan Ayat.
      });
    }
    // BARU (book198, permintaan operator) -- CARA TAMPIL Announcement: Ganti layar (lama) / Tumpuk / Sisakan ruang, posisi Atas/Tengah/Bawah, warna.
    // Pengaturan disimpan (localStorage "ps_ann_overlay_v1") & dipakai juga saat item Pengumuman di Kumpulan Ayat ditayangkan.
    const ANN_OV_KEY = "ps_ann_overlay_v1";
    const annOvIds = { mode: "psAnnMode", pos: "psAnnPos", maxH: "psAnnMaxH", bg: "psAnnBg", alpha: "psAnnAlpha", fg: "psAnnFg" };
    function annOvLoad_() { try { return JSON.parse(localStorage.getItem(ANN_OV_KEY) || "{}") || {}; } catch (e) { return {}; } }
    function annOvRead_() {
      const o = Object.assign({ mode: "replace", pos: "top", maxH: "30", bg: "#b31b1b", alpha: "90", fg: "#ffffff" }, annOvLoad_());
      return { mode: o.mode, pos: o.pos, maxH: Number(o.maxH) || 30, bg: o.bg, alpha: (Number(o.alpha) || 90) / 100, color: o.fg };
    }
    window.__psAnnOv = { read: annOvRead_ };
    (function initAnnOvUi_() {
      const o = Object.assign({ mode: "replace", pos: "top", maxH: "30", bg: "#b31b1b", alpha: "90", fg: "#ffffff" }, annOvLoad_());
      Object.keys(annOvIds).forEach((k) => {
        const c = el(annOvIds[k]); if (!c) return;
        c.value = o[k];
        c.addEventListener("change", () => { const cur = annOvLoad_(); cur[k] = c.value; try { localStorage.setItem(ANN_OV_KEY, JSON.stringify(cur)); } catch (e) { /* abaikan */ } });
        c.addEventListener("input", () => { const cur = annOvLoad_(); cur[k] = c.value; try { localStorage.setItem(ANN_OV_KEY, JSON.stringify(cur)); } catch (e) { /* abaikan */ } });
      });
      if (el("psAnnCloseOv")) el("psAnnCloseOv").addEventListener("click", () => rawPost({ type: "annoverlay", show: false }));
    })();
    if (el("psAnnShowBtn")) {
      // book234 -- dipisah jadi annSendNow_(title, body) supaya 📺 Tayangkan sekarang DAN 👁️ Pratinjau memakai jalur yang SAMA.
      const annSendNow_ = (title, body) => {
        const full = title ? `${title}\n\n${body}` : body;
        const ov = annOvRead_();
        if (ov.mode !== "replace") { // book198: pita tumpuk / sisakan ruang -- isi layar TIDAK diganti
          rawPost({ type: "annoverlay", show: true, text: full, pos: ov.pos, mode: ov.mode, bg: ov.bg, alpha: ov.alpha, color: ov.color, maxH: ov.maxH, align: psAnnAlign_ === "justify" ? "center" : psAnnAlign_ });
          return;
        }
        post({ type: "text", text: full, align: psAnnAlign_, annTitle: title, annBody: body });
      };
      const annRead_ = () => ({ title: (el("psAnnTitle") && el("psAnnTitle").value.trim()) || "", body: (el("psAnnBody") && el("psAnnBody").value.trim()) || "" });
      el("psAnnShowBtn").addEventListener("click", () => { const a = annRead_(); if (!a.title && !a.body) return; annSendNow_(a.title, a.body); });
      if (el("psAnnPreviewBtn")) el("psAnnPreviewBtn").addEventListener("click", () => {
        const a = annRead_(); if (!a.title && !a.body) return;
        stageNext(a.title || "Pengumuman", a.title ? a.title + "\n\n" + a.body : a.body, () => annSendNow_(a.title, a.body));
      });
    }
    // ---- Rata teks (kiri/tengah/kanan/justify) ----
    const alignBtns = Array.from(document.querySelectorAll("[data-ann-align]"));
    alignBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        psAnnAlign_ = btn.dataset.annAlign;
        alignBtns.forEach((b) => b.classList.toggle("active", b === btn));
      });
    });
    // ---- Grid ikon siap-pakai: buka/tutup + sisip di posisi kursor ----
    // Menyisipkan lewat document.execCommand("insertText") KALAU tersedia
    // (mempertahankan riwayat undo/redo bawaan textarea, mis. Ctrl+Z),
    // jatuh ke potong-tempel manual value kalau tidak didukung browser.
    // Fokus textarea SENGAJA dikembalikan & posisi kursor dipindah ke
    // SESUDAH ikon yang baru disisipkan supaya klik ikon berturut-turut
    // menyisip berurutan (bukan semua menumpuk di posisi yang sama).
    if (el("psAnnIconToggleBtn") && el("psAnnIconGrid")) {
      el("psAnnIconToggleBtn").addEventListener("click", () => {
        el("psAnnIconGrid").hidden = !el("psAnnIconGrid").hidden;
      });
    }
    // BARU (7 Sep 2026, permintaan operator: "bendera diperbanyak sampai
    // 250 negara") -- kotak cari KHUSUS bendera (di antara ratusan ikon
    // lain, cuma bendera yang sebanyak ini, jadi cukup filter yang ini
    // saja) -- mengetik nama negara ATAU kode 2-huruf (mis. "jp" untuk
    // Jepang) langsung menyaring `.ps-flag-btn` berdasarkan atribut
    // `title`-nya (yang sudah berisi "Nama Negara (KODE)").
    if (el("psAnnFlagSearch")) {
      el("psAnnFlagSearch").addEventListener("input", () => {
        const q = el("psAnnFlagSearch").value.trim().toLowerCase();
        document.querySelectorAll(".ps-flag-btn").forEach((btn) => {
          const title = (btn.getAttribute("title") || "").toLowerCase();
          btn.style.display = !q || title.includes(q) ? "" : "none";
        });
      });
    }
    document.querySelectorAll(".ps-ann-icon-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const body = el("psAnnBody");
        if (!body) return;
        const icon = btn.dataset.icon;
        body.focus();
        const start = body.selectionStart ?? body.value.length;
        const end = body.selectionEnd ?? body.value.length;
        if (document.execCommand && document.execCommand("insertText", false, icon)) {
          // berhasil lewat execCommand -- undo/redo bawaan tetap jalan
        } else {
          body.value = body.value.slice(0, start) + icon + body.value.slice(end);
          const pos = start + icon.length;
          body.setSelectionRange(pos, pos);
        }
      });
    });
    // ---- Salin judul+isi ke clipboard ----
    if (el("psAnnCopyBtn")) {
      el("psAnnCopyBtn").addEventListener("click", async () => {
        const title = (el("psAnnTitle") && el("psAnnTitle").value.trim()) || "";
        const body = (el("psAnnBody") && el("psAnnBody").value.trim()) || "";
        const full = title ? `${title}\n\n${body}` : body;
        if (!full) return;
        const btn = el("psAnnCopyBtn");
        const original = btn.textContent;
        try {
          await navigator.clipboard.writeText(full);
          btn.textContent = "✅ Tersalin";
        } catch (e) {
          // Fallback kalau Clipboard API diblokir (mis. bukan HTTPS/izin
          // ditolak) -- textarea sementara + execCommand("copy") lama.
          const tmp = document.createElement("textarea");
          tmp.value = full;
          tmp.style.position = "fixed";
          tmp.style.opacity = "0";
          document.body.appendChild(tmp);
          tmp.select();
          try { document.execCommand("copy"); btn.textContent = "✅ Tersalin"; }
          catch (e2) { btn.textContent = "⚠️ Gagal salin"; }
          document.body.removeChild(tmp);
        }
        setTimeout(() => { btn.textContent = original; }, 1500);
      });
    }
    wireAnnouncementQuickPhrases_();
    wireAnnouncementTemplates_();
  }

  // ------------------------------------------------------------
  // BARU (7 Sep 2026, permintaan operator) -- baris cepat siap-pakai
  // (mis. "✅ Bawa Buku") -- SAMA POLA dengan grid ikon (.ps-ann-icon-btn)
  // di atas: menyisipkan 1 baris teks ke posisi kursor di psAnnBody, TIDAK
  // menimpa isi yang sudah ada. Daftar tombolnya sendiri cukup diedit
  // langsung di index.html (elemen [data-ann-quick]) -- tidak perlu
  // disimpan/dihapus lewat UI karena ini cuma "potongan cepat", beda
  // dari Template Pengumuman (wireAnnouncementTemplates_ di bawah) yang
  // memang dirancang untuk ditambah/dihapus bebas oleh operator.
  // ------------------------------------------------------------
  function wireAnnouncementQuickPhrases_() {
    document.querySelectorAll("[data-ann-quick]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const body = el("psAnnBody");
        if (!body) return;
        const line = btn.dataset.annQuick || "";
        body.focus();
        const start = body.selectionStart ?? body.value.length;
        const end = body.selectionEnd ?? body.value.length;
        // Selalu mulai di baris baru kalau kotak isi sudah ada teks
        // sebelumnya & kursor tidak persis di awal baris kosong --
        // supaya baris cepat tidak menyambung ke tengah baris lain.
        const needsNewline = body.value.length > 0 && start > 0 && body.value[start - 1] !== "\n";
        const insert = (needsNewline ? "\n" : "") + line;
        if (document.execCommand && document.execCommand("insertText", false, insert)) {
          // berhasil lewat execCommand -- undo/redo bawaan tetap jalan
        } else {
          body.value = body.value.slice(0, start) + insert + body.value.slice(end);
          const pos = start + insert.length;
          body.setSelectionRange(pos, pos);
        }
      });
    });
  }

  // ------------------------------------------------------------
  // BARU (7 Sep 2026 v2, permintaan operator: "mau di buat bisa dibuka
  // di beda handphone") -- Template Pengumuman SEKARANG disimpan lewat
  // mekanisme Kumpulan Ayat yang SUDAH ADA (js/collections.js + js/
  // sync.js + apps-script/Code.gs) -- BUKAN localStorage terpisah lagi
  // seperti versi sebelumnya. Semua template masuk ke 1 kumpulan
  // bernama tetap ANN_TEMPLATE_COLLECTION_NAME di bawah. Karena
  // Kumpulan Ayat memang SUDAH tersinkron ke Google Sheet per akun
  // (Sync.pushCollection/pullCollections, lihat js/collections.js),
  // template ini OTOMATIS ikut muncul di HP/laptop lain -- ASAL:
  //   1) operator LOGIN dengan akun yang sama di kedua perangkat
  //      (bukan mode Tamu -- lihat js/guest.js), dan
  //   2) perangkat kedua sempat menekan sinkron ulang Kumpulan Ayat
  //      (otomatis saat buka app kalau online, sama seperti kumpulan
  //      ayat/kidung lain -- lihat refreshCollectionsFromRemote() di
  //      js/collections.js).
  // Kalau operator sedang mode Tamu, tetap tersimpan lokal saja di
  // perangkat itu (localStorage biasa) -- SAMA seperti kumpulan lain
  // saat Tamu -- baru ikut sinkron begitu login.
  //
  //  Item disimpan sebagai {type:"announcement", text, title, tplName}
  //  -- `tplName` field TAMBAHAN (di luar 3 field standar item
  //  pengumuman) khusus dipakai daftar ini sebagai label; kode LAIN
  //  yang membaca kumpulan (mis. renderCollectionList di js/app.js)
  //  otomatis mengabaikan field yang tidak dikenalnya, jadi aman.
  // ------------------------------------------------------------
  const ANN_TEMPLATE_COLLECTION_NAME = "🗂️ Template Pengumuman";

  function _annTplUsername_() {
    return typeof currentUser !== "undefined" ? currentUser : null;
  }
  function _annTplCollection_() {
    const username = _annTplUsername_();
    const collections = loadCollections(username);
    const id = _findCollectionIdByName(collections, ANN_TEMPLATE_COLLECTION_NAME);
    return { username, id, col: id ? collections[id] : null };
  }
  function escapeHtmlAnn_(s) {
    return String(s || "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }
  function renderAnnTemplateList_() {
    const wrap = el("psAnnTemplateList");
    if (!wrap) return;
    const { col } = _annTplCollection_();
    const items = (col && col.items) ? col.items : [];
    if (!items.length) {
      wrap.innerHTML = '<p class="present-saved-empty">Belum ada template tersimpan. Ketik judul/isi di atas, beri nama, lalu tekan "💾 Simpan sebagai Template". Login supaya template ikut tersinkron ke HP/laptop lain.</p>';
      return;
    }
    wrap.innerHTML = "";
    items.forEach((tpl, index) => {
      if (tpl.type !== "announcement") return; // jaga-jaga isi campuran kalau nama kumpulan kebetulan dipakai manual juga
      const name = tpl.tplName || tpl.title || (tpl.text || "").slice(0, 30) || "Tanpa nama";
      const row = document.createElement("div");
      row.className = "present-saved-row";
      const previewSrc = tpl.title ? `${tpl.title} — ${tpl.text}` : (tpl.text || "");
      const preview = previewSrc.length > 60 ? previewSrc.slice(0, 60) + "…" : previewSrc;
      row.innerHTML = `
        <span class="present-saved-text" title="${escapeHtmlAnn_(previewSrc)}"><b>${escapeHtmlAnn_(name)}</b> -- ${escapeHtmlAnn_(preview)}</span>
        <span class="present-saved-actions">
          <button type="button" class="chip-btn small primary" data-act="send">📤 Tampilkan</button>
          <button type="button" class="chip-btn small" data-act="load">✏️ Muat</button>
          <button type="button" class="chip-btn small danger" data-act="del">🗑️</button>
        </span>`;
      row.querySelector('[data-act="load"]').addEventListener("click", () => {
        if (el("psAnnTitle")) el("psAnnTitle").value = tpl.title || "";
        if (el("psAnnBody")) el("psAnnBody").value = tpl.text || "";
        if (el("psAnnTemplateName")) el("psAnnTemplateName").value = name;
      });
      row.querySelector('[data-act="send"]').addEventListener("click", () => {
        const full = tpl.title ? `${tpl.title}\n\n${tpl.text}` : tpl.text;
        post({ type: "text", text: full, align: psAnnAlign_, annTitle: tpl.title || "", annBody: tpl.text || "" });
      });
      row.querySelector('[data-act="del"]').addEventListener("click", () => {
        if (!confirm(`Hapus template "${name}"?`)) return;
        const { username, id } = _annTplCollection_();
        if (id) removeItemFromCollection(username, id, index);
        renderAnnTemplateList_();
      });
      wrap.appendChild(row);
    });
  }
  function wireAnnouncementTemplates_() {
    if (el("psAnnTemplateSaveBtn")) {
      el("psAnnTemplateSaveBtn").addEventListener("click", () => {
        const nameEl = el("psAnnTemplateName");
        const title = (el("psAnnTitle") && el("psAnnTitle").value.trim()) || "";
        const body = (el("psAnnBody") && el("psAnnBody").value.trim()) || "";
        let name = (nameEl && nameEl.value.trim()) || "";
        if (!title && !body) { alert("Isi judul atau isi pengumuman dulu sebelum disimpan sebagai template."); return; }
        if (!name) name = title || body.slice(0, 30) || "Tanpa nama";
        const username = _annTplUsername_();
        addItemToCollection(username, ANN_TEMPLATE_COLLECTION_NAME, { type: "announcement", text: body, title, tplName: name });
        if (nameEl) nameEl.value = "";
        renderAnnTemplateList_();
      });
    }
    renderAnnTemplateList_();
  }

  // ------------------------------------------------------------
  // Pesan berjalan (kiri) -- dikirim sebagai "text" biasa (posisi &
  // warna diterapkan lewat theme minimal untuk tahap ini: warna teks
  // dikirim di dalam payload text, present.html memakai warna default
  // untuk versi awal ini).
  // ------------------------------------------------------------
  function wireMessage() {
    // BARU (7 Sep 2026) -- ditulis ulang, lihat catatan alur lengkapnya:
    //  1) Posisi "⬆️ Atas"  -> lapisan {type:"warta"}    (bar nempel ATAS layar)
    //  2) Posisi "⬇️ Bawah" -> lapisan {type:"footnote"} (bar nempel BAWAH layar)
    //  3) Posisi "⏺️ Tengah"-> lapisan {type:"msgmid"}   (bar nempel TENGAH layar, BARU)
    // KETIGANYA murni LAPISAN MENGAMBANG di ATAS #stage (lihat present.html,
    // applyTicker() & CSS .ticker-bar) -- TIDAK PERNAH mengganti/menghapus
    // apa pun yang sedang tayang di baliknya (ayat/kidung/YouTube/
    // pengumuman/stopwatch/timer tetap utuh). SEBELUMNYA posisi "Tengah"
    // salah kirim {type:"text"} (lewat post()) yang justru MENIMPA isi
    // utama #stage -- itu sebabnya "Tengah" terasa keliru/beda dari
    // Atas & Bawah.
    // Ganti warna ATAU pindah posisi SAAT pesan sedang tayang sekarang
    // langsung ikut berubah di Layar 2 (sebelumnya harus Stop dulu baru
    // efeknya kelihatan lain kali Tayangkan ditekan).
    function hideAllMessageBars_() {
      rawPost({ type: "warta", show: false, text: "" });
      rawPost({ type: "footnote", show: false, text: "" });
      rawPost({ type: "msgmid", show: false, text: "" });
    }
    function sendMessageNow_() {
      if (!msgRunning) return;
      const text = (el("psMsgText") && el("psMsgText").value.trim()) || "";
      if (!text) return;
      // "scroll" (lama, dipakai present.html) sekarang diturunkan dari
      // msgMode supaya tetap kompatibel: mode "scroll" => scroll=true,
      // mode "static"/"pulse" => scroll=false (keduanya diam di tempat,
      // "pulse" membedakan dirinya lewat field `mode`/`pulseSeconds`
      // terpisah di bawah, dibaca applyTicker() di present.html).
      const scroll = msgMode === "scroll";
      const payloadType = msgPos === "top" ? "warta" : msgPos === "bottom" ? "footnote" : "msgmid";
      // Sembunyikan dulu SEMUA posisi (jaga-jaga kalau operator baru saja
      // memindah posisi selagi pesan tayang) supaya tidak ada 2 bar
      // nyangkut tampil bersamaan, baru tampilkan di posisi yang benar.
      hideAllMessageBars_();
      rawPost({
        type: payloadType, show: true, text, scroll, color: msgColor,
        // BARU (7 Sep 2026) -- font & stroke/kontur huruf, lihat
        // applyTicker() di present.html.
        fontFamily: msgFont,
        stroke: msgStrokeOn ? msgStrokeColor : "",
        strokeWidth: msgStrokeWidth,
        // BARU (7 Sep 2026 v2) -- mode "pulse" (membesar 100%<->150%
        // berulang, posisi tetap) & border latar bar pesan.
        mode: msgMode,
        pulseSeconds: msgPulseSeconds,
        borderColor: msgBorderColor,
        borderWidth: msgBorderWidth,
        // BARU (8 Sep 2026) -- latar/background bar PENUH SOLID, lihat
        // catatan panjang msgBgColor di atas & applyTicker() (present.html).
        bg: msgBgColor,
        // BARU (7 Sep 2026 v3) -- kecepatan "Berjalan" (lihat rumus SAMA
        // persis di applyTicker(), present.html) & A+/A- ukuran huruf.
        scrollBaseSec: msgScrollBaseSec,
        scale: msgScale,
        timpa: !!(el("psMsgTimpa") && el("psMsgTimpa").value === "timpa"),
      });
      if (scroll) startScrollProgress_(text.length);
      else stopScrollProgress_();
    }
    // BARU (7 Sep 2026 v3, permintaan operator) -- progress bar & info
    // "lama 1 putaran" untuk mode "➡️ Berjalan", disimulasikan LOKAL di
    // Studio (present.html tidak melaporkan balik posisi animasinya
    // detik-per-detik -- tidak perlu, cukup disinkronkan dari saat
    // pesan ini dikirim, dengan rumus durasi YANG SAMA PERSIS dipakai
    // applyTicker() di present.html: max(scrollBaseSec, panjang/6)).
    function scrollDurationFor_(textLen) {
      return Math.max(4, msgScrollBaseSec, textLen / 6);
    }
    function startScrollProgress_(textLen) {
      stopScrollProgress_();
      const durSec = scrollDurationFor_(textLen);
      if (el("psMsgSpeedInfo")) el("psMsgSpeedInfo").textContent = `Lama 1 putaran penuh: ~${durSec.toFixed(1)} detik.`;
      const startedAt = Date.now();
      const fill = el("psMsgSpeedProgress");
      msgScrollProgressTimer_ = setInterval(() => {
        if (!fill) return;
        const elapsed = ((Date.now() - startedAt) / 1000) % durSec;
        fill.style.width = (elapsed / durSec) * 100 + "%";
      }, 100);
    }
    function stopScrollProgress_() {
      if (msgScrollProgressTimer_) { clearInterval(msgScrollProgressTimer_); msgScrollProgressTimer_ = null; }
      if (el("psMsgSpeedProgress")) el("psMsgSpeedProgress").style.width = "0%";
    }
    // PERBAIKAN (7 Sep 2026, laporan operator "sudah ganti teks tapi tidak
    // ikut berubah di Layar 2") -- SEBELUMNYA mengetik ulang teks pesan
    // SAAT sedang tayang tidak pernah mengirim ulang apa pun (cuma tombol
    // warna/posisi yang memanggil sendMessageNow_()) -- operator harus
    // klik warna/posisi lagi (walau sudah benar) hanya supaya teks
    // terbaru ikut terkirim. Sekarang tiap ketikan (debounce ringan)
    // langsung ikut mengirim ulang, kalau pesan sedang tayang.
    let msgInputDebounce_ = null;
    if (el("psMsgText")) {
      el("psMsgText").addEventListener("input", () => {
        if (msgInputDebounce_) clearTimeout(msgInputDebounce_);
        msgInputDebounce_ = setTimeout(sendMessageNow_, 250);
      });
    }
    // BARU (7 Sep 2026 v2) -- baris "Mode tampil" (Diam/Berjalan/Berdenyut)
    // menggantikan checkbox "Berjalan" tunggal yang lama. Klik salah satu
    // langsung berubah live di Layar 2 kalau pesan sedang tayang, dan
    // menampilkan/menyembunyikan opsi kecepatan denyut sesuai mode.
    document.querySelectorAll("#psMsgModeRow [data-mode]").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll("#psMsgModeRow [data-mode]").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        msgMode = btn.dataset.mode;
        if (el("psMsgPulseOptions")) el("psMsgPulseOptions").hidden = msgMode !== "pulse";
        if (el("psMsgSpeedOptions")) el("psMsgSpeedOptions").hidden = msgMode !== "scroll";
        sendMessageNow_();
      });
    });
    // BARU (7 Sep 2026 v3, permintaan operator "terlalu cepat") --
    // kecepatan mode "➡️ Berjalan" (Lambat/Sedang/Cepat), lihat rumus
    // scrollDurationFor_() di atas & applyTicker() (present.html, HARUS
    // tetap sama persis dengan yang di sini).
    document.querySelectorAll("#psMsgSpeedRow [data-speed-s]").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll("#psMsgSpeedRow [data-speed-s]").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        msgScrollBaseSec = Number(btn.dataset.speedS) || 12;
        sendMessageNow_();
      });
    });
    // BARU (7 Sep 2026 v3, permintaan operator) -- A+/A- KHUSUS ukuran
    // huruf 💬 Pesan (--p-msg-scale, present.html), terpisah dari A+/A-
    // ayat/kidung/pengumuman biasa (tab "🎨 Tampilan"). 50%-200%, langkah
    // 10%.
    if (el("psMsgTimpa")) el("psMsgTimpa").addEventListener("change", () => sendMessageNow_());
    function applyMsgScale_(next) {
      msgScale = Math.max(0.5, Math.min(10, Math.round(next * 10) / 10));
      if (el("psMsgScaleValue")) el("psMsgScaleValue").textContent = Math.round(msgScale * 100) + "%";
      sendMessageNow_();
    }
    if (el("psMsgScaleDec")) el("psMsgScaleDec").addEventListener("click", () => applyMsgScale_(msgScale - (msgScale > 2 ? 0.5 : 0.1)));
    if (el("psMsgScaleInc")) el("psMsgScaleInc").addEventListener("click", () => applyMsgScale_(msgScale + (msgScale >= 2 ? 0.5 : 0.1)));
    document.querySelectorAll("#psMsgPulseSpeedRow [data-pulse-s]").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll("#psMsgPulseSpeedRow [data-pulse-s]").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        msgPulseSeconds = Number(btn.dataset.pulseS) || 2;
        if (el("psMsgPulseCustom")) el("psMsgPulseCustom").value = "";
        sendMessageNow_();
      });
    });
    if (el("psMsgPulseCustomBtn")) {
      el("psMsgPulseCustomBtn").addEventListener("click", () => {
        const v = Number(el("psMsgPulseCustom") && el("psMsgPulseCustom").value);
        if (!v || v <= 0) return;
        msgPulseSeconds = v;
        document.querySelectorAll("#psMsgPulseSpeedRow [data-pulse-s]").forEach((b) => b.classList.remove("active"));
        sendMessageNow_();
      });
    }
    // BARU (7 Sep 2026 v2) -- checklist border latar bar pesan (Tanpa/
    // Merah/Putih/Biru) -- 1 aktif pada satu waktu (dipilih lewat class
    // "active", sama pola seperti Warna Teks/Posisi di atas).
    document.querySelectorAll("#psMsgBorderRow [data-border]").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll("#psMsgBorderRow [data-border]").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        msgBorderColor = btn.dataset.border;
        if (el("psMsgBorderWidthWrap")) el("psMsgBorderWidthWrap").hidden = !msgBorderColor;
        sendMessageNow_();
      });
    });
    document.querySelectorAll("#psMsgBorderWidthRow [data-border-w]").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll("#psMsgBorderWidthRow [data-border-w]").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        msgBorderWidth = Number(btn.dataset.borderW) || 4;
        sendMessageNow_();
      });
    });
    // BARU (8 Sep 2026, permintaan operator "background pesan merah
    // semua") -- checklist LATAR/BACKGROUND bar pesan PENUH SOLID
    // (Tanpa=gelap bawaan/Merah/Putih/Biru), sama pola seperti Border di
    // atas tapi ini yang mengisi SELURUH latar bar, bukan cuma garis
    // tepi. Bisa dikombinasikan bebas dengan Border (mis. latar Merah
    // penuh + tanpa border, atau latar Merah + border Putih).
    document.querySelectorAll("#psMsgBgRow [data-msgbg]").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll("#psMsgBgRow [data-msgbg]").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        msgBgColor = btn.dataset.msgbg;
        sendMessageNow_();
      });
    });
    if (el("psMsgBgCustom")) {
      el("psMsgBgCustom").addEventListener("input", () => {
        document.querySelectorAll("#psMsgBgRow [data-msgbg]").forEach((b) => b.classList.remove("active"));
        msgBgColor = el("psMsgBgCustom").value;
        sendMessageNow_();
      });
    }
    if (el("psMsgFont")) {
      el("psMsgFont").addEventListener("change", () => {
        msgFont = el("psMsgFont").value;
        sendMessageNow_();
      });
    }
    if (el("psMsgStroke")) {
      el("psMsgStroke").addEventListener("change", () => {
        msgStrokeOn = el("psMsgStroke").checked;
        if (el("psMsgStrokeOptions")) el("psMsgStrokeOptions").hidden = !msgStrokeOn;
        sendMessageNow_();
      });
    }
    document.querySelectorAll("#psMsgStrokeColorRow .ps-color-chip").forEach((chip) => {
      chip.addEventListener("click", () => {
        document.querySelectorAll("#psMsgStrokeColorRow .ps-color-chip").forEach((c) => c.classList.remove("active"));
        chip.classList.add("active");
        msgStrokeColor = chip.dataset.color;
        if (el("psMsgStrokeColorCustom")) el("psMsgStrokeColorCustom").value = msgStrokeColor;
        sendMessageNow_();
      });
    });
    document.querySelectorAll("#psMsgStrokeWidthRow [data-stroke-w]").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll("#psMsgStrokeWidthRow [data-stroke-w]").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        msgStrokeWidth = Number(btn.dataset.strokeW) || 2;
        sendMessageNow_();
      });
    });
    document.querySelectorAll("#psMsgColorRow .ps-color-chip").forEach((chip) => {
      chip.addEventListener("click", () => {
        document.querySelectorAll("#psMsgColorRow .ps-color-chip").forEach((c) => c.classList.remove("active"));
        chip.classList.add("active");
        msgColor = chip.dataset.color;
        if (el("psMsgColorCustom")) el("psMsgColorCustom").value = msgColor;
        sendMessageNow_(); // no-op kalau pesan belum tayang (msgRunning masih false)
      });
    });
    // BARU (7 Sep 2026 v3, permintaan operator "warna 24K apa saja") --
    // pemilih warna BEBAS (24-bit penuh), pelengkap 7 chip preset di
    // atas -- pola SAMA dengan psCamInkColor (tab Kamera).
    if (el("psMsgColorCustom")) {
      el("psMsgColorCustom").addEventListener("input", () => {
        document.querySelectorAll("#psMsgColorRow .ps-color-chip").forEach((c) => c.classList.remove("active"));
        msgColor = el("psMsgColorCustom").value;
        sendMessageNow_();
      });
    }
    if (el("psMsgStrokeColorCustom")) {
      el("psMsgStrokeColorCustom").addEventListener("input", () => {
        document.querySelectorAll("#psMsgStrokeColorRow .ps-color-chip").forEach((c) => c.classList.remove("active"));
        msgStrokeColor = el("psMsgStrokeColorCustom").value;
        sendMessageNow_();
      });
    }
    document.querySelectorAll("#psMsgPosRow [data-pos]").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll("#psMsgPosRow [data-pos]").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        msgPos = btn.dataset.pos;
        sendMessageNow_(); // no-op kalau pesan belum tayang (msgRunning masih false)
      });
    });
    if (el("psMsgToggleBtn")) {
      el("psMsgToggleBtn").addEventListener("click", () => {
        msgRunning = !msgRunning;
        const btn = el("psMsgToggleBtn");
        const text = (el("psMsgText") && el("psMsgText").value.trim()) || "";
        if (msgRunning) {
          // PERBAIKAN (7 Sep 2026 v3, laporan operator "harus dipancing
          // Diam dulu baru Berjalan bisa muncul") -- SEBELUMNYA kalau
          // kotak teks masih kosong saat "▶️ Tayangkan" ditekan, fungsi
          // ini diam-diam GAGAL (langsung `return` tanpa tanda apa pun)
          // -- operator tidak tahu kenapa tidak ada reaksi, kadang
          // mengira mode "Berjalan" yang bermasalah padahal cuma lupa
          // isi teks. Sekarang kasih tanda kedip merah di kotak teks
          // supaya jelas.
          if (!text) {
            msgRunning = false;
            if (el("psMsgText")) {
              el("psMsgText").style.outline = "2px solid #d9463a";
              setTimeout(() => { if (el("psMsgText")) el("psMsgText").style.outline = ""; }, 500);
            }
            return;
          }
          btn.textContent = "⏹️ Stop";
          btn.classList.add("blinking");
          sendMessageNow_();
        } else {
          btn.textContent = "▶️ Tampilkan";
          btn.classList.remove("blinking");
          hideAllMessageBars_();
          stopScrollProgress_();
        }
      });
    }
    // book234 -- 👁️ Pratinjau: taruh dulu di kotak Berikutnya; ▶ Tayangkan di kotak itu baru memulai pesan (kalau belum jalan).
    if (el("psMsgPreviewBtn")) {
      el("psMsgPreviewBtn").addEventListener("click", () => {
        const t = (el("psMsgText") && el("psMsgText").value.trim()) || "";
        if (!t) {
          if (el("psMsgText")) { el("psMsgText").style.outline = "2px solid #d9463a"; setTimeout(() => { if (el("psMsgText")) el("psMsgText").style.outline = ""; }, 500); }
          return;
        }
        stageNext("Pesan", t, () => { if (!msgRunning && el("psMsgToggleBtn")) el("psMsgToggleBtn").click(); });
      });
    }
  }

  // ------------------------------------------------------------
  // Timer
  // ------------------------------------------------------------
  // BARU (6 Sep 2026, permintaan operator) -- state machine standby/
  // berjalan/dijeda/selesai, gantikan boolean timerRunning lama (yang
  // cuma bisa bedakan "jalan" vs "tidak jalan", tidak cukup untuk
  // membedakan "belum pernah dimulai" vs "sempat jalan lalu dijeda").
  //   "standby" -- durasi sudah dipilih (preset/custom) TAPI belum
  //                ditekan Mulai (ATAU baru saja "🔁 Ulang" ditekan).
  //                Angka BERKEDIP (lihat .ps-timer-standby, css/style.css)
  //                supaya jelas ini status "siap, tinggal ditekan" --
  //                permintaan operator persis, lihat referensi HP.
  //   "running"  -- sedang menghitung mundur, dikirim ke Layar 2.
  //   "paused"   -- dijeda di tengah jalan ("⏸️ Jeda" ditekan) -- angka
  //                 BEKU (tidak berkedip, tidak berubah) di sisa waktu
  //                 terakhir, TIDAK dikirim "stop" ke Layar 2 (overlay
  //                 tetap kelihatan beku di sana juga, lihat action
  //                 "pause" BARU di present.html) -- operator bisa
  //                 "▶️ Lanjut" (meneruskan dari sisa waktu itu) ATAU
  //                 "🔁 Ulang" (kembali ke standby, durasi awal lagi).
  //   "done"     -- hitungan sampai 0 sendiri (lihat startTimer() di
  //                 bawah) -- angka merah solid (.done, TIDAK berkedip),
  //                 satu-satunya tombol yang tersisa "🔁 Ulang".
  // ------------------------------------------------------------
  let timerState_ = "standby";
  let timerRemainingAtPause_ = null; // detik sisa saat "⏸️ Jeda" ditekan -- null kalau tidak sedang dijeda
  // BARU (7 Sep 2026, permintaan operator) -- "👁️ Tampilkan ke Layar 2":
  // operator bisa menayangkan status "siap, belum mulai" (angka BERKEDIP
  // + label "MULAI") ke Layar 2 LEBIH DULU, sebelum menekan "▶️ Mulai" --
  // supaya jemaat sudah tahu ada timer yang akan berjalan. timerPreviewing_
  // TRUE berarti overlay standby ini SEDANG tayang di Layar 2 (dikirim
  // ulang otomatis tiap durasi/label berubah, lihat sendTimerStandbyPreview_()
  // di bawah) -- otomatis jadi FALSE lagi begitu "▶️ Mulai" ditekan (Layar 2
  // beralih dari berkedip ke menghitung beneran) ATAU "🔁 Ulang" ditekan.
  let timerPreviewing_ = false;

  // BARU (7 Sep 2026, permintaan operator) -- MODE Timer: "duration"
  // (SEPERTI SEBELUMNYA, hitung mundur dari sekian menit/detik) atau
  // "clock" (🎯 Countdown ke Jam Target -- hitung mundur ke satu titik
  // JAM DINDING tertentu, mis. "countdown sampai jam 19:00"). Variabel
  // timerState_/timerPreviewing_ di atas TETAP dipakai APA ADANYA untuk
  // kedua mode (standby/running/done -- mode "clock" SENGAJA tidak
  // pernah masuk status "paused", lihat catatan panjang startTimerClock_()
  // di bawah untuk alasannya) supaya renderTimerUi_() satu-satunya
  // tetap jadi sumber kebenaran tombol mana yang tampil.
  let timerMode_ = "duration";
  let timerClockEndAt_ = null; // epoch ms jam target -- null kalau tidak sedang berjalan
  let timerClockDisplayInterval_ = null;
  // BARU (12 Sep 2026 v2) -- mode ke-3 "🕐 Jam" (jam dinding BERJALAN,
  // beda dari "clock"/Jam Target di atas yang hitung MUNDUR ke 1 titik
  // -- mode ini TIDAK PERNAH "selesai", cuma terus menampilkan jam
  // sekarang sampai dihentikan manual). Numpang timerClockWrap/
  // timerClockDisplayInterval_ punya "clock" untuk pratinjau standby
  // (lihat syncTimerNowPreview_()), tapi START/STOP-nya sendiri
  // (rawPost type:"timerclock") lewat startTimerNow_()/stopTimerNow_()
  // di bawah, dibedakan dari mode "clock" lewat flag `isNow:true`.
  let timerNowStyle_ = "digital"; // "digital" | "analog" -- lihat psTimerNowStyleRow (index.html)
  let timerNowPreviewInterval_ = null;

  // book250c: di bawah 1 jam tetap MM:SS (seperti biasa); 1 jam ke atas jadi J:MM:SS (mis. 30:00:00) -- supaya durasi panjang tidak tampil "1800:00".
  function fmtMMSS(totalSec) {
    const s = Math.max(0, Math.round(totalSec));
    if (s >= 3600) return Math.floor(s / 3600) + ":" + String(Math.floor((s % 3600) / 60)).padStart(2, "0") + ":" + String(s % 60).padStart(2, "0");
    return String(Math.floor(s / 60)).padStart(2, "0") + ":" + String(s % 60).padStart(2, "0");
  }
  // book250c: kolom Custom menerima "5" (detik), "90" (detik), "1:30" (menit:detik), "30:00:00" (jam:menit:detik). Maks 99:59:59.
  const TIMER_MAX_SEC_ = 99 * 3600 + 59 * 60 + 59;
  function parseTimerInput_(txt) {
    const t = String(txt == null ? "" : txt).trim().replace(/\s+/g, "");
    if (!t) return 0;
    if (/^\d+([.,]\d+)?$/.test(t)) return Math.min(TIMER_MAX_SEC_, Math.round(Number(t.replace(",", "."))));
    const m = /^(\d+):(\d{1,2})(?::(\d{1,2}))?$/.exec(t);
    if (!m) return 0;
    const sec = m[3] != null ? Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3]) : Number(m[1]) * 60 + Number(m[2]);
    return Math.min(TIMER_MAX_SEC_, sec);
  }

  // Format JAM:MENIT:DETIK (dipakai KHUSUS mode "clock" -- durasi ke jam
  // target bisa berjam-jam, MM:SS di atas tidak cukup) -- pola SAMA
  // seperti fmtClockCountdown() di present.html, HARUS SAMA PERSIS supaya
  // angka yang operator lihat di Studio = angka yang jemaat lihat di
  // Layar 2.
  function fmtHMS_(totalSec) {
    const s = Math.max(0, Math.round(totalSec));
    const hh = Math.floor(s / 3600);
    const mm = Math.floor((s % 3600) / 60);
    const ss = s % 60;
    const p2 = (n) => String(n).padStart(2, "0");
    return p2(hh) + ":" + p2(mm) + ":" + p2(ss);
  }

  // Hitung epoch ms dari <input type="time"> #psTimerClockTarget, SELALU
  // dianggap HARI INI (tanggal sekarang) -- null kalau input kosong/tidak
  // valid. TIDAK otomatis "besok" kalau ternyata jamnya sudah lewat dari
  // sekarang -- itu ditolak eksplisit di startTimerClock_() di bawah,
  // supaya operator sadar & bisa perbaiki (misalnya salah AM/PM/lupa
  // tanggal), bukan diam-diam melompat ke hari berikutnya.
  function computeTimerClockTargetMs_() {
    const inp = el("psTimerClockTarget");
    if (!inp || !inp.value) return null;
    const parts = inp.value.split(":");
    const hh = Number(parts[0]);
    const mm = Number(parts[1]);
    if (Number.isNaN(hh) || Number.isNaN(mm)) return null;
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), now.getDate(), hh, mm, 0, 0).getTime();
  }

  // Perbarui angka pratinjau (#psTimerDisplay) untuk mode "clock" SAAT
  // standby (belum ditekan Mulai) -- statis (tidak nge-tick tiap detik),
  // pola SAMA seperti setTimerCustomSeconds() untuk mode "duration" --
  // cukup dihitung ulang tiap kali jam target diubah.
  function syncTimerClockPreview_() {
    if (timerMode_ !== "clock") return;
    const disp = el("psTimerDisplay");
    if (!disp) return;
    const targetMs = computeTimerClockTargetMs_();
    disp.textContent = targetMs == null ? "00:00:00" : fmtHMS_(Math.max(0, (targetMs - Date.now()) / 1000));
  }

  // BARU (12 Sep 2026 v2) -- pratinjau (#psTimerDisplay) untuk mode
  // "🕐 Jam" SAAT standby -- BEDA dari syncTimerClockPreview_() di atas
  // (yang statis, cuma dihitung ulang saat jam target diubah): di sini
  // jamnya sendiri terus berjalan (jam dinding sungguhan), jadi perlu
  // interval sendiri supaya pratinjau di Studio pun ikut berdetak,
  // bukan cuma diam di angka saat mode pertama dipilih. Interval
  // DIHENTIKAN begitu timer benar-benar mulai (lihat startTimerNow_())
  // atau mode diganti (lihat setTimerMode_()).
  function stopTimerNowPreview_() {
    if (timerNowPreviewInterval_) { clearInterval(timerNowPreviewInterval_); timerNowPreviewInterval_ = null; }
  }
  function syncTimerNowPreview_() {
    if (timerMode_ !== "now") return;
    const disp = el("psTimerDisplay");
    if (!disp) return;
    const tick = () => { disp.textContent = fmtHMS_((Date.now() - new Date().setHours(0, 0, 0, 0)) / 1000); };
    tick();
    stopTimerNowPreview_();
    timerNowPreviewInterval_ = setInterval(tick, 1000);
  }

  // Menampilkan/menyembunyikan tombol Timer sesuai timerState_ SEKARANG
  // -- SATU-SATUNYA tempat yang boleh mengubah `hidden`/teks tombol,
  // supaya tidak ada 2 tempat kode yang bisa saling menimpa keputusan
  // status yang mana yang lagi aktif.
  function renderTimerUi_() {
    const startBtn = el("psTimerStartBtn");
    const pauseBtn = el("psTimerStopBtn");
    const resetBtn = el("psTimerCancelBtn");
    const previewBtn = el("psTimerPreviewBtn"); // BARU 7 Sep 2026
    const modeBtns = Array.from(document.querySelectorAll("[data-timer-mode]"));
    const disp = el("psTimerDisplay");
    const isClock = timerMode_ === "clock";
    // BARU (12 Sep 2026 v2) -- mode ke-3 "🕐 Jam" (jam dinding berjalan).
    // Diperlakukan SAMA seperti "clock" (Jam Target) untuk hal-hal yang
    // memang tidak masuk akal di kedua mode itu (Jeda/Lanjut, pratinjau
    // standby berkedip) -- lihat catatan masing-masing di bawah.
    const isNow = timerMode_ === "now";
    const isNonDuration = isClock || isNow;
    if (disp) {
      disp.classList.toggle("ps-timer-standby", timerState_ === "standby");
      disp.classList.toggle("done", timerState_ === "done");
    }
    if (startBtn) {
      startBtn.hidden = timerState_ === "running" || timerState_ === "done";
      startBtn.textContent = (!isNonDuration && timerState_ === "paused") ? "▶️ Lanjut" : "▶️ Mulai";
      startBtn.title = (!isNonDuration && timerState_ === "paused") ? "Lanjutkan dari sisa waktu" : "Mulai";
    }
    // BARU (7 Sep 2026) -- "⏸️ Jeda" TIDAK berlaku untuk mode "clock"
    // ATAU "now" (BARU 12 Sep 2026 v2): jam target sudah pasti (mis. jam
    // 19:00) atau memang jam dinding sungguhan -- "dijeda" lalu
    // "dilanjut" tidak masuk akal untuk keduanya. Lihat catatan panjang
    // startTimerClock_() di bawah.
    if (pauseBtn) pauseBtn.hidden = isNonDuration || timerState_ !== "running";
    if (resetBtn) {
      resetBtn.hidden = timerState_ === "standby";
      resetBtn.textContent = isNonDuration ? "⏹️ Hentikan" : "🔁 Ulang";
      resetBtn.title = isNonDuration ? "Hentikan & sembunyikan dari Layar 2" : "Ulang dari standby";
    }
    // BARU (7 Sep 2026) -- "👁️ Tampilkan" (preview standby berkedip) cuma
    // relevan SAAT standby & mode "duration" -- belum didukung utk
    // "clock"/"now" (jam target/jam dinding tidak butuh pratinjau
    // berkedip, jam-nya sudah jelas/langsung berjalan).
    if (previewBtn) previewBtn.hidden = isNonDuration || timerState_ !== "standby";
    // BARU (7 Sep 2026) -- ganti mode HANYA bisa saat standby (belum
    // berjalan) -- kalau sedang berjalan/dijeda/selesai, tombol mode
    // dinonaktifkan supaya operator tidak bingung ganti mode di tengah
    // sesi yang sedang tayang (harus Ulang/Hentikan dulu).
    modeBtns.forEach((b) => {
      b.classList.toggle("active", b.dataset.timerMode === timerMode_);
      b.disabled = timerState_ !== "standby";
    });
    if (el("psTimerLabelRow")) el("psTimerLabelRow").hidden = isNonDuration;
    if (el("psTimerLabelPreview")) el("psTimerLabelPreview").hidden = isNonDuration;
    if (el("psTimerDurationFields")) el("psTimerDurationFields").hidden = isNonDuration;
    if (el("psTimerClockFields")) el("psTimerClockFields").hidden = !isClock;
    if (el("psTimerNowFields")) el("psTimerNowFields").hidden = !isNow;
    if (isNow && timerState_ === "standby") syncTimerNowPreview_();
    else if (!isNow) stopTimerNowPreview_();
  }

  // BARU (7 Sep 2026) -- kirim ULANG overlay standby ke Layar 2 kalau
  // sedang ditayangkan (timerPreviewing_ true), dipanggil tiap durasi/
  // label berubah supaya Layar 2 selalu ikut durasi/label TERBARU yang
  // dipilih operator, bukan angka lama saat "👁️ Tampilkan" pertama ditekan.
  function sendTimerStandbyPreview_() {
    if (!timerPreviewing_) return;
    const label = (el("psTimerLabel") && el("psTimerLabel").value.trim()) || "Sesi Bagi Nikmat";
    rawPost({ type: "timer", action: "standby", label, totalSeconds: timerTotal });
  }

  // "👁️ Tampilkan ke Layar 2" / "🙈 Sembunyikan" -- toggle overlay standby
  // (angka berkedip + label "MULAI") di Layar 2, TANPA memulai hitungan.
  function toggleTimerPreview_() {
    const btn = el("psTimerPreviewBtn");
    if (!timerPreviewing_) {
      if (timerTotal <= 0) { flashTimerNeedsDuration(); return; } // belum pilih durasi -- sama seperti "▶️ Mulai" tanpa durasi
      timerPreviewing_ = true;
      sendTimerStandbyPreview_();
      if (btn) { btn.textContent = "🙈 Sembunyikan dari Layar 2"; btn.classList.add("blinking"); }
    } else {
      timerPreviewing_ = false;
      rawPost({ type: "timer", action: "stop" });
      if (btn) { btn.textContent = "👁️ Tampilkan ke Layar 2"; btn.classList.remove("blinking"); }
    }
  }

  function setTimerCustomSeconds(sec) {
    timerState_ = "standby";
    timerRemainingAtPause_ = null;
    if (el("psTimerDisplay")) el("psTimerDisplay").textContent = fmtMMSS(sec);
    timerTotal = sec;
    renderTimerUi_();
    sendTimerStandbyPreview_(); // BARU 7 Sep 2026 -- ikut update Layar 2 kalau sedang di-preview
  }

  function syncTimerLabelPreview() {
    const preview = el("psTimerLabelPreview");
    if (!preview) return;
    const label = (el("psTimerLabel") && el("psTimerLabel").value.trim()) || "Sesi Bagi Nikmat";
    preview.textContent = label;
    sendTimerStandbyPreview_(); // BARU 7 Sep 2026 -- ikut update Layar 2 kalau sedang di-preview
  }

  // `resumeEndAt`/`resumeTotal` (opsional) -- dipakai KHUSUS oleh
  // resumeTimer_() di bawah untuk "▶️ Lanjut": endAt BARU (dihitung dari
  // sisa waktu saat dijeda) tapi `totalSeconds` yang dikirim ke Layar 2
  // tetap DURASI ASLI (bukan sisa waktunya) -- supaya cincin progres
  // (#timerRingFg, present.html) melanjutkan dari posisi yang benar,
  // bukan terlihat "penuh lagi dari 0%" seperti mulai baru.
  function startTimer(totalSeconds, resumeEndAt, resumeTotal) {
    stopTimerDisplay();
    timerTotal = resumeTotal || totalSeconds;
    timerEndAt = resumeEndAt || (Date.now() + totalSeconds * 1000);
    timerState_ = "running";
    timerRemainingAtPause_ = null;
    // BARU (7 Sep 2026) -- overlay standby (kalau sempat ditayangkan)
    // otomatis "dikonsumsi" begitu beneran Mulai -- Layar 2 beralih dari
    // berkedip ke menghitung, tombol "👁️ Tampilkan" balik ke teks awal.
    if (timerPreviewing_) {
      timerPreviewing_ = false;
      const previewBtn = el("psTimerPreviewBtn");
      if (previewBtn) { previewBtn.textContent = "👁️ Tampilkan ke Layar 2"; previewBtn.classList.remove("blinking"); }
    }
    const label = (el("psTimerLabel") && el("psTimerLabel").value.trim()) || "Sesi Bagi Nikmat";
    const bell = !!(el("psTimerBell") && el("psTimerBell").checked);
    const bellKey = getSelectedBellKey_();
    syncTimerLabelPreview();
    rawPost({ type: "timer", action: resumeEndAt ? "resume" : "start", label, totalSeconds: timerTotal, endAt: timerEndAt, bell, bellKey, endFx: (typeof FunFX !== "undefined" && FunFX.getTimerEndFx) ? FunFX.getTimerEndFx() : null }); // book249: gambar saat selesai
    renderTimerUi_();
    const disp = el("psTimerDisplay");
    timerDisplayInterval = setInterval(() => {
      const remain = (timerEndAt - Date.now()) / 1000;
      if (disp) {
        disp.textContent = fmtMMSS(remain);
      }
      if (remain <= 0) {
        clearInterval(timerDisplayInterval); timerDisplayInterval = null;
        timerState_ = "done";
        renderTimerUi_();
      }
    }, 250);
  }

  // "⏸️ Jeda" -- BEDA dari stopTimer() di bawah: Layar 2 TETAP tampil,
  // beku di sisa waktu terakhir (lihat action "pause" BARU di
  // present.html, tickTimer() cukup berhenti dipanggil, state-nya TIDAK
  // di-null-kan seperti stopTimer()).
  function pauseTimer_() {
    if (timerState_ !== "running") return;
    const remain = Math.max(0, (timerEndAt - Date.now()) / 1000);
    stopTimerDisplay();
    timerRemainingAtPause_ = remain;
    timerState_ = "paused";
    rawPost({ type: "timer", action: "pause" });
    renderTimerUi_();
  }

  function resumeTimer_() {
    if (timerState_ !== "paused" || timerRemainingAtPause_ == null) return;
    const newEndAt = Date.now() + timerRemainingAtPause_ * 1000;
    startTimer(timerRemainingAtPause_, newEndAt, timerTotal);
  }

  function stopTimerDisplay() {
    if (timerDisplayInterval) { clearInterval(timerDisplayInterval); timerDisplayInterval = null; }
  }

  // "🔁 Ulang" -- kembali ke status "standby" dengan DURASI ASLI yang
  // tadi dipilih (preset/custom), siap ditekan "▶️ Mulai" lagi -- beda
  // dari psTimerCancelBtn LAMA (dulu "✖️ Batal", mengosongkan durasi ke
  // 0) -- lihat catatan HTML index.html untuk alasan tombol ini dipakai
  // ulang (bukan ditambah tombol baru).
  function resetTimerToStandby_() {
    stopTimerDisplay();
    timerRemainingAtPause_ = null;
    // BARU (7 Sep 2026) -- matikan juga status preview supaya tidak
    // nyangkut "🙈 Sembunyikan" padahal overlay-nya sudah disembunyikan
    // paksa oleh action "stop" di bawah.
    timerPreviewing_ = false;
    const previewBtn = el("psTimerPreviewBtn");
    if (previewBtn) { previewBtn.textContent = "👁️ Tampilkan ke Layar 2"; previewBtn.classList.remove("blinking"); }
    rawPost({ type: "timer", action: "stop" }); // sembunyikan overlay Layar 2 (kalau sedang tayang/dijeda)
    setTimerCustomSeconds(timerTotal); // balik ke standby, DURASI SAMA seperti sebelumnya (bukan 0)
  }

  // ------------------------------------------------------------
  // book255 -- ⚡ TIMER CEPAT: satu pintasan/tombol langsung membuka Layar 2 (present.html) yang menampilkan Timer standby
  // (cincin + jarum detik, angka besar, judul sesi) dengan durasi & judul DEFAULT, lalu Studio menggulir ke kotak Timer.
  // Default bawaan = 1 menit + "Sesi Bagi Nikmat"; bisa diganti lewat tombol "💾 Jadikan default cepat" (menyimpan durasi & judul yang
  // sedang dipilih di kotak Timer ke localStorage "ps_timer_quick_v1") -- atau ubah DEFAULT_QUICK_TIMER_ di bawah.
  // SHORTCUT: Ctrl+Alt+1 = Timer cepat TAMPILKAN (buka Layar 2 + standby 1 menit) · Ctrl+Alt+2 = MULAI / JEDA / LANJUT · Ctrl+Alt+3 = HENTIKAN & sembunyikan.
  // SHORTCUT-GANTI: ubah teks "ctrl+alt+1/2/3" di registerQuickTimerShortcuts_() di bawah, atau klik ⚙️ di Studio (grup "Timer Cepat").
  // ------------------------------------------------------------
  const QUICK_TIMER_KEY = "ps_timer_quick_v1";
  const DEFAULT_QUICK_TIMER_ = { sec: 60, label: "Sesi Bagi Nikmat" }; // DEFAULT-GANTI: ubah angka detik / tulisan di sini
  function loadQuickTimer_() {
    let o = null; try { o = JSON.parse(localStorage.getItem(QUICK_TIMER_KEY) || "null"); } catch (e) { /* abaikan */ }
    const sec = o && Number(o.sec) > 0 ? Math.floor(Number(o.sec)) : DEFAULT_QUICK_TIMER_.sec;
    const label = o && typeof o.label === "string" && o.label.trim() ? o.label.trim() : DEFAULT_QUICK_TIMER_.label;
    return { sec, label };
  }
  function saveQuickTimerFromUi_() {
    if (timerMode_ !== "duration" || timerTotal <= 0) { flashTimerNeedsDuration(); return; }
    const label = (el("psTimerLabel") && el("psTimerLabel").value.trim()) || DEFAULT_QUICK_TIMER_.label;
    try { localStorage.setItem(QUICK_TIMER_KEY, JSON.stringify({ sec: timerTotal, label })); } catch (e) { /* abaikan */ }
    const b = el("psTimerQuickSaveBtn");
    if (b) { const t0 = b.textContent; b.textContent = "✅ Tersimpan: " + fmtMMSS(timerTotal) + " · " + label; setTimeout(() => { b.textContent = t0; syncQuickTimerBtns_(); }, 1800); }
  }
  function syncQuickTimerBtns_() {
    const q = loadQuickTimer_();
    const a = el("psTimerQuickBtn"); if (a) a.textContent = "⚡ Timer Cepat " + fmtMMSS(q.sec);
    const t = "Buka Layar 2 & tampilkan Timer " + fmtMMSS(q.sec) + " \"" + q.label + "\" (diam, belum jalan). Pintasan: Ctrl+Alt+1";
    if (a) a.title = t;
  }
  function quickTimerShow_() {
    const q = loadQuickTimer_();
    try { if (typeof Presentation !== "undefined") { Presentation.openWindow(); if (typeof refreshStatusUi === "function") refreshStatusUi(); } } catch (e) { /* abaikan */ }
    quickStopwatchOff_(); quickClockOff_(); // book257: Stopwatch / Jam besar yang sedang tayang dimatikan dulu (status panel ikut sinkron)
    if (timerState_ !== "standby") resetTimerToStandby_(); // sedang jalan/jeda/selesai -> kembali ke standby dulu
    if (timerMode_ !== "duration") setTimerMode_("duration");
    if (el("psTimerLabel")) el("psTimerLabel").value = q.label;
    const pre = document.querySelector('[data-timer-preset="' + q.sec + '"]');
    if (pre) pre.click();
    else { if (el("psTimerCustom")) el("psTimerCustom").value = String(q.sec); if (el("psTimerCustomBtn")) el("psTimerCustomBtn").click(); }
    if (timerTotal !== q.sec) setTimerCustomSeconds(q.sec);
    syncTimerLabelPreview();
    if (!timerPreviewing_) toggleTimerPreview_(); else sendTimerStandbyPreview_();
    const box = document.querySelector(".ps-timer-box");
    if (box && box.scrollIntoView) { try { box.scrollIntoView({ block: "center", behavior: "smooth" }); } catch (e) { box.scrollIntoView(); } }
    const sb = el("psTimerStartBtn"); if (sb && !sb.hidden) { try { sb.focus({ preventScroll: true }); } catch (e) { /* abaikan */ } }
  }
  function quickTimerGo_() {
    if (timerMode_ !== "duration" || (timerState_ === "standby" && !timerPreviewing_)) { quickTimerShow_(); return; } // belum tampil -> tampilkan dulu (tekan lagi = mulai)
    if (timerState_ === "running") pauseTimer_();
    else if (timerState_ === "paused") resumeTimer_();
    else if (timerState_ === "standby") { if (timerTotal > 0) startTimer(timerTotal); else flashTimerNeedsDuration(); }
    else if (timerState_ === "done") { resetTimerToStandby_(); quickTimerShow_(); }
  }
  function quickTimerStop_() {
    if (timerMode_ !== "duration") return;
    if (timerState_ !== "standby") resetTimerToStandby_();
    if (timerPreviewing_) toggleTimerPreview_(); // sembunyikan dari Layar 2
  }
  // ------------------------------------------------------------
  // book257 -- PINTASAN ALT+ANGKA untuk Layar 2 (bisa diganti lewat ⚙️, grup "Layar 2 Cepat (Alt+angka)"):
  //   Alt+1 = BUKA / TUTUP Studio (toggle -- sudah ada sejak book226, js/shortcuts.js "open-studio")
  //   Alt+2 = tampilkan COUNTDOWN (default 1 menit, diam)      Alt+3 = MULAI countdown dari AWAL (tekan lagi = reset & mulai ulang)
  //   Alt+4 = tampilkan STOPWATCH 00:00:00 (diam)               Alt+5 = MULAI / JEDA / LANJUT stopwatch
  //   Alt+6 = JAM BESAR sekarang, model ANALOG 1 layar          Alt+7 = KEMBALI ke tayangan terakhir Kumpulan Ayat / ayat / kidung
  // Semua memakai tombol & fungsi Timer/Stopwatch/Jam yang SUDAH ada (tidak ada mesin waktu baru).
  // ------------------------------------------------------------
  function clickEl_(id) { const b = el(id); if (b) b.click(); return !!b; }
  function openLayar2_() {
    try { if (typeof Presentation !== "undefined") { Presentation.openWindow(); if (typeof refreshStatusUi === "function") refreshStatusUi(); } } catch (e) { /* abaikan */ }
  }
  function quickStopwatchOff_() { // Stopwatch: berhenti + sembunyikan dari Layar 2 (kalau sedang tayang / berjalan / dijeda)
    if (swState_ === "running") clickEl_("psStopwatchStopBtn");
    if (swState_ === "paused") clickEl_("psStopwatchResetBtn");
    else if (swState_ === "standby" && swPreviewing_) clickEl_("psStopwatchPreviewBtn");
  }
  function quickClockOff_() { // Jam Target / Jam besar yang sedang tayang -> dihentikan
    if (timerMode_ === "now" && timerState_ === "running") stopTimerNow_();
    else if (timerMode_ === "clock" && (timerState_ === "running" || timerState_ === "done")) stopTimerClock_();
    if (timerMode_ !== "duration" && timerState_ === "standby") setTimerMode_("duration"); // panel Timer balik ke mode Durasi (angka jam tidak nyangkut)
  }
  function quickCountdownOff_() { // Countdown: kembali ke standby & sembunyikan dari Layar 2
    if (timerMode_ !== "duration") return;
    if (timerState_ !== "standby") resetTimerToStandby_();
    if (timerPreviewing_) toggleTimerPreview_();
  }
  function scrollToEl_(id) { const e = el(id); const box = e && (e.closest(".ps-timer-box") || e.parentElement); if (box && box.scrollIntoView) { try { box.scrollIntoView({ block: "center", behavior: "smooth" }); } catch (x) { box.scrollIntoView(); } } }

  function quickCountdownRestart_() { // Alt+3: tampilkan (kalau belum) lalu MULAI dari awal -- ditekan lagi = reset ulang
    quickTimerShow_();
    if (timerTotal > 0) startTimer(timerTotal); else flashTimerNeedsDuration();
  }
  function quickStopwatchShow_() { // Alt+4
    openLayar2_();
    quickCountdownOff_(); quickClockOff_();
    if (swState_ === "running") clickEl_("psStopwatchStopBtn");
    if (swState_ === "paused") clickEl_("psStopwatchResetBtn"); // sesi lama dibuang -> mulai dari 00:00:00
    if (swState_ === "standby" && !swPreviewing_) clickEl_("psStopwatchPreviewBtn");
    scrollToEl_("psStopwatchDisplay");
  }
  function quickStopwatchGo_() { // Alt+5: MULAI / JEDA / LANJUT
    openLayar2_();
    if (swState_ === "running") { clickEl_("psStopwatchStopBtn"); return; }
    quickCountdownOff_(); quickClockOff_();
    clickEl_("psStopwatchStartBtn"); // standby -> mulai dari 0 ; dijeda -> lanjut
    scrollToEl_("psStopwatchDisplay");
  }
  function quickBigClockShow_() { // Alt+6: jam dinding BESAR, model analog, 1 layar
    openLayar2_();
    quickStopwatchOff_(); quickCountdownOff_();
    if (timerMode_ === "clock" && timerState_ === "done") stopTimerClock_();
    if (timerMode_ === "clock" && timerState_ === "running") stopTimerClock_();
    if (timerMode_ === "now" && timerState_ === "running") stopTimerNow_();
    const an = document.querySelector('[data-timernow-style="analog"]'); if (an) an.click();
    setTimerMode_("now");
    if (timerMode_ === "now") startTimerNow_();
    const box = document.querySelector(".ps-timer-box"); if (box && box.scrollIntoView) { try { box.scrollIntoView({ block: "center", behavior: "smooth" }); } catch (x) { box.scrollIntoView(); } }
  }
  function quickBackToCollection_() { // Alt+7: matikan Timer/Stopwatch/Jam lalu tayangkan lagi isi TERAKHIR dari Kumpulan Ayat / ayat / kidung
    quickStopwatchOff_(); quickCountdownOff_(); quickClockOff_();
    openLayar2_();
    let ok = false;
    try { ok = typeof Presentation !== "undefined" && Presentation.resendLastContent && Presentation.resendLastContent(); } catch (e) { ok = false; }
    if (!ok) { try { post({ type: "clear" }); } catch (e) { /* abaikan */ } } // belum ada tayangan sebelumnya -> layar polos
  }

  function registerQuickTimerShortcuts_() {
    if (registerQuickTimerShortcuts_.done || !window.PSShortcuts || !window.PSShortcuts.registerAction) return; registerQuickTimerShortcuts_.done = true;
    const G = "Timer Cepat";
    window.PSShortcuts.registerAction({ id: "timer-quick-show", group: G, label: "⚡ Timer cepat: buka Layar 2 + tampilkan Timer (durasi & judul default, belum jalan)", def: "ctrl+alt+1", run: () => quickTimerShow_() });
    window.PSShortcuts.registerAction({ id: "timer-quick-go", group: G, label: "▶️ Timer cepat: MULAI / JEDA / LANJUT (kalau belum tampil: tampilkan dulu)", def: "ctrl+alt+2", run: () => quickTimerGo_() });
    window.PSShortcuts.registerAction({ id: "timer-quick-stop", group: G, label: "⏹️ Timer cepat: HENTIKAN & sembunyikan dari Layar 2", def: "ctrl+alt+3", run: () => quickTimerStop_() });
    const G2 = "Layar 2 Cepat (Alt+angka)";
    window.PSShortcuts.registerAction({ id: "l2-countdown-show", group: G2, label: "⏳ Tampilkan COUNTDOWN di Layar 2 (default 1 menit, diam)", def: "alt+2", run: () => quickTimerShow_() });
    window.PSShortcuts.registerAction({ id: "l2-countdown-restart", group: G2, label: "▶️ MULAI countdown dari awal (tekan lagi = reset & mulai ulang)", def: "alt+3", run: () => quickCountdownRestart_() });
    window.PSShortcuts.registerAction({ id: "l2-stopwatch-show", group: G2, label: "⏱️ Tampilkan STOPWATCH 00:00:00 di Layar 2 (diam)", def: "alt+4", run: () => quickStopwatchShow_() });
    window.PSShortcuts.registerAction({ id: "l2-stopwatch-go", group: G2, label: "▶️ Stopwatch: MULAI / JEDA / LANJUT", def: "alt+5", run: () => quickStopwatchGo_() });
    window.PSShortcuts.registerAction({ id: "l2-clock-analog", group: G2, label: "🕰️ Tampilkan JAM BESAR sekarang (analog, 1 layar)", def: "alt+6", run: () => quickBigClockShow_() });
    window.PSShortcuts.registerAction({ id: "l2-back-collection", group: G2, label: "↩️ KEMBALI ke tayangan terakhir (Kumpulan Ayat / ayat / kidung)", def: "alt+7", run: () => quickBackToCollection_() });
  }

  function stopTimer() {
    // Dipertahankan untuk pemanggil lama (mis. saat panel Studio
    // ditutup) -- perilakunya SEKARANG sama seperti "🔁 Ulang".
    resetTimerToStandby_();
  }

  function flashTimerNeedsDuration() {
    const disp = el("psTimerDisplay");
    if (!disp) return;
    disp.classList.add("done");
    setTimeout(() => { if (timerState_ !== "done") disp.classList.remove("done"); }, 500);
  }

  // ------------------------------------------------------------
  // BARU (7 Sep 2026, permintaan operator) -- 🎯 Countdown ke Jam Target.
  // BEDA dari startTimer()/dst di atas (yang hitung mundur dari SATU
  // DURASI) -- ini hitung mundur ke SATU TITIK WAKTU JAM DINDING
  // tertentu (mis. "countdown sampai jam 19:00"), makanya:
  //   - `endAt` dihitung LANGSUNG dari <input type="time"> saat "▶️ Mulai"
  //     ditekan (computeTimerClockTargetMs_() di atas), BUKAN dari
  //     Date.now() + durasi seperti startTimer().
  //   - TIDAK ada Jeda/Lanjut (lihat renderTimerUi_() di atas) -- cuma
  //     Mulai & Hentikan (⏹️, pakai psTimerCancelBtn yang sama, teksnya
  //     berganti otomatis lewat renderTimerUi_()).
  //   - Dikirim ke Layar 2 lewat pesan TERPISAH `{type:"timerclock",...}`
  //     (BUKAN `{type:"timer",...}`) supaya tidak tercampur dengan Timer
  //     ring biasa -- lihat showTimerClock() (present.html) untuk
  //     tampilannya yang SENGAJA beda (polos, di tengah panggung agak ke
  //     bawah, tanpa cincin -- cocok ditumpuk di atas 🖼️ Latar Gambar).
  //   - Begitu jam target tercapai, angka berhenti diam di 00:00:00
  //     (TIDAK lanjut minus) -- baik di Studio (interval di bawah
  //     berhenti sendiri) maupun di Layar 2 (lihat tickTimerClock() di
  //     present.html) -- operator tekan "⏹️ Hentikan" manual kalau sesi
  //     dianggap sudah selesai.
  // ------------------------------------------------------------
  function stopTimerClockDisplay_() {
    if (timerClockDisplayInterval_) { clearInterval(timerClockDisplayInterval_); timerClockDisplayInterval_ = null; }
  }

  function startTimerClock_() {
    const targetMs = computeTimerClockTargetMs_();
    if (targetMs == null) { flashTimerNeedsDuration(); return; } // belum diisi jam target sama sekali
    if (targetMs <= Date.now()) {
      // Jam target sudah lewat hari ini -- SENGAJA ditolak (bukan
      // otomatis dianggap "besok"), lihat catatan panjang
      // computeTimerClockTargetMs_() di atas.
      flashTimerNeedsDuration();
      alert("Jam target sudah lewat dari sekarang -- pilih jam yang masih akan datang hari ini.");
      return;
    }
    stopTimerClockDisplay_();
    timerClockEndAt_ = targetMs;
    timerState_ = "running";
    const caption = (el("psTimerClockCaption") && el("psTimerClockCaption").value.trim()) || "";
    const bell = !!(el("psTimerBell") && el("psTimerBell").checked);
    const bellKey = getSelectedBellKey_();
    rawPost({ type: "timerclock", action: "start", caption, endAt: timerClockEndAt_, bell, bellKey, endFx: (typeof FunFX !== "undefined" && FunFX.getTimerEndFx) ? FunFX.getTimerEndFx() : null }); // book249
    renderTimerUi_();
    const disp = el("psTimerDisplay");
    timerClockDisplayInterval_ = setInterval(() => {
      const remain = (timerClockEndAt_ - Date.now()) / 1000;
      if (disp) disp.textContent = fmtHMS_(remain);
      if (remain <= 0) {
        stopTimerClockDisplay_();
        timerState_ = "done";
        renderTimerUi_();
      }
    }, 250);
  }

  function stopTimerClock_() {
    stopTimerClockDisplay_();
    timerClockEndAt_ = null;
    timerState_ = "standby";
    rawPost({ type: "timerclock", action: "stop" });
    syncTimerClockPreview_();
    renderTimerUi_();
  }

  // BARU (12 Sep 2026 v2) -- mulai/hentikan mode "🕐 Jam" (jam dinding
  // BERJALAN, lihat catatan panjang timerNowStyle_/timerNowPreviewInterval_
  // di atas). Numpang rawPost type:"timerclock" SAMA seperti mode "clock"
  // (Jam Target) -- present.html membedakan lewat flag `isNow:true`
  // (lihat showTimerClock() di sana), supaya tidak perlu menambah 1 jenis
  // pesan postMessage baru lagi. TIDAK ADA validasi "sudah lewat" seperti
  // startTimerClock_() (jam dinding tidak punya konsep "lewat").
  function startTimerNow_() {
    stopTimerNowPreview_();
    timerState_ = "running";
    const caption = (el("psTimerNowCaption") && el("psTimerNowCaption").value.trim()) || "";
    rawPost({ type: "timerclock", action: "start", isNow: true, nowStyle: timerNowStyle_, caption });
    renderTimerUi_();
  }
  function stopTimerNow_() {
    timerState_ = "standby";
    rawPost({ type: "timerclock", action: "stop" });
    renderTimerUi_();
  }

  // Ganti mode "Durasi" <-> "Jam Target" <-> "Jam" -- HANYA diizinkan
  // saat standby (lihat renderTimerUi_(), tombol mode dinonaktifkan
  // selain saat itu).
  function setTimerMode_(mode) {
    if (mode !== "duration" && mode !== "clock" && mode !== "now") return;
    if (timerState_ !== "standby" || timerMode_ === mode) return;
    timerMode_ = mode;
    stopTimerNowPreview_();
    if (mode === "clock") syncTimerClockPreview_();
    else if (mode === "now") syncTimerNowPreview_();
    else if (el("psTimerDisplay")) el("psTimerDisplay").textContent = fmtMMSS(timerTotal);
    renderTimerUi_();
  }

  // ------------------------------------------------------------
  // BARU (7 Sep 2026) -- 🔔 pemilih Suara Bel (CONFIG.BELL_SOUNDS, lihat
  // js/config.js bagian "10) BEL TIMER"). Pola SAMA seperti pemilih tema
  // Warna/dst yang lain di Studio: dropdown diisi dari CONFIG saat init,
  // pilihan operator disimpan per perangkat lewat localStorage supaya
  // tidak perlu dipilih ulang tiap kali buka Studio.
  // ------------------------------------------------------------
  const TIMER_BELL_CHOICE_KEY = "ps_timer_bell_choice_v1";

  // BARU (12 Sep 2026) -- SATU sumber daftar bel dipakai di SEMUA tempat
  // di file ini (dropdown, grid "Bel Cepat", jalan pintas Alt+1..9) --
  // numpang SoundFX.bellChoices() (js/soundfx.js) yang menggabungkan
  // CONFIG.BELL_SOUNDS + SEMUA efek di SOUND_FX_LIST, lihat komentar
  // panjang di bellChoices() untuk detail lengkapnya. Fallback ke
  // CONFIG.BELL_SOUNDS/"Bel 1 (Bawaan)" saja kalau soundfx.js entah
  // kenapa belum termuat (seharusnya tidak pernah terjadi).
  function getBellChoices_() {
    if (typeof SoundFX !== "undefined" && SoundFX.bellChoices) return SoundFX.bellChoices();
    const list = (typeof CONFIG !== "undefined" && Array.isArray(CONFIG.BELL_SOUNDS) && CONFIG.BELL_SOUNDS.length) ? CONFIG.BELL_SOUNDS : [];
    return list.length ? list : [{ key: "bell1", label: "🔔 Bel 1 (Bawaan)", url: "" }];
  }

  function getSelectedBellKey_() {
    const sel = el("psTimerBellSelect");
    if (sel && sel.value) return sel.value;
    return (typeof CONFIG !== "undefined" && CONFIG.TIMER_BELL_DEFAULT_KEY) || "bell1";
  }

  function populateBellSelect_() {
    const sel = el("psTimerBellSelect");
    if (!sel) return;
    const list = getBellChoices_();
    let saved = "";
    try { saved = localStorage.getItem(TIMER_BELL_CHOICE_KEY) || ""; } catch (e) {}
    const fallback = (typeof CONFIG !== "undefined" && CONFIG.TIMER_BELL_DEFAULT_KEY) || list[0].key;
    sel.innerHTML = list.map((b) => `<option value="${escapeHtml(b.key)}">${escapeHtml(b.label)}</option>`).join("");
    sel.value = list.some((b) => b.key === saved) ? saved : fallback;
    sel.addEventListener("change", () => {
      try { localStorage.setItem(TIMER_BELL_CHOICE_KEY, sel.value); } catch (e) {}
    });
  }

  function wireTimer() {
    const presetBtns = Array.from(document.querySelectorAll("[data-timer-preset]"));
    function markActivePreset(activeBtn) {
      presetBtns.forEach((b) => b.classList.toggle("active", b === activeBtn));
      if (el("psTimerCustomBtn")) el("psTimerCustomBtn").classList.toggle("active", !activeBtn);
    }
    presetBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        setTimerCustomSeconds(Number(btn.dataset.timerPreset));
        markActivePreset(btn);
      });
    });
    function applyCustom() {
      const v = parseTimerInput_(el("psTimerCustom") && el("psTimerCustom").value);
      if (v > 0) { setTimerCustomSeconds(v); markActivePreset(null); }
      else flashTimerNeedsDuration(); // book250c: isian tidak terbaca -- kasih tanda, jangan diam saja
    }
    if (el("psTimerCustomBtn")) el("psTimerCustomBtn").addEventListener("click", applyCustom);
    if (el("psTimerCustom")) {
      el("psTimerCustom").addEventListener("keydown", (e) => { if (e.key === "Enter") applyCustom(); });
    }
    if (el("psTimerLabel")) el("psTimerLabel").addEventListener("input", syncTimerLabelPreview);
    // BARU (7 Sep 2026) -- toggle mode "⏱️ Durasi" / "🎯 Jam Target".
    Array.from(document.querySelectorAll("[data-timer-mode]")).forEach((btn) => {
      btn.addEventListener("click", () => setTimerMode_(btn.dataset.timerMode));
    });
    // BARU (7 Sep 2026) -- input jam target & caption, refresh pratinjau
    // (#psTimerDisplay) tiap kali diubah, pola SAMA seperti
    // setTimerCustomSeconds()/syncTimerLabelPreview() utk mode "duration".
    if (el("psTimerClockTarget")) el("psTimerClockTarget").addEventListener("input", syncTimerClockPreview_);
    // BARU (12 Sep 2026 v2) -- pilihan Model Jam (Digital/Analog) untuk
    // mode "🕐 Jam" -- disimpan di timerNowStyle_ (lokal, dipakai saat
    // "▶️ Mulai" ditekan, lihat startTimerNow_()), TIDAK perlu ikut
    // localStorage theme (murni pilihan sesaat per tayangan, bukan
    // preferensi tampilan permanen seperti Gaya Timer/Stopwatch).
    if (el("psTimerNowStyleRow")) {
      const nowStyleBtns = Array.from(el("psTimerNowStyleRow").querySelectorAll("[data-timernow-style]"));
      nowStyleBtns.forEach((btn) => {
        btn.addEventListener("click", () => {
          timerNowStyle_ = btn.dataset.timernowStyle;
          nowStyleBtns.forEach((b) => b.classList.toggle("active", b === btn));
        });
      });
    }
    // BARU (7 Sep 2026, permintaan operator) -- warna angka Jam Target.
    // 4 tombol cepat + "Ikut Tema" (data-timerclock-color="") berbagi 1
    // sumber kebenaran dengan pemilih warna bebas (psTimerClockColorCustom)
    // -- pilih salah satu tombol MENGISI pemilih warna bebas juga (supaya
    // kalau operator lanjut buka pemilih warna, mulainya dari warna yang
    // barusan dipilih, bukan warna lama), dan sebaliknya mengetik warna
    // bebas MENGHAPUS status "active" tombol cepat (tidak ada satu pun
    // yang persis cocok lagi). Dikirim ke Layar 2 lewat theme.timerClockColor
    // (lihat applyTheme(), present.html) -- "" berarti kembali ke warna
    // aksen tema seperti sebelumnya (bawaan lama, tidak ada perubahan).
    const timerClockColorBtns = Array.from(document.querySelectorAll("[data-timerclock-color]"));
    function setTimerClockColor_(color) {
      saveAndSendTheme({ timerClockColor: color });
      timerClockColorBtns.forEach((b) => b.classList.toggle("active", b.dataset.timerclockColor === color));
      if (color && el("psTimerClockColorCustom")) el("psTimerClockColorCustom").value = color;
    }
    timerClockColorBtns.forEach((btn) => {
      btn.addEventListener("click", () => setTimerClockColor_(btn.dataset.timerclockColor));
    });
    if (el("psTimerClockColorCustom")) {
      el("psTimerClockColorCustom").addEventListener("input", () => setTimerClockColor_(el("psTimerClockColorCustom").value));
    }
    // BARU (12 Sep 2026, permintaan operator "2 model tampilan untuk
    // timer dan stopwatch") -- 2 tombol "Gaya Tampilan Timer/Stopwatch"
    // (Klasik / ⭕ Lingkaran Besar), pola SAMA persis dengan tombol-
    // tombol pilihan lain di sini (1 sumber kebenaran, dikirim via
    // theme.timerStyle -- lihat CSS body.tv-bigcircle & applyTheme() di
    // present.html). Berlaku untuk Timer & Stopwatch SEKALIGUS.
    if (el("psTimerStyleRow")) {
      const timerStyleBtns = Array.from(el("psTimerStyleRow").querySelectorAll("[data-timer-style]"));
      timerStyleBtns.forEach((btn) => {
        btn.addEventListener("click", () => {
          saveAndSendTheme({ timerStyle: btn.dataset.timerStyle });
          timerStyleBtns.forEach((b) => b.classList.toggle("active", b === btn));
        });
      });
    }
    // BARU (7 Sep 2026 v3, permintaan operator) -- WARNA STROKE (kontur
    // pinggiran) angka Jam Target, pola SAMA PERSIS dengan warna angka
    // di atas (1 sumber kebenaran + pemilih bebas), cuma dikirim lewat
    // theme.timerClockStroke/timerClockStrokeWidth (applyTheme(),
    // present.html) -- "" berarti tanpa stroke sama sekali (bawaan).
    const timerClockStrokeBtns = Array.from(document.querySelectorAll("[data-timerclock-stroke]"));
    function setTimerClockStroke_(color) {
      saveAndSendTheme({ timerClockStroke: color });
      timerClockStrokeBtns.forEach((b) => b.classList.toggle("active", b.dataset.timerclockStroke === color));
      if (color && el("psTimerClockStrokeCustom")) el("psTimerClockStrokeCustom").value = color;
    }
    timerClockStrokeBtns.forEach((btn) => {
      btn.addEventListener("click", () => setTimerClockStroke_(btn.dataset.timerclockStroke));
    });
    if (el("psTimerClockStrokeCustom")) {
      el("psTimerClockStrokeCustom").addEventListener("input", () => setTimerClockStroke_(el("psTimerClockStrokeCustom").value));
    }
    Array.from(document.querySelectorAll("[data-timerclock-stroke-w]")).forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll("[data-timerclock-stroke-w]").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        saveAndSendTheme({ timerClockStrokeWidth: Number(btn.dataset.timerclockStrokeW) || 3 });
      });
    });
    // BARU (7 Sep 2026, permintaan operator) -- "Posisi di Layar" (9
    // pilihan siap-pakai) untuk kotak Jam Target -- pola SAMA seperti
    // warna di atas (satu sumber kebenaran, dikirim via theme.timerClockPos).
    // "center" (bawaan) = TIDAK mengirim apa pun berbeda dari sebelumnya
    // (present.html jatuh ke CSS default top:50%/left:50% yang sudah ada).
    const timerClockPosBtns = Array.from(document.querySelectorAll("[data-timerclock-pos]"));
    function setTimerClockPos_(pos) {
      saveAndSendTheme({ timerClockPos: pos });
      timerClockPosBtns.forEach((b) => b.classList.toggle("active", b.dataset.timerclockPos === pos));
    }
    timerClockPosBtns.forEach((btn) => {
      btn.addEventListener("click", () => setTimerClockPos_(btn.dataset.timerclockPos));
    });
    // psTimerStartBtn SEKARANG dipakai 2 fungsi (lihat renderTimerUi_()):
    // "▶️ Mulai" saat standby, "▶️ Lanjut" saat dijeda -- BARU (7 Sep
    // 2026) ditambah cabang mode "clock" (startTimerClock_(), TIDAK
    // pernah "Lanjut" -- lihat catatan panjang di sana).
    if (el("psTimerStartBtn")) el("psTimerStartBtn").addEventListener("click", () => {
      if (timerMode_ === "clock") { startTimerClock_(); return; }
      if (timerMode_ === "now") { startTimerNow_(); return; } // BARU 12 Sep 2026 v2
      if (timerState_ === "paused") { resumeTimer_(); return; }
      if (timerTotal > 0) startTimer(timerTotal);
      else flashTimerNeedsDuration(); // belum pilih durasi (preset/custom) -- kasih tanda, jangan diam saja
    });
    // psTimerStopBtn SEKARANG "⏸️ Jeda" (cuma tampil saat berjalan, DAN
    // cuma utk mode "duration" -- lihat renderTimerUi_()).
    if (el("psTimerStopBtn")) el("psTimerStopBtn").addEventListener("click", () => pauseTimer_());
    // psTimerCancelBtn SEKARANG "🔁 Ulang" (mode "duration") ATAU
    // "⏹️ Hentikan" (mode "clock", BARU 7 Sep 2026) -- teks tombolnya
    // sendiri sudah diatur di renderTimerUi_().
    if (el("psTimerCancelBtn")) el("psTimerCancelBtn").addEventListener("click", () => {
      if (timerMode_ === "clock") { stopTimerClock_(); return; }
      if (timerMode_ === "now") { stopTimerNow_(); return; } // BARU 12 Sep 2026 v2
      resetTimerToStandby_();
    });
    // book255 -- ⚡ Timer Cepat + 💾 Jadikan default cepat
    if (el("psTimerQuickBtn")) el("psTimerQuickBtn").addEventListener("click", () => quickTimerShow_());
    if (el("psTimerQuickSaveBtn")) el("psTimerQuickSaveBtn").addEventListener("click", () => saveQuickTimerFromUi_());
    syncQuickTimerBtns_();
    registerQuickTimerShortcuts_();
    // BARU (7 Sep 2026) -- "👁️ Tampilkan ke Layar 2", lihat toggleTimerPreview_().
    if (el("psTimerPreviewBtn")) el("psTimerPreviewBtn").addEventListener("click", () => toggleTimerPreview_());
    // BARU (7 Sep 2026) -- "🔇 Stop Bel": hentikan SUARA bel yang sedang
    // berbunyi di Layar 2 TANPA menghentikan/menyembunyikan timer-nya
    // sendiri (beda dari psTimerCancelBtn "🔁 Ulang" di atas). Kirim ke
    // KEDUA jenis pesan ("timer" & "timerclock") supaya bekerja apa pun
    // mode yang sedang tayang di Layar 2.
    if (el("psTimerStopBellBtn")) el("psTimerStopBellBtn").addEventListener("click", () => {
      rawPost({ type: "timer", action: "stopBell" });
      rawPost({ type: "timerclock", action: "stopBell" });
    });
    populateBellSelect_();
    syncTimerLabelPreview();
    renderTimerUi_();
  }

  // ------------------------------------------------------------
  // BARU (27 Agu 2026) -- ⏱️ Stopwatch, hitung MAJU dari 0 (beda dari
  // ⏱️ Timer hitung mundur di atas). Dikendalikan dari Studio (di sini)
  // MAUPUN panel sederhana HP (js/presentation.js, wireStopwatchSimple())
  // -- keduanya kirim pesan `{type:"stopwatch", ...}` yang SAMA persis ke
  // Layar 2 (present.html, lihat showStopwatch() di sana), cuma beda
  // elemen DOM yang dipakai (prefix "ps" utk Studio, "present" utk panel
  // sederhana) -- lihat juga wireStopwatchSimple() di js/presentation.js.
  //
  // BARU (6 Sep 2026, permintaan operator) -- state machine standby/
  // berjalan/dijeda (pola SAMA seperti Timer di atas, TANPA status
  // "selesai" karena stopwatch hitung MAJU, tidak ada target akhir) +
  // "🚩 Penanda" (lap) khusus muncul saat berjalan.
  // ------------------------------------------------------------
  let swBaseStartAt = null; // Date.now() - (durasi yang sudah berjalan sejauh ini, dalam ms) -- SELAMA berjalan
  let swAccumulatedMs = 0; // durasi yang sudah terkumpul SAAT dijeda (dipakai start() berikutnya untuk melanjutkan, bukan mengulang dari 0)
  let swState_ = "standby"; // "standby" | "running" | "paused"
  let swDisplayInterval = null;
  let swLaps_ = []; // { n, splitSec, totalSec } -- operator-side saja, lihat .ps-stopwatch-laps (css/style.css)
  // BARU (7 Sep 2026) -- "👁️ Tampilkan ke Layar 2" untuk Stopwatch, pola
  // SAMA persis dengan Timer (lihat timerPreviewing_ & catatan panjangnya
  // di atas) -- overlay standby "00:00" berkedip + label "MULAI", otomatis
  // "dikonsumsi" begitu "▶️ Mulai" beneran ditekan.
  let swPreviewing_ = false;

  function fmtStopwatch(totalSec) {
    const s = Math.max(0, Math.floor(totalSec));
    const hh = Math.floor(s / 3600);
    const mm = Math.floor((s % 3600) / 60);
    const ss = s % 60;
    const pad2 = (n) => String(n).padStart(2, "0");
    return `${pad2(hh)}:${pad2(mm)}:${pad2(ss)}`; // book257: selalu JJ:MM:SS (00:00:00)
  }

  function renderStopwatchUi_() {
    const startBtn = el("psStopwatchStartBtn");
    const lapBtn = el("psStopwatchLapBtn");
    const pauseBtn = el("psStopwatchStopBtn");
    const resetBtn = el("psStopwatchResetBtn");
    const previewBtn = el("psStopwatchPreviewBtn"); // BARU 7 Sep 2026
    const disp = el("psStopwatchDisplay");
    if (disp) disp.classList.toggle("ps-timer-standby", swState_ === "standby");
    if (startBtn) {
      startBtn.hidden = swState_ === "running";
      startBtn.textContent = swState_ === "paused" ? "▶️ Lanjut" : "▶️ Mulai";
      startBtn.title = swState_ === "paused" ? "Lanjutkan dari angka ini" : "Mulai";
    }
    if (lapBtn) lapBtn.hidden = swState_ !== "running";
    if (pauseBtn) pauseBtn.hidden = swState_ !== "running";
    if (resetBtn) resetBtn.hidden = swState_ !== "paused";
    // BARU (7 Sep 2026) -- "👁️ Tampilkan" cuma relevan saat standby, sama
    // seperti Timer (lihat renderTimerUi_()).
    if (previewBtn) previewBtn.hidden = swState_ !== "standby";
  }

  // BARU (7 Sep 2026) -- toggle overlay standby Stopwatch ("00:00"
  // berkedip + label) di Layar 2, pola SAMA persis dengan
  // toggleTimerPreview_() di atas.
  function toggleStopwatchPreview_() {
    const btn = el("psStopwatchPreviewBtn");
    const labelEl = el("psStopwatchLabel");
    if (!swPreviewing_) {
      swPreviewing_ = true;
      rawPost({ type: "stopwatch", action: "standby", label: (labelEl && labelEl.value.trim()) || "" });
      if (btn) { btn.textContent = "🙈 Sembunyikan dari Layar 2"; btn.classList.add("blinking"); }
    } else {
      swPreviewing_ = false;
      rawPost({ type: "stopwatch", action: "reset" });
      if (btn) { btn.textContent = "👁️ Tampilkan ke Layar 2"; btn.classList.remove("blinking"); }
    }
  }

  function renderStopwatchLaps_() {
    const box = el("psStopwatchLaps");
    if (!box) return;
    if (!swLaps_.length) { box.innerHTML = ""; return; }
    box.innerHTML = swLaps_.map((l) =>
      `<div class="ps-stopwatch-laps-row"><span>Penanda ${l.n}</span><span>+${fmtStopwatch(l.splitSec)}</span><span>${fmtStopwatch(l.totalSec)}</span></div>`
    ).reverse().join("");
  }

  function wireStopwatch() {
    const labelEl = el("psStopwatchLabel");
    const labelPreview = el("psStopwatchLabelPreview");
    const disp = el("psStopwatchDisplay");
    function syncLabelPreview() {
      if (labelPreview) labelPreview.textContent = (labelEl && labelEl.value.trim()) || "";
      // BARU (7 Sep 2026) -- ikut update Layar 2 kalau overlay standby
      // sedang ditayangkan (lihat toggleStopwatchPreview_()).
      if (swPreviewing_) rawPost({ type: "stopwatch", action: "standby", label: (labelEl && labelEl.value.trim()) || "" });
    }
    function currentElapsedSec() {
      if (swBaseStartAt == null) return 0;
      return (Date.now() - swBaseStartAt) / 1000;
    }
    function tick() {
      if (swState_ !== "running" || swBaseStartAt == null) return;
      if (disp) disp.textContent = fmtStopwatch(currentElapsedSec());
    }
    function start() {
      if (swState_ === "running") return;
      // Melanjutkan dari jeda (swAccumulatedMs > 0) ATAU mulai murni dari
      // 0 -- baseStartAt digeser mundur sejauh durasi yang SUDAH terkumpul
      // supaya "Date.now() - baseStartAt" tetap menghasilkan total yang
      // benar tanpa perlu melacak jeda secara terpisah di Layar 2.
      swBaseStartAt = Date.now() - swAccumulatedMs;
      swState_ = "running";
      const label = (labelEl && labelEl.value.trim()) || "";
      rawPost({ type: "stopwatch", action: "start", label, baseStartAt: swBaseStartAt });
      // BARU (7 Sep 2026) -- overlay standby (kalau sempat ditayangkan)
      // otomatis "dikonsumsi" begitu beneran Mulai, sama seperti Timer.
      if (swPreviewing_) {
        swPreviewing_ = false;
        if (el("psStopwatchPreviewBtn")) { el("psStopwatchPreviewBtn").textContent = "👁️ Tampilkan ke Layar 2"; el("psStopwatchPreviewBtn").classList.remove("blinking"); }
      }
      if (swDisplayInterval) clearInterval(swDisplayInterval);
      swDisplayInterval = setInterval(tick, 250);
      tick();
      renderStopwatchUi_();
    }
    // "🚩 Penanda" -- MENYALIN angka yang SEDANG tampil ke daftar kecil
    // di bawah (operator-side).
    // BARU (7 Sep 2026, permintaan operator) -- penanda TERBARU (nomor +
    // selisih) SEKARANG juga dikirim ke Layar 2 (lihat showStopwatchLap_()
    // di present.html), muncul sebentar sebagai badge kecil di bawah angka
    // stopwatch supaya jemaat/tim juga bisa melihat penanda terjadi.
    function lap() {
      if (swState_ !== "running") return;
      const totalSec = currentElapsedSec();
      const prevTotal = swLaps_.length ? swLaps_[swLaps_.length - 1].totalSec : 0;
      const entry = { n: swLaps_.length + 1, splitSec: Math.max(0, totalSec - prevTotal), totalSec };
      swLaps_.push(entry);
      renderStopwatchLaps_();
      rawPost({ type: "stopwatch", action: "lap", n: entry.n, splitSec: entry.splitSec, totalSec: entry.totalSec });
    }
    function pause() {
      if (swState_ !== "running") return;
      swState_ = "paused";
      swAccumulatedMs = Date.now() - swBaseStartAt; // simpan durasi yang sudah berjalan sejauh ini
      if (swDisplayInterval) { clearInterval(swDisplayInterval); swDisplayInterval = null; }
      rawPost({ type: "stopwatch", action: "stop" });
      renderStopwatchUi_();
    }
    // "🔁 Ulang" -- HANYA muncul saat dijeda (lihat renderStopwatchUi_()),
    // kembali ke status standby 00:00 berkedip + daftar penanda dikosongkan.
    function reset() {
      swState_ = "standby";
      swBaseStartAt = null;
      swAccumulatedMs = 0;
      swLaps_ = [];
      if (swDisplayInterval) { clearInterval(swDisplayInterval); swDisplayInterval = null; }
      if (disp) disp.textContent = "00:00:00";
      // BARU (7 Sep 2026) -- matikan juga status preview, sama seperti
      // resetTimerToStandby_() untuk Timer.
      swPreviewing_ = false;
      if (el("psStopwatchPreviewBtn")) { el("psStopwatchPreviewBtn").textContent = "👁️ Tampilkan ke Layar 2"; el("psStopwatchPreviewBtn").classList.remove("blinking"); }
      rawPost({ type: "stopwatch", action: "reset" });
      renderStopwatchLaps_();
      renderStopwatchUi_();
    }
    if (labelEl) labelEl.addEventListener("input", syncLabelPreview);
    // psStopwatchStartBtn dipakai 2 fungsi (lihat renderStopwatchUi_()):
    // "▶️ Mulai" saat standby, "▶️ Lanjut" saat dijeda -- keduanya sama
    // persis alurnya di start() (baseStartAt digeser dari swAccumulatedMs).
    if (el("psStopwatchStartBtn")) el("psStopwatchStartBtn").addEventListener("click", start);
    if (el("psStopwatchLapBtn")) el("psStopwatchLapBtn").addEventListener("click", lap);
    if (el("psStopwatchStopBtn")) el("psStopwatchStopBtn").addEventListener("click", pause);
    if (el("psStopwatchResetBtn")) el("psStopwatchResetBtn").addEventListener("click", reset);
    // BARU (7 Sep 2026) -- "👁️ Tampilkan ke Layar 2", lihat toggleStopwatchPreview_().
    if (el("psStopwatchPreviewBtn")) el("psStopwatchPreviewBtn").addEventListener("click", () => toggleStopwatchPreview_());
    syncLabelPreview();
    renderStopwatchUi_();
  }

  // ------------------------------------------------------------
  // Tengah: Alkitab ketik cepat (multi-referensi dipisah ";")
  // ------------------------------------------------------------
  // Singkatan yang enak dibaca untuk 8 versi Alkitab yang bisa dicentang
  // sekaligus di #psVersionGrid (harus sama persis dengan atribut value=
  // checkbox-nya di index.html & kode bahasa di js/config.js).
  const VERSION_LABELS = {
    ind: "ITB", rvind: "IND-RCV", eng: "ENG", rveng: "ENG-RCV",
    chs: "MDR", chssmp: "MDR-S", kjv: "KJV", jawa: "JAWA",
    chs_pinyin: "MDR-PINYIN", chssmp_pinyin: "MDR-S-PINYIN", // v60
  };

  // Pecah 1 baris ketik-cepat jadi daftar referensi tunggal, dengan
  // dukungan notasi "rantai" umum ala Alkitab cetak:
  //   "wahyu 2:2,5,10, 3:10" -> Wahyu 2:2, Wahyu 2:5, Wahyu 2:10, Wahyu 3:10
  // Aturan:
  //   - ";" (titik-koma) atau baris baru = batas antar KELOMPOK, tiap
  //     kelompok WAJIB diawali nama kitab sendiri (kitab tidak
  //     "menular" lintas ";").
  //   - "," (koma) di DALAM 1 kelompok = referensi lain di kitab yang
  //     sama; kalau token setelah koma cuma "pasal:ayat" atau "ayat"
  //     saja (tanpa nama kitab), kitab (dan utk token "ayat" saja,
  //     pasal juga) dipakai dari token SEBELUMNYA dalam kelompok itu.
  function parseReferenceList(raw) {
    if (!raw || typeof parseReference !== "function") return [];
    const groups = raw.split(/[;\n]+/).map((g) => g.trim()).filter(Boolean);
    const out = [];
    groups.forEach((group) => {
      const tokens = group.split(/,+/).map((t) => t.trim()).filter(Boolean);
      let ctxBook = null;
      let ctxChapter = null;
      tokens.forEach((tok) => {
        // 1) Coba format lengkap "<kitab> <pasal>[:ayat[-ayatAkhir]]".
        const full = parseReference(tok);
        if (full) { ctxBook = full.book; ctxChapter = full.chapter; out.push(full); return; }
        // 2) "pasal:ayat[-ayatAkhir]" saja -- pakai kitab dari konteks.
        let m = tok.match(/^(\d+):(\d+)(?:-(\d+))?$/);
        if (m && ctxBook) {
          ctxChapter = parseInt(m[1], 10);
          out.push({ book: ctxBook, chapter: ctxChapter, verseStart: parseInt(m[2], 10), verseEnd: m[3] ? parseInt(m[3], 10) : null });
          return;
        }
        // 3) "ayat[-ayatAkhir]" saja -- pakai kitab & pasal dari konteks.
        m = tok.match(/^(\d+)(?:-(\d+))?$/);
        if (m && ctxBook && ctxChapter) {
          out.push({ book: ctxBook, chapter: ctxChapter, verseStart: parseInt(m[1], 10), verseEnd: m[2] ? parseInt(m[2], 10) : null });
          return;
        }
        // Token tidak bisa diartikan (mis. salah ketik) -- lewati saja.
      });
    });
    return out;
  }

  // book223 -- CARI KATA / ISI AYAT di Studio (tab Alkitab). Memakai runKeywordSearch() (js/app.js) = mesin pencarian pembaca Alkitab,
  // jadi hasilnya sama persis dan jalan OFFLINE (data Alkitab sudah di memori). Ketuk hasil -> referensinya masuk kotak ketik-cepat.
  // Pencarian ditunda 350 ms; minimal 3 huruf; ditampilkan maksimal 60 ayat (sisanya: persempit kata kuncinya).
  function wireBibleSearch_() {
    const inp = el("psBibleSearchInput"), sel = el("psBibleSearchLang"), out = el("psBibleSearchResults"), info = el("psBibleSearchInfo"), quick = el("psQuickRef");
    if (!inp || !sel || !out) return;
    let timer = null;
    const run = () => {
      const q = inp.value.trim();
      out.textContent = ""; if (info) info.textContent = "";
      if (q.length < 3) { if (info && q.length) info.textContent = "Ketik minimal 3 huruf."; return; }
      if (typeof runKeywordSearch !== "function" || typeof bibleData === "undefined" || !bibleData.length) { if (info) info.textContent = "Data Alkitab belum termuat (buka pembaca Alkitab / sinkron dulu)."; return; }
      let res;
      try { res = runKeywordSearch(q, sel.value, "verse", "__all__", "normal"); } catch (e) { if (info) info.textContent = "Pencarian gagal: " + (e && e.message ? e.message : e); return; }
      const verses = (res && res.verseResults) || [];
      if (info) info.textContent = verses.length ? ("Ditemukan " + verses.length + (verses.length >= 1000 ? "+" : "") + " ayat" + (verses.length > 60 ? " — 60 pertama ditampilkan, persempit kata kuncinya." : ".") + " Ketuk satu ayat untuk mengisinya ke kotak di atas.") : "Tidak ada ayat yang cocok.";
      const low = q.toLowerCase();
      verses.slice(0, 60).forEach((v) => {
        const bk = (typeof BOOKS !== "undefined" && BOOKS.find((b) => b.num === v.bookNumber)) || null;
        const bookName = bk ? bk.name : (v.bookName || "");
        const ref = bookName + " " + v.chapter + ":" + v.verse;
        const text = String(v.text || ""); const i = text.toLowerCase().indexOf(low);
        const from = Math.max(0, i - 40); const part = (from > 0 ? "…" : "") + text.slice(from, from + 140) + (text.length > from + 140 ? "…" : "");
        const j = part.toLowerCase().indexOf(low);
        const html = j < 0 ? escapeHtml(part) : escapeHtml(part.slice(0, j)) + "<mark>" + escapeHtml(part.slice(j, j + low.length)) + "</mark>" + escapeHtml(part.slice(j + low.length));
        const b = document.createElement("button"); b.type = "button"; b.className = "kidung-list-item";
        b.innerHTML = escapeHtml(ref) + '<span class="kidung-list-item-awal">' + html + "</span>";
        b.addEventListener("click", () => {
          if (!quick) return;
          quick.value = ref;
          quick.dispatchEvent(new Event("input", { bubbles: true })); // pratinjau ketik-cepat ikut terisi
          try { quick.scrollIntoView({ block: "nearest" }); } catch (e) { /* abaikan */ }
        });
        out.appendChild(b);
      });
    };
    inp.addEventListener("input", () => { clearTimeout(timer); timer = setTimeout(run, 350); });
    inp.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); clearTimeout(timer); run(); } e.stopPropagation(); });
    sel.addEventListener("change", run);
  }

  function wireQuickVerse() {
    const input = el("psQuickRef");
    wireBibleSearch_();
    const preview = el("psQuickPreview");

    // v57 -- pilihan Notes di Layar 2: ingat per perangkat (localStorage).
    (function wireNotesPrefs_() {
      const cb = el("psQuickShowNotes"), sel = el("psQuickNotesLang"), only = el("psQuickNotesOnly");
      if (!cb || !sel) return;
      try {
        const saved = JSON.parse(localStorage.getItem(NOTES_PREF_KEY) || "null");
        if (saved) { cb.checked = !!saved.on; if (saved.lang === "eng" || saved.lang === "ind") sel.value = saved.lang; if (only) only.checked = !!saved.only; }
      } catch (e) { /* abaikan */ }
      const pagesSel = el("psQuickNotesPages"); // book233
      if (pagesSel) { try { const pv = localStorage.getItem("ps_notes_pages_v1"); if (pv) pagesSel.value = pv; } catch (e) { /* abaikan */ } }
      const joinSel = el("psQuickNotesJoin"); // book240 -- catatan ayat yang digabung: dipisah per ayat / digabung jadi 1
      if (joinSel) { try { const jv = localStorage.getItem("ps_notes_join_v1"); if (jv === "per" || jv === "join") joinSel.value = jv; } catch (e) { /* abaikan */ } }
      const sync = () => {
        sel.disabled = !cb.checked;
        if (only) only.disabled = !cb.checked;
        if (pagesSel) { pagesSel.disabled = !(cb.checked && only && only.checked); try { localStorage.setItem("ps_notes_pages_v1", pagesSel.value); } catch (e) { /* abaikan */ } }
        if (joinSel) { joinSel.disabled = !(cb.checked && only && only.checked); try { localStorage.setItem("ps_notes_join_v1", joinSel.value); } catch (e) { /* abaikan */ } }
        try { localStorage.setItem(NOTES_PREF_KEY, JSON.stringify({ on: cb.checked, lang: sel.value, only: !!(only && only.checked) })); } catch (e) { /* abaikan */ }
      };
      if (pagesSel) pagesSel.addEventListener("change", sync);
      if (joinSel) joinSel.addEventListener("change", sync);
      cb.addEventListener("change", sync);
      sel.addEventListener("change", sync);
      if (only) only.addEventListener("change", sync);
      sel.disabled = !cb.checked;
      if (only) only.disabled = !cb.checked;
      if (pagesSel) pagesSel.disabled = !(cb.checked && only && only.checked);
      if (joinSel) joinSel.disabled = !(cb.checked && only && only.checked);
    })();

    // Versi mana saja yang dicentang di grid; kalau tidak ada satupun
    // dicentang, jatuh balik ke bahasa yang sedang aktif di aplikasi
    // utama supaya kotak Tampilkan tidak pernah kosong tanpa alasan.
    function getCheckedVersions() {
      const grid = el("psVersionGrid");
      const boxes = grid ? Array.from(grid.querySelectorAll("input[type=checkbox]:checked")) : [];
      const codes = boxes.map((b) => b.value);
      return codes.length ? codes : [typeof currentLang !== "undefined" ? currentLang : "ind"];
    }

    // Untuk tiap referensi (dipisah ";" antar kitab, "," dalam kitab
    // yang sama -- lihat parseReferenceList), kumpulkan teks dari SEMUA
    // versi tercentang yang punya data untuk pasal itu -- hasilnya
    // dipakai baik untuk pratinjau ketik-cepat maupun untuk ditayangkan
    // ke Layar 2.
    function resolveRefBlocks() {
      if (!input || typeof parseReference !== "function" || typeof getChapterVerses !== "function") return [];
      const refs = parseReferenceList(input.value);
      const versions = getCheckedVersions();
      const out = [];
      refs.forEach((ref) => {
        const vStart = ref.verseStart || 1;
        const vEnd = ref.verseEnd || vStart;
        const versionBlocks = [];
        versions.forEach((code) => {
          const verses = getChapterVerses(code, ref.book.num, ref.chapter);
          if (!verses.length) return;
          const matched = ref.verseStart ? verses.filter((v) => v.verse >= vStart && v.verse <= vEnd) : verses;
          if (!matched.length) return;
          const text = matched.map((v) => (matched.length > 1 ? `${v.verse} ${(typeof verseDisplayText === "function" ? verseDisplayText(v) : v.text)}` : (typeof verseDisplayText === "function" ? verseDisplayText(v) : v.text))).join(" "); // v69: + nomor Strong KJV
          versionBlocks.push({ code, label: VERSION_LABELS[code] || code.toUpperCase(), text, verses: matched });
        });
        if (!versionBlocks.length) return;
        const bookName = (versionBlocks[0].verses[0] && versionBlocks[0].verses[0].bookName) || ref.book.name;
        const refLabel = ref.verseStart
          ? `${bookName} ${ref.chapter}:${vStart}${ref.verseEnd && ref.verseEnd !== vStart ? "-" + ref.verseEnd : ""}`
          : `${bookName} ${ref.chapter}`;
        out.push({ refLabel, versions: versionBlocks });
      });
      return out;
    }

    // BARU (18 Sep 2026, permintaan operator) -- baca pilihan "Kalau lebih
    // dari 1 ayat, gabung jadi" (#psQuickGroupMode). Balikan angka
    // (ukuran tiap kelompok) atau Infinity untuk "all" (semua jadi 1).
    // 1 (bawaan) = perilaku LAMA, tidak berubah sama sekali.
    function getQuickGroupSize() {
      const sel = el("psQuickGroupMode");
      if (!sel) return 1;
      return sel.value === "all" ? Infinity : (parseInt(sel.value, 10) || 1);
    }
    // Pecah daftar blok (hasil resolveRefBlocks(), 1 blok = 1 ayat/rentang)
    // jadi kelompok-kelompok berisi `groupSize` ayat, pakai verse id dari
    // versi PERTAMA tercentang tiap blok (konsisten dengan "➕ Daftar" yang
    // memang sudah lebih dulu begini -- Kumpulan Ayat tersimpan 1 bahasa).
    // Balikan: array of { verseIds: [...] } -- 1 elemen = 1 slide nanti.
    function groupBlocksVerseIds(blocks, groupSize) {
      const flatIds = [];
      blocks.forEach((b) => { if (b.versions[0]) flatIds.push(...b.versions[0].verses.map((v) => v.id)); });
      const groups = [];
      for (let i = 0; i < flatIds.length; i += groupSize) groups.push(flatIds.slice(i, i + groupSize));
      return groups;
    }

    // BARU (v54, 15 Okt 2026) -- bangun 1 slide gabungan MULTI-BAHASA dari
    // hasil resolveRefBlocks(). Ayat-ayat (dari semua blok) dikelompokkan
    // `groupSize` per slide (kelompok PERTAMA yang ditayangkan, sama seperti
    // perilaku "Tampilkan" lama). Tiap ayat = 1 kelompok berisi 1 baris per
    // versi tercentang, urutan versi SAMA di tiap ayat -- jadi Wahyu 2:5 IND
    // lalu Wahyu 2:5 ENG, bukan semua IND dulu baru semua ENG.
    // Balikan: { ref, groups:[{ref?, texts:[{label,text}]}], flatTexts }
    // (flatTexts = cadangan per-bahasa untuk pratinjau/Layar 2 versi lama).
    function buildMultiLangGroupSlide_(blocks, groupSize) {
      const versions = getCheckedVersions();
      const flat = [];
      blocks.forEach((b) => {
        const first = b.versions[0];
        if (!first) return;
        first.verses.forEach((v) => flat.push({ bookNum: v.bookNumber, chapter: v.chapter, verse: v.verse, id: v.id, bookName: v.bookName }));
      });
      if (!flat.length) return null;
      const size = groupSize === Infinity ? flat.length : groupSize;
      const chosen = flat.slice(0, size);
      const eachRef = !el("psQuickEachRef") || !!el("psQuickEachRef").checked;
      const groups = [];
      chosen.forEach((v) => {
        const texts = [];
        versions.forEach((code) => {
          const list = getChapterVerses(code, v.bookNum, v.chapter) || [];
          const hit = list.find((x) => x.verse === v.verse);
          if (hit) texts.push({ code, label: VERSION_LABELS[code] || code.toUpperCase(), text: (typeof verseDisplayText === "function" ? verseDisplayText(hit) : hit.text) });
        });
        if (!texts.length) return;
        groups.push({ ref: eachRef ? `${v.bookName} ${v.chapter}:${v.verse}` : "", texts, _v: v });
      });
      if (!groups.length) return null;
      // Nama gabungan di paling atas: pakai pola yang sama dengan combineVerseGroupForSlide()
      // (rentang "1-3" kalau berurutan 1 kitab+pasal; selain itu dipisah ";").
      const refGroups = [];
      groups.forEach((g) => {
        const v = g._v;
        const last = refGroups[refGroups.length - 1];
        if (last && last.bookName === v.bookName && last.chapter === v.chapter) last.nums.push(v.verse);
        else refGroups.push({ bookName: v.bookName, chapter: v.chapter, nums: [v.verse] });
      });
      const ref = refGroups.map((g) => {
        const lo = g.nums[0], hi = g.nums[g.nums.length - 1];
        return `${g.bookName} ${g.chapter}:${lo === hi ? lo : lo + "-" + hi}`;
      }).join("; ");
      // Cadangan datar per-bahasa (tanpa struktur kelompok).
      const flatTexts = versions.map((code) => {
        const parts = groups.map((g) => { const t = g.texts.find((x) => x.code === code); return t ? `${g._v.verse} ${t.text}` : ""; }).filter(Boolean);
        return parts.length ? { code, label: VERSION_LABELS[code] || code.toUpperCase(), text: parts.join(" ") } : null;
      }).filter(Boolean);
      const notesExtra = buildVerseNotesExtra_(groups.map((g) => g._v)); // v57
      // v62: nama di atas blok = rentang gabungan (mis. "Matius 28:19-20"), bukan per ayat.
      // Tanpa centang nama ayat: tetap per ayat berpasangan tanpa nama (perilaku lama).
      let outGroups = groups;
      if (eachRef && typeof mergeSlideGroupsByRange_ === "function") {
        outGroups = mergeSlideGroupsByRange_(groups.map((g) => ({ texts: g.texts, _bk: g._v.bookNum, _ch: g._v.chapter, _vs: g._v.verse, _bn: g._v.bookName })));
      } else {
        groups.forEach((g) => { delete g._v; });
      }
      return { ref, groups: outGroups, flatTexts, extra: notesExtra };
    }

    // BARU (v65) -- versi yang dicentang tapi datanya BELUM ada di perangkat (mis. Pinyin belum terunduh)
    // dulu diam-diam dilewati; sekarang diberi peringatan di pratinjau.
    function missingVersionsWarning_() {
      if (typeof verseIndex === "undefined" || !verseIndex || typeof bibleData === "undefined" || !bibleData.length) return "";
      const miss = getCheckedVersions().filter((c) => !verseIndex[c]);
      if (!miss.length) return "";
      return `<p class="present-saved-empty" style="color:#b45309;">⚠️ Belum ada datanya di perangkat ini: ${escapeHtml(miss.map((c) => VERSION_LABELS[c] || c).join(", "))}. Buka menu ⋮ &gt; 📥 Bahasa yang Diunduh &amp; Disimpan &gt; ☑️ Centang semua, lalu 🔄 Sinkronkan ulang Alkitab.</p>`;
    }
    function updatePreview() {
      if (!preview) return;
      const blocks = resolveRefBlocks();
      const warn_ = missingVersionsWarning_();
      if (!blocks.length) { preview.innerHTML = warn_ + '<p class="present-saved-empty">Belum ada ayat cocok.</p>'; return; }
      preview.innerHTML = warn_ + blocks.map((b) => `<div class="ps-quick-preview-block"><b>${escapeHtml(b.refLabel)}</b>${b.versions.map((v) => `<div class="ps-quick-preview-vrow"><span class="ps-quick-preview-vtag">${escapeHtml(v.label)}</span>${strongTextToHtml(v.text)}</div>`).join("")}</div>`).join("");
    }

    if (input) {
      input.addEventListener("input", updatePreview);
      input.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); el("psQuickShowBtn").click(); } });
    }
    if (el("psVersionGrid")) {
      el("psVersionGrid").querySelectorAll("input[type=checkbox]").forEach((cb) => cb.addEventListener("change", updatePreview));
    }
    // book169 -- pilihan "Mandarin + Pinyin: nempel" diingat di perangkat ini.
    if (el("psQuickRubyMode")) {
      try { const sv = localStorage.getItem("ps_ruby_mode"); if (sv === "nempel" || sv === "biasa") el("psQuickRubyMode").value = sv; } catch (e) { /* abaikan */ }
      el("psQuickRubyMode").addEventListener("change", () => { try { localStorage.setItem("ps_ruby_mode", el("psQuickRubyMode").value); } catch (e) { /* abaikan */ } });
    }
    // book179 -- di mode 2 layar ("ps-dual-live") ▶️ Tampilkan hanya menaruh ayat di kotak "Berikutnya" (perlu ▶ Tayangkan lagi).
    // ⚡ Langsung ke Layar 2 = SAMA seperti Tampilkan tetapi langsung tayang di present.html tanpa lewat kotak Berikutnya.
    let quickForceLive_ = false;
    let quickForceStage_ = false; // book234 -- tombol 👁️ Pratinjau: SELALU taruh dulu di kotak Berikutnya (belum tayang)
    // book181 -- ⚡ Langsung ke Layar 2: SEMUA ayat yang diketik (mis. Pengkhotbah 3:10-11) dipecah per "Kalau lebih dari 1 ayat, gabung jadi"
    // (1,2,3,4,5 ayat / semua), slide pertama LANGSUNG tayang di present.html, dan panah kiri/kanan (atau clicker) berjalan melewati
    // SEMUA kelompok -- sisa terakhir yang kurang dari N tetap tampil (11 ayat dibagi 5 = 5+5+1). Tidak disimpan ke Kumpulan Ayat.
    // book181e -- dipakai ⚡ DAN ▶️ Tampilkan: pecah SEMUA ayat (juga 1 rentang seperti Pengkhotbah 2:1-30) per N ayat/slide.
    // stage=true (mode 2 layar, ▶️ Tampilkan): slide pertama hanya diantre di "Berikutnya"; daftar baru aktif saat ▶ Tayangkan.
    // book233 -- "Notes saja" + "bagi jadi N slide": ubah ayat-ayat yang diketik menjadi daftar HALAMAN catatan kaki.
    // Kosong ([]) bila fitur tidak aktif / catatannya cukup 1 slide -> jalur LAMA dipakai (tidak ada yang berubah).
    function notesPageItemsForBlocks_(blocks) {
      const pf = notesPrefs_(); if (!pf.on || !pf.only) return [];
      const ps = el("psQuickNotesPages"), req = ps ? (ps.value === "auto" ? 0 : parseInt(ps.value, 10) || 0) : 0;
      if (req === 1) return [];
      const verses = [];
      blocks.forEach((b) => { if (b.versions[0]) verses.push(...b.versions[0].verses); });
      const items = [];
      // book240 -- "Digabung jadi 1": catatan beberapa ayat dijadikan SATU slide (nama tiap ayat tetap ditulis di depan catatannya).
      // Ukuran gabungan mengikuti "Kalau lebih dari 1 ayat, gabung jadi N" (1 = semua ayat yang diketik digabung; "semua" = semua).
      const js = el("psQuickNotesJoin");
      if (js && js.value === "join" && verses.length > 1) {
        const g = getQuickGroupSize();
        const gSize = (g === Infinity || g <= 1) ? verses.length : g;
        for (let i = 0; i < verses.length; i += gSize) {
          const ids = verses.slice(i, i + gSize).map((v) => v.id);
          const probe = { type: "verse", verseId: ids[0], verseIds: ids, notesPage: { i: 1, n: req, lang: pf.lang, join: 1 } };
          const entries = noteEntriesForItem_(probe, pf.lang); if (!entries.length) continue;
          const pages = mergedNotesPages_(entries, req);
          pages.forEach((_, k) => items.push({ type: "verse", verseId: ids[0], verseIds: ids.slice(), notesPage: { i: k + 1, n: pages.length, lang: pf.lang, join: 1, r: req } }));
        }
        return items;
      }
      let multi = false;
      verses.forEach((v) => {
        const nt = fullNoteTextForVerse_(v, pf.lang); if (!nt) return;
        const pages = splitNotesText_(nt.text, req);
        if (pages.length > 1) multi = true;
        pages.forEach((_, k) => items.push({ type: "verse", verseId: v.id, notesPage: { i: k + 1, n: pages.length, lang: pf.lang } }));
      });
      return multi ? items : [];
    }
    function tryNotesPages_(blocks, stage) {
      const items = notesPageItemsForBlocks_(blocks);
      if (!items.length || typeof sendGenericItemLive !== "function") return false;
      const label = (input && input.value.trim()) || "Catatan kaki";
      const goLive = () => { setActivePlaylist(items, 0, label); sendGenericItemLive(items[0]); clearMonitorVideo_(); };
      if (stage) { const d0 = notesPageData_(items[0]); stageNext(d0 ? d0.ref : label, d0 ? "📝 " + d0.text.slice(0, 120) + "  (+" + (items.length - 1) + " slide berikutnya)" : label, goLive); }
      else goLive();
      return true;
    }
    function startQuickPlaylist_(blocks, stage) {
      const verses = [];
      blocks.forEach((b) => { if (b.versions[0]) verses.push(...b.versions[0].verses); });
      if (!verses.length || typeof sendGenericItemLive !== "function") return false;
      const groupSize = getQuickGroupSize();
      const gSize = groupSize === Infinity ? verses.length : Math.max(1, groupSize);
      const eachRef = !el("psQuickEachRef") || !!el("psQuickEachRef").checked;
      const langModeSel = el("psQuickLangMode");
      const checkedCodes = getCheckedVersions();
      // banyak versi tercentang + 1 ayat/slide = tumpuk semua versi (seperti Tampilkan lama); gabung >1 ayat = sesuai pilihan "1 slide"
      const multi = checkedCodes.length > 1 && ((langModeSel && langModeSel.value === "multi") || gSize === 1);
      const items = [];
      for (let i = 0; i < verses.length; i += gSize) {
        const ids = verses.slice(i, i + gSize).map((v) => v.id);
        const item = { type: "verse", verseId: ids[0] };
        if (ids.length > 1) item.verseIds = ids.slice();
        if (multi) { item.langs = checkedCodes.slice(); item.eachRef = eachRef; item.ruby = rubyModeOn_(); }
        else if (ids.length > 1 && eachRef) item.eachRef = true;
        items.push(item);
      }
      const label = (input && input.value.trim()) || "Ayat langsung";
      const goLive = () => {
        setActivePlaylist(items, 0, label);
        sendGenericItemLive(items[0]);
        clearMonitorVideo_();
      };
      if (stage) {
        const ids0 = items[0].verseIds || [items[0].verseId];
        let c0 = null;
        try { c0 = typeof combineVerseGroupForSlide === "function" ? combineVerseGroupForSlide(ids0) : null; } catch (e) { c0 = null; }
        stageNext(c0 ? c0.ref : label, (c0 ? c0.text : label) + (items.length > 1 ? "  (+" + (items.length - 1) + " slide berikutnya)" : ""), goLive);
      } else goLive();
      return true;
    }
    if (el("psQuickLiveBtn")) {
      el("psQuickLiveBtn").addEventListener("click", () => {
        const blocks = resolveRefBlocks();
        if (tryNotesPages_(blocks, false)) return; // book233
        if (!startQuickPlaylist_(blocks, false)) { quickForceLive_ = true; try { el("psQuickShowBtn").click(); } finally { quickForceLive_ = false; } }
      });
    }
    if (el("psQuickPreviewBtn")) el("psQuickPreviewBtn").addEventListener("click", () => { quickForceStage_ = true; try { el("psQuickShowBtn").click(); } finally { quickForceStage_ = false; } });
    if (el("psQuickShowBtn")) {
      el("psQuickShowBtn").addEventListener("click", () => {
        const blocks = resolveRefBlocks();
        if (!blocks.length) return;
        if (tryNotesPages_(blocks, (quickForceStage_ || (isDualLive() && !quickForceLive_)))) return; // book233 -- catatan kaki saja, dibagi beberapa slide
        const groupSize = getQuickGroupSize();
        // book181e -- lebih dari 1 ayat (termasuk 1 rentang "2:1-30"): pecah per N ayat/slide + panah lanjut.
        // (Pengecualian: banyak referensi + "semua versi dalam 1 slide" tetap pakai jalur gabungan lama di bawah.)
        {
          const totalV = blocks.reduce((n, b) => n + (b.versions[0] ? b.versions[0].verses.length : 0), 0);
          const lm = el("psQuickLangMode");
          const oldMulti = !!(lm && lm.value === "multi") && getCheckedVersions().length > 1 && blocks.length > 1 && groupSize > 1;
          if (totalV > 1 && !oldMulti && startQuickPlaylist_(blocks, (quickForceStage_ || (isDualLive() && !quickForceLive_)))) return;
        }
        // BARU (18 Sep 2026) -- kalau ada LEBIH DARI 1 ayat DAN operator
        // memilih gabung >1 ayat/slide, "Tampilkan" mengirim GABUNGAN N
        // ayat PERTAMA (bukan cuma 1 ayat pertama seperti bawaan) --
        // sisanya (kalau masih ada) tetap hanya lewat "➕ Daftar" (sama
        // seperti perilaku lama, lihat catatan di bawah). Versi Alkitab:
        // dibatasi ke versi PERTAMA tercentang saat menggabung (>1 versi
        // sekaligus + >1 ayat sekaligus jadi terlalu padat di 1 slide).
        // BARU (v54) -- multi-bahasa dalam 1 slide gabungan: dipakai kalau
        // operator memilih "Semua versi tercentang dalam 1 slide" DAN ada
        // >1 versi tercentang. Pilihan lain jatuh ke perilaku lama (di bawah).
        const langModeSel = el("psQuickLangMode");
        const wantMulti = !!(langModeSel && langModeSel.value === "multi") && getCheckedVersions().length > 1;
        if (wantMulti && blocks.length > 1 && groupSize > 1) {
          const slideInfo = buildMultiLangGroupSlide_(blocks, groupSize);
          if (slideInfo) {
            const doSendM = () => {
              if (typeof Presentation !== "undefined" && Presentation.postRaw) {
                Presentation.postRaw(Object.assign({ type: "verse", ref: slideInfo.ref, texts: slideInfo.flatTexts, groups: rubyGroups_(slideInfo.groups) }, slideInfo.extra || {}));
              }
              renderStudioPreview({ type: "verse", ref: slideInfo.ref, texts: slideInfo.flatTexts, groups: rubyGroups_(slideInfo.groups) });
              clearMonitorVideo_();
            };
            if ((quickForceStage_ || (isDualLive() && !quickForceLive_))) stageNext(slideInfo.ref, slideInfo.flatTexts.map((t) => "[" + t.label + "] " + t.text).join("  "), doSendM);
            else doSendM();
            return;
          }
        }
        if (blocks.length > 1 && groupSize > 1 && typeof combineVerseGroupForSlide === "function") {
          const groups = groupBlocksVerseIds(blocks, groupSize);
          const firstGroupIds = groups[0] || [];
          // BARU (v56) -- gabungan 1 bahasa + "nama ayat di atas tiap ayat" (kotak centang aktif).
          if (firstGroupIds.length > 1 && (!el("psQuickEachRef") || el("psQuickEachRef").checked) && typeof resolveMultiLangVerseItem_ === "function") {
            const ml = resolveMultiLangVerseItem_({ type: "verse", verseId: firstGroupIds[0], verseIds: firstGroupIds, eachRef: true });
            if (ml) {
              const payloadG = Object.assign({ type: "verse", ref: ml.ref, texts: ml.flatTexts, groups: rubyGroups_(ml.groups) }, buildVerseNotesExtra_(versesFromIds_(firstGroupIds))); // v57 (+ book169: nempel)
              const doSendG = () => {
                if (typeof Presentation !== "undefined" && Presentation.postRaw) Presentation.postRaw(payloadG);
                renderStudioPreview(payloadG);
                clearMonitorVideo_();
              };
              if ((quickForceStage_ || (isDualLive() && !quickForceLive_))) stageNext(ml.ref, ml.groups.map((g) => (g.ref ? g.ref + " " : "") + g.texts.map((t) => t.text).join(" ")).join("  "), doSendG);
              else doSendG();
              return;
            }
          }
          const combined = combineVerseGroupForSlide(firstGroupIds);
          const doSend = () => {
            if (typeof Presentation !== "undefined" && Presentation.sendVerseCombined) {
              Presentation.sendVerseCombined(combined.ref, combined.text, buildVerseNotesExtra_(versesFromIds_(firstGroupIds))); // v57: + notes
            }
            renderStudioPreview({ type: "verse", ref: combined.ref, texts: [{ label: "", text: combined.text }] });
            clearMonitorVideo_();
          };
          if ((quickForceStage_ || (isDualLive() && !quickForceLive_))) stageNext(combined.ref, combined.text, doSend);
          else doSend();
          return;
        }
        // Referensi pertama saja yang ditayangkan (kalau user ketik
        // beberapa referensi dipisah ";", sisanya tetap kelihatan di
        // pratinjau ketik-cepat untuk dipilih satu-satu / ditambah ke
        // Kumpulan Ayat), tapi SEMUA versi tercentang untuk referensi
        // itu tayang sekaligus bertumpuk di Layar 2.
        const first = blocks[0];
        // PERBAIKAN: renderStudioPreview() dipindah ke DALAM doSend()
        // (bukan hanya di cabang 1-monitor) supaya saat dipakai di mode
        // dual monitor lewat kotak "Berikutnya" -> "▶ Tayangkan", kotak
        // "Tayang" juga ikut ter-update persis saat konten itu benar-
        // benar didorong live (bukan cuma saat diketik/diantre).
        const doSend = () => {
          if (typeof Presentation !== "undefined" && Presentation.sendVerseMulti) {
            Presentation.sendVerseMulti(first.refLabel, rubyTexts_(first.versions.map((v) => ({ code: v.code, label: v.label, text: v.text }))), buildVerseNotesExtra_(first.versions[0] ? first.versions[0].verses : [])); // v57: + notes (book169: + nempel)
          }
          renderStudioPreview({ type: "verse", ref: first.refLabel, texts: rubyTexts_(first.versions.map((v) => ({ code: v.code, label: v.label, text: v.text }))) });
          clearMonitorVideo_(); // ayat bukan video -- sembunyikan area video Monitor 3
        };
        const previewText = first.versions.map((v) => `[${v.label}] ${stripStrongMarkers(v.text)}`).join("  ");
        if ((quickForceStage_ || (isDualLive() && !quickForceLive_))) stageNext(first.refLabel, previewText, doSend);
        else doSend();
      });
    }
    if (el("psQuickAddBtn")) {
      el("psQuickAddBtn").addEventListener("click", async () => {
        // Kumpulan Ayat tersimpan per-ayat 1 bahasa (format lama) --
        // dipakai versi PERTAMA yang tercentang supaya format
        // penyimpanan yang sudah ada tidak berubah.
        // BARU (v56) -- kalau pilihan "Semua versi tercentang dalam 1 slide
        // (multi-bahasa)" aktif DAN >1 versi dicentang, item disimpan DENGAN
        // daftar bahasanya (it.langs, lihat addVerseGroupToCollection()) --
        // ayat di tiap bahasa dicari lagi saat ditayangkan.
        const blocks = resolveRefBlocks();
        if (!blocks.length || typeof addVerseToCollection !== "function") return;
        const verses = [];
        blocks.forEach((b) => { if (b.versions[0]) verses.push(...b.versions[0].verses); });
        if (!verses.length) return;
        const sel = el("psCollectionSelect");
        const username = typeof currentUser !== "undefined" ? currentUser : null;
        const name = (sel && sel.value && loadCollections(username)[sel.value]) ? loadCollections(username)[sel.value].name : await promptCollectionName(username);
        if (!name) return;
        const langModeSel = el("psQuickLangMode");
        const checkedCodes = getCheckedVersions();
        const multiOpts = (langModeSel && langModeSel.value === "multi" && checkedCodes.length > 1)
          ? { langs: checkedCodes.slice(), eachRef: !el("psQuickEachRef") || !!el("psQuickEachRef").checked, ruby: rubyModeOn_() }
          : null;
        // BARU (18 Sep 2026, permintaan operator) -- "Kalau lebih dari 1
        // ayat, gabung jadi": groupSize 1 (bawaan) = perilaku LAMA persis
        // (1 ayat = 1 item/slide, addVerseToCollection() seperti sebelum
        // ini ada). groupSize >1/"all" = tiap N ayat BERURUTAN jadi 1
        // item gabungan (addVerseGroupToCollection(), js/collections.js) --
        // kalau sisa ayat terakhir kurang dari N, tetap digabung apa
        // adanya (mis. 5 ayat, gabung 2 -> 2+2+1, BUKAN dibuang).
        const groupSize = getQuickGroupSize();
        // book233 -- hitung hasil tiap penambahan: item yang PERSIS SAMA (ayat + bahasa + halaman catatan) tidak ditambah 2x, dan operator diberi tahu.
        let added = 0, skipped = 0;
        const track = () => { try { if (window.__colLastDup) skipped++; else added++; } catch (e) { added++; } };
        const npItems = notesPageItemsForBlocks_(blocks);
        if (npItems.length) {
          npItems.forEach((it) => { addItemToCollection(username, name, it); track(); }); // halaman catatan kaki (1/N ... N/N)
        } else if (multiOpts) {
          // multi-bahasa: groupSize 1 -> 1 item per ayat (tiap item tampil semua bahasa)
          const gSize = groupSize === Infinity ? verses.length : Math.max(1, groupSize);
          for (let i = 0; i < verses.length; i += gSize) {
            addVerseGroupToCollection(username, name, verses.slice(i, i + gSize).map((v) => v.id), multiOpts); track();
          }
        } else if (groupSize > 1 && verses.length > 1 && typeof addVerseGroupToCollection === "function") {
          const gSize = groupSize === Infinity ? verses.length : groupSize;
          for (let i = 0; i < verses.length; i += gSize) {
            addVerseGroupToCollection(username, name, verses.slice(i, i + gSize).map((v) => v.id), { eachRef: !el("psQuickEachRef") || !!el("psQuickEachRef").checked }); track();
          }
        } else {
          verses.forEach((v) => { addVerseToCollection(username, name, v.id); track(); });
        }
        // pesan hasil di samping tombol ➕ Daftar (hilang sendiri) -- supaya jelas apa yang terjadi, termasuk "sudah ada"
        try {
          const colNow = Object.values(loadCollections(username)).find((c) => c.name === name);
          const total = colNow ? colNow.items.length : "?";
          const what = npItems.length ? "halaman catatan kaki" : (multiOpts ? "ayat (" + checkedCodes.map((c) => (VERSION_LABELS[c] || c)).join("+") + ")" : "ayat");
          let msg = "";
          if (added && !skipped) msg = "✅ " + added + " " + what + " ditambahkan ke Daftar “" + name + "” (kini " + total + " item).";
          else if (added && skipped) msg = "✅ " + added + " ditambahkan, " + skipped + " sudah ada (tidak dobel). Kini " + total + " item.";
          else msg = "ℹ️ Sudah ada di Daftar “" + name + "” (" + what + " yang sama) — tidak ditambah dua kali.";
          let box = el("psQuickAddMsg");
          if (!box) { box = document.createElement("div"); box.id = "psQuickAddMsg"; box.className = "ps-quick-add-msg"; el("psQuickAddBtn").insertAdjacentElement("afterend", box); }
          box.textContent = msg; box.hidden = false;
          clearTimeout(box.__t); box.__t = setTimeout(() => { box.hidden = true; }, 7000);
        } catch (e) { /* pesan hanya tambahan */ }
        renderCollectionSelect();
      });
    }
  }

  // ------------------------------------------------------------
  // Picker "Simpan ke Kumpulan Ayat / Media Tersimpan" (menggantikan
  // prompt() browser polos) -- menampilkan nama yang SUDAH PERNAH
  // dipakai sebagai rekomendasi klik-langsung, diurutkan dari yang
  // PALING BARU dipakai, plus kotak teks untuk ketik nama baru.
  // Dipanggil dengan `await`, mengembalikan nama yang dipilih/diketik,
  // atau null kalau Batal.
  //
  // `kind`: "collection" (default, dari getRecentCollectionNames --
  // js/collections.js, sinkron ke Sheet) ATAU "media" (dari
  // getRecentMediaNames -- js/collections.js, IndexedDB lokal per
  // perangkat). Dipisah 20 Agu 2026 supaya tombol "➕ Daftar" di tab
  // File & "💾 Simpan ke Media Tersimpan" di tab YouTube JUGA dapat
  // rekomendasi nama terakhir (sebelumnya cuma tab Alkitab yang punya
  // ini) -- 1 komponen dipakai bersama, judul dialognya menyesuaikan.
  // ------------------------------------------------------------
  function promptSaveName(kind, username, defaultName) {
    const isMedia = kind === "media";
    return new Promise((resolve) => {
      const overlay = el("collectionNamePicker");
      const titleEl = el("collectionNamePickerTitle");
      const hintEl = el("collectionNamePickerHint");
      const recentWrap = el("collectionNamePickerRecent");
      const input = el("collectionNamePickerInput");
      const saveBtn = el("collectionNamePickerSaveBtn");
      const cancelBtn = el("collectionNamePickerCancelBtn");
      const recentFn = isMedia ? getRecentMediaNames : getRecentCollectionNames;
      if (!overlay || !input || typeof recentFn !== "function") {
        // Fallback kalau markup/fungsi belum ada (mis. versi lama) --
        // tetap jalan seperti sebelumnya.
        resolve(prompt(isMedia ? "Nama untuk item ini di Media Tersimpan:" : "Nama Kumpulan Ayat:", defaultName || (isMedia ? "" : "Kumpulan Baru")));
        return;
      }
      if (titleEl) titleEl.textContent = isMedia ? "Simpan ke Media Tersimpan" : "Simpan ke Kumpulan Ayat";
      if (hintEl) hintEl.textContent = isMedia
        ? "Pilih nama yang pernah dipakai, atau ketik nama baru."
        : "Pilih kumpulan yang sudah ada, atau ketik nama baru.";
      Promise.resolve(recentFn(username, 8)).then((recent) => {
        recent = recent || [];
        recentWrap.innerHTML = recent.length
          ? recent.map((n, i) => `<button type="button" class="cnp-chip${i === 0 ? " newest" : ""}">${escapeHtml(n)}</button>`).join("")
          : `<span class="cnp-empty">${isMedia ? "Belum ada Media Tersimpan sebelumnya." : "Belum ada Kumpulan Ayat tersimpan."}</span>`;
        recentWrap.querySelectorAll(".cnp-chip").forEach((chip, i) => {
          chip.addEventListener("click", () => { input.value = recent[i]; input.focus(); });
        });
        input.value = defaultName || (isMedia ? "" : recent[0] || "");
        setTimeout(() => { input.focus(); input.select(); }, 30);
      });

      function cleanup(result) {
        overlay.hidden = true;
        saveBtn.removeEventListener("click", onSave);
        cancelBtn.removeEventListener("click", onCancel);
        input.removeEventListener("keydown", onKeydown);
        resolve(result);
      }
      function onSave() { cleanup((input.value || "").trim() || null); }
      function onCancel() { cleanup(null); }
      function onKeydown(e) { if (e.key === "Enter") onSave(); if (e.key === "Escape") onCancel(); }

      saveBtn.addEventListener("click", onSave);
      cancelBtn.addEventListener("click", onCancel);
      input.addEventListener("keydown", onKeydown);
      overlay.hidden = false;
    });
  }
  // Nama lama tetap ada (dipakai tab Alkitab) supaya tidak perlu ubah
  // pemanggil lain -- sekarang tinggal pembungkus tipis promptSaveName().
  function promptCollectionName(username, defaultName) {
    return promptSaveName("collection", username, defaultName);
  }

  // ------------------------------------------------------------
  // File tab -- gambar langsung + PDF dikonversi per-halaman (pdf.js,
  // dimuat lazy dari CDN hanya saat ada PDF diunggah). pptx TIDAK
  // dirender asli di sini (butuh mesin render PowerPoint sungguhan) --
  // tetap diarahkan untuk disimpan sebagai PDF dulu (lihat hint di
  // index.html), supaya hasilnya persis seperti PowerPoint.
  // ------------------------------------------------------------
  const PDFJS_VERSION = "3.11.174";
  let pdfjsLoadPromise = null;
  // book221 -- PDF OFFLINE: pdf.js (+ worker) sekarang disimpan LOKAL di js/vendor/pdfjs/ dan ikut di-precache
  // Service Worker (lihat PRECACHE_EXTRA di sw.js), jadi mengunggah/mengonversi PDF tetap jalan tanpa internet.
  // Dulu hanya dari CDN cdnjs -> begitu offline (atau setelah cache dibersihkan karena versi naik) muncul
  // "Gagal memuat pustaka pembaca PDF". CDN tetap dipakai sebagai cadangan kalau berkas lokal tidak ada.
  const PDFJS_LOCAL_BASE = "js/vendor/pdfjs/";
  const PDFJS_CDN_BASE = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${PDFJS_VERSION}/`;
  function loadPdfJsFrom_(base) {
    return new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = base + "pdf.min.js";
      s.onload = () => {
        if (!window.pdfjsLib) { reject(new Error("pdf.js tidak terbaca")); return; }
        window.pdfjsLib.GlobalWorkerOptions.workerSrc = base + "pdf.worker.min.js";
        resolve(window.pdfjsLib);
      };
      s.onerror = () => { s.remove(); reject(new Error("gagal memuat " + s.src)); };
      document.head.appendChild(s);
    });
  }
  function loadPdfJs() {
    if (window.pdfjsLib) return Promise.resolve(window.pdfjsLib);
    if (pdfjsLoadPromise) return pdfjsLoadPromise;
    pdfjsLoadPromise = loadPdfJsFrom_(PDFJS_LOCAL_BASE)
      .catch(() => loadPdfJsFrom_(PDFJS_CDN_BASE))
      .catch(() => {
        pdfjsLoadPromise = null; // boleh dicoba lagi nanti
        throw new Error("Gagal memuat pustaka pembaca PDF (berkas lokal & CDN tidak tersedia -- cek koneksi internet sekali, lalu buka ulang aplikasi).");
      });
    return pdfjsLoadPromise;
  }

  // Render 1 file PDF jadi array data-URL gambar (1 per halaman), lewat
  // <canvas> tersembunyi. Skala 2x supaya cukup tajam saat ditayangkan
  // penuh 1 layar proyektor.
  async function pdfFileToImages(file) {
    const pdfjsLib = await loadPdfJs();
    const buf = await file.arrayBuffer();
    const pdf = await pdfjsLib.getDocument({ data: buf }).promise;
    const images = [];
    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i);
      const viewport = page.getViewport({ scale: 2 });
      const canvas = document.createElement("canvas");
      canvas.width = viewport.width;
      canvas.height = viewport.height;
      await page.render({ canvasContext: canvas.getContext("2d"), viewport }).promise;
      images.push(canvas.toDataURL("image/jpeg", 0.9));
    }
    return images;
  }

  // ------------------------------------------------------------
  // TAHAP 4 (ROADMAP-drive-sync.md) -- mengunduh ISI 1 item "stub" (baru
  // diketahui dari Drive, images masih kosong -- lihat syncMediaFromDrive()
  // di js/collections.js) ON-DEMAND, dipanggil dari tombol "☁️ Muat dari
  // Drive" di renderMediaList(). Mengembalikan true/false (berhasil atau
  // tidak) -- item yang sama diTIMPA ulang (put() dengan id sama) di
  // IndexedDB begitu berhasil, supaya lain kali dibuka lagi (mis. sesi
  // berikutnya) tidak perlu diunduh ulang.
  async function loadDriveMediaOnDemand(item) {
    if (!item || !item.driveFileId || typeof Sync === "undefined" || typeof Sync.fetchMediaFile !== "function") return false;
    const username = typeof currentUser !== "undefined" ? currentUser : null;
    const dataUrl = await Sync.fetchMediaFile(username, item.driveFileId);
    if (!dataUrl) return false;
    const mime = (dataUrl.match(/^data:([^;]+);/) || [, ""])[1] || item.driveMimeType || "";
    try {
      if (/^application\/pdf$/i.test(mime)) {
        // Render ulang jadi gambar per halaman (sama seperti saat PERTAMA
        // kali diunggah, lihat pdfFileToImages() di atas) -- fetchMediaFile
        // cuma mengembalikan berkas PDF MENTAH (itulah yang diunggah,
        // lihat uploadSource di addMediaItem() js/collections.js), jadi
        // perlu dirender ulang lagi di perangkat ini supaya bisa ditayangkan
        // per halaman seperti biasa, bukan cuma bisa diunduh.
        const res = await fetch(dataUrl);
        const blob = await res.blob();
        const file = new File([blob], item.sourceFileName || item.name || "berkas.pdf", { type: "application/pdf" });
        const images = await pdfFileToImages(file);
        item.images = images;
        item.originalFile = dataUrl; // simpan juga PDF aslinya, sama seperti psKeepOriginalPdf
        item.type = "image";
      } else if (/^image\//i.test(mime)) {
        item.images = [dataUrl];
        item.type = "image";
      } else {
        // Jenis lain (jarang -- uploadSource seharusnya selalu gambar/PDF)
        // -- tetap disimpan apa adanya supaya minimal bisa diunduh lewat
        // "⬇️" walau preview-nya mungkin tidak terbentuk sempurna.
        item.images = [dataUrl];
        item.originalFile = dataUrl;
      }
      item.driveOnly = false;
      item.updatedAt = new Date().toISOString();
      if (typeof LocalDB !== "undefined") await LocalDB.putMediaItem(item);
      return true;
    } catch (e) {
      console.error("loadDriveMediaOnDemand gagal:", e);
      return false;
    }
  }

  // ------------------------------------------------------------
  // BARU (28 Agu 2026, revisi total) -- Word (.docx DAN .doc lama)
  // diunggah & dijadikan TEKS BIASA (bukan lagi gambar per "halaman"
  // seperti PDF/pptx) -- dipecah jadi beberapa "halaman" teks lewat
  // paginatePlainText() di bawah. Perubahan ini PENTING karena:
  //   1. Dulu tiap halaman Word "dipanggang" jadi 1 gambar <canvas>
  //      ukuran & font TETAP -- Ukuran Teks (A-/A+) & tema Layar 2 SAMA
  //      SEKALI tidak berpengaruh ke gambar itu (huruf di gambar sudah
  //      "beku"). Sekarang teksnya dikirim ke Layar 2 lewat jalur "Teks
  //      Bebas" yang SAMA seperti tab Pesan (lihat sendGenericItemLive(),
  //      it.type === "text") -- otomatis ikut Ukuran Teks, Spasi Baris,
  //      font, & warna tema yang sedang aktif, sama seperti teks lain.
  //   2. Karena jadi item generik bertipe "text", tiap halaman bisa
  //      langsung ditambahkan ke Kumpulan Ayat lewat addTextToCollection()
  //      (js/collections.js) -- TIDAK perlu disimpan ke Media Tersimpan
  //      dulu seperti PDF/gambar (yang memang harus, karena isinya
  //      biner). Kumpulan tujuan boleh yang sudah ada ATAU nama baru
  //      (dialog "➕ Daftar"/"➕ Daftar Semua" di bawah memakai
  //      promptCollectionName() yang sama, yang memang sudah mendukung
  //      mengetik nama kumpulan BARU).
  //   3. Setelah semua halaman ditambahkan ke 1 kumpulan (tombol "➕
  //      Semua ke Kumpulan"), tiap halaman jadi 1 ITEM BERURUTAN di
  //      kumpulan itu -- klik salah satu di panel "Kumpulan Ayat" akan
  //      menjadikannya "playlist aktif" (lihat setActivePlaylist() &
  //      wirePlaylistKeyNav()), sehingga panah kiri/kanan papan
  //      ketik/clicker bisa menggeser maju-mundur ANTAR HALAMAN dokumen
  //      ini, dan begitu lewat halaman pertama/terakhir otomatis lanjut
  //      ke item lain di kumpulan yang sama ("keluar" dari dokumen ini).
  //
  // Catatan keterbatasan (SAMA seperti sebelumnya, cuma dipindah ke
  // sini): mammoth.js hanya membaca TEKS mentah (extractRawText) --
  // gambar/tabel/format asli di Word TIDAK ikut, dan pembagian halaman
  // di sini PERKIRAAN (dipotong ulang per sekitar 700 karakter, bukan
  // sama persis dengan halaman di Microsoft Word).
  // ------------------------------------------------------------
  const MAMMOTH_VERSION = "1.6.0";
  let mammothLoadPromise = null;
  function loadMammoth() {
    if (window.mammoth) return Promise.resolve(window.mammoth);
    if (mammothLoadPromise) return mammothLoadPromise;
    mammothLoadPromise = new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = `https://cdnjs.cloudflare.com/ajax/libs/mammoth/${MAMMOTH_VERSION}/mammoth.browser.min.js`;
      s.onload = () => resolve(window.mammoth);
      s.onerror = () => reject(new Error("Gagal memuat pustaka pembaca Word (cek koneksi internet)."));
      document.head.appendChild(s);
    });
    return mammothLoadPromise;
  }

  // Pecah teks panjang jadi beberapa "halaman" (~700 karakter/halaman),
  // SEBISA MUNGKIN di batas paragraf supaya tidak memotong kalimat di
  // tengah -- kalau ada 1 paragraf yang sendirian sudah lebih panjang
  // dari itu (mis. 1 paragraf raksasa tanpa enter), baru dipotong paksa
  // di spasi terdekat. Dipakai bersama oleh docx (.docx) & doc lama
  // (.doc) di bawah, supaya perilaku "halaman"-nya konsisten.
  function paginatePlainText(rawText, charsPerPage) {
    const LIMIT = charsPerPage || 700;
    const paragraphs = String(rawText || "").split(/\n+/).map((p) => p.trim()).filter(Boolean);
    if (!paragraphs.length) return [String(rawText || "").trim()].filter(Boolean);
    const pages = [];
    let current = "";
    function flush() { if (current.trim()) pages.push(current.trim()); current = ""; }
    paragraphs.forEach((para) => {
      // Paragraf tunggal yang sudah lebih panjang dari 1 halaman -- potong
      // paksa jadi beberapa bagian di spasi terdekat sebelum diproses lagi.
      let remaining = para;
      while (remaining.length > LIMIT * 1.4) {
        let cut = remaining.lastIndexOf(" ", LIMIT);
        if (cut < LIMIT * 0.5) cut = LIMIT;
        flush();
        pages.push(remaining.slice(0, cut).trim());
        remaining = remaining.slice(cut).trim();
      }
      const candidate = current ? current + "\n\n" + remaining : remaining;
      if (candidate.length > LIMIT && current) {
        flush();
        current = remaining;
      } else {
        current = candidate;
      }
    });
    flush();
    return pages.length ? pages : [String(rawText || "").trim()];
  }

  async function docxFileToPages(file) {
    const mammoth = await loadMammoth();
    const buf = await file.arrayBuffer();
    const result = await mammoth.extractRawText({ arrayBuffer: buf });
    const rawText = ((result && result.value) || "").trim();
    if (!rawText) throw new Error("Berkas ini tidak berisi teks yang bisa dibaca (mungkin isinya cuma gambar/tabel).");
    return paginatePlainText(rawText);
  }

  // ------------------------------------------------------------
  // BARU (28 Agu 2026) -- format Word LAMA (.doc biner, sebelum era
  // .docx) dulu DITOLAK MENTAH-MENTAH karena tidak ada pustaka pembaca
  // resmi yang ringan untuk browser. Sekarang dicoba dibaca lewat
  // pendekatan "usaha terbaik" (best-effort): berkas .doc lama pada
  // dasarnya berupa file biner (OLE Compound File) yang MENYELIPKAN teks
  // aslinya di antara data format/biner lain -- di sini kita cukup
  // menyisir seluruh isi berkas & mengambil rangkaian karakter tercetak
  // (huruf/angka/tanda baca) yang cukup panjang sebagai teks, membuang
  // sisanya. Ini BUKAN pembaca .doc yang sungguh mengerti strukturnya
  // (beda dari mammoth.js untuk .docx yang memang format XML resmi) --
  // hasilnya BISA berantakan tergantung isi & versi Word yang membuatnya
  // (mis. ada potongan kata aneh, urutan sedikit meleset). Kalau hasilnya
  // terlalu berantakan/kosong, operator diarahkan membuka di Word lalu
  // "Save As" -> .docx atau PDF untuk hasil yang akurat (jalur itu SUDAH
  // didukung sempurna lewat mammoth.js/pdf.js).
  // ------------------------------------------------------------
  function extractLegacyDocText(arrayBuffer) {
    const bytes = new Uint8Array(arrayBuffer);
    // Decode byte mentah jadi teks -- pakai TextDecoder (jauh lebih cepat
    // & tidak membekukan tab untuk berkas besar dibanding menyambung
    // String.fromCharCode satu-per-satu dalam loop, yang bisa sangat
    // lambat untuk file sampai puluhan MB). "windows-1252" dipilih
    // (bukan utf-8) supaya SETIAP byte tetap menghasilkan 1 karakter apa
    // adanya (fatal:false, tidak melempar error walau banyak byte biner
    // yang bukan teks sungguhan -- bagian itu nanti tersaring sendiri
    // oleh pola regex tercetak di bawah).
    let raw;
    try {
      raw = new TextDecoder("windows-1252", { fatal: false }).decode(bytes);
    } catch (e) {
      // Fallback browser lama yang belum kenal "windows-1252": latin1
      // (ISO-8859-1) hasilnya nyaris sama untuk keperluan menyisir teks.
      raw = new TextDecoder("iso-8859-1", { fatal: false }).decode(bytes);
    }
    // Ambil rangkaian karakter tercetak (spasi s/d ~) sepanjang >= 4 --
    // potongan biner/format non-teks nyaris selalu berisi byte kontrol
    // (0-31) yang memutus rangkaian ini, jadi otomatis tersaring.
    const runs = raw.match(/[\x20-\x7E]{4,}/g) || [];
    const cleaned = runs
      .map((r) => r.replace(/\s+/g, " ").trim())
      // Buang rangkaian yang tidak benar-benar berisi kata (mis. deretan
      // simbol/kode format Word seperti "HYPERLINK" mentah, garis border
      // tabel dsb) -- syaratnya minimal ada 1 potongan 3+ huruf berurutan.
      .filter((r) => /[A-Za-z]{3,}/.test(r))
      // Buang baris yang KEBANYAKAN simbol non-huruf (biasanya sisa kode
      // internal Word, bukan isi dokumen sungguhan).
      .filter((r) => {
        const letters = (r.match(/[A-Za-z]/g) || []).length;
        return letters / r.length > 0.55;
      });
    return cleaned.join("\n").trim();
  }

  async function oldDocFileToPages(file) {
    const buf = await file.arrayBuffer();
    const rawText = extractLegacyDocText(buf);
    if (!rawText || rawText.length < 20) {
      throw new Error('Tidak bisa membaca isi file .doc lama ini secara otomatis (hasil ekstraksi kosong/terlalu sedikit). Buka file ini di Word, lalu "Save As" -> pilih .docx (atau PDF), baru unggah lagi di sini untuk hasil yang akurat.');
    }
    return paginatePlainText(rawText);
  }

  // ------------------------------------------------------------
  // Grid mini-preview (thumbnail) untuk file bertumpuk halaman (PDF/
  // pptx-jadi-gambar) -- dipakai di tab File (sebelum disimpan) MAUPUN
  // di "🖼️ Media Tersimpan" (sesudah disimpan), supaya operator bisa
  // langsung KLIK halaman mana pun yang mau ditayangkan (bukan cuma
  // geser ◀ ▶ satu-satu). Dipanggil dengan array `images` (data-URL),
  // `getIdx`/`onPick(i)` untuk baca & set slide aktif punya pemanggil,
  // dan `toggleBtn` (tombol "🔳" yang sudah ada di baris) untuk
  // menunjukkan/menyembunyikan grid ini.
  // ------------------------------------------------------------
  function wireThumbGrid(container, images, toggleBtn, getIdx, onPick) {
    if (!container || !toggleBtn) return;
    let built = false;
    function build() {
      if (built) return;
      built = true;
      container.innerHTML = "";
      images.forEach((url, i) => {
        const th = document.createElement("button");
        th.type = "button";
        th.className = "ps-thumb";
        th.innerHTML = `<img src="${url}" alt="Halaman ${i + 1}" loading="lazy" /><span class="ps-thumb-num">${i + 1}</span>`;
        th.addEventListener("click", () => { onPick(i); refreshActive(); });
        container.appendChild(th);
      });
    }
    function refreshActive() {
      const cur = getIdx();
      container.querySelectorAll(".ps-thumb").forEach((th, i) => th.classList.toggle("active", i === cur));
    }
    toggleBtn.addEventListener("click", () => {
      build();
      container.hidden = !container.hidden;
      toggleBtn.classList.toggle("active", !container.hidden);
      if (!container.hidden) refreshActive();
    });
    return { refreshActive };
  }

  function wireFileTab() {
    const dz = el("psFileDropzone");
    const input = el("psFileInput");
    const list = el("psFileList");
    if (!dz || !input || !list) return;
    dz.addEventListener("click", () => input.click());
    dz.addEventListener("dragover", (e) => { e.preventDefault(); dz.classList.add("dragover"); });
    dz.addEventListener("dragleave", () => dz.classList.remove("dragover"));
    dz.addEventListener("drop", (e) => {
      e.preventDefault(); dz.classList.remove("dragover");
      handleFiles(e.dataTransfer.files);
    });
    input.addEventListener("change", () => handleFiles(input.files));

    function sendSlide(images, idx) {
      const url = images[idx];
      if (!url) return;
      rawPost({ type: "slide", imageUrl: url });
      renderStudioPreview({ type: "slide", imageUrl: url });
    }

    function buildRow(file, images, statusText, originalFileDataUrl) {
      // `images`: array data-URL (1 gambar biasa = 1 elemen; PDF/Word = 1
      // per halaman). `idx` = slide yang sedang aktif untuk file ini.
      // `originalFileDataUrl` -- BARU, hanya terisi kalau file ini PDF DAN
      // kotak centang "Simpan juga file PDF asli" (psKeepOriginalPdf)
      // dicentang saat diunggah -- disimpan APA ADANYA (bukan hasil
      // render) supaya nanti bisa diunduh utuh sebagai .pdf, bukan cuma
      // gambar per halaman (lihat tombol "⬇️ PDF Asli" di renderMediaList()).
      const wrapper = document.createElement("div");
      wrapper.className = "ps-file-item";
      const row = document.createElement("div");
      row.className = "ps-file-row";
      let idx = 0;
      const multi = images.length > 1;
      row.innerHTML = `<span class="ps-file-name">${escapeHtml(file.name)}${statusText ? ` <em class="ps-file-status">${escapeHtml(statusText)}</em>` : ""}</span>
        <span class="ps-file-actions">
          ${multi ? `<button type="button" class="chip-btn small" data-act="prev">◀</button><span class="ps-file-slide-count" data-role="count">1/${images.length}</span><button type="button" class="chip-btn small" data-act="next">▶</button><button type="button" class="chip-btn small" data-act="grid" title="Lihat semua halaman sebagai mini-preview">🔳</button>` : ""}
          <button type="button" class="chip-btn small" data-act="play">▶️</button>
          <button type="button" class="chip-btn small" data-act="add" title="Simpan berkas ini ke Media Tersimpan (kolom kiri, tersimpan di perangkat ini)">💾 Simpan</button>
          <button type="button" class="chip-btn small" data-act="addcol" title="Langsung masukkan ke Kumpulan Ayat (halaman yang sedang tampil) -- bisa dipindah-pindah urutannya">➕ Daftar</button>
          ${multi ? `<button type="button" class="chip-btn small" data-act="addcolall" title="Masukkan SEMUA ${images.length} halaman sekaligus, berurutan, ke Kumpulan Ayat">➕ Daftar Semua</button>` : ""}
          <button type="button" class="chip-btn small danger" data-act="del">✖️</button>
        </span>`;
      wrapper.appendChild(row);
      const countEl = row.querySelector('[data-role="count"]');
      function updateCount() { if (countEl) countEl.textContent = `${idx + 1}/${images.length}`; }
      const playBtn = row.querySelector('[data-act="play"]');
      if (!images.length) playBtn.disabled = true;
      playBtn.addEventListener("click", () => sendSlide(images, idx));
      const prevBtn = row.querySelector('[data-act="prev"]');
      const nextBtn = row.querySelector('[data-act="next"]');
      let thumbApi = null;
      if (prevBtn) prevBtn.addEventListener("click", () => { window.__psNavDir = { dir: "prev", t: Date.now() }; idx = (idx - 1 + images.length) % images.length; updateCount(); sendSlide(images, idx); if (thumbApi) thumbApi.refreshActive(); });
      if (nextBtn) nextBtn.addEventListener("click", () => { window.__psNavDir = { dir: "next", t: Date.now() }; idx = (idx + 1) % images.length; updateCount(); sendSlide(images, idx); if (thumbApi) thumbApi.refreshActive(); });
      const gridBtn = row.querySelector('[data-act="grid"]');
      if (gridBtn && multi) {
        const gridWrap = document.createElement("div");
        gridWrap.className = "ps-thumbgrid";
        gridWrap.hidden = true;
        wrapper.appendChild(gridWrap);
        thumbApi = wireThumbGrid(gridWrap, images, gridBtn, () => idx, (i) => { idx = i; updateCount(); sendSlide(images, idx); });
      }
      const addBtn = row.querySelector('[data-act="add"]');
      if (!images.length) addBtn.disabled = true;
      // BARU (book190, permintaan operator "File bisa masuk Kumpulan Ayat, bisa diatur urutannya") -- tombol
      // ➕ Daftar / ➕ Daftar Semua: simpan berkas ke Media Tersimpan (sekali saja, kecuali sudah lewat ➕ Daftar)
      // lalu langsung masukkan ke Kumpulan Ayat (referensi, addMediaToCollection()). Urutannya bisa diubah di Kumpulan Ayat
      // seperti item lain (mode atur urutan). Slide gambar/PDF tampil biasa begitu masuk slide itu & ditekan next.
      let savedMediaItem_ = null;
      async function ensureSavedMedia_() {
        if (savedMediaItem_) return savedMediaItem_;
        if (typeof addMediaItem !== "function" || !images.length) return null;
        const username = typeof currentUser !== "undefined" ? currentUser : null;
        const baseName = file.name.replace(/\.[^.]+$/, "");
        const syncBox = el("psSyncToDrive");
        const id = await addMediaItem(username, baseName, images, file.name, null, null, originalFileDataUrl || null, !!(syncBox && syncBox.checked), null);
        if (!id) { alert("Gagal menyimpan (penyimpanan perangkat penuh? coba hapus item Media Tersimpan lama)."); return null; }
        savedMediaItem_ = { id, name: baseName, sourceFileName: file.name, images };
        if (typeof renderMediaList === "function") renderMediaList();
        return savedMediaItem_;
      }
      async function pickCollectionNameForFile_(username) {
        const sel = el("psCollectionSelect");
        return (sel && sel.value && typeof loadCollections === "function" && loadCollections(username)[sel.value])
          ? loadCollections(username)[sel.value].name
          : await promptCollectionName(username);
      }
      const addColBtn0 = row.querySelector('[data-act="addcol"]');
      if (addColBtn0) {
        if (!images.length) addColBtn0.disabled = true;
        addColBtn0.addEventListener("click", async () => {
          if (typeof addMediaToCollection !== "function") return;
          const username = typeof currentUser !== "undefined" ? currentUser : null;
          const colName = await pickCollectionNameForFile_(username);
          if (!colName) return;
          const item = await ensureSavedMedia_();
          if (!item) return;
          addMediaToCollection(username, colName, item, idx);
          if (typeof renderCollectionSelect === "function") renderCollectionSelect();
          addColBtn0.textContent = "✅ Ditambahkan";
          setTimeout(() => { addColBtn0.textContent = "➕ Daftar"; }, 1200);
        });
      }
      const addColAllBtn0 = row.querySelector('[data-act="addcolall"]');
      if (addColAllBtn0) addColAllBtn0.addEventListener("click", async () => {
        if (typeof addMediaToCollection !== "function") return;
        const username = typeof currentUser !== "undefined" ? currentUser : null;
        const colName = await pickCollectionNameForFile_(username);
        if (!colName) return;
        if (!confirm(`Tambahkan SEMUA ${images.length} halaman "${file.name}" ke kumpulan "${colName}"?\n\nIni membuat ${images.length} item terpisah (satu per halaman) yang bisa diatur urutannya.`)) return;
        const item = await ensureSavedMedia_();
        if (!item) return;
        for (let i = 0; i < images.length; i++) addMediaToCollection(username, colName, item, i);
        if (typeof renderCollectionSelect === "function") renderCollectionSelect();
        addColAllBtn0.textContent = "✅ Ditambahkan";
        setTimeout(() => { addColAllBtn0.textContent = "➕ Daftar Semua"; }, 1200);
      });
      addBtn.addEventListener("click", async () => {
        if (typeof addMediaItem !== "function") return;
        const username = typeof currentUser !== "undefined" ? currentUser : null;
        const name = await promptSaveName("media", username, file.name.replace(/\.[^.]+$/, ""));
        if (name === null) return; // dibatalkan
        // BARU (Tahap 3, lihat ROADMAP-drive-sync.md) -- kotak centang
        // "☁️ Sinkron ke akun" (psSyncToDrive di index.html), pola sama
        // seperti psKeepOriginalPdf di atas. Kalau dicentang, addMediaItem()
        // di js/collections.js akan mengunggah berkas ini ke Drive di
        // LATAR BELAKANG (tidak memblokir "✅ Tersimpan" di bawah).
        const syncToDriveBox = el("psSyncToDrive");
        const wantsSync = !!(syncToDriveBox && syncToDriveBox.checked);
        // BARU (27 Agu 2026) -- lihat catatan panjang di addMediaItem()
        // (js/collections.js): status sinkron Drive dulu diam-diam
        // (tidak dilaporkan ke UI sama sekali), sekarang ditampilkan di
        // sebelah nama file lewat statusEl kecil ini -- MUNCUL BELAKANGAN
        // (bukan langsung) karena memang menunggu unggahan Drive selesai
        // di latar belakang, TIDAK memblokir "✅ Tersimpan" di bawah yang
        // tetap instan seperti sebelumnya (penyimpanan lokal).
        let statusEl = wrapper.querySelector(".ps-drive-sync-status");
        if (wantsSync && !statusEl) {
          statusEl = document.createElement("em");
          statusEl.className = "ps-file-status ps-drive-sync-status";
          statusEl.textContent = " ☁️ menyinkronkan…";
          row.querySelector(".ps-file-name").appendChild(statusEl);
        }
        const id = await addMediaItem(username, name, images, file.name, null, null, originalFileDataUrl || null, wantsSync,
          wantsSync ? (ok, errorMessage) => {
            if (!statusEl) return;
            if (ok) {
              statusEl.textContent = " ☁️ tersinkron ke Drive";
              statusEl.title = "";
            } else if (errorMessage && errorMessage.indexOf("diantre") !== -1) {
              // TAHAP 7 -- dibedakan dari "gagal permanen" supaya operator
              // tahu ini akan DICOBA LAGI OTOMATIS (bukan perlu diunggah
              // ulang manual), lihat queueMediaUpload()/
              // processMediaUploadQueue() di js/collections.js.
              statusEl.textContent = " ⏳ menunggu sinkron (offline/gagal, akan dicoba lagi otomatis)";
              statusEl.title = errorMessage;
              statusEl.style.cursor = "help";
            } else {
              statusEl.textContent = " ⚠️ gagal sinkron ke Drive";
              statusEl.title = errorMessage || "Gagal, tidak diketahui sebabnya.";
              statusEl.style.cursor = "help";
            }
          } : null);
        if (!id) { alert("Gagal menyimpan (penyimpanan perangkat penuh? coba hapus item Media Tersimpan lama, atau kosongkan sedikit ruang penyimpanan perangkat -- kalau baru saja mencentang \"Simpan file PDF asli\", coba matikan centang itu, berkas PDF asli cukup boros ruang)."); return; }
        savedMediaItem_ = { id, name, sourceFileName: file.name, images }; // book190: ➕ Daftar memakai ulang simpanan ini (tidak dobel)
        renderMediaList();
        addBtn.textContent = "✅ Tersimpan";
        setTimeout(() => { addBtn.textContent = "💾 Simpan"; }, 1200);
      });
      row.querySelector('[data-act="del"]').addEventListener("click", () => wrapper.remove());
      return wrapper;
    }

    // ------------------------------------------------------------
    // BARU (28 Agu 2026) -- baris khusus untuk file yang hasilnya TEKS
    // (bukan gambar): Word .docx & .doc lama, lihat docxFileToPages()/
    // oldDocFileToPages() di atas. Beda dari buildRow() (gambar):
    //   - "▶️ Tayangkan" mengirim TEKS halaman aktif (Presentation.sendFreeText,
    //     lewat rawPost type "text") -- otomatis ikut Ukuran Teks/Spasi
    //     Baris/tema Layar 2 yang sedang aktif, tidak seperti gambar.
    //   - "➕ Daftar" menambah HALAMAN AKTIF SAJA ke Kumpulan Ayat
    //     (addTextToCollection, TANPA perlu disimpan ke Media Tersimpan
    //     dulu -- teks bisa langsung disalin ke kumpulan, beda dari
    //     gambar/PDF yang harus lewat referensi Media Tersimpan).
    //   - "➕ Daftar Semua" menambah SELURUH halaman sekaligus,
    //     1 pertanyaan nama kumpulan untuk semuanya -- inilah yang
    //     dipakai supaya operator tidak perlu mengklik "➕ Daftar"
    //     satu per satu untuk dokumen panjang (mis. 41 halaman). Kedua
    //     tombol memakai promptCollectionName() yang sama seperti
    //     tombol "➕ Daftar" di Media Tersimpan -- boleh pilih kumpulan
    //     yang sudah ada ATAU mengetik nama kumpulan BARU.
    // ------------------------------------------------------------
    function buildTextRow(file, pages, statusText) {
      const wrapper = document.createElement("div");
      wrapper.className = "ps-file-item";
      const row = document.createElement("div");
      row.className = "ps-file-row";
      let idx = 0;
      const multi = pages.length > 1;
      row.innerHTML = `<span class="ps-file-name">${escapeHtml(file.name)}${statusText ? ` <em class="ps-file-status">${escapeHtml(statusText)}</em>` : ""}</span>
        <span class="ps-file-actions">
          ${multi ? `<button type="button" class="chip-btn small" data-act="prev">◀</button><span class="ps-file-slide-count" data-role="count">1/${pages.length}</span><button type="button" class="chip-btn small" data-act="next">▶</button>` : ""}
          <button type="button" class="chip-btn small" data-act="play">▶️</button>
          <button type="button" class="chip-btn small" data-act="addcol" title="Tambahkan halaman yang sedang ditampilkan ke Kumpulan Ayat (kolom kiri)">➕ Daftar</button>
          ${multi ? `<button type="button" class="chip-btn small" data-act="addcolall" title="Tambahkan SEMUA ${pages.length} halaman sekaligus, berurutan, ke Kumpulan Ayat">➕ Daftar Semua</button>` : ""}
          <button type="button" class="chip-btn small danger" data-act="del">✖️</button>
        </span>`;
      wrapper.appendChild(row);
      const snippetEl = document.createElement("p");
      snippetEl.className = "ps-verse-snippet ps-file-text-snippet";
      wrapper.appendChild(snippetEl);
      const countEl = row.querySelector('[data-role="count"]');
      function updateView() {
        if (countEl) countEl.textContent = `${idx + 1}/${pages.length}`;
        snippetEl.textContent = (pages[idx] || "").slice(0, 160);
      }
      updateView();
      function doSend() {
        const text = pages[idx];
        if (!text) return;
        rawPost({ type: "text", text });
        renderStudioPreview({ type: "text", text });
      }
      const playBtn = row.querySelector('[data-act="play"]');
      if (!pages.length) playBtn.disabled = true;
      playBtn.addEventListener("click", doSend);
      const prevBtn = row.querySelector('[data-act="prev"]');
      const nextBtn = row.querySelector('[data-act="next"]');
      if (prevBtn) prevBtn.addEventListener("click", () => { window.__psNavDir = { dir: "prev", t: Date.now() }; idx = (idx - 1 + pages.length) % pages.length; updateView(); doSend(); });
      if (nextBtn) nextBtn.addEventListener("click", () => { window.__psNavDir = { dir: "next", t: Date.now() }; idx = (idx + 1) % pages.length; updateView(); doSend(); });
      const addColBtn = row.querySelector('[data-act="addcol"]');
      if (!pages.length) addColBtn.disabled = true;
      addColBtn.addEventListener("click", async () => {
        if (typeof addTextToCollection !== "function") return;
        const username = typeof currentUser !== "undefined" ? currentUser : null;
        const sel = el("psCollectionSelect");
        const name = (sel && sel.value && typeof loadCollections === "function" && loadCollections(username)[sel.value])
          ? loadCollections(username)[sel.value].name
          : await promptCollectionName(username);
        if (!name) return;
        addTextToCollection(username, name, pages[idx]);
        if (typeof renderCollectionSelect === "function") renderCollectionSelect();
        addColBtn.textContent = "✅ Ditambahkan";
        setTimeout(() => { addColBtn.textContent = "➕ Daftar"; }, 1200);
      });
      const addAllBtn = row.querySelector('[data-act="addcolall"]');
      if (addAllBtn) addAllBtn.addEventListener("click", async () => {
        if (typeof addTextToCollection !== "function") return;
        const username = typeof currentUser !== "undefined" ? currentUser : null;
        const name = await promptCollectionName(username, file.name.replace(/\.[^.]+$/, ""));
        if (!name) return;
        pages.forEach((p) => addTextToCollection(username, name, p));
        if (typeof renderCollectionSelect === "function") renderCollectionSelect();
        addAllBtn.textContent = `✅ ${pages.length} halaman ditambahkan`;
        setTimeout(() => { addAllBtn.textContent = `➕ Daftar Semua`; }, 1800);
      });
      row.querySelector('[data-act="del"]').addEventListener("click", () => wrapper.remove());
      return wrapper;
    }

    function handleFiles(files) {
      const keepOriginalPdfBox = el("psKeepOriginalPdf");
      Array.from(files || []).forEach((file) => {
        if (file.size > 25 * 1024 * 1024) { alert(`${file.name}: melebihi 25MB.`); return; }
        const isImage = /^image\//.test(file.type);
        const isPdf = file.type === "application/pdf" || /\.pdf$/i.test(file.name);
        const isPptx = /\.pptx?$/i.test(file.name);
        const isDocx = /\.docx$/i.test(file.name);
        const isOldDoc = /\.doc$/i.test(file.name) && !isDocx;

        if (isImage) {
          const reader = new FileReader();
          reader.onload = () => list.appendChild(buildRow(file, [reader.result], ""));
          reader.readAsDataURL(file);
          return;
        }

        if (isPdf) {
          const row = buildRow(file, [], "mengonversi…");
          list.appendChild(row);
          const wantsOriginal = !!(keepOriginalPdfBox && keepOriginalPdfBox.checked);
          const originalPromise = wantsOriginal
            ? new Promise((resolve) => { const r = new FileReader(); r.onload = () => resolve(r.result); r.onerror = () => resolve(null); r.readAsDataURL(file); })
            : Promise.resolve(null);
          Promise.all([pdfFileToImages(file), originalPromise]).then(([images, originalDataUrl]) => {
            row.replaceWith(buildRow(file, images, `${images.length} halaman` + (originalDataUrl ? " (+ file asli disimpan)" : ""), originalDataUrl));
          }).catch((err) => {
            row.querySelector(".ps-file-status").textContent = "gagal dikonversi";
            console.error(err);
            alert(`Gagal mengonversi ${file.name} ke gambar: ${err.message || err}`);
          });
          return;
        }

        if (isDocx) {
          const row = buildTextRow(file, [], "mengonversi…");
          list.appendChild(row);
          docxFileToPages(file).then((pages) => {
            row.replaceWith(buildTextRow(file, pages, `${pages.length} halaman (perkiraan, teks saja)`));
          }).catch((err) => {
            row.querySelector(".ps-file-status").textContent = "gagal dikonversi";
            console.error(err);
            alert(`Gagal mengonversi ${file.name}: ${err.message || err}`);
          });
          return;
        }

        if (isOldDoc) {
          const row = buildTextRow(file, [], "membaca .doc lama…");
          list.appendChild(row);
          oldDocFileToPages(file).then((pages) => {
            row.replaceWith(buildTextRow(file, pages, `${pages.length} halaman (perkiraan, hasil baca .doc lama BISA kurang rapi -- untuk hasil akurat, simpan ulang sebagai .docx/PDF)`));
          }).catch((err) => {
            row.querySelector(".ps-file-status").textContent = "gagal dibaca";
            console.error(err);
            alert(err.message || `Gagal membaca ${file.name}.`);
          });
          return;
        }

        if (isPptx) {
          alert(`${file.name}: konversi pptx langsung belum tersedia (perlu mesin render PowerPoint yang berat). Untuk hasil persis sama, simpan file ini sebagai PDF dari PowerPoint lalu unggah PDF-nya di sini -- akan otomatis dipecah per halaman.`);
          return;
        }

        alert(`${file.name}: jenis file ini belum didukung. Gunakan pptx, pdf, docx, doc, jpg, png, webp, atau gif.`);
      });
    }
  }

  // ------------------------------------------------------------
  // Tab YouTube -- tempel link video, tayang penuh 1 layar di Layar 2
  // lewat <iframe> (present.html). KHUSUS laptop/komputer seperti
  // fitur Studio lainnya (lihat refreshDeviceGate()); tidak pernah
  // muncul di HP karena seluruh #presentStudio disembunyikan di layar
  // sempit.
  //
  // PERBAIKAN (permintaan operator):
  // 1. Video TIDAK LANGSUNG autoplay lagi begitu tayang di Layar 2 --
  //    "autoplay=1" dihapus dari embedUrl, diganti "enablejsapi=1"
  //    supaya bisa dikontrol lewat postMessage. Operator menekan
  //    sendiri tombol ▶️ Play kalau sudah siap (lihat wireYtControls()
  //    & yt_control di present.html).
  // 2. Nama di "Daftar Video" sekarang JUDUL VIDEO + NAMA CHANNEL
  //    (lewat endpoint publik oEmbed YouTube, tidak perlu API key)
  //    + DURASI (lewat YouTube IFrame Player API, juga tidak perlu API
  //    key -- video disiapkan sebentar tersembunyi off-screen cuma
  //    untuk membaca durasinya, lalu langsung dibuang). Kalau internet
  //    lambat/off, otomatis fallback tampilkan ID videonya saja.
  // ------------------------------------------------------------
  function extractYoutubeId(url) {
    if (!url) return null;
    const s = url.trim();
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
    // Kalau yang ditempel sudah berupa ID video mentah (11 karakter khas)
    if (/^[A-Za-z0-9_-]{10,15}$/.test(s)) return s;
    return null;
  }

  // book243 -- link DAFTAR PUTAR YouTube yang ditempel langsung (https://www.youtube.com/playlist?list=PL...).
  // Dikenali HANYA bila berupa alamat "playlist?list=" (tanpa video tunggal); link video yang kebetulan memuat &list=...
  // tetap diputar sebagai 1 video (perilaku lama tidak berubah). Mengembalikan { id } atau { error } atau null.
  function extractYoutubePlaylist(url) {
    if (!url) return null;
    const s = String(url).trim();
    if (!/youtube\.com\/playlist\?/i.test(s)) return null;
    const m = s.match(/[?&]list=([A-Za-z0-9_-]{10,})/);
    if (!m) return null;
    if (/^RD/i.test(m[1])) return { error: "Daftar putar \"Mix\" (list=RD...) tidak bisa disematkan oleh YouTube. Pakai daftar putar biasa (list=PL...)." };
    return { id: m[1] };
  }
  function buildYoutubePlaylistEmbedUrl(listId) {
    return `https://www.youtube.com/embed/videoseries?list=${listId}&rel=0&enablejsapi=1&modestbranding=1&iv_load_policy=3&playsinline=1&cc_load_policy=${ytCaptionsEnabled ? 1 : 0}`;
  }

  // BARU (10 Sep 2026, sesi ke-11, permintaan operator "cara enable/
  // disable tulisan yang muncul saat YouTube diputar di Layar 2") --
  // "tulisan yang muncul" itu Closed Caption (CC) BAWAAN YouTube (beda
  // dari teks lirik/lagu yang mungkin sudah "terbakar" langsung ke
  // video itu sendiri -- yang terakhir ini TIDAK BISA dimatikan lewat
  // kode apa pun, karena sudah jadi bagian pixel videonya). Disimpan
  // lintas sesi (localStorage), diterapkan ke video BARU lewat parameter
  // resmi "cc_load_policy" di buildYoutubeEmbedUrl() di bawah, & ke
  // video yang SUDAH tayang lewat perintah live "yt_control" action
  // "cc" (lihat sendYtCommand() & present.html). BAWAAN: MATI -- video
  // yang lirik/tulisannya sudah "terbakar" di videonya sendiri (banyak
  // dipakai channel kidung anak) tidak butuh CC tambahan yang malah
  // bisa dobel/mengganggu; operator tinggal nyalakan lagi kapan videonya
  // memang butuh CC. Tombol & pintasan keyboard-nya (Alt+C) didaftarkan
  // di wireYtControls()/wireModeAndBellKeyboardShortcuts() di bawah.
  const YT_CAPTIONS_KEY = "bible_app_yt_captions_v1";
  let ytCaptionsEnabled = localStorage.getItem(YT_CAPTIONS_KEY) === "1";
  function setYtCaptionsEnabled_(on) {
    ytCaptionsEnabled = !!on;
    try { localStorage.setItem(YT_CAPTIONS_KEY, ytCaptionsEnabled ? "1" : "0"); } catch (e) {}
    document.dispatchEvent(new CustomEvent("ps-yt-captions-changed", { detail: { on: ytCaptionsEnabled } }));
    // Video yang SUDAH tayang di Layar 2 (& pratinjau mini Studio) --
    // "cc" bukan bagian dari peta `cmd` biasa (playVideo/pauseVideo/dst)
    // makanya dikirim lewat rawPost terpisah, ditangani present.html
    // sebagai loadModule/unloadModule("captions"). Video BERIKUTNYA yang
    // baru dimuat otomatis mengikuti lewat cc_load_policy di URL-nya.
    rawPost({ type: "yt_control", action: "cc", arg: ytCaptionsEnabled });
  }
  function toggleYtCaptions_() { setYtCaptionsEnabled_(!ytCaptionsEnabled); }

  function buildYoutubeEmbedUrl(id, startSeconds) {
    // TANPA autoplay -- video dimuat dalam keadaan siap/pause, bukan
    // langsung jalan. "enablejsapi=1" wajib ada supaya tombol
    // Play/Pause/Mute di Studio bisa mengontrolnya lewat postMessage.
    // "modestbranding=1&iv_load_policy=3" mengurangi sedikit tombol/
    // anotasi bawaan YouTube (logo & video terkait TETAP tidak bisa
    // dihilangkan total -- itu aturan YouTube, bukan batasan aplikasi
    // ini). "playsinline=1" supaya tidak fullscreen paksa di beberapa
    // browser.
    // BARU (4 Sep 2026, permintaan operator) -- `startSeconds` OPSIONAL,
    // dipetakan ke parameter resmi YouTube "start" (detik, bulat) supaya
    // video langsung mulai dari titik yang dipilih lewat progress bar
    // "detik mulai" (lihat createYtSeekBar() di bawah), bukan dari awal.
    // Kosong/0/undefined -> perilaku LAMA sama persis (mulai dari awal).
    let url = `https://www.youtube.com/embed/${id}?rel=0&enablejsapi=1&modestbranding=1&iv_load_policy=3&playsinline=1&cc_load_policy=${ytCaptionsEnabled ? 1 : 0}`;
    const secs = Math.round(startSeconds || 0);
    if (secs > 0) url += `&start=${secs}`;
    return url;
  }

  // BARU (28 Agu 2026) -- lihat catatan panjang di checkbox
  // "#psYtPreviewSoundMode" (index.html) & di toStudioPreviewEmbedUrl()/
  // sendYtCommand() di bawah. Mati (default) = perilaku LAMA (pratinjau
  // Studio SELALU bisu, autoplay langsung -- pas untuk pemakaian
  // sungguhan 2 layar). Nyala = pratinjau ikut bersuara, TAPI menunggu
  // ▶️ Play ditekan dulu (sama seperti Layar 2), khusus uji coba 1 laptop.
  const YT_PREVIEW_SOUND_KEY = "bible_app_yt_preview_sound_v1";
  let ytPreviewSoundMode = localStorage.getItem(YT_PREVIEW_SOUND_KEY) === "1";

  function toStudioPreviewEmbedUrl(embedUrl) {
    // Khusus untuk kotak mini "Tayang" di Studio (bukan Layar 2 asli).
    if (!embedUrl) return "";
    if (ytPreviewSoundMode) {
      // Mode "ikut bersuara" -- JANGAN autoplay & JANGAN mute, biarkan
      // sama persis seperti Layar 2 (present.html): dimuat dalam keadaan
      // siap/pause, baru mulai (dengan suara) begitu operator menekan
      // ▶️ Play di atas -- lihat sendYtCommand() di bawah, yang di mode
      // ini JUGA meneruskan play/pause/stop/mute/unmute ke pratinjau.
      return embedUrl;
    }
    // PERBAIKAN (4 Sep 2026 v3, permintaan operator) -- dulu pratinjau
    // mini ini langsung autoplay (bisu) begitu "▶️ Tampilkan" diklik,
    // sehingga operator melihat video "sudah jalan" padahal Layar 2
    // sungguhan masih diam menunggu ▶️ Play (mismatch yang membingung-
    // kan). Sekarang "autoplay=1" DIHAPUS -- pratinjau ini cuma dimuat
    // dalam keadaan siap/diam, PERSIS seperti Layar 2, sama-sama
    // menunggu ▶️ Play ditekan. "mute=1" TETAP dipertahankan permanen
    // di URL-nya (beda dari Layar 2) supaya pratinjau ini TIDAK PERNAH
    // bersuara apa pun -- termasuk begitu nanti diputar lewat tombol
    // ▶️ Play -- karena itu satu-satunya penjamin tidak ada dobel suara
    // dengan Layar 2 sungguhan (lihat sendYtCommand(), yang sengaja
    // tidak meneruskan mute/unmute ke pratinjau ini di mode bawaan).
    const sep = embedUrl.includes("?") ? "&" : "?";
    return embedUrl + sep + "mute=1";
  }

  function formatYtDuration(totalSeconds) {
    if (!totalSeconds || !isFinite(totalSeconds) || totalSeconds <= 0) return "";
    const secs = Math.round(totalSeconds);
    const h = Math.floor(secs / 3600);
    const m = Math.floor((secs % 3600) / 60);
    const s = String(secs % 60).padStart(2, "0");
    return h > 0 ? `${h}:${String(m).padStart(2, "0")}:${s}` : `${m}:${s}`;
  }

  // ------------------------------------------------------------
  // BARU (4 Sep 2026, permintaan operator) -- format & baca-balik waktu
  // "detik mulai" video, dukung sampai satuan HARI supaya rekaman/live
  // streaming yang sangat panjang tetap bisa diberi titik mulai jauh ke
  // tengah (mis. "2:23:23:29" = 2 hari, 23 jam, 23 menit, 29 detik).
  // Dipakai bersama oleh createYtSeekBar() di bawah -- SATU fungsi yang
  // sama dipakai baik untuk menampilkan label progress bar MAUPUN
  // membaca ketikan operator lewat tombol "✏️", supaya keduanya selalu
  // konsisten (D:HH:MM:SS, atau HH:MM:SS saja kalau kurang dari 1 hari).
  // ------------------------------------------------------------
  function formatSecondsToDHMS(totalSeconds) {
    let s = Math.max(0, Math.round(totalSeconds || 0));
    const days = Math.floor(s / 86400); s -= days * 86400;
    const hours = Math.floor(s / 3600); s -= hours * 3600;
    const mins = Math.floor(s / 60); s -= mins * 60;
    const secs = s;
    const hh = String(hours).padStart(2, "0");
    const mm = String(mins).padStart(2, "0");
    const ss = String(secs).padStart(2, "0");
    return days > 0 ? `${days}:${hh}:${mm}:${ss}` : `${hh}:${mm}:${ss}`;
  }
  // Terima beberapa bentuk ketikan operator supaya tidak kaku: angka
  // polos = detik langsung (mis. "90"), "MM:SS", "HH:MM:SS", atau
  // "D:HH:MM:SS" (hari:jam:menit:detik, lihat formatSecondsToDHMS di
  // atas). Balik `null` kalau memang tidak bisa dibaca sama sekali,
  // supaya pemanggil (createYtSeekBar) bisa menolak dengan pesan jelas
  // alih-alih diam-diam menganggapnya 0 detik.
  function parseDHMSToSeconds(text) {
    const s = String(text == null ? "" : text).trim();
    if (!s) return null;
    if (/^\d+$/.test(s)) return parseInt(s, 10);
    const parts = s.split(":").map((p) => parseInt(p, 10));
    if (!parts.length || parts.some((p) => isNaN(p) || p < 0)) return null;
    let days = 0, hours = 0, mins = 0, secs = 0;
    if (parts.length === 4) [days, hours, mins, secs] = parts;
    else if (parts.length === 3) [hours, mins, secs] = parts;
    else if (parts.length === 2) [mins, secs] = parts;
    else if (parts.length === 1) [secs] = parts;
    else return null;
    return days * 86400 + hours * 3600 + mins * 60 + secs;
  }

  // Progress bar horizontal + tombol "✏️" untuk memilih detik MULAI
  // pemutaran video -- SATU fungsi dipakai bersama oleh kotak tempel-
  // link manual (psYtInput, lihat wireYoutubeTab()) & tiap baris
  // Playlist Video dari Google Sheet (lihat wireYtPlaylistTab()),
  // supaya perilakunya SELALU sama persis di keduanya (permintaan
  // operator, 4 Sep 2026).
  //
  // Bawaan SELALU 00:00:00 (paling kiri/value=0). Ujung KANAN slider
  // ("max") = durasi video KALAU SUDAH DIKETAHUI (lewat
  // fetchYoutubeDuration()/kolom "Durasi" opsional di Sheet, lihat
  // pemanggilnya) -- kalau belum diketahui, dipakai `fallbackMaxSeconds`
  // (default 3 hari) supaya video/rekaman sangat panjang yang durasinya
  // belum sempat diketahui TETAP bisa digeser jauh, bukan dibatasi
  // sempit. Operator juga bisa ketik manual lewat tombol "✏️" (menerima
  // format bebas, lihat parseDHMSToSeconds) -- ketikan yang melebihi
  // slider TETAP diterima kalau durasi asli belum diketahui (durationSeconds
  // masih 0), supaya tidak menghalangi kasus seperti "2:23:23:29" di
  // atas.
  function createYtSeekBar(opts) {
    const options = opts || {};
    const fallbackMax = options.fallbackMaxSeconds || 3 * 86400; // 3 hari
    let durationSeconds = options.durationSeconds || 0;

    const wrap = document.createElement("div");
    wrap.className = "ps-yt-seek";
    wrap.innerHTML = `
      <input type="range" class="ps-yt-seek-range" min="0" max="${Math.round(durationSeconds > 0 ? durationSeconds : fallbackMax)}" value="0" step="1" title="Geser untuk memilih detik video mulai diputar (paling kiri = 00:00:00)" />
      <span class="ps-yt-seek-time" data-role="time">00:00:00</span>
      <button type="button" class="chip-btn small ps-yt-seek-edit" data-act="edittime" title="Ketik detik mulai secara manual (mis. 1:30, 01:02:30, atau 2:23:23:29 untuk 2 hari 23 jam 23 menit 29 detik)">✏️</button>
    `;
    const range = wrap.querySelector(".ps-yt-seek-range");
    const timeLabel = wrap.querySelector('[data-role="time"]');
    const editBtn = wrap.querySelector('[data-act="edittime"]');

    function refreshLabel() { timeLabel.textContent = formatSecondsToDHMS(parseInt(range.value, 10) || 0); }
    range.addEventListener("input", refreshLabel);
    editBtn.addEventListener("click", () => {
      const current = parseInt(range.value, 10) || 0;
      const typed = prompt(
        "Mulai video dari detik ke berapa?\nFormat bebas: detik saja (mis. 90), MM:SS, HH:MM:SS, atau D:HH:MM:SS (mis. 2:23:23:29 = 2 hari 23 jam 23 menit 29 detik).",
        formatSecondsToDHMS(current)
      );
      if (typed == null) return; // dibatalkan
      const secs = parseDHMSToSeconds(typed);
      if (secs == null) { alert("Format waktu tidak dikenali."); return; }
      const clamped = durationSeconds > 0 ? Math.min(secs, durationSeconds) : secs;
      if (clamped > parseInt(range.max, 10)) range.max = String(clamped); // durasi belum diketahui -- lebarkan slider mengikuti ketikan
      range.value = String(clamped);
      refreshLabel();
    });
    refreshLabel();

    return {
      el: wrap,
      getStartSeconds() { return parseInt(range.value, 10) || 0; },
      // Dipanggil begitu durasi ASLI video sudah diketahui (fetchYoutubeDuration
      // selesai / kolom Durasi Sheet terbaca) -- slider ikut disesuaikan
      // batas kanannya supaya sungguh mewakili detik terakhir video.
      setDurationSeconds(secs) {
        if (!secs || secs <= 0) return;
        durationSeconds = secs;
        range.max = String(Math.round(secs));
        if (parseInt(range.value, 10) > secs) { range.value = String(Math.round(secs)); refreshLabel(); }
      },
      reset() { range.value = "0"; refreshLabel(); },
    };
  }

  // Judul + nama channel lewat oEmbed publik YouTube (tanpa API key).
  async function fetchYoutubeTitleAuthor(id) {
    try {
      const res = await fetch(`https://www.youtube.com/oembed?url=${encodeURIComponent("https://www.youtube.com/watch?v=" + id)}&format=json`);
      if (!res.ok) return null;
      const data = await res.json();
      return { title: data.title || null, author: data.author_name || null };
    } catch (e) {
      return null; // offline / diblokir jaringan -- biarkan fallback ke ID
    }
  }

  // Durasi video lewat YouTube IFrame Player API (juga tanpa API key) --
  // memuat player tersembunyi sebentar, baca getDuration(), lalu buang.
  let ytApiPromise = null;
  function loadYoutubeIframeApi() {
    if (window.YT && window.YT.Player) return Promise.resolve();
    if (ytApiPromise) return ytApiPromise;
    ytApiPromise = new Promise((resolve) => {
      const prevReady = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => { if (typeof prevReady === "function") prevReady(); resolve(); };
      const tag = document.createElement("script");
      tag.src = "https://www.youtube.com/iframe_api";
      tag.onerror = () => resolve(); // gagal muat skrip -- tetap resolve, pemanggil akan fallback
      document.head.appendChild(tag);
    });
    return ytApiPromise;
  }
  function fetchYoutubeDuration(id) {
    return loadYoutubeIframeApi().then(() => new Promise((resolve) => {
      if (!window.YT || !window.YT.Player) { resolve(null); return; }
      const holder = document.createElement("div");
      holder.style.cssText = "position:fixed; left:-9999px; top:-9999px; width:2px; height:2px;";
      document.body.appendChild(holder);
      let settled = false;
      const finish = (secs) => {
        if (settled) return;
        settled = true;
        try { player.destroy(); } catch (e) {}
        holder.remove();
        resolve(secs);
      };
      const timeout = setTimeout(() => finish(null), 7000);
      var player = new YT.Player(holder, {
        videoId: id,
        playerVars: { autoplay: 0, controls: 0 },
        events: {
          onReady: (e) => { clearTimeout(timeout); finish(e.target.getDuration()); },
          onError: () => { clearTimeout(timeout); finish(null); },
        },
      });
    })).catch(() => null);
  }

  // ============================================================
  //  TAB "🔗 Link" -- Embed Canva & SoundCloud
  //  (ROADMAP-ai-presentation.md, Bagian 3 & 4)
  // ============================================================

  // Canva TIDAK mengizinkan link biasa yang dibagikan operator
  // (mis. "canva.link/xxxxx" atau "canva.com/design/XXXX/view") dibuka
  // di dalam <iframe> -- X-Frame-Options/CSP dari sisi server Canva
  // sendiri memblokirnya, aplikasi ini tidak bisa mengubah itu. SATU-
  // SATUNYA pola resmi yang boleh di-iframe adalah hasil "Bagikan ->
  // Sematkan (Embed)" Canva, polanya:
  //   https://www.canva.com/design/XXXXXXXXXXX/xxxxxxxxxxx/view?embed
  // Fungsi ini TIDAK bisa "menebak" ID desain dari link pendek
  // (canva.link/...) tanpa memuatnya dulu di browser (yang berarti
  // sudah kena X-Frame-Options itu sendiri) -- jadi yang dilakukan di
  // sini terbatas pada:
  //   1. Kalau link yang ditempel SUDAH pola "view?embed" (atau
  //      mengandung "?embed"/"&embed"), dipakai APA ADANYA.
  //   2. Kalau link berpola "canva.com/design/XXXX/xxxx/view" TANPA
  //      "?embed", parameter "?embed" ditambahkan otomatis di
  //      belakangnya (kasus operator lupa mengambil link "Sematkan").
  //   3. Kalau link berpola LAIN (mis. "canva.link/..." pendek), TIDAK
  //      bisa dinormalisasi secara aman di sisi klien -- dikembalikan
  //      apa adanya, DAN wireLinkTab() di bawah menampilkan peringatan
  //      supaya operator tahu perlu mengambil link "Bagikan -> Sematkan"
  //      dari Canva-nya sendiri (bukan link "canva.link" pendek biasa).
  function normalizeCanvaLink(raw) {
    const url = String(raw || "").trim();
    if (!url) return { url: "", ok: false, needsEmbedShare: false };
    let looksLikeShortLink = /canva\.link\//i.test(url) || (/canva\.com/i.test(url) && !/\/design\//i.test(url));
    if (/canva\.com/i.test(url) && !looksLikeShortLink) {
      if (/[?&]embed(\b|=)/i.test(url)) return { url, ok: true, needsEmbedShare: false };
      const sep = url.includes("?") ? "&" : "?";
      return { url: url + sep + "embed", ok: true, needsEmbedShare: false };
    }
    // Link pendek (canva.link/...) atau bukan link Canva sama sekali --
    // tetap dikirim apa adanya (siapa tahu operator sudah tahu isinya
    // benar bisa di-iframe, mis. layanan lain), tapi ditandai perlu
    // peringatan supaya operator mengecek sendiri di Layar 2.
    return { url, ok: true, needsEmbedShare: looksLikeShortLink };
  }

  function wireLinkTab() {
    // ---------- Canva ----------
    const canvaInput = el("psCanvaInput");
    const canvaShowBtn = el("psCanvaShowBtn");
    const canvaSaveBtn = el("psCanvaSaveBtn");
    const canvaStatus = el("psCanvaStatus");
    let lastCanvaNormalized = null;

    function readCanva() {
      if (!canvaInput) return null;
      const norm = normalizeCanvaLink(canvaInput.value);
      lastCanvaNormalized = norm;
      if (canvaStatus) {
        canvaStatus.textContent = !norm.url
          ? ""
          : norm.needsEmbedShare
            ? "⚠️ Link ini kelihatan seperti link Canva biasa (bukan link \"Sematkan\"/Embed) -- Canva sering MEMBLOKIR link biasa tampil di sini. Di Canva: buka desainnya -> Bagikan -> Sematkan (Embed) -> salin link itu (polanya berakhiran \"view?embed\"), lalu tempel link itu di sini."
            : "✅ Siap ditayangkan.";
      }
      return norm;
    }
    if (canvaInput) canvaInput.addEventListener("input", readCanva);
    if (canvaShowBtn) {
      canvaShowBtn.addEventListener("click", () => {
        const norm = readCanva();
        if (!norm || !norm.url) return;
        rawPost({ type: "canva", embedUrl: norm.url });
        renderStudioPreview({ type: "canva", embedUrl: norm.url });
      });
    }
    if (canvaSaveBtn) {
      canvaSaveBtn.addEventListener("click", async () => {
        const norm = readCanva();
        if (!norm || !norm.url) return;
        if (typeof promptCollectionName !== "function" || typeof addCanvaToCollection !== "function") return;
        const name = await promptCollectionName();
        if (!name) return; // operator batal / tutup dialog tanpa nama
        const username = typeof currentUser !== "undefined" ? currentUser : null;
        const id = addCanvaToCollection(username, name, { embedUrl: norm.url, title: "" });
        renderCollectionSelect();
        // BARU (4 Sep 2026, v8) -- konfirmasi tertulis setelah simpan;
        // sebelumnya TIDAK ADA pemberitahuan sama sekali, jadi operator
        // tidak bisa memastikan berhasil/tidak dari layar ini saja.
        if (canvaStatus) {
          canvaStatus.textContent = id
            ? `✅ Tersimpan ke kumpulan "${name}".`
            : "⚠️ Gagal menyimpan (coba lagi).";
        }
      });
    }

    // ---------- SoundCloud ----------
    const scInput = el("psScInput");
    const scShowBtn = el("psScShowBtn");
    const scSaveBtn = el("psScSaveBtn");
    const scPlayBtn = el("psScPlayBtn");
    const scPauseBtn = el("psScPauseBtn");
    const scStatus = el("psScStatus");

    function scCommand(action) {
      rawPost({ type: "sc_control", action });
    }
    if (scShowBtn) {
      scShowBtn.addEventListener("click", () => {
        const url = (scInput && scInput.value || "").trim();
        if (!url) return;
        rawPost({ type: "soundcloud", trackUrl: url });
        renderStudioPreview({ type: "soundcloud", trackUrl: url });
        if (scStatus) scStatus.textContent = "▶️ Diputar di Layar 2.";
      });
    }
    if (scPlayBtn) scPlayBtn.addEventListener("click", () => scCommand("play"));
    if (scPauseBtn) scPauseBtn.addEventListener("click", () => scCommand("pause"));
    if (scSaveBtn) {
      scSaveBtn.addEventListener("click", async () => {
        const url = (scInput && scInput.value || "").trim();
        if (!url) return;
        if (typeof promptCollectionName !== "function" || typeof addSoundCloudToCollection !== "function") return;
        const name = await promptCollectionName();
        if (!name) return; // operator batal / tutup dialog tanpa nama
        const username = typeof currentUser !== "undefined" ? currentUser : null;
        const id = addSoundCloudToCollection(username, name, { trackUrl: url, title: "" });
        renderCollectionSelect();
        // BARU (4 Sep 2026, v8) -- konfirmasi tertulis, sama seperti Canva
        // di atas (sebelumnya tidak ada -- lihat catatan Canva).
        if (scStatus) {
          scStatus.textContent = id
            ? `✅ Tersimpan ke kumpulan "${name}".`
            : "⚠️ Gagal menyimpan (coba lagi).";
        }
      });
    }
    // Status main/jeda sesungguhnya dari Layar 2 (lihat reportScState()
    // di present.html + CustomEvent "ps-sc-state" di js/presentation.js)
    // -- supaya baris status tetap benar walau operator mengeklik
    // langsung tombol bawaan di bilah SoundCloud sendiri, bukan lewat
    // tombol ▶️/⏸️ di atas.
    window.addEventListener("ps-sc-state", (e) => {
      if (!scStatus) return;
      scStatus.textContent = e.detail && e.detail.isPlaying ? "▶️ Sedang diputar di Layar 2." : "⏸️ Dijeda.";
    });

    // ---------- MP3 / Audio (link langsung atau Google Drive) ----------
    // BARU (18 Sep 2026, permintaan operator) -- lihat catatan panjang di
    // index.html dekat #psMp3Input & kidungMp3Square() (js/kidung-ui.js)
    // untuk alasan Drive butuh isDriveUrl()/driveEmbedPreviewUrl()
    // (js/media.js) alih-alih langsung dipasang ke <audio src>. Payload
    // yang dikirim ke Layar 2 SELALU {type:"mp3", audioUrl: <link ASLI
    // apa adanya>} -- deteksi Drive vs link biasa dilakukan LAGI di sisi
    // Layar 2 (present.html, kind==="mp3"), bukan di sini, supaya kalau
    // item ini tersimpan ke Kumpulan Ayat & dibuka ulang lewat
    // sendMp3Slide()/mode 1 layar, tidak perlu menormalisasi ulang.
    const mp3Input = el("psMp3Input");
    const mp3ShowBtn = el("psMp3ShowBtn");
    const mp3SaveBtn = el("psMp3SaveBtn");
    const mp3Status = el("psMp3Status");

    function mp3StatusHint(url) {
      if (!url) return "";
      return typeof isDriveUrl === "function" && isDriveUrl(url)
        ? "☁️ Terdeteksi link Google Drive."
        : "🎵 Link MP3 langsung.";
    }
    if (mp3Input) {
      mp3Input.addEventListener("input", () => {
        if (mp3Status) mp3Status.textContent = mp3StatusHint(mp3Input.value.trim());
      });
    }
    if (mp3ShowBtn) {
      mp3ShowBtn.addEventListener("click", () => {
        const url = (mp3Input && mp3Input.value || "").trim();
        if (!url) return;
        rawPost({ type: "mp3", audioUrl: url });
        renderStudioPreview({ type: "mp3", audioUrl: url });
        if (mp3Status) mp3Status.textContent = "▶️ Diputar di Layar 2. " + mp3StatusHint(url);
      });
    }
    if (mp3SaveBtn) {
      mp3SaveBtn.addEventListener("click", async () => {
        const url = (mp3Input && mp3Input.value || "").trim();
        if (!url) return;
        if (typeof promptCollectionName !== "function" || typeof addMp3ToCollection !== "function") return;
        const name = await promptCollectionName();
        if (!name) return; // operator batal / tutup dialog tanpa nama
        const username = typeof currentUser !== "undefined" ? currentUser : null;
        const id = addMp3ToCollection(username, name, { audioUrl: url, title: "" });
        renderCollectionSelect();
        if (mp3Status) {
          mp3Status.textContent = id
            ? `✅ Tersimpan ke kumpulan "${name}".`
            : "⚠️ Gagal menyimpan (coba lagi).";
        }
      });
    }
  }

  // ============================================================
  // BARU (4 Sep 2026 v3) -- tab "🤖 AI Presentation" (roadmap
  // ROADMAP-ai-presentation.md Bagian 2). Operator ketik banyak
  // item (ayat/kidung/pengumuman) SEKALIGUS dipisah koma, mis:
  //   "matius 11:28, K24, markus 16:16, pengumuman ..., S120"
  // -> diurai jadi daftar "item generik" (bentuk SAMA seperti item
  // Kumpulan Ayat/js/collections.js), lalu bisa ditayangkan berurutan
  // (setActivePlaylist()+sendGenericItemLive(), SUDAH ADA -- lihat
  // wireKidungTab() di atas) ATAU disimpan sekaligus ke Kumpulan Ayat.
  //
  // DIDUKUNG sesi ini: referensi ayat (boleh dirantai ";" utk pasal/
  // ayat lain di kitab yang sama, lihat parseReferenceList() di atas --
  // catatan: KARENA koma sudah dipakai sebagai pemisah antar-ITEM di
  // sini, notasi rantai gaya "wahyu 2:2,5,10" [pakai KOMA, seperti di
  // kotak Alkitab ketik cepat] tidak bisa dipakai DI DALAM 1 item AI
  // Presentation -- pakai ";" untuk itu, mis. "wahyu 2:2; 2:5; 2:10"),
  // K/Kidung, S/Suplemen, T/Tambahan (lewat openKidungByKeypad() +
  // splitKidungIntoSlides() yang SUDAH ADA, mode pemecah slide default
  // "1+koor" -- SAMA seperti default tab 🎵 Kidung manual), dan
  // "pengumuman <isi bebas>".
  //
  // BELUM didukung (lihat ROADMAP-ai-presentation.md Bagian 5 poin 4):
  // notasi "SA"/"Sidang Anak" -- datanya ada di modul TERPISAH
  // (window.KidungAnak, js/kidung-anak.js, format notasi angka+chord),
  // BUKAN sistem bait+koor js/kidung.js yang dipakai K/S/T, jadi
  // openKidungByKeypad() TIDAK BISA langsung dipakai untuknya. Token
  // "SA..." di sini SENGAJA ditandai ⚠️ "belum didukung" (bukan
  // dilewati diam-diam, dan BUKAN dipetakan asal ke buku lain) supaya
  // operator sadar sebelum tayang, sesuai aturan "Token tidak dikenali"
  // di roadmap Bagian 1.
  // ============================================================

  // Urutan aturan di bawah PENTING: "SA"/"Sidang Anak" WAJIB dicek
  // SEBELUM "S"/"Suplemen", supaya token "SA120" tidak ketangkap
  // (salah) sebagai Suplemen "A120". `buku: null` menandai jenis yang
  // memang belum didukung.
  // PERBAIKAN (4 Sep 2026, roadmap Bagian 1 "Yang belum selesai" poin 2):
  // `buku` untuk SA sekarang diisi `"Sidang Anak"` (bukan `null` lagi) --
  // jembatan ke `window.KidungAnak` SUDAH ditulis (lihat cabang khusus
  // di parseAiPresentation() di bawah), jadi token ini tidak lagi
  // otomatis ditandai "belum didukung".
  const AI_PRESENT_BOOK_RULES = [
    { re: /^sa\s*0*(\d+)$/i, buku: "Sidang Anak", label: "Sidang Anak" },
    { re: /^sidang\s*anak\s*0*(\d+)$/i, buku: "Sidang Anak", label: "Sidang Anak" },
    { re: /^k\s*0*(\d+)$/i, buku: "Kidung", label: "Kidung" },
    { re: /^kidung\s*0*(\d+)$/i, buku: "Kidung", label: "Kidung" },
    { re: /^s\s*0*(\d+)$/i, buku: "Suplemen", label: "Suplemen" },
    { re: /^suplemen\s*0*(\d+)$/i, buku: "Suplemen", label: "Suplemen" },
    { re: /^t\s*0*(\d+)$/i, buku: "Tambahan", label: "Tambahan" },
    { re: /^tambahan\s*0*(\d+)$/i, buku: "Tambahan", label: "Tambahan" },
  ];

  function matchAiPresentKidungToken(tok) {
    const t = String(tok || "").trim();
    for (const rule of AI_PRESENT_BOOK_RULES) {
      const m = t.match(rule.re);
      if (m) return { no: m[1], buku: rule.buku, label: rule.label };
    }
    return null;
  }

  // Balikan: array item generik, DITAMBAH item khusus `{type:"warning",
  // raw, warning}` untuk token yang gagal diartikan (TIDAK dilewati
  // diam-diam -- lihat aturan "Token tidak dikenali" Bagian 1 roadmap).
  async function parseAiPresentation(text) {
    const topTokens = String(text || "").split(/,+/).map((t) => t.trim()).filter(Boolean);
    const out = [];
    for (const raw of topTokens) {
      // 1) "pengumuman <isi bebas>" -- kata "pengumuman" di awal token
      //    dibuang (boleh diikuti ":"/"-" opsional), sisanya jadi isi.
      const pengumumanMatch = raw.match(/^pengumuman\s*[:\-]?\s*(.*)$/i);
      if (pengumumanMatch && pengumumanMatch[1].trim()) {
        out.push({ type: "announcement", text: pengumumanMatch[1].trim(), title: "", raw });
        continue;
      }

      // 2) K / S / SA / T
      const kidungTok = matchAiPresentKidungToken(raw);
      if (kidungTok) {
        if (!kidungTok.buku) {
          out.push({ type: "warning", raw, warning: `${kidungTok.label} No. ${kidungTok.no} tidak dikenali.` });
          continue;
        }

        // 2a) SA (Sidang Anak) -- BARU (4 Sep 2026): data lagunya TIDAK
        // ada di sistem bait+koor js/kidung.js (beda arsitektur, lihat
        // catatan Bagian 1 roadmap), jadi dijembatani lewat
        // window.KidungAnak.getBaitsForPresentation() (js/kidung-anak.js)
        // yang MENGUBAH `song.Syair` jadi bentuk bait+koor yang PERSIS
        // sama seperti keluaran getKidungBaitsWithKoor() -- sehingga
        // splitKidungIntoSlides() di bawah tetap bisa dipakai ULANG
        // tanpa perubahan, sama seperti K/S/T.
        if (kidungTok.buku === "Sidang Anak") {
          try {
            const bridge = (typeof window !== "undefined" && window.KidungAnak && typeof window.KidungAnak.getBaitsForPresentation === "function")
              ? window.KidungAnak.getBaitsForPresentation : null;
            const result = bridge ? await bridge(kidungTok.no) : null;
            if (!result) {
              out.push({ type: "warning", raw, warning: `${kidungTok.label} No. ${kidungTok.no} tidak ditemukan di data Kidung Anak.` });
              continue;
            }
            if (!result.baits || !result.baits.length) {
              out.push({ type: "warning", raw, warning: `${kidungTok.label} No. ${kidungTok.no} tidak punya syair (kosong).` });
              continue;
            }
            const slides = typeof splitKidungIntoSlides === "function" ? splitKidungIntoSlides(result.baits, "1+koor") : [];
            if (!slides.length) {
              out.push({ type: "warning", raw, warning: `${kidungTok.label} No. ${kidungTok.no} tidak punya slide (syair kosong).` });
              continue;
            }
            slides.forEach((s) => {
              out.push({
                type: "kidung", buku: "Sidang Anak", kidungNo: String(result.song.No || kidungTok.no),
                title: result.song.Judul || "", ikon: "👶",
                bait: s.baits, koorTeks: s.koorTeks,
                pengarang: result.song.Pengarang || "", birama: result.song.Birama || "",
                jumlahBait: result.baits.filter((b) => b.noBait).length || result.baits.length,
                raw,
              });
            });
          } catch (e) {
            out.push({ type: "warning", raw, warning: `Gagal memuat ${kidungTok.label} No. ${kidungTok.no}: ${e && e.message ? e.message : e}` });
          }
          continue;
        }

        try {
          const result = typeof openKidungByKeypad === "function" ? await openKidungByKeypad(kidungTok.buku, kidungTok.no) : null;
          if (!result || !result.baits || !result.baits.length) {
            out.push({ type: "warning", raw, warning: `${kidungTok.label} No. ${kidungTok.no} tidak ditemukan.` });
            continue;
          }
          const meta = Object.assign({ buku: kidungTok.buku }, result.meta || { buku: kidungTok.buku, noKidung: kidungTok.no, judul: "" });
          // Mode pemecah slide default "1+koor" -- SAMA seperti pilihan
          // default #psKidungModeSelect di tab 🎵 Kidung manual, supaya
          // hasilnya "persis seperti kalau operator memilih kidung itu
          // manual" (sesuai janji tabel notasi Bagian 1).
          const slides = typeof splitKidungIntoSlides === "function" ? splitKidungIntoSlides(result.baits, "1+koor") : [];
          if (!slides.length) {
            out.push({ type: "warning", raw, warning: `${kidungTok.label} No. ${kidungTok.no} tidak punya slide (syair kosong).` });
            continue;
          }
          slides.forEach((s) => {
            out.push({
              type: "kidung", buku: meta.buku, kidungNo: meta.noKidung, title: meta.judul || "", ikon: meta.ikon || "",
              bait: s.baits, koorTeks: s.koorTeks,
              pengarang: meta.pengarang || "", birama: meta.birama || "", jumlahBait: meta.jumlahBait || 0,
              raw,
            });
          });
        } catch (e) {
          out.push({ type: "warning", raw, warning: `Gagal memuat ${kidungTok.label} No. ${kidungTok.no}: ${e && e.message ? e.message : e}` });
        }
        continue;
      }

      // 3) Referensi ayat -- boleh dirantai ";" utk pasal/ayat lain di
      //    kitab yang sama (lihat parseReferenceList() di atas). Bahasa
      //    ikut currentLang (jatuh ke CONFIG.DEFAULT_LANGUAGE), SAMA
      //    seperti kotak Alkitab ketik cepat.
      let matchedAnyVerse = false;
      if (typeof parseReferenceList === "function" && typeof getChapterVerses === "function") {
        const refs = parseReferenceList(raw);
        if (refs.length) {
          const lang = (typeof currentLang !== "undefined" && currentLang) ? currentLang : ((typeof CONFIG !== "undefined" && CONFIG.DEFAULT_LANGUAGE) || "ind");
          refs.forEach((ref) => {
            const vStart = ref.verseStart || 1;
            const vEnd = ref.verseEnd || vStart;
            const verses = getChapterVerses(lang, ref.book.num, ref.chapter);
            if (!verses.length) return;
            const matched = ref.verseStart ? verses.filter((v) => v.verse >= vStart && v.verse <= vEnd) : verses;
            // Konsisten dengan cara "➕ Simpan" kotak Alkitab ketik cepat
            // yang sudah ada (wireQuickVerse() di atas): 1 ayat = 1 item
            // tersendiri, walau operator menulis rentang ("28-30").
            matched.forEach((v) => { out.push({ type: "verse", verseId: v.id, raw }); matchedAnyVerse = true; });
          });
        }
      }
      if (matchedAnyVerse) continue;

      // 4) Tidak dikenali sama sekali -- TIDAK dilewati diam-diam.
      out.push({ type: "warning", raw, warning: 'Tidak dikenali -- bukan referensi ayat, K/S/T (Kidung/Suplemen/Tambahan), atau "pengumuman ...". Cek ejaan/format.' });
    }
    return out;
  }

  function wireAiPresentationTab() {
    const input = el("psAiInput");
    const previewBtn = el("psAiPreviewBtn");
    const listWrap = el("psAiPreviewList");
    const saveAllBtn = el("psAiSaveAllBtn");
    const status = el("psAiStatus");
    if (!input || !previewBtn || !listWrap) return;

    let lastItems = []; // hasil parseAiPresentation() TERAKHIR (termasuk warning)
    let validItems = []; // subset lastItems yang BUKAN warning, siap tayang/simpan

    function rowRefAndBody(it) {
      if (it.type === "warning") return { ref: `⚠️ ${it.raw}`, body: it.warning };
      if (typeof collectionItemRef === "function" && typeof collectionItemBodyText === "function") {
        return { ref: collectionItemRef(it), body: collectionItemBodyText(it) };
      }
      return { ref: it.type, body: "" };
    }

    function renderPreview() {
      if (!lastItems.length) {
        listWrap.innerHTML = '<p class="present-saved-empty">Belum ada pratinjau -- ketik di atas lalu tekan "👁️ Pratinjau".</p>';
        return;
      }
      validItems = [];
      listWrap.innerHTML = "";
      lastItems.forEach((it) => {
        const { ref, body } = rowRefAndBody(it);
        const row = document.createElement("div");
        row.className = "ps-verse-row" + (it.type === "warning" ? " ps-ai-row-warning" : "");
        const snippet = (body || "").replace(/\n+/g, " ").slice(0, 90);
        let validIdx = null;
        if (it.type !== "warning") { validIdx = validItems.length; validItems.push(it); row.dataset.playlistIdx = String(validIdx); }
        row.innerHTML = `<span class="ps-verse-ref">${escapeHtml(ref)}</span><span class="ps-verse-snippet">${escapeHtml(snippet)}</span>` +
          (validIdx !== null ? `<div class="ps-btn-row"><button type="button" class="chip-btn small" data-act="show">▶️ Mulai dari sini</button></div>` : "");
        if (validIdx !== null) {
          row.querySelector('[data-act="show"]').addEventListener("click", () => {
            setActivePlaylist(validItems, validIdx, "🤖 AI Presentation");
            sendGenericItemLive(validItems[validIdx]);
          });
        }
        listWrap.appendChild(row);
      });
      highlightActivePlaylistRow();
      const warnCount = lastItems.length - validItems.length;
      if (status) status.textContent = warnCount
        ? `${validItems.length} item siap, ${warnCount} tidak dikenali (⚠️, lihat baris terkait di atas).`
        : `${validItems.length} item siap ditayangkan/disimpan.`;
    }

    previewBtn.addEventListener("click", async () => {
      previewBtn.disabled = true;
      if (status) status.textContent = "Memproses...";
      try {
        lastItems = await parseAiPresentation(input.value);
      } catch (e) {
        lastItems = [];
        if (status) status.textContent = `Gagal memproses: ${e && e.message ? e.message : e}`;
      }
      previewBtn.disabled = false;
      renderPreview();
    });

    if (saveAllBtn) {
      saveAllBtn.addEventListener("click", async () => {
        if (!validItems.length) { if (status) status.textContent = 'Belum ada item siap -- tekan "👁️ Pratinjau" dulu.'; return; }
        if (typeof promptCollectionName !== "function") return;
        const username = typeof currentUser !== "undefined" ? currentUser : null;
        const name = await promptCollectionName(username);
        if (!name) return;
        validItems.forEach((it) => {
          if (it.type === "verse" && typeof addVerseToCollection === "function") addVerseToCollection(username, name, it.verseId);
          else if (it.type === "kidung" && typeof addKidungToCollection === "function") addKidungToCollection(username, name, it);
          else if (it.type === "announcement" && typeof addAnnouncementToCollection === "function") addAnnouncementToCollection(username, name, it.text, it.title);
        });
        renderCollectionSelect();
        if (status) status.textContent = `✅ ${validItems.length} item masuk Daftar "${name}".`;
      });
    }
  }

  // BARU (11 Sep 2026, langkah 4 STATUS-PUSTAKA-MEDIA.md) -- diisi
  // wireYtPlaylistTab() (di bawah) begitu tab "📺 Playlist Video" selesai
  // disiapkan, dipakai tombol "➕ Tambah ke Pustaka" di wireYoutubeTab()
  // (dipanggil LEBIH DULU dari init(), lihat urutan wireYoutubeTab()/
  // wireYtPlaylistTab() di bawah file) supaya bisa menyegarkan daftar
  // Playlist begitu link baru tersimpan ke Pustaka Media -- lihat
  // catatan panjang di ujung wireYtPlaylistTab().
  let reloadYtLibraryPlaylist_ = null;

  function wireYoutubeTab() {
    const input = el("psYtInput");
    const showBtn = el("psYtShowBtn");
    const previewBtn = el("psYtPreviewBtn");
    const addBtn = el("psYtAddQueueBtn");
    const addToLibraryBtn = el("psYtAddToLibraryBtn");
    const saveBtn = el("psYtSaveQueueBtn");
    const queueList = el("psYtQueueList");
    if (!input || !showBtn) return;

    // BARU (11 Sep 2026, langkah 4 STATUS-PUSTAKA-MEDIA.md, bagian 13b
    // RENCANA-PUSTAKA-MEDIA-FAVORIT.md) -- "➕ Tambah ke Pustaka" di
    // sebelah kotak tempel-link manual (#psYtInput) yang SUDAH ADA:
    // supaya link yang ditempel operator BISA langsung tersimpan
    // PERMANEN ke Pustaka Media (dibagikan ke gembala lain/dipakai lagi
    // dari tab "📺 Playlist Video" & tab "🎬 YouTube" Pustaka Media),
    // bukan cuma dipakai sekali pakai seperti sebelumnya ("▶️
    // Tampilkan"/"👁️ Pratinjau"/"➕ Daftar" semuanya TIDAK
    // menyimpan apa-apa ke Pustaka Media, cuma ke Layar 2/daftar sesi
    // lokal). Tombol disembunyikan kalau Pustaka Media belum disetel
    // operator (CONFIG.MEDIA_LIBRARY_APPS_SCRIPT_URL kosong) ATAU level
    // operator ini tidak cukup (MediaLibrary.canAddMedia(), sama dengan
    // tombol "➕ Tambah" di tab YouTube Pustaka Media) -- form yang
    // dibuka (MediaLibrary.openAddForm) SUDAH menegakkan gating ini
    // sendiri, sembunyikan tombolnya juga di sini supaya tidak
    // membingungkan (tombol ada tapi tidak bisa dipakai).
    if (addToLibraryBtn) {
      const showAddToLibrary_ = typeof MediaLibrary !== "undefined" && MediaLibrary.Sync && MediaLibrary.Sync.enabled()
        && typeof MediaLibrary.canAddMedia === "function" && MediaLibrary.canAddMedia();
      addToLibraryBtn.hidden = !showAddToLibrary_;
      if (showAddToLibrary_) {
        addToLibraryBtn.addEventListener("click", async () => {
          const id = extractYoutubeId(input.value);
          if (!id) { alert("Tempel link YouTube yang valid dulu sebelum menambah ke Pustaka Media.\nContoh: https://www.youtube.com/watch?v=XXXXXXXXXXX"); return; }
          // Coba ambil judul & nama channel otomatis dulu (fungsi yang
          // SAMA dipakai "➕ Daftar" di bawah) supaya form
          // Pustaka Media sudah terisi begitu dibuka -- kalau gagal
          // (mis. offline), form tetap dibuka kosong, operator isi manual.
          let prefillNama = "", prefillChannel = "";
          try {
            const meta = await fetchYoutubeTitleAuthor(id);
            if (meta) { prefillNama = meta.title || ""; prefillChannel = meta.author || ""; }
          } catch (e) { /* diamkan -- lihat komentar di atas */ }
          MediaLibrary.openAddForm({
            jenis: "youtube",
            prefill: { link: input.value.trim(), nama: prefillNama, channel: prefillChannel },
            onSaved: () => { if (typeof reloadYtLibraryPlaylist_ === "function") reloadYtLibraryPlaylist_(); },
          });
        });
      }
    }

    // BARU (4 Sep 2026, permintaan operator) -- progress bar "detik
    // mulai" untuk link yang ditempel di kotak ini, lihat
    // createYtSeekBar() di atas. Durasi asli diisi otomatis begitu
    // link valid ditempel (fetchYoutubeDuration(), lewat YouTube IFrame
    // API) -- sebelum itu selesai, slider tetap bisa digeser dengan
    // batas sementara (fallbackMaxSeconds).
    const seekWrap = el("psYtSeekWrap");
    const seekBar = createYtSeekBar({});
    if (seekWrap) seekWrap.appendChild(seekBar.el);
    let lastSeekId = null;
    function refreshSeekForInput() {
      const id = extractYoutubeId(input.value);
      if (!id) { lastSeekId = null; return; }
      if (id === lastSeekId) return; // link sama seperti sebelumnya -- tidak perlu muat ulang durasi/reset slider
      lastSeekId = id;
      seekBar.reset();
      fetchYoutubeDuration(id).then((secs) => { if (secs) seekBar.setDurationSeconds(secs); });
    }
    input.addEventListener("change", refreshSeekForInput);
    input.addEventListener("blur", refreshSeekForInput);

    // BARU (28 Agu 2026) -- checkbox "🔊 Pratinjau ikut bersuara", lihat
    // ytPreviewSoundMode/toStudioPreviewEmbedUrl()/sendYtCommand() di
    // atas untuk penjelasan lengkap.
    const soundModeCb = el("psYtPreviewSoundMode");
    if (soundModeCb) {
      soundModeCb.checked = ytPreviewSoundMode;
      soundModeCb.addEventListener("change", () => {
        ytPreviewSoundMode = soundModeCb.checked;
        localStorage.setItem(YT_PREVIEW_SOUND_KEY, ytPreviewSoundMode ? "1" : "0");
      });
    }

    // Daftar sesi (di memori, belum tersimpan) -- dibangun dulu di sini
    // sebelum ditekan "💾 Simpan ke Media Tersimpan" jadi 1 item dengan
    // banyak video, persis pola PDF multi-halaman: kumpulkan dulu semua
    // embed-URL, baru addMediaItem() sekali di akhir.
    let queue = []; // [{ id, videoId, embedUrl, title, author, durationLabel, label }]
    // BARU (12 Sep 2026, laporan operator "youtube latar belakang tidak
    // bisa disimpan") -- link latar yang PALING BARU mulai diputar
    // (bukan queue) -- dibaca psYtBgSaveBtn di bawah supaya bisa
    // disimpan LANGSUNG ke Media Tersimpan tanpa perlu tempel ulang
    // link/tanpa lewat "➕ Daftar" dulu.
    let lastBgTrack_ = null; // { embedUrl, videoId, title }

    function labelFor(entry) {
      const parts = [entry.title || entry.videoId];
      if (entry.author) parts.push(entry.author);
      if (entry.durationLabel) parts.push(entry.durationLabel);
      return parts.join(" — ");
    }

    function renderQueue() {
      if (!queueList) return;
      if (!queue.length) {
        queueList.innerHTML = '<p class="present-saved-empty">Belum ada video di daftar.</p>';
        if (saveBtn) saveBtn.disabled = true;
        return;
      }
      queueList.innerHTML = "";
      queue.forEach((q, i) => {
        const row = document.createElement("div");
        row.className = "ps-file-row";
        row.innerHTML = `<span class="ps-file-name">${i + 1}. ${escapeHtml(labelFor(q))}${q.loading ? ' <span class="ps-file-status">(memuat info…)</span>' : ""}</span>
          <span class="ps-file-actions"><button type="button" class="chip-btn small danger" data-act="del">✖️</button></span>`;
        row.querySelector('[data-act="del"]').addEventListener("click", () => {
          queue = queue.filter((x) => x.id !== q.id);
          renderQueue();
        });
        queueList.appendChild(row);
      });
      if (saveBtn) saveBtn.disabled = false;
    }

    // book232 -- "🔁 Ulang: Semua" untuk link yang DITEMPEL di tab ini (bukan dari Kumpulan Ayat): dulu "▶️ Tampilkan" selalu mengirim 1 video
    // TANPA antrean, jadi walau "Daftar" di bawah berisi beberapa video, "Ulang: Semua" tidak pernah berputar. Sekarang antrean = semua video di
    // "Daftar" (➕ Daftar) + video yang sedang ditayangkan (kalau belum ada di Daftar, ia ditaruh PALING DEPAN). Kurang dari 2 video =
    // tanpa antrean (perilaku lama). Layar 2 berputar ke awal setelah video terakhir (lihat ytQueue di present.html).
    function queuePayloadFor_(embedUrl, id) {
      const items = queue.filter((q) => q && q.embedUrl).map((q) => ({ embedUrl: q.embedUrl, title: q.title || "" }));
      const ids = queue.filter((q) => q && q.embedUrl).map((q) => q.videoId);
      let idx = ids.indexOf(id);
      if (idx >= 0) items[idx] = { embedUrl, title: items[idx].title }; // video yang sedang tayang memakai embedUrl terbaru (termasuk detik mulai)
      else { items.unshift({ embedUrl, title: "" }); idx = 0; }
      return items.length < 2 ? null : { queue: items, queueIndex: idx };
    }
    // book243 -- daftar putar: 1 embed "videoseries"; YouTube sendiri yang mengurus video berikutnya (tanpa antrean Studio).
    function showPlaylist_(pl, preview) {
      if (pl.error) { alert(pl.error); return; }
      if (!navigator.onLine) { alert("📡 Tidak ada koneksi internet di perangkat ini -- daftar putar YouTube belum bisa dimuat sekarang."); return; }
      const embedUrl = buildYoutubePlaylistEmbedUrl(pl.id);
      const bgMode = el("psYtBgMode") && el("psYtBgMode").checked;
      if (bgMode && !preview) {
        rawPost({ type: "yt_bg", embedUrl });
        adoptSharedBgAudio_("yt", embedUrl, "Daftar putar YouTube " + pl.id);
        setYtBgStatus(`🎧 Latar: daftar putar ${pl.id} (tekan ▶ Play di bawah untuk mulai)`);
        lastBgTrack_ = { embedUrl, videoId: pl.id, title: null };
        if (typeof window.resetYtBgPlayPauseState_ === "function") window.resetYtBgPlayPauseState_();
        return;
      }
      if (preview) {
        stageNext(`▶️ Daftar putar YouTube: ${pl.id}`, embedUrl, () => { rawPost({ type: "youtube", embedUrl }); renderStudioPreview({ type: "youtube", embedUrl }); });
        return;
      }
      rawPost({ type: "youtube", embedUrl });
      renderStudioPreview({ type: "youtube", embedUrl });
    }
    function doShow() {
      const pl0 = extractYoutubePlaylist(input.value);
      if (pl0) { showPlaylist_(pl0, false); return; }
      const id = extractYoutubeId(input.value);
      if (!id) { alert("Link YouTube tidak dikenali. Contoh yang didukung:\nhttps://www.youtube.com/watch?v=XXXXXXXXXXX\nhttps://youtu.be/XXXXXXXXXXX\nhttps://www.youtube.com/playlist?list=PLXXXXXXXXXXXX"); return; }
      // BARU (7 Sep 2026, permintaan operator) -- video YouTube TETAP
      // butuh internet (videonya sendiri ada di server YouTube). Kalau
      // Studio ini SEDANG offline, beri tahu operator SEKARANG JUGA
      // (bukan cuma "diam" atau ketahuan belakangan di proyektor) --
      // rawPost() di bawah TETAP dikirim supaya Layar 2 menampilkan
      // pesan "Tidak ada koneksi internet" & otomatis memutar sendiri
      // begitu koneksi kembali (lihat pendingOfflineYoutube_/present.html).
      if (!navigator.onLine) {
        alert("📡 Tidak ada koneksi internet di perangkat ini.\n\nVideo YouTube belum bisa diputar sekarang -- Layar 2 akan menampilkan pesan \"Tidak ada koneksi internet\" & OTOMATIS mulai memutar sendiri begitu koneksi kembali, tanpa perlu menekan \"Tampilkan\" ulang.");
      }
      const embedUrl = buildYoutubeEmbedUrl(id, seekBar.getStartSeconds());
      const bgMode = el("psYtBgMode") && el("psYtBgMode").checked;
      if (bgMode) {
        // Mode "Latar suara saja": video TIDAK menggantikan tampilan
        // ayat/pengumuman yang sedang tayang -- diputar TERSEMBUNYI di
        // #ytBg (lihat present.html), cuma suaranya yang terdengar.
        // Audio latar langsung dikirim, terlepas dari mode 1/dual monitor
        // (tidak ada konsep "pratinjau" untuk audio latar).
        rawPost({ type: "yt_bg", embedUrl });
        adoptSharedBgAudio_("yt", embedUrl, "YouTube " + id); // BARU (1 Okt 2026) -- daftarkan ke status bersama (tombol Play/Pause/Stop seragam)
        setYtBgStatus(`🎧 Latar: ${id} (tekan ▶ Play di bawah untuk mulai)`);
        lastBgTrack_ = { embedUrl, videoId: id, title: null };
        // FIX (27 Sep 2026) -- track BARU belum pernah ditekan main, lihat
        // catatan panjang di resetYtBgPlayPauseState_() (wireYoutubeTab()).
        if (typeof window.resetYtBgPlayPauseState_ === "function") window.resetYtBgPlayPauseState_();
        // Judul otomatis (kalau sempat termuat) supaya nama simpanan
        // tidak cuma berupa id video mentah -- lihat psYtBgSaveBtn di
        // bawah.
        fetchYoutubeTitleAuthor(id).then((meta) => { if (meta) lastBgTrack_ && (lastBgTrack_.title = meta.title); });
        return;
      }
      // PERBAIKAN (4 Sep 2026, permintaan operator) -- "▶️ Tampilkan"
      // SEKARANG SELALU langsung live ke Layar 2 SAAT ITU JUGA, TIDAK
      // lagi lewat stageOrSend() (dulu, di mode dual monitor, video malah
      // diantre dulu ke kotak "Berikutnya" & operator harus klik 2x --
      // laporan operator 4 Sep 2026, gara-gara sebelumnya baru saja
      // memakai tab Kidung yang mode dual-nya sama). Yang mau diantre
      // dulu ("standby"), sekarang pakai tombol baru "👁️ Pratinjau" di
      // sebelahnya (doPreview() di bawah).
      const qp = queuePayloadFor_(embedUrl, id);
      rawPost(Object.assign({ type: "youtube", embedUrl }, qp || {}));
      renderStudioPreview({ type: "youtube", embedUrl });
    }
    // BARU (4 Sep 2026) -- "👁️ Pratinjau": menaruh video ini "standby"
    // di kotak "Berikutnya" (stageNext()) tanpa langsung tayang ke Layar
    // 2, sama seperti tombol serupa di tab Kidung.
    function doPreview() {
      const pl0 = extractYoutubePlaylist(input.value);
      if (pl0) { showPlaylist_(pl0, true); return; }
      const id = extractYoutubeId(input.value);
      if (!id) { alert("Link YouTube tidak dikenali. Contoh yang didukung:\nhttps://www.youtube.com/watch?v=XXXXXXXXXXX\nhttps://youtu.be/XXXXXXXXXXX\nhttps://www.youtube.com/playlist?list=PLXXXXXXXXXXXX"); return; }
      if (!navigator.onLine) { alert("📡 Tidak ada koneksi internet di perangkat ini -- video YouTube belum bisa dimuat sekarang."); return; }
      const embedUrl = buildYoutubeEmbedUrl(id, seekBar.getStartSeconds());
      stageNext(`▶️ YouTube: ${id}`, embedUrl, () => {
        rawPost(Object.assign({ type: "youtube", embedUrl }, queuePayloadFor_(embedUrl, id) || {})); // book232: antrean Daftar ikut
        renderStudioPreview({ type: "youtube", embedUrl });
      });
    }
    showBtn.addEventListener("click", doShow);
    if (previewBtn) previewBtn.addEventListener("click", doPreview);
    input.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); doShow(); } });
    // book261 -- "📚 Ke Kumpulan Ayat": link YouTube yang ditempel MASUK LANGSUNG ke Kumpulan Ayat terpilih sebagai item "youtube_link" (embed-URL di dalam item,
    // jadi ikut utuh saat 🔗Bagikan ke akun lain). Tidak perlu lagi lewat Daftar video -> Simpan ke Media Tersimpan -> ➕ Daftar.
    const toColBtn = el("psYtAddToColBtn");
    if (toColBtn) toColBtn.addEventListener("click", async () => {
      const id = extractYoutubeId(input.value);
      if (!id) { alert("Tempel link YouTube yang valid dulu.\nContoh: https://www.youtube.com/watch?v=XXXXXXXXXXX"); return; }
      if (typeof addYoutubeLinkToCollection !== "function") return;
      const sel = el("psCollectionSelect");
      const username = typeof currentUser !== "undefined" ? currentUser : null;
      const cols = loadCollections(username);
      const name = (sel && sel.value && cols[sel.value]) ? cols[sel.value].name : await promptCollectionName(username);
      if (!name) return;
      let title = "";
      try { const meta = await fetchYoutubeTitleAuthor(id); if (meta && meta.title) title = meta.title; } catch (e) { /* judul opsional */ }
      const embedUrl = buildYoutubeEmbedUrl(id, seekBar.getStartSeconds());
      const r = addYoutubeLinkToCollection(username, name, { embedUrl, sourceUrl: input.value.trim(), title: title || "Video YouTube" });
      const old = toColBtn.textContent;
      toColBtn.textContent = r ? "✅ Masuk: " + name : "⚠️ Gagal menambah";
      setTimeout(() => { toColBtn.textContent = old; }, 2500);
      try { if (typeof renderCollectionSelect === "function") renderCollectionSelect(); } catch (e) { /* abaikan */ }
    });

    function setYtBgStatus(text) {
      const s = el("psYtBgStatus");
      if (s) s.textContent = text;
    }
    // DIUBAH (27 Sep 2026, laporan operator "tombol play youtube latar
    // tidak berubah jadi pause saat ditekan") -- dulu #psYtBgPlayBtn &
    // #psYtBgPauseBtn adalah 2 tombol TERPISAH yang cuma mengirim
    // perintah "play"/"pause" ke Layar 2 lewat rawPost() TANPA PERNAH
    // mengubah tampilan tombolnya sendiri sama sekali (label & warna
    // selalu diam di "▶ Play"/"⏸ Pause" apa pun yang sungguh terjadi) --
    // operator tidak pernah tahu dari tombolnya sendiri apakah audio
    // latar sedang main atau dijeda. Sekarang digabung jadi SATU tombol
    // toggle (#psYtBgPlayPauseBtn, lihat index.html), meniru pola yang
    // sama dengan tombol ▶️/⏸️ gabungan milik video UTAMA di atas
    // (psYtPlayPauseBtn/doYtPlay_()/doYtPause_() di wireYtControls()) --
    // status main/jeda disimpan lokal di `ytBgIsPlaying` & tombol selalu
    // disamakan lewat SATU fungsi refreshYtBgPlayPauseUi_() saja, dipakai
    // baik oleh klik tombol maupun oleh reset video baru di bawah.
    //   Catatan: Layar 2 (present.html) TIDAK melaporkan balik status
    //   main/jeda sungguhan milik #ytBg (beda dari video UTAMA yang
    //   punya laporan "ps-yt-progress" tiap detik) -- jadi status ini
    //   OPTIMISTIS (mengikuti tombol yang ditekan operator), sama seperti
    //   asumsi lama, cuma sekarang tombolnya ikut menunjukkan status itu
    //   secara visual alih-alih diam saja.
    // DIUBAH (1 Okt 2026, permintaan operator "play/pause/stop diseragamkan, ada yang bingung
    // mau pause & play lagi") -- tombol ini TIDAK LAGI menebak sendiri (ytBgIsPlaying lokal yang
    // tetap tertulis "Play" walau lagu sedang main dari Kumpulan Ayat). Sekarang labelnya dibaca dari
    // status SUNGGUHAN lagu latar (BG: bgNowState_), sama persis dengan tombol di tab Kidung:
    // main -> "⏸ Pause", selain itu -> "▶ Play". ⏹ Stop -> Play berikutnya mulai dari awal.
    let ytBgIsPlaying = false; // cadangan saja, dipakai bila modul Audio Latar nonaktif
    const ytBgPlayPauseBtn = el("psYtBgPlayPauseBtn");
    function refreshYtBgPlayPauseUi_() {
      if (!ytBgPlayPauseBtn) return;
      const running = BG.isFallback ? ytBgIsPlaying : bgIsRunning_();
      ytBgPlayPauseBtn.textContent = running ? "⏸ Pause" : "▶ Play";
      ytBgPlayPauseBtn.title = running ? "Jeda audio latar (posisi tetap, tekan lagi untuk melanjutkan)" : "Putar / lanjutkan audio latar (kalau habis ⏹ Stop = mulai dari awal)";
      ytBgPlayPauseBtn.classList.toggle("active", running);
    }
    refreshYtBgPlayPauseUi_();
    onSharedBgAudioChange_(refreshYtBgPlayPauseUi_);
    function doYtBgPlay_() {
      rawPost({ type: "yt_bg_control", action: "play" });
      ytBgIsPlaying = true;
      refreshYtBgPlayPauseUi_();
    }
    function doYtBgPause_() {
      rawPost({ type: "yt_bg_control", action: "pause" });
      ytBgIsPlaying = false;
      refreshYtBgPlayPauseUi_();
    }
    window.toggleYtBgPlayPause_ = function toggleYtBgPlayPause_() {
      if (BG.isFallback) { if (ytBgIsPlaying) doYtBgPause_(); else doYtBgPlay_(); return; }
      toggleBgPlayPause_();
      refreshYtBgPlayPauseUi_();
    };
    if (ytBgPlayPauseBtn) ytBgPlayPauseBtn.addEventListener("click", () => window.toggleYtBgPlayPause_());
    // Dipanggil setiap kali audio latar YouTube yang dimuat BERGANTI jadi video BARU (doShow()/
    // playAsYtBackground()) -- sekarang cukup menyegarkan tombol dari status lagu (lagu barunya
    // sudah didaftarkan lewat adoptSharedBgAudio_() sebelum fungsi ini dipanggil).
    window.resetYtBgPlayPauseState_ = function resetYtBgPlayPauseState_() {
      if (el("psYtBgRateSelect")) el("psYtBgRateSelect").value = "1"; // video latar baru = kecepatan 1x (Layar 2 juga mereset)
      ytBgIsPlaying = false;
      refreshYtBgPlayPauseUi_();
    };
    if (el("psYtBgRateSelect")) el("psYtBgRateSelect").addEventListener("change", (e) => {
      // BARU (30 Sep 2026) -- kecepatan audio latar YouTube 0,25x-2x (kedua pilihan kecepatan disamakan)
      const r = Number(e.target.value);
      if (!(r >= 0.25 && r <= 2)) return;
      const k = el("psKidungBgRateSelect"); if (k) k.value = String(r);
      rawPost({ type: "yt_bg_rate", rate: r });
      showBgAudioInfoToast_("⏩ Kecepatan audio latar: " + String(r).replace(".", ",") + "x", "info");
    });
    if (el("psYtBgStopBtn")) el("psYtBgStopBtn").addEventListener("click", () => {
      // DIUBAH (1 Okt 2026) -- lewat modul Audio Latar (keep) supaya status SATU & ▶ Play berikutnya mulai dari awal.
      if (!BG.isFallback && BG.shared) { controlSharedBgAudio_("stop", { keep: true }); setYtBgStatus("⏹ Dihentikan. Tekan ▶ Play untuk memutar lagi dari awal."); }
      else { rawPost({ type: "yt_bg_clear" }); setYtBgStatus("Belum ada audio latar yang diputar."); }
      // Stop = audio latar berhenti main -- tombol gabungan ikut
      // disamakan balik ke "▶ Play" (bukan dibiarkan menampilkan
      // "⏸ Pause" yang sudah tidak sesuai keadaan sebenarnya), sama
      // seperti psYtStopBtn milik video utama di atas.
      window.resetYtBgPlayPauseState_();
    });
    // Dropdown "Pilih dari video yang sudah tersimpan" -- supaya operator
    // tidak perlu tempel ulang link, tinggal pilih dari Media Tersimpan
    // (kolom kiri) yang bertipe YouTube. Diisi ulang tiap kali tab ini
    // dibuka (lihat pemanggilan populateYtBgPicker() di refreshDeviceGate/
    // openStudio) supaya ikut daftar terbaru.
    async function populateYtBgPicker() {
      const picker = el("psYtBgSavedPicker");
      if (!picker || typeof loadMediaItems !== "function") return;
      const username = typeof currentUser !== "undefined" ? currentUser : null;
      const items = (await loadMediaItems(username)).filter((it) => it.type === "youtube");
      picker.innerHTML = '<option value="">-- pilih video tersimpan untuk diputar sebagai latar --</option>';
      // BARU (27 Sep 2026, permintaan operator: "tidak ngerti mana yang
      // judul ini, adalah yang mana") -- label sekarang menyertakan nama
      // ITEM Media Tersimpan di depan kurung, supaya 2 item yang
      // kebetulan judul videonya sama (mis. dari link yang sama disimpan
      // 2x, lihat catatan dupBtn/dedup di bawah) tetap bisa dibedakan.
      items.forEach((item) => {
        const images = item.images || [];
        images.forEach((url, i) => {
          const lbl = (item.videoLabels && item.videoLabels[i] && item.videoLabels[i].title) || `${item.name} ${images.length > 1 ? `#${i + 1}` : ""}`;
          const opt = document.createElement("option");
          opt.value = url;
          opt.textContent = lbl === item.name ? lbl : `${lbl} (${item.name})`;
          opt.dataset.mediaId = item.id; // dipakai tombol "🗑️ Hapus dari Daftar" di bawah
          picker.appendChild(opt);
        });
      });
    }
    // BARU (27 Sep 2026, permintaan operator: "daftar listnya tidak bisa
    // di hapus") -- dropdown HTML biasa memang tidak bisa punya tombol
    // hapus per baris, jadi disediakan 1 tombol di sampingnya: hapus
    // item Media Tersimpan yang SEDANG dipilih di dropdown, pakai
    // removeMediaItem() yang sama dengan tombol 🗑️ di panel "Media
    // Tersimpan" (kolom kiri) -- lihat row.querySelector('[data-act="del"]')
    // di renderMediaList() di atas.
    if (el("psYtBgSavedDeleteBtn")) el("psYtBgSavedDeleteBtn").addEventListener("click", async () => {
      const picker = el("psYtBgSavedPicker");
      if (!picker || !picker.value) { alert("Pilih dulu salah satu video di dropdown sebelum menghapusnya."); return; }
      const opt = picker.options[picker.selectedIndex];
      const mediaId = opt.dataset.mediaId;
      if (!mediaId || typeof removeMediaItem !== "function") return;
      if (!confirm(`Hapus "${opt.textContent}" dari Media Tersimpan?\n\nKalau video ini punya beberapa judul tersimpan sekaligus dalam 1 item, SEMUANYA akan ikut terhapus (bukan cuma satu judul yang dipilih).`)) return;
      const username = typeof currentUser !== "undefined" ? currentUser : null;
      await removeMediaItem(username, mediaId);
      await populateYtBgPicker();
      if (typeof renderMediaList === "function") renderMediaList();
    });
    window.populateYtBgPicker = populateYtBgPicker;
    // BARU (Tahap 7, ROADMAP-drive-sync.md) -- diekspos ke window supaya
    // wireMediaUploadQueueAutoRetry() (js/collections.js, dipasang dari
    // js/app.js setelah login) bisa menyegarkan daftar Media Tersimpan
    // begitu antrean upload yang tertunda berhasil disinkronkan di latar
    // belakang (mis. koneksi baru kembali online), walau panel Studio
    // Presentasi sedang tidak terbuka sekalipun -- aman dipanggil kapan
    // pun (no-op kalau elemen psMediaList belum ada di DOM saat itu).
    window.renderMediaList = renderMediaList;
    // BARU -- lihat updateMediaQueueBadge() di atas & wireMediaUploadQueueAutoRetry()
    // (js/collections.js) / startApp() (js/app.js) yang memanggilnya
    // setelah login supaya badge sudah benar SEBELUM Studio Presentasi
    // dibuka sama sekali.
    window.updateMediaQueueBadge = updateMediaQueueBadge;
    if (el("psYtBgSavedPicker")) el("psYtBgSavedPicker").addEventListener("change", (e) => {
      const url = e.target.value;
      if (!url) return;
      const label = e.target.options[e.target.selectedIndex].textContent;
      if (typeof window.playAsYtBackground === "function") window.playAsYtBackground(url, label);
    });
    populateYtBgPicker();
    // Dipanggil dari renderMediaList() (tombol 🎧 per item Media
    // Tersimpan) supaya 1 cara yang sama dipakai baik untuk link baru
    // maupun video yang sudah tersimpan.
    window.playAsYtBackground = function playAsYtBackground(embedUrl, label) {
      rawPost({ type: "yt_bg", embedUrl });
      adoptSharedBgAudio_("yt", embedUrl, label || "Video YouTube"); // BARU (1 Okt 2026) -- lihat doShow()
      setYtBgStatus(`🎧 Latar: ${label || "video"} (tekan ▶ Play di bawah untuk mulai)`);
      lastBgTrack_ = { embedUrl, videoId: null, title: label || null };
      // FIX (27 Sep 2026) -- track BARU belum pernah ditekan main, lihat
      // catatan panjang di resetYtBgPlayPauseState_() (wireYoutubeTab()).
      if (typeof window.resetYtBgPlayPauseState_ === "function") window.resetYtBgPlayPauseState_();
    };
    // BARU (12 Sep 2026) -- lihat catatan panjang di label tombol
    // (index.html, #psYtBgSaveBtn) untuk penjelasan akar masalahnya.
    if (el("psYtBgSaveBtn")) el("psYtBgSaveBtn").addEventListener("click", async () => {
      const btn = el("psYtBgSaveBtn");
      if (!lastBgTrack_ || !lastBgTrack_.embedUrl) { alert("Belum ada audio latar yang pernah diputar di perangkat ini -- tempel link & tekan \"▶️ Tampilkan\" (dengan \"Latar suara saja\" dicentang) dulu, atau pilih dari dropdown \"Pilih dari video yang sudah tersimpan\" di bawah."); return; }
      if (typeof addMediaItem !== "function") return;
      const username = typeof currentUser !== "undefined" ? currentUser : null;
      // BARU (27 Sep 2026, permintaan operator: "daftar listnya ...
      // sering double") -- kalau link INI sudah pernah tersimpan
      // sebelumnya (mis. sebelumnya juga ditekan "💾 Simpan Link Latar
      // Ini" untuk video yang sama), tidak usah bikin item baru lagi --
      // cukup beri tahu operator item mana yang sudah ada.
      if (typeof loadMediaItems === "function") {
        const existing = (await loadMediaItems(username)).find((it) => it.type === "youtube" && (it.images || []).includes(lastBgTrack_.embedUrl));
        if (existing) { alert(`Video ini sudah tersimpan sebelumnya sebagai "${existing.name}" -- tidak disimpan lagi supaya daftar tidak dobel. Pilih dari dropdown "Pilih dari video yang sudah tersimpan" kalau mau memutarnya lagi.`); return; }
      }
      const defaultName = lastBgTrack_.title || lastBgTrack_.videoId || "Video Latar";
      const name = await promptSaveName("media", username, defaultName);
      if (name === null) return; // dibatalkan
      const labels = [{ title: lastBgTrack_.title || lastBgTrack_.videoId || defaultName, durationLabel: "" }];
      const id = await addMediaItem(username, name, [lastBgTrack_.embedUrl], name, "youtube", labels);
      if (!id) { alert("Gagal menyimpan (penyimpanan perangkat penuh?)."); return; }
      renderMediaList();
      const original = btn.textContent;
      btn.textContent = "✅ Tersimpan";
      setTimeout(() => { btn.textContent = original; }, 1200);
    });

    if (addBtn) addBtn.addEventListener("click", () => {
      const id = extractYoutubeId(input.value);
      if (!id) { alert("Link YouTube tidak dikenali."); return; }
      const embedUrl = buildYoutubeEmbedUrl(id);
      const entry = {
        id: "q_" + Date.now() + "_" + Math.random().toString(36).slice(2, 6),
        videoId: id, embedUrl, title: null, author: null, durationLabel: "", loading: true,
      };
      queue.push(entry);
      input.value = "";
      renderQueue();
      // Ambil judul/channel & durasi secara paralel, update baris begitu siap.
      fetchYoutubeTitleAuthor(id).then((meta) => {
        if (meta) { entry.title = meta.title; entry.author = meta.author; }
        entry.loading = false;
        renderQueue();
      });
      fetchYoutubeDuration(id).then((secs) => {
        entry.durationLabel = formatYtDuration(secs);
        renderQueue();
      });
    });

    if (saveBtn) saveBtn.addEventListener("click", async () => {
      if (!queue.length || typeof addMediaItem !== "function") return;
      const defaultName = queue.length === 1 ? (queue[0].title || queue[0].videoId) : "Video YouTube";
      const username = typeof currentUser !== "undefined" ? currentUser : null;
      const name = await promptSaveName("media", username, defaultName);
      if (name === null) return; // dibatalkan
      const embedUrls = queue.map((q) => q.embedUrl);
      // Judul + durasi per video (kalau sempat termuat) ikut disimpan supaya
      // panel Media Tersimpan bisa menampilkan daftarnya -- lihat
      // renderMediaList() & addMediaItem() di js/collections.js.
      const labels = queue.map((q) => ({ title: q.title || q.videoId, durationLabel: q.durationLabel || "" }));
      const id = await addMediaItem(username, name, embedUrls, name, "youtube", labels);
      if (!id) { alert("Gagal menyimpan (penyimpanan perangkat penuh?)."); return; }
      queue = [];
      renderQueue();
      renderMediaList();
      saveBtn.textContent = "✅ Tersimpan";
      setTimeout(() => { saveBtn.textContent = "💾 Simpan ke Media Tersimpan"; }, 1200);
    });

    renderQueue();
  }

  // ------------------------------------------------------------
  // BARU (28 Agu 2026) -- "📺 Playlist Video (dari Google Sheet)", tab
  // ▶️ YouTube. Operator menempel link Google Sheet yang sudah di-
  // "Publish to web" sebagai CSV (kolom: Title, Channel, URL, Anak,
  // Remaja, Pemuda, SPR, Injil, Bebas -- persis susunan yang dipakai di
  // Excel/Sheet operator sendiri, isi "1" di kolom kategori yang
  // cocok). Sheet itu TETAP milik/dikelola operator sendiri (bisa terus
  // diperbarui isinya kapan saja) -- aplikasi ini cuma membaca ulang
  // isinya tiap kali "🔄 Muat Ulang" ditekan, tidak menyimpan salinan
  // videonya. Link Sheet yang sudah dimasukkan disimpan di localStorage
  // (per perangkat/browser) supaya tidak perlu ditempel ulang tiap buka
  // Studio.
  //
  // Video dari daftar ini bisa langsung "▶️ Tampilkan" (ikut playlist
  // TERSARING/filter kategori yang sedang aktif, supaya "🔁 Ulang:
  // Semua" -- lihat wireYtControls() & present.html -- lanjut ke video
  // berikutnya DI DALAM filter yang sama, bukan lompat ke kategori
  // lain), atau "➕ Daftar" untuk menaruhnya ke Kumpulan Ayat (lewat
  // addMediaItem()+addMediaToCollection(), sama seperti video yang
  // ditempel manual di atas -- lihat wireYoutubeTab()).
  // ------------------------------------------------------------
  function wireYtPlaylistTab() {
    const urlInput = el("psYtPlaylistSheetUrl");
    const saveBtn = el("psYtPlaylistSaveBtn");
    const reloadBtn = el("psYtPlaylistReloadBtn");
    const statusEl = el("psYtPlaylistStatus");
    const filterWrap = el("psYtPlaylistFilters");
    const listWrap = el("psYtPlaylistList");
    if (!urlInput || !listWrap) return;

    const SHEET_KEY = "bible_app_yt_playlist_sheet_v1";
    // BARU (28 Agu 2026) -- link Google Sheet BAWAAN (dipakai kalau
    // operator belum pernah menyimpan link sendiri di perangkat ini,
    // lihat urlInput.value di bawah). UBAH NILAI INI kalau mau ganti
    // Sheet bawaan untuk SEMUA operator/perangkat -- operator sendiri
    // tetap bisa menimpanya lewat kotak input + "💾 Simpan Link" (yang
    // tersimpan di localStorage per perangkat itu SELALU menang di atas
    // nilai bawaan ini).
    // DIPERBARUI (11 Sep 2026, permintaan operator) -- link Sheet BAWAAN
    // sekarang menunjuk ke Sheet BARU "MediaLibrary" (skema 16 kolom
    // ID/Jenis/Sumber/Nama/Channel/Keterangan/Kategori/Link/KidungRef/
    // Gambar/DurasiDetik/TanggalAsli/Visibility/DiuploadOleh/Tanggal/
    // UpdatedAt -- lihat apps-script/MediaLibraryCode.gs), MENGGANTIKAN
    // Sheet 6-kolom-checkbox LAMA. Skema barunya BEDA (1 kolom "Kategori"
    // teks dipisah koma, bukan 6 kolom Anak/Remaja/.../Bebas terpisah) --
    // lihat parseSheetCsv() di bawah yang sudah disesuaikan supaya
    // mengerti KEDUA skema (baru & lama, deteksi otomatis).
    //
    // CATATAN: jalur "🔄 Muat Ulang" CSV ini HANYA dipakai sebagai
    // CADANGAN kalau Pustaka Media (CONFIG.MEDIA_LIBRARY_APPS_SCRIPT_URL)
    // belum disetel sama sekali -- lihat loadSheet() di bawah. Supaya
    // link ini benar-benar bisa dibaca sebagai CSV, Sheet BARU itu juga
    // harus sudah di-"Publish to web" (File -> Bagikan -> Publikasikan
    // ke web -> pilih tab "MediaLibrary" -> format CSV) -- kalau belum,
    // "🔄 Muat Ulang" akan gagal walau link-nya sudah benar (normal,
    // Apps Script/Sheet privat tidak bisa dibaca langsung sebagai CSV
    // publik).
    const DEFAULT_SHEET_URL = "https://docs.google.com/spreadsheets/d/13p5RpQwY3I9rXDBEQ4DQ1EXw4XJvQ-Z2bDYuOZ473I0/export?format=csv&gid=0";
    const CATS = [
      { key: "anak", label: "Anak" },
      { key: "remaja", label: "Remaja" },
      { key: "pemuda", label: "Pemuda" },
      { key: "spr", label: "SPR" },
      { key: "injil", label: "Injil" },
      { key: "bebas", label: "Bebas" },
    ];
    let allVideos = []; // [{ title, channel, url, videoId, embedUrl, categories:["Anak","PPKMA",...] }]
    // book175: daftar lagu SoundCloud dari playlist ini, dipakai dialog "Audio Latar" (sumber "Dari Playlist SoundCloud").
    window.getPlaylistSoundCloud_ = () => allVideos.filter((v) => v.kind === "soundcloud" && v.trackUrl);
    let activeFilter = "all";

    urlInput.value = localStorage.getItem(SHEET_KEY) || DEFAULT_SHEET_URL;

    // Terima juga link Sheet biasa (.../edit#gid=0) selain link "Publish
    // to web" CSV -- diubah otomatis jadi bentuk export CSV supaya
    // operator tidak perlu tahu bedanya.
    //
    // PERBAIKAN: link "Publish to web" berbentuk
    // "/spreadsheets/d/e/<id-panjang>/pub?output=csv" (BUKAN "/d/<id>/edit"
    // biasa) SUDAH berupa CSV siap pakai -- sebelumnya regex di bawah ini
    // salah mengira "e" (segmen path SETELAH "/d/" pada link pub) sebagai
    // ID spreadsheet, lalu merusaknya jadi ".../d/e/export?format=csv..."
    // yang tidak pernah ada. Sekarang link yang sudah mengandung "/pub"
    // atau "output=csv" (dan link CSV lain apa pun) dibiarkan APA ADANYA;
    // hanya link "/d/<id>/edit" (Share biasa, bukan Publish to web) yang
    // dikonversi.
    function normalizeSheetUrl(raw) {
      const s = (raw || "").trim();
      if (!s) return "";
      if (/\/pub\b/.test(s) || /output=csv/i.test(s)) return s; // sudah link CSV siap pakai (Publish to web)
      const m = s.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)\/edit/);
      if (!m) return s; // bukan link "Share" biasa -- pakai apa adanya
      const gidMatch = s.match(/[?#&]gid=(\d+)/);
      const gid = gidMatch ? gidMatch[1] : "0";
      return `https://docs.google.com/spreadsheets/d/${m[1]}/export?format=csv&gid=${gid}`;
    }

    function truthy(v) {
      const s = String(v == null ? "" : v).trim().toLowerCase();
      return s === "1" || s === "true" || s === "ya" || s === "yes" || s === "x" || s === "v" || s === "✓";
    }

    // BARU (4 Sep 2026, permintaan operator) -- kolom OPSIONAL "Durasi"
    // (menit) & "Tanggal" (upload) di Sheet, dipakai kalau operator mau
    // urutkan daftar berdasarkan itu (lihat sortVideos() di bawah).
    // Kolom ini TIDAK WAJIB ada -- kalau memang belum diisi di Sheet,
    // videonya cukup jatuh ke null & otomatis ditaruh paling bawah saat
    // diurutkan berdasarkan durasi/tanggal (lihat sortVideos()), TIDAK
    // hilang dari daftar sama sekali.
    function parseDurationToMinutes(v) {
      const s = String(v == null ? "" : v).trim();
      if (!s) return null;
      if (/^\d+(\.\d+)?$/.test(s)) return parseFloat(s); // "12" / "7.5" -> langsung dianggap menit
      const parts = s.split(":").map((p) => parseInt(p, 10));
      if (!parts.length || parts.some((p) => isNaN(p))) return null;
      let seconds;
      if (parts.length === 3) seconds = parts[0] * 3600 + parts[1] * 60 + parts[2]; // jam:menit:detik
      else if (parts.length === 2) seconds = parts[0] * 60 + parts[1]; // menit:detik
      else return null;
      return seconds / 60;
    }
    function parseUploadDate(v) {
      const s = String(v == null ? "" : v).trim();
      if (!s) return null;
      // book179: 181026 (ddmmyy), 18/10/26, "18 Okt 2026" dst ikut terbaca lewat js/media-date.js
      if (window.MediaDate) { const md = window.MediaDate.parse(s); if (md) return md; }
      const d = new Date(s);
      return isNaN(d.getTime()) ? null : d;
    }

    // BARU (11 Sep 2026, langkah 4 STATUS-PUSTAKA-MEDIA.md, bagian 13b/13c
    // RENCANA-PUSTAKA-MEDIA-FAVORIT.md) -- ganti kolom checkbox 6
    // kategori CSV lama (Anak/Remaja/.../Bebas per kolom terpisah)
    // dengan 1 kolom `kategori` teks dipisah koma (skema MediaLibrary
    // baru, js/media-library.js) -- dicocokkan TANPA peduli besar/kecil
    // huruf supaya "Anak"/"anak" dst tetap kena filter tab yang sama.
    //
    // DIPERBARUI (11 Sep 2026, permintaan operator: "supaya kategori
    // yang saya ubah/tambah di Sheet ikut muncul sebagai tombol filter
    // di Studio, bukan cuma 6 yang tetap") -- dulu fungsi ini mengubah
    // kolom "Kategori" jadi objek {anak:bool, remaja:bool, ...} yang
    // HANYA mengenali 6 kunci baku di CATS (kategori lain, mis. isi
    // Sheet operator sendiri seperti "PPKMA", diam-diam DIBUANG --
    // videonya tetap kelihatan di tab "Semua" tapi tidak akan pernah
    // kena filter APA PUN karena tidak ada tombolnya). Sekarang kategori
    // APA ADANYA dari Sheet disimpan sebagai daftar teks mentah
    // (`categories`, lihat pemakaiannya di mapMediaLibraryItemsToVideos_/
    // parseSheetCsv di bawah) -- tombol filter sendiri dibangun OTOMATIS
    // dari kumpulan semua kategori yang benar-benar ada di video yang
    // termuat (lihat computeKnownCategories_()/renderFilters() di bawah),
    // jadi kategori baru yang operator ketik di Sheet langsung dapat
    // tombolnya sendiri begitu "🔄 Muat Ulang" ditekan -- TIDAK PERLU
    // ubah kode lagi tiap kali kategori baru ditambah.
    function splitKategoriRaw_(kategoriStr) {
      return String(kategoriStr || "").split(",").map((s) => s.trim()).filter(Boolean);
    }

    // Memetakan hasil `MediaLibrary.Sync.list({jenis:"youtube"})` (item
    // skema `MediaLibraryCode.gs`: id/jenis/sumber/nama/channel/
    // keterangan/kategori/link/kidungRef/gambar/durasiDetik/
    // tanggalAsli/visibility/diuploadOleh/tanggal/updatedAt) ke bentuk
    // `allVideos` yang SAMA PERSIS dipakai renderList()/sortVideos()/
    // filteredVideos() di bawah (semula dibangun parseSheetCsv() dari
    // CSV) -- supaya SEMUA tampilan/logika grid & filter di bawah ini
    // TIDAK PERLU diubah sama sekali. Baris yang link-nya BUKAN video
    // YouTube (mis. kontribusi SoundCloud/Suno/Drive lewat tab "🎬
    // YouTube" Pustaka Media -- di sana "jenis: youtube" sebenarnya
    // berarti "bukan Efek Suara", sumbernya boleh macam-macam) dilewati
    // diam-diam, PERSIS seperti baris CSV lama tanpa link YouTube yang
    // dikenali (lihat `if (!id) return;` di parseSheetCsv()).
    // BARU (book165) -- teks BibleRef 1 baris Pustaka Media (kolom BibleRef; AyatRef lama ikut diterjemahkan)
    // + daftar nomor kitabnya (dipakai filter "Semua BibleRef" per kitab).
    function bibleRefInfo_(item) {
      const MB = window.MediaBibleRef;
      let text = String(item.bibleRef || "").trim();
      if (!text && item.ayatRef && MB) { try { text = MB.fromVerseIds(item.ayatRef).text; } catch (e) { text = ""; } }
      if (!text || !MB) return { text: "", books: [] };
      const books = [];
      MB.parse(text).forEach((r) => { if (r.ok && r.book && books.indexOf(r.book.num) === -1) books.push(r.book.num); });
      return { text: books.length ? MB.normalize(text) : text, books };
    }
    function isSoundCloudItem_(item) {
      const link = String(item.link || "").trim();
      return /soundcloud\.com/i.test(link) || String(item.sumber || "").trim().toLowerCase() === "soundcloud";
    }
    function mapMediaLibraryItemsToVideos_(items) {
      const out = [];
      (items || []).forEach((item) => {
        if (String(item.jenis || "").trim().toLowerCase() === "sound" && !isSoundCloudItem_(item)) return; // book189: efek suara biasa bukan bagian daftar ini
        const id = typeof extractYoutubeId === "function" ? extractYoutubeId(item.link) : null;
        const common = {
          title: item.nama || id || item.link || "",
          channel: item.channel || "",
          url: item.link,
          categories: splitKategoriRaw_(item.kategori),
          durationMinutes: item.durasiDetik ? Number(item.durasiDetik) / 60 : null,
          uploadDate: item.tanggalAsli ? parseUploadDate(item.tanggalAsli) : null,
          // BARU (27 Sep 2026, permintaan operator) -- 3 kolom tambahan
          // dari MediaLibraryCode.gs (sumber/keterangan/kidungRef) ikut
          // dibawa supaya bisa dipakai filter baru (lihat
          // computeDistinctField_()/renderExtraFilters_() di bawah).
          sumber: item.sumber || "",
          keterangan: item.keterangan || "",
          kidungRef: item.kidungRef || "",
          // BARU (book165) -- ID Sheet (urutan "ID Z-A") + BibleRef (filter & label).
          id: item.id == null ? "" : String(item.id),
          bibleRef: "", bibleBooks: [],
        };
        const br = bibleRefInfo_(item);
        common.bibleRef = br.text; common.bibleBooks = br.books;
        if (id) {
          out.push(Object.assign(common, { videoId: id, embedUrl: buildYoutubeEmbedUrl(id) }));
        } else if (isSoundCloudItem_(item)) {
          // BARU (book165) -- baris SoundCloud di Sheet (Sumber=soundcloud) ikut tampil di daftar Studio.
          out.push(Object.assign(common, { kind: "soundcloud", trackUrl: String(item.link).trim(), videoId: "sc:" + (common.id || item.link), embedUrl: "" }));
        }
      });
      return out;
    }

    // DIPERBAIKI (11 Sep 2026, permintaan operator) -- Sheet CSV BAWAAN
    // (DEFAULT_SHEET_URL di atas) sekarang berskema BARU (sama dengan
    // apps-script/MediaLibraryCode.gs, dibaca lewat kolom "Kategori" 1
    // teks dipisah koma & "DurasiDetik" dalam DETIK -- lihat
    // splitKategoriRaw_()/mapMediaLibraryItemsToVideos_() di atas
    // yang dipakai jalur Pustaka Media), BUKAN lagi 6 kolom checkbox
    // terpisah Anak/Remaja/.../Bebas + "Durasi" dalam MENIT seperti Sheet
    // LAMA. Fungsi ini sekarang MENDETEKSI OTOMATIS skema mana yang
    // dipakai baris CSV yang sedang dibaca (cek ada/tidaknya kolom
    // "kategori"), supaya:
    //   - Sheet BARU (DEFAULT_SHEET_URL) terbaca benar kalau operator
    //     mem-"Publish to web" -nya, DAN
    //   - link CADANGAN lama (FALLBACK_SHEET_URL, skema 6-kolom) ATAU
    //     link Sheet lama yang mungkin masih disimpan operator di
    //     perangkatnya (localStorage) TETAP jalan seperti sebelumnya --
    //     tidak ada yang tiba-tiba rusak.
    function parseSheetCsv(text) {
      // PERBAIKAN: parseCSV() (js/csv.js) SUDAH mengembalikan array
      // OBJEK per baris (kunci = nama kolom huruf kecil, mis.
      // rec.title/rec.url/rec.anak) -- bukan array-per-baris mentah
      // seperti asumsi awal. Baris header ditangani otomatis oleh
      // parseCSV() itu sendiri, jadi di sini tinggal dipetakan langsung.
      if (typeof parseCSV !== "function") return [];
      const records = parseCSV(text);
      const out = [];
      records.forEach((rec) => {
        // Skema BARU pakai kolom "Link" (bukan "URL") & "Nama" (bukan
        // "Title") -- tapi kedua nama kolom tetap diterima supaya tidak
        // peduli mana pun yang dipakai di Sheet operator.
        const url = (rec.link || rec.url || "").trim();
        const id = typeof extractYoutubeId === "function" ? extractYoutubeId(url) : null;
        if (!id) return; // baris tanpa link YouTube yang dikenali -- lewati diam-diam

        // Kolom "kategori" (huruf kecil, dari header "Kategori") HANYA
        // ada di skema BARU -- dipakai sebagai penanda skema mana yang
        // sedang dibaca.
        const pakaiSkemaBaru = rec.kategori !== undefined;
        const categories = pakaiSkemaBaru
          ? splitKategoriRaw_(rec.kategori)
          // Skema LAMA (6 kolom checkbox terpisah) -- diubah jadi daftar
          // label yang sama seperti dulu (Anak/Remaja/.../Bebas) supaya
          // tombol filter otomatis tetap kebentuk untuk video lama ini.
          : CATS.filter((cc) => truthy(rec[cc.key] || rec[cc.label.toLowerCase()])).map((cc) => cc.label);

        out.push({
          title: (rec.nama || rec.title || rec.judul || "").trim() || id,
          channel: (rec.channel || rec["channel name"] || rec.saluran || "").trim(),
          url, videoId: id,
          embedUrl: buildYoutubeEmbedUrl(id),
          categories,
          // BARU (4 Sep 2026, disesuaikan 11 Sep 2026 utk skema baru) --
          // skema baru simpan "DurasiDetik" dalam DETIK (kolom
          // "durasidetik" huruf kecil), skema lama pakai "Durasi" dalam
          // MENIT -- lihat parseDurationToMinutes()/komentar di atas.
          durationMinutes: pakaiSkemaBaru
            ? (rec.durasidetik ? Number(rec.durasidetik) / 60 : null)
            : parseDurationToMinutes(rec.durasi || rec.menit || rec.duration || rec["durasi (menit)"]),
          // Skema baru pakai "TanggalAsli" (kolom "tanggalasli"), skema
          // lama pakai "Tanggal"/"Upload Date" dsb.
          uploadDate: parseUploadDate(rec.tanggalasli || rec.tanggal || rec.upload || rec["upload date"] || rec.date || rec["tanggal upload"]),
          // BARU (27 Sep 2026) -- sama seperti mapMediaLibraryItemsToVideos_()
          // di atas, hanya tersedia kalau Sheet skema baru punya kolomnya.
          sumber: (rec.sumber || "").trim(),
          keterangan: (rec.keterangan || "").trim(),
          kidungRef: (rec.kidungref || "").trim(),
        });
      });
      return out; // urutan APA ADANYA seperti baris di Sheet (atas -> bawah)
    }

    // BARU (4 Sep 2026, permintaan operator) -- cari judul & urutkan
    // daftar. `activeSort` disimpan juga ke localStorage (mirip pola
    // SHEET_KEY di atas) supaya pilihan operator tidak balik ke bawaan
    // tiap buka Studio lagi. Bawaan "terbaru": video yang BARU
    // ditambahkan operator ke Sheet (baris PALING BAWAH di Sheet, cara
    // wajar menambah baris baru) tampil PALING ATAS di daftar -- cukup
    // membalik urutan baris Sheet apa adanya, tidak perlu kolom
    // tambahan apa pun supaya bekerja.
    const SORT_KEY = "bible_app_yt_playlist_sort_v1";
    let activeSort = localStorage.getItem(SORT_KEY) || "terbaru";
    let searchQuery = "";
    // BARU (27 Sep 2026, permintaan operator: filter lebih mudah dari
    // Sumber/Channel/Keterangan/KidungRef) -- "" berarti tidak difilter
    // berdasarkan kolom itu, sama polanya dengan activeFilter (kategori).
    let activeSumber = "";
    let activeChannel = "";
    let activeKeterangan = "";
    let activeKidungRef = "";
    let activeBibleRef = ""; // BARU (book165): "" | "__any" | "__none" | "b:<nomor kitab>"

    function sortVideos(list) {
      const arr = list.slice();
      const byTitle = (a, b) => (a.title || "").localeCompare((b.title || ""), "id", { sensitivity: "base" });
      const byChannel = (a, b) => (a.channel || "").localeCompare((b.channel || ""), "id", { sensitivity: "base" });
      switch (activeSort) {
        case "judul_az": arr.sort(byTitle); break;
        case "judul_za": arr.sort((a, b) => byTitle(b, a)); break;
        case "channel_az": arr.sort(byChannel); break;
        case "channel_za": arr.sort((a, b) => byChannel(b, a)); break;
        // Video tanpa kolom Durasi (null) SELALU ditaruh paling bawah,
        // apa pun arah urutannya (dianggap "data tidak diketahui", bukan
        // "0 menit" -- supaya tidak melompat ke atas kalau diurutkan
        // dari yang terpendek).
        case "durasi_desc": arr.sort((a, b) => (b.durationMinutes ?? -1) - (a.durationMinutes ?? -1)); break;
        case "durasi_asc": arr.sort((a, b) => (a.durationMinutes ?? Infinity) - (b.durationMinutes ?? Infinity)); break;
        // Sama halnya untuk tanggal upload yang belum diisi.
        case "tanggal_desc": arr.sort((a, b) => (b.uploadDate ? b.uploadDate.getTime() : -Infinity) - (a.uploadDate ? a.uploadDate.getTime() : -Infinity)); break;
        case "tanggal_asc": arr.sort((a, b) => (a.uploadDate ? a.uploadDate.getTime() : Infinity) - (b.uploadDate ? b.uploadDate.getTime() : Infinity)); break;
        // BARU (book165, permintaan operator: "tampil ID Z-A, ID paling baru dimasukkan muncul pertama")
        case "id_az": arr.sort(cmpVideoId_); break;
        case "terbaru":
        default:
          // ID terbesar (= paling baru dimasukkan ke Sheet) PALING ATAS. Kalau ada baris tanpa ID
          // (skema CSV lama), jatuh balik ke perilaku lama: baris paling bawah di atas.
          if (arr.length && arr.every((v) => v.id)) arr.sort((a, b) => cmpVideoId_(b, a));
          else arr.reverse();
          break;
      }
      return arr;
    }
    // ID angka (mis. 1789123527716) dibandingkan sebagai ANGKA (panjang dulu, lalu isi) -- tidak salah
    // urut walau panjangnya beda; ID bukan angka dibandingkan sebagai teks natural.
    function cmpVideoId_(a, b) {
      const x = String(a.id || ""), y = String(b.id || "");
      if (/^\d+$/.test(x) && /^\d+$/.test(y)) {
        if (x.length !== y.length) return x.length - y.length;
        return x < y ? -1 : x > y ? 1 : 0;
      }
      return x.localeCompare(y, "id", { numeric: true });
    }

    // BARU (27 Sep 2026) -- dipakai filteredVideos() di bawah & juga
    // renderExtraFilters_() untuk membangun pilihan dropdown; 1 fungsi
    // generik supaya Sumber/Channel/Keterangan/KidungRef sama-sama
    // dicocokkan case-insensitive tanpa 4x salinan kode yang mirip.
    // DIPERBARUI (28 Sep 2026) -- khusus kolom kidungRef, 1 video boleh
    // berisi BEBERAPA kode ("K130, S5") dan boleh ditulis kode singkat
    // (K/S/KA) ATAU format lama "Kidung|130" -- dicocokkan per TOKEN lewat
    // window.KidungRef (js/kidung-ref.js), bukan seluruh isi kolom.
    // BARU (28 Sep 2026) -- pencarian ketik. Cocok bila kata ada di judul /
    // channel / sumber / keterangan, ATAU kode kidung yang diketik (k130,
    // "s 12", t5, y7, a3, ka5, "kidung 130") sama persis dengan salah satu
    // kode di kolom KidungRef video itu.
    function ytNormSearch_(x) {
      return String(x == null ? "" : x).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\s+/g, " ").trim();
    }
    function matchesQuery_(v, q) {
      if (!q) return true;
      // book189 -- pencarian toleran: huruf besar/kecil, aksen & spasi ganda diabaikan; ikut mencocokkan kategori
      // dan link SoundCloud (supaya baris SoundCloud mudah ditemukan lewat namanya / potongan linknya).
      const nq = ytNormSearch_(q);
      const rawText = [v.title, v.channel, v.sumber, v.keterangan, v.bibleRef, (v.categories || []).join(" "), v.kind === "soundcloud" ? "soundcloud " + (v.trackUrl || "") : ""].join("\n");
      const text = rawText.toLowerCase();
      if (text.includes(q) || (nq && ytNormSearch_(rawText).includes(nq))) return true;
      if (window.KidungRef && v.kidungRef) {
        const qt = window.KidungRef.parseToken(q);
        if (qt && qt.kind === "kidung") return window.KidungRef.parse(v.kidungRef).some((t) => t.key === qt.key);
      }
      return false;
    }

    function fieldEq_(video, field, value) {
      if (field === "bibleRef") {
        const bb = video.bibleBooks || [];
        if (value === "__any") return bb.length > 0;
        if (value === "__none") return bb.length === 0;
        return bb.indexOf(Number(String(value).replace(/^b:/, ""))) !== -1;
      }
      if (field === "kidungRef" && window.KidungRef) {
        return window.KidungRef.parse(video[field]).some((t) => t.key === value);
      }
      return String(video[field] || "").trim().toLowerCase() === value;
    }

    function filteredVideos() {
      let list = activeFilter === "all"
        ? allVideos
        : allVideos.filter((v) => (v.categories || []).some((c) => c.trim().toLowerCase() === activeFilter));
      if (activeSumber) list = list.filter((v) => fieldEq_(v, "sumber", activeSumber));
      if (activeChannel) list = list.filter((v) => fieldEq_(v, "channel", activeChannel));
      if (activeKeterangan) list = list.filter((v) => fieldEq_(v, "keterangan", activeKeterangan));
      if (activeKidungRef) list = list.filter((v) => fieldEq_(v, "kidungRef", activeKidungRef));
      if (activeBibleRef) list = list.filter((v) => fieldEq_(v, "bibleRef", activeBibleRef));
      const q = searchQuery.trim().toLowerCase();
      // PERBAIKAN (4 Sep 2026 v2, permintaan operator) -- pencarian
      // SEKARANG ikut mencocokkan NAMA CHANNEL juga, tidak cuma judul
      // video (mis. ketik "TS Media" langsung ketemu semua videonya,
      // walau kata itu tidak ada di judul manapun).
      if (q) list = list.filter((v) => matchesQuery_(v, q));
      return sortVideos(list);
    }

    // BARU (11 Sep 2026, permintaan operator) -- kumpulkan SEMUA
    // kategori yang benar-benar dipakai video yang termuat sekarang
    // (huruf kecil = kunci filter/pembanding, versi apa adanya = label
    // tombol yang ditampilkan -- diambil dari kemunculan PERTAMA supaya
    // "Anak"/"anak" campur tidak jadi 2 tombol beda). Dipanggil ulang
    // tiap kali allVideos berubah (lihat renderFilters() di bawah &
    // pemanggilnya di loadFromMediaLibrary()/loadSheet()).
    // BARU (27 Sep 2026, permintaan operator: "jumlah untuk youtube yang
    // ada di setiap kategori") -- video yang dihitung mengikuti filter
    // Sumber/Channel/Keterangan/KidungRef/pencarian yang sedang AKTIF
    // (supaya angkanya selalu benar sesuai tampilan saat itu), TAPI
    // TIDAK ikut filter kategori itu sendiri -- supaya semua tombol
    // kategori tetap menunjukkan jumlah yang benar, bukan cuma yang
    // sedang aktif dapat angka.
    function videosForCategoryCounting_() {
      let list = allVideos;
      if (activeSumber) list = list.filter((v) => fieldEq_(v, "sumber", activeSumber));
      if (activeChannel) list = list.filter((v) => fieldEq_(v, "channel", activeChannel));
      if (activeKeterangan) list = list.filter((v) => fieldEq_(v, "keterangan", activeKeterangan));
      if (activeKidungRef) list = list.filter((v) => fieldEq_(v, "kidungRef", activeKidungRef));
      if (activeBibleRef) list = list.filter((v) => fieldEq_(v, "bibleRef", activeBibleRef));
      const q = searchQuery.trim().toLowerCase();
      if (q) list = list.filter((v) => matchesQuery_(v, q));
      return list;
    }

    function computeKnownCategories_() {
      const seen = new Map(); // key -> { label, count }
      videosForCategoryCounting_().forEach((v) => {
        (v.categories || []).forEach((raw) => {
          const label = String(raw || "").trim();
          if (!label) return;
          const key = label.toLowerCase();
          if (!seen.has(key)) seen.set(key, { label, count: 0 });
          seen.get(key).count++;
        });
      });
      return Array.from(seen.entries())
        .map(([key, v]) => ({ key, label: v.label, count: v.count }))
        .sort((a, b) => a.label.localeCompare(b.label, "id", { sensitivity: "base" }));
    }

    // BARU (27 Sep 2026) -- kumpulkan nilai UNIK utk 1 kolom (dipakai isi
    // dropdown filter Sumber/Channel/Keterangan/KidungRef di bawah), versi
    // "apa adanya" (huruf besar/kecil asli) diambil dari kemunculan
    // PERTAMA supaya "BEBAS"/"bebas" campur tidak jadi 2 pilihan beda.
    function computeDistinctField_(field) {
      if (field === "bibleRef") {
        // BARU (book165) -- "Ada BibleRef", "Tanpa BibleRef", lalu 1 pilihan per KITAB (urut Kejadian -> Wahyu).
        const present = new Set();
        allVideos.forEach((v) => (v.bibleBooks || []).forEach((n) => present.add(n)));
        const opts = [{ key: "__any", label: "📖 Ada BibleRef" }, { key: "__none", label: "Tanpa BibleRef" }];
        (typeof BOOKS !== "undefined" ? BOOKS : []).forEach((b) => { if (present.has(b.num)) opts.push({ key: "b:" + b.num, label: b.name }); });
        return opts;
      }
      const seen = new Map();
      const perToken = field === "kidungRef" && window.KidungRef; // 28 Sep 2026 -- 1 pilihan per kode (K130, S5, ...), bukan per isi kolom utuh
      allVideos.forEach((v) => {
        if (perToken) {
          window.KidungRef.parse(v[field]).forEach((t) => { if (!seen.has(t.key)) seen.set(t.key, t.label); });
          return;
        }
        const label = String(v[field] || "").trim();
        if (!label) return;
        const key = label.toLowerCase();
        if (!seen.has(key)) seen.set(key, label);
      });
      return Array.from(seen.entries())
        .map(([key, label]) => ({ key, label }))
        .sort((a, b) => a.label.localeCompare(b.label, "id", { sensitivity: "base", numeric: perToken }));
    }

    // DIPERBARUI (11 Sep 2026, permintaan operator: "kategori yang saya
    // ubah di Sheet supaya ikut muncul sebagai tombol di Studio") --
    // dulu tombol filter 100% statis dari HTML (6 tombol tetap:
    // Anak/Remaja/Pemuda/SPR/Injil/Bebas). Sekarang, selain tombol
    // "Semua" yang tetap ada, SEMUA tombol lain DIBANGUN ULANG tiap
    // renderFilters() dipanggil, mengikuti computeKnownCategories_() di
    // atas -- jadi kategori apa pun yang operator ketik/ubah di kolom
    // Kategori Sheet langsung dapat tombolnya sendiri begitu video
    // termuat, TANPA perlu ubah kode/HTML lagi.
    function renderFilters() {
      renderExtraFilters_(); // BARU (27 Sep 2026) -- dropdown Sumber/Channel/Keterangan/KidungRef ikut disegarkan tiap kali renderFilters() dipanggil (video baru dimuat, dst.)
      if (!filterWrap) return;
      filterWrap.querySelectorAll("[data-filter]:not([data-filter='all'])").forEach((btn) => btn.remove());
      // BARU (27 Sep 2026, permintaan operator) -- tombol "Semua" ikut
      // dikasih jumlah TOTAL video (mengikuti filter lain yang aktif,
      // lihat videosForCategoryCounting_()), sama seperti tiap tombol
      // kategori di bawah.
      const allBtn = filterWrap.querySelector("[data-filter='all']");
      if (allBtn) allBtn.textContent = `Semua (${videosForCategoryCounting_().length})`;
      computeKnownCategories_().forEach((c) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "chip-btn small";
        btn.dataset.filter = c.key;
        btn.textContent = `${c.label} (${c.count})`;
        btn.addEventListener("click", () => {
          activeFilter = c.key;
          renderFilters();
          renderList();
        });
        filterWrap.appendChild(btn);
      });
      filterWrap.querySelectorAll("[data-filter]").forEach((btn) => {
        btn.classList.toggle("active", btn.dataset.filter === activeFilter);
      });
    }

    // BARU (27 Sep 2026, permintaan operator: "filter yang lebih mudah,
    // dari sumber, keterangan, channel, kategori, kidungref") -- 4
    // dropdown tambahan, isinya dibangun OTOMATIS dari data yang termuat
    // (mirip computeKnownCategories_() di atas), jadi tidak perlu ubah
    // kode lagi kalau operator menambah nilai baru di Sheet/Pustaka
    // Media. Elemen HTML-nya OPSIONAL (index.html versi lama tanpa baris
    // filter ini tetap jalan seperti biasa -- semua `el(...)` di bawah
    // aman kalau null).
    const extraFilterEls_ = {
      sumber: el("psYtPlaylistFilterSumber"),
      channel: el("psYtPlaylistFilterChannel"),
      keterangan: el("psYtPlaylistFilterKeterangan"),
      kidungRef: el("psYtPlaylistFilterKidungRef"),
      bibleRef: el("psYtPlaylistFilterBibleRef"), // BARU (book165)
    };
    const extraFilterState_ = {
      sumber: () => activeSumber, channel: () => activeChannel,
      keterangan: () => activeKeterangan, kidungRef: () => activeKidungRef, bibleRef: () => activeBibleRef,
    };
    const extraFilterSetters_ = {
      sumber: (v) => { activeSumber = v; }, channel: (v) => { activeChannel = v; },
      keterangan: (v) => { activeKeterangan = v; }, kidungRef: (v) => { activeKidungRef = v; }, bibleRef: (v) => { activeBibleRef = v; },
    };
    function renderExtraFilters_() {
      Object.keys(extraFilterEls_).forEach((field) => {
        const sel = extraFilterEls_[field];
        if (!sel) return;
        const current = extraFilterState_[field]();
        const opts = computeDistinctField_(field);
        sel.innerHTML = `<option value="">Semua ${field === "kidungRef" ? "KidungRef" : (field === "bibleRef" ? "BibleRef" : field)}</option>` +
          opts.map((o) => `<option value="${escapeHtml(o.key)}">${escapeHtml(o.label)} (${allVideos.filter((v) => fieldEq_(v, field, o.key)).length})</option>`).join("");
        sel.value = current;
      });
    }
    Object.keys(extraFilterEls_).forEach((field) => {
      const sel = extraFilterEls_[field];
      if (!sel) return;
      sel.addEventListener("change", () => {
        extraFilterSetters_[field](sel.value);
        renderFilters();
        renderList();
      });
    });
    const extraFilterClearBtn_ = el("psYtPlaylistFilterClear");
    if (extraFilterClearBtn_) extraFilterClearBtn_.addEventListener("click", () => {
      activeSumber = ""; activeChannel = ""; activeKeterangan = ""; activeKidungRef = ""; activeBibleRef = ""; activeFilter = "all";
      const searchInputEl_ = el("psYtPlaylistSearch");
      if (searchInputEl_) { searchInputEl_.value = ""; searchQuery = ""; }
      renderExtraFilters_();
      renderFilters();
      renderList();
    });

    // ------------------------------------------------------------------
    // BARU (17 Okt 2026, book171, permintaan operator) -- toolbar ringkas + mode kotak-kotak:
    //  * "🎛 Filter" membuka/menutup bagian Filter tambahan + Urutkan (tertutup = kategori cuma 1 baris).
    //  * ☰ = mode daftar (seperti dulu, tapi tidak lagi dibatasi tinggi 340px -> daftar memenuhi layar);
    //    ▦ = mode kotak-kotak: HANYA thumbnail, ukuran diatur slider (kecil -> besar). Klik gambar =
    //    ▶️ Tampilkan ke Layar 2; arahkan kursor ke gambar -> muncul tombol Tampilkan/Pratinjau/Latar/Kumpulan.
    //  * Pilihan (buka/tutup, mode, ukuran) diingat di perangkat. Pemuatan bertahap 50 + thumbnail offline
    //    (js/yt-thumb-cache.js) TIDAK diubah: kotak memakai <img> yang sama.
    // Semua elemen OPSIONAL -- index.html lama tanpa toolbar ini tetap jalan.
    const ytToolbarEl_ = el("psYtToolbar");
    const ytMoreEl_ = el("psYtFilterMore");
    const ytToggleEl_ = el("psYtFilterToggle");
    const ytBadgeEl_ = el("psYtFilterBadge");
    const ytBtnListEl_ = el("psYtViewList");
    const ytBtnGridEl_ = el("psYtViewGrid");
    const ytSizeEl_ = el("psYtGridSize");
    const ytBtnWideEl_ = el("psYtWide");
    const YT_VIEW_KEY_ = "bible_app_yt_view_v1";
    const ytView_ = { mode: "list", size: 140, open: false, wide: 0 }; // book188: wide 0/1/2 (1 kolom -> 2 kolom -> 3 kolom)
    try {
      const sv = JSON.parse(localStorage.getItem(YT_VIEW_KEY_) || "null");
      if (sv && typeof sv === "object") {
        if (sv.mode === "grid" || sv.mode === "list") ytView_.mode = sv.mode;
        if (Number.isFinite(sv.size)) ytView_.size = Math.min(480, Math.max(64, sv.size));
        ytView_.open = !!sv.open;
        ytView_.wide = sv.wide === true ? 1 : (sv.wide === 1 || sv.wide === 2 ? sv.wide : 0); // true lama (book172) = 1
      }
    } catch (e) { /* abaikan: pakai bawaan */ }
    function applyYtView_() {
      const grid = ytView_.mode === "grid";
      if (ytToolbarEl_) ytToolbarEl_.classList.toggle("open", ytView_.open);
      if (ytMoreEl_) ytMoreEl_.hidden = !ytView_.open;
      if (ytToggleEl_) ytToggleEl_.setAttribute("aria-expanded", ytView_.open ? "true" : "false");
      if (ytBtnListEl_) { ytBtnListEl_.classList.toggle("active", !grid); ytBtnListEl_.setAttribute("aria-pressed", String(!grid)); }
      if (ytBtnGridEl_) { ytBtnGridEl_.classList.toggle("active", grid); ytBtnGridEl_.setAttribute("aria-pressed", String(grid)); }
      if (ytSizeEl_) { ytSizeEl_.hidden = !grid; ytSizeEl_.value = String(ytView_.size); }
      listWrap.classList.toggle("ps-yt-grid", grid);
      listWrap.classList.toggle("ps-yt-grid-titles", grid && ytView_.size >= 150); // kotak besar: judul ikut tampil di bawah gambar
      listWrap.classList.toggle("ps-yt-grid-icons", grid && ytView_.size < 200);   // kotak kecil: tombol hanya ikon
      listWrap.style.setProperty("--yt-card", ytView_.size + "px");
      // book172: ↔ = kolom tengah + kanan menyatu (kolom kiri tetap). Hanya berlaku saat tab ▶️ YouTube aktif (lihat css .ps-yt-wide).
      const studioEl_ = el("presentStudio");
      // book188: tombol ↔ kini 3 tingkat -- 0 = 1 kolom (tengah saja), 1 = 2 kolom (tengah + kanan menyatu),
      // 2 = 3 kolom (kiri + tengah + kanan menyatu semua). Tekan lagi dari 3 kolom = balik ke 1 kolom.
      if (studioEl_) {
        studioEl_.classList.toggle("ps-yt-wide", ytView_.wide >= 1);
        studioEl_.classList.toggle("ps-yt-wide3", ytView_.wide >= 2);
      }
      if (ytBtnWideEl_) {
        const lv_ = ytView_.wide;
        ytBtnWideEl_.classList.toggle("active", lv_ >= 1);
        ytBtnWideEl_.setAttribute("aria-pressed", String(lv_ >= 1));
        ytBtnWideEl_.textContent = "↔" + (lv_ + 1);
        ytBtnWideEl_.title = "Lebarkan daftar (sekarang " + (lv_ + 1) + " kolom). Tekan = " + (lv_ === 0 ? "2 kolom: tengah + kanan menyatu" : lv_ === 1 ? "3 kolom: kiri + tengah + kanan menyatu" : "kembali ke 1 kolom") + ".";
      }
    }
    function saveYtView_() { try { localStorage.setItem(YT_VIEW_KEY_, JSON.stringify(ytView_)); } catch (e) { /* penuh: abaikan */ } }
    function updateYtFilterBadge_() {
      if (!ytBadgeEl_) return;
      const n = [activeSumber, activeChannel, activeKeterangan, activeKidungRef, activeBibleRef].filter(Boolean).length + (activeSort && activeSort !== "terbaru" ? 1 : 0);
      ytBadgeEl_.textContent = String(n);
      ytBadgeEl_.hidden = n === 0; // lencana angka = ada filter tambahan/urutan yang aktif walau bagian ini tertutup
    }
    if (ytToggleEl_) ytToggleEl_.addEventListener("click", () => { ytView_.open = !ytView_.open; applyYtView_(); saveYtView_(); });
    if (ytBtnListEl_) ytBtnListEl_.addEventListener("click", () => { ytView_.mode = "list"; applyYtView_(); saveYtView_(); });
    if (ytBtnGridEl_) ytBtnGridEl_.addEventListener("click", () => { ytView_.mode = "grid"; applyYtView_(); saveYtView_(); });
    if (ytBtnWideEl_) ytBtnWideEl_.addEventListener("click", () => { ytView_.wide = (ytView_.wide + 1) % 3; applyYtView_(); saveYtView_(); });
    if (ytSizeEl_) ytSizeEl_.addEventListener("input", () => { ytView_.size = Number(ytSizeEl_.value) || 140; applyYtView_(); });
    if (ytSizeEl_) ytSizeEl_.addEventListener("change", saveYtView_);
    // mode kotak: klik gambar (atau bagian kotak di luar tombol) = ▶️ Tampilkan
    listWrap.addEventListener("click", (e) => {
      if (!listWrap.classList.contains("ps-yt-grid")) return;
      if (e.target.closest(".ps-file-actions, button, a, input")) return;
      const row = e.target.closest(".ps-yt-playlist-row");
      const showBtn = row && row.querySelector('[data-act="show"]');
      if (showBtn) showBtn.click();
    });
    applyYtView_();
    updateYtFilterBadge_();

    // BARU (book200, permintaan operator) -- PINTASAN KOLOM PANEL YOUTUBE: ganti 1 -> 2 -> 3 -> 1 kolom (sama dengan tombol ↔ di toolbar YouTube),
    // atau langsung ke 1 / 2 / 3 kolom. Ikut membuka tab ▶️ YouTube kalau belum aktif (tingkat lebar hanya terlihat di tab itu).
    // SHORTCUT: Alt+Shift+Y = ganti kolom 1→2→3→1 · Alt+Shift+1 / 2 / 3 = langsung 1 / 2 / 3 kolom panel YouTube.
    // SHORTCUT-GANTI: ubah teks kombinasi (parameter ke-4 tiap baris) di daftar di bawah, atau lewat ⚙️ di Studio.
    window.__psYtCols = {
      get: () => ytView_.wide + 1,
      set: (n) => { ytView_.wide = Math.max(0, Math.min(2, (Number(n) || 1) - 1)); applyYtView_(); saveYtView_(); },
      cycle: () => { ytView_.wide = (ytView_.wide + 1) % 3; applyYtView_(); saveYtView_(); },
    };
    if (window.PSShortcuts) {
      const showYtTab_ = () => { const tb = document.querySelector('[data-ps-mid-tab="youtube"]'); if (tb && !tb.classList.contains("active")) tb.click(); };
      [
        ["yt-cols-cycle", "Panel YouTube: ganti kolom 1 → 2 → 3 → 1", "alt+shift+y", () => window.__psYtCols.cycle()],
        ["yt-cols-1", "Panel YouTube: langsung 1 kolom", "alt+shift+1", () => window.__psYtCols.set(1)],
        ["yt-cols-2", "Panel YouTube: langsung 2 kolom (tengah + kanan menyatu)", "alt+shift+2", () => window.__psYtCols.set(2)],
        ["yt-cols-3", "Panel YouTube: langsung 3 kolom (kiri + tengah + kanan menyatu)", "alt+shift+3", () => window.__psYtCols.set(3)],
      ].forEach(([id, label, def, fn]) => window.PSShortcuts.registerAction({ id, group: "Panel YouTube", label, def, run: () => { showYtTab_(); fn(); } }));
    }

    // BARU (28 Sep 2026) -- daftar ditampilkan BERTAHAP (60 per halaman) supaya
    // ratusan video tidak dirender sekaligus; tombol "Tampilkan lagi" menambah
    // baris tanpa menggambar ulang / melompatkan scroll. Ganti filter atau
    // ketikan pencarian -> mulai dari 60 pertama lagi.
    // DIUBAH (16 Okt 2026, permintaan operator: "tampilkan 50 dulu, sisanya bertahap + info
    // 20 dari 500 sedang dimuat") -- 50 pertama langsung tampil, sisanya DITAMBAH OTOMATIS per
    // 50 video tiap ~40 ms (tanpa perlu menekan tombol), dengan baris info progres di bawah daftar.
    const YT_PAGE_SIZE_ = 50;
    let ytRenderLimit_ = YT_PAGE_SIZE_;
    let ytRenderSig_ = "";
    let ytAutoTimer_ = null;
    // book175 -- tombol "📋 Salin Link" (dipakai baris YouTube; baris SoundCloud punya versinya sendiri di buildScRow_).
    function addCopyLinkBtn_(row, url, opts) {
      const box = row.querySelector(".ps-file-actions");
      if (!box || !url) return;
      const b = document.createElement("button");
      b.type = "button"; b.className = "chip-btn small"; b.dataset.act = "copylink";
      b.title = "Salin link video ini ke clipboard"; b.textContent = "📋 Salin Link";
      b.addEventListener("click", async (e) => {
        e.stopPropagation();
        let ok = false;
        try { await navigator.clipboard.writeText(url); ok = true; }
        catch (err) { try { window.prompt("Salin link ini (Ctrl+C):", url); ok = true; } catch (e2) { /* abaikan */ } }
        b.textContent = ok ? "✅ Tersalin" : "⚠️ Gagal";
        setTimeout(() => { b.textContent = "📋 Salin Link"; }, 1400);
      });
      box.appendChild(b);
      if (opts && opts.attach) {
        const ab = document.createElement("button");
        ab.type = "button"; ab.className = "chip-btn small"; ab.dataset.act = "attach";
        ab.title = "Jadikan video ini Audio Latar item Kumpulan yang sedang dipilih (klik dulu itemnya di kolom kiri)";
        ab.textContent = "📌 Pasang ke Item";
        ab.addEventListener("click", (e) => {
          e.stopPropagation();
          if (attachBgToActiveItem_("yt", opts.attach.url, opts.attach.title)) { ab.textContent = "✅ Terpasang"; setTimeout(() => { ab.textContent = "📌 Pasang ke Item"; }, 1400); }
        });
        box.appendChild(ab);
      }
    }
    // BARU (book165) -- label "📖 Markus 12:30-31" di bawah judul (BibleRef dari Sheet).
    function appendBibleRefLabel_(row, v) {
      if (!v.bibleRef) return;
      const info = row.querySelector(".ps-yt-playlist-info");
      if (!info) return;
      const sp = document.createElement("span");
      sp.className = "ps-yt-playlist-bibleref";
      sp.textContent = "📖 " + v.bibleRef;
      sp.title = "BibleRef: ayat yang dirujuk media ini";
      info.appendChild(sp);
    }
    // BARU (17 Okt 2026, book172, permintaan operator) -- tooltip thumbnail LENGKAP, urutan tetap seperti header Sheet,
    // label berupa emoji saja: 📝 Nama · 📂 Sumber · 📺 Channel · 💬 Keterangan · 🗂️ Kategori · 📅 Tanggal · 🎵 KidungRef · 📖 BibleRef.
    // Kolom kosong tetap ditulis "–" supaya urutan/baris selalu sama di semua video.
    function ytTooltip_(v) {
      let tgl = "";
      try { if (v.uploadDate && !isNaN(v.uploadDate.getTime())) tgl = v.uploadDate.toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" }); } catch (e) { tgl = ""; }
      const val = (x) => (x && String(x).trim()) || "–";
      return [
        "📝 " + val(v.title),
        "📂 " + val(v.sumber),
        "📺 " + val(v.channel),
        "💬 " + val(v.keterangan),
        "🗂️ " + val((v.categories || []).join(", ")),
        "📅 " + val(tgl),
        "🎵 " + val(v.kidungRef),
        "📖 " + val(v.bibleRef),
      ].join("\n");
    }
    // BARU (book165) -- baris SoundCloud (Sumber=soundcloud di Sheet): ▶️ Tampilkan / 👁️ Pratinjau / ➕ Daftar.
    // (Audio Latar & progress bar detik-mulai tidak tersedia untuk SoundCloud di daftar ini; untuk latar
    //  SoundCloud pakai tab 🔗 Link / tab Kidung.)
    function buildScRow_(v) {
      const row = document.createElement("div");
      row.className = "ps-yt-playlist-row ps-yt-playlist-row-sc";
      row.title = ytTooltip_(v);
      const tagsHtml = (v.categories || []).map((c) => `<span class="ps-yt-playlist-tag">${escapeHtml(c)}</span>`).join("");
      row.innerHTML = `
        <div class="ps-yt-playlist-thumb ps-yt-playlist-thumb-sc" aria-hidden="true">🎧</div>
        <div class="ps-yt-playlist-info">
          <span class="ps-yt-playlist-title">${escapeHtml(v.title)}</span>
          <span class="ps-yt-playlist-channel">☁️ SoundCloud${v.channel ? " · " + escapeHtml(v.channel) : ""}</span>
          ${tagsHtml ? `<span class="ps-yt-playlist-tags">${tagsHtml}</span>` : ""}
        </div>
        <div class="ps-file-actions">
          <button type="button" class="chip-btn small primary" data-act="show">▶️ Tampilkan</button>
          <button type="button" class="chip-btn small" data-act="preview">👁️ Pratinjau</button>
          <button type="button" class="chip-btn small" data-act="bg" title="Putar sebagai AUDIO LATAR (tanpa tampilan pemutar di Layar 2) -- teks kidung/ayat tetap tampil penuh. Kendali Play/Jeda/Stop ada di kotak Audio Latar.">🎧 Latar</button>
          <button type="button" class="chip-btn small" data-act="addcol">➕ Daftar</button>
          <button type="button" class="chip-btn small" data-act="attach" title="Jadikan lagu ini Audio Latar item Kumpulan yang sedang dipilih (klik dulu itemnya di kolom kiri)">📌 Pasang ke Item</button>
          <button type="button" class="chip-btn small" data-act="copylink" title="Salin link SoundCloud ini, lalu tempel di 🎧 Audio Latar item Kidung (sumber 🔗 Link). Atau di dialog itu pilih \"Dari Playlist SoundCloud\".">📋 Salin Link</button>
        </div>`;
      appendBibleRefLabel_(row, v);
      row.querySelector('[data-act="attach"]').addEventListener("click", (e) => {
        const btn = e.currentTarget;
        if (attachBgToActiveItem_("sc", v.trackUrl, v.title || "SoundCloud")) { btn.textContent = "✅ Terpasang"; setTimeout(() => { btn.textContent = "📌 Pasang ke Item"; }, 1400); }
      });
      // book175 -- 📋 Salin Link
      row.querySelector('[data-act="copylink"]').addEventListener("click", async (e) => {
        const btn = e.currentTarget;
        let ok = false;
        try { await navigator.clipboard.writeText(v.trackUrl); ok = true; }
        catch (err) { try { window.prompt("Salin link ini (Ctrl+C):", v.trackUrl); ok = true; } catch (e2) { /* abaikan */ } }
        btn.textContent = ok ? "✅ Tersalin" : "⚠️ Gagal";
        setTimeout(() => { btn.textContent = "📋 Salin Link"; }, 1400);
      });
      // book173 -- 🎧 Latar: SoundCloud jadi suara latar (pemutar disembunyikan di Layar 2), tidak menutupi kidung.
      row.querySelector('[data-act="bg"]').addEventListener("click", () => {
        try {
          loadSharedBgAudio_("sc", v.trackUrl, v.title || "SoundCloud");
          controlSharedBgAudio_("play");
        } catch (e) { alert("Gagal memuat SoundCloud sebagai latar: " + (e && e.message ? e.message : e)); }
      });
      const send = () => { rawPost({ type: "soundcloud", trackUrl: v.trackUrl }); renderStudioPreview({ type: "soundcloud", trackUrl: v.trackUrl, title: v.title }); };
      row.querySelector('[data-act="show"]').addEventListener("click", send);
      row.querySelector('[data-act="preview"]').addEventListener("click", () => stageNext(v.title, v.title, send));
      row.querySelector('[data-act="addcol"]').addEventListener("click", async (e) => {
        const btn = e.currentTarget;
        if (typeof addSoundCloudToCollection !== "function" || typeof promptCollectionName !== "function") return;
        const sel = el("psCollectionSelect");
        const username = typeof currentUser !== "undefined" ? currentUser : null;
        const name = (sel && sel.value && typeof loadCollections === "function" && loadCollections(username)[sel.value])
          ? loadCollections(username)[sel.value].name
          : await promptCollectionName(username);
        if (!name) return;
        const id = addSoundCloudToCollection(username, name, { trackUrl: v.trackUrl, title: v.title });
        if (typeof renderCollectionSelect === "function") renderCollectionSelect();
        btn.textContent = id ? "✅ Ditambahkan" : "⚠️ Gagal";
        setTimeout(() => { btn.textContent = "➕ Daftar"; }, 1200);
      });
      return row;
    }
    function renderList(appendMore) {
      if (ytAutoTimer_) { clearTimeout(ytAutoTimer_); ytAutoTimer_ = null; } // batch lama berhenti kalau daftar digambar ulang
      try { updateYtFilterBadge_(); } catch (e) { /* toolbar belum siap */ }
      const videos = filteredVideos();
      if (!videos.length) {
        listWrap.innerHTML = `<p class="present-saved-empty">${allVideos.length ? "Tidak ada video untuk filter ini." : "Belum ada video dimuat -- tempel link Google Sheet lalu tekan \"🔄 Muat Ulang\"."}</p>`;
        return;
      }
      const sig = [activeFilter, activeSumber, activeChannel, activeKeterangan, activeKidungRef, activeBibleRef, activeSort, searchQuery, videos.length, videos[0].videoId].join("|");
      let startIdx = 0;
      if (appendMore === true && sig === ytRenderSig_) {
        startIdx = listWrap.querySelectorAll(".ps-yt-playlist-row").length;
        const oldMore = listWrap.querySelector(".ps-yt-more-row");
        if (oldMore) oldMore.remove();
      } else {
        if (sig !== ytRenderSig_) { ytRenderSig_ = sig; ytRenderLimit_ = YT_PAGE_SIZE_; }
        listWrap.innerHTML = "";
      }
      const endIdx = Math.min(videos.length, ytRenderLimit_);
      const ytVideos = videos.filter((q) => q.kind !== "soundcloud"); // antrean "Ulang: Semua" hanya YouTube (SoundCloud tidak ikut)
      videos.slice(startIdx, endIdx).forEach((v, k) => {
        if (v.kind === "soundcloud") { listWrap.appendChild(buildScRow_(v)); return; }
        const i = ytVideos.indexOf(v); // indeks di antrean YouTube (dipakai antrean "Ulang: Semua")
        const row = document.createElement("div");
        row.className = "ps-yt-playlist-row";
        row.title = ytTooltip_(v); // book172: tooltip lengkap (📝 nama, 📂 sumber, 📺 channel, 💬 keterangan, 🗂️ kategori, 📅 tanggal, 🎵 KidungRef, 📖 BibleRef)
        const tagsHtml = (v.categories || [])
          .map((c) => `<span class="ps-yt-playlist-tag">${escapeHtml(c)}</span>`).join("");
        row.innerHTML = `
          <img class="ps-yt-playlist-thumb" src="https://i.ytimg.com/vi/${escapeHtml(v.videoId)}/mqdefault.jpg" alt="" loading="lazy" />
          <div class="ps-yt-playlist-info">
            <span class="ps-yt-playlist-title">${escapeHtml(v.title)}</span>
            <span class="ps-yt-playlist-channel">${escapeHtml(v.channel || "")}</span>
            ${tagsHtml ? `<span class="ps-yt-playlist-tags">${tagsHtml}</span>` : ""}
          </div>
          <div class="ps-file-actions">
            <button type="button" class="chip-btn small primary" data-act="show">▶️ Tampilkan</button>
            <button type="button" class="chip-btn small" data-act="preview">👁️ Pratinjau</button>
            <button type="button" class="chip-btn small" data-act="bg" title="Putar video ini sebagai Audio Latar SEKARANG JUGA, tanpa perlu disimpan dulu ke Media Tersimpan">🎧 Latar</button>
            <button type="button" class="chip-btn small" data-act="addcol">➕ Daftar</button>
          </div>`;
        { const yu_ = v.url || ("https://www.youtube.com/watch?v=" + v.videoId); addCopyLinkBtn_(row, yu_, { attach: { url: yu_, title: v.title } }); }
        // BARU (28 Sep 2026, permintaan operator) -- isi kolom KidungRef
        // (K130 / S130 / KA13, boleh banyak dipisah koma) tampil sebagai
        // tombol kecil; ditekan -> membuka kidung itu di tab 🎵 Kidung.
        // Token tanpa K/S/KA (tulisan biasa) tampil sebagai teks abu-abu
        // biasa, tidak bisa ditekan. Lihat js/kidung-ref.js.
        if (window.KidungRef && v.kidungRef) {
          const toks = window.KidungRef.parse(v.kidungRef);
          if (toks.length) {
            const refsWrap = document.createElement("span");
            refsWrap.className = "ps-yt-playlist-refs";
            toks.forEach((t) => {
              if (t.kind === "kidung") {
                const b = document.createElement("button");
                b.type = "button";
                b.className = "ps-yt-ref-chip";
                b.dataset.buku = t.buku;
                b.dataset.no = t.no;
                b.textContent = "🎵 " + t.label;
                b.title = "Buka " + t.buku + " No. " + t.no + " di tab Kidung";
                b.addEventListener("click", () => openKidungFromRef_(t.buku, t.no));
                refsWrap.appendChild(b);
                // BARU (28 Sep 2026) -- 📺 Teks: buka teks kidung + jadikan
                // video INI audio latarnya. Bait per slide & posisi koor
                // diatur di tab Kidung (yang terbuka otomatis).
                const tb = document.createElement("button");
                tb.type = "button";
                tb.className = "ps-yt-ref-show";
                tb.dataset.buku = t.buku;
                tb.dataset.no = t.no;
                tb.textContent = "📺 Teks";
                tb.title = "Buka teks " + t.label + " di tab Kidung DAN pakai video ini sebagai audio latar (lagu tetap jalan sambil bait berpindah)";
                tb.addEventListener("click", () => openKidungFromRef_(t.buku, t.no, { audio: { videoId: v.videoId, title: v.title } }));
                refsWrap.appendChild(tb);
              } else {
                const sp = document.createElement("span");
                sp.className = "ps-yt-ref-text";
                sp.textContent = t.raw;
                refsWrap.appendChild(sp);
              }
            });
            row.querySelector(".ps-yt-playlist-info").appendChild(refsWrap);
          }
        }
        appendBibleRefLabel_(row, v);
        // BARU (4 Sep 2026, permintaan operator) -- progress bar "detik
        // mulai" per video, sama persis mekanismenya dengan kotak tempel-
        // link manual di atas (createYtSeekBar()). Kalau kolom opsional
        // "Durasi" sudah diisi di Sheet, dipakai langsung sebagai batas
        // kanan slider -- kalau belum, dipakai batas sementara (3 hari)
        // supaya rekaman/live streaming sangat panjang tetap bisa digeser
        // jauh (operator juga bisa ketik manual lewat tombol "✏️").
        const seek = createYtSeekBar({ durationSeconds: v.durationMinutes ? v.durationMinutes * 60 : 0 });
        row.appendChild(seek.el);
        // "▶️ Tampilkan" -- SELALU langsung live ke Layar 2 SEKARANG JUGA
        // (dulu lewat stageOrSend(), sehingga di mode dual monitor malah
        // diantre dulu & perlu klik 2x -- laporan operator 4 Sep 2026).
        // Yang mau diantre dulu ("standby"), pakai "👁️ Pratinjau" di bawah.
        row.querySelector('[data-act="show"]').addEventListener("click", () => {
          const embedUrl = buildYoutubeEmbedUrl(v.videoId, seek.getStartSeconds());
          const queue = ytVideos.map((q) => ({ embedUrl: q.embedUrl, title: q.title || "" }));
          rawPost({ type: "youtube", embedUrl, queue, queueIndex: i });
          renderStudioPreview({ type: "youtube", embedUrl });
        });
        row.querySelector('[data-act="preview"]').addEventListener("click", () => {
          const embedUrl = buildYoutubeEmbedUrl(v.videoId, seek.getStartSeconds());
          const queue = ytVideos.map((q) => ({ embedUrl: q.embedUrl, title: q.title || "" }));
          stageNext(v.title, v.title, () => {
            rawPost({ type: "youtube", embedUrl, queue, queueIndex: i });
            renderStudioPreview({ type: "youtube", embedUrl });
          });
        });
        // BARU (27 Sep 2026, permintaan operator: "supaya pilihan lagu
        // yang bisa dijalankan di latar belakang bisa lebih banyak,
        // karena sekarang terbatas") -- sebelumnya Audio Latar cuma bisa
        // diisi dari Media Tersimpan (perlu disimpan dulu satu-satu).
        // Tombol ini langsung memutar video INI (salah satu dari SEMUA
        // video Pustaka Media, bisa ratusan) sebagai latar, tanpa
        // langkah simpan sama sekali -- sama seperti window.playAsYtBackground()
        // yang dipakai dropdown "Pilih dari video yang sudah tersimpan".
        row.querySelector('[data-act="bg"]').addEventListener("click", () => {
          const embedUrl = buildYoutubeEmbedUrl(v.videoId, seek.getStartSeconds());
          if (typeof window.playAsYtBackground === "function") window.playAsYtBackground(embedUrl, v.title);
        });
        row.querySelector('[data-act="addcol"]').addEventListener("click", async (e) => {
          const btn = e.currentTarget;
          if (typeof addMediaItem !== "function" || typeof addMediaToCollection !== "function") return;
          const sel = el("psCollectionSelect");
          const username = typeof currentUser !== "undefined" ? currentUser : null;
          const name = (sel && sel.value && typeof loadCollections === "function" && loadCollections(username)[sel.value])
            ? loadCollections(username)[sel.value].name
            : await promptCollectionName(username);
          if (!name) return;
          btn.disabled = true;
          const mediaId = await addMediaItem(username, v.title, [v.embedUrl], v.title, "youtube", [{ title: v.title, durationLabel: "" }]);
          btn.disabled = false;
          if (!mediaId) { alert("Gagal menyimpan (penyimpanan perangkat penuh?)."); return; }
          addMediaToCollection(username, name, { id: mediaId, name: v.title }, 0);
          if (typeof renderMediaList === "function") renderMediaList();
          if (typeof renderCollectionSelect === "function") renderCollectionSelect();
          btn.textContent = "✅ Ditambahkan";
          setTimeout(() => { btn.textContent = "➕ Daftar"; }, 1200);
        });
        listWrap.appendChild(row);
      });
      if (videos.length > endIdx) {
        const more = document.createElement("div");
        more.className = "ps-yt-more-row";
        more.textContent = `⏳ ${endIdx.toLocaleString("id-ID")} dari ${videos.length.toLocaleString("id-ID")} video sudah tampil, sisanya sedang dimuat…`;
        listWrap.appendChild(more);
        ytAutoTimer_ = setTimeout(() => {
          ytAutoTimer_ = null;
          ytRenderLimit_ += YT_PAGE_SIZE_;
          renderList(true);
        }, 40);
      }
    }

    // BARU (28 Agu 2026) -- link CADANGAN ("Publish to web" -> CSV,
    // beda bentuk dari DEFAULT_SHEET_URL di atas yang pakai
    // "/export?format=csv") -- dicoba OTOMATIS kalau link UTAMA (yang
    // dipakai operator, tersimpan di localStorage ATAU DEFAULT_SHEET_URL)
    // gagal dimuat/gagal di-fetch sama sekali. Dua bentuk link Google
    // Sheet ini biasanya menunjuk ke data yang SAMA (Sheet operator
    // sendiri, cuma diterbitkan lewat 2 cara berbeda) -- kalau salah
    // satu bentuknya diblokir/gagal (mis. gara-gara sesi Google sedang
    // bermasalah, redirect internal Google yang gagal di-fetch dari
    // browser tertentu, dst), yang satunya sering kali TETAP jalan.
    const FALLBACK_SHEET_URL = "https://docs.google.com/spreadsheets/d/e/2PACX-1vSFnIaLTF5o2XVdXT-hivwPT4qTGB1y6VHIKFex4gKHggWIcp0f3JJusnUXvQeHw0pCGVVeMiJUhxYf/pub?output=csv";

    async function fetchAndParse(url) {
      const res = await fetch(url, { cache: "no-store" });
      if (!res.ok) throw new Error("HTTP " + res.status);
      const text = await res.text();
      return parseSheetCsv(text);
    }

    // BARU (11 Sep 2026, langkah 4 STATUS-PUSTAKA-MEDIA.md) -- sumber
    // data UTAMA sekarang Pustaka Media (`MediaLibraryCode.gs`, lewat
    // `js/media-library.js`), MENGGANTIKAN Sheet CSV publik lama
    // (bagian 13b RENCANA-...md: "ganti sumber data YouTube dari CSV
    // lama ke MediaLibrary"). `media_list` SUDAH terurut TERBARU DULU
    // (diurutkan mundur berdasarkan `id`, lihat komentar `mlJsonOut_`/
    // sort di `MediaLibraryCode.gs`) -- kebalikan dari baris Sheet CSV
    // lama (paling lama di atas, baris baru ditambah di BAWAH). Supaya
    // sortVideos() ("terbaru": arr.reverse()) & seluruh logika sort/
    // filter di bawah TIDAK PERLU disentuh, hasilnya di-.reverse() dulu
    // di sini supaya urutan `allVideos` tetap "lama -> baru" PERSIS
    // seperti kontrak lama dari parseSheetCsv().
    async function loadFromMediaLibrary(force) {
      // book223 (permintaan operator: "tidak perlu download data terus menerus jika sudah pernah") -- kalau daftar tersimpan di perangkat
      // MASIH SEGAR (< 10 menit), langsung dipakai TANPA mengunduh ulang seluruh daftar. Tombol "muat ulang" (force) tetap selalu mengunduh.
      // Hanya berlaku di perangkat yang memang menyimpan daftar (komputer; HP lihat CONFIG.MEDIA_LIBRARY_OFFLINE_LIST di js/config.js).
      if (!force) {
        try {
          const c0 = await MediaLibrary.Sync.cachedList({});
          const age = c0 && c0.savedAt ? Date.now() - c0.savedAt : Infinity;
          if (c0 && c0.items && c0.items.length && age < 10 * 60 * 1000) {
            allVideos = mapMediaLibraryItemsToVideos_(c0.items).reverse();
            renderFilters();
            renderList();
            if (statusEl) statusEl.textContent = `📂 ${allVideos.length} video dari daftar tersimpan (${Math.max(1, Math.round(age / 60000))} menit lalu) — masih segar, tidak diunduh ulang. Tekan tombol muat ulang untuk memaksa unduh.`;
            return;
          }
        } catch (e) { /* cache bermasalah -> lanjut unduh seperti biasa */ }
      }
      // BARU (2 Okt 2026, permintaan operator -- daftar sudah 800+ baris, nanti
      // 2000): jaringan langsung dimulai, DI SAMPING itu daftar TERSIMPAN dari
      // kunjungan online terakhir dibaca & ditampilkan LANGSUNG kalau jaringan
      // belum menjawab. Kalau jaringan gagal/offline, daftar tersimpan tetap
      // dipakai (video memang tidak bisa diputar tanpa internet, tapi daftarnya
      // tetap ada). Pembacaan cache dibatasi waktu (lihat Sync.cachedList), jadi
      // tidak pernah menahan pemuatan dari jaringan.
      const fmtSaved = (t) => { try { return new Date(t).toLocaleString("id-ID", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }); } catch (e) { return ""; } };
      let netDone = false;
      // book189 -- dulu hanya jenis "youtube", sehingga baris SoundCloud yang tersimpan sebagai jenis "sound"
      // (Efek Suara/Audio) TIDAK PERNAH ikut termuat -> dicari persis nama pun tidak ketemu. Sekarang ambil
      // semua jenis; baris "sound" yang BUKAN SoundCloud dibuang di mapMediaLibraryItemsToVideos_().
      const netP = MediaLibrary.Sync.list({});
      netP.then(() => { netDone = true; }, () => { netDone = true; });
      if (statusEl) statusEl.textContent = "⏳ Memuat dari Pustaka Media…";
      let cached = null;
      try { cached = await MediaLibrary.Sync.cachedList({}); } catch (e) { cached = null; }
      if (!(cached && cached.items && cached.items.length)) { try { cached = await MediaLibrary.Sync.cachedList({ jenis: "youtube" }); } catch (e) { cached = null; } } // daftar tersimpan versi lama (hanya YouTube)
      const hasCache = !!(cached && cached.items && cached.items.length);
      const showCached_ = () => {
        allVideos = mapMediaLibraryItemsToVideos_(cached.items).reverse();
        renderFilters();
        renderList();
      };
      if (hasCache && !netDone && !allVideos.length) {
        showCached_();
        if (statusEl) statusEl.textContent = `📂 ${allVideos.length} video dari daftar tersimpan (${fmtSaved(cached.savedAt)}) — memperbarui dari Pustaka Media…`;
      }
      try {
        const items = await netP;
        allVideos = mapMediaLibraryItemsToVideos_(items).reverse();
        if (statusEl) statusEl.textContent = `✅ ${allVideos.length} video dimuat dari Pustaka Media (terakhir dimuat ${new Date().toLocaleTimeString("id-ID")}).`;
        renderFilters(); // BARU (11 Sep 2026) -- tombol kategori ikut kategori Sheet terbaru
        renderList();
      } catch (err) {
        if (hasCache) {
          if (!allVideos.length) showCached_(); // jaringan gagal CEPAT (offline) -> daftar tersimpan baru ditampilkan di sini
          if (statusEl) statusEl.textContent = `📴 Tidak ada koneksi — menampilkan ${allVideos.length} video dari daftar tersimpan (${fmtSaved(cached.savedAt)}). Daftar bisa dilihat; video bisa diputar setelah online.`;
        } else if (statusEl) {
          statusEl.textContent = "❌ Gagal memuat dari Pustaka Media: " + (err && err.message ? err.message : String(err)) + " (belum ada daftar tersimpan — buka sekali saat online supaya daftarnya tersimpan untuk offline).";
        }
      }
    }

    async function loadSheet(ev) {
      const forceReload_ = !!(ev && ev.type === "click"); // book223: tombol muat ulang = paksa unduh; pemuatan otomatis boleh pakai daftar tersimpan yang masih segar
      // Pustaka Media (MediaLibrary) sudah disetel operator (CONFIG.
      // MEDIA_LIBRARY_APPS_SCRIPT_URL terisi) -- pakai itu, BUKAN CSV
      // lagi. Kotak link Google Sheet CSV di bawah TETAP dibiarkan APA
      // ADANYA di layar (bagian 13c: Sheet lama TIDAK dihapus, operator
      // boleh pindah isinya kapan saja) tapi tidak lagi dipakai untuk
      // memuat daftar -- lihat komentar loadFromMediaLibrary() di atas.
      if (typeof MediaLibrary !== "undefined" && MediaLibrary.Sync && MediaLibrary.Sync.enabled()) {
        return loadFromMediaLibrary(forceReload_);
      }
      // Fallback LAMA (CSV Google Sheet publik) -- HANYA dipakai kalau
      // Pustaka Media belum disetel operator sama sekali, supaya Studio
      // versi lama/belum sempat deploy Apps Script TETAP bisa jalan
      // seperti sebelumnya (tidak ujug-ujug kosong).
      const url = normalizeSheetUrl(urlInput.value);
      if (!url) { if (statusEl) statusEl.textContent = "Tempel dulu link Google Sheet-nya (Publish to web -> CSV)."; return; }
      if (statusEl) statusEl.textContent = "⏳ Memuat…";
      try {
        allVideos = await fetchAndParse(url);
        if (statusEl) statusEl.textContent = `✅ ${allVideos.length} video dimuat (terakhir dimuat ${new Date().toLocaleTimeString("id-ID")}).`;
        renderFilters();
        renderList();
      } catch (e) {
        // Link utama gagal -- coba link cadangan sebelum benar-benar
        // menyerah, TAPI HANYA kalau link utama yang dipakai operator
        // BUKAN link cadangan itu sendiri (supaya tidak mencoba 2x link
        // yang sama persis kalau memang itu yang gagal).
        if (url !== FALLBACK_SHEET_URL) {
          try {
            allVideos = await fetchAndParse(FALLBACK_SHEET_URL);
            if (statusEl) statusEl.textContent = `✅ ${allVideos.length} video dimuat lewat link cadangan (link utama gagal dimuat -- terakhir dimuat ${new Date().toLocaleTimeString("id-ID")}).`;
            renderFilters();
            renderList();
            return;
          } catch (e2) { /* cadangan juga gagal -- lanjut tampilkan pesan gagal di bawah */ }
        }
        if (statusEl) statusEl.textContent = "❌ Gagal memuat Sheet. Pastikan link sudah \"Publish to web\" (bukan cuma \"Share\") sebagai CSV, dan koneksi internet aktif.";
      }
    }

    if (saveBtn) saveBtn.addEventListener("click", () => {
      localStorage.setItem(SHEET_KEY, urlInput.value.trim());
      loadSheet();
    });
    if (reloadBtn) reloadBtn.addEventListener("click", loadSheet);
    // DIPERBARUI (11 Sep 2026) -- tombol kategori (selain "Semua") SEKARANG
    // dibangun & dipasangi listener-nya sendiri di renderFilters() (lihat
    // komentar di sana), jadi di sini tinggal pasang untuk tombol "Semua"
    // saja yang tetap statis dari HTML.
    if (filterWrap) filterWrap.querySelectorAll("[data-filter='all']").forEach((btn) => {
      btn.addEventListener("click", () => {
        activeFilter = btn.dataset.filter;
        renderFilters();
        renderList();
      });
    });
    // BARU (4 Sep 2026, permintaan operator) -- cari judul & pilih urutan.
    const searchInput = el("psYtPlaylistSearch");
    const sortSelect = el("psYtPlaylistSort");
    if (sortSelect) sortSelect.value = activeSort;
    if (searchInput) searchInput.addEventListener("input", () => { searchQuery = searchInput.value; renderList(); });
    if (sortSelect) sortSelect.addEventListener("change", () => {
      activeSort = sortSelect.value;
      localStorage.setItem(SORT_KEY, activeSort);
      renderList();
    });
    renderFilters();
    // BARU (11 Sep 2026) -- kalau Pustaka Media sudah disetel, langsung
    // muat OTOMATIS tiap Studio dibuka (tidak perlu menunggu operator
    // menekan "🔄 Muat Ulang" dulu, ATAU sudah pernah menyimpan link
    // Sheet CSV lama) -- fallback CSV lama TETAP hanya auto-muat kalau
    // memang sudah pernah disimpan sebelumnya (perilaku lama, tidak
    // berubah).
    const mediaLibraryReady_ = typeof MediaLibrary !== "undefined" && MediaLibrary.Sync && MediaLibrary.Sync.enabled();
    if (mediaLibraryReady_ || urlInput.value.trim()) loadSheet();

    // BARU (11 Sep 2026, langkah 4 STATUS-PUSTAKA-MEDIA.md) -- diekspos
    // ke variabel module-level (dideklarasikan dekat wireYoutubeTab())
    // supaya tombol "➕ Tambah ke Pustaka" di kotak tempel-link manual
    // (wireYoutubeTab(), dipanggil SEBELUM wireYtPlaylistTab() dari
    // init() -- lihat urutan pemanggilan di bawah file ini) bisa
    // menyegarkan daftar "📺 Playlist Video" ini begitu link baru
    // tersimpan, tanpa operator perlu pindah tab & tekan "🔄 Muat Ulang"
    // manual. Aman dipanggil kapan saja (no-op efektif kalau elemen tab
    // ini belum sempat dibuka/dibangun -- tapi wireYtPlaylistTab()
    // sendiri SELALU dijalankan sekali di init(), jadi closure ini
    // sudah selalu siap dipanggil sejak awal).
    reloadYtLibraryPlaylist_ = loadSheet;
  }

  // Tombol ▶️ Play / ⏸️ Pause / 🔇 Mute di baris ikon atas kotak "Tayang"
  // -- mengontrol video YouTube yang SEDANG tayang di Layar 2 lewat
  // postMessage (lihat yt_control di present.html), DAN skrng juga ikut
  // mengontrol iframe pratinjau mini di Studio (#psYtPreviewFrame) lewat
  // postMessage yang sama, supaya pratinjau & Layar 2 terlihat sinkron
  // (pratinjau sendiri sudah dibuat tidak bisa diklik langsung -- lihat
  // renderStudioPreview()). Tidak melakukan apa-apa kalau tidak ada video
  // yang sedang tayang (present.html sendiri yang menjaga/abaikan kalau
  // ytEl kosong; iframe pratinjau juga dicek dulu keberadaannya).
  function wireYtControls() {
    // BARU (12 Sep 2026 v3, laporan operator "tekan P jadi play-play-play
    // baru pause, tidak tentu") -- ▶️ Play & ⏸️ Pause DIGABUNG jadi SATU
    // tombol (#psYtPlayPauseBtn, lihat index.html) supaya cuma ADA SATU
    // jalur kode yang mengubah status main/jeda, dipakai SAMA PERSIS baik
    // diklik mouse MAUPUN ditekan lewat pintasan keyboard "P" -- lihat
    // doYtPlay_()/doYtPause_()/refreshPlayPauseBtnUi_() di bawah. Sebelum
    // ini, 2 tombol terpisah membuat status `ytIsPlaying` bisa TIDAK
    // SINKRON kalau operator memulai video lewat klik mouse tombol
    // ▶️ Play (yang TIDAK pernah menyentuh `ytIsPlaying`) -- giliran "P"
    // ditekan, toggle salah membaca status LAMA (masih false) sehingga
    // malah main lagi (bukan jeda) di penekanan pertama.
    const playPauseBtn = el("psYtPlayPauseBtn");
    const muteBtn = el("psYtMuteBtn");
    // BARU (28 Agu 2026) -- ⏹️ Stop & 🔁 Ulang (Repeat), lihat catatan
    // panjang di present.html (handler "yt_control" action "stop" &
    // "yt_repeat"). Repeat berputar: Mati -> Satu Video -> Semua
    // (Playlist) -> Mati, disimpan juga ke localStorage supaya tetap
    // sama kalau Studio ditutup lalu dibuka lagi.
    const stopBtn = el("psYtStopBtn");
    const repeatBtn = el("psYtRepeatBtn");
    let muted = false;

    // BARU (10 Sep 2026, sesi ke-11) -- tombol toggle CC/Teks YouTube
    // dibuat lewat JS di sini (BUKAN nambah markup baru ke index.html,
    // sesuai permintaan operator "cukup di presentation-studio.js
    // saja") -- disisipkan tepat setelah #psYtMuteBtn supaya berkumpul
    // dengan kontrol YouTube lain. Logika hidup/mati sesungguhnya ada
    // di setYtCaptionsEnabled_()/toggleYtCaptions_() (lihat di atas,
    // dekat buildYoutubeEmbedUrl()) -- di sini cuma UI-nya.
    let captionsBtn = el("psYtCaptionsBtn");
    if (!captionsBtn && muteBtn && muteBtn.parentNode) {
      captionsBtn = document.createElement("button");
      captionsBtn.type = "button";
      captionsBtn.id = "psYtCaptionsBtn";
      captionsBtn.className = "chip-btn small";
      muteBtn.insertAdjacentElement("afterend", captionsBtn);
    }
    function refreshCaptionsBtnUi_() {
      if (!captionsBtn) return;
      captionsBtn.textContent = ytCaptionsEnabled ? "📝 Teks: Nyala" : "📝 Teks: Mati";
      captionsBtn.title = "Tampilkan/sembunyikan teks (Closed Caption) bawaan YouTube di Layar 2 -- pintasan keyboard: Alt+C";
      captionsBtn.classList.toggle("active", ytCaptionsEnabled);
    }
    refreshCaptionsBtnUi_();
    rawPost({ type: "yt_control", action: "cc", arg: ytCaptionsEnabled }); // 4 Okt 2026: Layar 2 tahu pilihan CC tersimpan sejak awal (video pertama pun benar)
    document.addEventListener("ps-yt-captions-changed", refreshCaptionsBtnUi_);
    if (captionsBtn) captionsBtn.addEventListener("click", () => toggleYtCaptions_());
    // ------------------------------------------------------------
    // BARU (4 Sep 2026 v3, permintaan operator) -- laporan: "saat tekan
    // ▶️ Play pertama kali, suara tidak muncul, harus ⏹️ Stop lalu
    // 🔇 Mute, 🔇 Bersuara (unmute), baru ▶️ Play lagi -- baru suaranya
    // muncul". Sebabnya: begitu video BARU dimuat (src iframe YouTube
    // diganti), iframe itu jadi dokumen yang SAMA SEKALI BARU di mata
    // browser -- perintah "playVideo" yang dikirim lewat postMessage
    // dari Studio TIDAK dihitung sebagai "interaksi pengguna langsung"
    // di dalam iframe itu, jadi kebijakan browser (Chrome dkk) MENOLAK
    // memutar video itu DENGAN SUARA di percobaan pertama (video bisu
    // dibolehkan tanpa syarat apa pun, video bersuara yang BARU mulai
    // butuh interaksi langsung). Setelah operator memaksa lewat
    // Stop->Mute->Unmute->Play, di percobaan itu videonya SUDAH SEMPAT
    // "hidup" (walau bisu) sehingga menyalakan suara belakangan (bukan
    // memulai dari nol dengan suara) TIDAK kena aturan yang sama --
    // makanya baru bekerja.
    //
    // PERBAIKAN: begitu ada video BARU (ditandai renderStudioPreview()
    // lewat markYtNeedsSoundUnlock() di bawah), ▶️ Play SEKARANG
    // otomatis melakukan urutan yang SAMA di baliknya SENDIRI (mute ->
    // play -> tunggu videonya benar sudah main -> unmute) -- operator
    // cukup 1x tekan ▶️ Play saja, video langsung main DAN bersuara,
    // tanpa perlu 4 langkah manual lagi.
    let needsSoundUnlock = false;
    window.markYtNeedsSoundUnlock = () => { needsSoundUnlock = true; if (typeof resetSpeedUi_ === "function") resetSpeedUi_(); }; // 4 Okt 2026: video baru = kecepatan 1x
    const REPEAT_KEY = "bible_app_yt_repeat_mode_v1";
    const REPEAT_LABELS = { off: "🔁 Ulang: Mati", one: "🔂 Ulang: Satu Video", all: "🔁 Ulang: Semua" };
    let repeatMode = localStorage.getItem(REPEAT_KEY) || "off";
    if (!REPEAT_LABELS[repeatMode]) repeatMode = "off";

    function sendYtCommand(action, arg) {
      rawPost({ type: "yt_control", action, arg }); // -> Layar 2 (present.html) -- SATU-SATUNYA yang boleh bersuara
      const previewFrame = el("psYtPreviewFrame"); // -> pratinjau mini di Studio (SENGAJA selalu bisu)
      if (previewFrame && previewFrame.contentWindow) {
        // PERBAIKAN (laporan operator 28 Agu 2026, "suara jadi dobel saat
        // Play dari daftar YouTube"): "mute"/"unmute" TIDAK LAGI ikut
        // diteruskan ke pratinjau mini ini. Pratinjau ini SENGAJA dibuat
        // permanen bisu (lihat toStudioPreviewEmbedUrl(), parameter
        // "mute=1" saat iframe-nya dibuat) supaya operator TIDAK PERNAH
        // dengar suara dari sini -- cuma Layar 2 (`#ytView` di
        // present.html) yang boleh bersuara ke pendengar.
        //   BUG SEBELUMNYA: perintah "unmute" (dikirim tombol "🔇 Mute"
        //   di atas, dipakai untuk MENYALAKAN suara Layar 2) ikut
        //   dikirim ke pratinjau mini ini juga lewat map `cmd` di bawah
        //   -- begitu operator menekan tombol itu untuk membunyikan
        //   Layar 2, pratinjau mini di Studio JUGA ikut jadi bersuara,
        //   sehingga video yang SAMA terdengar 2x sekaligus (dobel) dari
        //   2 sumber (Layar 2 asli + pratinjau mini Studio) -- terutama
        //   kentara saat menguji coba di 1 komputer yang sama (Layar 1 &
        //   Layar 2 sama-sama kedengaran dari speaker yang sama).
        //   PERBAIKAN: "mute"/"unmute" DIHAPUS dari peta perintah ini --
        //   Play/Pause/Stop TETAP diteruskan (supaya pratinjau terlihat
        //   sinkron SECARA VISUAL dengan Layar 2), tapi status bisu/
        //   bersuara pratinjau TIDAK PERNAH lagi disamakan dengan Layar 2
        //   -- KECUALI operator SENGAJA menyalakan checkbox "🔊 Pratinjau
        //   ikut bersuara" (khusus uji coba 1 laptop, lihat
        //   ytPreviewSoundMode & toStudioPreviewEmbedUrl() di atas) --
        //   dalam mode itu, mute/unmute BOLEH ikut diteruskan lagi,
        //   karena memang itu maksudnya (operator sadar & sengaja minta
        //   pratinjau bersuara).
        //   BARU (4 Sep 2026 v2) -- "seek" (lompat detik) DITAMBAHKAN ke
        //   KEDUA peta (bukan cuma mode ytPreviewSoundMode) -- beda dari
        //   mute/unmute, melompat detik TIDAK memicu suara apa pun di
        //   pratinjau mini ini (tetap bisu, cuma posisinya yang ikut
        //   berpindah secara visual supaya tetap terlihat sinkron dengan
        //   Layar 2), jadi aman selalu diteruskan.
        const cmdMap = ytPreviewSoundMode
          ? { play: "playVideo", pause: "pauseVideo", stop: "stopVideo", mute: "mute", unmute: "unMute", seek: "seekTo", rate: "setPlaybackRate" }
          : { play: "playVideo", pause: "pauseVideo", stop: "stopVideo", seek: "seekTo", rate: "setPlaybackRate" };
        const cmd = cmdMap[action];
        const args = action === "seek" ? [arg || 0, true] : action === "rate" ? [Number(arg) || 1] : [];
        if (cmd) previewFrame.contentWindow.postMessage(JSON.stringify({ event: "command", func: cmd, args }), "*");
      }
    }

    function applyRepeatUi() {
      if (!repeatBtn) return;
      repeatBtn.textContent = REPEAT_LABELS[repeatMode];
      repeatBtn.classList.toggle("active", repeatMode !== "off");
    }

    // ------------------------------------------------------------
    // BARU (4 Sep 2026 v2, permintaan operator) -- progress bar + kolom
    // waktu LIVE (#psYtLiveBar) yang mengikuti video YouTube yang SUNGGUH
    // sedang tayang di Layar 2 -- BEDA dari createYtSeekBar() (itu cuma
    // menyiapkan detik MULAI, SEBELUM "Tampilkan"/"Pratinjau" ditekan).
    //
    // Posisi & durasi ASLI dilaporkan balik oleh present.html lewat
    // postMessage "present_yt_progress" (diteruskan js/presentation.js
    // sebagai CustomEvent "ps-yt-progress", lihat listener di bawah) --
    // jadi Studio TIDAK perlu memuat player YouTube-nya sendiri lagi cuma
    // untuk membaca posisi.
    //
    // Kolom waktu (#psYtLiveTimeInput) BISA DIKETIK MANUAL: begitu ▶️ Play
    // ditekan, isi kolom itu dibaca -- kalau formatnya valid (detik polos,
    // MM:SS, HH:MM:SS, atau D:HH:MM:SS, lihat parseDHMSToSeconds()), video
    // LANGSUNG dilompat (seekTo) ke detik itu SEBELUM diputar, baik di
    // Layar 2 (present.html) MAUPUN pratinjau mini Studio (sendYtCommand()
    // di atas sudah meneruskan "seek" ke keduanya). Kalau operator BELUM
    // sempat mengetik apa pun (kolom masih menampilkan posisi TERAKHIR
    // yang dilaporkan live -- mis. tempat video dijeda), melompat ke detik
    // yang SAMA itu tidak berpengaruh apa pun -- efeknya sama seperti
    // sekadar melanjutkan (resume) dari situ, jadi 1 logika ini cukup
    // untuk 2 kebutuhan (lompat ke titik pilihan ATAU lanjutkan dari jeda).
    //
    // Selagi operator SEDANG mengetik (fokus di kolom) atau SEDANG
    // menggeser slider, laporan posisi live yang masuk TIDAK menimpa
    // ketikan/geseran itu (`liveEditing`/`liveDragging`) -- baru dibaca
    // lagi normal begitu selesai (blur / lepas geser).
    // ------------------------------------------------------------
    const liveRange = el("psYtLiveRange");
    const liveTimeInput = el("psYtLiveTimeInput");
    const liveDurationLabel = el("psYtLiveDuration");
    let liveDurationSeconds = 0;
    let liveEditing = false;
    let liveDragging = false;

    function refreshLiveDurationLabel() {
      if (liveDurationLabel) liveDurationLabel.textContent = liveDurationSeconds > 0 ? formatSecondsToDHMS(liveDurationSeconds) : "--:--:--";
    }
    function resetYtLiveBar() {
      liveDurationSeconds = 0;
      if (liveRange) { liveRange.value = "0"; liveRange.max = "0"; }
      if (liveTimeInput) liveTimeInput.value = "00:00:00";
      refreshLiveDurationLabel();
    }
    resetYtLiveBar();
    // Dipanggil syncYtLiveBarVisibility() (renderStudioPreview(), atas)
    // tiap kali video BARU ditayangkan (embedUrl beda dari sebelumnya).
    window.resetYtLiveBar = resetYtLiveBar;

    // BARU (10 Sep 2026, sesi ke-11, permintaan operator "keyboard P
    // untuk toggle play/pause YouTube") -- `ytIsPlaying` dijaga tetap
    // akurat dari laporan status ASLI player (playerState 1 = playing,
    // lihat konstanta resmi YouTube IFrame API), BUKAN ditebak dari
    // tombol mana yang terakhir diklik -- supaya toggle tetap benar
    // walau video di-play/pause lewat cara lain (mis. operator sempat
    // klik langsung tombol bawaan YouTube di pratinjau mini).
    let ytIsPlaying = false;

    // BARU (12 Sep 2026 v3, laporan operator "tekan P jadi play-play-
    // play baru pause") -- tampilan tombol tunggal ini SELALU disamakan
    // dengan `ytIsPlaying` lewat 1 fungsi ini saja, dipanggil dari SETIAP
    // tempat yang mengubah status (klik tombol, pintasan "P", maupun
    // koreksi dari laporan status asli "ps-yt-progress" di bawah) --
    // supaya labelnya ("▶️ Play" / "⏸️ Pause") tidak pernah "ketinggalan"
    // dari status yang sebenarnya.
    function refreshPlayPauseBtnUi_() {
      if (!playPauseBtn) return;
      playPauseBtn.textContent = ytIsPlaying ? "⏸️ Pause" : "▶️ Play";
      playPauseBtn.title = ytIsPlaying
        ? "Jeda video YouTube di Layar 2 (pintasan: P)"
        : "Putar video YouTube di Layar 2 (pintasan: P)";
    }
    refreshPlayPauseBtnUi_();

    // FIX (27 Sep 2026) -- dipanggil renderStudioPreview() (lewat
    // syncYtLiveBarVisibility()) SETIAP KALI video YouTube yang tayang
    // BERGANTI (embedUrl baru), supaya tombol Play/Pause gabungan ini
    // selalu kembali ke "▶️ Play" untuk video baru yang belum pernah
    // ditekan main -- lihat catatan panjang di titik pemanggilannya.
    window.resetYtPlayPauseState_ = function resetYtPlayPauseState_() {
      ytIsPlaying = false;
      needsSoundUnlock = false; // video baru: biarkan urutan mute->play->unmute normal jalan lagi dari awal (juga sudah ditandai true oleh markYtNeedsSoundUnlock(), ini cuma jaga-jaga urutan)
      refreshPlayPauseBtnUi_();
    };

    // BARU (4 Sep 2026 v2) -- baca kolom waktu LIVE dulu: kalau isinya
    // format waktu yang valid, lompat (seek) ke situ SEBELUM main --
    // kosong/format tidak dikenali = perilaku LAMA (main/lanjut apa
    // adanya dari posisi sekarang, tanpa melompat).
    function doYtPlay_() {
      const typed = liveTimeInput ? liveTimeInput.value : "";
      const secs = parseDHMSToSeconds(typed);
      if (secs != null) {
        sendYtCommand("seek", secs);
        if (liveRange) liveRange.value = String(secs);
      }
      // BARU (4 Sep 2026 v3) -- lihat catatan panjang "needsSoundUnlock"
      // di atas. Kalau operator SENGAJA sudah menekan 🔇 Mute (muted
      // true), jangan dipaksa bersuara -- cukup main bisu seperti biasa.
      if (needsSoundUnlock && !muted) {
        sendYtCommand("mute");
        sendYtCommand("play");
        let settled = false;
        const finishUnlock = () => {
          if (settled) return;
          settled = true;
          window.removeEventListener("ps-yt-progress", onProgress);
          clearTimeout(fallbackTimer);
          if (!muted) sendYtCommand("unmute"); // jaga-jaga kalau operator sempat menekan Mute selagi menunggu
          needsSoundUnlock = false;
        };
        // Nyalakan suara TEPAT begitu player benar-benar mulai main
        // (playerState 1) -- lebih andal daripada jeda waktu tetap,
        // karena kecepatan koneksi/buffering tiap kali bisa beda.
        const onProgress = (e) => {
          const st = e && e.detail && e.detail.state;
          if (st === 1) finishUnlock();
        };
        window.addEventListener("ps-yt-progress", onProgress);
        // Jaga-jaga kalau laporan status di atas tidak pernah datang
        // (mis. video gagal dimuat) -- tetap nyalakan suara setelah
        // waktu wajar, supaya tidak diam bisu selamanya.
        const fallbackTimer = setTimeout(finishUnlock, 1500);
      } else {
        sendYtCommand("play");
      }
      ytIsPlaying = true;
      refreshPlayPauseBtnUi_();
    }
    function doYtPause_() {
      sendYtCommand("pause");
      ytIsPlaying = false;
      refreshPlayPauseBtnUi_();
    }

    // SATU tombol, SATU fungsi toggle -- dipakai SAMA PERSIS baik diklik
    // mouse (listener di bawah) maupun ditekan lewat pintasan keyboard
    // "P" (window.toggleYtPlayPause_, dipanggil dari
    // wireModeAndBellKeyboardShortcuts()). Sebelumnya (2 tombol terpisah
    // ▶️ Play & ⏸️ Pause) status `ytIsPlaying` bisa tidak sinkron kalau
    // operator memulai video lewat klik mouse -- sekarang klik mouse pun
    // SELALU lewat toggle yang sama, jadi tidak ada lagi jalur yang
    // "lupa" memperbarui status.
    window.toggleYtPlayPause_ = function toggleYtPlayPause_() {
      if (ytIsPlaying) doYtPause_(); else doYtPlay_();
    };
    if (playPauseBtn) playPauseBtn.addEventListener("click", () => window.toggleYtPlayPause_());

    window.addEventListener("ps-yt-progress", (e) => {
      const d = (e && e.detail) || {};
      if (typeof d.duration === "number" && d.duration > 0 && Math.round(d.duration) !== liveDurationSeconds) {
        liveDurationSeconds = Math.round(d.duration);
        if (liveRange) liveRange.max = String(liveDurationSeconds);
        refreshLiveDurationLabel();
      }
      if (typeof d.currentTime === "number" && !liveEditing && !liveDragging) {
        const secs = Math.max(0, Math.round(d.currentTime));
        if (liveRange) liveRange.value = String(secs);
        if (liveTimeInput) liveTimeInput.value = formatSecondsToDHMS(secs);
      }
      if (typeof d.state === "number" && d.state !== 1 && d.state !== 2) return; // hanya playing(1)/paused(2) yang relevan utk toggle
      if (typeof d.state === "number") {
        const nowPlaying = d.state === 1;
        if (nowPlaying !== ytIsPlaying) { ytIsPlaying = nowPlaying; refreshPlayPauseBtnUi_(); }
      }
    });

    if (liveTimeInput) {
      // Selagi kolom ini difokus, JANGAN ditimpa laporan posisi live --
      // operator sedang menulis detik tujuan sendiri.
      liveTimeInput.addEventListener("focus", () => { liveEditing = true; });
      liveTimeInput.addEventListener("blur", () => { liveEditing = false; });
      // Enter = langsung sama seperti menekan ▶️ Play (lompat + main).
      liveTimeInput.addEventListener("keydown", (e) => {
        if (e.key === "Enter") { e.preventDefault(); liveTimeInput.blur(); doYtPlay_(); }
      });
    }
    if (liveRange) {
      const startDrag = () => { liveDragging = true; };
      liveRange.addEventListener("mousedown", startDrag);
      liveRange.addEventListener("touchstart", startDrag);
      liveRange.addEventListener("input", () => {
        if (liveTimeInput) liveTimeInput.value = formatSecondsToDHMS(parseInt(liveRange.value, 10) || 0);
      });
      const commitDrag = () => {
        liveDragging = false;
        sendYtCommand("seek", parseInt(liveRange.value, 10) || 0);
      };
      liveRange.addEventListener("change", commitDrag);
      liveRange.addEventListener("mouseup", commitDrag);
      liveRange.addEventListener("touchend", commitDrag);
    }
    if (stopBtn) stopBtn.addEventListener("click", () => {
      sendYtCommand("stop");
      // "Stop" (beda dari Pause) mengembalikan video ke keadaan belum-
      // main -- kolom waktu & slider ikut disamakan ke 00:00:00 supaya
      // tidak menampilkan posisi lama yang sudah tidak berlaku, TANPA
      // ikut menghapus durasi yang sudah diketahui (video yang sama,
      // cuma diulang dari awal).
      if (liveRange) liveRange.value = "0";
      if (liveTimeInput) liveTimeInput.value = "00:00:00";
      // Stop = video berhenti main -- tombol tunggal ikut disamakan
      // balik ke "▶️ Play" (bukan dibiarkan menampilkan "⏸️ Pause" yang
      // sudah tidak sesuai keadaan sebenarnya).
      ytIsPlaying = false;
      refreshPlayPauseBtnUi_();
    });
    if (muteBtn) muteBtn.addEventListener("click", () => {
      muted = !muted;
      sendYtCommand(muted ? "mute" : "unmute");
      muteBtn.textContent = muted ? "🔇 Bersuara" : "🔇 Mute";
      muteBtn.classList.toggle("active", muted);
      // BARU (10 Sep 2026, sesi ke-12, permintaan operator "tetap ada
      // shortcut M untuk mute SEMUA suara") -- tombol/pintasan Mute yang
      // SUDAH ADA ini (dulu cuma mengurus suara YouTube) SEKARANG ikut
      // membisukan/membunyikan efek suara 🎉 Efek Panggung (confetti/
      // reaksi/dst) juga, lewat 1 payload baru "effects_mute" -- lihat
      // setEffectsMuted_()/getEffectsMasterGain_() di present.html.
      // TIDAK dikirim ke pratinjau mini Studio (`psYtPreviewFrame`) --
      // beda dari YouTube, efek suara memang TIDAK PERNAH diputar di
      // pratinjau mini (cuma di Layar 2 sungguhan), jadi tidak ada apa
      // pun untuk dibisukan di sana.
      rawPost({ type: "effects_mute", muted });
    });
    if (repeatBtn) {
      repeatBtn.addEventListener("click", () => {
        repeatMode = repeatMode === "off" ? "one" : repeatMode === "one" ? "all" : "off";
        localStorage.setItem(REPEAT_KEY, repeatMode);
        applyRepeatUi();
        rawPost({ type: "yt_repeat", mode: repeatMode }); // -> Layar 2 (present.html)
      });
      applyRepeatUi();
      rawPost({ type: "yt_repeat", mode: repeatMode }); // beri tahu Layar 2 mode tersimpan begitu Studio dibuka
    }
    // BARU (26 Sep 2026, permintaan operator "volume YouTube terlalu
    // besar") -- slider #psYtVolumeRange (0-100, lihat index.html).
    // Pola SAMA seperti 🔁 Ulang di atas: disimpan ke localStorage
    // (bawaan 70, BUKAN 100, SAMA dengan ytVolumeWanted_ bawaan di
    // present.html) supaya tetap sama kalau Studio ditutup lalu dibuka
    // lagi, dan langsung dikirim sekali begitu Studio dibuka supaya
    // Layar 2 & pratinjau mini mulai dari nilai yang sama (present.html
    // sendiri SUDAH bawaan 70 juga, jadi ini terutama menjaga kedua sisi
    // SELALU sinkron kalau operator pernah mengubahnya sebelumnya).
    const VOLUME_KEY = "bible_app_yt_volume_v1";
    const volumeRange = el("psYtVolumeRange");
    const volumeLabel = el("psYtVolumeLabel");
    let ytVolume = parseInt(localStorage.getItem(VOLUME_KEY), 10);
    if (isNaN(ytVolume) || ytVolume < 0 || ytVolume > 100) ytVolume = 70;
    const volumeInput = el("psYtVolumeValue"); // BARU (4 Okt 2026): kotak angka, volume bisa diketik
    function applyVolumeUi_() {
      if (volumeRange) volumeRange.value = String(ytVolume);
      if (volumeInput && document.activeElement !== volumeInput) volumeInput.value = String(ytVolume);
    }
    if (volumeRange) {
      applyVolumeUi_();
      volumeRange.addEventListener("input", () => {
        ytVolume = parseInt(volumeRange.value, 10) || 0;
        applyVolumeUi_();
        localStorage.setItem(VOLUME_KEY, String(ytVolume));
        sendYtCommand("volume", ytVolume); // -> Layar 2 (present.html), action "volume" pada handler "yt_control"
      });
      rawPost({ type: "yt_control", action: "volume", arg: ytVolume }); // beri tahu Layar 2 volume tersimpan begitu Studio dibuka
    }
    if (volumeInput) {
      volumeInput.value = String(ytVolume);
      const commitVolume_ = () => {
        const rawVol = String(volumeInput.value).replace(",", ".").trim();
        let v = rawVol === "" ? NaN : Math.round(Number(rawVol)); // kosong/huruf -> pakai nilai terakhir (bukan 0 = mute)
        if (!Number.isFinite(v)) v = ytVolume;
        ytVolume = Math.max(0, Math.min(100, v));
        volumeInput.value = String(ytVolume);
        if (volumeRange) volumeRange.value = String(ytVolume);
        localStorage.setItem(VOLUME_KEY, String(ytVolume));
        sendYtCommand("volume", ytVolume);
      };
      volumeInput.addEventListener("change", commitVolume_);
      volumeInput.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); volumeInput.blur(); } });
    }
    // BARU (4 Okt 2026, permintaan operator) -- slider KECEPATAN video YouTube
    // utama (#psYtSpeedRange), pilihan SAMA seperti YouTube: 0,25x 0,5x 0,75x
    // 1x 1,25x 1,5x 1,75x 2x. BAWAAN 1x & kembali ke 1x tiap video baru.
    // Klik tulisan kecepatannya = langsung kembali ke 1x.
    const RATE_STEPS_ = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2];
    const speedRange = el("psYtSpeedRange");
    const speedLabel = el("psYtSpeedLabel");
    const speedInput = el("psYtSpeedValue"); // BARU (4 Okt 2026): kotak angka, kecepatan bisa diketik
    function nearestRateIdx_(r) { // angka bebas -> langkah terdekat (0,25 / 0,5 / ... / 2) -- YouTube hanya mengenal langkah ini
      let best = 3, bd = Infinity;
      RATE_STEPS_.forEach((v, i) => { const d = Math.abs(v - r); if (d < bd) { bd = d; best = i; } });
      return best;
    }
    function applySpeedUi_(r) {
      let idx = RATE_STEPS_.indexOf(Number(r));
      if (idx < 0) idx = 3;
      if (speedRange) speedRange.value = String(idx);
      if (speedInput && document.activeElement !== speedInput) speedInput.value = String(RATE_STEPS_[idx]).replace(".", ",");
    }
    function resetSpeedUi_() { applySpeedUi_(1); }
    if (speedRange) {
      applySpeedUi_(1);
      speedRange.addEventListener("input", () => {
        const r = RATE_STEPS_[parseInt(speedRange.value, 10)] || 1;
        applySpeedUi_(r);
        sendYtCommand("rate", r); // -> Layar 2 (present.html), action "rate" pada handler "yt_control"
      });
      if (speedLabel) speedLabel.addEventListener("click", () => { applySpeedUi_(1); sendYtCommand("rate", 1); });
      if (speedInput) {
        speedInput.value = "1";
        const commitSpeed_ = (stepDelta) => {
          let idx;
          if (typeof stepDelta === "number") idx = Math.max(0, Math.min(RATE_STEPS_.length - 1, (parseInt(speedRange.value, 10) || 3) + stepDelta));
          else {
            const n = parseFloat(String(speedInput.value).replace(",", "."));
            idx = Number.isFinite(n) ? nearestRateIdx_(Math.max(0.25, Math.min(2, n))) : (parseInt(speedRange.value, 10) || 3);
          }
          const r = RATE_STEPS_[idx];
          speedInput.value = String(r).replace(".", ",");
          applySpeedUi_(r);
          sendYtCommand("rate", r);
        };
        speedInput.addEventListener("change", () => commitSpeed_());
        speedInput.addEventListener("keydown", (e) => {
          if (e.key === "Enter") { e.preventDefault(); speedInput.blur(); }
          else if (e.key === "ArrowUp") { e.preventDefault(); commitSpeed_(1); }
          else if (e.key === "ArrowDown") { e.preventDefault(); commitSpeed_(-1); }
        });
      }
      window.addEventListener("ps-yt-rate", (e) => applySpeedUi_(e && e.detail ? e.detail.rate : 1)); // Layar 2 mereset sendiri di video baru
    }
    // Dipakai wireYoutubeTab()/wireYtPlaylistTab() supaya video baru yang
    // ditampilkan langsung ikut mode Ulang yang sedang aktif tanpa
    // operator perlu menekan ulang tombol Ulang tiap ganti video.
    window.getYtRepeatMode = () => repeatMode;
  }

  // ============================================================
  // BARU (7 Sep 2026, permintaan operator) -- 🎬 Video Lokal (MP4),
  // tab "🎬 Video Lokal" (tengah, sebelah "▶️ YouTube"). Lihat catatan
  // panjang di HTML tab-nya (index.html) untuk gambaran umum. Detail
  // teknis penting di sini:
  //
  // KENAPA "path" (alamat file) TIDAK dipakai langsung:
  //   Browser (demi keamanan semua pengguna internet) SENGAJA TIDAK
  //   mengizinkan halaman web membaca sembarang alamat file di komputer
  //   (mis. "C:\Video\ibadah.mp4") begitu saja -- kalau boleh, sembarang
  //   situs web bisa diam-diam membaca file pribadi siapa pun yang
  //   membukanya. Jalan resmi yang paling dekat dengan "pakai path" itu
  //   adalah File System Access API (showDirectoryPicker) di bawah --
  //   operator MEMBERI IZIN SEKALI ke SATU folder tertentu, lalu browser
  //   mengingat izin itu (tidak perlu pilih ulang tiap sesi) & aplikasi
  //   bisa membaca file APA SAJA di folder itu secepat & seringan
  //   membaca dari path asli -- BUKAN upload, videonya TIDAK PERNAH
  //   disalin ke mana pun, cuma "dipinjam" langsung dari disk.
  //
  // KENAPA BUKAN "upload": begitu file dipilih (baik lewat folder atau
  //   satu-satu), Studio TIDAK PERNAH mengirimnya ke server/internet --
  //   Blob file itu dikirim LANGSUNG dari memori jendela Studio ke
  //   memori jendela Layar 2 (present.html) lewat postMessage (sama
  //   mekanisme yang dipakai gambar Latar/dsb, lihat showLocalVideo() di
  //   present.html) -- makanya TIDAK ADA batas ukuran buatan dari kode,
  //   & TIDAK butuh internet sama sekali.
  //
  // Folder handle (izin akses folder) disimpan ke IndexedDB terpisah
  // (openLvHandleDb_() di bawah, BUKAN ikut skema LocalDB utama di js/
  // db.js supaya tidak perlu menaikkan versi skema yang sudah ada --
  // FileSystemDirectoryHandle sendiri BISA disimpan langsung ke
  // IndexedDB modern, Chrome mengizinkannya) -- begitu Studio dibuka
  // lagi lain kali, izin itu otomatis dicoba dipakai lagi tanpa perlu
  // buka dialog folder ulang (kecuali browser memang minta konfirmasi
  // ulang, tetap wajar & aman).
  // ============================================================
  // ------------------------------------------------------------
  // BARU (8 Sep 2026, permintaan operator "tombol shortcut mode & bel")
  // -- ⚡ MODE CEPAT: tombol siap-pakai yang menerapkan KOMBINASI
  // `camLayout` + `videoTextOverlay` sekaligus lewat 1 klik (operator
  // tidak perlu buka panel 🎥 Kamera lalu klik 2-3 kontrol terpisah
  // setiap kali mau ganti gaya tampilan). Daftarnya TERSIMPAN di
  // localStorage (`MODE_PRESETS_KEY`) & BISA DIKUSTOMISASI PENUH oleh
  // operator (tambah/hapus tombol sendiri lewat "➕ Tambah Mode Sendiri",
  // lihat wireModeShortcuts() di bawah) -- daftar di bawah ini HANYA
  // dipakai sebagai ISIAN AWAL (seed) sekali saat localStorage masih
  // kosong, BUKAN daftar tetap yang tidak bisa diubah.
  //
  // PENTING -- preset SENGAJA HANYA mengubah GAYA (camLayout/
  // videoTextOverlay), TIDAK ikut menyalakan Kamera/Video/File apa pun
  // sendiri -- kalau preset otomatis menyalakan Kamera, operator bisa
  // kaget tiba-tiba diminta izin kamera oleh Layar 2 padahal cuma
  // klik tombol gaya. Sumber (Kamera/Video Lokal/YouTube/File) TETAP
  // dipilih manual seperti biasa lewat tab masing-masing -- preset cuma
  // menyiapkan "wadah" tampilannya duluan.
  // ------------------------------------------------------------
  const MODE_PRESETS_KEY = "presentModePresetsV1";
  const DEFAULT_MODE_PRESETS = [
    { id: "m1", label: "🎬 Video Full", camLayout: "full", videoTextOverlay: false },
    { id: "m2", label: "📐 Video + Teks (Separuh)", camLayout: "split", videoTextOverlay: true },
    { id: "m3", label: "🎬📝 Video Full + Teks", camLayout: "subtitle", videoTextOverlay: true },
    { id: "m4", label: "🎥 Kamera Full + Teks", camLayout: "full", videoTextOverlay: false },
    { id: "m5", label: "🔵 Kamera Bulat + Teks", camLayout: "bubble", videoTextOverlay: false },
    { id: "m6", label: "📄 File/PDF + Teks", camLayout: "full", videoTextOverlay: true },
    // BARU (9 Sep 2026, sesi ke-9, permintaan operator "semua tipe
    // kamera/slide dimasukkan ke Menu Cepat, lanjut nomor berikutnya") --
    // 5 kombinasi BARU yang belum terwakili di m1-m6 di atas (kiri-kanan,
    // balik atas-bawah, subtitle atas, kamera-penuh+teks-bulat). Preset
    // m5 (bubble) & m10/m11 (textbubble) SENGAJA pakai posisi bawaan
    // "br" (kanan-bawah) -- kalau mau posisi/ukuran lain, tinggal atur
    // manual lewat "Posisi lingkaran"/slider ukuran setelah preset ini
    // ditekan (Mode Cepat cuma titik awal cepat, bukan pengganti kontrol
    // detailnya). CATATAN PENOMORAN: badge angka/keyboard shortcut cuma
    // sampai tombol ke-9 (lihat NUM_BADGES_ & wireModeAndBellKeyboardShortcuts()
    // di bawah) -- m10 & m11 di sini TETAP bisa diklik seperti biasa,
    // hanya TIDAK dapat badge angka/shortcut keyboard (tombol ke-10/11).
    { id: "m7", label: "◧ Kamera Kiri, Teks Kanan", camLayout: "split-lr", videoTextOverlay: false, camSplitReverse: false },
    { id: "m8", label: "◨ Kamera Kanan, Teks Kiri", camLayout: "split-lr", videoTextOverlay: false, camSplitReverse: true },
    { id: "m9", label: "📐 Teks Atas, Kamera Bawah", camLayout: "split", videoTextOverlay: false, camSplitReverseTB: true },
    { id: "m10", label: "🎬 Kamera Full + Subtitle Atas", camLayout: "subtitle", videoTextOverlay: true, camSubtitleTop: true },
    { id: "m11", label: "⭕ Kamera Full, Teks Bulat", camLayout: "textbubble", videoTextOverlay: false },
  ];
  window.__psRenderCollections = () => renderCollectionSelect(); // book198: kait uji (tests/studio-collection-tools.jsdom.test.js)
  window.__psModePresets = () => loadModePresets_(); // book194: dipakai js/shortcuts.js untuk menampilkan nama Mode Cepat
  function loadModePresets_() {
    try {
      const raw = localStorage.getItem(MODE_PRESETS_KEY);
      if (raw) { const list = JSON.parse(raw); if (Array.isArray(list) && list.length) return list; }
    } catch (e) {}
    return DEFAULT_MODE_PRESETS.slice();
  }
  function saveModePresets_(list) {
    try { localStorage.setItem(MODE_PRESETS_KEY, JSON.stringify(list)); } catch (e) {}
  }
  function applyModePreset_(preset) {
    // PERBAIKAN (9 Sep 2026, sesi ke-9) -- SEBELUMNYA cuma mengirim
    // camLayout+videoTextOverlay, jadi kalau operator pindah dari preset
    // "Kamera Kanan, Teks Kiri" (camSplitReverse:true) ke preset lain
    // yang camLayout-nya sama tapi tidak menyebut camSplitReverse, nilai
    // TRUE lama itu "nyangkut" (tidak pernah direset ke false). Sekarang
    // SEMUA field orientasi/posisi disertakan eksplisit dengan fallback
    // aman (false/"br") supaya tiap preset benar-benar bersih, tidak
    // mewarisi sisa preset sebelumnya.
    saveAndSendTheme({
      camLayout: preset.camLayout,
      videoTextOverlay: !!preset.videoTextOverlay,
      camSplitReverse: !!preset.camSplitReverse,
      camSplitReverseTB: !!preset.camSplitReverseTB,
      camSubtitleTop: !!preset.camSubtitleTop,
      bubblePos: preset.bubblePos || "br",
    });
    // Sinkronkan ulang SEMUA kontrol terkait (tombol Tata Letak aktif,
    // slider, centang overlay) supaya panel Studio tidak "ketinggalan"
    // menampilkan gaya lama -- applyStoredTheme() membaca ulang
    // localStorage yang baru saja ditulis saveAndSendTheme() di atas.
    if (typeof applyStoredTheme === "function") applyStoredTheme();
    renderModeShortcutRow(); // refresh status tombol "sedang aktif"
  }
  const NUM_BADGES_ = ["①", "②", "③", "④", "⑤", "⑥", "⑦", "⑧", "⑨"];
  function renderModeShortcutRow() {
    const row = el("psModeShortcutRow");
    if (!row) return;
    const list = loadModePresets_();
    let theme = {};
    try { theme = JSON.parse(localStorage.getItem(THEME_KEY) || "{}") || {}; } catch (e) {}
    row.innerHTML = list.map((p, i) => {
      // PERBAIKAN (9 Sep 2026, sesi ke-9) -- SEBELUMNYA cuma cocokkan
      // camLayout+videoTextOverlay, jadi preset "Kamera Kiri, Teks Kanan"
      // & "Kamera Kanan, Teks Kiri" (camLayout SAMA-SAMA "split-lr",
      // beda cuma camSplitReverse) akan menyala BERSAMAAN -- sekarang
      // ikut cocokkan semua field orientasi/posisi juga.
      const active = (theme.camLayout || "full") === p.camLayout
        && !!theme.videoTextOverlay === !!p.videoTextOverlay
        && !!theme.camSplitReverse === !!p.camSplitReverse
        && !!theme.camSplitReverseTB === !!p.camSplitReverseTB
        && !!theme.camSubtitleTop === !!p.camSubtitleTop
        && (theme.bubblePos || "br") === (p.bubblePos || "br");
      // BARU (8 Sep 2026 v5, permintaan operator "info tombol 1-9 apa,
      // mudah dimengerti") -- badge nomor (①②③...) ditempel LANGSUNG di
      // tombolnya (bukan cuma lewat `title`/hover, yang tidak kelihatan
      // sama sekali di HP layar sentuh) -- operator langsung tahu angka
      // berapa yang harus ditekan tanpa perlu menebak/hover dulu. Kalau
      // urutan tombol lebih dari 9 (mis. setelah nambah "Custom"),
      // sisanya TIDAK dapat badge angka karena shortcut keyboard memang
      // cuma sampai tombol ke-9 (lihat wireModeAndBellKeyboardShortcuts()).
      const badge = i < 9 ? `<span class="ps-shortcut-badge" title="Tekan angka ${i + 1} di keyboard">${NUM_BADGES_[i]}</span> ` : "";
      return `<button type="button" class="chip-btn small${active ? " active" : ""}" data-mode-preset-id="${escapeHtml(p.id)}" title="Shortcut keyboard: angka ${i + 1}">${badge}${escapeHtml(p.label)}${p.custom ? ` <span data-mode-del-id="${escapeHtml(p.id)}" title="Hapus mode ini" style="opacity:.7; cursor:pointer;">✕</span>` : ""}</button>`;
    }).join("");
    row.querySelectorAll("[data-mode-preset-id]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        if (e.target.closest("[data-mode-del-id]")) return; // klik ✕ ditangani terpisah di bawah, jangan ikut menerapkan preset
        const id = btn.dataset.modePresetId;
        const preset = loadModePresets_().find((p) => p.id === id);
        if (preset) applyModePreset_(preset);
      });
    });
    row.querySelectorAll("[data-mode-del-id]").forEach((x) => {
      x.addEventListener("click", (e) => {
        e.stopPropagation();
        const id = x.dataset.modeDelId;
        saveModePresets_(loadModePresets_().filter((p) => p.id !== id));
        renderModeShortcutRow();
      });
    });
  }
  function wireModeShortcuts() {
    renderModeShortcutRow();
    if (el("psModeAddBtn")) {
      el("psModeAddBtn").addEventListener("click", () => {
        if (el("psModeAddForm")) el("psModeAddForm").hidden = false;
        if (el("psModeAddName")) el("psModeAddName").focus();
      });
    }
    if (el("psModeAddCancelBtn")) {
      el("psModeAddCancelBtn").addEventListener("click", () => {
        if (el("psModeAddForm")) el("psModeAddForm").hidden = true;
        if (el("psModeAddName")) el("psModeAddName").value = "";
        if (el("psModeAddOverlay")) el("psModeAddOverlay").checked = false;
      });
    }
    if (el("psModeAddSaveBtn")) {
      el("psModeAddSaveBtn").addEventListener("click", () => {
        const name = (el("psModeAddName") && el("psModeAddName").value.trim()) || "";
        if (!name) { if (el("psModeAddName")) el("psModeAddName").focus(); return; }
        const layout = (el("psModeAddLayout") && el("psModeAddLayout").value) || "full";
        const overlay = !!(el("psModeAddOverlay") && el("psModeAddOverlay").checked);
        const list = loadModePresets_();
        list.push({ id: "custom-" + Date.now(), label: name, camLayout: layout, videoTextOverlay: overlay, custom: true });
        saveModePresets_(list);
        renderModeShortcutRow();
        if (el("psModeAddForm")) el("psModeAddForm").hidden = true;
        if (el("psModeAddName")) el("psModeAddName").value = "";
        if (el("psModeAddOverlay")) el("psModeAddOverlay").checked = false;
      });
    }
  }

  // ------------------------------------------------------------
  // BARU (8 Sep 2026, permintaan operator "shortcut bel 1 2 3") -- 🔔 Bel
  // Cepat: membunyikan salah satu CONFIG.BELL_SOUNDS (js/config.js)
  // LANGSUNG lewat pesan {type:"bell", action:"ring", key}, ditangani
  // ringBell() di present.html (fungsi yang SAMA dipakai bel otomatis
  // Timer) -- terpisah total dari alur Timer, bisa dipakai kapan saja
  // (mis. tanda mulai sesi, tanda giliran bicara, dst). Daftar tombolnya
  // OTOMATIS mengikuti CONFIG.BELL_SOUNDS -- tambah bel baru di sana,
  // tombolnya otomatis muncul di sini juga tanpa perlu ubah kode ini.
  // ------------------------------------------------------------
  function renderBellShortcutRow() {
    const row = el("psBellShortcutRow");
    if (!row) return;
    const list = getBellChoices_();
    // BARU (8 Sep 2026 v5) -- badge nomor Alt+N, pola SAMA seperti
    // renderModeShortcutRow() di atas (lihat catatan panjang di sana).
    row.innerHTML = list.map((b, i) => {
      // book226: label mengikuti pintasan Bel Cepat yang berlaku (bawaan Ctrl+Shift+N; bisa diganti lewat ⚙️) -- Alt+1 kini dipakai buka/tutup Studio.
      const bellCombo_ = (i < 9 && window.PSShortcuts && window.PSShortcuts.getCombo) ? window.PSShortcuts.getCombo("bell-" + (i + 1)) : (i < 9 ? "alt+" + (i + 1) : "");
      const bellLabel_ = bellCombo_ ? (window.PSShortcuts && window.PSShortcuts.pretty ? window.PSShortcuts.pretty(bellCombo_) : bellCombo_) : "";
      const badge = bellLabel_ ? `<span class="ps-shortcut-badge" title="Tekan ${bellLabel_} di keyboard">${bellLabel_}</span> ` : "";
      return `<button type="button" class="chip-btn small" data-bell-key="${escapeHtml(b.key)}" title="${bellLabel_ ? "Shortcut keyboard: " + bellLabel_ : "Bel Cepat"}">${badge}${escapeHtml(b.label)}</button>`;
    }).join("");
    row.querySelectorAll("[data-bell-key]").forEach((btn) => {
      btn.addEventListener("click", () => rawPost({ type: "bell", action: "ring", key: btn.dataset.bellKey }));
    });
  }
  function wireBellShortcuts() {
    renderBellShortcutRow();
    if (el("psBellStopBtn")) el("psBellStopBtn").addEventListener("click", () => rawPost({ type: "bell", action: "stop" }));
  }

  // ------------------------------------------------------------
  // BARU (9 Sep 2026, sesi ke-9, Fitur A "Menu Cepat ⚡") -- panel
  // mengambang berisi aksi 1-klik yang PALING sering dipakai, dikumpulkan
  // dari beberapa tab (Mode Cepat, Efek Panggung, Bel Cepat, Mode Layar,
  // Peta) supaya bisa dipicu tanpa pindah tab dulu. SEMUA tombol di sini
  // SENGAJA cuma memanggil ULANG fungsi/payload yang SUDAH ADA (applyModePreset_,
  // rawPost effect/shout/bell, showModeScreen "istirahat", klik tab "mode")
  // -- TIDAK ADA logika baru terpisah -- supaya perilakunya 100% konsisten
  // dengan tombol aslinya di tab masing-masing (kalau salah satu diperbaiki
  // nanti, yang di sini otomatis ikut benar juga, tidak perlu diperbaiki 2x).
  // ------------------------------------------------------------
  function wireQuickMenu() {
    const overlay = el("psQuickMenuOverlay");
    if (!overlay) return;
    if (el("psQuickMenuToggleBtn")) {
      el("psQuickMenuToggleBtn").addEventListener("click", () => {
        renderQuickMenuContents_();
        overlay.hidden = false;
      });
    }
    if (el("psQuickMenuCloseBtn")) el("psQuickMenuCloseBtn").addEventListener("click", () => { overlay.hidden = true; });
    // Klik di area gelap (BUKAN di dalam kotak panel putih/gelap-nya)
    // juga menutup -- pola sama seperti overlay konfirmasi lain di app ini.
    overlay.addEventListener("click", (e) => { if (e.target === overlay) overlay.hidden = true; });
    document.addEventListener("keydown", (e) => {
      // SHORTCUT: Esc = tutup Menu Cepat (overlay). TETAP (tidak bisa diganti di ⚙️).
      if (!overlay.hidden && e.key === "Escape") overlay.hidden = true;
    });
    // PERBAIKAN (9 Sep 2026, sesi ke-9) -- 4 tombol statis di bawah
    // (BUKAN dibangun ulang tiap buka menu, beda dari modeRow/effectRow/
    // bellRow yang lewat innerHTML di renderQuickMenuContents_() --
    // ganti innerHTML otomatis membuang listener LAMA, jadi aman
    // dipasang ulang tiap render) HARUS dipasang SEKALI SAJA di sini
    // (bukan di dalam renderQuickMenuContents_(), yang jalan tiap kali
    // menu dibuka) -- kalau dipasang di sana, tiap buka-tutup-buka lagi
    // menambah 1 listener BARU menumpuk di elemen yang SAMA (elemen
    // statis tidak pernah dibuang), bikin 1 klik memicu aksi 2x, 3x,
    // dst semakin sering menu ini dibuka.
    if (el("psQuickBreakBtn2")) {
      el("psQuickBreakBtn2").addEventListener("click", () => { if (el("psQuickBreakBtn")) el("psQuickBreakBtn").click(); });
    }
    if (el("psQuickMuteBtn")) {
      el("psQuickMuteBtn").addEventListener("click", () => {
        const muteBtn = el("psYtMuteBtn");
        if (muteBtn) muteBtn.click();
      });
    }
    if (el("psQuickBellStopBtn")) {
      el("psQuickBellStopBtn").addEventListener("click", () => rawPost({ type: "bell", action: "stop" }));
    }
    if (el("psQuickMapBtn")) {
      el("psQuickMapBtn").addEventListener("click", () => {
        const mapTabBtn = document.querySelector('[data-ps-right-tab="mode"]');
        if (mapTabBtn) mapTabBtn.click();
        overlay.hidden = true;
      });
    }
  }
  function renderQuickMenuContents_() {
    // ---- Tata Letak (Mode Cepat 1-11) -- numpang applyModePreset_() ----
    const modeRow = el("psQuickModeRow");
    if (modeRow) {
      const presets = loadModePresets_();
      modeRow.innerHTML = presets.map((p, i) =>
        `<button type="button" class="chip-btn small" data-quick-mode-idx="${i}">${i < 9 ? "①②③④⑤⑥⑦⑧⑨"[i] + " " : ""}${escapeHtml(p.label)}</button>`
      ).join("");
      modeRow.querySelectorAll("[data-quick-mode-idx]").forEach((btn) => {
        btn.addEventListener("click", () => applyModePreset_(presets[Number(btn.dataset.quickModeIdx)]));
      });
    }
    // ---- Efek & Seruan -- numpang payload rawPost yang SAMA dgn tab Efek Panggung ----
    const effectRow = el("psQuickEffectRow");
    if (effectRow) {
      effectRow.innerHTML = `
        <button type="button" class="chip-btn small" data-quick-effect="confetti">🎉 Confetti</button>
        <button type="button" class="chip-btn small" data-quick-emoji="👏">👏 Tepuk</button>
        <button type="button" class="chip-btn small" data-quick-emoji="😂">😂 Tertawa</button>
        <button type="button" class="chip-btn small" data-quick-shout="PUJI TUHAN!">🙌 Puji Tuhan!</button>
        <button type="button" class="chip-btn small" data-quick-shout="HALELUYA!">🙌 Haleluya!</button>
      `;
      effectRow.querySelectorAll("[data-quick-effect]").forEach((btn) => {
        btn.addEventListener("click", () => rawPost({ type: "effect", effect: btn.dataset.quickEffect }));
      });
      effectRow.querySelectorAll("[data-quick-emoji]").forEach((btn) => {
        btn.addEventListener("click", () => rawPost({ type: "effect", effect: "emoji", emoji: btn.dataset.quickEmoji }));
      });
      effectRow.querySelectorAll("[data-quick-shout]").forEach((btn) => {
        btn.addEventListener("click", () => rawPost({ type: "shout", text: btn.dataset.quickShout }));
      });
    }
    // ---- Bel Cepat -- numpang CONFIG.BELL_SOUNDS yang SAMA dgn tab Bel Cepat ----
    const bellRow = el("psQuickBellRow");
    if (bellRow) {
      const bells = getBellChoices_();
      bellRow.innerHTML = bells.map((b, i) =>
        `<button type="button" class="chip-btn small" data-quick-bell-key="${escapeHtml(b.key)}">${escapeHtml(b.label)}</button>`
      ).join("") || '<span class="ps-pointer-hint">Belum ada bel dikonfigurasi.</span>';
      bellRow.querySelectorAll("[data-quick-bell-key]").forEach((btn) => {
        btn.addEventListener("click", () => rawPost({ type: "bell", action: "ring", key: btn.dataset.quickBellKey }));
      });
    }
    // ---- Pintasan lain (☕ Break Time / 🔇 Mute / ⏹️ Stop Bel / 🗺️ Peta)
    // -- listener-nya SUDAH dipasang SEKALI di wireQuickMenu() (elemen
    // statis, tidak perlu dipasang ulang tiap render, lihat catatan di
    // sana kenapa).
  }

  // BARU (10 Sep 2026, sesi ke-10) -- ingat pilihan tampil/sembunyi
  // scrollbar lintas sesi (localStorage), bawaan TAMPIL (key belum ada
  // = dianggap "tampil", SESUAI keputusan "defaultnya show"). Dipanggil
  // sekali saat Studio dibuka (lihat pemanggilannya di init) supaya
  // konsisten dengan pilihan terakhir operator, dan tiap kali Alt+H
  // ditekan (toggleScrollbarVisibility_()).
  const SCROLLBAR_HIDDEN_KEY = "bible_app_ps_scrollbars_hidden_v1";
  function applyScrollbarVisibilityFromStorage_() {
    let hidden = false;
    try { hidden = localStorage.getItem(SCROLLBAR_HIDDEN_KEY) === "1"; } catch (e) {}
    document.body.classList.toggle("ps-scrollbars-hidden", hidden);
  }
  function toggleScrollbarVisibility_() {
    const hidden = document.body.classList.toggle("ps-scrollbars-hidden");
    try { localStorage.setItem(SCROLLBAR_HIDDEN_KEY, hidden ? "1" : "0"); } catch (e) {}
  }

  // BARU (12 Sep 2026 v2) -- penyimpan waktu & kombinasi pintasan
  // terakhir yang DIPROSES, dipakai debounce di wireModeAndBellKeyboardShortcuts()
  // di bawah (lihat catatan panjang di sana).
  let lastShortcutKey_ = null;
  let lastShortcutAt_ = 0;

  function wireModeAndBellKeyboardShortcuts() {
    document.addEventListener("keydown", (e) => {
      const studio = el("presentStudio");
      if (!studio || studio.hidden) return;
      const tag = (document.activeElement && document.activeElement.tagName) || "";
      if (tag === "SELECT" || tag === "INPUT" || tag === "TEXTAREA") return;
      // BARU (12 Sep 2026, laporan operator "tekan P malah pause lalu
      // main sendiri lagi") -- `e.repeat` TRUE berarti event ini bukan
      // penekanan baru, tapi "gema" otomatis dari OS/browser karena
      // tombolnya masih tertekan sedikit lebih lama dari sepersekian
      // detik (atau keyboard yang nge-bounce, kirim keydown dobel utk
      // 1x tekan fisik). Kalau ini dibiarkan lolos, toggle Play/Pause
      // (P) bisa "gantian 2x" dalam waktu SANGAT singkat -- keydown ke-2
      // masih membaca status LAMA (laporan status baru dari Layar 2
      // belum sempat sampai lewat postMessage), sehingga malah
      // membalik toggle 2x (Pause lalu Play lagi) alih-alih 1x seperti
      // niat penekanan aslinya. Diabaikan SEKALIGUS untuk SEMUA
      // pintasan di bawah (P, M, Alt+H, Alt+C, 1-9, Alt+1-9) -- bukan
      // cuma P -- supaya semuanya konsisten aman dari gema yang sama.
      if (e.repeat) return;
      // BARU (12 Sep 2026 v2, laporan operator "masih ngaco, tekan P 1x
      // tetap kadang blip pause lalu main sendiri lagi -- ternyata pakai
      // stylus/pena, bukan keyboard fisik biasa") -- `e.repeat` di atas
      // CUMA menyaring gema tombol yang DITAHAN lama (OS auto-repeat).
      // Stylus/keyboard virtual/layar sentuh kadang mengirim BEBERAPA
      // event `keydown` yang BENAR-BENAR TERPISAH (bukan auto-repeat,
      // `e.repeat` tetap false di semuanya) untuk 1x sentuhan/ketuk --
      // lolos dari penyaring di atas, tapi efeknya SAMA PERSIS (2x
      // toggle beruntun dalam hitungan milidetik = kelihatan "ngeblip").
      // Perbaikan: debounce -- pintasan yang SAMA PERSIS (kombinasi
      // Alt + huruf/angka yang sama) diabaikan kalau baru saja diproses
      // < 350ms lalu, SIAPA PUN/APA PUN sumber keydown-nya (keyboard
      // fisik, stylus, atau event apa pun) -- 350ms jauh lebih lama
      // dari jeda antar-event dobel stylus (biasanya < 50ms), tapi
      // masih jauh lebih cepat dari kecepatan menekan tombol yang SAMA
      // 2x SENGAJA berturutan oleh operator (jarang perlu secepat itu
      // untuk pintasan yang sama -- P/M/Alt+H, dst).
      const shortcutKey_ = (e.altKey ? "alt+" : "") + e.key.toLowerCase();
      const now_ = Date.now();
      if (shortcutKey_ === lastShortcutKey_ && now_ - lastShortcutAt_ < 350) return;
      lastShortcutKey_ = shortcutKey_;
      lastShortcutAt_ = now_;
      // BARU (10 Sep 2026, sesi ke-10, permintaan operator "defaultnya
      // show, dan misalnya ditekan Alt+H maka hide semua ... vertikal
      // scroll atau horizontal scroll") -- Alt+H sengaja dipakai (bukan
      // "H" polos) supaya tidak bentrok kalau nanti operator benar-benar
      // memakai huruf "H" polos utk Menu Cepat q-w-e-r-t-y-u-i-o-p (lihat
      // rencana sebelumnya). Lihat toggleScrollbarVisibility_() &
      // body.ps-scrollbars-hidden (css/style.css).
      // SHORTCUT: Alt+H = sembunyikan/tampilkan scrollbar Studio.
      // SHORTCUT-GANTI: ubah di DUA tempat -- (1) angka/huruf di baris kode di bawah ini, (2) `def`/`legacy` entri id "scrollbars" di js/shortcuts.js (cari: SHORTCUT-DAFTAR). Cara mudah tanpa menyentuh kode: tombol ⚙️ di bar atas Studio.
      if (e.altKey && !e.ctrlKey && !e.metaKey && (e.key === "h" || e.key === "H")) {
        e.preventDefault();
        toggleScrollbarVisibility_();
        return;
      }
      // BARU (9 Sep 2026, sesi ke-9, permintaan operator "tombol M utk
      // mute/unmute suara YouTube, & mematikan bel yang lagi bunyi
      // sebelum durasinya habis sendiri") -- 1 tombol untuk 2 hal
      // sekaligus, dipicu bareng setiap "M" ditekan:
      //  (1) YouTube: TOGGLE (numpang klik tombol "🔇 Mute"/"🔇 Bersuara"
      //      yang SUDAH ADA -- lihat wireYtControls() di atas -- supaya
      //      SEMUA logikanya (urutan mute->play->unmute utk video yang
      //      sempat butuh "dibangunkan" dulu, sinkron pratinjau Studio,
      //      dst) tetap terpakai APA ADANYA, tidak ada logika baru yang
      //      bisa beda/kurang lengkap). Kalau memang tidak ada video
      //      yang sedang tayang, tombol ini sudah otomatis tidak
      //      melakukan apa-apa (dijaga di wireYtControls()/present.html
      //      sendiri) -- aman ditekan kapan saja.
      //  (2) Bel Cepat: SELALU kirim "stop" (bukan toggle -- bel itu
      //      1x bunyi lalu habis sendiri, tidak ada "bunyi lagi" yang
      //      masuk akal buat ditoggle balik) -- kalau tidak ada bel
      //      yang lagi bunyi, present.html sendiri yang mengabaikan
      //      (aman, tidak menimbulkan efek apa pun).
      // Ini SENGAJA dipisah dari blok angka 1-9 di bawah (bukan angka,
      // tidak perlu Number.isInteger dst).
      // SHORTCUT: M (huruf polos) = Mute/suarakan YouTube di Layar 2 + hentikan bel. Tidak aktif saat mengetik di kolom isian.
      // SHORTCUT-GANTI: ubah di DUA tempat -- (1) angka/huruf di baris kode di bawah ini, (2) `def`/`legacy` entri id "yt-mute" di js/shortcuts.js (cari: SHORTCUT-DAFTAR). Cara mudah tanpa menyentuh kode: tombol ⚙️ di bar atas Studio.
      if (!e.altKey && !e.ctrlKey && !e.metaKey && (e.key === "m" || e.key === "M")) {
        e.preventDefault();
        const muteBtn = el("psYtMuteBtn");
        if (muteBtn) muteBtn.click();
        rawPost({ type: "bell", action: "stop" });
        return;
      }
      // BARU (10 Sep 2026, sesi ke-11, permintaan operator "keyword P
      // untuk toggle play/pause YouTube, biar cepat") -- "P" polos
      // (bukan Alt+P) numpang tombol ▶️ Play/⏸️ Pause yang SUDAH ADA
      // lewat window.toggleYtPlayPause_() (lihat wireYtControls() di
      // atas) supaya semua logikanya (unlock suara, baca kolom waktu
      // LIVE, dst) tetap terpakai apa adanya -- SAMA seperti pola "M"
      // di atas untuk Mute. Kalau belum ada video yang tayang, klik
      // tombol yang bersangkutan tidak melakukan apa-apa (sudah dijaga
      // sendiri oleh sendYtCommand()/present.html) -- aman ditekan
      // kapan saja.
      // SHORTCUT: P (huruf polos) = Play / Pause video YouTube di Layar 2. Tidak aktif saat mengetik.
      // SHORTCUT-GANTI: ubah di DUA tempat -- (1) angka/huruf di baris kode di bawah ini, (2) `def`/`legacy` entri id "yt-playpause" di js/shortcuts.js (cari: SHORTCUT-DAFTAR). Cara mudah tanpa menyentuh kode: tombol ⚙️ di bar atas Studio.
      if (!e.altKey && !e.ctrlKey && !e.metaKey && (e.key === "p" || e.key === "P")) {
        e.preventDefault();
        if (typeof window.toggleYtPlayPause_ === "function") window.toggleYtPlayPause_();
        return;
      }
      // BARU (10 Sep 2026, sesi ke-11, permintaan operator "cara enable/
      // disable tulisan (CC) YouTube") -- Alt+C men-toggle Closed
      // Caption bawaan YouTube, numpang logika toggleYtCaptions_()
      // (lihat dekat buildYoutubeEmbedUrl() di atas) -- 1 fungsi yang
      // sama dipakai baik oleh tombol "📝 Teks" maupun pintasan ini.
      // SHORTCUT: Alt+C = tulisan (CC / caption) YouTube nyala/mati.
      // SHORTCUT-GANTI: ubah di DUA tempat -- (1) angka/huruf di baris kode di bawah ini, (2) `def`/`legacy` entri id "yt-captions" di js/shortcuts.js (cari: SHORTCUT-DAFTAR). Cara mudah tanpa menyentuh kode: tombol ⚙️ di bar atas Studio.
      if (e.altKey && !e.ctrlKey && !e.metaKey && (e.key === "c" || e.key === "C")) {
        e.preventDefault();
        toggleYtCaptions_();
        return;
      }
      // SHORTCUT: tombol 1-9 (polos) = MODE CEPAT ke-1..9 (tata letak/preset: kamera, video, dst).  Alt+1..Alt+9 = BEL CEPAT ke-1..9.
      // SHORTCUT-GANTI: id "mode-1".."mode-9" dan "bell-1".."bell-9" di js/shortcuts.js (cari: SHORTCUT-DAFTAR). Nama presetnya diatur di tab "Mode Cepat" Studio, bukan di sini.
      const n = Number(e.key);
      if (!Number.isInteger(n) || n < 1 || n > 9) return;
      if (e.altKey) {
        // Alt+1..Alt+9 -> Bel Cepat ke-N
        const bells = getBellChoices_();
        const bell = bells[n - 1];
        if (bell) { e.preventDefault(); rawPost({ type: "bell", action: "ring", key: bell.key }); }
      } else {
        // 1..9 polos -> Mode Cepat ke-N
        const preset = loadModePresets_()[n - 1];
        if (preset) {
          e.preventDefault();
          applyModePreset_(preset);
          // BARU (10 Sep 2026, sesi ke-12, permintaan operator "kok
          // ditekan 1-9 sepertinya tidak terjadi apa-apa") -- preset
          // SENGAJA cuma mengubah GAYA tampilan (lihat catatan panjang
          // "PENTING" dekat DEFAULT_MODE_PRESETS di atas), TIDAK ikut
          // menyalakan Kamera/Video -- kalau belum ada sumber (Kamera/
          // Video/File) yang aktif di Layar 2, memang TIDAK ADA apa pun
          // yang kelihatan berubah walau pintasannya sudah bekerja
          // dengan benar di baliknya. Toast kecil ini SEKADAR bukti
          // visual instan di Studio (bukan di Layar 2) supaya operator
          // yakin tombolnya "kena" -- tidak mengubah logika apa pun
          // selain menampilkan label preset yang baru diterapkan.
          showPsToast_(`⚡ Mode Cepat ${n}: ${preset.label}`);
        } else {
          // Preset ke-N belum ada (mis. operator sudah menghapusnya lewat
          // "➕ Tambah Mode Sendiri" sehingga daftarnya kurang dari 9) --
          // beri tahu juga supaya tidak terlihat seperti tombolnya mati.
          showPsToast_(`⚡ Mode Cepat ${n} belum diatur (lihat tab Mode Cepat).`);
        }
      }
    });
  }

  // BARU (10 Sep 2026, sesi ke-12) -- toast kecil generik di pojok
  // Studio, dipakai memberi konfirmasi VISUAL instan untuk pintasan
  // keyboard yang efeknya tidak selalu langsung kelihatan di panel
  // (mis. Mode Cepat 1-9 di atas, yang cuma mengganti GAYA -- kalau
  // belum ada Kamera/Video aktif, tidak ada apa pun yang berubah di
  // pratinjau). Elemen dibuat SEKALI (dipakai ulang tiap panggilan),
  // dibersihkan otomatis lewat setTimeout -- aman dipanggil berkali-
  // kali beruntun (tiap panggilan baru menimpa teks & mengulang timer
  // sembunyinya, tidak menumpuk elemen baru).
  let psToastEl_ = null;
  let psToastTimer_ = null;
  function showPsToast_(text) {
    if (!psToastEl_) {
      psToastEl_ = document.createElement("div");
      psToastEl_.id = "psKeyboardToast";
      psToastEl_.style.cssText = "position:fixed; left:50%; bottom:24px; transform:translateX(-50%); background:rgba(20,16,11,0.92); color:#f5f2e8; padding:9px 16px; border-radius:999px; font-size:13px; font-weight:600; z-index:99999; box-shadow:0 4px 16px rgba(0,0,0,.35); pointer-events:none; opacity:0; transition:opacity .15s ease;";
      document.body.appendChild(psToastEl_);
    }
    psToastEl_.textContent = text;
    psToastEl_.style.opacity = "1";
    clearTimeout(psToastTimer_);
    psToastTimer_ = setTimeout(() => { if (psToastEl_) psToastEl_.style.opacity = "0"; }, 1600);
  }

  // ------------------------------------------------------------
  // BARU (9 Sep 2026, permintaan operator) -- 🖥️ Mode Layar umum:
  // Welcome (sebelum acara mulai) & Next Up ("SELANJUTNYA" di antara
  // sesi). Kirim { type:"modescreen", kind, eyebrow, title, subtitle,
  // bullets, endAt } ke Layar 2 -- lihat showModeScreen() di
  // present.html. TIDAK menyentuh Kumpulan Ayat sama sekali -- tombol
  // cepat ini berdiri sendiri, terpisah dari Collections (walau bisa
  // JUGA diselipkan ke Kumpulan Ayat lewat item type "modescreen",
  // lihat js/collections.js).
  // ------------------------------------------------------------
  // BARU (9 Sep 2026, permintaan operator) -- bawaan per "Jenis Layar"
  // (dipakai wireModeScreenTab() di bawah, DAN dijadikan acuan label
  // ikon di collectionItemRef()/js/app.js & exportCollectionAsText()/
  // js/collections.js supaya 1 daftar ini SATU-SATUNYA sumber kebenaran
  // -- kalau nanti mau nambah jenis lagi, cukup tambah di sini +
  // MODE_SCREEN_KIND_META di present.html (untuk warna Layar 2), tidak
  // perlu ubah banyak tempat lain).
  // allowCountdown = jenis yang wajar punya "durasi" (Welcome menunggu
  // jam mulai, Istirahat & Olahraga menunggu jam selesai) -- Next Up/Ice
  // Breaker/Renungan Malam sengaja TIDAK ditawari supaya form tidak
  // membingungkan untuk kasus yang durasinya biasanya cair.
  const MODE_SCREEN_KIND_META = {
    welcome: { icon: "👋", label: "Welcome", allowCountdown: true, defaultTitle: "SELAMAT DATANG", defaultSubtitlePh: "mis. Retret Pemuda 2026" },
    nextup: { icon: "➡️", label: "Next Up", allowCountdown: false, defaultTitle: "", defaultSubtitlePh: "mis. Retret Pemuda 2026" },
    istirahat: { icon: "☕", label: "Istirahat", allowCountdown: true, defaultTitle: "JAM ISTIRAHAT", defaultSubtitlePh: "mis. Kembali jam 10:30" },
    icebreaker: { icon: "🎉", label: "Ice Breaker", allowCountdown: false, defaultTitle: "ICE BREAKER", defaultSubtitlePh: "mis. Games seru sebelum lanjut" },
    olahraga: { icon: "🏃", label: "Olahraga", allowCountdown: true, defaultTitle: "WAKTUNYA GERAK", defaultSubtitlePh: "mis. Senam pagi bersama" },
    renungan: { icon: "🙏", label: "Renungan Malam", allowCountdown: false, defaultTitle: "RENUNGAN MALAM", defaultSubtitlePh: "mis. Mari hening sejenak" },
    // BARU (9 Sep 2026, sesi ke-9, permintaan operator "info waktunya
    // foto bersama") -- allowCountdown:true karena biasanya ada jeda
    // singkat sebelum semua orang siap posisi/berkumpul untuk foto.
    foto: { icon: "📸", label: "Foto Bersama", allowCountdown: true, defaultTitle: "WAKTUNYA FOTO BERSAMA!", defaultSubtitlePh: "mis. Kumpul di depan panggung" },
  };
  window.MODE_SCREEN_KIND_META = MODE_SCREEN_KIND_META; // dibaca app.js/collections.js untuk label ikon

  function wireModeScreenTab() {
    let msKind = "welcome";
    // BARU (9 Sep 2026) -- dipakai untuk tahu apakah isi kolom Judul
    // SAAT INI adalah bawaan otomatis (belum diedit operator) atau
    // sudah diketik manual -- kalau masih bawaan, boleh ditimpa dengan
    // bawaan jenis baru saat operator ganti tombol; kalau sudah diketik
    // manual, JANGAN ditimpa (operator tidak mau tulisannya hilang).
    let lastAutoTitle = "";
    if (el("psModeScreenKindRow")) {
      el("psModeScreenKindRow").querySelectorAll("[data-ms-kind]").forEach((btn) => {
        btn.addEventListener("click", () => {
          msKind = btn.dataset.msKind;
          el("psModeScreenKindRow").querySelectorAll("[data-ms-kind]").forEach((b) => b.classList.remove("active"));
          btn.classList.add("active");
          const meta = MODE_SCREEN_KIND_META[msKind] || MODE_SCREEN_KIND_META.welcome;
          // Hitung mundur cuma ditawarkan untuk jenis yang punya "durasi"
          // wajar (lihat allowCountdown di MODE_SCREEN_KIND_META di atas).
          const cdRow = el("psModeScreenCountdownOn");
          const cdWrap = cdRow ? cdRow.closest("label") : null;
          if (cdWrap) cdWrap.style.display = meta.allowCountdown ? "flex" : "none";
          if (el("psModeScreenCountdownTime")) el("psModeScreenCountdownTime").style.display = (meta.allowCountdown && cdRow && cdRow.checked) ? "block" : "none";
          // Isi Judul otomatis (kalau belum diedit manual) + placeholder
          // Subjudul contoh, supaya operator bisa langsung pencet
          // "▶️ Tampilkan" tanpa mengetik apa-apa untuk preset ini.
          const titleInput = el("psModeScreenTitle");
          if (titleInput && meta.defaultTitle && (titleInput.value.trim() === "" || titleInput.value === lastAutoTitle)) {
            titleInput.value = meta.defaultTitle;
            lastAutoTitle = meta.defaultTitle;
          }
          const subtitleInput = el("psModeScreenSubtitle");
          if (subtitleInput && meta.defaultSubtitlePh) subtitleInput.placeholder = meta.defaultSubtitlePh;
        });
      });
    }
    if (el("psModeScreenCountdownOn")) {
      el("psModeScreenCountdownOn").addEventListener("change", () => {
        if (el("psModeScreenCountdownTime")) el("psModeScreenCountdownTime").style.display = el("psModeScreenCountdownOn").checked ? "block" : "none";
      });
    }
    function buildModeScreenPayload() {
      const title = (el("psModeScreenTitle") && el("psModeScreenTitle").value.trim()) || "";
      const subtitle = (el("psModeScreenSubtitle") && el("psModeScreenSubtitle").value.trim()) || "";
      const bulletsRaw = (el("psModeScreenBullets") && el("psModeScreenBullets").value) || "";
      const bullets = bulletsRaw.split("\n").map((s) => s.trim()).filter(Boolean);
      // BARU (9 Sep 2026, permintaan operator) -- "Layar Istirahat
      // Lengkap": baris "➡️ Selanjutnya: ..." digabung dalam layar yang
      // SAMA (lihat #msNextLabel di present.html), bukan layar Next Up
      // terpisah -- supaya operator tidak perlu bolak-balik 2 layar
      // (jam mundur istirahat, lalu ganti manual ke Next Up) untuk 1
      // maksud yang sama.
      const nextLabel = (el("psModeScreenNextLabel") && el("psModeScreenNextLabel").value.trim()) || "";
      let endAt = null;
      const kindMeta = MODE_SCREEN_KIND_META[msKind] || MODE_SCREEN_KIND_META.welcome;
      if (kindMeta.allowCountdown && el("psModeScreenCountdownOn") && el("psModeScreenCountdownOn").checked) {
        const timeVal = el("psModeScreenCountdownTime") && el("psModeScreenCountdownTime").value; // "HH:MM"
        if (timeVal) {
          const [hh, mm] = timeVal.split(":").map(Number);
          const target = new Date();
          target.setHours(hh, mm, 0, 0);
          if (target.getTime() < Date.now()) target.setDate(target.getDate() + 1); // sudah lewat hari ini -> anggap besok
          endAt = target.getTime();
        }
      }
      return { type: "modescreen", kind: msKind, title, subtitle, bullets, nextLabel, endAt };
    }
    if (el("psModeScreenShowBtn")) {
      el("psModeScreenShowBtn").addEventListener("click", () => {
        const payload = buildModeScreenPayload();
        if (!payload.title) { alert("Isi judul dulu (mis. \"SELAMAT DATANG\" atau nama sesi berikutnya)."); return; }
        rawPost(payload);
      });
    }
    if (el("psModeScreenStopBtn")) {
      el("psModeScreenStopBtn").addEventListener("click", () => rawPost({ type: "modescreen", action: "stop" }));
    }
    // BARU (9 Sep 2026) -- selipkan Welcome/Next Up ke Kumpulan Ayat
    // (tanpa hitung mundur, lihat catatan addModeScreenToCollection()).
    if (el("psModeScreenSaveBtn")) {
      el("psModeScreenSaveBtn").addEventListener("click", async () => {
        const payload = buildModeScreenPayload();
        if (!payload.title) { alert("Isi judul dulu sebelum menyimpan."); return; }
        if (typeof promptCollectionName !== "function" || typeof addModeScreenToCollection !== "function") return;
        const name = await promptCollectionName();
        if (!name) return;
        const username = typeof currentUser !== "undefined" ? currentUser : null;
        addModeScreenToCollection(username, name, payload);
        if (typeof renderCollectionSelect === "function") renderCollectionSelect();
        if (el("psModeScreenSaveStatus")) {
          el("psModeScreenSaveStatus").textContent = `✅ Tersimpan ke kumpulan "${name}".`;
          setTimeout(() => { if (el("psModeScreenSaveStatus")) el("psModeScreenSaveStatus").textContent = ""; }, 4000);
        }
      });
    }
  }

  // ------------------------------------------------------------
  // BARU (9 Sep 2026, permintaan operator) -- 🎉 Efek Panggung: reaksi
  // visual (confetti/emoji terbang) & efek suara 1-tombol. SENGAJA
  // dibuat "tembak dan lupa" (fire-and-forget, tidak ada tombol
  // "Hentikan" terpisah seperti Timer/Mode Layar) -- Layar 2 sendiri
  // yang membersihkan animasinya setelah beberapa detik (lihat
  // playEffectVisual_()/playEffectSound_() di present.html), supaya
  // operator bisa pencet berkali-kali beruntun tanpa mikir status
  // hidup/mati. Payload: { type:"effect", effect:"confetti" } atau
  // { type:"effect", effect:"emoji", emoji:"👏" } untuk reaksi visual,
  // dan { type:"sound", sound:"drumroll" } dst untuk efek suara --
  // dipisah type-nya (bukan disatukan ke "effect") supaya nanti kalau
  // mau efek suara TANPA visual atau sebaliknya tetap gampang.
  // BARU (11 Sep 2026, langkah 4 STATUS-PUSTAKA-MEDIA.md, bagian 13b
  // RENCANA-PUSTAKA-MEDIA-FAVORIT.md) -- grid tombol "🔊 Efek Suara"
  // sekarang gabungan SoundFX.LIST (bawaan, selalu ada) + hasil
  // `media_list?jenis=sound` (kontribusi gembala+ lewat Pustaka Media,
  // js/media-library.js), DIRENDER PAKAI FUNGSI/GAYA TOMBOL YANG SAMA
  // (SoundFX.renderButtons()-style: class "chip-btn small", teks
  // "emoji label") supaya TIDAK ADA beda visual antara efek bawaan &
  // kontribusi kecuali sumber datanya -- TIDAK mendesain ulang tab ini
  // sama sekali, cuma menambah isi ke grid tombol yang SUDAH ADA
  // (#psSoundEffectsGrid) + 1 tombol "➕ Tambah" di ujungnya.
  //
  // Tombol efek KONTRIBUSI (bukan bawaan) dibedakan lewat data-sound
  // berformat "ml:<id>" (supaya tidak pernah tabrakan dengan key bawaan
  // di SOUND_FX_LIST) + data-sound-src berisi link-nya -- listener klik
  // di bawah (wireEffectsTab(), lewat delegasi 1 listener di level grid
  // supaya otomatis "kepasang" ke tombol yang dibangun ulang tiap
  // renderSoundEffectsGrid_() dipanggil, tanpa perlu re-bind manual)
  // mengirim payload TAMBAHAN `src` kalau ada -- present.html (listener
  // "message") memutar lewat SoundFX.playUrl(src) kalau `src` terisi,
  // atau SoundFX.play(sound) seperti biasa kalau tidak (lihat
  // SoundFX.playUrl(), js/soundfx.js).
  //
  // Dipanggil ULANG (bukan cuma sekali di wireEffectsTab()) tiap kali
  // "➕ Tambah" berhasil menyimpan efek baru (lewat onSaved), supaya
  // efek yang baru ditambah LANGSUNG muncul tanpa perlu tutup-buka tab.
  async function renderSoundEffectsGrid_() {
    const grid = el("psSoundEffectsGrid");
    if (!grid) return;
    grid.innerHTML = "";
    if (typeof SoundFX !== "undefined") {
      SoundFX.renderButtons(grid, { className: "chip-btn small", dataAttr: "sound" });
    }
    // Efek suara KONTRIBUSI dari Pustaka Media -- hanya dimuat kalau
    // backend sudah disetel (CONFIG.MEDIA_LIBRARY_APPS_SCRIPT_URL) &
    // operator ini memang boleh melihat tab "🔊 Efek Suara" di Pustaka
    // Media (level sama, MediaLibrary.canSeeSound()) -- kalau tidak,
    // grid tetap tampil APA ADANYA (cuma efek bawaan) seperti sebelum
    // langkah ini dikerjakan, tidak rusak/kosong.
    if (typeof MediaLibrary !== "undefined" && MediaLibrary.Sync && MediaLibrary.Sync.enabled() && MediaLibrary.canSeeSound()) {
      try {
        // BARU (3 Okt 2026) -- offline: pakai daftar efek suara tersimpan (tombol tampil,
        // tapi bunyinya butuh internet). Online: daftar terbaru dari Pustaka Media.
        let items;
        try { items = await MediaLibrary.Sync.list({ jenis: "sound" }); }
        catch (e) {
          const c = await MediaLibrary.Sync.cachedList({ jenis: "sound" });
          if (!c || !c.items) throw e;
          items = c.items;
        }
        items.forEach((item) => {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "chip-btn small";
          btn.textContent = "🔊 " + (item.nama || "Efek");
          btn.title = "Efek suara kontribusi (Pustaka Media)" + (item.diuploadOleh ? " -- diunggah " + item.diuploadOleh : "");
          btn.dataset.sound = "ml:" + item.id;
          // PERBAIKAN (12 Sep 2026) -- item.link ditebak/diubah dulu
          // lewat MediaLibrary.resolvePlayableUrl() (link Drive "share"
          // biasa -> bentuk unduhan langsung) SEBELUM dikirim ke Layar 2,
          // supaya efek suara kontribusi dari Google Drive benar-benar
          // BERSUARA di sana, bukan cuma diam (lihat komentar lengkap di
          // js/media-library.js, playItem_() & resolvePlayableUrl_()).
          btn.dataset.soundSrc = (typeof MediaLibrary !== "undefined" && MediaLibrary.resolvePlayableUrl) ? MediaLibrary.resolvePlayableUrl(item.link) : item.link;
          grid.appendChild(btn);
        });
      } catch (err) {
        // Gagal ambil kontribusi (mis. offline) -- diamkan, efek bawaan
        // di atas TETAP tampil & tetap bisa dipakai seperti biasa.
      }
    }
    // "➕ Tambah" -- HANYA gembala+ (MediaLibrary.canAddMedia(), level
    // SAMA dengan tombol "➕ Tambah" di tab "🔊 Efek Suara" Pustaka
    // Media) -- membuka form Pustaka Media APA ADANYA (openAddForm_,
    // dipakai ulang, TIDAK ADA form/kode duplikat), jenis dikunci
    // "sound" (tab tempat tombol ini ditekan, sesuai bagian 14.3
    // RENCANA-...md), bawaan visibility "Hanya saya" (bagian 12.2).
    if (typeof MediaLibrary !== "undefined" && MediaLibrary.Sync && MediaLibrary.Sync.enabled() && MediaLibrary.canAddMedia && MediaLibrary.canAddMedia()) {
      const addBtn = document.createElement("button");
      addBtn.type = "button";
      addBtn.className = "chip-btn small";
      addBtn.id = "psSoundEffectsAddBtn";
      addBtn.textContent = "➕ Tambah";
      addBtn.addEventListener("click", () => {
        MediaLibrary.openAddForm({ jenis: "sound", defaultVisibility: "me", onSaved: () => renderSoundEffectsGrid_() });
      });
      grid.appendChild(addBtn);
    }
  }

  function wireEffectsTab() {
    // Delegasi 1 listener di level grid (bukan per-tombol lewat
    // querySelectorAll seperti sebelumnya) -- supaya tombol efek
    // KONTRIBUSI yang baru ditambahkan (renderSoundEffectsGrid_()
    // dipanggil ulang lewat onSaved di atas, membangun ulang ISI grid)
    // tetap otomatis "kepasang" tanpa perlu re-bind manual tiap render
    // ulang. `dataset.wired` mencegah listener dobel kalau wireEffectsTab()
    // sampai terpanggil lebih dari 1x (seharusnya cuma 1x dari init(),
    // tapi aman dijaga).
    const soundGrid = el("psSoundEffectsGrid");
    if (soundGrid && !soundGrid.dataset.wired) {
      soundGrid.dataset.wired = "1";
      soundGrid.addEventListener("click", (e) => {
        const btn = e.target.closest("[data-sound]");
        if (!btn) return;
        rawPost({ type: "sound", sound: btn.dataset.sound, src: btn.dataset.soundSrc || undefined });
      });
    }
    renderSoundEffectsGrid_();
    document.querySelectorAll("[data-effect]").forEach((btn) => {
      btn.addEventListener("click", () => rawPost({ type: "effect", effect: btn.dataset.effect }));
    });
    document.querySelectorAll("[data-effect-emoji]").forEach((btn) => {
      btn.addEventListener("click", () => rawPost({ type: "effect", effect: "emoji", emoji: btn.dataset.effectEmoji }));
    });
    // BARU (9 Sep 2026, sesi ke-9, permintaan operator "seru nama Tuhan") --
    // teks BESAR berkilau di tengah layar, "tembak dan lupa" sama seperti
    // efek lain di atas -- payload TERPISAH ("shout", bukan "effect")
    // supaya tidak tercampur alur emoji/confetti yang generiknya beda
    // (lihat playShout_() di present.html).
    // BARU (12 Sep 2026, permintaan operator "bisa ganti warna") --
    // warna terpilih (bawaan "yellow", SAMA seperti sebelum ada
    // pilihan warna sama sekali) disimpan per perangkat & disorot di
    // #psShoutColorRow supaya operator ingat pilihan terakhir.
    const SHOUT_COLOR_KEY = "ps_shout_color_v1";
    let shoutColor_ = localStorage.getItem(SHOUT_COLOR_KEY) || "yellow";
    function markActiveShoutColor_() {
      document.querySelectorAll("[data-shout-color]").forEach((b) => {
        b.classList.toggle("active", b.dataset.shoutColor === shoutColor_);
      });
    }
    document.querySelectorAll("[data-shout-color]").forEach((btn) => {
      btn.addEventListener("click", () => {
        shoutColor_ = btn.dataset.shoutColor;
        localStorage.setItem(SHOUT_COLOR_KEY, shoutColor_);
        markActiveShoutColor_();
      });
    });
    markActiveShoutColor_();
    // BARU (book184) -- 🎉 Efek Layar Ria (js/fun-fx.js): tombol dibangun FunFX, dikirim ke Layar 2.
    if (typeof FunFX !== "undefined" && el("psFunFxGrid")) {
      FunFX.renderStudioControls(el("psFunFxGrid"), (name, o) => {
        if (name === "stop") { window.__psStopAllFx(); return; } // book195: Hentikan = semua efek + suara + lagu + bel
        if (name === "img-bounce") { rawPost({ type: "funfx", name, img: (o && o.img) || "", iopt: (o && o.iopt) || (FunFX.getImgOpts ? FunFX.getImgOpts() : undefined) }); return; } // book249: gambar upload memantul
        if (name === "vmute") { rawPost({ type: "funfx", name: "vmute", mute: !!(o && o.mute) }); return; } // book201: mute/unmute suara kendaraan langsung
        if (name === "word-custom" && !(o && o.text)) { const t = prompt("Tulisan timbul apa? (mis. Puji Tuhan, Selamat Natal)"); if (!t || !t.trim()) return; o = Object.assign({}, o, { text: t.trim() }); } // book198
        if (name === "ping") { // book196: cek versi berkas yang termuat di Layar 2
          window.__psFxPingWait = setTimeout(() => { if (FunFX.showStatus) FunFX.showStatus("⚠️ Layar 2 tidak menjawab: present.html di Layar 2 masih versi lama (belum di-upload / masih cache), atau Layar 2 belum dibuka. Upload ulang semua berkas lalu muat ulang Layar 2 dengan Ctrl+Shift+R.", false); }, 2500);
          rawPost({ type: "funfx", name: "ping" });
          return;
        }
        rawPost({ type: "funfx", name, src: (o && o.src) || "", text: (o && o.text) || "", seconds: (o && o.seconds) || 12, wstyle: typeof FunFX.getWordStyle === "function" ? FunFX.getWordStyle() : undefined, apos: typeof FunFX.getAmenPos === "function" ? FunFX.getAmenPos() : undefined, vopt: typeof FunFX.getVehicleOpts === "function" ? FunFX.getVehicleOpts() : undefined });
      });
    }
    if (typeof FunFX !== "undefined" && FunFX.renderTimerEndControls && el("psTimerEndFx")) FunFX.renderTimerEndControls(el("psTimerEndFx")); // book249: gambar saat timer selesai
    document.querySelectorAll("[data-shout]").forEach((btn) => {
      btn.addEventListener("click", () => rawPost({ type: "shout", text: btn.dataset.shout, color: shoutColor_ }));
    });
    // BARU (9 Sep 2026, sesi ke-9, permintaan operator "break time,
    // lonceng, sebagai pintasan cepat offline") -- 2 tombol yang TIDAK
    // menyimpan state baru, cuma memicu ULANG alur yang sudah ada:
    // "☕ Break Time" mengirim payload "modescreen" langsung dengan judul
    // bawaan MODE_SCREEN_KIND_META.istirahat (TIDAK menyentuh/membaca isi
    // form di tab "🖥️ Mode & Peta" -- kalau operator sudah mengetik judul/
    // poin sendiri di sana, itu TIDAK ikut terpakai/tertimpa di sini,
    // sengaja dibuat berdiri sendiri supaya aman dipencet kapan saja
    // tanpa efek samping ke tab lain). "🔔 Bel Cepat" membunyikan bel
    // PERTAMA di CONFIG.BELL_SOUNDS (sama seperti Alt+1 di Bel Cepat).
    if (el("psQuickBreakBtn")) {
      el("psQuickBreakBtn").addEventListener("click", () => {
        const meta = (typeof MODE_SCREEN_KIND_META !== "undefined" && MODE_SCREEN_KIND_META.istirahat) || { defaultTitle: "JAM ISTIRAHAT" };
        rawPost({ type: "modescreen", kind: "istirahat", title: meta.defaultTitle, subtitle: "", bullets: [], nextLabel: "", endAt: null });
        renderStudioPreview({ type: "modescreen", kind: "istirahat", title: meta.defaultTitle });
      });
    }
    if (el("psQuickBellBtn")) {
      el("psQuickBellBtn").addEventListener("click", () => {
        const bells = getBellChoices_();
        rawPost({ type: "bell", action: "ring", key: bells[0].key });
      });
    }
    wireFocusModeToggle();
    wireCornerLogo_(); // book178
  }

  // BARU (26 Sep 2026, permintaan operator "efek dilarang lihat HP/bicara
  // selama Beribadah -- tapi BUKAN efek sekali tembak, harus muncul TERUS
  // seperti logo") -- toggle nyala/mati badge PERSISTEN #focusModeBadge di
  // present.html, lewat payload {type:"focusmode", on:true/false}. BEDA
  // dari semua tombol lain di wireEffectsTab() di atas (semuanya
  // fire-and-forget): status disimpan (localStorage, pola SAMA seperti
  // ytCaptionsEnabled/YT_CAPTIONS_KEY di atas) supaya tombolnya sendiri
  // tetap menunjukkan status terakhir (nyala/mati) walau Studio
  // ditutup-buka lagi, & present.html (lewat OVERLAY_TYPES + lastFocusMode_
  // di js/presentation.js) otomatis mengirim ulang status ini kalau Layar 2
  // dibuka ulang -- jadi badge-nya benar-benar "menempel" seperti logo.
  // DIUBAH (27 Sep 2026, permintaan operator "mau bisa hide/show larangan
  // bicara terpisah dari larangan HP") -- dulu 1 tombol/1 key localStorage
  // untuk 2 ikon sekaligus (FOCUS_MODE_KEY + focusModeOn_), sekarang
  // PECAH jadi 2 tombol & 2 key localStorage independen (HP & Bicara),
  // tiap tombol punya status nyala/mati sendiri-sendiri. Payload yang
  // dikirim ke Layar 2 SEKARANG mengirim status GABUNGAN tiap kali salah
  // satu ditekan ({type:"focusmode", hp, bicara}) supaya present.html
  // (lihat handler data.type==="focusmode") selalu tahu status LENGKAP
  // kedua ikon, bukan cuma yang baru ditekan.
  const FOCUS_MODE_HP_KEY = "bible_app_focusmode_hp_v1";
  const FOCUS_MODE_BICARA_KEY = "bible_app_focusmode_bicara_v1";
  let focusModeHpOn_ = localStorage.getItem(FOCUS_MODE_HP_KEY) === "1";
  let focusModeBicaraOn_ = localStorage.getItem(FOCUS_MODE_BICARA_KEY) === "1";
  function sendFocusModeState_() {
    rawPost({ type: "focusmode", hp: focusModeHpOn_, bicara: focusModeBicaraOn_ });
  }
  function wireFocusModeToggle() {
    const hpBtn = el("psFocusModeToggleBtn");
    if (hpBtn && !hpBtn.dataset.wired) {
      hpBtn.dataset.wired = "1";
      hpBtn.addEventListener("click", () => {
        focusModeHpOn_ = !focusModeHpOn_;
        try { localStorage.setItem(FOCUS_MODE_HP_KEY, focusModeHpOn_ ? "1" : "0"); } catch (e) {}
        sendFocusModeState_();
        markFocusModeBtn_();
      });
    }
    const bicaraBtn = el("psFocusModeBicaraToggleBtn");
    if (bicaraBtn && !bicaraBtn.dataset.wired) {
      bicaraBtn.dataset.wired = "1";
      bicaraBtn.addEventListener("click", () => {
        focusModeBicaraOn_ = !focusModeBicaraOn_;
        try { localStorage.setItem(FOCUS_MODE_BICARA_KEY, focusModeBicaraOn_ ? "1" : "0"); } catch (e) {}
        sendFocusModeState_();
        markFocusModeBtn_();
      });
    }
    markFocusModeBtn_();
  }

  // BARU (18 Okt 2026, book178, permintaan operator) -- 🖼️ Logo Pojok Kiri Atas ("Warta Gereja") di Layar 2.
  // Pola SAMA seperti toggle Larangan HP/Bicara di atas: status (nyala, ukuran, kepekatan) disimpan di localStorage,
  // dikirim lewat rawPost({type:"cornerlogo"}) dan dikirim ulang otomatis kalau Layar 2 dibuka ulang
  // (lastCornerLogo_ di js/presentation.js). Transparan, persisten, z-index di atas semua tulisan (present.html #cornerLogo).
  const CORNER_LOGO_ON_KEY = "bible_app_cornerlogo_on_v1";
  const CORNER_LOGO_SIZE_KEY = "bible_app_cornerlogo_size_v1";
  const CORNER_LOGO_OPACITY_KEY = "bible_app_cornerlogo_opacity_v1";
  function cornerLogoState_() {
    let on = false, size = 16, opacity = 100;
    try {
      on = localStorage.getItem(CORNER_LOGO_ON_KEY) === "1";
      size = parseInt(localStorage.getItem(CORNER_LOGO_SIZE_KEY), 10) || 16;
      opacity = parseInt(localStorage.getItem(CORNER_LOGO_OPACITY_KEY), 10) || 100;
    } catch (e) { /* pakai bawaan */ }
    size = Math.max(5, Math.min(40, size));
    opacity = Math.max(20, Math.min(100, opacity));
    return { on, size, opacity };
  }
  function sendCornerLogo_() {
    const st = cornerLogoState_();
    rawPost({ type: "cornerlogo", on: st.on, size: st.size, opacity: st.opacity / 100 });
  }
  function wireCornerLogo_() {
    const btn = el("psCornerLogoToggleBtn");
    const sizeEl = el("psCornerLogoSize"), opEl = el("psCornerLogoOpacity");
    if (!btn || btn.dataset.wired) return;
    btn.dataset.wired = "1";
    const st = cornerLogoState_();
    if (sizeEl) sizeEl.value = String(st.size);
    if (opEl) opEl.value = String(st.opacity);
    const paint = () => {
      const s = cornerLogoState_();
      btn.classList.toggle("active", s.on);
      btn.textContent = s.on ? "✅ Logo Pojok AKTIF (klik utk matikan)" : "🖼️ Tampilkan Logo Pojok";
      const sv = el("psCornerLogoSizeVal"), ov = el("psCornerLogoOpacityVal");
      if (sv) sv.textContent = s.size + "%";
      if (ov) ov.textContent = s.opacity + "%";
    };
    btn.addEventListener("click", () => {
      const on = !cornerLogoState_().on;
      try { localStorage.setItem(CORNER_LOGO_ON_KEY, on ? "1" : "0"); } catch (e) {}
      sendCornerLogo_(); paint();
    });
    if (sizeEl) sizeEl.addEventListener("input", () => {
      try { localStorage.setItem(CORNER_LOGO_SIZE_KEY, String(sizeEl.value)); } catch (e) {}
      sendCornerLogo_(); paint();
    });
    if (opEl) opEl.addEventListener("input", () => {
      try { localStorage.setItem(CORNER_LOGO_OPACITY_KEY, String(opEl.value)); } catch (e) {}
      sendCornerLogo_(); paint();
    });
    paint();
    if (st.on) sendCornerLogo_(); // status tersimpan -> ikut tayang begitu Layar 2 ada
  }

  function markFocusModeBtn_() {
    const hpBtn = el("psFocusModeToggleBtn");
    if (hpBtn) {
      hpBtn.classList.toggle("active", focusModeHpOn_);
      hpBtn.textContent = focusModeHpOn_ ? "✅ Larangan HP AKTIF (klik utk matikan)" : "🚫 Tampilkan Larangan Lihat HP";
    }
    const bicaraBtn = el("psFocusModeBicaraToggleBtn");
    if (bicaraBtn) {
      bicaraBtn.classList.toggle("active", focusModeBicaraOn_);
      bicaraBtn.textContent = focusModeBicaraOn_ ? "✅ Larangan Bicara AKTIF (klik utk matikan)" : "🗣️ Tampilkan Larangan Bicara";
    }
  }

  // ------------------------------------------------------------
  // 🎡 Roda Undian -- DIPINDAH (15 Sep 2026) ke js/games/roda-putar.js
  // sebagai modul "Game Offline" pertama. Lihat window.GameOffline di
  // bawah file ini untuk cara modul game mendaftar diri, dan init()
  // (GameOffline.wireAll() / GameOffline.handleMessage()) untuk cara
  // mereka dipanggil. Kode lama (wireWheelTab/handleWheelResult_) TIDAK
  // diubah, cuma dipindah + dibungkus modul sendiri.
  // ------------------------------------------------------------

  // ------------------------------------------------------------
  // BARU (9 Sep 2026, permintaan operator) -- 🗺️ Peta Interaktif,
  // dibuat REUSABLE lintas acara (bukan cuma 1 lokasi): operator
  // mengunggah gambar peta APA SAJA (venue, kota, negara), lalu
  // menaruh pin dengan KLIK LANGSUNG di atas gambar pratinjau (bukan
  // saya tebak koordinat dari file) -- tiap pin cuma butuh label
  // singkat. Kumpulan peta (tiap peta = { id, name, imageDataUrl,
  // pins:[{id,label,xPct,yPct}] }) disimpan di localStorage perangkat
  // ini (MAPS_KEY di bawah) supaya siap dipakai lagi acara berikutnya
  // tanpa mengunggah ulang -- lihat ROADMAP-drive-sync.md untuk
  // rencana lanjut memindahkannya ke Google Sheet/Drive (sinkron
  // lintas perangkat) seperti sync.js, BELUM dikerjakan di versi ini.
  //
  // Dikirim ke Layar 2 sebagai { type:"map", action:"show", imageUrl,
  // pins } (tampilkan peta) lalu { type:"map", action:"focus", pin }
  // per klik pin di daftar (Layar 2 melakukan animasi zoom/pan ke
  // titik itu) -- lihat showMap()/focusMapPin() di present.html.
  // ------------------------------------------------------------
  // BARU (9 Sep 2026, permintaan operator) -- 🌐 Ambil Peta Dasar dari
  // Online: cari & unduh gambar peta Indonesia POLOS dari Wikimedia
  // Commons (API publik, CORS terbuka, tanpa API key -- sumbernya
  // bebas lisensi/domain publik, BUKAN hasil AI menggambar ulang).
  // Hasilnya disimpan sebagai map.imageDataUrl PERSIS seperti hasil
  // unggah manual -- jadi cuma butuh internet SEKALI saat menekan
  // tombol ini; setelah itu tersimpan di localStorage & bisa dipakai
  // offline terus seperti gambar peta lainnya (kalibrasi, pin, dst
  // semuanya tetap jalan tanpa perubahan). Fungsi murni (module-level,
  // bukan dalam closure wireMapTab()) supaya gampang dites/dipakai ulang.
  // DIPERBAIKI (10 Sep 2026, permintaan operator "cari tidak bisa harus
  // upload") -- sebelumnya HANYA mengandalkan 1 pencarian teks bebas
  // ("Indonesia blank location map") dan langsung pakai hasil PERTAMA
  // apa adanya -- kalau hasil pertama itu bukan gambar peta polos yang
  // valid (mis. berkas SVG rusak/redirect/terlalu besar), operator
  // terjebak "gagal" tanpa tahu ada pilihan lain, jadi harus unggah
  // manual. Sekarang dicoba BERURUTAN: (1) daftar judul berkas Wikimedia
  // Commons yang SUDAH DIKETAHUI berupa peta lokasi Indonesia polos
  // (diverifikasi memang ada & dipakai luas di Commons/Wikipedia), diambil
  // LANGSUNG lewat imageinfo (tanpa pencarian teks -- lebih pasti kena),
  // lalu (2) kalau SEMUA itu gagal (mis. berkas dipindah/dihapus), baru
  // jatuh ke pencarian teks bebas seperti sebelumnya sebagai cadangan
  // terakhir. Tiap kegagalan (HTTP error, berkas kosong, dst) TIDAK
  // menghentikan proses -- lanjut coba kandidat berikutnya, baru lempar
  // error kalau semua kandidat + pencarian cadangan gagal.
  const ONLINE_BASE_MAP_CANDIDATES_ = [
    "File:Indonesia location map.svg",
    "File:Indonesia_location_map_%28more_islands%29.svg",
    "File:Blank map of Indonesia.svg",
    "File:Indonesia (plain).svg",
  ];
  // BARU (10 Sep 2026, permintaan operator) -- pilihan KE-2: peta yang
  // SUDAH ada nama pulaunya (bukan peta polos), cocok kalau mau langsung
  // ditayangkan apa adanya tanpa perlu ditempeli pin/label sendiri.
  // Diambil dari Wikimedia Commons juga (sumber terbuka, sama seperti
  // kandidat "blank" di atas) -- BUKAN dari Pinterest: 2 link Pinterest
  // yang sebelumnya dicek operator TIDAK BISA dipakai di sini karena (1)
  // Pinterest memblokir pengambilan otomatis dari luar situsnya, dan (2)
  // gambarnya adalah stock illustration/poster berbayar, bukan sumber
  // bebas lisensi seperti Wikimedia -- jadi berisiko hak cipta kalau
  // ditempel permanen ke aplikasi. Kalau operator tetap mau tampilan
  // ala Pinterest itu, unduh manual gambarnya sendiri lalu pakai tombol
  // "Unggah Peta" (drag & drop) di atas -- itu menerima gambar apa saja
  // dari perangkat, tidak lewat jalur online ini.
  const ONLINE_BASE_MAP_CANDIDATES_NAMED_ = [
    "File:Indonesia map with name of islands.png",
  ];
  // BARU (10 Sep 2026, permintaan operator) -- pilihan KE-3: peta gaya
  // "relief" (kontur gunung/warna ketinggian, MIRIP tampilan yang
  // operator suka dari referensi Pinterest/Dreamstime), TAPI diambil
  // dari Wikimedia Commons yang berlisensi bebas (CC BY-SA 3.0) --
  // BUKAN dari Dreamstime/Pinterest: gambar yang operator kirim sendiri
  // (lihat obrolan) punya watermark "dreamstime" tercetak di gambarnya
  // sendiri -- itu foto stok berbayar, TIDAK bisa dijadikan aset tetap
  // aplikasi (selain soal hak cipta, watermark-nya akan ikut tampil ke
  // jemaat di layar). File Wikimedia ini kualitas/gayanya setara, cuma
  // beda sumber saja, dan aman dipakai berulang.
  const ONLINE_BASE_MAP_CANDIDATES_RELIEF_ = [
    "File:Indonesia relief location map.jpg",
  ];
  async function fetchWikimediaFileByTitle_(title) {
    const infoUrl = "https://commons.wikimedia.org/w/api.php?action=query&titles=" +
      encodeURIComponent(title) + "&prop=imageinfo&iiprop=url&iiurlwidth=2000&format=json&origin=*";
    const infoRes = await fetch(infoUrl);
    if (!infoRes.ok) throw new Error("HTTP " + infoRes.status);
    const infoJson = await infoRes.json();
    const pages = (infoJson.query && infoJson.query.pages) || {};
    const page = Object.values(pages)[0];
    if (!page || page.missing !== undefined) throw new Error("berkas tidak ditemukan");
    const info = page.imageinfo && page.imageinfo[0];
    const fileUrl = info && (info.thumburl || info.url);
    if (!fileUrl) throw new Error("URL gambar tidak terbaca");
    const imgRes = await fetch(fileUrl);
    if (!imgRes.ok) throw new Error("gagal unduh gambar (HTTP " + imgRes.status + ")");
    const blob = await imgRes.blob();
    if (!blob || blob.size < 200) throw new Error("gambar yang diunduh kosong/rusak");
    const dataUrl = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(reader.error);
      reader.readAsDataURL(blob);
    });
    return { dataUrl, title: page.title || title, fileUrl };
  }
  // DIPERBARUI (10 Sep 2026, permintaan operator) -- sekarang menerima
  // `choiceKey` ("blank" | "named_islands") supaya operator bisa MEMILIH
  // LEBIH DULU (lewat dropdown #psMapOnlineChoice di index.html) peta
  // yang mana yang mau diambil, bukan cuma auto-pilih hasil pertama yang
  // kebetulan berhasil dari daftar "blank" seperti sebelumnya. Kosong/
  // tidak dikenal -> tetap default ke "blank" (perilaku lama, aman untuk
  // pemanggilan lama yang belum kirim parameter ini).
  async function fetchOnlineBaseMap_(choiceKey) {
    const candidates = choiceKey === "named_islands"
      ? ONLINE_BASE_MAP_CANDIDATES_NAMED_
      : choiceKey === "relief"
      ? ONLINE_BASE_MAP_CANDIDATES_RELIEF_
      : ONLINE_BASE_MAP_CANDIDATES_;
    const attempts = [];
    for (const title of candidates) {
      try {
        return await fetchWikimediaFileByTitle_(title);
      } catch (e) {
        attempts.push(title + ": " + (e && e.message ? e.message : "gagal"));
      }
    }
    // Cadangan terakhir: pencarian teks bebas, coba SEMUA hasil (bukan
    // cuma yang pertama) sampai ada yang berhasil diunduh utuh. Kata
    // kunci pencarian ikut menyesuaikan pilihan operator.
    try {
      const searchTerm = choiceKey === "named_islands"
        ? "Indonesia map name of islands"
        : choiceKey === "relief"
        ? "Indonesia relief location map"
        : "Indonesia blank location map";
      const searchUrl = "https://commons.wikimedia.org/w/api.php?action=query&list=search&srsearch=" +
        encodeURIComponent(searchTerm) + "&srnamespace=6&srlimit=5&format=json&origin=*";
      const searchRes = await fetch(searchUrl);
      if (!searchRes.ok) throw new Error("pencarian gagal (HTTP " + searchRes.status + ")");
      const searchJson = await searchRes.json();
      const hits = (searchJson.query && searchJson.query.search) || [];
      for (const hit of hits) {
        try {
          return await fetchWikimediaFileByTitle_(hit.title);
        } catch (e) {
          attempts.push(hit.title + ": " + (e && e.message ? e.message : "gagal"));
        }
      }
    } catch (e) {
      attempts.push("pencarian cadangan: " + (e && e.message ? e.message : "gagal"));
    }
    throw new Error("Semua sumber peta online gagal dicoba (" + attempts.length + " percobaan). Cek koneksi internet, atau unggah gambar peta manual di atas.");
  }
  // BARU (9 Sep 2026, permintaan operator) -- 🎨 Gaya Peta Dasar: filter
  // gambar diproses LANGSUNG di perangkat lewat Canvas
  // (CanvasRenderingContext2D.filter + compositing bawaan browser),
  // BUKAN gambar baru bikinan AI -- jadi selalu offline & instan setelah
  // pertama diproses (hasilnya di-cache di map.styleVariants). "comic"
  // meniru garis tinta dengan melapisi versi grayscale-kontras-tinggi-
  // dibalik (mendekati efek edge) di atas versi warna blok pakai blend
  // "multiply"; "artistic"/"territorial" pakai kombinasi filter warna
  // standar (sepia/saturate/contrast/blur) ala lukisan/atlas tua. Ini
  // APROKSIMASI gaya lewat filter gambar, BUKAN filter AI presisi --
  // cukup untuk suasana visual di layar besar, bukan reproduksi seni.
  function generateMapStyleVariant_(baseDataUrl, style) {
    return new Promise((resolve, reject) => {
      if (style === "normal" || !baseDataUrl) { resolve(baseDataUrl); return; }
      const img = new Image();
      img.onerror = () => reject(new Error("Gagal memuat gambar peta untuk diproses."));
      img.onload = () => {
        try {
          const w = img.naturalWidth, h = img.naturalHeight;
          const canvas = document.createElement("canvas");
          canvas.width = w; canvas.height = h;
          const ctx = canvas.getContext("2d");
          if (style === "comic") {
            ctx.filter = "saturate(2.3) contrast(1.4) brightness(1.04)";
            ctx.drawImage(img, 0, 0, w, h);
            ctx.filter = "grayscale(1) contrast(3.2) brightness(0.92) invert(1)";
            ctx.globalCompositeOperation = "multiply";
            ctx.globalAlpha = 0.55;
            ctx.drawImage(img, 0, 0, w, h);
            ctx.globalAlpha = 1; ctx.globalCompositeOperation = "source-over"; ctx.filter = "none";
          } else if (style === "artistic") {
            ctx.filter = "saturate(1.35) contrast(1.08) brightness(1.03) blur(1.1px) sepia(.08)";
            ctx.drawImage(img, 0, 0, w, h);
            ctx.filter = "none";
          } else if (style === "territorial") {
            ctx.filter = "sepia(.5) contrast(1.15) saturate(1.3) brightness(.97)";
            ctx.drawImage(img, 0, 0, w, h);
            const grad = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * .35, w / 2, h / 2, Math.max(w, h) * .7);
            grad.addColorStop(0, "rgba(0,0,0,0)");
            grad.addColorStop(1, "rgba(40,25,10,.35)");
            ctx.filter = "none";
            ctx.globalCompositeOperation = "multiply";
            ctx.fillStyle = grad;
            ctx.fillRect(0, 0, w, h);
            ctx.globalCompositeOperation = "source-over";
          } else {
            ctx.drawImage(img, 0, 0, w, h);
          }
          resolve(canvas.toDataURL("image/jpeg", 0.87));
        } catch (e) { reject(e); }
      };
      img.src = baseDataUrl;
    });
  }
  // BARU (9 Sep 2026) -- dipakai sendGenericItemLive() saat menayangkan
  // item "map" dari Kumpulan Ayat (referensi mapId -> cari gambar+pin
  // aktualnya di Map Library, localStorage perangkat ini). Baca
  // langsung dari localStorage (bukan lewat closure wireMapTab()) supaya
  // tetap dapat data TERBARU walau operator baru saja mengedit peta itu
  // di tab lain sejak halaman dimuat.
  function getStoredMapById(mapId) {
    if (!mapId) return null;
    try {
      const maps = JSON.parse(localStorage.getItem("bible_app_studio_maps_v1") || "[]");
      return (Array.isArray(maps) ? maps : []).find((m) => m.id === mapId) || null;
    } catch (e) { return null; }
  }
  // BARU (9 Sep 2026) -- versi standalone dari visiblePins() (di dalam
  // wireMapTab()) supaya sendGenericItemLive() (Kumpulan Ayat) juga
  // menghormati checklist kategori terakhir yang disimpan di peta itu,
  // BUKAN selalu mengirim semua pin.
  function visibleMapPins_(map) {
    const active = new Set(map.activeCategories || []);
    return (map.pins || []).filter((p) => !p.category || active.has(p.category));
  }
  // BARU (9 Sep 2026, permintaan operator) -- "🎨 Gaya Peta Dasar": kalau
  // operator sedang memilih gaya selain "normal" (Komik/Artistik/
  // Teritorial) DAN variannya sudah pernah dibuat (map.styleVariants,
  // lihat generateMapStyleVariant_() di wireMapTab()), pakai gambar
  // hasil filter itu; kalau belum ada (mis. baru dipilih tapi belum
  // sempat diproses, atau memang "normal"), tetap pakai gambar ASLI
  // (map.imageDataUrl) supaya tidak pernah kirim gambar kosong ke
  // Layar 2. Fungsi murni (bukan dalam closure wireMapTab()) supaya
  // bisa dipakai juga oleh sendGenericItemLive() (item "map" di
  // Kumpulan Ayat) di atas.
  function effectiveMapImage_(map) {
    if (!map) return "";
    const style = map.mapStyle || "normal";
    if (style !== "normal" && map.styleVariants && map.styleVariants[style]) return map.styleVariants[style];
    return map.imageDataUrl || "";
  }

  function wireMapTab() {
    const MAPS_KEY = "bible_app_studio_maps_v1";
    let maps = [];
    let activeMapId = null;
    let editingPinId = null; // sedang diedit label-nya (klik nama pin di daftar)
    // BARU (9 Sep 2026) -- state untuk 📍 Kalibrasi Peta: null = tidak
    // sedang menandai, 1/2 = menunggu operator klik gambar untuk titik
    // acuan ke-1/ke-2 (lihat listener klik gambar di bawah).
    let calibArmed = null;
    // BARU (9 Sep 2026, permintaan operator) -- id pin yang sedang
    // dibuka panel "📊 Data" (luas/penduduk)-nya di daftar Pin. Set
    // module-level (bukan direset tiap renderMapEditor()) supaya panel
    // tetap terbuka selagi operator mengetik angkanya.
    const expandedPinDetail = new Set();
    // BARU (9 Sep 2026, permintaan operator) -- id pin yang sedang
    // dibuka panel "📷 Foto"-nya (upload 1-5 foto per kota).
    const expandedPinPhotos = new Set();
    // BARU (9 Sep 2026, permintaan operator) -- teks status tombol "🔄
    // Wikidata" per pin ("Memuat...", "✅ ...", "⚠️ ...") -- Map bukan
    // Set karena butuh simpan TEKS-nya, bukan cuma id-nya. Dibersihkan
    // sendiri saat panel "📊 Data" pin itu ditutup (lihat toggle di
    // bawah) supaya tidak nyangkut status lama kalau dibuka lagi nanti.
    const pinAutoStatus = new Map();
    // BARU (9 Sep 2026) -- kompres gambar sebelum disimpan sebagai
    // dataURL (localStorage cuma muat ~5-10MB TOTAL di sebagian besar
    // browser -- kalau foto disimpan mentah dari kamera HP (3-8MB per
    // foto), 5 foto x beberapa kota saja sudah bisa bikin penyimpanan
    // penuh & fitur lain yang juga pakai localStorage/perangkat ini
    // (Kumpulan Ayat dsb) ikut gagal simpan). Diperkecil ke maks lebar
    // 900px & kualitas JPEG 72% -- cukup jelas untuk ditampilkan di
    // kartu info Layar 2, biasanya jadi 50-150KB/foto.
    function compressImageFile_(file) {
      return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onerror = () => reject(reader.error);
        reader.onload = () => {
          const img = new Image();
          img.onerror = () => reject(new Error("Gagal memuat gambar"));
          img.onload = () => {
            const maxW = 900;
            const scale = Math.min(1, maxW / img.width);
            const canvas = document.createElement("canvas");
            canvas.width = Math.round(img.width * scale);
            canvas.height = Math.round(img.height * scale);
            const ctx = canvas.getContext("2d");
            ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
            resolve(canvas.toDataURL("image/jpeg", 0.72));
          };
          img.src = reader.result;
        };
        reader.readAsDataURL(file);
      });
    }

    // BARU (9 Sep 2026) -- cari 1 kabupaten/kota dari
    // window.INDONESIA_REGENCIES (js/indonesia-regencies.js) berdasarkan
    // nama yang diketik operator. Fleksibel: operator boleh ketik "Surabaya"
    // saja (tanpa awalan "Kota"/"Kabupaten") -- dicoba beberapa varian
    // sebelum fallback ke pencocokan sebagian (substring). Balik null
    // kalau sama sekali tidak ada yang cocok.
    function findRegencyByName(query) {
      const list = (typeof window !== "undefined" && Array.isArray(window.INDONESIA_REGENCIES)) ? window.INDONESIA_REGENCIES : [];
      const q = (query || "").trim().toLowerCase();
      if (!q || !list.length) return null;
      const exact = list.find((r) => r.n.toLowerCase() === q);
      if (exact) return exact;
      const withKota = list.find((r) => r.n.toLowerCase() === "kota " + q);
      if (withKota) return withKota;
      const withKab = list.find((r) => r.n.toLowerCase() === "kabupaten " + q);
      if (withKab) return withKab;
      // fallback: kota/kabupaten yang namanya MENGANDUNG kata yang diketik
      // (mis. "Surabaya Timur" -> tetap ketemu "Kota Surabaya" kalau ada
      // kecocokan kata utuh). Diambil yang PALING PENDEK namanya supaya
      // hasil paling spesifik/masuk akal duluan.
      const partial = list.filter((r) => r.n.toLowerCase().includes(q));
      if (!partial.length) return null;
      partial.sort((a, b) => a.n.length - b.n.length);
      return partial[0];
    }

    // BARU (9 Sep 2026) -- ubah (lat,lng) jadi (xPct,yPct) di gambar peta
    // AKTIF, pakai kalibrasi 2-titik linear SEDERHANA (x hanya bergantung
    // longitude, y hanya bergantung latitude -- cukup akurat untuk peta
    // Indonesia yang biasanya digambar hampir lurus utara-atas, TIDAK
    // memperhitungkan rotasi/proyeksi peta yang aneh-aneh). Balik null
    // kalau peta belum dikalibrasi (calibration.p1/p2 belum lengkap) atau
    // ke-2 titik acuan kebetulan segaris (pembagi nol).
    function latLngToPct(map, lat, lng) {
      const c = map && map.calibration;
      if (!c || !c.p1 || !c.p2) return null;
      const { p1, p2 } = c;
      if (p2.lng === p1.lng || p2.lat === p1.lat) return null;
      const xPct = p1.xPct + ((lng - p1.lng) * (p2.xPct - p1.xPct)) / (p2.lng - p1.lng);
      const yPct = p1.yPct + ((lat - p1.lat) * (p2.yPct - p1.yPct)) / (p2.lat - p1.lat);
      return { xPct, yPct };
    }

    // BARU (9 Sep 2026) -- 1 warna KONSISTEN per nama kategori (dihitung
    // dari teksnya sendiri, bukan urutan tambah -- supaya kalau map
    // dibuka ulang / kategori ditambah dari baris manapun, warnanya tidak
    // berubah-ubah). Dipakai titik/pin & badge legenda di Layar 2.
    // BARU (9 Sep 2026, permintaan operator) -- 2 kategori yang paling
    // sering dipakai dapat warna TETAP/khusus (bukan hash) supaya selalu
    // sama tiap acara: "Kaki Dian" = emas, "Pos Injil" = merah. Kategori
    // LAIN (apa pun namanya, operator bebas menambah) tetap pakai warna
    // hash seperti biasa supaya tidak perlu didaftarkan manual satu-satu.
    const MAP_CATEGORY_PALETTE = ["#3d8ee2", "#3de27a", "#a83de2", "#e2793d", "#3de2d4", "#e23d9e"];
    const MAP_CATEGORY_FIXED_COLORS = { "kaki dian": "#d4af37", "pos injil": "#c0392b" };
    function categoryColor(category) {
      const s = String(category || "");
      const fixed = MAP_CATEGORY_FIXED_COLORS[s.trim().toLowerCase()];
      if (fixed) return fixed;
      let h = 0;
      for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
      return MAP_CATEGORY_PALETTE[h % MAP_CATEGORY_PALETTE.length];
    }

    // BARU (9 Sep 2026, permintaan operator) -- 🌏 Total Penduduk
    // Indonesia (angka nasional, bukan per-kota): ambil dari Wikidata
    // (entitas Q252 = Indonesia, properti P1082 = jumlah penduduk),
    // yang mendukung diakses LANGSUNG dari browser (CORS terbuka) tanpa
    // perlu server tambahan -- cocok untuk situs statis seperti ini.
    // Dipilih klaim rank "preferred" kalau ada; kalau tidak, klaim
    // dengan kualifier "titik waktu" (P585) PALING BARU. Sumber
    // ditelusuri dari referensi klaim itu (P854 = URL referensi), kalau
    // tidak ada fallback ke halaman Wikidata itu sendiri.
    // ⚠️ Catatan jujur: BELUM diuji ujung-ke-ujung di jaringan
    // sungguhan (lingkungan pembuatan kode ini tidak bisa mengakses
    // wikidata.org untuk mencoba). Kalau format data Wikidata berubah,
    // atau situs operator memblokir domain luar (CSP), fungsi ini akan
    // melempar error yang ditangkap & ditampilkan apa adanya ke
    // operator -- TIDAK pernah diam-diam gagal.
    async function fetchNationalPopulationAuto_() {
      const res = await fetch("https://www.wikidata.org/wiki/Special:EntityData/Q252.json");
      if (!res.ok) throw new Error("Gagal mengambil data (HTTP " + res.status + ")");
      const json = await res.json();
      const claims = (json.entities && json.entities.Q252 && json.entities.Q252.claims && json.entities.Q252.claims.P1082) || [];
      if (!claims.length) throw new Error("Data populasi tidak ditemukan di Wikidata.");
      function claimTimeMs_(c) {
        const q = c.qualifiers && c.qualifiers.P585 && c.qualifiers.P585[0];
        const t = q && q.datavalue && q.datavalue.value && q.datavalue.value.time;
        if (!t) return 0;
        const parsed = Date.parse(String(t).replace(/^\+/, ""));
        return isNaN(parsed) ? 0 : parsed;
      }
      let best = claims.find((c) => c.rank === "preferred");
      if (!best) best = claims.slice().sort((a, b) => claimTimeMs_(b) - claimTimeMs_(a))[0];
      const amountStr = best && best.mainsnak && best.mainsnak.datavalue && best.mainsnak.datavalue.value && best.mainsnak.datavalue.value.amount;
      const value = amountStr ? Math.round(Number(String(amountStr).replace("+", ""))) : null;
      if (!value) throw new Error("Format data populasi tidak dikenali.");
      const qTime = best.qualifiers && best.qualifiers.P585 && best.qualifiers.P585[0];
      const timeStr = qTime && qTime.datavalue && qTime.datavalue.value && qTime.datavalue.value.time;
      const year = timeStr ? String(timeStr).replace(/^\+/, "").slice(0, 4) : "";
      let source = "Wikidata (Q252)";
      let sourceUrl = "https://www.wikidata.org/wiki/Q252";
      if (Array.isArray(best.references) && best.references.length) {
        const ref = best.references.find((r) => r.snaks && (r.snaks.P854 || r.snaks.P248)) || best.references[0];
        const urlSnak = ref.snaks && ref.snaks.P854 && ref.snaks.P854[0];
        if (urlSnak && urlSnak.datavalue && urlSnak.datavalue.value) {
          sourceUrl = urlSnak.datavalue.value;
          source = "Wikidata (referensi: " + sourceUrl + ")";
        }
      }
      return { value, year, source, sourceUrl };
    }

    // BARU (9 Sep 2026, permintaan operator) -- versi UMUM dari logika
    // "ambil klaim terbaik dari Wikidata" yang tadinya cuma dipakai untuk
    // penduduk NASIONAL (fetchNationalPopulationAuto_() di atas). Dipakai
    // di sini lagi untuk data PER-KOTA (penduduk P1082 & luas P2046),
    // supaya tidak ditulis ulang. fetchNationalPopulationAuto_() sendiri
    // SENGAJA tidak diubah/disatukan ke fungsi ini (biar fitur yang sudah
    // jalan tidak ikut berisiko rusak) -- kalau nanti mau dirapikan jadi
    // benar-benar 1 fungsi, aman dikerjakan terpisah.
    function extractBestWikidataClaim_(claims) {
      if (!Array.isArray(claims) || !claims.length) return null;
      function claimTimeMs_(c) {
        const q = c.qualifiers && c.qualifiers.P585 && c.qualifiers.P585[0];
        const t = q && q.datavalue && q.datavalue.value && q.datavalue.value.time;
        if (!t) return 0;
        const parsed = Date.parse(String(t).replace(/^\+/, ""));
        return isNaN(parsed) ? 0 : parsed;
      }
      let best = claims.find((c) => c.rank === "preferred");
      if (!best) best = claims.slice().sort((a, b) => claimTimeMs_(b) - claimTimeMs_(a))[0];
      const amountStr = best && best.mainsnak && best.mainsnak.datavalue && best.mainsnak.datavalue.value && best.mainsnak.datavalue.value.amount;
      const value = amountStr ? Number(String(amountStr).replace("+", "")) : null;
      if (!value) return null;
      const qTime = best.qualifiers && best.qualifiers.P585 && best.qualifiers.P585[0];
      const timeStr = qTime && qTime.datavalue && qTime.datavalue.value && qTime.datavalue.value.time;
      const year = timeStr ? String(timeStr).replace(/^\+/, "").slice(0, 4) : "";
      let source = "Wikidata";
      if (Array.isArray(best.references) && best.references.length) {
        const ref = best.references.find((r) => r.snaks && (r.snaks.P854 || r.snaks.P248)) || best.references[0];
        const urlSnak = ref.snaks && ref.snaks.P854 && ref.snaks.P854[0];
        if (urlSnak && urlSnak.datavalue && urlSnak.datavalue.value) {
          source = "Wikidata (ref: " + urlSnak.datavalue.value + ")";
        }
      }
      return { value, year, source };
    }
    // Cari QID Wikidata dari nama kota/kabupaten (mis. "Kabupaten
    // Sidoarjo" / "Kota Surabaya") lewat wbsearchentities (API publik,
    // CORS terbuka, tidak butuh API key). Diutamakan hasil yang label-nya
    // PERSIS sama (case-insensitive); kalau tidak ada, pakai hasil
    // teratas -- disebut apa adanya di pesan error/sukses supaya operator
    // bisa cek manual kalau salah kota.
    async function searchWikidataEntity_(name) {
      const url = "https://www.wikidata.org/w/api.php?action=wbsearchentities&search=" +
        encodeURIComponent(name) + "&language=id&uselang=id&format=json&origin=*&type=item&limit=6";
      const res = await fetch(url);
      if (!res.ok) throw new Error("Pencarian Wikidata gagal (HTTP " + res.status + ")");
      const json = await res.json();
      const list = json.search || [];
      if (!list.length) throw new Error('Tidak ditemukan di Wikidata: "' + name + '"');
      const exact = list.find((s) => (s.label || "").toLowerCase() === name.toLowerCase());
      return { id: (exact || list[0]).id, label: (exact || list[0]).label || name };
    }
    // Ambil penduduk (P1082) & luas (P2046) 1 kota dari Wikidata. Dipakai
    // baik oleh tombol "🔄 Wikidata" per-pin maupun tombol massal "🔄
    // Perbarui Semua Populasi/Luas". Sama seperti banner nasional, kalau
    // Wikidata mengubah format/menutup CORS di kemudian hari, ini akan
    // gagal dengan pesan error apa adanya -- isian manual ("📊 Data") tetap
    // berfungsi sebagai cadangan tanpa internet.
    async function fetchCityDataAuto_(cityName) {
      const found = await searchWikidataEntity_(cityName);
      const res = await fetch("https://www.wikidata.org/wiki/Special:EntityData/" + found.id + ".json");
      if (!res.ok) throw new Error("Gagal mengambil data (HTTP " + res.status + ")");
      const json = await res.json();
      const ent = json.entities && json.entities[found.id];
      const claims = (ent && ent.claims) || {};
      const population = extractBestWikidataClaim_(claims.P1082);
      const area = extractBestWikidataClaim_(claims.P2046);
      if (!population && !area) {
        throw new Error('Data penduduk/luas tidak ditemukan di Wikidata untuk "' + found.label + '" (' + found.id + ').');
      }
      return { qid: found.id, matchedLabel: found.label, population, area };
    }

    // BARU (9 Sep 2026) -- tampilkan status angka penduduk nasional yang
    // sedang tersimpan di peta aktif (map.nationalPopulation) + set
    // ulang toggle "Tampilkan di Layar 2" supaya cocok dengan datanya.
    function renderNatPopStatus() {
      const statusEl = el("psMapNatPopStatus");
      const visibleCb = el("psMapNatPopVisible");
      if (!statusEl) return;
      const map = activeMap();
      const np = map && map.nationalPopulation;
      if (!np || !np.value) {
        statusEl.textContent = "⚠️ Belum diisi.";
        if (visibleCb) visibleCb.checked = false;
        return;
      }
      const valueText = Number(np.value).toLocaleString("id-ID");
      statusEl.textContent = `✅ ${valueText} jiwa${np.year ? " (" + np.year + ")" : ""} -- ${np.source || "sumber tidak dicatat"}`;
      if (visibleCb) visibleCb.checked = !!np.visible;
    }

    // BARU (9 Sep 2026) -- kirim data penduduk nasional TERKINI (peta
    // aktif) ke Layar 2 secara LIVE lewat action "natpop" -- dipisah dari
    // action "show"/"focus"/"zoom" supaya toggle Tampilkan/Sembunyikan
    // atau update angka TIDAK ikut mereset zoom/posisi fokus kota yang
    // sedang tayang (lihat present.html -> renderNationalPop_()).
    function pushNatPopLive_() {
      const map = activeMap();
      rawPost({ type: "map", action: "natpop", nationalPopulation: (map && map.nationalPopulation) || null });
    }

    function loadMaps() {
      try { maps = JSON.parse(localStorage.getItem(MAPS_KEY) || "[]"); } catch (e) { maps = []; }
      if (!Array.isArray(maps)) maps = [];
    }
    function saveMaps() {
      try { localStorage.setItem(MAPS_KEY, JSON.stringify(maps)); } catch (e) {}
    }
    function activeMap() { return maps.find((m) => m.id === activeMapId) || null; }

    function renderMapSelect() {
      const sel = el("psMapSelect");
      if (!sel) return;
      sel.innerHTML = maps.length
        ? maps.map((m) => `<option value="${m.id}">${escapeHtml(m.name)}</option>`).join("")
        : '<option value="">(Belum ada peta -- buat "Peta Baru")</option>';
      if (activeMapId) sel.value = activeMapId;
    }
    // PERBAIKAN (10 Sep 2026, permintaan operator: "posisi pin di Studio
    // beda dengan di Layar 2") -- kotak pratinjau #psMapEditorWrap
    // sekarang dikunci 16:9 (lihat index.html) dengan gambar
    // object-fit:contain di dalamnya, PERSIS seperti #mapView di
    // present.html -- jadi kalau rasio gambar peta BUKAN 16:9, akan ada
    // "letterbox" (garis hitam) di kiri-kanan atau atas-bawah, SAMA
    // ukurannya dengan yang akan tampil di Layar 2. Fungsi ini menghitung
    // kotak gambar yang BENAR-BENAR terlihat (bukan kotak 16:9-nya) --
    // dipakai baik untuk memposisikan #psMapEditorPins maupun untuk
    // menghitung xPct/yPct saat diklik, SAMA PERSIS rumusnya dengan
    // positionMapContent_() di present.html, supaya kedua sisi selalu
    // sepakat -- pin yang ditandai di Studio dijamin jatuh di titik yang
    // SAMA PERSIS saat ditayangkan ke Layar 2, di rasio layar apa pun.
    function mapEditorImgContainRect_(imgEl) {
      const rect = imgEl.getBoundingClientRect();
      const iw = imgEl.naturalWidth, ih = imgEl.naturalHeight;
      if (!iw || !ih || !rect.width || !rect.height) return rect;
      const boxRatio = rect.width / rect.height, imgRatio = iw / ih;
      let width, height;
      if (imgRatio > boxRatio) { width = rect.width; height = width / imgRatio; }
      else { height = rect.height; width = height * imgRatio; }
      return { left: rect.left + (rect.width - width) / 2, top: rect.top + (rect.height - height) / 2, width, height };
    }
    function positionEditorPinsLayer_() {
      const wrap = el("psMapEditorWrap");
      const img = el("psMapEditorImg");
      const pinsLayer = el("psMapEditorPins");
      if (!wrap || !img || !pinsLayer || wrap.style.display === "none") return;
      const wrapRect = wrap.getBoundingClientRect();
      const cr = mapEditorImgContainRect_(img);
      pinsLayer.style.left = (cr.left - wrapRect.left) + "px";
      pinsLayer.style.top = (cr.top - wrapRect.top) + "px";
      pinsLayer.style.width = cr.width + "px";
      pinsLayer.style.height = cr.height + "px";
    }
    // Reposisi otomatis kalau jendela/panel di-resize selagi peta
    // sedang ditampilkan di editor (mis. operator melebarkan jendela
    // browser Studio).
    window.addEventListener("resize", () => positionEditorPinsLayer_());
    function renderMapEditor() {
      const map = activeMap();
      const wrap = el("psMapEditorWrap");
      const hint = el("psMapEditorHint");
      const img = el("psMapEditorImg");
      const pinsLayer = el("psMapEditorPins");
      const list = el("psMapPinList");
      if (!wrap || !img || !pinsLayer || !list) return;
      if (!map || !map.imageDataUrl) {
        wrap.style.display = "none";
        if (hint) hint.style.display = "none";
        list.innerHTML = "";
        renderCityRows();
        renderCategoryChecklist();
        renderCalibStatus();
        renderNatPopStatus();
        return;
      }
      // BARU (9 Sep 2026, permintaan operator) -- pratinjau Studio ikut
      // memakai varian "🎨 Gaya Peta Dasar" yang sedang aktif (kalau
      // sudah pernah diproses), bukan selalu gambar asli, supaya
      // operator lihat persis apa yang akan tayang di Layar 2.
      // PERBAIKAN (10 Sep 2026) -- positionEditorPinsLayer_() BUTUH
      // naturalWidth/naturalHeight gambar, yang baru pasti tersedia
      // setelah <img> selesai memuat -- dipasang lewat onload (dipanggil
      // ulang tiap renderMapEditor() supaya selalu memakai gambar yang
      // sedang aktif). requestAnimationFrame tambahan untuk kasus gambar
      // sudah ada di cache browser (onload bisa saja tidak sempat
      // terpasang sebelum event-nya lewat).
      img.onload = () => positionEditorPinsLayer_();
      img.src = effectiveMapImage_(map);
      requestAnimationFrame(() => positionEditorPinsLayer_());
      // BARU (9 Sep 2026, permintaan operator) -- sinkronkan dropdown
      // "🎨 Gaya Peta Dasar"/"🎨 Gaya Pin" dengan data peta AKTIF (penting
      // saat operator pindah-pindah peta lewat "Peta Baru/Ganti Nama",
      // supaya dropdown tidak "nyangkut" ke pilihan peta sebelumnya).
      if (el("psMapStyleSelect")) el("psMapStyleSelect").value = map.mapStyle || "normal";
      if (el("psMapPinStyleSelect")) el("psMapPinStyleSelect").value = map.pinStyle || "flat";
      wrap.style.display = "block";
      if (hint) hint.style.display = "block";
      pinsLayer.innerHTML = "";
      const pinStyle3D = map.pinStyle === "3d"; // BARU (9 Sep 2026, permintaan operator)
      (map.pins || []).forEach((pin, idx) => {
        const dot = document.createElement("div");
        const color = pin.category ? categoryColor(pin.category) : "#e2483d";
        // BARU (9 Sep 2026) -- pratinjau ukuran pin di Studio ikut
        // membesar sesuai penduduk, sama seperti di Layar 2
        // (renderMapPins_(), present.html), supaya operator lihat kira-kira
        // hasilnya sebelum ditayangkan.
        const size = pin.population ? Math.max(20, Math.min(56, 14 + Math.sqrt(Number(pin.population)) / 6)) : 20;
        dot.title = (pin.label || ("Pin " + (idx + 1))) + (pin.category ? ` (${pin.category}${pin.year ? ", " + pin.year : ""})` : "");
        // BARU (9 Sep 2026, permintaan operator) -- "🎨 Gaya Pin: 3D
        // Berputar" (map.pinStyle === "3d") pakai class .ps-pin-3d (lihat
        // css/style.css) yang menggantikan background flat dengan
        // gradient + animasi sorot berputar, warna dioper lewat custom
        // property --pin3d-color (bukan style.background) supaya
        // gradient-nya tetap jalan.
        if (pinStyle3D) {
          dot.className = "ps-pin-3d";
          dot.style.cssText = `position:absolute; left:${pin.xPct}%; top:${pin.yPct}%; width:${size}px; height:${size}px; margin:${-size / 2}px 0 0 ${-size / 2}px; border-radius:50%; --pin3d-color:${color}; border:2px solid #fff; box-shadow:0 3px 8px rgba(0,0,0,.55); font:700 11px/${size}px sans-serif; color:#fff; text-align:center; pointer-events:auto; cursor:pointer;`;
        } else {
          dot.style.cssText = `position:absolute; left:${pin.xPct}%; top:${pin.yPct}%; width:${size}px; height:${size}px; margin:${-size / 2}px 0 0 ${-size / 2}px; border-radius:50%; background:${color}; border:2px solid #fff; box-shadow:0 1px 4px rgba(0,0,0,.5); font:700 11px/${size}px sans-serif; color:#fff; text-align:center; pointer-events:auto; cursor:pointer;`;
        }
        dot.textContent = String(idx + 1);
        pinsLayer.appendChild(dot);
      });
      list.innerHTML = "";
      (map.pins || []).forEach((pin) => {
        const row = document.createElement("div");
        row.className = "ps-btn-row";
        row.style.cssText = "align-items:center; gap:6px;";
        // BARU (9 Sep 2026) -- kalau pin ini berasal dari "📋 Daftar Titik
        // dari Tabel" (punya kategori), nama & kategorinya diedit lewat
        // TABEL itu (satu sumber, supaya tidak dobel-edit di 2 tempat)
        // -- di sini cuma ditampilkan sebagai keterangan + tombol
        // Fokus/Hapus. Pin manual (tanpa kategori) tetap bisa diedit
        // langsung di sini seperti sebelumnya.
        // BARU (9 Sep 2026) -- badge kecil kalau pin ini SUDAH punya data
        // luas/penduduk, supaya operator tahu tanpa perlu buka panelnya.
        const hasDetail = !!(pin.areaKm2 || pin.population);
        const detailBtnLabel = hasDetail ? "📊 Data ✓" : "📊 Data";
        const photoCount = Array.isArray(pin.photos) ? pin.photos.length : 0;
        const photoBtnLabel = photoCount ? `📷 Foto (${photoCount})` : "📷 Foto";
        if (pin.category) {
          row.innerHTML = `
            <span style="flex:1; min-width:0; font-size:13px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">
              <span style="display:inline-block; width:9px; height:9px; border-radius:50%; background:${categoryColor(pin.category)}; margin-right:5px;"></span>
              ${escapeHtml(pin.label || "")} <span style="opacity:.65;">— ${escapeHtml(pin.category)}${pin.year ? ", " + escapeHtml(String(pin.year)) : ""}</span>
            </span>
            <button type="button" class="chip-btn small" data-pin-detail-toggle="${pin.id}" title="Isi luas &amp; jumlah penduduk kota ini (opsional)">${detailBtnLabel}</button>
            <button type="button" class="chip-btn small" data-pin-photo-toggle="${pin.id}" title="Unggah 1-5 foto kota ini (opsional)">${photoBtnLabel}</button>
            <button type="button" class="chip-btn small" data-pin-focus="${pin.id}" title="Tampilkan &amp; zoom ke titik ini di Layar 2">🎯 Fokus</button>
            <button type="button" class="chip-btn small" data-pin-del="${pin.id}" title="Hapus pin ini">🗑️</button>
          `;
        } else {
          row.innerHTML = `
            <input type="text" value="${escapeHtml(pin.label || "")}" data-pin-label="${pin.id}" class="columns-lang-select" style="flex:1; min-width:0;" placeholder="Nama titik (mis. Gazebo Musa)" />
            <button type="button" class="chip-btn small" data-pin-detail-toggle="${pin.id}" title="Isi luas &amp; jumlah penduduk (opsional)">${detailBtnLabel}</button>
            <button type="button" class="chip-btn small" data-pin-photo-toggle="${pin.id}" title="Unggah 1-5 foto (opsional)">${photoBtnLabel}</button>
            <button type="button" class="chip-btn small" data-pin-focus="${pin.id}" title="Tampilkan &amp; zoom ke titik ini di Layar 2">🎯 Fokus</button>
            <button type="button" class="chip-btn small" data-pin-del="${pin.id}" title="Hapus pin ini">🗑️</button>
          `;
        }
        list.appendChild(row);
        // BARU (9 Sep 2026, permintaan operator) -- panel "📊 Data" (luas
        // km² & jumlah penduduk + tahun datanya), TERSEMBUNYI secara
        // default supaya daftar 500-an titik tidak penuh sesak input --
        // baru muncul kalau operator klik tombol "📊 Data" pin itu
        // (state-nya di expandedPinDetail, lihat deklarasi di atas).
        // SENGAJA tidak ada database luas/penduduk bawaan untuk 514
        // kabupaten/kota -- angka itu berubah tiap tahun & kalau salah
        // isi bisa menyesatkan penonton, jadi operator yang mengisi
        // sendiri dari sumber yang mereka percaya (mis. data BPS
        // terbaru), lengkap dengan tahun datanya supaya jelas sumbernya.
        if (expandedPinDetail.has(pin.id)) {
          const detailRow = document.createElement("div");
          detailRow.className = "ps-btn-row";
          detailRow.style.cssText = "gap:6px; align-items:center; margin:-2px 0 4px 0; padding-left:14px;";
          detailRow.innerHTML = `
            <input type="number" min="0" step="0.01" value="${pin.areaKm2 || ""}" data-pin-area="${pin.id}" class="columns-lang-select" style="flex:1; min-width:0;" placeholder="Luas (km²)" />
            <input type="number" min="0" step="1" value="${pin.population || ""}" data-pin-pop="${pin.id}" class="columns-lang-select" style="flex:1; min-width:0;" placeholder="Jumlah penduduk" />
            <input type="number" min="1900" max="2100" value="${pin.populationYear || ""}" data-pin-pop-year="${pin.id}" class="columns-lang-select" style="width:78px;" placeholder="Sensus thn" />
            <button type="button" class="chip-btn small" data-pin-auto="${pin.id}" title="Ambil ulang penduduk &amp; luas dari Wikidata (otomatis)">🔄 Wikidata</button>
          `;
          list.appendChild(detailRow);
          // BARU (9 Sep 2026, permintaan operator) -- baris sumber data,
          // dipisah dari baris input di atas supaya angkanya tetap gampang
          // diedit manual kalau operator mau koreksi setelah diisi
          // otomatis. Sama seperti banner nasional: baris ini SENGAJA
          // kosong (tidak ditampilkan) kalau belum pernah diisi apapun.
          const sourceRow = document.createElement("div");
          sourceRow.style.cssText = "padding-left:14px; margin:-4px 0 6px 0;";
          const statusText = pinAutoStatus.get(pin.id);
          const parts = [];
          if (statusText) parts.push(statusText);
          else {
            if (pin.populationSource) parts.push("👥 " + pin.populationSource + (pin.populationYear ? " (" + pin.populationYear + ")" : ""));
            if (pin.areaSource) parts.push("📐 " + pin.areaSource);
          }
          sourceRow.innerHTML = parts.length
            ? `<span class="ps-pointer-hint" style="margin:0; display:block;">${escapeHtml(parts.join(" · "))}</span>`
            : `<span class="ps-pointer-hint" style="margin:0; display:block;">Belum ada sumber tercatat -- isi manual di atas, atau tekan "🔄 Wikidata".</span>`;
          list.appendChild(sourceRow);
        }
        // BARU (9 Sep 2026, permintaan operator) -- panel "📷 Foto":
        // pratinjau thumbnail (maks 5) + tombol hapus per foto + input
        // unggah baru (disembunyikan kalau sudah 5). Berlaku untuk
        // SEMUA pin, baik pin manual maupun pin kota berkategori (Kaki
        // Dian/Pos Injil/dst) -- jadi bisa dipakai di 514 kabupaten/kota
        // sekalipun, TAPI lihat catatan penyimpanan di
        // compressImageFile_() di atas: dipakai sewajarnya (kota yang
        // memang mau ditonjolkan saja), bukan untuk semua 514 kota
        // sekaligus, supaya localStorage perangkat tidak penuh.
        if (expandedPinPhotos.has(pin.id)) {
          const photos = Array.isArray(pin.photos) ? pin.photos : [];
          const photoPanel = document.createElement("div");
          photoPanel.style.cssText = "margin:-2px 0 6px 0; padding-left:14px; display:flex; flex-direction:column; gap:6px;";
          const thumbsHtml = photos.map((src, i) => `
            <span style="position:relative; display:inline-block;">
              <img src="${src}" alt="" style="width:52px; height:52px; object-fit:cover; border-radius:6px; border:1px solid rgba(255,255,255,.25);" />
              <button type="button" data-pin-photo-del="${pin.id}" data-photo-idx="${i}" title="Hapus foto ini" style="position:absolute; top:-6px; right:-6px; width:18px; height:18px; border-radius:50%; border:none; background:#c0392b; color:#fff; font-size:11px; line-height:18px; padding:0; cursor:pointer;">✕</button>
            </span>
          `).join("");
          photoPanel.innerHTML = `
            <div style="display:flex; gap:8px; flex-wrap:wrap;">${thumbsHtml || '<span class="ps-pointer-hint" style="margin:0;">Belum ada foto.</span>'}</div>
            ${photos.length < 5 ? `<div class="ps-btn-row" style="gap:6px;">
              <input type="file" accept="image/*" multiple data-pin-photo-add="${pin.id}" style="flex:1; min-width:0; font-size:12px;" />
            </div>
            <span class="ps-pointer-hint" style="margin:0;">Maks 5 foto/kota, otomatis dikecilkan supaya hemat penyimpanan.</span>` : `<span class="ps-pointer-hint" style="margin:0;">Sudah 5 foto (maksimal). Hapus salah satu untuk unggah yang baru.</span>`}
          `;
          list.appendChild(photoPanel);
        }
      });
      list.querySelectorAll("[data-pin-label]").forEach((inp) => {
        inp.addEventListener("change", () => {
          const pin = (map.pins || []).find((p) => p.id === inp.dataset.pinLabel);
          if (pin) { pin.label = inp.value.trim(); saveMaps(); renderMapEditor(); }
        });
      });
      list.querySelectorAll("[data-pin-focus]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const pin = (map.pins || []).find((p) => p.id === btn.dataset.pinFocus);
          if (pin) {
            rawPost({ type: "map", action: "focus", pin, imageUrl: effectiveMapImage_(map), pinStyle: map.pinStyle || "flat", pins: visiblePins(map) });
            map.everShown = true; // lihat catatan panjang di listener psMapPinStyleSelect di atas
            // BARU (9 Sep 2026) -- "🎯 Fokus" pakai zoom tetap 2.6x (260%)
            // di Layar 2 (lihat focusMapPin(), present.html) -- samakan
            // posisi slider supaya operator bisa lanjut menggeser dari
            // situ, bukan dari 100% yang salah/menyesatkan.
            if (el("psMapZoomSlider")) el("psMapZoomSlider").value = 260;
            if (el("psMapZoomValue")) el("psMapZoomValue").value = "260";
          }
        });
      });
      list.querySelectorAll("[data-pin-del]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const pin = (map.pins || []).find((p) => p.id === btn.dataset.pinDel);
          map.pins = (map.pins || []).filter((p) => p.id !== btn.dataset.pinDel);
          expandedPinDetail.delete(btn.dataset.pinDel);
          // PERBAIKAN (10 Sep 2026, permintaan operator: "pin tidak bisa
          // dihapus") -- pin BERKATEGORI lahir dari baris "📋 Daftar
          // Titik dari Tabel" -- kalau baris itu dibiarkan, klik
          // "🧮 Terapkan ke Peta" berikutnya akan MELAHIRKAN LAGI pin
          // yang baru saja dihapus (bukan bug penghapusan gagal, tapi
          // baris sumbernya belum ikut dihapus) -- di sini baris
          // sumbernya ikut dikosongkan supaya penghapusan pin benar-benar
          // permanen sampai operator mengetik ulang baris itu sendiri.
          if (pin && pin.category && Array.isArray(map.cityRows)) {
            map.cityRows = map.cityRows.filter((row) => {
              const reg = findRegencyByName((row.city || "").trim());
              const rowLabel = reg ? reg.n : (row.city || "").trim();
              return !(rowLabel === pin.label && (row.category || "").trim() === pin.category);
            });
          }
          saveMaps();
          renderMapEditor();
        });
      });
      // BARU (9 Sep 2026) -- buka/tutup panel "📊 Data" per pin.
      list.querySelectorAll("[data-pin-detail-toggle]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const id = btn.dataset.pinDetailToggle;
          if (expandedPinDetail.has(id)) { expandedPinDetail.delete(id); pinAutoStatus.delete(id); } else expandedPinDetail.add(id);
          renderMapEditor();
        });
      });
      // BARU (9 Sep 2026, permintaan operator) -- tombol "🔄 Wikidata"
      // per-pin: ambil penduduk+luas OTOMATIS (bukan isi manual lagi),
      // langsung isi kotak "📊 Data" di atasnya + catat sumber & tahunnya
      // supaya bisa ditampilkan ke penonton di Layar 2 (lihat
      // renderMapInfoCard_(), present.html). Nama yang dicari = label pin
      // (untuk pin dari "📋 Daftar Titik dari Tabel" ini nama kota/
      // kabupaten resmi, mis. "Kabupaten Sidoarjo" -- cocok dengan label
      // Wikidata Indonesia).
      list.querySelectorAll("[data-pin-auto]").forEach((btn) => {
        btn.addEventListener("click", async () => {
          const id = btn.dataset.pinAuto;
          const pin = (map.pins || []).find((p) => p.id === id);
          if (!pin) return;
          pinAutoStatus.set(id, "⏳ Mengambil dari Wikidata…");
          renderMapEditor();
          try {
            const data = await fetchCityDataAuto_(pin.label || "");
            const gotParts = [];
            if (data.population && data.population.value) {
              pin.population = Math.round(data.population.value);
              pin.populationYear = data.population.year || "";
              pin.populationSource = data.population.source;
              gotParts.push("penduduk " + pin.population.toLocaleString("id-ID"));
            }
            if (data.area && data.area.value) {
              pin.areaKm2 = data.area.value;
              pin.areaSource = data.area.source;
              gotParts.push("luas " + pin.areaKm2.toLocaleString("id-ID") + " km²");
            }
            saveMaps();
            pinAutoStatus.set(id, gotParts.length ? "✅ Terisi: " + gotParts.join(", ") + " (" + data.matchedLabel + ")" : "⚠️ Tidak ada angka yang cocok ditemukan.");
          } catch (e) {
            pinAutoStatus.set(id, "⚠️ Gagal: " + (e && e.message ? e.message : "kesalahan tidak dikenal"));
          }
          renderMapEditor();
        });
      });
      // BARU (9 Sep 2026) -- buka/tutup panel "📷 Foto" per pin.
      list.querySelectorAll("[data-pin-photo-toggle]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const id = btn.dataset.pinPhotoToggle;
          if (expandedPinPhotos.has(id)) expandedPinPhotos.delete(id); else expandedPinPhotos.add(id);
          renderMapEditor();
        });
      });
      // BARU (9 Sep 2026) -- unggah foto baru (dikompres dulu lewat
      // compressImageFile_() di atas), dibatasi total 5/pin -- kalau
      // operator pilih lebih dari sisa slot, kelebihannya dilewati saja
      // (bukan error) supaya tidak mengagetkan operator saat live.
      list.querySelectorAll("[data-pin-photo-add]").forEach((inp) => {
        inp.addEventListener("change", async () => {
          const pin = (map.pins || []).find((p) => p.id === inp.dataset.pinPhotoAdd);
          if (!pin || !inp.files || !inp.files.length) return;
          if (!Array.isArray(pin.photos)) pin.photos = [];
          const slots = Math.max(0, 5 - pin.photos.length);
          const files = Array.from(inp.files).slice(0, slots);
          for (const file of files) {
            try {
              const dataUrl = await compressImageFile_(file);
              pin.photos.push(dataUrl);
            } catch (e) {
              // Gagal kompres 1 foto (mis. file rusak) -- lewati saja,
              // tidak menggagalkan foto lain yang sedang diunggah.
            }
          }
          saveMaps();
          renderMapEditor();
        });
      });
      // BARU (9 Sep 2026) -- hapus 1 foto dari pin (index dalam array).
      list.querySelectorAll("[data-pin-photo-del]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const pin = (map.pins || []).find((p) => p.id === btn.dataset.pinPhotoDel);
          if (!pin || !Array.isArray(pin.photos)) return;
          pin.photos.splice(Number(btn.dataset.photoIdx), 1);
          saveMaps();
          renderMapEditor();
        });
      });
      // BARU (9 Sep 2026) -- simpan luas/penduduk/tahun data ke pin.
      // Field kosong disimpan sebagai "" (BUKAN 0) supaya kartu info di
      // Layar 2 tahu untuk TIDAK menampilkan baris itu (lihat
      // renderMapInfoCard_(), present.html).
      // BARU (9 Sep 2026) -- kalau operator ketik ULANG angka manual
      // (baik pertama kali maupun buat KOREKSI hasil "🔄 Wikidata"),
      // catatan "sumber: Wikidata"-nya ikut dihapus -- supaya tidak
      // salah tampil ke penonton seolah angka koreksi manual itu masih
      // dari Wikidata. Belum ada cara memberi label "sumber manual"
      // eksplisit (operator bisa isi lewat catatan lain kalau perlu).
      list.querySelectorAll("[data-pin-area]").forEach((inp) => {
        inp.addEventListener("change", () => {
          const pin = (map.pins || []).find((p) => p.id === inp.dataset.pinArea);
          if (pin) { pin.areaKm2 = inp.value ? Number(inp.value) : ""; pin.areaSource = ""; saveMaps(); renderMapEditor(); }
        });
      });
      list.querySelectorAll("[data-pin-pop]").forEach((inp) => {
        inp.addEventListener("change", () => {
          const pin = (map.pins || []).find((p) => p.id === inp.dataset.pinPop);
          if (pin) { pin.population = inp.value ? Number(inp.value) : ""; pin.populationSource = ""; saveMaps(); renderMapEditor(); }
        });
      });
      list.querySelectorAll("[data-pin-pop-year]").forEach((inp) => {
        inp.addEventListener("change", () => {
          const pin = (map.pins || []).find((p) => p.id === inp.dataset.pinPopYear);
          if (pin) { pin.populationYear = inp.value ? Number(inp.value) : ""; saveMaps(); }
        });
      });
      renderCityRows();
      renderCategoryChecklist();
      renderCalibStatus();
      renderNatPopStatus();
    }

    // BARU (9 Sep 2026) -- pin yang IKUT DIKIRIM ke Layar 2: pin TANPA
    // kategori (pin manual, selalu tampil) + pin BERKATEGORI yang
    // kategorinya sedang DICENTANG di "☑️ Kategori yang Ditampilkan".
    function visiblePins(map) {
      const active = new Set(map.activeCategories || []);
      return (map.pins || []).filter((p) => !p.category || active.has(p.category));
    }

    function renderCalibStatus() {
      const statusEl = el("psMapCalibStatus");
      if (!statusEl) return;
      const map = activeMap();
      const c = map && map.calibration;
      if (c && c.p1 && c.p2) {
        statusEl.textContent = `✅ Terkalibrasi (acuan: ${c.p1.name} & ${c.p2.name}).`;
      } else if (calibArmed) {
        statusEl.textContent = `🎯 Klik di gambar peta untuk titik acuan #${calibArmed}...`;
      } else {
        statusEl.textContent = "⚠️ Belum dikalibrasi -- \"Terapkan ke Peta\" di bawah belum bisa menghitung posisi otomatis.";
      }
    }

    // BARU (9 Sep 2026) -- ☑️ daftar kategori (dari SEMUA pin berkategori
    // di peta aktif) + jumlah titiknya, checkbox mengatur
    // map.activeCategories (dipakai visiblePins() di atas & badge legenda
    // Layar 2, lihat showMap()/present.html).
    function renderCategoryChecklist() {
      const wrap = el("psMapCategoryChecklist");
      if (!wrap) return;
      const map = activeMap();
      if (!map) { wrap.innerHTML = ""; return; }
      const counts = {};
      (map.pins || []).forEach((p) => { if (p.category) counts[p.category] = (counts[p.category] || 0) + 1; });
      const categories = Object.keys(counts).sort();
      if (!map.activeCategories) map.activeCategories = categories.slice(); // default: semua nyala
      if (!categories.length) {
        wrap.innerHTML = '<div class="ps-pointer-hint" style="margin:0;">(belum ada kategori -- isi dari "📋 Daftar Titik dari Tabel" di atas)</div>';
        return;
      }
      wrap.innerHTML = categories.map((cat) => {
        const checked = map.activeCategories.includes(cat) ? "checked" : "";
        const color = categoryColor(cat);
        return `<label style="display:flex; align-items:center; gap:8px; cursor:pointer;">
          <input type="checkbox" data-map-cat="${escapeHtml(cat)}" ${checked} style="margin:0;" />
          <span style="display:inline-block; width:10px; height:10px; border-radius:50%; background:${color};"></span>
          <span style="flex:1;">${escapeHtml(cat)}</span>
          <span style="opacity:.7;">(${counts[cat]})</span>
        </label>`;
      }).join("");
      wrap.querySelectorAll("[data-map-cat]").forEach((cb) => {
        cb.addEventListener("change", () => {
          const cat = cb.dataset.mapCat;
          const set = new Set(map.activeCategories || []);
          if (cb.checked) set.add(cat); else set.delete(cat);
          map.activeCategories = Array.from(set);
          saveMaps();
        });
      });
    }

    // BARU (9 Sep 2026) -- 📋 baris tabel "Kota/Kabupaten | Kategori |
    // Tahun" -- disimpan di map.cityRows (TERPISAH dari map.pins) supaya
    // baris yang belum sempat "🧮 Terapkan ke Peta" tidak hilang & tetap
    // bisa diedit ulang kapan saja (mis. perbaiki typo nama kota) tanpa
    // kehilangan pin yang SUDAH ditaruh dari baris lain.
    function renderCityRows() {
      const wrap = el("psMapCityRows");
      if (!wrap) return;
      const map = activeMap();
      if (!map) { wrap.innerHTML = ""; return; }
      if (!Array.isArray(map.cityRows)) map.cityRows = [];
      wrap.innerHTML = map.cityRows.map((row, i) => `
        <div class="ps-btn-row" style="gap:6px; align-items:center;" data-city-row="${i}">
          <input type="text" list="psIndonesiaCities" value="${escapeHtml(row.city || "")}" data-row-field="city" placeholder="mis. Surabaya" class="columns-lang-select" style="flex:1.4; min-width:0;" />
          <input type="text" list="psMapCategoriesList" value="${escapeHtml(row.category || "")}" data-row-field="category" placeholder="mis. Kaki Dian" class="columns-lang-select" style="flex:1; min-width:0;" />
          <input type="number" value="${row.year || ""}" data-row-field="year" placeholder="Tahun" class="columns-lang-select" style="width:64px;" />
          <button type="button" class="chip-btn small" data-row-del="${i}" title="Hapus baris">🗑️</button>
        </div>
      `).join("");
      wrap.querySelectorAll("[data-row-field]").forEach((inp) => {
        inp.addEventListener("change", () => {
          const i = Number(inp.closest("[data-city-row]").dataset.cityRow);
          if (!map.cityRows[i]) return;
          map.cityRows[i][inp.dataset.rowField] = inp.dataset.rowField === "year" ? (inp.value ? Number(inp.value) : "") : inp.value;
          saveMaps();
        });
      });
      wrap.querySelectorAll("[data-row-del]").forEach((btn) => {
        btn.addEventListener("click", () => {
          map.cityRows.splice(Number(btn.dataset.rowDel), 1);
          saveMaps();
          renderCityRows();
        });
      });
      // Perbarui daftar autocomplete kategori supaya baris BARU bisa
      // langsung memilih kategori yang SUDAH dipakai baris lain/pin lain
      // (menghindari typo -> kategori "ganda" tidak sengaja).
      const catList = el("psMapCategoriesList");
      if (catList) {
        const cats = new Set((map.pins || []).map((p) => p.category).filter(Boolean));
        (map.cityRows || []).forEach((r) => { if (r.category) cats.add(r.category); });
        catList.innerHTML = Array.from(cats).sort().map((c) => `<option value="${escapeHtml(c)}"></option>`).join("");
      }
    }


    loadMaps();
    if (maps.length) activeMapId = maps[0].id;
    renderMapSelect();
    renderMapEditor();
    // BARU (9 Sep 2026) -- isi datalist nama kota SEKALI saja (data
    // statis, tidak berubah per peta) -- lihat js/indonesia-regencies.js.
    if (el("psIndonesiaCities") && typeof window !== "undefined" && Array.isArray(window.INDONESIA_REGENCIES)) {
      el("psIndonesiaCities").innerHTML = window.INDONESIA_REGENCIES.map((r) => `<option value="${escapeHtml(r.n)}"></option>`).join("");
    }

    if (el("psMapSelect")) {
      el("psMapSelect").addEventListener("change", () => {
        activeMapId = el("psMapSelect").value;
        renderMapEditor();
      });
    }
    if (el("psMapNewBtn")) {
      el("psMapNewBtn").addEventListener("click", () => {
        const name = prompt("Nama peta baru (mis. nama acara/venue):", "Peta Baru");
        if (!name || !name.trim()) return;
        const map = { id: "map_" + Date.now().toString(36), name: name.trim(), imageDataUrl: null, pins: [] };
        maps.unshift(map);
        activeMapId = map.id;
        saveMaps();
        renderMapSelect();
        renderMapEditor();
      });
    }
    if (el("psMapRenameBtn")) {
      el("psMapRenameBtn").addEventListener("click", () => {
        const map = activeMap();
        if (!map) return;
        const name = prompt("Nama baru:", map.name);
        if (!name || !name.trim()) return;
        map.name = name.trim();
        saveMaps();
        renderMapSelect();
      });
    }
    if (el("psMapDeleteBtn")) {
      el("psMapDeleteBtn").addEventListener("click", () => {
        const map = activeMap();
        if (!map) return;
        if (!confirm(`Hapus peta "${map.name}"? Semua pin di dalamnya ikut terhapus.`)) return;
        maps = maps.filter((m) => m.id !== map.id);
        activeMapId = maps.length ? maps[0].id : null;
        saveMaps();
        renderMapSelect();
        renderMapEditor();
      });
    }
    // BARU (10 Sep 2026, permintaan operator) -- 💾 Simpan/Muat Peta.
    // "⬇️ Unduh" mengekspor peta AKTIF (gambar dataURL + pins + kalibrasi
    // + cityRows + gaya) apa adanya jadi 1 file .json -- SENGAJA tidak
    // menghitung ulang apa pun, supaya isi file = isi peta di layar
    // persis, tidak mungkin "geser" gara-gara proses ekspor/impor.
    if (el("psMapExportBtn")) {
      el("psMapExportBtn").addEventListener("click", () => {
        const map = activeMap();
        const status = el("psMapExportImportStatus");
        if (!map) { if (status) status.textContent = "⚠️ Pilih/buat peta dulu sebelum diunduh."; return; }
        const payload = { fileType: "bible-app-studio-map", fileVersion: 1, exportedAt: new Date().toISOString(), map };
        const blob = new Blob([JSON.stringify(payload)], { type: "application/json" });
        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        const safeName = (map.name || "peta").trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "") || "peta";
        a.download = `peta-${safeName}.json`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(a.href), 2000);
        if (status) status.textContent = `✅ "${map.name}" diunduh (${(blob.size / 1024).toFixed(0)} KB) -- simpan filenya, bisa diunggah lagi ke perangkat mana pun.`;
      });
    }
    // "⬆️ Unggah" membaca file .json itu kembali, MENAMBAHKAN sebagai
    // peta BARU (bukan menimpa peta yang sedang aktif) supaya operator
    // tidak sengaja kehilangan peta yang sedang dikerjakan -- kalau mau
    // mengganti peta lama, hapus manual sendiri lewat "🗑️ Hapus Peta"
    // setelah memastikan hasil unggahan benar. id peta & id tiap pin
    // DIBUAT BARU (bukan dipakai ulang dari file) supaya tidak pernah
    // bentrok dengan peta yang sudah ada di perangkat ini, TAPI
    // xPct/yPct/label/category/dst tiap pin disalin APA ADANYA -- jadi
    // posisinya di gambar tidak berubah sedikit pun dari saat diunduh.
    if (el("psMapImportBtn") && el("psMapImportInput")) {
      el("psMapImportBtn").addEventListener("click", () => el("psMapImportInput").click());
      el("psMapImportInput").addEventListener("change", (e) => {
        const file = e.target.files && e.target.files[0];
        e.target.value = ""; // supaya bisa unggah file yang SAMA lagi kalau perlu (mis. setelah dibatalkan)
        if (!file) return;
        const status = el("psMapExportImportStatus");
        const reader = new FileReader();
        reader.onerror = () => { if (status) status.textContent = "⚠️ Gagal membaca file."; };
        reader.onload = () => {
          let payload;
          try { payload = JSON.parse(reader.result); } catch (err) { if (status) status.textContent = "⚠️ File bukan .json peta yang valid."; return; }
          const src = payload && payload.map ? payload.map : payload; // BARU -- tetap terima file lama tanpa pembungkus {fileType,map}
          if (!src || typeof src !== "object" || !src.imageDataUrl) { if (status) status.textContent = "⚠️ File ini bukan hasil \"⬇️ Unduh Peta\" yang dikenali."; return; }
          const newMap = JSON.parse(JSON.stringify(src)); // salinan lepas, aman diubah tanpa menyentuh objek asal
          newMap.id = "map_" + Date.now().toString(36);
          newMap.name = (newMap.name || "Peta") + " (diunggah)";
          newMap.everShown = false; // peta hasil unggahan belum pernah ditayangkan DI PERANGKAT INI -- ikuti aturan auto-dorong gaya pin yang sama seperti peta baru lainnya
          (newMap.pins || []).forEach((p) => { p.id = p.id || ("pin_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 7)); });
          maps.unshift(newMap);
          activeMapId = newMap.id;
          saveMaps();
          renderMapSelect();
          renderMapEditor();
          if (status) status.textContent = `✅ "${newMap.name}" berhasil dimuat -- ${(newMap.pins || []).length} pin ada di posisi yang sama seperti saat diunduh.`;
        };
        reader.readAsText(file);
      });
    }
    const mapDz = el("psMapImageDropzone");
    const mapInput = el("psMapImageInput");
    function handleMapImageFile(file) {
      if (!file) return;
      if (!/^image\//.test(file.type)) { alert("Pilih file gambar (jpg/png/webp)."); return; }
      if (file.size > 25 * 1024 * 1024) { alert(`${file.name}: melebihi 25MB.`); return; }
      let map = activeMap();
      if (!map) {
        map = { id: "map_" + Date.now().toString(36), name: file.name.replace(/\.[a-z0-9]+$/i, ""), imageDataUrl: null, pins: [] };
        maps.unshift(map);
        activeMapId = map.id;
      }
      const reader = new FileReader();
      reader.onload = () => {
        map.imageDataUrl = reader.result;
        saveMaps();
        renderMapSelect();
        renderMapEditor();
      };
      reader.readAsDataURL(file);
    }
    if (mapDz && mapInput) {
      mapDz.addEventListener("click", () => mapInput.click());
      mapDz.addEventListener("dragover", (e) => { e.preventDefault(); mapDz.classList.add("dragover"); });
      mapDz.addEventListener("dragleave", () => mapDz.classList.remove("dragover"));
      mapDz.addEventListener("drop", (e) => { e.preventDefault(); mapDz.classList.remove("dragover"); handleMapImageFile(e.dataTransfer.files && e.dataTransfer.files[0]); });
      mapInput.addEventListener("change", () => handleMapImageFile(mapInput.files && mapInput.files[0]));
    }
    // BARU (9 Sep 2026, permintaan operator) -- 🌐 Ambil Peta Dasar dari
    // Online: pengganti unggah manual, hasilnya jadi map.imageDataUrl
    // yang sama (lihat fetchOnlineBaseMap_() di atas). Varian gaya lama
    // (map.styleVariants) DIHAPUS karena gambar dasarnya berubah --
    // kalau tidak, operator bisa lihat gaya "Komik" versi peta yang
    // LAMA menempel di gambar yang BARU (bug halus tapi membingungkan).
    if (el("psMapOnlineFetchBtn")) {
      el("psMapOnlineFetchBtn").addEventListener("click", async () => {
        const btn = el("psMapOnlineFetchBtn");
        const statusEl = el("psMapOnlineFetchStatus");
        // BARU (10 Sep 2026) -- baca pilihan dropdown #psMapOnlineChoice
        // ("blank" | "named_islands") SEBELUM mulai mengambil, supaya
        // operator sudah menentukan peta yang mana yang mau dipakai.
        const choiceEl = el("psMapOnlineChoice");
        const choiceKey = choiceEl ? choiceEl.value : "blank";
        const choiceLabel = choiceKey === "named_islands" ? "peta + nama pulau" : choiceKey === "relief" ? "peta relief" : "peta polos";
        btn.disabled = true;
        if (statusEl) statusEl.textContent = `⏳ Mencari & mengunduh ${choiceLabel} dari Wikimedia Commons...`;
        try {
          const result = await fetchOnlineBaseMap_(choiceKey);
          let map = activeMap();
          if (!map) {
            map = { id: "map_" + Date.now().toString(36), name: "Indonesia (online)", imageDataUrl: null, pins: [] };
            maps.unshift(map);
            activeMapId = map.id;
          }
          map.imageDataUrl = result.dataUrl;
          map.mapStyle = "normal";
          map.styleVariants = {};
          saveMaps();
          renderMapSelect();
          renderMapEditor();
          if (el("psMapStyleSelect")) el("psMapStyleSelect").value = "normal";
          if (statusEl) statusEl.textContent = `✅ Berhasil ambil "${result.title}" (${choiceLabel}) dari Wikimedia Commons.`;
        } catch (err) {
          if (statusEl) statusEl.textContent = "⚠️ Gagal: " + (err && err.message ? err.message : "kesalahan tidak dikenal") + " -- coba lagi, atau unggah manual di atas.";
        } finally {
          btn.disabled = false;
        }
      });
    }
    // BARU (9 Sep 2026, permintaan operator) -- 🎨 Gaya Peta Dasar: ganti
    // dropdown -> proses (kalau belum ada di cache) lewat
    // generateMapStyleVariant_(), simpan ke map.styleVariants supaya
    // pindah gaya berikutnya instan. TIDAK auto-dorong ke Layar 2 --
    // operator tetap tekan "▶️ Tampilkan Peta"/"🎯 Fokus" seperti biasa
    // supaya tidak mengagetkan penonton saat operator baru coba-coba
    // gaya (sama seperti unggah gambar baru yang juga tidak auto-dorong).
    if (el("psMapStyleSelect")) {
      el("psMapStyleSelect").addEventListener("change", async (e) => {
        const map = activeMap();
        if (!map || !map.imageDataUrl) { alert("Unggah/ambil gambar peta dulu."); e.target.value = "normal"; return; }
        const style = e.target.value;
        map.mapStyle = style;
        const statusEl = el("psMapStyleStatus");
        if (style !== "normal" && (!map.styleVariants || !map.styleVariants[style])) {
          if (statusEl) statusEl.textContent = "⏳ Memproses gaya " + style + "...";
          try {
            const variant = await generateMapStyleVariant_(map.imageDataUrl, style);
            if (!map.styleVariants) map.styleVariants = {};
            map.styleVariants[style] = variant;
            if (statusEl) statusEl.textContent = "✅ Gaya diterapkan (tersimpan, bisa dipakai offline mulai sekarang).";
          } catch (err) {
            if (statusEl) statusEl.textContent = "⚠️ Gagal memproses gaya: " + (err && err.message ? err.message : "kesalahan tidak dikenal");
            map.mapStyle = "normal"; e.target.value = "normal";
          }
        } else if (statusEl) {
          statusEl.textContent = style === "normal" ? "" : "✅ Gaya sudah tersimpan sebelumnya (instan, offline).";
        }
        saveMaps();
        renderMapEditor();
      });
    }
    // BARU (9 Sep 2026, permintaan operator) -- 🎨 Gaya Pin: flat (lama)
    // atau 3D Berputar (.pin-3d, lihat css/style.css & present.html).
    // PERBAIKAN (10 Sep 2026, permintaan operator: "gambar titik peta di
    // Studio beda dengan di Layar 2") -- SEBELUMNYA disamakan dengan
    // "Gaya Peta Dasar" (sengaja TIDAK auto-dorong, karena gaya peta
    // perlu diproses/API dulu sebelum layak dikirim). Tapi "Gaya Pin"
    // beda kasus: cuma ganti class CSS, instan, tidak ada proses berat
    // apa pun -- jadi TIDAK ada alasan menahannya manual. SEKARANG auto-
    // dorong ke Layar 2 langsung begitu diganti -- TAPI HANYA kalau peta
    // ini SUDAH PERNAH ditayangkan sebelumnya (map.everShown, ditandai
    // oleh psMapShowBtn/psMapUnfocusBtn/tombol "🎯 Fokus"/item "🗺️ Peta"
    // di Kumpulan Ayat) -- supaya peta yang MASIH DIEDIT & BELUM PERNAH
    // ditayangkan (mis. baru diunggah, belum siap) TIDAK tiba-tiba
    // muncul ke jemaat cuma gara-gara operator lagi coba-coba gaya pin.
    if (el("psMapPinStyleSelect")) {
      el("psMapPinStyleSelect").addEventListener("change", (e) => {
        const map = activeMap();
        if (!map) return;
        map.pinStyle = e.target.value;
        saveMaps();
        renderMapEditor();
        if (map.everShown && map.imageDataUrl) {
          const pins = visiblePins(map);
          const categoryCounts = {};
          pins.forEach((p) => { if (p.category) categoryCounts[p.category] = (categoryCounts[p.category] || 0) + 1; });
          rawPost({ type: "map", action: "show", imageUrl: effectiveMapImage_(map), pinStyle: map.pinStyle || "flat", pins, categoryCounts, nationalPopulation: map.nationalPopulation || null });
        }
      });
    }
    // Klik di atas gambar peta = tambah pin BARU di titik itu (persen
    // relatif terhadap ukuran gambar, supaya tetap pas walau Layar 2
    // beda resolusi/rasio dari pratinjau Studio ini) -- KECUALI sedang
    // dalam mode "🎯 Tandai" kalibrasi (calibArmed), yang menaruh titik
    // acuan BUKAN pin biasa (lihat catatan panjang latLngToPct() di atas).
    if (el("psMapEditorImg")) {
      el("psMapEditorImg").addEventListener("click", (e) => {
        const map = activeMap();
        if (!map) return;
        // PERBAIKAN (10 Sep 2026) -- xPct/yPct SEKARANG dihitung relatif
        // ke kotak gambar yang BENAR-BENAR terlihat (mapEditorImgContainRect_(),
        // bukan seluruh kotak 16:9 termasuk letterbox) -- rumus SAMA
        // PERSIS dengan positionMapContent_()/renderMapPins_() di
        // present.html, supaya titik yang diklik di sini pasti jatuh di
        // titik yang SAMA PERSIS saat ditayangkan ke Layar 2.
        const cr = mapEditorImgContainRect_(e.currentTarget);
        if (!cr.width || !cr.height) return;
        const xPct = ((e.clientX - cr.left) / cr.width) * 100;
        const yPct = ((e.clientY - cr.top) / cr.height) * 100;
        if (xPct < 0 || xPct > 100 || yPct < 0 || yPct > 100) return; // klik di area kosong (letterbox) di luar gambar -- abaikan
        if (calibArmed) {
          const cityInputId = calibArmed === 1 ? "psMapCalib1City" : "psMapCalib2City";
          const cityName = (el(cityInputId) && el(cityInputId).value.trim()) || "";
          const reg = findRegencyByName(cityName);
          if (!reg) { alert(`Kota "${cityName}" tidak ditemukan di daftar. Coba nama lain (mis. tambahkan "Kota"/"Kabupaten" di depannya).`); return; }
          map.calibration = map.calibration || {};
          map.calibration["p" + calibArmed] = { name: reg.n, lat: reg.lat, lng: reg.lng, xPct, yPct };
          calibArmed = null;
          saveMaps();
          renderMapEditor();
          return;
        }
        const label = prompt("Nama titik ini (mis. \"Gazebo Musa\", \"Toilet\", \"Pintu Masuk\"):", "");
        if (label === null) return; // dibatalkan
        map.pins = map.pins || [];
        map.pins.push({ id: "pin_" + Date.now().toString(36), label: label.trim() || ("Titik " + (map.pins.length + 1)), xPct, yPct });
        saveMaps();
        renderMapEditor();
      });
    }
    // BARU (9 Sep 2026) -- tombol "🎯 Tandai" kalibrasi: mempersenjatai
    // calibArmed, operator lanjut klik di gambar (listener di atas).
    if (el("psMapCalib1Btn")) {
      el("psMapCalib1Btn").addEventListener("click", () => {
        if (!el("psMapCalib1City") || !el("psMapCalib1City").value.trim()) { alert("Ketik nama kota acuan #1 dulu."); return; }
        calibArmed = 1;
        renderCalibStatus();
      });
    }
    if (el("psMapCalib2Btn")) {
      el("psMapCalib2Btn").addEventListener("click", () => {
        if (!el("psMapCalib2City") || !el("psMapCalib2City").value.trim()) { alert("Ketik nama kota acuan #2 dulu."); return; }
        calibArmed = 2;
        renderCalibStatus();
      });
    }
    // BARU (9 Sep 2026) -- 📋 Daftar Titik dari Tabel.
    if (el("psMapCityRowAddBtn")) {
      el("psMapCityRowAddBtn").addEventListener("click", () => {
        const map = activeMap();
        if (!map) { alert("Buat/pilih peta dulu."); return; }
        map.cityRows = map.cityRows || [];
        map.cityRows.push({ city: "", category: "", year: "" });
        saveMaps();
        renderCityRows();
      });
    }
    if (el("psMapCityRowApplyBtn")) {
      el("psMapCityRowApplyBtn").addEventListener("click", () => {
        const map = activeMap();
        if (!map) return;
        if (!map.calibration || !map.calibration.p1 || !map.calibration.p2) {
          alert("Kalibrasi peta dulu (2 titik acuan) sebelum menerapkan daftar tabel.");
          return;
        }
        const rows = map.cityRows || [];
        let applied = 0;
        const notFound = [];
        map.pins = map.pins || [];
        rows.forEach((row) => {
          const cityName = (row.city || "").trim();
          const category = (row.category || "").trim();
          if (!cityName || !category) return; // baris belum lengkap -- dilewati, bukan gagal semua
          const reg = findRegencyByName(cityName);
          if (!reg) { notFound.push(cityName); return; }
          const pos = latLngToPct(map, reg.lat, reg.lng);
          if (!pos) return;
          // BARU -- id STABIL dari kota+kategori supaya "🧮 Terapkan ke
          // Peta" yang ditekan ULANG (mis. setelah edit tahun) MEMPERBARUI
          // pin yang sama, bukan menduplikasi.
          // PERBAIKAN (10 Sep 2026, permintaan operator: "pin tidak bisa
          // dihapus"/pin dobel di titik yang sama) -- id SEBELUMNYA
          // dibuat dari TEKS MENTAH yang diketik operator (cityName,
          // row.city) -- kalau kota yang SAMA diketik beda-beda di 2
          // baris tabel (mis. "Surabaya" di satu baris & "Kota Surabaya"
          // di baris lain, keduanya cocok ke regency yang sama lewat
          // findRegencyByName()), akan lahir 2 id BERBEDA yang menaruh 2
          // pin bertumpuk PERSIS di titik yang sama -- kelihatannya "satu
          // pin tidak bisa dihapus" padahal yang terhapus cuma pin paling
          // atas, sisanya (dari baris lain) tetap ada di bawahnya.
          // SEKARANG id dibuat dari NAMA RESMI HASIL PENCARIAN (reg.n),
          // bukan teks mentahnya -- kota yang sama, seberapa pun beda
          // cara mengetiknya, selalu berakhir di id (dan pin) yang SAMA.
          const pinId = "city_" + reg.n.toLowerCase().replace(/[^a-z0-9]+/g, "_") + "_" + category.toLowerCase().replace(/[^a-z0-9]+/g, "_");
          const existing = map.pins.find((p) => p.id === pinId);
          const pinData = { id: pinId, label: reg.n, category, year: row.year || "", xPct: pos.xPct, yPct: pos.yPct };
          if (existing) Object.assign(existing, pinData); else map.pins.push(pinData);
          applied++;
        });
        // PERBAIKAN (10 Sep 2026) -- bersihkan pin DUPLIKAT LAMA yang
        // sempat kebuat dari skema id lama (teks mentah, lihat catatan
        // panjang di atas) -- kota+kategori yang SAMA (label & category
        // sama persis, keduanya sudah nama resmi/reg.n) disisakan HANYA
        // pin yang id-nya sesuai skema BARU (city_<nama resmi>_<kategori>);
        // duplikatnya (id skema lama) dibuang otomatis di sini supaya
        // operator tidak perlu hapus manual satu-satu.
        const seenCatLabel = new Set();
        map.pins = map.pins.filter((p) => {
          if (!p.category) return true; // pin manual, tidak terkait fitur tabel ini, biarkan
          const key = p.category.toLowerCase() + "|" + (p.label || "").toLowerCase();
          const expectedId = "city_" + String(p.label || "").toLowerCase().replace(/[^a-z0-9]+/g, "_") + "_" + p.category.toLowerCase().replace(/[^a-z0-9]+/g, "_");
          if (seenCatLabel.has(key)) return p.id === expectedId; // sudah ada satu -- simpan cuma kalau ini yang skema BARU
          seenCatLabel.add(key);
          return true;
        });
        saveMaps();
        renderMapEditor();
        const status = el("psMapCityRowStatus");
        if (status) {
          status.textContent = notFound.length
            ? `✅ ${applied} titik diterapkan. ⚠️ Tidak ditemukan: ${notFound.join(", ")}.`
            : `✅ ${applied} titik diterapkan ke peta.`;
        }
      });
    }
    // BARU (10 Sep 2026, permintaan operator "isi 514 kabupaten lewat
    // excel") -- ⬇️ Unduh Template Excel: CSV berisi header + SEMUA 514
    // nama kabupaten/kota dari window.INDONESIA_REGENCIES (js/indonesia-
    // regencies.js), kolom Kategori & Tahun dikosongkan supaya operator
    // tinggal isi kolom Kategori di Excel untuk kota yang relevan (baris
    // lain dibiarkan kosong, nanti dilewati saat diunggah kembali -- lihat
    // handleCityRowsUpload_() di bawah). BOM "\uFEFF" di depan supaya
    // Excel Windows langsung baca huruf non-ASCII dengan benar (pola sama
    // seperti saveLangCheckAsCsv() di js/langcheck.js).
    function downloadCityRowsTemplate_() {
      const regencies = (typeof window !== "undefined" && Array.isArray(window.INDONESIA_REGENCIES)) ? window.INDONESIA_REGENCIES : [];
      if (!regencies.length) { alert("Data 514 kabupaten/kota belum termuat (js/indonesia-regencies.js)."); return; }
      const escCsv = (v) => {
        const s = String(v == null ? "" : v);
        return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
      };
      const lines = ["Kota/Kabupaten,Kategori,Tahun"].concat(
        regencies.map((r) => [r.n, "", ""].map(escCsv).join(","))
      );
      const csv = lines.join("\r\n");
      const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "template-titik-peta-514-kabupaten.csv";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 2000);
    }
    if (el("psMapCityRowDownloadBtn")) {
      el("psMapCityRowDownloadBtn").addEventListener("click", downloadCityRowsTemplate_);
    }
    // BARU (10 Sep 2026) -- ⬆️ Unggah dari Excel/CSV: baca file lewat
    // parseCSV() (js/csv.js, sudah dipakai fitur lain di app ini, otomatis
    // kenali pemisah koma/titik-koma/tab), cocokkan header fleksibel
    // (baris pertama dilewati KALAU kolom pertamanya "Kota/Kabupaten" --
    // supaya file yang diunduh dari template di atas maupun file yang
    // operator buat sendiri tanpa header tetap terbaca), lalu baris yang
    // kolom Kategori-nya KOSONG dilewati (bukan error) -- itu memang
    // desainnya: operator cuma isi baris yang relevan di Excel, sisanya
    // dibiarkan kosong. MENGGANTI SELURUH map.cityRows (bukan menambah)
    // supaya tidak ada duplikat kalau operator unggah ulang file yang
    // sama setelah edit -- makanya diberi konfirmasi dulu.
    function handleCityRowsUpload_(file) {
      if (!file) return;
      const map = activeMap();
      if (!map) { alert("Buat/pilih peta dulu."); return; }
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof parseCSV !== "function") { alert("Fitur pembaca CSV (js/csv.js) belum termuat."); return; }
        let records;
        try {
          records = parseCSV(String(reader.result || ""));
        } catch (e) {
          alert("Gagal membaca file: " + (e && e.message ? e.message : "format tidak dikenali"));
          return;
        }
        if (!Array.isArray(records) || !records.length) { alert("File kosong atau tidak terbaca."); return; }
        let rows = records;
        const firstCell = (rows[0] && rows[0][0] || "").trim().toLowerCase();
        if (firstCell === "kota/kabupaten" || firstCell === "kota" || firstCell === "kabupaten") rows = rows.slice(1);
        const newRows = [];
        let skippedEmpty = 0;
        rows.forEach((r) => {
          const city = (r[0] || "").trim();
          const category = (r[1] || "").trim();
          const year = (r[2] || "").trim();
          if (!city) return;
          if (!category) { skippedEmpty++; return; } // belum diisi di Excel -- dilewati, bukan gagal
          newRows.push({ city, category, year: year ? Number(year) || "" : "" });
        });
        if (!newRows.length) {
          alert("Tidak ada baris dengan Kategori terisi di file ini. Isi kolom \"Kategori\" dulu di Excel untuk kota yang mau dipakai.");
          return;
        }
        const existingCount = (map.cityRows || []).length;
        const msg = existingCount
          ? `Ganti ${existingCount} baris tabel saat ini dengan ${newRows.length} baris dari file? (${skippedEmpty} baris lain di file dilewati karena Kategori kosong)`
          : `Tambahkan ${newRows.length} baris dari file? (${skippedEmpty} baris lain di file dilewati karena Kategori kosong)`;
        if (!confirm(msg)) return;
        map.cityRows = newRows;
        saveMaps();
        renderCityRows();
        const status = el("psMapCityRowStatus");
        if (status) status.textContent = `✅ ${newRows.length} baris dimuat dari file. Tekan "🧮 Terapkan ke Peta" untuk menaruh pin-nya.`;
      };
      reader.onerror = () => alert("Gagal membaca file.");
      reader.readAsText(file, "UTF-8");
    }
    if (el("psMapCityRowUploadBtn") && el("psMapCityRowUploadInput")) {
      el("psMapCityRowUploadBtn").addEventListener("click", () => el("psMapCityRowUploadInput").click());
      el("psMapCityRowUploadInput").addEventListener("change", () => {
        const input = el("psMapCityRowUploadInput");
        handleCityRowsUpload_(input.files && input.files[0]);
        input.value = ""; // supaya bisa unggah file yang SAMA lagi kalau operator perbaiki isinya
      });
    }
    // BARU (9 Sep 2026, permintaan operator) -- 🔍 Zoom Peta interaktif.
    // Slider kirim {type:"map", action:"zoom", scale} tiap digeser (input
    // event, bukan cuma "change", supaya terasa langsung/live saat
    // ditayangkan). Tombol ➖/➕ = langkah 25% per klik, ikut menggerakkan
    // posisi slider supaya operator tahu persis angka zoom saat ini.
    function sendMapZoom(pct) {
      const scale = pct / 100;
      rawPost({ type: "map", action: "zoom", scale });
      if (el("psMapZoomValue")) el("psMapZoomValue").value = pct;
    }
    if (el("psMapZoomSlider")) {
      el("psMapZoomSlider").addEventListener("input", () => {
        sendMapZoom(Number(el("psMapZoomSlider").value));
      });
      wireManualValueInput("psMapZoomValue", "psMapZoomSlider");
    }
    if (el("psMapZoomOutBtn")) {
      el("psMapZoomOutBtn").addEventListener("click", () => {
        const slider = el("psMapZoomSlider");
        if (!slider) return;
        slider.value = Math.max(100, Number(slider.value) - 25);
        sendMapZoom(Number(slider.value));
      });
    }
    if (el("psMapZoomInBtn")) {
      el("psMapZoomInBtn").addEventListener("click", () => {
        const slider = el("psMapZoomSlider");
        if (!slider) return;
        slider.value = Math.min(600, Number(slider.value) + 25);
        sendMapZoom(Number(slider.value));
      });
    }
    // Kecilkan helper -- dipakai psMapShowBtn/psMapUnfocusBtn di bawah
    // supaya slider zoom selalu balik ke "100%" saat operator kembali ke
    // peta penuh (biar tidak membingungkan -- slider yang nyasar di 300%
    // padahal peta sudah di-reset ke penuh).
    function resetMapZoomSlider() {
      if (el("psMapZoomSlider")) el("psMapZoomSlider").value = 100;
      if (el("psMapZoomValue")) el("psMapZoomValue").value = "100";
    }
    if (el("psMapShowBtn")) {
      el("psMapShowBtn").addEventListener("click", () => {
        const map = activeMap();
        if (!map || !map.imageDataUrl) { alert("Unggah gambar peta dulu."); return; }
        const pins = visiblePins(map);
        // BARU (9 Sep 2026) -- hitungan per kategori yang SEDANG tampil,
        // dikirim sebagai categoryCounts supaya Layar 2 bisa menunjukkan
        // badge "Kaki Dian: 12  Pos Injil: 8" ke penonton (lihat
        // showMap()/present.html).
        const categoryCounts = {};
        pins.forEach((p) => { if (p.category) categoryCounts[p.category] = (categoryCounts[p.category] || 0) + 1; });
        rawPost({ type: "map", action: "show", imageUrl: effectiveMapImage_(map), pinStyle: map.pinStyle || "flat", pins, categoryCounts, nationalPopulation: map.nationalPopulation || null });
        map.everShown = true; // lihat catatan panjang di listener psMapPinStyleSelect di atas
        resetMapZoomSlider();
      });
    }
    // BARU (9 Sep 2026, permintaan operator) -- lawan dari "🎯 Fokus":
    // balikin Layar 2 dari mode zoom ke peta PENUH lagi (semua pin yang
    // sedang aktif tetap tampil, legenda tetap tampil), TANPA menutup
    // peta seperti "⏹ Hentikan". Sama persis payload-nya dengan
    // psMapShowBtn di atas (showMap() di present.html mereset transform
    // ke scale 1 setiap dipanggil), cuma tombolnya diletakkan berdekatan
    // dengan "🎯 Fokus" di daftar Pin supaya gampang ditemukan operator
    // saat live.
    if (el("psMapUnfocusBtn")) {
      el("psMapUnfocusBtn").addEventListener("click", () => {
        const map = activeMap();
        if (!map || !map.imageDataUrl) return;
        const pins = visiblePins(map);
        const categoryCounts = {};
        pins.forEach((p) => { if (p.category) categoryCounts[p.category] = (categoryCounts[p.category] || 0) + 1; });
        rawPost({ type: "map", action: "show", imageUrl: effectiveMapImage_(map), pinStyle: map.pinStyle || "flat", pins, categoryCounts, nationalPopulation: map.nationalPopulation || null });
        map.everShown = true; // lihat catatan panjang di listener psMapPinStyleSelect di atas
        resetMapZoomSlider();
      });
    }
    if (el("psMapStopBtn")) {
      el("psMapStopBtn").addEventListener("click", () => {
        rawPost({ type: "map", action: "stop" });
        // Reset everShown supaya kalau operator ganti "Gaya Pin" SETELAH
        // menghentikan peta (tapi SEBELUM menekan "Tampilkan" lagi),
        // perubahan gaya TIDAK auto-membuka lagi petanya ke Layar 2 --
        // lihat catatan panjang di listener psMapPinStyleSelect di atas.
        const map = activeMap();
        if (map) map.everShown = false;
      });
    }
    // BARU (9 Sep 2026) -- selipkan REFERENSI peta aktif ke Kumpulan
    // Ayat (lihat catatan addMapToCollection(), js/collections.js).
    if (el("psMapSaveBtn")) {
      el("psMapSaveBtn").addEventListener("click", async () => {
        const map = activeMap();
        if (!map || !map.imageDataUrl) { alert("Unggah gambar peta dulu."); return; }
        if (typeof promptCollectionName !== "function" || typeof addMapToCollection !== "function") return;
        const name = await promptCollectionName();
        if (!name) return;
        const username = typeof currentUser !== "undefined" ? currentUser : null;
        addMapToCollection(username, name, { mapId: map.id, mapName: map.name });
        if (typeof renderCollectionSelect === "function") renderCollectionSelect();
        if (el("psMapSaveStatus")) {
          el("psMapSaveStatus").textContent = `✅ Tersimpan ke kumpulan "${name}".`;
          setTimeout(() => { if (el("psMapSaveStatus")) el("psMapSaveStatus").textContent = ""; }, 4000);
        }
      });
    }

    // BARU (9 Sep 2026, permintaan operator) -- 🌏 Total Penduduk
    // Indonesia (Nasional): toggle tampil/sembunyi LIVE (tidak mereset
    // zoom/pin yang sedang tayang, lihat pushNatPopLive_() di atas).
    if (el("psMapNatPopVisible")) {
      el("psMapNatPopVisible").addEventListener("change", (e) => {
        const map = activeMap();
        if (!map) return;
        if (!map.nationalPopulation) map.nationalPopulation = { value: null, year: "", source: "", sourceUrl: "", visible: false };
        map.nationalPopulation.visible = !!e.target.checked;
        saveMaps();
        pushNatPopLive_();
      });
    }
    // BARU (9 Sep 2026) -- 🔄 Perbarui Otomatis: ambil angka penduduk
    // Indonesia terbaru dari Wikidata (lihat fetchNationalPopulationAuto_()
    // di atas untuk catatan sumber & batasannya), lalu simpan ke peta
    // aktif & langsung dorong ke Layar 2 kalau togglenya sedang nyala.
    if (el("psMapNatPopAutoBtn")) {
      el("psMapNatPopAutoBtn").addEventListener("click", async () => {
        const map = activeMap();
        if (!map) { alert("Pilih/buat peta dulu."); return; }
        const btn = el("psMapNatPopAutoBtn");
        const statusEl = el("psMapNatPopStatus");
        const prevLabel = btn.textContent;
        btn.disabled = true;
        btn.textContent = "⏳ Mencari...";
        try {
          const result = await fetchNationalPopulationAuto_();
          const wasVisible = map.nationalPopulation ? !!map.nationalPopulation.visible : true;
          map.nationalPopulation = {
            value: result.value, year: result.year, source: result.source, sourceUrl: result.sourceUrl,
            updatedAt: new Date().toISOString(), visible: wasVisible,
          };
          saveMaps();
          renderNatPopStatus();
          pushNatPopLive_();
        } catch (err) {
          if (statusEl) statusEl.textContent = "❌ Gagal mengambil data otomatis: " + (err && err.message ? err.message : String(err)) + " -- coba lagi atau isi manual di bawah.";
        } finally {
          btn.disabled = false;
          btn.textContent = prevLabel;
        }
      });
    }
    // BARU (9 Sep 2026, permintaan operator) -- 🔄 Perbarui Semua
    // Populasi/Luas (Wikidata): loop semua pin yang SEDANG TAMPIL (pin
    // manual + pin berkategori yang kategorinya dicentang -- sama seperti
    // visiblePins()), panggil fetchCityDataAuto_() SATU-SATU dengan jeda
    // singkat antar-panggilan (bukan sekaligus paralel) supaya sopan ke
    // server Wikidata & tidak kena rate-limit yang bikin semuanya gagal.
    // Bisa makan waktu lumayan lama kalau pin-nya ratusan (mis. 500 pin x
    // ~0.4 detik jeda = ±3-4 menit, belum termasuk waktu jaringan) --
    // status berjalan ditulis life di bawah tombol supaya operator tahu
    // ini masih bekerja, bukan macet.
    function sleep_(ms) { return new Promise((r) => setTimeout(r, ms)); }
    if (el("psMapBulkAutoBtn")) {
      el("psMapBulkAutoBtn").addEventListener("click", async () => {
        const map = activeMap();
        if (!map) { alert("Pilih/buat peta dulu."); return; }
        const btn = el("psMapBulkAutoBtn");
        const statusEl = el("psMapBulkAutoStatus");
        const pins = visiblePins(map);
        if (!pins.length) { if (statusEl) statusEl.textContent = "⚠️ Tidak ada pin yang sedang tampil (centang kategori dulu, atau tambah pin)."; return; }
        if (!confirm(`Ambil ulang penduduk & luas ${pins.length} kota dari Wikidata sekarang? Bisa makan waktu beberapa menit untuk jumlah besar.`)) return;
        btn.disabled = true;
        let ok = 0, fail = 0;
        for (let i = 0; i < pins.length; i++) {
          const pin = pins[i];
          if (statusEl) statusEl.textContent = `⏳ (${i + 1}/${pins.length}) ${pin.label || ""}…  ✅${ok} ⚠️${fail}`;
          try {
            const data = await fetchCityDataAuto_(pin.label || "");
            if (data.population && data.population.value) {
              pin.population = Math.round(data.population.value);
              pin.populationYear = data.population.year || "";
              pin.populationSource = data.population.source;
            }
            if (data.area && data.area.value) {
              pin.areaKm2 = data.area.value;
              pin.areaSource = data.area.source;
            }
            ok++;
          } catch (e) {
            fail++;
          }
          saveMaps();
          await sleep_(400); // jeda sopan antar-panggilan ke Wikidata
        }
        if (statusEl) statusEl.textContent = `✅ Selesai: ${ok} kota terisi, ${fail} gagal/tidak ditemukan (dari ${pins.length}). Cek daftar Pin di atas untuk detailnya.`;
        btn.disabled = false;
        renderMapEditor();
      });
    }
    // BARU (9 Sep 2026) -- 💾 Simpan Manual: cadangan kalau "Perbarui
    // Otomatis" gagal (offline/CORS/dsb), atau operator memang mau
    // memakai angka dari sumber lain (mis. BPS langsung).
    if (el("psMapNatPopManualSaveBtn")) {
      el("psMapNatPopManualSaveBtn").addEventListener("click", () => {
        const map = activeMap();
        if (!map) { alert("Pilih/buat peta dulu."); return; }
        const valueInp = el("psMapNatPopManualValue");
        const yearInp = el("psMapNatPopManualYear");
        const sourceInp = el("psMapNatPopManualSource");
        const value = valueInp && valueInp.value ? Math.round(Number(valueInp.value)) : null;
        if (!value) { alert("Isi jumlah penduduk dulu (angka)."); return; }
        const wasVisible = map.nationalPopulation ? !!map.nationalPopulation.visible : true;
        map.nationalPopulation = {
          value, year: (yearInp && yearInp.value) || "", source: (sourceInp && sourceInp.value) || "(manual)",
          sourceUrl: "", updatedAt: new Date().toISOString(), visible: wasVisible,
        };
        saveMaps();
        renderNatPopStatus();
        pushNatPopLive_();
        if (valueInp) valueInp.value = "";
        if (yearInp) yearInp.value = "";
        if (sourceInp) sourceInp.value = "";
      });
    }
  }

  function wireLocalVideoTab() {
    const LV_DB_NAME = "bibleAppLocalVideoFolder_v1";
    const LV_STORE = "handles";
    const LV_KEY = "folder";
    let lvFiles = []; // { name, kind: "handle"|"raw", fileHandle?, file? } -- daftar video yang sedang dikenal
    let lvNowPlayingName = "";

    function openLvHandleDb_() {
      return new Promise((resolve, reject) => {
        const req = indexedDB.open(LV_DB_NAME, 1);
        req.onupgradeneeded = () => { req.result.createObjectStore(LV_STORE); };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      });
    }
    async function saveLvFolderHandle_(handle) {
      try {
        const db = await openLvHandleDb_();
        await new Promise((resolve, reject) => {
          const tx = db.transaction(LV_STORE, "readwrite");
          tx.objectStore(LV_STORE).put(handle, LV_KEY);
          tx.oncomplete = resolve; tx.onerror = () => reject(tx.error);
        });
      } catch (e) { /* IndexedDB tidak mendukung simpan handle (browser lama) -- diam-diam lewati, folder cukup diulang manual tiap sesi */ }
    }
    async function loadLvFolderHandle_() {
      try {
        const db = await openLvHandleDb_();
        return await new Promise((resolve) => {
          const tx = db.transaction(LV_STORE, "readonly");
          const req = tx.objectStore(LV_STORE).get(LV_KEY);
          req.onsuccess = () => resolve(req.result || null);
          req.onerror = () => resolve(null);
        });
      } catch (e) { return null; }
    }

    function fmtBytes_(n) {
      if (!n && n !== 0) return "";
      const units = ["B", "KB", "MB", "GB"];
      let i = 0, v = n;
      while (v >= 1024 && i < units.length - 1) { v /= 1024; i++; }
      return v.toFixed(v >= 10 || i === 0 ? 0 : 1) + " " + units[i];
    }

    function setFolderStatus_(text) { if (el("psLvFolderStatus")) el("psLvFolderStatus").textContent = text; }
    function setNowPlaying_(name) {
      lvNowPlayingName = name || "";
      if (el("psLvNowPlaying")) el("psLvNowPlaying").textContent = name ? `🎬 ${name}` : "Belum ada video lokal yang tayang.";
    }

    async function refreshFolderList_(handle) {
      lvFiles = [];
      try {
        for await (const [name, entry] of handle.entries()) {
          if (entry.kind !== "file") continue;
          if (!/\.(mp4|webm|mov|m4v)$/i.test(name)) continue;
          lvFiles.push({ name, kind: "handle", fileHandle: entry });
        }
      } catch (e) {
        setFolderStatus_("⚠️ Gagal membaca folder (izin mungkin dicabut) -- coba \"📂 Hubungkan Folder Video\" lagi.");
        return;
      }
      lvFiles.sort((a, b) => a.name.localeCompare(b.name, "id"));
      renderLvList_();
    }

    async function connectFolder_(promptIfNeeded) {
      if (!window.showDirectoryPicker) {
        setFolderStatus_("⚠️ Browser ini tidak mendukung \"Hubungkan Folder\" (fitur khusus Chrome/Edge terbaru di komputer). Pakai \"➕ Pilih File Video\" sebagai gantinya.");
        return;
      }
      try {
        const handle = await window.showDirectoryPicker({ id: "psLocalVideoFolder", mode: "read" });
        await saveLvFolderHandle_(handle);
        setFolderStatus_(`📂 Terhubung ke folder "${handle.name}" -- daftar video di bawah otomatis mengikuti isi folder ini.`);
        await refreshFolderList_(handle);
      } catch (e) {
        if (e && e.name === "AbortError") return; // operator membatalkan dialog, tidak perlu pesan error
        setFolderStatus_("⚠️ Gagal menghubungkan folder: " + (e && e.message ? e.message : e));
      }
    }

    // Dipanggil SEKALI saat Studio dibuka -- coba pakai lagi folder yang
    // pernah dihubungkan sebelumnya (kalau ada & izinnya masih berlaku)
    // TANPA menampilkan dialog folder lagi, supaya operator tidak perlu
    // pilih ulang tiap buka Studio (lihat catatan panjang di atas fungsi
    // ini untuk kenapa ini dianggap "diingat", bukan "path" mentah).
    async function tryAutoReconnect_() {
      const handle = await loadLvFolderHandle_();
      if (!handle) return;
      try {
        let perm = await handle.queryPermission({ mode: "read" });
        if (perm !== "granted") perm = await handle.requestPermission({ mode: "read" });
        if (perm !== "granted") {
          setFolderStatus_(`📂 Folder "${handle.name}" pernah terhubung, tapi izinnya perlu dikonfirmasi ulang -- tekan "📂 Hubungkan Folder Video" untuk mengizinkan lagi.`);
          return;
        }
        setFolderStatus_(`📂 Terhubung ke folder "${handle.name}" (diingat dari sesi sebelumnya) -- daftar video di bawah otomatis mengikuti isi folder ini.`);
        await refreshFolderList_(handle);
      } catch (e) { /* handle rusak/tidak valid lagi -- diam-diam biarkan, operator tinggal hubungkan ulang manual */ }
    }

    function renderLvList_() {
      const box = el("psLvList");
      if (!box) return;
      const q = ((el("psLvSearch") && el("psLvSearch").value) || "").trim().toLowerCase();
      const filtered = q ? lvFiles.filter((f) => f.name.toLowerCase().includes(q)) : lvFiles;
      if (!filtered.length) {
        box.innerHTML = `<p class="present-saved-empty">${lvFiles.length ? "Tidak ada video yang cocok dicari." : "Belum ada video -- hubungkan folder atau pilih file di atas."}</p>`;
        return;
      }
      box.innerHTML = "";
      filtered.forEach((f) => {
        const row = document.createElement("div");
        row.className = "ps-file-row";
        row.innerHTML = `
          <span class="ps-file-name" title="${escapeHtml(f.name)}">🎬 ${escapeHtml(f.name)}</span>
          <span class="ps-file-actions">
            <button type="button" class="chip-btn small" data-lv-act="show">▶️ Tampilkan</button>
            <button type="button" class="chip-btn small" data-lv-act="addcol" title="Tambahkan ke Kumpulan Ayat (bisa dipindah-pindah urutannya). Slide ini: tampil dulu, panah berikutnya baru main.">➕ Daftar</button>
          </span>`;
        row.querySelector('[data-lv-act="show"]').addEventListener("click", async () => {
          const file = f.kind === "handle" ? await f.fileHandle.getFile() : f.file;
          if (!file) return;
          rawPost({ type: "localvideo", action: "play", blob: file, name: f.name });
          renderStudioPreview({ type: "localvideo", name: f.name });
          setNowPlaying_(f.name);
        });
        // BARU (book190) -- ➕ Daftar: simpan NAMA video ke Kumpulan Ayat (lihat addLocalVideoToCollection(), js/collections.js).
        const addColBtn = row.querySelector('[data-lv-act="addcol"]');
        if (addColBtn) addColBtn.addEventListener("click", async () => {
          if (typeof addLocalVideoToCollection !== "function") return;
          const username = typeof currentUser !== "undefined" ? currentUser : null;
          const sel = el("psCollectionSelect");
          const colName = (sel && sel.value && typeof loadCollections === "function" && loadCollections(username)[sel.value])
            ? loadCollections(username)[sel.value].name
            : await promptCollectionName(username);
          if (!colName) return;
          addLocalVideoToCollection(username, colName, { name: f.name });
          if (typeof renderCollectionSelect === "function") renderCollectionSelect();
          addColBtn.textContent = "✅ Ditambahkan";
          setTimeout(() => { addColBtn.textContent = "➕ Daftar"; }, 1200);
        });
        box.appendChild(row);
      });
    }

    if (el("psLvConnectFolderBtn")) el("psLvConnectFolderBtn").addEventListener("click", () => connectFolder_(true));
    if (el("psLvPickFilesBtn")) el("psLvPickFilesBtn").addEventListener("click", () => { if (el("psLvFileInput")) el("psLvFileInput").click(); });
    if (el("psLvFileInput")) {
      el("psLvFileInput").addEventListener("change", (e) => {
        const picked = Array.from(e.target.files || []).filter((f) => /\.(mp4|webm|mov|m4v)$/i.test(f.name) || f.type.startsWith("video/"));
        if (!picked.length) return;
        // File yang dipilih manual DITAMBAHKAN ke daftar (bukan mengganti
        // isi folder yang mungkin sudah terhubung), supaya keduanya bisa
        // dipakai bersamaan kalau operator mau.
        picked.forEach((file) => {
          const existingIdx = lvFiles.findIndex((f) => f.kind === "raw" && f.name === file.name);
          if (existingIdx !== -1) lvFiles[existingIdx] = { name: file.name, kind: "raw", file };
          else lvFiles.push({ name: file.name, kind: "raw", file });
        });
        lvFiles.sort((a, b) => a.name.localeCompare(b.name, "id"));
        renderLvList_();
        e.target.value = ""; // supaya file yang SAMA bisa dipilih lagi lain kali kalau perlu
      });
    }
    if (el("psLvSearch")) el("psLvSearch").addEventListener("input", renderLvList_);
    if (el("psLvPlayBtn")) el("psLvPlayBtn").addEventListener("click", () => rawPost({ type: "localvideo_control", action: "play" }));
    if (el("psLvPauseBtn")) el("psLvPauseBtn").addEventListener("click", () => rawPost({ type: "localvideo_control", action: "pause" }));
    if (el("psLvStopBtn")) el("psLvStopBtn").addEventListener("click", () => { rawPost({ type: "localvideo", action: "stop" }); setNowPlaying_(""); });
    let lvMuted_ = false;
    if (el("psLvMuteBtn")) el("psLvMuteBtn").addEventListener("click", () => {
      lvMuted_ = !lvMuted_;
      rawPost({ type: "localvideo_control", action: lvMuted_ ? "mute" : "unmute" });
      el("psLvMuteBtn").textContent = lvMuted_ ? "🔊 Bunyikan" : "🔇 Mute";
      el("psLvMuteBtn").classList.toggle("active", lvMuted_);
    });

    // BARU (book190) -- dipakai sendLocalVideoSlide_() (item 🎬 Video Lokal di Kumpulan Ayat) untuk mengambil berkas
    // berdasarkan NAMA: dari daftar saat ini, kalau tidak ada coba sambung ulang folder yang pernah diizinkan.
    window.__psLocalVideo = {
      setNowPlaying: setNowPlaying_,
      getFile: async (name) => {
        const same = (x) => x.name === name || String(x.name).toLowerCase() === String(name).toLowerCase();
        let f = lvFiles.find(same);
        if (!f) {
          const h = await loadLvFolderHandle_();
          if (h) {
            try {
              let perm = await h.queryPermission({ mode: "read" });
              if (perm !== "granted") perm = await h.requestPermission({ mode: "read" });
              if (perm === "granted") { await refreshFolderList_(h); f = lvFiles.find(same); }
            } catch (e) { /* izin ditolak/handle rusak -- biarkan, pemanggil menampilkan petunjuk */ }
          }
        }
        if (!f) return null;
        try { return f.kind === "handle" ? await f.fileHandle.getFile() : f.file; } catch (e) { return null; }
      },
    };
    tryAutoReconnect_(); // coba sambung ulang folder yang pernah dipakai, TANPA dialog (lihat catatan panjang di atas)
  }

  // ------------------------------------------------------------
  // Kanan: Aksi Cepat, Warta, FootNote, Penunjuk & Pen, Tema
  // ------------------------------------------------------------
  function wireQuickActions() {
    if (el("psActBlack")) el("psActBlack").addEventListener("click", () => { rawPost({ type: "black" }); renderStudioPreview({ type: "black" }); });
    if (el("psActBlank")) el("psActBlank").addEventListener("click", () => {
      // Beda dari "Kosongkan": SELALU latar tema polos tanpa teks,
      // apa pun pesan default yang diatur untuk "Kosongkan" (lihat
      // BLANK_MSG_KEY di js/settings.js) -- tombol cepat terpisah
      // supaya operator tidak perlu ganti pengaturan dulu.
      post({ type: "clear" });
    });
    if (el("psActLogo")) el("psActLogo").addEventListener("click", () => {
      let url = localStorage.getItem(LOGO_KEY) || "";
      const entered = prompt("Link gambar logo (JPG/PNG):", url);
      if (entered === null) return;
      url = entered.trim();
      localStorage.setItem(LOGO_KEY, url);
      if (url) { rawPost({ type: "logo", logoUrl: url }); renderStudioPreview({ type: "logo" }); }
    });
    if (el("psActClear")) el("psActClear").addEventListener("click", () => {
      const blank = localStorage.getItem(BLANK_MSG_KEY) || "";
      if (blank) post({ type: "text", text: blank });
      else post({ type: "clear" });
    });
  }

  // ------------------------------------------------------------
  // BARU (28 Agu 2026) -- 🎥 KAMERA & 🖼️ GAMBAR LATAR (tab "🎥 Kamera",
  // kolom kanan). "Sumber Latar" bisa salah satu dari 3: "off" (tanpa
  // latar, tampilan biasa), "camera" (kamera perangkat yang membuka
  // LAYAR 2 -- BUKAN kamera laptop operator yang membuka Studio ini --
  // dipakai sebagai latar hidup), atau "image" (gambar diam yang
  // diunggah operator). Kamera & Gambar SALING MENIADAKAN -- memilih
  // salah satu otomatis mematikan yang lain (lihat applyLatarSource()).
  //
  // getUserMedia() SUNGGUH dipanggil di present.html (lihat catatan
  // panjang di sana), file ini cuma mengirim PERINTAH (on/off +
  // pengaturan) lewat rawPost() & menerima KEMBALI status nyatanya
  // lewat event "ps-camera-status" (dipancarkan js/presentation.js
  // dari pesan "present_camera_status", pola sama seperti
  // "ps-preview-ratio-changed" untuk present_geometry).
  //
  // Gaya tulisan (warna tulisan/border/tebal border) dipakai bersama
  // oleh Kamera & Gambar -- disimpan & dikirim TERPISAH dari payload
  // "camera"/"bgimage" itu sendiri (lewat {type:"latartext"}, lihat
  // sendLatarTextState()) supaya menggeser slider/ganti warna TIDAK
  // memicu ulang stream kamera atau kirim ulang gambar (data-URL bisa
  // besar).
  //
  // Pengaturan (arah kamera/cermin/gaya tulisan/tebal border/warna
  // kustom) DISIMPAN (localStorage, bertahan lintas sesi) -- status
  // NYALA/MATI kamera & gambar gambar itu SENDIRI SENGAJA TIDAK
  // disimpan (`camOn`/`bgImageOn` cuma variabel biasa, mulai dari
  // `false` tiap Studio dibuka ulang) supaya kamera TIDAK pernah
  // otomatis meminta izin/menyala sendiri tanpa operator menekan
  // tombol dulu di sesi itu -- baik demi privasi (kamera tidak
  // diam-diam nyala) maupun karena Layar 2-nya sendiri belum tentu
  // sudah terbuka lagi di sesi baru. Gambar yang diunggah sendiri
  // (data-URL, bisa besar) SENGAJA TIDAK ikut disimpan ke localStorage
  // (risiko kuota penuh) -- hilang begitu Studio ditutup/dimuat ulang,
  // operator perlu unggah ulang di sesi baru.
  // ------------------------------------------------------------
  const CAMERA_KEY = "bible_app_studio_camera_v1";
  const DEFAULT_CAMERA_SETTINGS = {
    facing: "user", mirror: false,
    textMode: "white-black", outlineWidth: 3,
    customInk: "#ffffff", customOutline: "#000000",
  };
  let camOn = false;
  let bgImageOn = false;
  let bgImageDataUrl = null; // BARU -- data-URL gambar latar yang sedang diunggah, tidak disimpan ke localStorage (lihat catatan di atas)

  function loadCameraSettings() {
    let s = { ...DEFAULT_CAMERA_SETTINGS };
    const raw = localStorage.getItem(CAMERA_KEY);
    if (raw) { try { s = { ...s, ...JSON.parse(raw) }; } catch (e) {} }
    return s;
  }
  function saveCameraSettings(partial) {
    const s = { ...loadCameraSettings(), ...partial };
    localStorage.setItem(CAMERA_KEY, JSON.stringify(s));
    return s;
  }
  function sendCameraState(on) {
    const s = loadCameraSettings();
    rawPost({ type: "camera", on: !!on, facingMode: s.facing, mirror: s.mirror });
  }
  // BARU -- gambar latar dikirim APA ADANYA sebagai data-URL (sama
  // pola seperti "slide" di File tab) -- hanya dikirim ULANG saat
  // benar-benar nyala/mati/ganti gambar, TIDAK setiap kali gaya
  // tulisan berubah (lihat sendLatarTextState()).
  function sendBgImageState(on) {
    rawPost({ type: "bgimage", on: !!(on && bgImageDataUrl), url: on ? bgImageDataUrl : null });
  }
  // BARU -- gaya tulisan (dipakai bersama Kamera & Gambar), dikirim
  // WALAU keduanya masih mati -- applyCamTextStyle() di present.html
  // tetap menerapkan gaya tulisannya duluan (siap dipakai begitu latar
  // dinyalakan).
  function sendLatarTextState() {
    const s = loadCameraSettings();
    rawPost({ type: "latartext", mode: s.textMode, widthPx: s.outlineWidth, ink: s.customInk, outline: s.customOutline });
  }
  function setCamStatusText(text) {
    if (el("psCamStatus")) el("psCamStatus").textContent = text;
  }
  function setCamToggleUi(on) {
    const btn = el("psCamToggle");
    if (!btn) return;
    btn.classList.toggle("active", on);
    btn.textContent = on ? "🎥 Matikan Kamera" : "🎥 Aktifkan Kamera";
  }
  function setBgImageToggleUi(on) {
    const btn = el("psBgImageToggle");
    if (!btn) return;
    btn.classList.toggle("active", on);
    btn.textContent = on ? "🖼️ Matikan Gambar Latar" : "🖼️ Pakai sebagai Latar";
  }

  // BARU -- "Sumber Latar" (off/camera/image): satu fungsi tunggal
  // yang menjaga kamera & gambar latar SALING MENIADAKAN. Dipanggil
  // dari tombol toggle Kamera & tombol toggle Gambar, bukan dari
  // event ps-camera-status (status kamera NYATA tetap dilaporkan
  // balik lewat listener terpisah di bawah).
  function setLatarSource(next) {
    if (next === "camera") {
      camOn = true;
      if (bgImageOn) { bgImageOn = false; setBgImageToggleUi(false); sendBgImageState(false); }
      setCamToggleUi(true);
      setCamStatusText("⏳ Meminta izin kamera di jendela Layar 2…");
      sendCameraState(true);
    } else if (next === "image") {
      if (!bgImageDataUrl) return; // belum ada gambar diunggah -- tombol dinonaktifkan lewat CSS/atribut disabled, ini jaga-jaga
      bgImageOn = true;
      if (camOn) { camOn = false; setCamToggleUi(false); setCamStatusText("⚪ Kamera dimatikan."); sendCameraState(false); }
      setBgImageToggleUi(true);
      sendBgImageState(true);
    } else {
      if (camOn) { camOn = false; setCamToggleUi(false); setCamStatusText("⚪ Kamera dimatikan."); sendCameraState(false); }
      if (bgImageOn) { bgImageOn = false; setBgImageToggleUi(false); sendBgImageState(false); }
    }
  }

  function wireCamera() {
    const s = loadCameraSettings();
    if (el("psCamFacingSelect")) el("psCamFacingSelect").value = s.facing;
    if (el("psCamMirror")) el("psCamMirror").checked = !!s.mirror;
    if (el("psCamOutlineSlider")) el("psCamOutlineSlider").value = String(s.outlineWidth);
    if (el("psCamOutlineValue")) el("psCamOutlineValue").value = s.outlineWidth;
    if (el("psCamInkColor")) el("psCamInkColor").value = s.customInk;
    if (el("psCamOutlineColor")) el("psCamOutlineColor").value = s.customOutline;
    document.querySelectorAll("[data-ps-cam-text]").forEach((b) => b.classList.toggle("active", b.dataset.psCamText === s.textMode));

    if (el("psCamToggle")) {
      el("psCamToggle").addEventListener("click", () => setLatarSource(camOn ? "off" : "camera"));
    }
    if (el("psBgImageToggle")) {
      el("psBgImageToggle").addEventListener("click", () => setLatarSource(bgImageOn ? "off" : "image"));
    }
    if (el("psCamFacingSelect")) {
      el("psCamFacingSelect").addEventListener("change", () => {
        saveCameraSettings({ facing: el("psCamFacingSelect").value });
        if (camOn) sendCameraState(true); // ganti arah kamera SAAT AKTIF -- present.html akan me-restart stream-nya (lihat applyCameraPayload())
      });
    }
    if (el("psCamMirror")) {
      el("psCamMirror").addEventListener("change", () => {
        saveCameraSettings({ mirror: el("psCamMirror").checked });
        if (camOn) sendCameraState(true);
      });
    }
    document.querySelectorAll("[data-ps-cam-text]").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll("[data-ps-cam-text]").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        saveCameraSettings({ textMode: btn.dataset.psCamText });
        sendLatarTextState();
      });
    });
    // BARU -- warna tulisan & warna border BEBAS (24-bit, dipilih
    // lewat <input type="color">, bukan cuma 2 preset hitam/putih) --
    // memilih salah satu warna otomatis memindahkan mode ke "custom".
    function activateCustomTextMode() {
      document.querySelectorAll("[data-ps-cam-text]").forEach((b) => b.classList.toggle("active", b.dataset.psCamText === "custom"));
      saveCameraSettings({ textMode: "custom" });
      sendLatarTextState();
    }
    if (el("psCamInkColor")) {
      el("psCamInkColor").addEventListener("input", () => {
        saveCameraSettings({ customInk: el("psCamInkColor").value });
        activateCustomTextMode();
      });
    }
    if (el("psCamOutlineColor")) {
      el("psCamOutlineColor").addEventListener("input", () => {
        saveCameraSettings({ customOutline: el("psCamOutlineColor").value });
        activateCustomTextMode();
      });
    }
    function applyOutline() {
      const v = Number(el("psCamOutlineSlider").value);
      if (el("psCamOutlineValue")) el("psCamOutlineValue").value = v;
      saveCameraSettings({ outlineWidth: v });
      sendLatarTextState();
    }
    if (el("psCamOutlineSlider")) el("psCamOutlineSlider").addEventListener("input", applyOutline);
    wireManualValueInput("psCamOutlineValue", "psCamOutlineSlider");
    sendLatarTextState(); // kirim gaya tersimpan sekali di awal, siap dipakai begitu Kamera/Gambar dinyalakan

    // BARU (8 Sep 2026, permintaan operator) -- toggle Tata Letak
    // "Latar Penuh" (bawaan, kamera/gambar penuh layar + teks ditimpakan
    // di tengah) vs "📐 Kamera Atas, Teks Bawah" (kamera/gambar dipepet
    // ke ATAS, ayat/kidung/pengumuman punya zona SENDIRI di bawahnya,
    // latar solid, tidak saling menimpa) vs "🎬 Latar Penuh + Subtitle"
    // (BARU v2 -- kamera/gambar MEMENUHI LAYAR PENUH seperti nonton
    // video, teks tampil sebagai bar SUBTITLE menempel di bawah) --
    // lihat theme.camLayout (DEFAULT_STAGE_THEME) & body.cam-split/
    // body.cam-subtitle (present.html). Disimpan lewat saveAndSendTheme()
    // (SAMA tempat tema lain disimpan) supaya pulih otomatis & tersinkron
    // dengan pengaturan tema lainnya.
    if (el("psCamLayoutRow")) {
      document.querySelectorAll("#psCamLayoutRow [data-cam-layout]").forEach((btn) => {
        btn.addEventListener("click", () => {
          document.querySelectorAll("#psCamLayoutRow [data-cam-layout]").forEach((b) => b.classList.remove("active"));
          btn.classList.add("active");
          saveAndSendTheme({ camLayout: btn.dataset.camLayout });
        });
      });
    }
    // BARU (8 Sep 2026 v2, permintaan operator "slider biar bebas
    // ukurannya") -- "Ukuran Zona Kamera" (10%-90%, bawaan 42%), khusus
    // mode "📐 Kamera Atas, Teks Bawah" -- makin besar persentasenya,
    // makin besar bagian layar yang dipakai Kamera/Gambar (sisanya
    // otomatis jadi bagian ayat/kidung/pengumuman). Lihat --p-cam-
    // split-pct (present.html).
    if (el("psCamSplitPctSlider")) {
      el("psCamSplitPctSlider").addEventListener("input", () => {
        const v = Number(el("psCamSplitPctSlider").value) || 42;
        if (el("psCamSplitPctValue")) el("psCamSplitPctValue").value = v;
        saveAndSendTheme({ camSplitPct: v });
      });
      wireManualValueInput("psCamSplitPctValue", "psCamSplitPctSlider");
    }
    // BARU (8 Sep 2026 v3, permintaan operator "kamera bulat kanan
    // bawah") -- slider "Ukuran lingkaran Kamera" (120px-420px, bawaan
    // 200px), khusus mode "🔵 Teks Penuh, Kamera Bulat".
    if (el("psCamBubbleSizeSlider")) {
      el("psCamBubbleSizeSlider").addEventListener("input", () => {
        const v = Number(el("psCamBubbleSizeSlider").value) || 200;
        if (el("psCamBubbleSizeValue")) el("psCamBubbleSizeValue").value = v;
        saveAndSendTheme({ camBubbleSize: v });
      });
      wireManualValueInput("psCamBubbleSizeValue", "psCamBubbleSizeSlider");
    }
    // BARU (9 Sep 2026, sesi ke-9, permintaan operator "lingkaran kecil
    // di 5 sisi") -- posisi bubble, berlaku untuk mode "Teks Penuh,
    // Kamera Bulat" MAUPUN "Kamera Penuh, Teks Bulat". Pola SAMA seperti
    // psCamLayoutRow di atas (1 aktif, sisanya lepas "active").
    if (el("psBubblePosRow")) {
      document.querySelectorAll("#psBubblePosRow [data-bubble-pos]").forEach((btn) => {
        btn.addEventListener("click", () => {
          document.querySelectorAll("#psBubblePosRow [data-bubble-pos]").forEach((b) => b.classList.remove("active"));
          btn.classList.add("active");
          saveAndSendTheme({ bubblePos: btn.dataset.bubblePos });
        });
      });
    }
    // BARU (9 Sep 2026, sesi ke-9, permintaan operator "dari kecil sampai
    // besar sekali") -- slider "Ukuran lingkaran Teks" (200px-1200px,
    // bawaan 420px), khusus mode "⭕ Kamera Penuh, Teks Bulat".
    if (el("psTextBubbleSizeSlider")) {
      el("psTextBubbleSizeSlider").addEventListener("input", () => {
        const v = Number(el("psTextBubbleSizeSlider").value) || 420;
        if (el("psTextBubbleSizeValue")) el("psTextBubbleSizeValue").value = v;
        saveAndSendTheme({ textBubbleSize: v });
      });
      wireManualValueInput("psTextBubbleSizeValue", "psTextBubbleSizeSlider");
    }
    // BARU (8 Sep 2026, permintaan operator "video ada subtitle-nya") --
    // toggle "📝 Ayat/Kidung/Pengumuman TETAP tampil di atas video".
    if (el("psVideoTextOverlay")) {
      el("psVideoTextOverlay").addEventListener("change", () => {
        saveAndSendTheme({ videoTextOverlay: el("psVideoTextOverlay").checked });
      });
    }
    // BARU (8 Sep 2026 v4, permintaan operator "latar belakang transparan
    // atau ada backgroundnya") -- zona teks di mode "📐 Kamera Atas, Teks
    // Bawah" SEBELUMNYA selalu solid warna tema (--p-bg), sekarang bisa
    // dicentang supaya TRANSPARAN (kamera/gambar tetap tembus pandang di
    // baliknya, mirip mode Subtitle tapi utk zona bawah yang solid ini).
    // Lihat theme.stageTransparent & body.cam-split #stage (present.html).
    // book175: tulisan menghindari lingkaran kamera (mode "Teks Penuh, Kamera Bulat").
    if (el("psBubbleAvoid")) {
      el("psBubbleAvoid").addEventListener("change", () => {
        saveAndSendTheme({ bubbleAvoid: el("psBubbleAvoid").checked });
      });
    }
    if (el("psStageTransparent")) {
      el("psStageTransparent").addEventListener("change", () => {
        saveAndSendTheme({ stageTransparent: el("psStageTransparent").checked });
      });
    }
    // BARU (12 Sep 2026 v2, permintaan operator "jam kecil di pojok,
    // aktif di ayat/kidung/PDF/apapun") -- 🕐 Jam Pojok: pola SAMA
    // seperti toggle/tombol posisi lain di sini (1 sumber kebenaran,
    // dikirim lewat theme.cornerClockOn/cornerClockPos -- lihat
    // #cornerClockOverlay & applyTheme(), present.html).
    if (el("psCornerClockOn")) {
      el("psCornerClockOn").addEventListener("change", () => {
        saveAndSendTheme({ cornerClockOn: el("psCornerClockOn").checked });
      });
    }
    if (el("psCornerClockPosRow")) {
      const ccPosBtns = Array.from(el("psCornerClockPosRow").querySelectorAll("[data-corner-clock-pos]"));
      ccPosBtns.forEach((btn) => {
        btn.addEventListener("click", () => {
          saveAndSendTheme({ cornerClockPos: btn.dataset.cornerClockPos });
          ccPosBtns.forEach((b) => b.classList.toggle("active", b === btn));
        });
      });
    }
    // BARU (16 Sep 2026, permintaan operator "jam hh:mm:ss:msms di
    // tengah layar") -- 🕐 Jam Tengah: pola SAMA persis dgn toggle Jam
    // Pojok di atas, lihat #centerClockOverlay & applyTheme() (present.html).
    if (el("psCenterClockOn")) {
      el("psCenterClockOn").addEventListener("change", () => {
        saveAndSendTheme({ centerClockOn: el("psCenterClockOn").checked });
      });
    }
    // BARU (9 Sep 2026) -- "🔁 Balik sisi" khusus mode "Kamera Kiri,
    // Konten Kanan", lihat body.cam-split-lr-reverse (present.html).
    if (el("psCamSplitReverse")) {
      el("psCamSplitReverse").addEventListener("change", () => {
        saveAndSendTheme({ camSplitReverse: el("psCamSplitReverse").checked });
      });
    }
    // BARU (9 Sep 2026, sesi ke-9) -- 2 orientasi tambahan yang diminta
    // operator ("teks atas kamera bawah" & "subtitle di atas"). Lihat
    // catatan panjang body.cam-split-reverse-tb & body.cam-subtitle-top
    // di present.html.
    if (el("psCamSplitReverseTB")) {
      el("psCamSplitReverseTB").addEventListener("change", () => {
        saveAndSendTheme({ camSplitReverseTB: el("psCamSplitReverseTB").checked });
      });
    }
    if (el("psCamSubtitleTop")) {
      el("psCamSubtitleTop").addEventListener("change", () => {
        saveAndSendTheme({ camSubtitleTop: el("psCamSubtitleTop").checked });
      });
    }
    // BARU (8 Sep 2026, permintaan operator "tombol shortcut mode & bel")
    // -- lihat definisi fungsi lengkap & catatan panjang di dekat
    // MODE_PRESETS_KEY (bawah, sebelum wireLocalVideoTab()).
    wireModeShortcuts();
    wireBellShortcuts();
    wireModeAndBellKeyboardShortcuts();
    wireQuickMenu(); // BARU (9 Sep 2026, sesi ke-9) -- Fitur A "Menu Cepat ⚡"
    applyScrollbarVisibilityFromStorage_(); // BARU (10 Sep 2026, sesi ke-10)

    // BARU -- 🖼️ Unggah Gambar Latar (dropzone sama pola dengan tab
    // File, tapi 1 gambar saja -- gambar BARU menggantikan yang lama).
    const bgDz = el("psBgImageDropzone");
    const bgInput = el("psBgImageInput");
    function handleBgImageFile(file) {
      if (!file) return;
      if (!/^image\//.test(file.type)) { alert("Pilih file gambar (jpg/png/webp/gif)."); return; }
      if (file.size > 25 * 1024 * 1024) { alert(`${file.name}: melebihi 25MB.`); return; }
      const reader = new FileReader();
      reader.onload = () => {
        bgImageDataUrl = reader.result;
        if (el("psBgImagePreview")) { el("psBgImagePreview").src = bgImageDataUrl; el("psBgImagePreview").hidden = false; }
        if (el("psBgImageToggle")) el("psBgImageToggle").disabled = false;
        if (el("psBgImageName")) el("psBgImageName").textContent = file.name;
        if (bgImageOn) sendBgImageState(true); // gambar sedang tayang & diganti -- kirim ulang yang baru
      };
      reader.readAsDataURL(file);
    }
    if (bgDz && bgInput) {
      bgDz.addEventListener("click", () => bgInput.click());
      bgDz.addEventListener("dragover", (e) => { e.preventDefault(); bgDz.classList.add("dragover"); });
      bgDz.addEventListener("dragleave", () => bgDz.classList.remove("dragover"));
      bgDz.addEventListener("drop", (e) => { e.preventDefault(); bgDz.classList.remove("dragover"); handleBgImageFile(e.dataTransfer.files && e.dataTransfer.files[0]); });
      bgInput.addEventListener("change", () => handleBgImageFile(bgInput.files && bgInput.files[0]));
    }
    if (el("psBgImageRemove")) {
      el("psBgImageRemove").addEventListener("click", () => {
        bgImageDataUrl = null;
        if (bgImageOn) setLatarSource("off");
        if (el("psBgImagePreview")) { el("psBgImagePreview").hidden = true; el("psBgImagePreview").src = ""; }
        if (el("psBgImageToggle")) el("psBgImageToggle").disabled = true;
        if (el("psBgImageName")) el("psBgImageName").textContent = "";
        if (bgInput) bgInput.value = "";
      });
    }
    if (el("psBgImageToggle")) el("psBgImageToggle").disabled = true; // aktif lagi begitu 1 gambar berhasil diunggah

    // Status NYATA dari Layar 2 (berhasil/gagal -- lihat
    // present_camera_status di present.html, diteruskan sebagai event
    // ini oleh js/presentation.js) -- SUMBER KEBENARAN AKHIR, bisa beda
    // dari `camOn` lokal (mis. operator menekan tombol tapi izin
    // kamera ditolak browser -- tombol & status di sini otomatis
    // kembali ke "mati" begitu kabar itu tiba, tidak menggantung
    // menampilkan "aktif" padahal sebenarnya gagal).
    window.addEventListener("ps-camera-status", (e) => {
      const detail = (e && e.detail) || {};
      camOn = !!detail.on;
      setCamToggleUi(camOn);
      if (camOn) setCamStatusText("🟢 Kamera aktif.");
      else if (detail.error) setCamStatusText("❌ Gagal mengaktifkan kamera: " + detail.error);
      else setCamStatusText("⚪ Kamera belum aktif.");
    });
  }

  // ------------------------------------------------------------
  // "Teks Cepat" -- kalimat sekali pakai langsung tayang, tanpa perlu
  // disimpan dulu ke Pengumuman (kolom kiri). Ikut aturan antre di
  // mode dual monitor lewat stageOrSend(), sama seperti tipe konten
  // lain (ayat, YouTube, dst.).
  // ------------------------------------------------------------
  function wireQuickText() {
    const ta = el("psQuickTextArea");
    const showBtn = el("psQuickTextShowBtn");
    const clearBtn = el("psQuickTextClearBtn");
    function doShow() {
      const text = (ta && ta.value.trim()) || "";
      if (!text) return;
      stageOrSend("📝 Teks Cepat", text, () => post({ type: "text", text }));
    }
    if (showBtn) showBtn.addEventListener("click", doShow);
    if (clearBtn) clearBtn.addEventListener("click", () => { if (ta) ta.value = ""; });
  }

  function wireTicker(prefix, type) {
    const input = el(prefix + "Input");
    const count = el(prefix + "Count");
    const showBtn = el(prefix + "ShowBtn");
    const hideBtn = el(prefix + "HideBtn");
    if (input && count) input.addEventListener("input", () => { count.textContent = String(input.value.length); });
    if (showBtn) showBtn.addEventListener("click", () => {
      const text = (input && input.value.trim()) || "";
      if (!text) return;
      rawPost({ type, show: true, text });
    });
    if (hideBtn) hideBtn.addEventListener("click", () => {
      rawPost({ type, show: false, text: "" });
      if (input) input.value = "";
      if (count) count.textContent = "0";
    });
  }

  // ------------------------------------------------------------
  // Penunjuk & Pen -- digambar LANGSUNG DI ATAS kotak pratinjau
  // "Tayang" (#psPreviewBoxWrap), 1:1 sama seperti #pointerDot /
  // #penCanvas di present.html (Layar 2): ukuran titik, glow, warna,
  // dan gaya coretan sama persis, cuma diposisikan pakai % dari kotak
  // pratinjau (bukan px dari layar penuh) supaya akurat walau kotak
  // di-resize. Sebelumnya ada pad terpisah di bawah tombol -- sekarang
  // operator gerakkan kursor langsung di atas gambar pratinjau.
  // ------------------------------------------------------------
  // BARU (12 Sep 2026, permintaan operator "semua slider bisa diketik
  // manual + ada tanda 2 segitiga seperti Kaca Pembesar") -- helper
  // umum yang dipakai SEMUA kolom angka slider di panel ini (Ukuran
  // Pen, Ukuran Teks, Spasi Baris, Ukuran Konten, Ukuran Timer,
  // Ukuran Zona Kamera, Ukuran Lingkaran Kamera/Teks, Ketebalan
  // Border, Zoom Peta, dst) supaya SEMUANYA berkelakuan SAMA PERSIS
  // seperti kolom zoom 🔍 Kaca Pembesar (lihat `magnifyZoomValue` di
  // wirePointerPen() bawah): angkanya bisa DIKETIK manual (dijepit ke
  // rentang min-max slider terkait, commit lewat Enter atau klik di
  // luar kotak), DAN otomatis dapat panah atas/bawah "▲▼" (tanda 2
  // segitiga) bawaan browser untuk <input type="number"> lewat class
  // css "ps-pen-size-value-input" (lihat style.css) -- tidak perlu
  // digambar manual, itu tombol spinner NATIVE dari <input type=
  // "number">.
  //
  // Cara pakai: cukup panggil wireManualValueInput("idInputAngka",
  // "idSliderTerkait") SEKALI setelah slider terkait sudah dipasangi
  // listener "input"-nya sendiri (applyScale(), applyOutline(), dst) --
  // helper ini TIDAK mengulang logika slider tsb, cuma menyalin angka
  // yang diketik ke slider lalu memicu ulang event "input" bawaan
  // slider itu (dispatchEvent), jadi 1 sumber logika saja yang perlu
  // dijaga (di slider), bukan 2 (slider + kotak angka) yang gampang
  // beda kalau salah satu diubah tapi lupa ubah yang lain.
  function wireManualValueInput(numberInputId, sliderId) {
    const input = el(numberInputId);
    const slider = el(sliderId);
    if (!input || !slider) return;
    const min = Number(slider.min || input.min) || 0;
    const max = Number(slider.max || input.max) || 100;
    function commit() {
      let v = Math.round(Number(input.value));
      if (!Number.isFinite(v)) v = Number(slider.value) || min;
      v = Math.min(max, Math.max(min, v));
      input.value = v;
      if (Number(slider.value) !== v) {
        slider.value = v;
        // Memicu ulang listener "input" slider ini supaya semua efek
        // (kirim ke Layar 2, simpan tema, dst) berjalan SAMA PERSIS
        // seperti kalau operator menggeser slidernya langsung.
        slider.dispatchEvent(new Event("input", { bubbles: true }));
      }
    }
    input.addEventListener("change", commit);
    // Enter langsung "commit" tanpa perlu pindah fokus dulu (change
    // baru terpicu kalau kotak kehilangan fokus/blur) -- blur() di
    // sini otomatis memicu "change" di atas. Sama seperti kolom zoom
    // Kaca Pembesar.
    input.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); input.blur(); } });
  }

  // ------------------------------------------------------------
  // PERBAIKAN (24 Sep 2026, laporan operator "pen tidak bisa dicoret-coret,
  // baik di Studio maupun present.html") -- AKAR MASALAH: seluruh Pen
  // bergantung pada js/ink-engine.js (window.InkEngine). Kalau berkas itu
  // tidak ikut ter-upload/ter-deploy, atau cache lama menahannya, `InkEngine`
  // tidak ada -> `studioInk` dulu jadi null -> TIDAK ADA goresan yang
  // digambar maupun dikirim ke Layar 2 (padahal komentar lama di bawah
  // mengklaim "Pen tetap jalan" -- klaim itu ternyata tidak pernah benar).
  // Sekarang: kalau InkEngine tidak ada, dipakai salinan mesin yang SAMA
  // (API identik: begin/append/end/undo/redo/clear/render/...) yang tertanam
  // di sini, jadi Pen + Penghapus + Undo/Redo tetap jalan APA PUN keadaan
  // berkas js/ink-engine.js. (present.html punya salinan tertanam yang sama.)
  // ------------------------------------------------------------
  function createInkEngineFallback_() {
    let actions = [], cursor = 0, current = null;
    function begin(id, mode, color, size, tip) {
      current = { id: id != null ? String(id) : "", mode: mode === "erase" ? "erase" : "draw", color: color || "#ff3b30", size: Math.max(1, Number(size) || 4), tip: tip === "chisel" ? "chisel" : "round", pts: [] };
      return current;
    }
    function append(pts) {
      if (!current || !pts || !pts.length) return;
      for (let i = 0; i < pts.length; i++) {
        const q = pts[i];
        if (q && typeof q.x === "number" && typeof q.y === "number") current.pts.push({ x: q.x, y: q.y });
      }
    }
    function end() {
      if (!current) return null;
      if (current.pts.length < 2) { current = null; return null; }
      actions = actions.slice(0, cursor);
      actions.push(current);
      cursor = actions.length;
      const done = current; current = null; return done;
    }
    function cancelCurrent() { current = null; }
    function undo() { if (cursor <= 0) return false; cursor -= 1; current = null; return true; }
    function redo() { if (cursor >= actions.length) return false; cursor += 1; return true; }
    function clear() { actions = []; cursor = 0; current = null; }
    function getActiveActions() { return actions.slice(0, cursor); }
    function drawChiselAction_(canvas, ctx, a) {
      const NIB_ANGLE = -45 * Math.PI / 180;
      const halfW = Math.max(0.5, (a.size || 4) / 2);
      const dx = Math.cos(NIB_ANGLE) * halfW, dy = Math.sin(NIB_ANGLE) * halfW;
      ctx.save();
      ctx.globalCompositeOperation = a.mode === "erase" ? "destination-out" : "source-over";
      ctx.fillStyle = a.color || "#ff3b30";
      const stampAt = (x, y) => { ctx.beginPath(); ctx.arc(x, y, halfW * 0.92, 0, Math.PI * 2); ctx.fill(); };
      const p0 = a.pts[0];
      stampAt(p0.x * canvas.width, p0.y * canvas.height);
      for (let i = 1; i < a.pts.length; i++) {
        const pa = a.pts[i - 1], pb = a.pts[i];
        const x0 = pa.x * canvas.width, y0 = pa.y * canvas.height;
        const x1 = pb.x * canvas.width, y1 = pb.y * canvas.height;
        ctx.beginPath();
        ctx.moveTo(x0 - dx, y0 - dy); ctx.lineTo(x0 + dx, y0 + dy);
        ctx.lineTo(x1 + dx, y1 + dy); ctx.lineTo(x1 - dx, y1 - dy);
        ctx.closePath(); ctx.fill();
        stampAt(x1, y1);
      }
      ctx.restore();
    }
    function drawAction(canvas, ctx, a) {
      if (!canvas || !ctx || !a || !a.pts || a.pts.length < 2) return;
      if (a.tip === "chisel") { drawChiselAction_(canvas, ctx, a); return; }
      ctx.save();
      ctx.globalCompositeOperation = a.mode === "erase" ? "destination-out" : "source-over";
      ctx.strokeStyle = a.color || "#ff3b30";
      ctx.lineWidth = a.size || 4;
      ctx.lineCap = "round"; ctx.lineJoin = "round";
      ctx.beginPath();
      for (let i = 0; i < a.pts.length; i++) {
        const x = a.pts[i].x * canvas.width, y = a.pts[i].y * canvas.height;
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.restore();
    }
    function render(canvas, ctx) {
      if (!canvas || !ctx) return;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const list = getActiveActions();
      for (let i = 0; i < list.length; i++) drawAction(canvas, ctx, list[i]);
    }
    function drawSegmentLive(canvas, ctx, pts) {
      if (!current || !pts || pts.length < 2) return;
      drawAction(canvas, ctx, { mode: current.mode, color: current.color, size: current.size, tip: current.tip, pts: pts });
    }
    return {
      begin, append, end, cancelCurrent, undo, redo, clear,
      canUndo() { return cursor > 0; }, canRedo() { return cursor < actions.length; },
      getCurrent() { return current; }, getActiveActions, historyLength() { return actions.length; },
      drawAction, render, drawSegmentLive,
    };
  }
  function makeInk_() {
    try { if (typeof InkEngine !== "undefined" && InkEngine && typeof InkEngine.create === "function") return InkEngine.create(); } catch (e) {}
    try { console.warn("[Pen] js/ink-engine.js tidak termuat -- memakai mesin coretan cadangan yang tertanam."); } catch (e) {}
    return createInkEngineFallback_();
  }

  function wirePointerPen() {
    const wrap = el("psPreviewBoxWrap");
    const dot = el("psPointerDot");
    const canvas = el("psPenCanvas");
    const ctx = canvas ? canvas.getContext("2d") : null;
    // BARU (21 Sep 2026) -- 🖊️ mesin riwayat coretan bersama (js/ink-engine.js),
    // supaya pratinjau kecil di Studio ini SELALU sama persis dengan yang
    // ditayangkan di Layar 2 (present.html memakai instans ink engine-nya
    // sendiri, disinkronkan lewat pesan "pen" -- lihat catatan protokol di
    // bawah). Kalau berkas itu belum termuat (mis. cache lama / lupa ter-upload),
    // makeInk_() memakai salinan cadangan yang tertanam di berkas ini.
    const studioInk = makeInk_(); // PERBAIKAN (24 Sep 2026): selalu ada (cadangan tertanam kalau js/ink-engine.js tidak termuat)
    let color = "#ff3b30";
    // BARU (27 Agu 2026) -- ukuran Pen lewat progress bar (#psPenSizeSlider),
    // default 17px (disamakan kira-kira dengan ukuran dasar huruf yang
    // umum dipakai di aplikasi ini, sesuai permintaan). Dikirim juga ke
    // Layar 2 (lewat rawPost({type:"pen", ..., size})) supaya coretan di
    // sana setebal yang dipilih di sini, bukan selalu 4px seperti dulu.
    let penSize = 17;
    const sizeSlider = el("psPenSizeSlider");
    const sizeValueEl = el("psPenSizeValue");
    if (sizeSlider) {
      penSize = Number(sizeSlider.value) || 17;
      sizeSlider.addEventListener("input", () => {
        penSize = Number(sizeSlider.value) || 17;
        if (sizeValueEl) sizeValueEl.value = penSize;
      });
    }
    wireManualValueInput("psPenSizeValue", "psPenSizeSlider");
    // BARU (21 Sep 2026, permintaan operator "ada pen yang tebal, tipis,
    // super tebal") -- 3 tombol preset ketebalan; cukup MENGISI slider yang
    // sudah ada (data-ps-pen-size-preset="4|17|40") lalu memicu ulang event
    // "input"-nya supaya semua efek yang sudah ada (mengirim penSize baru,
    // dst) tetap berjalan lewat SATU sumber logika (slider), sama pola
    // dengan wireManualValueInput() di atas. Berlaku untuk Pen MAUPUN
    // Penghapus -- keduanya memakai slider & preset yang sama (label di
    // index.html berganti otomatis lewat updatePenSizeLabel_() di bawah).
    document.querySelectorAll("[data-ps-pen-size-preset]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (!sizeSlider) return;
        sizeSlider.value = btn.dataset.psPenSizePreset;
        sizeSlider.dispatchEvent(new Event("input", { bubbles: true }));
      });
    });

    // BARU (27 Agu 2026) -- 🔍 Kaca Pembesar: zoom 10%-10000% (default
    // 100%), dikirim bersama posisi kursor tiap mousemove (lihat blok
    // wrap.addEventListener("mousemove", ...) di bawah).
    let magnifyPercent = 100;
    const magnifyZoomSlider = el("psMagnifyZoomSlider");
    const magnifyZoomValue = el("psMagnifyZoomValue");
    if (magnifyZoomSlider) {
      magnifyPercent = Number(magnifyZoomSlider.value) || 100;
      magnifyZoomSlider.addEventListener("input", () => {
        magnifyPercent = Number(magnifyZoomSlider.value) || 100;
        if (magnifyZoomValue) magnifyZoomValue.value = magnifyPercent;
      });
    }
    // BARU (12 Sep 2026, permintaan operator "kolom perbesar bisa diketik
    // manual pakai keyboard") -- `psMagnifyZoomValue` sekarang <input
    // type="number"> (lihat index.html), bukan <span> lagi. Dipakai lewat
    // "change" (jadi TIDAK mengirim apa pun tiap 1 karakter diketik --
    // baru dibaca setelah operator menekan Enter atau klik di luar kotak,
    // supaya angka setengah-jadi seperti "3" saat baru mulai mengetik
    // "350" tidak sempat dipaksa jadi 10% dulu) -- nilai DIJEPIT (clamp)
    // ke rentang 10-10000% yang sama dengan slider, lalu slider & kotak
    // sama-sama disegarkan supaya keduanya SELALU sinkron, apa pun cara
    // terakhir operator mengubah angkanya.
    if (magnifyZoomValue) {
      magnifyZoomValue.addEventListener("change", () => {
        let v = Math.round(Number(magnifyZoomValue.value));
        if (!Number.isFinite(v)) v = magnifyPercent;
        v = Math.min(10000, Math.max(10, v));
        magnifyPercent = v;
        magnifyZoomValue.value = v;
        if (magnifyZoomSlider) magnifyZoomSlider.value = v;
      });
      // Enter langsung "commit" tanpa perlu pindah fokus dulu (change
      // baru terpicu kalau kotak kehilangan fokus/blur) -- blur() di
      // sini otomatis memicu "change" di atas.
      magnifyZoomValue.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); magnifyZoomValue.blur(); } });
    }
    // BARU (21 Sep 2026) -- label & tombol preset ketebalan berganti kata
    // "Pen"/"Penghapus" mengikuti mode yang sedang aktif, supaya operator
    // tidak bingung ukuran yang sedang diatur untuk yang mana.
    function updatePenSizeLabel_() {
      const label = el("psPenSizeFieldLabel");
      if (label) label.textContent = eraserActive ? "Ukuran Penghapus" : "Ukuran Pen/Penunjuk";
    }
    const magnifyBtns = () => Array.from(document.querySelectorAll("[data-ps-magnify-toggle]"));
    // BARU (12 Sep 2026, permintaan operator) -- 🔲 Perbesar Kotak: ukuran
    // kotak viewfinder 10%-80% (default 35%), dikirim bersama posisi
    // kursor tiap mousemove SELAGI belum dikunci (sama pola dengan
    // `magnifyPercent` di atas).
    let boxZoomSizePercent = 35;
    const boxZoomSizeSlider = el("psBoxZoomSizeSlider");
    const boxZoomSizeValue = el("psBoxZoomSizeValue");
    if (boxZoomSizeSlider) {
      boxZoomSizePercent = Number(boxZoomSizeSlider.value) || 35;
      boxZoomSizeSlider.addEventListener("input", () => {
        boxZoomSizePercent = Number(boxZoomSizeSlider.value) || 35;
        if (boxZoomSizeValue) boxZoomSizeValue.value = boxZoomSizePercent;
      });
    }
    if (boxZoomSizeValue) {
      boxZoomSizeValue.addEventListener("change", () => {
        let v = Math.round(Number(boxZoomSizeValue.value));
        if (!Number.isFinite(v)) v = boxZoomSizePercent;
        v = Math.min(80, Math.max(10, v));
        boxZoomSizePercent = v;
        boxZoomSizeValue.value = v;
        if (boxZoomSizeSlider) boxZoomSizeSlider.value = v;
      });
      boxZoomSizeValue.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); boxZoomSizeValue.blur(); } });
    }
    const boxZoomBtns = () => Array.from(document.querySelectorAll("[data-ps-boxzoom-toggle]"));
    // Dipakai SETIAP kali operator beralih ke mode lain (Penunjuk/Pen/
    // Kaca Pembesar/Efek Fokus) ATAU mematikan tombol Perbesar Kotak itu
    // sendiri -- mengembalikan #slideView ke ukuran normal DAN
    // menyembunyikan kotak viewfinder, apa pun keadaan sebelumnya
    // (sedang mencari posisi ATAU sudah terkunci).
    function deactivateBoxZoom_() {
      boxZoomActive = false;
      boxZoomLocked = false;
      boxZoomBtns().forEach((b) => b.classList.remove("active"));
      rawPost({ type: "boxzoom", on: false });
      rawPost({ type: "boxzoom_hover", on: false });
    }
    // BARU (12 Sep 2026) -- 🎯 Efek Fokus, lihat catatan panjang di
    // deklarasi focusClickActive di atas & blok wrap.addEventListener("click", ...)
    // di bawah untuk pengirimannya.
    const focusClickBtns = () => Array.from(document.querySelectorAll("[data-ps-focusclick-toggle]"));

    // akses cepat di atas kotak "Tayang") -- keduanya dicari lewat
    // data-attribute yang sama supaya statusnya selalu sinkron, apa pun
    // tombol mana yang diklik operator.
    const pointerBtns = () => Array.from(document.querySelectorAll("[data-ps-pointer-toggle]"));
    const penBtns = () => Array.from(document.querySelectorAll("[data-ps-pen-toggle]"));
    // BARU (21 Sep 2026) -- 🧹 Penghapus, lihat catatan di atas deklarasi `eraserActive`.
    const eraserBtns = () => Array.from(document.querySelectorAll("[data-ps-eraser-toggle]"));
    const penClearBtns = () => Array.from(document.querySelectorAll("[data-ps-pen-clear]"));
    const undoBtns = () => Array.from(document.querySelectorAll("[data-ps-pen-undo]"));
    const redoBtns = () => Array.from(document.querySelectorAll("[data-ps-pen-redo]"));
    // BARU (21 Sep 2026) -- tombol Undo/Redo dinonaktifkan (bukan cuma
    // dibiarkan tidak berbuat apa-apa) begitu riwayatnya kosong, supaya
    // operator langsung tahu tidak ada apa pun lagi utk dibatalkan/diulang
    // -- sama seperti Microsoft Word menyuramkan ikon Undo/Redo.
    function refreshUndoRedoBtns_() {
      const canUndo = !!(studioInk && studioInk.canUndo());
      const canRedo = !!(studioInk && studioInk.canRedo());
      undoBtns().forEach((b) => { b.disabled = !canUndo; b.classList.toggle("disabled", !canUndo); });
      redoBtns().forEach((b) => { b.disabled = !canRedo; b.classList.toggle("disabled", !canRedo); });
    }

    function syncCanvasSize() {
      if (!wrap || !canvas) return;
      const w = wrap.clientWidth, h = wrap.clientHeight;
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w; canvas.height = h;
      }
    }

    function updateMode() {
      if (wrap) wrap.classList.toggle("ps-pointer-mode", pointerActive || penActive || eraserActive || magnifyActive || focusClickActive || boxZoomActive);
      // PERBAIKAN (24 Sep 2026) -- kelas khusus selagi Pen/Penghapus menyala:
      // mematikan seleksi teks & seret-gambar bawaan browser di kotak pratinjau
      // (lihat .ps-pen-mode di css/style.css & blok mousedown di bawah).
      if (wrap) wrap.classList.toggle("ps-pen-mode", penActive || eraserActive);
      updatePenSizeLabel_();
    }

    document.querySelectorAll("#psPointerColorRow .ps-color-chip").forEach((chip) => {
      chip.addEventListener("click", () => {
        document.querySelectorAll("#psPointerColorRow .ps-color-chip").forEach((c) => c.classList.remove("active"));
        chip.classList.add("active");
        color = chip.dataset.color;
      });
    });
    // BARU (26 Sep 2026, permintaan operator, sinkron dgn present.html) --
    // tombol roda-warna #psPointerColorPick membuka color-picker ASLI
    // (24-bit/RGB penuh) utk MENGGANTI warna swatch kustom
    // #psPointerColorCustomSwatch (yang dipilih lewat handler generik di
    // atas, sama seperti swatch lain).
    (function wirePointerCustomColor_() {
      const swatch = el("psPointerColorCustomSwatch");
      const pickBtn = el("psPointerColorPick");
      const input = el("psPointerColorInput");
      if (!pickBtn || !input) return;
      pickBtn.addEventListener("click", () => { try { input.click(); } catch (e) {} });
      const apply_ = () => {
        const v = input.value || "#7c4dff";
        if (swatch) {
          swatch.style.background = v;
          swatch.dataset.color = v;
          color = v;
          document.querySelectorAll("#psPointerColorRow .ps-color-chip").forEach((c) => c.classList.toggle("active", c === swatch));
        }
      };
      input.addEventListener("input", apply_);
      input.addEventListener("change", apply_);
    })();
    // BARU (26 Sep 2026, permintaan operator "ujungnya bulat, atau miring
    // seperti kuas", sinkron dgn present.html) -- bentuk ujung goresan Pen
    // Studio, lihat drawChiselAction_() di createInkEngineFallback_()/
    // js/ink-engine.js. Dikirim ke Layar 2 lewat rawPost({..., tip}) di
    // addPenPoint_() di bawah.
    let penTip = "round";
    document.querySelectorAll("[data-ps-pen-tip]").forEach((btn) => {
      btn.addEventListener("click", () => {
        penTip = btn.dataset.psPenTip === "chisel" ? "chisel" : "round";
        document.querySelectorAll("[data-ps-pen-tip]").forEach((b) => b.classList.toggle("active", b === btn));
      });
    });
    pointerBtns().forEach((btn) => btn.addEventListener("click", () => {
      pointerActive = !pointerActive;
      penActive = false;
      eraserActive = false;
      magnifyActive = false;
      focusClickActive = false;
      pointerBtns().forEach((b) => b.classList.toggle("active", pointerActive));
      penBtns().forEach((b) => b.classList.remove("active"));
      eraserBtns().forEach((b) => b.classList.remove("active"));
      magnifyBtns().forEach((b) => b.classList.remove("active"));
      focusClickBtns().forEach((b) => b.classList.remove("active"));
      deactivateBoxZoom_();
      if (!pointerActive) { rawPost({ type: "pointer", on: false }); if (dot) dot.style.display = "none"; }
      rawPost({ type: "magnify", on: false });
      updateMode();
    }));
    penBtns().forEach((btn) => btn.addEventListener("click", () => {
      penActive = !penActive;
      pointerActive = false;
      eraserActive = false;
      magnifyActive = false;
      focusClickActive = false;
      penBtns().forEach((b) => b.classList.toggle("active", penActive));
      pointerBtns().forEach((b) => b.classList.remove("active"));
      eraserBtns().forEach((b) => b.classList.remove("active"));
      magnifyBtns().forEach((b) => b.classList.remove("active"));
      focusClickBtns().forEach((b) => b.classList.remove("active"));
      deactivateBoxZoom_();
      if (!penActive) { rawPost({ type: "pointer", on: false }); if (dot) dot.style.display = "none"; }
      rawPost({ type: "magnify", on: false });
      updateMode();
    }));
    // BARU (21 Sep 2026) -- 🧹 Penghapus: mode ke-6, SALING EKSKLUSIF dengan
    // Penunjuk/Pen/Kaca Pembesar/Efek Fokus/Perbesar Kotak (pola sama persis
    // dengan 5 mode lain di atas/bawah). Menggambar goresannya memakai
    // handler mousemove yang SAMA dengan Pen (lihat blok mousemove di bawah)
    // -- yang membedakan cuma `mode: eraserActive ? "erase" : "draw"` saat
    // memanggil studioInk.begin()/rawPost().
    eraserBtns().forEach((btn) => btn.addEventListener("click", () => {
      eraserActive = !eraserActive;
      pointerActive = false;
      penActive = false;
      magnifyActive = false;
      focusClickActive = false;
      eraserBtns().forEach((b) => b.classList.toggle("active", eraserActive));
      pointerBtns().forEach((b) => b.classList.remove("active"));
      penBtns().forEach((b) => b.classList.remove("active"));
      magnifyBtns().forEach((b) => b.classList.remove("active"));
      focusClickBtns().forEach((b) => b.classList.remove("active"));
      deactivateBoxZoom_();
      if (!eraserActive) { rawPost({ type: "pointer", on: false }); if (dot) dot.style.display = "none"; }
      rawPost({ type: "magnify", on: false });
      updateMode();
    }));
    magnifyBtns().forEach((btn) => btn.addEventListener("click", () => {
      magnifyActive = !magnifyActive;
      pointerActive = false;
      penActive = false;
      eraserActive = false;
      focusClickActive = false;
      magnifyBtns().forEach((b) => b.classList.toggle("active", magnifyActive));
      pointerBtns().forEach((b) => b.classList.remove("active"));
      penBtns().forEach((b) => b.classList.remove("active"));
      eraserBtns().forEach((b) => b.classList.remove("active"));
      focusClickBtns().forEach((b) => b.classList.remove("active"));
      deactivateBoxZoom_();
      if (!magnifyActive) rawPost({ type: "magnify", on: false });
      if (dot) dot.style.display = "none";
      rawPost({ type: "pointer", on: false });
      updateMode();
    }));
    // BARU (12 Sep 2026) -- 🎯 Efek Fokus: BEDA dari 3 mode lain di atas
    // (yang aktif SELAMA kursor bergerak), mode ini cuma menunggu 1 KLIK
    // di kotak pratinjau "Tayang" (lihat wrap.addEventListener("click", ...)
    // di bawah) -- tiap klik mengirim 1 payload "clickfocus" yang memicu
    // 1 ring mengembang lalu hilang sendiri di Layar 2 (playFocusRipple_(),
    // present.html), TIDAK ada state "on/off" yang perlu dimatikan di
    // Layar 2 seperti Penunjuk/Kaca Pembesar (tidak ada apa pun yang
    // "menempel" di sana untuk dibersihkan).
    focusClickBtns().forEach((btn) => btn.addEventListener("click", () => {
      focusClickActive = !focusClickActive;
      pointerActive = false;
      penActive = false;
      eraserActive = false;
      magnifyActive = false;
      focusClickBtns().forEach((b) => b.classList.toggle("active", focusClickActive));
      pointerBtns().forEach((b) => b.classList.remove("active"));
      penBtns().forEach((b) => b.classList.remove("active"));
      eraserBtns().forEach((b) => b.classList.remove("active"));
      magnifyBtns().forEach((b) => b.classList.remove("active"));
      deactivateBoxZoom_();
      rawPost({ type: "pointer", on: false });
      rawPost({ type: "magnify", on: false });
      if (dot) dot.style.display = "none";
      updateMode();
    }));
    // BARU (12 Sep 2026, permintaan operator "kotak lebih terang di
    // sekitar area, klik utk mengunci perbesarannya") -- 🔲 Perbesar
    // Kotak: BEDA dari 4 mode lain di atas. Menyalakan tombol ini HANYA
    // menampilkan kotak viewfinder yang mengikuti kursor (lihat blok
    // "mousemove" di bawah) -- belum ada apa pun yang membesar.
    // Mengunci/melepas perbesaran sungguhan terjadi di listener "click"
    // terpisah di bawah (mirip pola Efek Fokus di atas), BUKAN di sini --
    // supaya menyalakan tombolnya sendiri (1x klik tombol ini) tidak
    // langsung mengunci ke posisi kursor terakhir yang mungkin belum pas.
    boxZoomBtns().forEach((btn) => btn.addEventListener("click", () => {
      const turningOn = !boxZoomActive;
      boxZoomActive = turningOn;
      boxZoomLocked = false;
      pointerActive = false;
      penActive = false;
      eraserActive = false;
      magnifyActive = false;
      focusClickActive = false;
      boxZoomBtns().forEach((b) => b.classList.toggle("active", boxZoomActive));
      pointerBtns().forEach((b) => b.classList.remove("active"));
      penBtns().forEach((b) => b.classList.remove("active"));
      eraserBtns().forEach((b) => b.classList.remove("active"));
      magnifyBtns().forEach((b) => b.classList.remove("active"));
      focusClickBtns().forEach((b) => b.classList.remove("active"));
      rawPost({ type: "pointer", on: false });
      rawPost({ type: "magnify", on: false });
      rawPost({ type: "boxzoom", on: false }); // matikan kunci lama (kalau ada) begitu mode diaktifkan/dimatikan ulang
      if (!turningOn) rawPost({ type: "boxzoom_hover", on: false });
      if (dot) dot.style.display = "none";
      updateMode();
    }));
    penClearBtns().forEach((btn) => btn.addEventListener("click", () => {
      rawPost({ type: "pen", clear: true });
      if (studioInk) studioInk.clear();
      if (ctx && canvas) { ctx.clearRect(0, 0, canvas.width, canvas.height); canvas.style.display = "none"; }
      refreshUndoRedoBtns_();
    }));
    // BARU (21 Sep 2026, permintaan operator "hapus yang pakai sistem
    // model back atau control z di microsoft word") -- Undo/Redo: cukup
    // membatalkan/mengembalikan SATU goresan terakhir (draw ATAU erase),
    // bukan menghapus semuanya seperti 🧹 di atas. `studioInk` (pratinjau
    // Studio) & instans ink engine present.html SAMA-SAMA menyimpan
    // riwayatnya sendiri, disinkronkan lewat pesan {type:"pen",
    // action:"undo"|"redo"} -- BUKAN dengan mengirim ulang seluruh
    // coretan, supaya ringan.
    function doPenUndo_() {
      if (!studioInk || !studioInk.undo()) return;
      studioInk.render(canvas, ctx);
      rawPost({ type: "pen", action: "undo" });
      refreshUndoRedoBtns_();
    }
    function doPenRedo_() {
      if (!studioInk || !studioInk.redo()) return;
      studioInk.render(canvas, ctx);
      rawPost({ type: "pen", action: "redo" });
      refreshUndoRedoBtns_();
    }
    undoBtns().forEach((btn) => btn.addEventListener("click", doPenUndo_));
    redoBtns().forEach((btn) => btn.addEventListener("click", doPenRedo_));
    // Ctrl+Z / Ctrl+Y (atau Ctrl+Shift+Z) -- HANYA aktif selagi Pen ATAU
    // Penghapus sedang menyala, dan HANYA kalau operator tidak sedang
    // mengetik di kotak teks lain (supaya tidak "mencuri" Ctrl+Z dari
    // pengumuman/pesan/dst yang mungkin sedang diketik di panel lain).
    document.addEventListener("keydown", (e) => {
      if (!penActive && !eraserActive) return;
      const tag = (e.target && e.target.tagName) || "";
      if (/INPUT|TEXTAREA|SELECT/.test(tag) || (e.target && e.target.isContentEditable)) return;
      if (!(e.ctrlKey || e.metaKey)) return;
      const k = String(e.key || "").toLowerCase();
      // SHORTCUT: Ctrl+Z = urungkan coretan (Undo);  Ctrl+Y atau Ctrl+Shift+Z = ulangi (Redo). Hanya saat alat Pen/Penghapus aktif di Studio.
      // SHORTCUT-GANTI: ubah di DUA tempat -- (1) angka/huruf di baris kode di bawah ini, (2) `def`/`legacy` entri id "pen-undo / pen-redo" di js/shortcuts.js (cari: SHORTCUT-DAFTAR). Cara mudah tanpa menyentuh kode: tombol ⚙️ di bar atas Studio.
      if (k === "z" && !e.shiftKey) { e.preventDefault(); doPenUndo_(); }
      else if (k === "y" || (k === "z" && e.shiftKey)) { e.preventDefault(); doPenRedo_(); }
    });
    refreshUndoRedoBtns_();
    // PERBAIKAN (24 Sep 2026) -- SATU titik goresan (dipakai mouse DAN sentuhan/
    // stylus): mulai goresan baru kalau belum ada, kirim titik ke Layar 2,
    // gambar segmen terbaru di pratinjau. Sebelumnya logika ini tertanam di
    // mousemove saja sehingga layar sentuh tidak pernah bisa mencoret.
    function addPenPoint_(x, y) {
      if (!studioInk) return;
      if (!studioInk.getCurrent()) {
        studioInk.begin(String(penStrokeId), eraserActive ? "erase" : "draw", color, penSize, penTip);
        rawPost({ type: "pen", action: "begin", id: String(penStrokeId), mode: eraserActive ? "erase" : "draw", color, size: penSize, tip: penTip });
      }
      studioInk.append([{ x, y }]);
      rawPost({ type: "pen", action: "append", pts: [{ x, y }] });
      if (ctx && canvas) {
        syncCanvasSize();
        canvas.style.display = "block";
        const cur = studioInk.getCurrent();
        if (cur && cur.pts.length > 1) studioInk.drawSegmentLive(canvas, ctx, cur.pts.slice(-2));
      }
    }
    function fracFromClient_(clientX, clientY) {
      const rect = wrap.getBoundingClientRect();
      const fx = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
      const fy = Math.min(1, Math.max(0, (clientY - rect.top) / rect.height));
      return { x: fx, y: fy };
    }
    if (wrap) {
      wrap.addEventListener("mousemove", (e) => {
        const rect = wrap.getBoundingClientRect();
        let x = (e.clientX - rect.left) / rect.width;
        let y = (e.clientY - rect.top) / rect.height;
        x = Math.min(1, Math.max(0, x));
        y = Math.min(1, Math.max(0, y));
        if (pointerActive) {
          rawPost({ type: "pointer", on: true, x, y, color });
          if (dot) {
            dot.style.display = "block";
            dot.style.color = color;
            dot.style.background = color;
            dot.style.left = (x * 100) + "%";
            dot.style.top = (y * 100) + "%";
          }
        }
        // BARU (21 Sep 2026) -- Pen (draw) & 🧹 Penghapus (erase) BERBAGI
        // handler ini; bedanya cuma `mode`. Protokol baru: "begin" dikirim
        // di mousedown (lihat blok mousedown di bawah), lalu tiap gerakan
        // di sini cuma mengirim 1 titik BARU lewat action:"append" (bukan
        // seluruh segmen 2 titik seperti dulu -- present.html menyimpan
        // sendiri titik sebelumnya lewat ink engine-nya, lihat js/ink-engine.js).
        if ((penActive || eraserActive) && e.buttons === 1) addPenPoint_(x, y);
        if (magnifyActive) {
          rawPost({ type: "magnify", on: true, x, y, percent: magnifyPercent });
        }
        // BARU (12 Sep 2026) -- 🔲 Perbesar Kotak: SELAGI belum dikunci
        // (`!boxZoomLocked`), kotak viewfinder mengikuti kursor terus
        // (sama pola dengan Kaca Pembesar di atas) supaya operator bisa
        // "mencari" posisi yang pas SEBELUM klik utk mengunci. Begitu
        // sudah terkunci, mousemove TIDAK mengirim apa pun lagi (kotak
        // viewfinder-nya sudah disembunyikan sendiri oleh lockBoxZoom()
        // di present.html) -- posisi kursor tidak relevan lagi sampai
        // operator klik sekali lagi utk melepas kunci.
        if (boxZoomActive && !boxZoomLocked) {
          rawPost({ type: "boxzoom_hover", on: true, x, y, sizePercent: boxZoomSizePercent });
        }
      });
      wrap.addEventListener("mousedown", (e) => {
        // PERBAIKAN (24 Sep 2026) -- AKAR MASALAH #2 (terbukti di Chrome): kalau
        // kotak "Tayang" berisi GAMBAR/PDF (<img> bisa diseret) atau ada teks
        // yang terseleksi, menekan tombol mouse lalu menggeser memulai
        // "seret-lepas" (drag & drop) bawaan browser -> Chrome MENGHENTIKAN
        // event mousemove di tengah jalan, jadi goresan cuma beberapa titik
        // lalu mati. preventDefault() di mousedown mencegah seret/seleksi itu.
        if ((penActive || eraserActive) && e.button === 0) {
          e.preventDefault();
          try { const sel = window.getSelection && window.getSelection(); if (sel && sel.removeAllRanges) sel.removeAllRanges(); } catch (err) {}
        }
        // BARU (21 Sep 2026) -- goresan BARU: id unik supaya present.html
        // tahu ini goresan yang berbeda (dipakai kalau nanti perlu dibedakan;
        // hanya ada 1 goresan berjalan dalam satu waktu di sini). Belum
        // memanggil begin() di sini -- dipanggil di mousemove PERTAMA saat
        // tombol mouse ditekan (di atas), supaya klik tanpa gerak sama
        // sekali (tidak pernah masuk mousemove) tidak membuat goresan kosong.
        penStrokeId += 1;
      });
      // BARU (12 Sep 2026) -- 🎯 Efek Fokus: 1 klik di kotak pratinjau
      // (bukan gerak kursor, lihat blok mousemove di atas untuk 3 mode
      // lain) = 1 ring dikirim ke Layar 2 di titik itu persis. Dipasang
      // TERPISAH dari listener "mousemove" di atas supaya tidak mengirim
      // berkali-kali kalau operator cuma menggerakkan kursor tanpa klik.
      wrap.addEventListener("click", (e) => {
        if (focusClickActive) {
          const rect = wrap.getBoundingClientRect();
          let x = (e.clientX - rect.left) / rect.width;
          let y = (e.clientY - rect.top) / rect.height;
          x = Math.min(1, Math.max(0, x));
          y = Math.min(1, Math.max(0, y));
          rawPost({ type: "clickfocus", x, y });
          return;
        }
        // BARU (12 Sep 2026) -- 🔲 Perbesar Kotak: klik PERTAMA (belum
        // terkunci) = kunci & perbesar bagian kotak persis di posisi
        // klik ini. Klik KEDUA (sudah terkunci) = lepas kunci, balik ke
        // ukuran normal & kotak viewfinder mengikuti kursor lagi (siap
        // dipilih ulang) -- operator TIDAK perlu mematikan tombolnya
        // dulu hanya utk memilih bagian lain.
        if (boxZoomActive) {
          const rect = wrap.getBoundingClientRect();
          let x = (e.clientX - rect.left) / rect.width;
          let y = (e.clientY - rect.top) / rect.height;
          x = Math.min(1, Math.max(0, x));
          y = Math.min(1, Math.max(0, y));
          if (!boxZoomLocked) {
            boxZoomLocked = true;
            rawPost({ type: "boxzoom", on: true, x, y, sizePercent: boxZoomSizePercent });
          } else {
            boxZoomLocked = false;
            rawPost({ type: "boxzoom", on: false });
            // Kotak viewfinder langsung disegarkan di posisi klik ini
            // juga (bukan menunggu mousemove berikutnya) supaya tidak
            // ada "kekosongan" sesaat tanpa viewfinder maupun perbesaran.
            rawPost({ type: "boxzoom_hover", on: true, x, y, sizePercent: boxZoomSizePercent });
          }
          return;
        }
      });
      // BARU (21 Sep 2026) -- mengakhiri goresan Pen/Penghapus yang sedang
      // berjalan (protokol "end", lihat catatan di blok mousemove di atas).
      // Dipasang di window (bukan wrap) supaya tetap tertangkap walau mouse
      // dilepas SETELAH keluar dari kotak pratinjau. `end()` (js/ink-engine.js)
      // otomatis mengabaikan klik tanpa gerak (<2 titik) -- tidak masuk
      // riwayat Undo, sesuai catatan di berkas itu.
      function endPenStroke_() {
        if (!studioInk || !studioInk.getCurrent()) return;
        studioInk.end();
        rawPost({ type: "pen", action: "end" });
        refreshUndoRedoBtns_();
      }
      // PERBAIKAN (24 Sep 2026) -- jaring pengaman tambahan: selama Pen/Penghapus
      // menyala, seret-lepas & seleksi teks di kotak pratinjau dibatalkan.
      wrap.addEventListener("dragstart", (e) => { if (penActive || eraserActive) e.preventDefault(); });
      wrap.addEventListener("selectstart", (e) => { if (penActive || eraserActive) e.preventDefault(); });
      // PERBAIKAN (24 Sep 2026) -- dukungan LAYAR SENTUH/stylus (laptop touchscreen,
      // tablet): sebelumnya cuma ada event mouse, sedangkan geser jari di Chrome
      // hanya menggulung halaman (tidak pernah jadi mousemove) -> tidak bisa
      // mencoret sama sekali. Sekarang jari/stylus memakai jalur titik yang sama.
      wrap.addEventListener("touchstart", (e) => {
        if (!(penActive || eraserActive) || !e.touches || !e.touches.length) return;
        e.preventDefault();
        penStrokeId += 1;
        const t = e.touches[0], pt = fracFromClient_(t.clientX, t.clientY);
        addPenPoint_(pt.x, pt.y);
      }, { passive: false });
      wrap.addEventListener("touchmove", (e) => {
        if (!(penActive || eraserActive) || !e.touches || !e.touches.length) return;
        e.preventDefault();
        const t = e.touches[0], pt = fracFromClient_(t.clientX, t.clientY);
        addPenPoint_(pt.x, pt.y);
      }, { passive: false });
      wrap.addEventListener("touchend", () => { endPenStroke_(); });
      wrap.addEventListener("touchcancel", () => { endPenStroke_(); });
      window.addEventListener("mouseup", endPenStroke_);
      wrap.addEventListener("mouseleave", () => {
        endPenStroke_();
        if (pointerActive) { rawPost({ type: "pointer", on: false }); if (dot) dot.style.display = "none"; }
        if (magnifyActive) rawPost({ type: "magnify", on: false });
        // Kotak viewfinder (BELUM terkunci) ikut sembunyi saat kursor
        // keluar kotak pratinjau -- SAMA seperti Kaca Pembesar di atas.
        // Kalau SUDAH terkunci, JANGAN disentuh -- perbesaran harus tetap
        // menempel di Layar 2 walau kursor operator pindah ke tempat lain
        // (mis. mau menulis pengumuman sambil bagian itu tetap membesar).
        if (boxZoomActive && !boxZoomLocked) rawPost({ type: "boxzoom_hover", on: false });
      });
      // BARU (21 Sep 2026) -- pratinjau kecil Studio ikut digambar ulang
      // dari riwayat (bukan cuma di-resize kosong seperti sebelumnya) saat
      // jendela berganti ukuran, konsisten dengan present.html.
      window.addEventListener("resize", () => { syncCanvasSize(); if (studioInk && ctx && canvas) studioInk.render(canvas, ctx); });
    }
  }

  // BARU (6 Sep 2026, permintaan operator) -- `timerScale`: SATU angka
  // TERPISAH dari `scale` (Ukuran Teks ayat/kidung/dst) -- lihat catatan
  // panjang di slider "Ukuran Timer/Stopwatch" (index.html) & --p-timer-
  // scale (present.html). Default 1 (100%), rentang jauh lebih lebar
  // (0.5x-10x) daripada `scale` karena kebutuhannya beda (angka besar
  // untuk dilihat dari jauh saat permainan/aktivitas, bukan untuk
  // kenyamanan baca ayat).
  // BARU (8 Sep 2026, permintaan operator) -- `camLayout`: tata letak
  // Kamera/Gambar Latar terhadap ayat/kidung/pengumuman -- "full"
  // (bawaan lama, latar penuh layar + teks ditimpakan di tengah),
  // "split" (kamera/gambar di ATAS, teks di zona SENDIRI di bawah,
  // lihat body.cam-split di <style> present.html), atau "subtitle"
  // (BARU v2 -- kamera/gambar MEMENUHI LAYAR PENUH seperti nonton
  // video, teks tampil sebagai BAR SUBTITLE menempel di bawah, lihat
  // body.cam-subtitle). `camSplitPct`: tinggi zona kamera (%) untuk
  // mode "split", bisa diatur bebas lewat slider (bawaan 42).
  // BARU (12 Sep 2026 v2) -- `cornerClockOn`/`cornerClockPos`: 🕐 Jam
  // Pojok (lihat #cornerClockOverlay, present.html) -- lapisan jam kecil
  // independen dari showMain()/showTimer()/dst, tetap tampil di ATAS
  // konten apa pun yang sedang tayang. Bawaan mati (cornerClockOn:
  // false) supaya operator yang belum pernah menyentuh fiturnya tidak
  // tiba-tiba melihat jam baru muncul di Layar 2.
  const DEFAULT_STAGE_THEME = { slideAnim: "none", swatch: "gelap", font: "'Merriweather', Georgia, serif", bgColor: "#05070c", ink: "#f5f2e8", scale: 1, lineHeight: 1.35, contentScale: 1, kidungGap: 1, koorLabelScale: 1.6, kidungNoColor: true, refScale: 1.5, refColor: "", bold: false, timerScale: 1, timerStyle: "classic", timerClockColor: "", timerClockPos: "center", timerClockStroke: "", timerClockStrokeWidth: 3, camLayout: "full", camSplitPct: 42, camBubbleSize: 200, videoTextOverlay: false, camSplitReverseTB: false, camSubtitleTop: false, bubblePos: "br", textBubbleSize: 420, cornerClockOn: false, cornerClockPos: "top-left", centerClockOn: false, autoFit: true, refSubScale: 1, refSubFont: "", kidungAlign: "center", skin: "" };
  // BARU (book185) -- 🎞️ Animasi Pindah Slide di Layar 2. Pilihan disimpan di
  // theme.slideAnim (none | book | shrink | right | up | left | down | plane),
  // dikirim ke present.html lewat pesan "theme" yang sama dengan pengaturan
  // tampilan lain. Bawaan "none" = tampilan lama tidak berubah.
  function markSlideAnimButtons_(name) {
    const grid = document.getElementById("psSlideAnimGrid");
    if (!grid) return;
    const cur = name || "none";
    grid.querySelectorAll("button[data-anim]").forEach((b) => {
      const on = b.getAttribute("data-anim") === cur;
      b.style.outline = on ? "2px solid #ffd84a" : "";
      b.style.background = on ? "rgba(255,216,74,0.22)" : "";
      b.setAttribute("aria-pressed", on ? "true" : "false");
    });
  }

  // Sama seperti koorColorForBg() di present.html (Layar 2) -- kuning
  // terang kontras bagus di latar gelap tapi nyaris tak kelihatan di
  // latar terang (tema Terang/Sepia), jadi diganti emas gelap otomatis.
  function koorColorForBg(hex) {
    const h = String(hex || "").replace("#", "");
    if (h.length !== 6) return "#ffd84a";
    const r = parseInt(h.slice(0, 2), 16), g = parseInt(h.slice(2, 4), 16), b = parseInt(h.slice(4, 6), 16);
    const luma = 0.299 * r + 0.587 * g + 0.114 * b;
    return luma > 170 ? "#8a6d00" : "#ffd84a";
  }

  // BARU (v54) -- 24 warna pilihan untuk tulisan nama kitab di Layar 2.
  const REF_COLORS_ = [
    ["#ffd84a", "Kuning"], ["#f5b301", "Emas Terang"], ["#ff9f1c", "Oranye"], ["#ff6b35", "Oranye Tua"],
    ["#ff4d4d", "Merah"], ["#e63946", "Merah Tua"], ["#ff7aa8", "Merah Muda"], ["#ff4fa3", "Pink"],
    ["#d96bff", "Ungu Muda"], ["#a66bff", "Ungu"], ["#7c83ff", "Biru Keunguan"], ["#4d7cff", "Biru"],
    ["#1d4ed8", "Biru Tua"], ["#4fc3f7", "Biru Muda"], ["#22d3ee", "Cyan"], ["#2dd4bf", "Tosca"],
    ["#34d399", "Hijau Mint"], ["#4ade80", "Hijau Muda"], ["#22a559", "Hijau"], ["#a3e635", "Hijau Lemon"],
    ["#ffffff", "Putih"], ["#d1d5db", "Abu Terang"], ["#a8825a", "Cokelat Muda"], ["#111111", "Hitam"]
  ];
  function markRefColorActive_(color) {
    const grid = el("psRefColorGrid");
    if (!grid) return;
    grid.querySelectorAll(".ps-ref-color-swatch").forEach((b) => {
      const on = (b.dataset.refColor || "") === (color || "");
      b.style.outline = on ? "3px solid var(--ps-accent, #2f5ad6)" : "none";
      b.style.outlineOffset = "1px";
    });
  }

  // Selain dikirim ke Layar 2, font & warna tema juga diterapkan ke
  // kotak pratinjau Studio sendiri (#psPreviewBoxWrap) -- supaya
  // pratinjau "Tayang" benar-benar 1:1 mirip Layar 2 (bukan cuma warna
  // gelap default), termasuk untuk akurasi posisi Penunjuk/Pen yang
  // bergantung pada baris kalimat patah di titik yang sama.
  function applyThemeToStudioPreview(theme) {
    const wrap = el("psPreviewBoxWrap");
    if (!wrap) return;
    const bg = theme.bgColor || DEFAULT_STAGE_THEME.bgColor;
    wrap.style.setProperty("--ps-preview-bg", bg);
    wrap.style.setProperty("--ps-preview-ink", theme.ink || DEFAULT_STAGE_THEME.ink);
    wrap.style.setProperty("--ps-preview-koor", koorColorForBg(bg));
    // v54 -- warna nama kitab di pratinjau mengikuti pilihan (kosong = bawaan).
    if (theme.refColor) { wrap.style.setProperty("--ps-preview-refcolor", theme.refColor); wrap.setAttribute("data-refcolor", "1"); }
    else { wrap.style.removeProperty("--ps-preview-refcolor"); wrap.removeAttribute("data-refcolor"); }
    const box = el("psPreviewBox");
    if (box) box.style.fontFamily = theme.font || DEFAULT_STAGE_THEME.font;
  }

  function applyStoredTheme() {
    const raw = localStorage.getItem(THEME_KEY);
    let theme = { ...DEFAULT_STAGE_THEME };
    if (raw) { try { theme = { ...theme, ...JSON.parse(raw) }; } catch (e) {} }
    document.querySelectorAll("#psThemeGrid [data-theme]").forEach((b) => b.classList.toggle("active", b.dataset.theme === theme.swatch));
    if (el("psFontSelect")) el("psFontSelect").value = theme.font;
    if (el("psBgColor")) el("psBgColor").value = theme.bgColor;
    if (el("psFontScale")) el("psFontScale").value = String(Math.round(theme.scale * 100));
    // BARU (4 Sep 2026) -- pulihkan juga angka % yang ditampilkan di
    // samping slider Ukuran Teks/Spasi Baris saat panel dibuka ulang.
    if (el("psFontScaleValue")) el("psFontScaleValue").value = Math.round(theme.scale * 100);
    if (el("psFontScaleValueCam")) el("psFontScaleValueCam").value = Math.round(theme.scale * 100); // BARU (7 Sep 2026 v4)
    if (el("psLineHeight")) el("psLineHeight").value = String(Math.round(theme.lineHeight * 100));
    if (el("psLineHeightValue")) el("psLineHeightValue").value = Math.round(theme.lineHeight * 100);
    // BARU (28 Agu 2026) -- "Ukuran Konten" (lebar kotak teks di
    // layar), lihat catatan --p-content-scale di present.html.
    if (el("psContentScale")) el("psContentScale").value = String(Math.round((theme.contentScale || 1) * 100));
    // BARU (1 Okt 2026) -- pulihkan pengaturan tampilan Kidung.
    if (el("psKidungGap")) el("psKidungGap").value = String(Math.round((typeof theme.kidungGap === "number" ? theme.kidungGap : 1) * 100));
    if (el("psKidungGapValue")) el("psKidungGapValue").value = Math.round((typeof theme.kidungGap === "number" ? theme.kidungGap : 1) * 100);
    if (el("psKoorLabelScale")) el("psKoorLabelScale").value = String(Math.round((theme.koorLabelScale || 1.6) * 100));
    if (el("psKoorLabelScaleValue")) el("psKoorLabelScaleValue").value = Math.round((theme.koorLabelScale || 1.6) * 100);
    if (el("psKidungNoColor")) el("psKidungNoColor").checked = theme.kidungNoColor !== false;
    // BARU (book190) -- pulihkan Auto Full & ukuran/font info kidung.
    syncAutoFitUi_(theme.autoFit !== false);
    if (el("psRefSubScale")) el("psRefSubScale").value = String(Math.round((theme.refSubScale || 1) * 100));
    if (el("psRefSubScaleValue")) el("psRefSubScaleValue").value = Math.round((theme.refSubScale || 1) * 100);
    if (el("psRefSubFont")) el("psRefSubFont").value = theme.refSubFont || "";
    if (el("psKidungAlign")) el("psKidungAlign").value = theme.kidungAlign || "center"; // book198
    markSlideAnimButtons_(theme.slideAnim); // BARU (book185)
    // BARU (v54) -- pulihkan ukuran & warna tulisan nama kitab (Layar 2).
    if (el("psRefScale")) el("psRefScale").value = String(Math.round((theme.refScale || 1.5) * 100));
    if (el("psRefScaleValue")) el("psRefScaleValue").value = Math.round((theme.refScale || 1.5) * 100);
    markRefColorActive_(theme.refColor || "");
    // BARU (6 Sep 2026) -- pulihkan slider "Ukuran Timer/Stopwatch" saat
    // panel Studio dibuka ulang/dimuat ulang, pola sama seperti
    // psContentScale di atas.
    if (el("psTimerScale")) el("psTimerScale").value = String(Math.round((theme.timerScale || 1) * 100));
    if (el("psTimerScaleValue")) el("psTimerScaleValue").value = Math.round((theme.timerScale || 1) * 100);
    // BARU (12 Sep 2026) -- pulihkan tombol gaya tampilan Timer/Stopwatch
    // aktif ("Klasik"/"⭕ Lingkaran Besar") saat panel dibuka ulang, pola
    // SAMA seperti tombol posisi Jam Target di bawah.
    if (el("psTimerStyleRow")) {
      const savedStyle = theme.timerStyle || "classic";
      Array.from(el("psTimerStyleRow").querySelectorAll("[data-timer-style]")).forEach((b) => {
        b.classList.toggle("active", b.dataset.timerStyle === savedStyle);
      });
    }
    // PERBAIKAN (7 Sep 2026) -- pulihkan juga tombol aktif "WARNA ANGKA
    // COUNTDOWN" (Jam Target) saat panel dibuka ulang -- sebelumnya tidak
    // dipulihkan sama sekali di sini (beda dari kirim ke Layar 2 di atas
    // yang sudah diperbaiki juga, lihat catatan panjang di
    // saveAndSendTheme()).
    if (el("psTimerClockColorRow")) {
      const savedColor = theme.timerClockColor || "";
      Array.from(el("psTimerClockColorRow").querySelectorAll("[data-timerclock-color]")).forEach((b) => {
        b.classList.toggle("active", b.dataset.timerclockColor === savedColor);
      });
    }
    if (el("psTimerClockColorCustom") && theme.timerClockColor) el("psTimerClockColorCustom").value = theme.timerClockColor;
    // BARU (7 Sep 2026 v3) -- pulihkan juga tombol aktif WARNA STROKE
    // angka Jam Target (pola SAMA seperti warna angka di atas).
    if (el("psTimerClockStrokeRow")) {
      const savedStroke = theme.timerClockStroke || "";
      Array.from(el("psTimerClockStrokeRow").querySelectorAll("[data-timerclock-stroke]")).forEach((b) => {
        b.classList.toggle("active", b.dataset.timerclockStroke === savedStroke);
      });
    }
    if (el("psTimerClockStrokeCustom") && theme.timerClockStroke) el("psTimerClockStrokeCustom").value = theme.timerClockStroke;
    if (el("psTimerClockStrokeWidthRow")) {
      const savedW = theme.timerClockStrokeWidth || 3;
      Array.from(el("psTimerClockStrokeWidthRow").querySelectorAll("[data-timerclock-stroke-w]")).forEach((b) => {
        b.classList.toggle("active", Number(b.dataset.timerclockStrokeW) === savedW);
      });
    }
    // BARU (7 Sep 2026) -- pulihkan tombol posisi Jam Target yang aktif.
    if (el("psTimerClockPosGrid")) {
      const savedPos = theme.timerClockPos || "center";
      Array.from(el("psTimerClockPosGrid").querySelectorAll("[data-timerclock-pos]")).forEach((b) => {
        b.classList.toggle("active", b.dataset.timerclockPos === savedPos);
      });
    }
    // BARU (4 Sep 2026) -- pulihkan status centang "Tulisan Tebal" saat
    // panel Studio dibuka ulang/dimuat ulang.
    if (el("psFontBold")) el("psFontBold").checked = !!theme.bold;
    // BARU (8 Sep 2026) -- pulihkan tombol aktif Tata Letak Kamera
    // (Penuh/Split/Subtitle/Bubble) & slider "Ukuran Zona Kamera", lihat
    // catatan panjang camLayout/camSplitPct di DEFAULT_STAGE_THEME.
    if (el("psCamLayoutRow")) {
      const savedLayout = theme.camLayout || "full";
      Array.from(el("psCamLayoutRow").querySelectorAll("[data-cam-layout]")).forEach((b) => {
        b.classList.toggle("active", b.dataset.camLayout === savedLayout);
      });
    }
    if (el("psCamSplitPctSlider")) {
      const savedPct = theme.camSplitPct || 42;
      el("psCamSplitPctSlider").value = String(savedPct);
      if (el("psCamSplitPctValue")) el("psCamSplitPctValue").value = savedPct;
    }
    // BARU (9 Sep 2026) -- pulihkan centang "Balik Sisi".
    if (el("psCamSplitReverse")) el("psCamSplitReverse").checked = !!theme.camSplitReverse;
    // BARU (9 Sep 2026, sesi ke-9) -- pulihkan 2 centang orientasi baru.
    if (el("psCamSplitReverseTB")) el("psCamSplitReverseTB").checked = !!theme.camSplitReverseTB;
    if (el("psCamSubtitleTop")) el("psCamSubtitleTop").checked = !!theme.camSubtitleTop;
    // BARU (8 Sep 2026 v3) -- pulihkan slider "Ukuran lingkaran Kamera".
    if (el("psCamBubbleSizeSlider")) {
      const savedBubble = theme.camBubbleSize || 200;
      el("psCamBubbleSizeSlider").value = String(savedBubble);
      if (el("psCamBubbleSizeValue")) el("psCamBubbleSizeValue").value = savedBubble;
    }
    // BARU (9 Sep 2026, sesi ke-9) -- pulihkan tombol posisi bubble aktif
    // & slider "Ukuran lingkaran Teks" (mode textbubble).
    if (el("psBubblePosRow")) {
      const savedPos = theme.bubblePos || "br";
      Array.from(el("psBubblePosRow").querySelectorAll("[data-bubble-pos]")).forEach((b) => {
        b.classList.toggle("active", b.dataset.bubblePos === savedPos);
      });
    }
    if (el("psTextBubbleSizeSlider")) {
      const savedTextBubble = theme.textBubbleSize || 420;
      el("psTextBubbleSizeSlider").value = String(savedTextBubble);
      if (el("psTextBubbleSizeValue")) el("psTextBubbleSizeValue").value = savedTextBubble;
    }
    // BARU (8 Sep 2026) -- pulihkan status centang "Ayat/Kidung/Pengumuman
    // TETAP tampil di atas video".
    if (el("psVideoTextOverlay")) el("psVideoTextOverlay").checked = !!theme.videoTextOverlay;
    // BARU (8 Sep 2026 v4) -- pulihkan status centang "Latar teks
    // transparan" (mode "Kamera Atas, Teks Bawah").
    if (el("psStageTransparent")) el("psStageTransparent").checked = !!theme.stageTransparent;
    if (el("psBubbleAvoid")) el("psBubbleAvoid").checked = !!theme.bubbleAvoid;
    // BARU (12 Sep 2026 v2) -- pulihkan sakelar & posisi 🕐 Jam Pojok.
    if (el("psCornerClockOn")) el("psCornerClockOn").checked = !!theme.cornerClockOn;
    if (el("psCornerClockPosRow")) {
      const savedCcPos = theme.cornerClockPos || "top-left";
      Array.from(el("psCornerClockPosRow").querySelectorAll("[data-corner-clock-pos]")).forEach((b) => {
        b.classList.toggle("active", b.dataset.cornerClockPos === savedCcPos);
      });
    }
    // BARU (16 Sep 2026) -- pulihkan sakelar 🕐 Jam Tengah.
    if (el("psCenterClockOn")) el("psCenterClockOn").checked = !!theme.centerClockOn;
    applyThemeToStudioPreview(theme);
    // PERBAIKAN (9 Sep 2026, sesi ke-9) -- `camSplitReverse` ("🔁 Balik
    // Sisi" mode split kiri-kanan) SEBELUMNYA tidak pernah ikut daftar
    // field yang dikirim ke Layar 2 di sini (cuma tersimpan & dipakai
    // pratinjau Studio sendiri lewat applyThemeToStudioPreview di atas)
    // -- jadi kalau operator centang/hilangkan itu SAAT peta/kumpulan
    // ayat sudah tayang, Layar 2 (yang dilihat jemaat) tidak ikut
    // berubah sampai sesuatu yang lain memicu kirim ulang. Ditambahkan
    // di sini, sekalian dengan 2 toggle orientasi baru (camSplitReverseTB,
    // camSubtitleTop) supaya ketiganya konsisten benar-benar live.
    rawPost({ type: "theme", theme: { font: theme.font, textAlign: theme.textAlign || "", bgColor: theme.bgColor, ink: theme.ink, scale: theme.scale, lineHeight: theme.lineHeight, contentScale: theme.contentScale, bold: theme.bold, timerScale: theme.timerScale, timerStyle: theme.timerStyle, timerClockColor: theme.timerClockColor, timerClockPos: theme.timerClockPos, timerClockStroke: theme.timerClockStroke, timerClockStrokeWidth: theme.timerClockStrokeWidth, camLayout: theme.camLayout, camSplitPct: theme.camSplitPct, camBubbleSize: theme.camBubbleSize, videoTextOverlay: theme.videoTextOverlay, stageTransparent: theme.stageTransparent, camSplitReverse: theme.camSplitReverse, camSplitReverseTB: theme.camSplitReverseTB, camSubtitleTop: theme.camSubtitleTop, bubblePos: theme.bubblePos, bubbleAvoid: theme.bubbleAvoid, textBubbleSize: theme.textBubbleSize, cornerClockOn: theme.cornerClockOn, cornerClockPos: theme.cornerClockPos, centerClockOn: theme.centerClockOn, kidungGap: theme.kidungGap, koorLabelScale: theme.koorLabelScale, kidungNoColor: theme.kidungNoColor, refScale: theme.refScale, refColor: theme.refColor, slideAnim: theme.slideAnim, autoFit: theme.autoFit, refSubScale: theme.refSubScale, refSubFont: theme.refSubFont, kidungAlign: theme.kidungAlign, skin: theme.skin || "", skinData: theme.skinData || null } });
  }

  function saveAndSendTheme(partial) {
    const raw = localStorage.getItem(THEME_KEY);
    let theme = { ...DEFAULT_STAGE_THEME };
    if (raw) { try { theme = { ...theme, ...JSON.parse(raw) }; } catch (e) {} }
    theme = { ...theme, ...partial };
    if (theme.skin !== "custom") theme.skinData = null; // book263: data template hanya berlaku bersama skin "custom"
    localStorage.setItem(THEME_KEY, JSON.stringify(theme));
    applyThemeToStudioPreview(theme);
    // PERBAIKAN (7 Sep 2026) -- `timerClockColor` sebelumnya TIDAK ikut
    // disertakan di sini (cuma tersimpan ke localStorage lewat baris
    // `theme = {...theme, ...partial}` di atas, TAPI tidak pernah benar-
    // benar terkirim ke Layar 2 lewat rawPost() di bawah, karena objek
    // literal ini secara eksplisit menyebutkan properti satu-satu, dan
    // `timerClockColor` waktu itu belum ditambahkan ke daftarnya) --
    // inilah sebab warna yang dipilih di "WARNA ANGKA COUNTDOWN" terlihat
    // aktif di tombolnya sendiri tapi TIDAK PERNAH benar-benar mengubah
    // warna di Layar 2 (present.html diam-diam jatuh ke warna aksen tema
    // bawaan, lihat --p-timerclock-color, karena variabelnya memang tidak
    // pernah dikirim/diset).
    // PERBAIKAN (9 Sep 2026, sesi ke-9) -- lihat catatan panjang di
    // applyThemeToStudioPreview()/rawPost pertama di atas soal
    // `camSplitReverse` yang sebelumnya tidak ikut terkirim live.
    rawPost({ type: "theme", theme: { font: theme.font, textAlign: theme.textAlign || "", bgColor: theme.bgColor, ink: theme.ink, scale: theme.scale, lineHeight: theme.lineHeight, contentScale: theme.contentScale, bold: theme.bold, timerScale: theme.timerScale, timerStyle: theme.timerStyle, timerClockColor: theme.timerClockColor, timerClockPos: theme.timerClockPos, timerClockStroke: theme.timerClockStroke, timerClockStrokeWidth: theme.timerClockStrokeWidth, camLayout: theme.camLayout, camSplitPct: theme.camSplitPct, camBubbleSize: theme.camBubbleSize, videoTextOverlay: theme.videoTextOverlay, camSplitReverse: theme.camSplitReverse, camSplitReverseTB: theme.camSplitReverseTB, camSubtitleTop: theme.camSubtitleTop, bubblePos: theme.bubblePos, bubbleAvoid: theme.bubbleAvoid, textBubbleSize: theme.textBubbleSize, cornerClockOn: theme.cornerClockOn, cornerClockPos: theme.cornerClockPos, centerClockOn: theme.centerClockOn, kidungGap: theme.kidungGap, koorLabelScale: theme.koorLabelScale, kidungNoColor: theme.kidungNoColor, refScale: theme.refScale, refColor: theme.refColor, slideAnim: theme.slideAnim, autoFit: theme.autoFit, refSubScale: theme.refSubScale, refSubFont: theme.refSubFont, kidungAlign: theme.kidungAlign, skin: theme.skin || "", skinData: theme.skinData || null } });
  }

  // BARU -- "terapkan tema kiriman": dipanggil dari js/collections.js
  // (tombol di panel Kumpulan Ayat) saat kumpulan yang diterima dari
  // akun lain membawa metadata tema (lihat shareCollectionToUser_() di
  // apps-script/Code.gs -- tema TERSIMPAN sejak awal, cuma belum ada
  // cara menerapkannya di sisi penerima sebelum fungsi ini ada).
  // Bentuknya PERSIS sama dengan objek yang tersimpan di THEME_KEY
  // ({ swatch, bgColor, ink, font, scale }), jadi tinggal ditimpakan
  // lalu dipanggil ulang applyStoredTheme() supaya panel & Layar 2
  // (kalau sedang terbuka) langsung ikut berubah.
  function applySharedTheme(theme) {
    if (!theme || typeof theme !== "object") return false;
    const merged = { ...DEFAULT_STAGE_THEME, ...theme };
    localStorage.setItem(THEME_KEY, JSON.stringify(merged));
    applyStoredTheme();
    return true;
  }


  // ------------------------------------------------------------
  // Tema PANEL Studio (dark/light) -- terpisah total dari "Tema Layar
  // Proyeksi" di atas. Ini hanya mengubah tampilan panel kontrol
  // Studio itu sendiri (kolom kiri/tengah/kanan), lewat kelas
  // .ps-ui-light di #presentStudio (lihat css/style.css). Tombol bulat
  // ☀️/🌙 di ps-topbar.
  // ------------------------------------------------------------
  function applyUiTheme(mode) {
    const studio = el("presentStudio");
    const btn = el("psUiThemeToggle");
    const isLight = mode === "light";
    if (studio) studio.classList.toggle("ps-ui-light", isLight);
    if (btn) btn.textContent = isLight ? "🌙" : "☀️";
    if (btn) btn.title = isLight ? "Ganti ke tema gelap" : "Ganti ke tema terang";
  }

  function wireUiTheme() {
    const stored = localStorage.getItem(UI_THEME_KEY) || "dark";
    applyUiTheme(stored);
    if (el("psUiThemeToggle")) {
      el("psUiThemeToggle").addEventListener("click", () => {
        const next = (localStorage.getItem(UI_THEME_KEY) || "dark") === "dark" ? "light" : "dark";
        localStorage.setItem(UI_THEME_KEY, next);
        applyUiTheme(next);
      });
    }
  }

  // ------------------------------------------------------------
  // Jam berjalan di ps-topbar -- memakai jam PERANGKAT (client), bukan
  // permintaan khusus ke server, karena tidak ada endpoint waktu di
  // proyek ini. Selama jam komputer/laptop operator sudah benar
  // (biasanya otomatis tersinkron lewat internet/NTP), jam ini akan
  // akurat. Diperbarui tiap detik.
  // ------------------------------------------------------------
  let clockInterval = null;
  function wireClock() {
    const clockEl = el("psTopbarClock");
    if (!clockEl) return;
    function tick() {
      const now = new Date();
      const hh = String(now.getHours()).padStart(2, "0");
      const mm = String(now.getMinutes()).padStart(2, "0");
      const ss = String(now.getSeconds()).padStart(2, "0");
      const tgl = now.toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "numeric" });
      clockEl.textContent = `${tgl} — ${hh}:${mm}:${ss}`;
    }
    tick();
    if (clockInterval) clearInterval(clockInterval);
    clockInterval = setInterval(tick, 1000);
  }

  // ============================================================
  // BARU (book190, permintaan operator) -- AUTO FULL & tampilan baris info Kidung.
  //  - "Auto Full" (theme.autoFit, bawaan NYALA): present.html mengatur ukuran huruf ayat/pengumuman/kidung
  //    otomatis supaya pas penuh layar tanpa terpotong (lihat fitMainText_() di present.html).
  //  - Mengubah ukuran huruf MANUAL (A-/A+/slider Ukuran Teks) otomatis MEMATIKAN Auto Full -- jadi kontrol manual
  //    yang lama tetap bekerja persis seperti dulu kalau Auto Full gagal/tidak diinginkan. Tombol "Auto Full" bisa
  //    dinyalakan lagi kapan saja.
  //  - Baris info kidung (pengarang · birama · jumlah bait): slider ukuran + pilihan font sendiri (--p-refsub-scale / --p-refsub-font).
  // ============================================================
  function readStoredThemeForAutoFit_() {
    const raw = localStorage.getItem(THEME_KEY);
    let t = { ...DEFAULT_STAGE_THEME };
    if (raw) { try { t = { ...t, ...JSON.parse(raw) }; } catch (e) {} }
    return t;
  }
  function isAutoFitOn_() { return readStoredThemeForAutoFit_().autoFit !== false; }
  function syncAutoFitUi_(on) {
    const top = el("psAutoFitTop");
    if (top) { top.classList.toggle("active", !!on); top.textContent = on ? "🔲 Auto" : "▫️ Manual"; top.title = on ? "Auto Full NYALA: ukuran huruf ayat/pengumuman/kidung diatur otomatis supaya pas layar. Klik untuk beralih ke manual." : "Mode MANUAL: ukuran huruf diatur dengan A-/A+. Klik untuk menyalakan Auto Full."; }
    if (el("psAutoFitCheck")) el("psAutoFitCheck").checked = !!on;
  }
  function setAutoFit_(on) { syncAutoFitUi_(on); saveAndSendTheme({ autoFit: !!on }); }
  function wireAutoFitAndInfoLook_() {
    if (el("psAutoFitTop")) el("psAutoFitTop").addEventListener("click", () => setAutoFit_(!isAutoFitOn_()));
    if (el("psAutoFitCheck")) el("psAutoFitCheck").addEventListener("change", () => setAutoFit_(!!el("psAutoFitCheck").checked));
    function applyInfoScale() {
      const pct = Number(el("psRefSubScale").value);
      if (el("psRefSubScaleValue")) el("psRefSubScaleValue").value = pct;
      saveAndSendTheme({ refSubScale: pct / 100 });
    }
    if (el("psKidungAlign")) el("psKidungAlign").addEventListener("change", () => saveAndSendTheme({ kidungAlign: el("psKidungAlign").value })); // book198
    if (el("psRefSubScale")) el("psRefSubScale").addEventListener("input", applyInfoScale);
    if (el("psRefSubScaleDec")) el("psRefSubScaleDec").addEventListener("click", () => { el("psRefSubScale").value = Math.max(50, Number(el("psRefSubScale").value) - 10); applyInfoScale(); });
    if (el("psRefSubScaleInc")) el("psRefSubScaleInc").addEventListener("click", () => { el("psRefSubScale").value = Math.min(400, Number(el("psRefSubScale").value) + 10); applyInfoScale(); });
    if (typeof wireManualValueInput === "function") wireManualValueInput("psRefSubScaleValue", "psRefSubScale");
    // Pilihan font: salin daftar font dari pilihan font utama; tiap pilihan TAMPIL dengan fontnya sendiri.
    const sel = el("psRefSubFont"), src = el("psFontSelect");
    if (sel && src && sel.options.length <= 1) {
      Array.from(src.options).forEach((o) => {
        const opt = document.createElement("option");
        opt.value = o.value; opt.textContent = o.textContent; opt.style.fontFamily = o.value;
        sel.appendChild(opt);
      });
      sel.addEventListener("change", () => saveAndSendTheme({ refSubFont: sel.value }));
      const t = readStoredThemeForAutoFit_();
      sel.value = t.refSubFont || "";
      sel.style.fontFamily = sel.value || "";
    }
    if (sel) sel.addEventListener("change", () => { sel.style.fontFamily = sel.value || ""; });
    syncAutoFitUi_(isAutoFitOn_());
  }

  // ============================================================
  // book263 -- TEMPLATE ACARA (tema + gambar pembuka), dibaca dari BERKAS -- menambah acara baru TIDAK perlu coding.
  //   assets/templates/index.json            -> {"templates":["sppn-2026", ...]}
  //   assets/templates/<id>/template.json    -> nama, font, varian tema (latar/tulisan/aksen/hiasan), gambar pembuka
  //   Cara tambah / arsip / pakai ulang tahun depan: assets/templates/CARA-TAMBAH-TEMPLATE.md
  // Tema template dikirim ke Layar 2 sebagai skin "custom" + skinData (mesin generik di present.html).
  // ============================================================
  const TPL_DIR_ = "assets/templates/";
  const TPL_SEL_KEY_ = "ps_event_template_v1";
  let tplList_ = [];
  function tplWaveUri_(w) {
    const fill = w.fill ? `fill='${w.fill}' fill-opacity='${w.opacity == null ? 1 : w.opacity}'` : "fill='url(#g)'";
    const defs = w.fill ? "" : `<defs><linearGradient id='g' x1='0' x2='1'><stop offset='0' stop-color='${w.from || "#ff9a1f"}'/><stop offset='1' stop-color='${w.to || "#f2461a"}'/></linearGradient></defs>`;
    const svg = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1440 120' preserveAspectRatio='none'>${defs}<path ${fill} d='M0 62 C 220 8 470 112 760 70 S 1210 -6 1440 48 L1440 120 L0 120 Z'/></svg>`;
    return 'url("data:image/svg+xml,' + encodeURIComponent(svg).replace(/'/g, "%27") + '")';
  }
  function tplStripes_(c) { return `linear-gradient(to bottom, ${c} 0 14%, transparent 14% 28%, ${c} 28% 42%, transparent 42% 56%, ${c} 56% 70%, transparent 70% 84%, ${c} 84% 100%)`; }
  function buildTemplateTheme_(t, v) {
    const f = t.fonts || {}; const d = v.deco || {};
    const img = [], pos = [], size = [];
    if (d.ribbon) { img.push(`url("${new URL(t._dir + d.ribbon, location.href).href}")`); pos.push(d.ribbonPos || "right 5vw bottom 3vh"); size.push(d.ribbonSize || "auto 15vh"); }
    if (d.stripe && d.stripe.color) { img.push(tplStripes_(d.stripe.color)); pos.push("left bottom 7.4vh"); size.push("100% 4.2vh"); }
    if (d.wave) { img.push(tplWaveUri_(d.wave)); pos.push("left bottom"); size.push("100% 7vh"); }
    const fam = (n, fb) => (n ? `"${n}", ` : "") + fb;
    return {
      bgColor: v.bg || "#ffffff", ink: v.ink || "#111111", skin: "custom",
      skinData: {
        bgColor: v.bg || "#ffffff", bgImage: v.bgImage || "none", accent: v.accent, koor: v.koor, vnum: v.vnum,
        headFont: fam(f.head, "Impact, Arial Black, sans-serif"), bodyFont: fam(f.body, "Segoe UI, Arial, sans-serif"), fontsHref: f.href || "",
        decoImg: img.join(", ") || "none", decoPos: pos.join(", "), decoSize: size.join(", "),
        padBottom: v.padBottom || (img.length ? "17vh" : "5vh"),
      },
    };
  }
  async function loadEventTemplates_() {
    const out = [];
    try {
      const idx = await (await fetch(TPL_DIR_ + "index.json", { cache: "no-cache" })).json();
      for (const id of (idx.templates || [])) {
        try { const t = await (await fetch(TPL_DIR_ + id + "/template.json", { cache: "no-cache" })).json(); t.id = t.id || id; t._dir = TPL_DIR_ + id + "/"; out.push(t); } catch (e) { /* template rusak/hilang dilewati */ }
      }
    } catch (e) { /* offline & belum ter-cache: tombol template tidak muncul, tema yang sudah dipakai di Layar 2 tetap jalan */ }
    tplList_ = out; renderEventTemplateUi_();
  }
  function renderEventTemplateUi_() {
    const bar = el("psTplBar"), sel = el("psTplSelect"), vbox = el("psTplVariants"), cbox = el("psTplCovers");
    if (!bar || !sel || !vbox || !cbox) return;
    if (!tplList_.length) { bar.style.display = "none"; vbox.innerHTML = ""; return; }
    bar.style.display = "flex";
    const live = tplList_.filter((t) => !t.archived), old = tplList_.filter((t) => t.archived);
    sel.innerHTML = "";
    const addOpts = (parent, list) => list.forEach((t) => { const o = document.createElement("option"); o.value = t.id; o.textContent = t.name || t.id; o.title = t.event || ""; parent.appendChild(o); });
    addOpts(sel, live);
    if (old.length) { const g = document.createElement("optgroup"); g.label = "Arsip (acara lewat)"; addOpts(g, old); sel.appendChild(g); }
    const none = document.createElement("option"); none.value = ""; none.textContent = "(tanpa template)"; sel.appendChild(none);
    let cur = localStorage.getItem(TPL_SEL_KEY_);
    if (cur === null || (cur && !tplList_.some((t) => t.id === cur))) cur = live[0] ? live[0].id : (tplList_[0] ? tplList_[0].id : "");
    sel.value = cur;
    sel.onchange = () => { localStorage.setItem(TPL_SEL_KEY_, sel.value); renderEventTemplateUi_(); };
    const t = tplList_.find((x) => x.id === cur);
    vbox.innerHTML = ""; cbox.innerHTML = "";
    if (!t) return;
    let activeSwatch = "";
    try { activeSwatch = (JSON.parse(localStorage.getItem(THEME_KEY) || "{}") || {}).swatch || ""; } catch (e) { /* abaikan */ }
    (t.variants || []).forEach((v) => {
      const b = document.createElement("button");
      const key = "tpl:" + t.id + ":" + v.id;
      b.type = "button"; b.className = "ps-theme-swatch" + (activeSwatch === key ? " active" : ""); b.dataset.theme = key;
      b.textContent = v.label || v.id; b.title = v.title || ""; if (v.swatch) b.style.cssText = v.swatch;
      b.addEventListener("click", () => {
        document.querySelectorAll("#psThemeGrid [data-theme]").forEach((x) => x.classList.remove("active"));
        b.classList.add("active");
        if (el("psBgColor")) el("psBgColor").value = v.bg || "#ffffff";
        saveAndSendTheme({ swatch: key, ...buildTemplateTheme_(t, v) });
      });
      vbox.appendChild(b);
    });
    (t.covers || []).forEach((c) => {
      const b = document.createElement("button");
      b.type = "button"; b.className = "chip-btn small"; b.textContent = c.label || c.file; b.title = "Tayangkan penuh 1 layar di Layar 2: " + (t.name || t.id);
      b.addEventListener("click", () => {
        const abs = new URL(t._dir + c.file, location.href).href;
        rawPost({ type: "logo", logoUrl: abs, full: true, logoBg: c.bg || "#ffffff" });
        renderStudioPreview({ type: "logo", logoUrl: abs });
      });
      cbox.appendChild(b);
    });
  }

  function wireTheme() {
    loadEventTemplates_(); // book263
    document.querySelectorAll("#psThemeGrid [data-theme]").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll("#psThemeGrid [data-theme]").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        const t = THEMES[btn.dataset.theme];
        if (el("psBgColor")) el("psBgColor").value = t.bg;
        saveAndSendTheme({ swatch: btn.dataset.theme, bgColor: t.bg, ink: t.ink, skin: t.skin || "", skinData: null }); // skin "" = tema lama
      });
    });
    if (el("psFontSelect")) el("psFontSelect").addEventListener("change", () => saveAndSendTheme({ font: el("psFontSelect").value }));
    if (el("psBgColor")) el("psBgColor").addEventListener("input", () => saveAndSendTheme({ bgColor: el("psBgColor").value, skin: "" })); // book257: pilih warna sendiri = lepas dari tema SPPN
    // BARU (4 Sep 2026) -- toggle "Tulisan Tebal" (Layar 2).
    if (el("psFontBold")) el("psFontBold").addEventListener("change", () => saveAndSendTheme({ bold: el("psFontBold").checked }));
    function applyScale() {
      if (isAutoFitOn_()) setAutoFit_(false); // book190: ukuran manual = ambil alih dari Auto Full
      const pct = Number(el("psFontScale").value);
      if (el("psFontScaleValue")) el("psFontScaleValue").value = pct; // BARU (4 Sep 2026)
      // BARU (7 Sep 2026 v4) -- ikut perbarui angka % di panel gabungan
      // (tab "📷 Kamera") juga, supaya ketiga tempat A-/A+ selalu tampil
      // angka yang sama persis.
      if (el("psFontScaleValueCam")) el("psFontScaleValueCam").value = pct;
      saveAndSendTheme({ scale: pct / 100 });
    }
    if (el("psFontScale")) el("psFontScale").addEventListener("input", applyScale);
    // PERMINTAAN OPERATOR (6 Sep 2026): batas atas dinaikkan dari 160%
    // jadi 480% (3x lipat) -- lihat catatan panjang di <input id=
    // "psFontScale"> (index.html). Langkah +/- (10) TIDAK diubah, cuma
    // batas atasnya, jadi kebiasaan menekan A+ berkali-kali tetap terasa
    // sama, cuma sekarang bisa diteruskan lebih jauh.
    if (el("psFontDec")) el("psFontDec").addEventListener("click", () => { el("psFontScale").value = Math.max(60, Number(el("psFontScale").value) - 10); applyScale(); });
    if (el("psFontInc")) el("psFontInc").addEventListener("click", () => { el("psFontScale").value = Math.min(480, Number(el("psFontScale").value) + 10); applyScale(); });
    // BARU (12 Sep 2026) -- kolom angka bisa diketik manual, SAMA
    // seperti Kaca Pembesar (lihat wireManualValueInput() di atas
    // wirePointerPen()). psFontScaleValueCam TIDAK punya slider
    // sendiri (cuma duplikat tampilan di tab "📷 Kamera"), jadi
    // sengaja diarahkan ke slider psFontScale yang SAMA -- mengetik
    // angka di SALAH SATU dari 2 kotak ini (tab Tampilan atau tab
    // Kamera) otomatis menyamakan keduanya lewat applyScale().
    wireManualValueInput("psFontScaleValue", "psFontScale");
    wireManualValueInput("psFontScaleValueCam", "psFontScale");
    // Duplikat A-/A+ di baris ps-preview-quicktools (selalu kelihatan di
    // atas kotak "Tayang") -- pakai fungsi applyScale() & psFontScale yang
    // SAMA (sumber kebenaran tetap 1: psFontScale), jadi kedua pasang
    // tombol (di sini & di tab "🎨 Tampilan") selalu sinkron satu sama lain.
    if (el("psFontDecTop")) el("psFontDecTop").addEventListener("click", () => { el("psFontScale").value = Math.max(60, Number(el("psFontScale").value) - 10); applyScale(); });
    if (el("psFontIncTop")) el("psFontIncTop").addEventListener("click", () => { el("psFontScale").value = Math.min(480, Number(el("psFontScale").value) + 10); applyScale(); });
    // BARU (7 Sep 2026 v4, permintaan operator "satu tempat saja") --
    // pasangan A-/A+ KETIGA, di panel gabungan Warna/Stroke/Ukuran Huruf
    // (tab "📷 Kamera") -- SUMBER DATA SAMA (psFontScale/applyScale()),
    // cuma tampilan tombolnya digandakan supaya operator tidak perlu
    // pindah tab buat urus warna+stroke+ukuran huruf sekaligus.
    if (el("psFontDecCam")) el("psFontDecCam").addEventListener("click", () => { el("psFontScale").value = Math.max(60, Number(el("psFontScale").value) - 10); applyScale(); });
    if (el("psFontIncCam")) el("psFontIncCam").addEventListener("click", () => { el("psFontScale").value = Math.min(480, Number(el("psFontScale").value) + 10); applyScale(); });
    // BARU (6 Sep 2026, permintaan operator) -- "Ukuran Timer/Stopwatch",
    // SLIDER TERPISAH dari "Ukuran Teks" di atas (lihat catatan panjang
    // di DEFAULT_STAGE_THEME.timerScale & <input id="psTimerScale">,
    // index.html) -- rentang jauh lebih lebar (50%-1000% / 0.5x-10x)
    // karena dipakai untuk angka Timer/Stopwatch yang kadang perlu
    // terlihat dari jauh (permainan/aktivitas), bukan cuma ayat.
    function applyTimerScale() {
      const pct = Number(el("psTimerScale").value);
      if (el("psTimerScaleValue")) el("psTimerScaleValue").value = pct;
      saveAndSendTheme({ timerScale: pct / 100 });
    }
    if (el("psTimerScale")) el("psTimerScale").addEventListener("input", applyTimerScale);
    if (el("psTimerScaleDec")) el("psTimerScaleDec").addEventListener("click", () => { el("psTimerScale").value = Math.max(50, Number(el("psTimerScale").value) - 25); applyTimerScale(); });
    if (el("psTimerScaleInc")) el("psTimerScaleInc").addEventListener("click", () => { el("psTimerScale").value = Math.min(1000, Number(el("psTimerScale").value) + 25); applyTimerScale(); });
    wireManualValueInput("psTimerScaleValue", "psTimerScale");
    // BARU (28 Agu 2026) -- "Spasi Baris" (line-height Layar 2, lihat
    // --p-line-height di present.html). PERMINTAAN OPERATOR: teks
    // panjang (mis. hasil unggah file Word/.doc, lihat wireFileTab())
    // butuh bisa dirapatkan spasinya supaya lebih banyak muat di layar,
    // atau direnggangkan supaya lebih lega dibaca -- terpisah dari
    // "Ukuran Teks" (psFontScale) supaya kedua hal ini bisa diatur
    // sendiri-sendiri (font besar+spasi rapat, atau sebaliknya).
    function applyLineHeight() {
      const pct = Number(el("psLineHeight").value);
      if (el("psLineHeightValue")) el("psLineHeightValue").value = pct; // BARU (4 Sep 2026)
      saveAndSendTheme({ lineHeight: pct / 100 });
    }
    if (el("psLineHeight")) el("psLineHeight").addEventListener("input", applyLineHeight);
    // BARU (4 Sep 2026) -- batas bawah ikut diturunkan ke 60 (lihat catatan
    // di input range-nya sendiri di index.html).
    // BARU (13 Sep 2026, permintaan operator) -- batas bawah diturunkan
    // lagi ke 20 supaya jarak ANTAR BLOK bait/koor bisa "dempet-dempet"
    // seperti mockup -- teks di DALAM 1 bait sendiri tetap dijaga
    // legible (lihat lantai line-height khusus #text di present.html,
    // TIDAK ikut turun sampai 20%, cuma jarak antar blok yang ikut).
    if (el("psLineHeightDec")) el("psLineHeightDec").addEventListener("click", () => { el("psLineHeight").value = Math.max(20, Number(el("psLineHeight").value) - 10); applyLineHeight(); });
    if (el("psLineHeightInc")) el("psLineHeightInc").addEventListener("click", () => { el("psLineHeight").value = Math.min(250, Number(el("psLineHeight").value) + 10); applyLineHeight(); });
    wireManualValueInput("psLineHeightValue", "psLineHeight");

    // BARU (1 Okt 2026, permintaan operator) -- tampilan Kidung di Layar 2:
    // jarak seragam bait/koor, ukuran tulisan "KOOR:", warna nomor bait.
    function wireKidungLook() {
      function applyKidungGap() {
        const pct = Number(el("psKidungGap").value);
        if (el("psKidungGapValue")) el("psKidungGapValue").value = pct;
        saveAndSendTheme({ kidungGap: pct / 100 });
      }
      function applyKoorLabelScale() {
        const pct = Number(el("psKoorLabelScale").value);
        if (el("psKoorLabelScaleValue")) el("psKoorLabelScaleValue").value = pct;
        saveAndSendTheme({ koorLabelScale: pct / 100 });
      }
      if (el("psKidungGap")) el("psKidungGap").addEventListener("input", applyKidungGap);
      if (el("psKoorLabelScale")) el("psKoorLabelScale").addEventListener("input", applyKoorLabelScale);
      if (el("psKidungGapDec")) el("psKidungGapDec").addEventListener("click", () => { el("psKidungGap").value = Math.max(0, Number(el("psKidungGap").value) - 10); applyKidungGap(); });
      if (el("psKidungGapInc")) el("psKidungGapInc").addEventListener("click", () => { el("psKidungGap").value = Math.min(300, Number(el("psKidungGap").value) + 10); applyKidungGap(); });
      if (el("psKoorLabelScaleDec")) el("psKoorLabelScaleDec").addEventListener("click", () => { el("psKoorLabelScale").value = Math.max(100, Number(el("psKoorLabelScale").value) - 20); applyKoorLabelScale(); });
      if (el("psKoorLabelScaleInc")) el("psKoorLabelScaleInc").addEventListener("click", () => { el("psKoorLabelScale").value = Math.min(300, Number(el("psKoorLabelScale").value) + 20); applyKoorLabelScale(); });
      wireManualValueInput("psKidungGapValue", "psKidungGap");
      wireManualValueInput("psKoorLabelScaleValue", "psKoorLabelScale");
      if (el("psKidungNoColor")) el("psKidungNoColor").addEventListener("change", () => saveAndSendTheme({ kidungNoColor: !!el("psKidungNoColor").checked }));
    }
    wireKidungLook();
    wireAutoFitAndInfoLook_(); // book190
    // BARU (book185) -- ikon kecil pilihan animasi pindah slide (Layar 2).
    (function wireSlideAnim() {
      const grid = el("psSlideAnimGrid");
      if (!grid) return;
      grid.addEventListener("click", (ev) => {
        const btn = ev.target.closest("button[data-anim]");
        if (!btn) return;
        const name = btn.getAttribute("data-anim") || "none";
        markSlideAnimButtons_(name);
        saveAndSendTheme({ slideAnim: name });
      });
    })();

    // BARU (v54, 15 Okt 2026, permintaan operator) -- ukuran & warna tulisan
    // NAMA KITAB (mis. "Wahyu 2:5") di Layar 2. Warna: 24 pilihan + "Bawaan"
    // (emas seperti sebelumnya) + pemilih warna bebas. Dikirim lewat tema
    // (refScale/refColor) -- lihat applyTheme() & #ref.ref-verse di present.html.
    function wireRefLook() {
      function applyRefScale() {
        const pct = Number(el("psRefScale").value);
        if (el("psRefScaleValue")) el("psRefScaleValue").value = pct;
        saveAndSendTheme({ refScale: pct / 100 });
      }
      if (el("psRefScale")) el("psRefScale").addEventListener("input", applyRefScale);
      if (el("psRefScaleDec")) el("psRefScaleDec").addEventListener("click", () => { el("psRefScale").value = Math.max(80, Number(el("psRefScale").value) - 10); applyRefScale(); });
      if (el("psRefScaleInc")) el("psRefScaleInc").addEventListener("click", () => { el("psRefScale").value = Math.min(400, Number(el("psRefScale").value) + 10); applyRefScale(); });
      wireManualValueInput("psRefScaleValue", "psRefScale");
      const grid = el("psRefColorGrid");
      if (grid && !grid.childElementCount) {
        const mk = (color, name) => {
          const b = document.createElement("button");
          b.type = "button";
          b.className = "ps-ref-color-swatch";
          b.dataset.refColor = color;
          b.title = name;
          b.setAttribute("aria-label", "Warna nama kitab: " + name);
          b.style.cssText = "width:26px;height:26px;border-radius:50%;border:2px solid #fff;box-shadow:0 0 0 1px #8886;cursor:pointer;padding:0;" + (color ? "background:" + color + ";" : "background:linear-gradient(135deg,#c9a227 50%,#e8d28a 50%);");
          b.addEventListener("click", () => {
            markRefColorActive_(color);
            saveAndSendTheme({ refColor: color });
          });
          return b;
        };
        grid.appendChild(mk("", "Bawaan (emas)"));
        REF_COLORS_.forEach((c) => grid.appendChild(mk(c[0], c[1])));
      }
      if (el("psRefColorCustom")) el("psRefColorCustom").addEventListener("input", () => {
        const c = el("psRefColorCustom").value;
        markRefColorActive_(c);
        saveAndSendTheme({ refColor: c });
      });
    }
    wireRefLook();

    // BARU (28 Agu 2026) -- "Ukuran Konten": lebar kotak teks/jarak
    // tepi di Layar 2 (lihat --p-content-scale di present.html) --
    // dipersempit (<100%) cocok dipakai bersama 🎥 Kamera/🖼️ Gambar
    // Latar supaya latar lebih terlihat di tepi layar, atau dilebarkan
    // (>100%) supaya teks memakai hampir seluruh lebar layar.
    function applyContentScale() {
      const pct = Number(el("psContentScale").value);
      if (el("psContentScaleValue")) el("psContentScaleValue").value = pct;
      saveAndSendTheme({ contentScale: pct / 100 });
    }
    if (el("psContentScale")) el("psContentScale").addEventListener("input", applyContentScale);
    if (el("psContentScaleDec")) el("psContentScaleDec").addEventListener("click", () => { el("psContentScale").value = Math.max(60, Number(el("psContentScale").value) - 10); applyContentScale(); });
    if (el("psContentScaleInc")) el("psContentScaleInc").addEventListener("click", () => { el("psContentScale").value = Math.min(140, Number(el("psContentScale").value) + 10); applyContentScale(); });
    wireManualValueInput("psContentScaleValue", "psContentScale");
    wireSlideDisplayModeControls_();
  }

  // BARU (12 Sep 2026) -- panel "🎨 Tampilan" -> "Ukuran Gambar/PDF
  // (Layar 2)", lihat getSlideDisplayMode_()/setSlideDisplayMode_()/
  // rawPost() di atas untuk bagaimana nilai ini dipakai. Tombol
  // "🔍 Zoom" cuma memunculkan slider persen (#psSlideZoomRow) --
  // TIDAK langsung mengirim apa pun ke Layar 2 sendirian (perubahan
  // baru terlihat begitu gambar/PDF BERIKUTNYA ditayangkan/◀ ▶,
  // konsisten dengan pengaturan lain di tab ini seperti Huruf/Ukuran
  // Teks yang juga baru berlaku untuk pengiriman berikutnya).
  function wireSlideDisplayModeControls_() {
    const modeBtns = Array.from(document.querySelectorAll("#psSlideDisplayModeRow [data-slide-mode]"));
    const zoomRow = el("psSlideZoomRow");
    const zoomSlider = el("psSlideZoomPct");
    const zoomValue = el("psSlideZoomPctValue");
    if (!modeBtns.length) return;
    const initial = getSlideDisplayMode_();
    function refreshActive(mode) {
      modeBtns.forEach((b) => b.classList.toggle("active", b.dataset.slideMode === mode));
      if (zoomRow) zoomRow.hidden = mode !== "zoom";
    }
    refreshActive(initial.displayMode);
    if (zoomSlider) zoomSlider.value = initial.zoomPct;
    if (zoomValue) zoomValue.value = initial.zoomPct;
    modeBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        setSlideDisplayMode_(btn.dataset.slideMode);
        refreshActive(btn.dataset.slideMode);
        reapplyCurrentSlideDisplayMode_(); // langsung terlihat di slide yang sedang tayang
      });
    });
    function applyZoomPct() {
      const pct = Math.max(100, Math.min(400, Number(zoomSlider.value) || 150));
      if (zoomValue) zoomValue.value = pct;
      setSlideZoomPct_(pct);
      reapplyCurrentSlideDisplayMode_(); // slider Zoom juga langsung terlihat live
    }
    if (zoomSlider) zoomSlider.addEventListener("input", applyZoomPct);
    wireManualValueInput("psSlideZoomPctValue", "psSlideZoomPct");
  }

  // ------------------------------------------------------------
  // Splitter kotak pratinjau dual monitor (#psPreviewResizeHandle) --
  // seret naik/turun untuk membesar/mengecilkan baris "Berikutnya" +
  // "Tayang" (permintaan operator: dulu terpotong & tidak bisa
  // diperbesar). Menyetel 2 variabel CSS di elemen #presentStudio:
  //   --ps-preview-row-h : tinggi baris grid (dipakai .ps-columns)
  //   --ps-preview-box-h : tinggi kotak Berikutnya/Tayang itu sendiri
  //                        (row dikurangi tinggi label kecil di atasnya)
  // Lebar kotak TIDAK disetel langsung -- otomatis ikut membesar lewat
  // aspect-ratio 16:9 di CSS (.ps-preview-box-wrap), jadi menyeret lebih
  // tinggi = kotak (lebar & tinggi) membesar bersama sampai sebesar
  // layar mengizinkan. Ukuran terakhir diingat lewat localStorage per
  // perangkat (bukan disinkron akun -- sama seperti Media Tersimpan).
  // ------------------------------------------------------------
  function wirePreviewResize() {
    const handle = el("psPreviewResizeHandle");
    const studio = el("presentStudio");
    if (!handle || !studio) return;
    const STORAGE_KEY = "bible_app_studio_preview_row_h_v1";
    const LABEL_OVERHEAD_FALLBACK = 60; // dipakai kalau pengukuran nyata gagal (elemen belum ada di DOM)
    // DIUBAH (17 Okt 2026, book171): batas terkecil baris diturunkan 150 -> 100, dan tinggi kotak minimum 90 -> 36.
    // Dulu kotak "Berikutnya"/"Tayang" DIPAKSA >= 90px walau sisa ruang (baris - kontrol & progress bar di atasnya)
    // lebih kecil -> kotak terpotong separuh. Sekarang kotak selalu menyesuaikan sisa ruang: tampil UTUH dan sebesar
    // mungkin, walau baris pendek (lebar ikut mengecil lewat rasio 16:9).
    const MIN_ROW = 100;
    const MIN_BOX = 36;
    // PERMINTAAN OPERATOR (28 Agu 2026, direvisi lagi hari yang sama, lalu
    // direvisi SEKALI LAGI di hari yang sama juga -- lihat mockup yang
    // dikirim operator): batas atas 82% tinggi jendela SEHARUSNYA sudah
    // longgar, TAPI ternyata kotak "Berikutnya"/"Tayang" tidak pernah
    // benar-benar mencapai sebesar itu -- sebabnya BUKAN batas tinggi ini,
    // melainkan LEBAR kotak yang diam-diam terpotong oleh aturan CSS
    // `max-width: 47%` di .ps-preview-slot (lihat css/style.css, blok
    // .ps-dual-live). Dulu tinggi kotak (--ps-preview-box-h) terus
    // membesar mengikuti seretan splitter TANPA PERNAH dicek apakah
    // lebar hasil rasio 16:9-nya (tinggi × 16/9) masih muat di dalam
    // batas 47% lebar panel itu -- begitu tidak muat, CSS max-width
    // "menang" & memotong lebarnya, sehingga kotak jadi PENYOK (rasio
    // rusak, bukan lagi 16:9) alih-alih membesar rapi. Splitter jadi
    // TERASA mentok jauh lebih awal daripada batas 82vh yang sebenarnya.
    //
    // Perbaikan: batas atas splitter sekarang dihitung dari DUA sisi
    // sekaligus -- (a) tinggi jendela (longgar, 92%) DAN (b) lebar panel
    // pratinjau yang sungguh tersedia untuk 1 kotak (lebar baris dikurangi
    // tombol "▶ Tayangkan" di tengah & jarak antar-elemen, dibagi 2),
    // dikonversi balik ke tinggi maksimum lewat rasio Layar 2 yang
    // sungguh aktif (--ps-preview-ratio, sama seperti present.html) --
    // lalu dipakai yang PALING KECIL di antara keduanya. Hasilnya:
    // splitter selalu bisa diseret sampai BENAR-BENAR mentok (kotak
    // sebesar mungkin, memenuhi lebar ATAU tinggi yang tersedia, mana
    // yang lebih dulu habis) TANPA PERNAH membuat kotaknya penyok --
    // bentuknya selalu identik dengan Layar 2 (present.html) sungguhan.
    // BARU (4 Sep 2026, permintaan operator) -- laporan: "saat tampilkan
    // YouTube, kotaknya turun tapi splitter tidak turun, jadi kotak
    // Berikutnya/Tayang kepotong separuh". Sebabnya: begitu video
    // YouTube tayang, progress bar + kolom waktu LIVE (#psYtLiveBar,
    // lihat syncYtLiveBarVisibility() & wireYtControls()) MUNCUL sebagai
    // baris TAMBAHAN di atas kotak Berikutnya/Tayang -- satu induk yang
    // sama (#psPreviewPanel) dengan tinggi TOTAL tetap (--ps-preview-
    // row-h). Dulu ruang untuk baris tambahan itu tidak pernah
    // diperhitungkan (LABEL_OVERHEAD selalu 60px tetap, cuma cukup utk
    // label "Berikutnya/Tayang" + padding panel) -- begitu livebar
    // muncul, dia "mencuri" ruang dari kotak tanpa kotak/splitter ikut
    // menyesuaikan, sehingga kotak (--ps-preview-box-h, tetap dihitung
    // pakai overhead lama yang lebih kecil) jadi lebih tinggi dari sisa
    // ruang yang sungguh ada & terlihat kepotong.
    // Perbaikan: overhead sekarang DIUKUR NYATA dari DOM (padding panel +
    // tinggi label + tinggi livebar KALAU sedang tampil), bukan angka
    // tetap -- otomatis ikut bertambah saat livebar muncul & berkurang
    // lagi saat disembunyikan (dipanggil ulang lewat
    // window.refreshPreviewSplitterSpacing(), dipanggil dari
    // syncYtLiveBarVisibility() tiap kali livebar berganti tampil/sembunyi).
    function currentOverhead() {
      const panel = el("psPreviewPanel");
      const head = panel ? panel.querySelector(".ps-preview-panel-head") : null;
      if (!panel || !head) return LABEL_OVERHEAD_FALLBACK;
      let h = 0;
      try {
        const cs = getComputedStyle(panel);
        h += (parseFloat(cs.paddingTop) || 0) + (parseFloat(cs.paddingBottom) || 0);
      } catch (e) {}
      h += head.getBoundingClientRect().height;
      const liveBar = el("psYtLiveBar");
      if (liveBar && !liveBar.hidden) h += liveBar.getBoundingClientRect().height + 6;
      return h > 0 ? Math.round(h) + 6 : LABEL_OVERHEAD_FALLBACK;
    }
    function currentRatio() {
      const raw = getComputedStyle(document.documentElement).getPropertyValue("--ps-preview-ratio");
      const m = raw && raw.match(/([\d.]+)\s*\/\s*([\d.]+)/);
      if (m) {
        const w = parseFloat(m[1]), h = parseFloat(m[2]);
        if (w > 0 && h > 0) return w / h;
      }
      return 16 / 9;
    }
    function maxRowByWidth() {
      const row = el("psPreviewRow");
      if (!row) return Infinity;
      const rowW = row.getBoundingClientRect().width;
      if (!(rowW > 0)) return Infinity;
      const center = el("psPreviewCenter");
      const centerW = (center && !center.hidden) ? center.getBoundingClientRect().width : 0;
      let gap = 14;
      try {
        const g = parseFloat(getComputedStyle(row).columnGap || getComputedStyle(row).gap);
        if (g >= 0) gap = g;
      } catch (e) {}
      // 2 celah (kiri & kanan tombol tengah) dikurangi dari lebar baris,
      // sisanya dibagi 2 untuk 1 kotak (Berikutnya ATAU Tayang).
      const perSlotW = Math.max(60, (rowW - centerW - gap * 2) / 2);
      const boxH = perSlotW / currentRatio();
      return Math.round(boxH + currentOverhead());
    }
    function maxRow() {
      const byHeight = Math.round(window.innerHeight * 0.92);
      const byWidth = maxRowByWidth();
      return Math.max(MIN_ROW, Math.min(byHeight, byWidth));
    }
    function apply(rowPx) {
      // BARU (book171): batas terkecil baris ikut ruang yang dipakai kontrol + progress bar di atas kotak
      // (diukur nyata), supaya kotak Berikutnya/Tayang SELALU muat utuh -- tidak pernah terpotong.
      const minRow = Math.max(MIN_ROW, currentOverhead() + MIN_BOX + 10);
      const clamped = Math.max(minRow, Math.min(Math.max(minRow, maxRow()), Math.round(rowPx)));
      studio.style.setProperty("--ps-preview-row-h", clamped + "px");
      studio.style.setProperty("--ps-preview-box-h", Math.max(MIN_BOX, clamped - currentOverhead()) + "px");
      try { localStorage.setItem(STORAGE_KEY, String(clamped)); } catch (e) {}
    }
    // Dipanggil syncYtLiveBarVisibility() (atas) tiap kali #psYtLiveBar
    // berganti tampil/sembunyi, supaya kotak Berikutnya/Tayang LANGSUNG
    // menyusut/membesar mengikuti ruang yang sungguh tersisa, tanpa
    // perlu operator menyeret splitter sendiri atau me-resize jendela.
    window.refreshPreviewSplitterSpacing = () => apply(currentRowH());
    // PERBAIKAN (4 Sep 2026, permintaan operator): dulu kalau BELUM
    // PERNAH diseret sama sekali (localStorage kosong -- pemakaian
    // pertama, atau browser/perangkat baru), tidak ada apply() yang
    // dipanggil sama sekali -- --ps-preview-row-h & --ps-preview-box-h
    // dibiarkan kosong, jatuh ke nilai bawaan CSS (minmax(140px,14vh)
    // untuk tinggi BARIS, tapi 156px TETAP untuk tinggi KOTAK di
    // dalamnya) -- di banyak layar 14vh lebih PENDEK dari 156px+label,
    // jadi kotak "Berikutnya"/"Tayang" ikut TERPOTONG separuh sejak
    // awal, padahal splitter-nya sendiri sebenarnya sudah bisa
    // diseret kalau operator tahu harus menyeretnya dulu. Sekarang
    // SELALU dipanggil apply() sejak awal -- pakai ukuran tersimpan
    // kalau ada, atau ukuran bawaan yang wajar (cukup untuk kotak
    // 16:9 utuh tanpa terpotong) kalau belum pernah diseret sama
    // sekali -- supaya kotak selalu tampil UTUH sejak pertama kali
    // dibuka, splitter cuma untuk memperbesar/memperkecil dari situ.
    const DEFAULT_ROW = 260;
    try {
      const saved = Number(localStorage.getItem(STORAGE_KEY));
      apply(saved || DEFAULT_ROW);
    } catch (e) {
      apply(DEFAULT_ROW);
    }
    let dragging = false, startY = 0, startRow = 0;
    function currentRowH() {
      const panel = el("psPreviewPanel");
      return panel ? panel.getBoundingClientRect().height : 220;
    }
    function onMove(e) {
      if (!dragging) return;
      const y = e.touches ? e.touches[0].clientY : e.clientY;
      apply(startRow + (y - startY));
      e.preventDefault();
    }
    function onUp() {
      dragging = false;
      document.removeEventListener("mousemove", onMove);
      document.removeEventListener("mouseup", onUp);
      document.removeEventListener("touchmove", onMove);
      document.removeEventListener("touchend", onUp);
    }
    function onDown(e) {
      dragging = true;
      startY = e.touches ? e.touches[0].clientY : e.clientY;
      startRow = currentRowH();
      document.addEventListener("mousemove", onMove);
      document.addEventListener("mouseup", onUp);
      document.addEventListener("touchmove", onMove, { passive: false });
      document.addEventListener("touchend", onUp);
      e.preventDefault();
    }
    handle.addEventListener("mousedown", onDown);
    handle.addEventListener("touchstart", onDown, { passive: false });
    window.addEventListener("resize", () => apply(currentRowH()));
    // Rasio Layar 2 sungguhan bisa berubah kapan saja (mis. jendela Layar 2
    // di-resize operator) -- lihat dispatch "ps-preview-ratio-changed" di
    // applyPreviewRatio() (js/presentation.js). Hitung ulang & terapkan
    // batas baru supaya kotak "Berikutnya"/"Tayang" tidak jadi penyok.
    window.addEventListener("ps-preview-ratio-changed", () => apply(currentRowH()));
  }

  // ------------------------------------------------------------
  // Deteksi ukuran layar (khusus laptop/komputer) + gate mode tamu
  // ------------------------------------------------------------
  function refreshDeviceGate() {
    const desktop = isDesktop();
    const isGuestNow = typeof Guest !== "undefined" && Guest.isGuest();
    if (el("presentOpenStudioBtn")) el("presentOpenStudioBtn").hidden = !desktop;
    if (el("presentStudioMobileHint")) el("presentStudioMobileHint").hidden = desktop;
    // headerStudioBtn juga digerbangi Mode Tamu (lihat refreshGuestGate() di
    // js/presentation.js) -- dicek ulang di sini juga supaya resize jendela
    // tidak diam-diam memunculkannya lagi untuk tamu.
    if (el("headerStudioBtn")) el("headerStudioBtn").hidden = !desktop || isGuestNow;
    if (!desktop) closeStudio();
  }

  function refreshGuestGate() {
    const isGuestNow = typeof Guest !== "undefined" && Guest.isGuest();
    if (isGuestNow) closeStudio();
  }

  function init() {
    wireTabs("[data-ps-left-tab]", "data-ps-left-panel", "data-ps-left-tab");
    wireTabs("[data-ps-mid-tab]", "data-ps-mid-panel", "data-ps-mid-tab");
    wireTabs("[data-ps-right-tab]", "data-ps-right-panel", "data-ps-right-tab");
    wireAnnouncement();
    wireMessage();
    wireTimer();
    wireStopwatch();
    wireQuickVerse();
    wireFileTab();
    wireQuickActions();
    wireCamera();
    wireQuickText();
    wireTicker("psWarta", "warta");
    wireTicker("psFoot", "footnote");
    wirePointerPen();
    wireTheme();
    wireNextBox();
    wireUiTheme();
    wireClock();
    wireYoutubeTab();
    wireYtPlaylistTab();
    wireYtControls();
    wireLocalVideoTab(); // BARU (7 Sep 2026) -- tab "🎬 Video Lokal" (MP4 offline, tanpa upload)
    wireModeScreenTab(); // BARU (9 Sep 2026) -- tab "🖥️ Mode & Peta": Welcome/Next Up
    wireMapTab(); // BARU (9 Sep 2026) -- tab "🖥️ Mode & Peta": Peta Interaktif
    wireEffectsTab(); // BARU (9 Sep 2026) -- tab "🎉 Efek Panggung": confetti/reaksi & efek suara
    // 🎡 Roda Undian dulu di sini (wireWheelTab()) -- sekarang modul
    // "Game Offline" mendaftar diri sendiri lewat window.GameOffline,
    // lihat js/games/roda-putar.js. Baris ini memanggil SEMUA game
    // yang terdaftar (jadi game baru tidak perlu baris tambahan di sini).
    if (window.GameOffline) window.GameOffline.wireAll();
    wireKidungTab();
    wireLinkTab(); // BARU (4 Sep 2026) -- tab "🔗 Link" (Canva & SoundCloud)
    wireAiPresentationTab(); // BARU (4 Sep 2026 v3) -- tab "🤖 AI Presentation"
    wirePlaylistKeyNav();
    wireCollectionReorderToggle();
    wireCollectionMultiToggle(); // book222
    wireOfflineBadge_(); // book222
    wireOfflineTabTags_(); // book224
    wireEasyMode_(); // book231 -- Mode Mudah (show/hide sederhana untuk pengguna baru)
    wireUiZoom_(); // book251 -- A-/A+ ukuran huruf Studio
    wireCollectionNewButton();
    wireCollectionShareButton();
    wireCollectionBvpButtons(); // book227
    wireCollectionDeleteAllButton();
    wireCollectionBulkDelete_();
    wireCollectionThumbSize_();

    if (el("presentOpenStudioBtn")) el("presentOpenStudioBtn").addEventListener("click", openStudio);
    // Jalan pintas di header utama (index.html, ikon 🎛️ -- khusus laptop/
    // komputer, lihat refreshDeviceGate()) supaya operator tidak perlu
    // buka menu "⋮" dulu untuk sampai ke tombol "Buka Studio Presentasi".
    if (el("headerStudioBtn")) el("headerStudioBtn").addEventListener("click", openStudio);
    if (el("psOpenWindowBtn")) el("psOpenWindowBtn").addEventListener("click", () => { if (typeof Presentation !== "undefined") { Presentation.openWindow(); refreshStatusUi(); } });
    // book174 -- posisi TULISAN di dalam Layar 2 (ayat/kidung/pengumuman): ⬆️ atas / ◼ tengah (bawaan) / ⬇️ bawah
    const vposBox_ = el("psVPos");
    if (vposBox_ && typeof Presentation !== "undefined" && Presentation.getContentPosition) {
      const paintV_ = () => {
        const cur = Presentation.getContentPosition();
        vposBox_.querySelectorAll("button[data-pos]").forEach((b) => {
          const on = b.dataset.pos === cur;
          b.classList.toggle("active", on);
          b.setAttribute("aria-pressed", String(on));
        });
      };
      vposBox_.querySelectorAll("button[data-pos]").forEach((b) => b.addEventListener("click", () => { Presentation.setContentPosition(b.dataset.pos); paintV_(); }));
      paintV_();
    }
    // book173 -- posisi JENDELA Layar 2 di monitor: 🪟⬆️ atas / 🪟◼ tengah (bawaan) / 🪟⬇️ bawah
    const winPosBox_ = el("psWinPos");
    if (winPosBox_ && typeof Presentation !== "undefined" && Presentation.getWindowPosition) {
      const paintWinPos_ = () => {
        const cur = Presentation.getWindowPosition();
        winPosBox_.querySelectorAll("button[data-pos]").forEach((b) => {
          const on = b.dataset.pos === cur;
          b.classList.toggle("active", on);
          b.setAttribute("aria-pressed", String(on));
        });
      };
      winPosBox_.querySelectorAll("button[data-pos]").forEach((b) => b.addEventListener("click", () => { Presentation.setWindowPosition(b.dataset.pos); paintWinPos_(); }));
      paintWinPos_();
    }
    // BARU (10 Sep 2026, sesi ke-10) -- "🖥️③ Monitor Pembicara".
    if (el("psOpenMonitorBtn")) {
      el("psOpenMonitorBtn").addEventListener("click", () => {
        if (typeof Presentation !== "undefined" && Presentation.openMonitorWindow) {
          Presentation.openMonitorWindow();
          // Kirim status TERKINI segera setelah dibuka (kalau sudah ada
          // playlist aktif SEBELUM Monitor 3 ini dibuka) -- flushMonitorQueue()
          // di presentation.js sudah menahannya sampai monitor.html
          // mengabari siap, jadi aman dipanggil langsung di sini.
          pushMonitorStatus_();
        }
      });
    }
    if (el("psCloseStudioBtn")) el("psCloseStudioBtn").addEventListener("click", closeStudio);

    wirePreviewResize();

    window.addEventListener("resize", refreshDeviceGate);
    refreshDeviceGate();

    window.addEventListener("message", (e) => {
      if (e.origin !== location.origin) return;
      const data = e.data || {};
      if (data.source === "bibleAppPresenter" && data.type === "present_ready") {
        refreshStatusUi();
        applyStoredTheme();
      }
      // BARU (26 Sep 2026, permintaan operator "panah atas ke slide
      // sebelumnya, panah bawah ke slide setelahnya" dari present.html/
      // Layar 2 -- lihat sendNavKey_() & keydown ArrowUp/ArrowDown di
      // present.html) -- dipetakan ke playlistNext()/playlistPrev() yang
      // SAMA yang sudah dipakai wirePlaylistKeyNav() (panah papan ketik di
      // jendela Studio sendiri) di atas file ini, jadi perilakunya identik
      // (tidak berbuat apa-apa kalau belum ada playlist aktif).
      if (data.source === "bibleAppPresenter" && data.type === "funfx_pong") { // book196: jawaban "Cek versi Layar 2"
        clearTimeout(window.__psFxPingWait);
        const inf = data.info || {};
        const want = typeof FunFX !== "undefined" ? FunFX.BUILD : "?";
        const bad = [];
        if (inf.build !== want) bad.push("js/fun-fx.js di Layar 2 build \"" + inf.build + "\" (Studio build \"" + want + "\")");
        if (!inf.stopAudio || !inf.maxSec) bad.push("js/soundfx.js di Layar 2 masih versi lama (belum ada Stop/potong suara)");
        if (typeof FunFX !== "undefined" && FunFX.showStatus) FunFX.showStatus(bad.length ? "⚠️ Layar 2 belum versi terbaru: " + bad.join("; ") + ". Upload berkasnya lalu muat ulang Layar 2 dengan Ctrl+Shift+R." : "✅ Layar 2 sudah versi terbaru (build " + inf.build + "): Stop & potong suara aktif.", !bad.length);
        return;
      }
      if (data.source === "bibleAppPresenter" && data.type === "present_goto") { gotoFavorite_(data.name); return; } // BARU (23 Nov 2026)
      // book250c: tombol MULAI/LANJUT yang diklik langsung di Layar 2 (present.html) = sama dengan "▶️ Mulai"/"▶️ Lanjut" di Studio.
      if (data.source === "bibleAppPresenter" && data.type === "timer_start_request") {
        if (timerMode_ === "duration") {
          if (timerState_ === "paused") resumeTimer_();
          else if (timerState_ === "standby" && timerTotal > 0) startTimer(timerTotal);
        }
        return;
      }
      if (data.source === "bibleAppPresenter" && data.type === "present_nav_key") {
        if (data.dir === "next") playlistNext();
        else if (data.dir === "prev") playlistPrev();
      }
      // BARU (18 Sep 2026 v5) -- lihat catatan panjang di reportBgAudioStatus_()
      // (present.html) & showBgAudioErrorToast_() di atas file ini.
      BG.handlePresenterMessage(data); // BARU (19 Sep 2026) -- status Audio Latar dari Layar 2, logikanya di js/bg-audio.js
      // Diteruskan ke semua modul "Game Offline" terdaftar (mis. 🎡 Roda
      // Undian di js/games/roda-putar.js) -- tiap modul menyaring sendiri
      // pesan yang relevan buat dia lewat handleMessage(data).
      if (window.GameOffline) window.GameOffline.handleMessage(data);
    });
  }

  // Bagikan helper inti ke modul luar (mis. js/games/*.js) lewat
  // window.PSCore, supaya modul-modul itu tidak perlu menulis ulang
  // el()/rawPost()/renderStudioPreview() sendiri. Diisi di sini (akhir
  // file, setelah semua fungsi di atas sudah terdefinisi) -- lihat
  // deklarasi "window.PSCore = {}" di paling atas file ini.
  Object.assign(window.PSCore, { el, rawPost, renderStudioPreview, saveAndSendTheme, fillFavDock: fillFavDock_ });

  return { init, openStudio, closeStudio, refreshGuestGate, applySharedTheme };
})();

// SPPN: peringatan data sensitif & saklar nonaktif. Isi tanggal terakhir, mis. "2026-12-31" ("" = tetap aktif).
(function () {
  const SPPN_SELESAI = "";
  const mati = SPPN_SELESAI && Date.now() > new Date(SPPN_SELESAI + "T23:59:59+07:00").getTime();
  const bingkai = document.querySelector('iframe[src^="sppn/peta-sppn.html"]');
  if (!bingkai) return;
  const kotak = bingkai.closest("details");
  if (mati) {
    kotak.remove();
    document.querySelectorAll('[onclick*="sppn/"]').forEach((b) => b.remove());
    return;
  }
  const p = document.createElement("div");
  p.className = "ps-pointer-hint";
  p.style.cssText = "border:2px solid #dc2626;border-radius:8px;padding:6px;font-weight:700";
  p.textContent = "⚠️ Data SPPN bersifat sensitif (nama, alergi, nomor HP). Jangan difoto atau dibagikan. Rekap hanya untuk Administrator.";
  kotak.insertBefore(p, bingkai);
})();
