// ============================================================
//  KUMPULAN AYAT (generik: ayat / kidung / pengumuman / teks bebas)
//  & MEDIA TERSIMPAN (Studio Presentasi)
// ============================================================
//  File ini SEBELUMNYA HILANG TOTAL dari proyek -- disebut di banyak
//  komentar (js/app.js, js/presentation-studio.js, js/db.js, index.html)
//  sebagai "lihat js/collections.js", tapi filenya sendiri tidak ada
//  sama sekali & tidak dimuat index.html. Akibatnya semua fungsi di
//  bawah ini dulu undefined -- Kumpulan Ayat & Media Tersimpan diam-
//  diam gagal (tombol "Simpan ke Kumpulan Ayat" dsb tidak melakukan
//  apa-apa, tanpa pesan error yang jelas ke pengguna).
//
//  Dibuat ulang di sini berdasarkan SELURUH titik pemanggilnya di
//  js/app.js & js/presentation-studio.js, ditambah kontrak yang
//  TERNYATA sudah lengkap di js/sync.js (pullCollections/pushCollection/
//  deleteCollectionRemote) & apps-script/Code.gs (readCollections_/
//  saveCollection_/deleteCollection_) -- jadi sisi server TIDAK perlu
//  diubah untuk bagian ayat.
//
//  ------------------------------------------------------------------
//  BAGIAN A) KUMPULAN AYAT
//  ------------------------------------------------------------------
//  Tersimpan lokal (localStorage, instan) + disinkron ke Google Sheet
//  (lewat js/sync.js) di latar belakang -- pola SAMA PERSIS seperti
//  js/notes.js (simpan lokal dulu, kirim ke server best-effort, tarik
//  balik & gabung pakai updatedAt terbaru saat refreshCollectionsFromRemote()).
//
//  Struktur 1 kumpulan (per id):
//    {
//      name: string,
//      items: [
//        { type: "verse", verseId },                     // ayat asli
//        { type: "text", text },                          // teks bebas
//        { type: "announcement", text, title? },           // pengumuman (snapshot teks)
//        { type: "kidung", buku, kidungNo, title,            // kidung -- 1 item = 1 SLIDE
//          bait: [{noBait,teks}], koorTeks },                // (bukan 1 lagu penuh), lihat
//                                                              // catatan di bawah & tab Kidung
//                                                              // Studio Presentasi (js/presentation-
//                                                              // studio.js, wireKidungTab()).
//      ],
//      verseIds: [verseId, ...],   // TURUNAN otomatis dari items (hanya
//                                  // yang type:"verse") -- disimpan JUGA
//                                  // supaya kode yang sudah ADA & masih
//                                  // baca col.verseIds langsung (Studio
//                                  // Presentasi, js/presentation-studio.js
//                                  // renderCollectionSelect/renderCollectionList,
//                                  // dan js/sync.js pushCollection) TETAP
//                                  // JALAN tanpa perlu diubah sama sekali.
//                                  // Studio baru akan disambungkan ke
//                                  // "items" generik di tahap terpisah
//                                  // (lihat poin 4 di rencana kerja).
//      createdAt, updatedAt: ISO string,
//    }
//
//  Kumpulan LAMA (format sebelum file ini ada: cuma { name, verseIds,
//  createdAt, updatedAt }, tanpa "items") otomatis dimigrasi ke bentuk
//  di atas begitu dibaca (lihat _migrateCollection() di bawah) -- tidak
//  ada tombol/migrasi manual, dan tidak menghapus data apa pun.
//
//  SELESAI 27 Agu 2026 -- sinkron item non-ayat: Sheet "Collections" di
//  server (apps-script/Code.gs) sekarang punya kolom "ItemsJson" (kolom
//  G, ditambah BELAKANGAN dari kolom lain yang sudah ada -- lihat
//  fixCollectionsItemsColumn_() -- supaya baris lama tidak bergeser),
//  jadi SEMUA jenis item (ayat/kidung/pengumuman/teks bebas) sekarang
//  ikut tersinkron lintas perangkat lewat 1 akun, sama seperti ayat.
//  Item PDF/gambar (Media Tersimpan) TETAP tidak ikut -- itu penyimpanan
//  terpisah (lihat Bagian B di bawah), ukurannya jauh lebih besar
//  daripada muat di sel Google Sheets. VerseIdsJson & ItemsJson DIJAGA
//  TERPISAH (bukan digabung 1 sel) supaya kalau salah satunya kepanjangan
//  (lewat batas KERAS 50.000 karakter/sel Google Sheets), cuma yang itu
//  saja yang dikosongkan server (lihat safeCellJson_() di Code.gs) --
//  yang satunya tetap utuh.
//
//  BARU (tab Kidung Studio Presentasi tersambung ke js/kidung.js):
//  item type "kidung" sekarang menyimpan SNAPSHOT 1 slide (bukan cuma
//  {kidungNo,title} seperti sebelumnya) -- `buku`, `bait` (1 atau
//  beberapa bait, sesuai mode pemecah slide yang dipilih operator saat
//  itu -- lihat splitKidungIntoSlides() di js/kidung.js), & `koorTeks`
//  (teks koor yang menempel di slide itu, atau null kalau slide ini
//  tidak pakai koor). Disimpan sebagai snapshot (bukan hanya nomor
//  lalu diambil ulang tiap kali dibuka) supaya: (a) tetap tampil benar
//  walau operator OFFLINE / belum sinkron ulang data Kidung, dan (b)
//  urutan/pemecahan slide yang sudah dipilih operator untuk ACARA ini
//  tidak berubah sendiri kalau suatu saat isi Sheet Kidung diedit.
//  Kalau syairnya sendiri memang perlu diperbarui (typo dibetulkan di
//  Sheet dsb), operator tinggal buka lagi lewat tab Kidung & timpa
//  ulang item lama (belum ada tombol "segarkan" otomatis per item).
// ============================================================

function collectionsStorageKey(username) {
  return "bible_collections_v1_" + (username || "guest");
}

function _genCollectionId() {
  return "col_" + Date.now() + "_" + Math.random().toString(36).slice(2, 8);
}

// Migrasi 1 kumpulan lama (cuma verseIds) -> bentuk generik (items +
// verseIds turunan). Aman dipanggil berkali-kali (idempotent).
function _migrateCollection(col) {
  if (!col || typeof col !== "object") return col;
  if (!Array.isArray(col.items)) {
    col.items = (Array.isArray(col.verseIds) ? col.verseIds : []).map((verseId) => ({ type: "verse", verseId }));
  }
  // verseIds selalu dihitung ulang dari items supaya 2 sumber ini TIDAK
  // pernah beda isi (single source of truth = items). DIRATAKAN (18 Sep
  // 2026) -- item gabungan (verseIds>1, lihat addVerseGroupToCollection())
  // ikut disumbangkan SEMUA id-nya (bukan cuma verseId pertama) supaya
  // kode LAMA yang masih baca col.verseIds langsung (mis. hitung jumlah
  // ayat) tetap dapat angka yang benar -- konsekuensinya kode lama itu
  // TIDAK tahu ayat mana yang sengaja digabung 1 slide (lihat "items"
  // untuk info itu), tapi tidak pernah salah hitung/hilang datanya.
  col.verseIds = col.items.filter((it) => it && it.type === "verse")
    .reduce((acc, it) => acc.concat(it.verseIds && it.verseIds.length ? it.verseIds : [it.verseId]), []);
  return col;
}

function loadCollections(username) {
  try {
    const raw = localStorage.getItem(collectionsStorageKey(username));
    const parsed = raw ? JSON.parse(raw) : {};
    Object.keys(parsed).forEach((id) => _migrateCollection(parsed[id]));
    return parsed;
  } catch (e) {
    return {};
  }
}

function saveCollections(username, collectionsObj) {
  localStorage.setItem(collectionsStorageKey(username), JSON.stringify(collectionsObj));
}

function _findCollectionIdByName(collections, name) {
  const norm = (name || "").trim().toLowerCase();
  if (!norm) return null;
  return Object.keys(collections).find((id) => (collections[id].name || "").trim().toLowerCase() === norm) || null;
}

// Kirim ke Google Sheet di latar belakang (best-effort, tidak memblokir
// UI) -- HANYA verseIds yang ikut dikirim (lihat catatan sinkron di atas).
// PERBAIKAN (18 Sep 2026, permintaan operator: "komputer sudah 45 slide,
// HP masih 35, tidak bisa sinkron") -- dulu fungsi ini "tembak lalu lupa"
// (fire-and-forget): kalau Sync.pushCollection() gagal (offline / jaringan
// putus di tengah jalan / server sedang sibuk), TIDAK ADA jejaknya sama
// sekali & TIDAK PERNAH dicoba lagi -- perubahan itu SELAMANYA cuma ada
// di perangkat yang mengedit (tersimpan lokal, aplikasi tetap normal di
// situ), tapi tidak pernah sampai ke Sheet, jadi tidak pernah sampai ke
// perangkat lain juga. Sekarang: kalau gagal, id kumpulan itu dicatat ke
// antrean lokal (localStorage, per perangkat) & dicoba lagi otomatis
// lewat processCollectionPushQueue() -- pola SAMA persis dengan antrean
// unggah media (queueMediaUpload()/processMediaUploadQueue() di atas).
function _collectionPushQueueKey(username) { return "bible_app_collection_push_queue_v1_" + (username || "guest"); }
function _queueCollectionPush(username, id) {
  try {
    const key = _collectionPushQueueKey(username);
    const ids = JSON.parse(localStorage.getItem(key) || "[]");
    if (!ids.includes(id)) ids.push(id);
    localStorage.setItem(key, JSON.stringify(ids));
  } catch (e) { /* diamkan -- antrean gagal ditulis, coba lagi lain kali diedit */ }
}
function _unqueueCollectionPush(username, id) {
  try {
    const key = _collectionPushQueueKey(username);
    const ids = JSON.parse(localStorage.getItem(key) || "[]").filter((x) => x !== id);
    localStorage.setItem(key, JSON.stringify(ids));
  } catch (e) { /* diamkan */ }
}
async function _pushCollectionRemote(username, id, col) {
  if (typeof Sync === "undefined") return;
  if (typeof navigator !== "undefined" && navigator.onLine === false) {
    // Sedang offline -- jangan buang waktu mencoba, langsung antre saja
    // (sama pola dengan queueMediaUpload() di bawah).
    _queueCollectionPush(username, id);
    return;
  }
  const ok = await Sync.pushCollection(username, id, col);
  if (ok) _unqueueCollectionPush(username, id);
  else _queueCollectionPush(username, id); // gagal (server/jaringan) -- antre, dicoba lagi otomatis
}

// Dipanggil saat online lagi / aplikasi dibuka/login & saat panel
// Kumpulan Ayat dibuka -- mencoba ulang SEMUA kumpulan yang gagal
// terkirim sebelumnya (lihat catatan panjang di _pushCollectionRemote()
// di atas). Mengembalikan jumlah yang berhasil disinkronkan.
async function processCollectionPushQueue(username) {
  try {
    if (typeof Sync === "undefined" || !Sync.enabled()) return 0;
    if (typeof navigator !== "undefined" && navigator.onLine === false) return 0;
    const key = _collectionPushQueueKey(username);
    const ids = JSON.parse(localStorage.getItem(key) || "[]");
    if (!ids.length) return 0;
    const collections = loadCollections(username);
    let successCount = 0;
    for (const id of ids) {
      const col = collections[id];
      if (!col) { _unqueueCollectionPush(username, id); continue; } // sudah dihapus lokal -- buang dari antrean, tidak perlu dikirim lagi
      try {
        const ok = await Sync.pushCollection(username, id, col);
        if (ok) { _unqueueCollectionPush(username, id); successCount++; }
      } catch (e) { /* masih gagal -- biarkan di antrean, lanjut ke id berikutnya */ }
    }
    return successCount;
  } catch (e) {
    return 0;
  }
}

// Dipasang sekali dari startApp() (js/app.js), sama pola dengan
// wireMediaUploadQueueAutoRetry() di atas.
let _collectionPushQueueAutoRetryWired = false;
function wireCollectionPushQueueAutoRetry(username) {
  if (typeof window === "undefined") return;
  const tryNow = () => { processCollectionPushQueue(username); };
  if (!_collectionPushQueueAutoRetryWired) {
    _collectionPushQueueAutoRetryWired = true;
    window.addEventListener("online", tryNow);
  }
  tryNow();
}

// Cari-atau-buat kumpulan berdasarkan NAMA (bukan id) -- sesuai pola
// yang sudah dipakai handleAddToCollection()/psQuickAddBtn di js/app.js
// & js/presentation-studio.js (keduanya mengoper NAMA kumpulan, bukan id).
function _getOrCreateCollectionByName(collections, name) {
  const trimmedName = (name || "").trim();
  if (!trimmedName) return null;
  let id = _findCollectionIdByName(collections, trimmedName);
  if (!id) {
    id = _genCollectionId();
    const now = new Date().toISOString();
    collections[id] = { name: trimmedName, items: [], verseIds: [], createdAt: now, updatedAt: now };
  }
  return id;
}

// Fungsi generik: tambah 1 item (ayat/teks/pengumuman/kidung) ke
// kumpulan bernama `name` (dibuat kalau belum ada). Item bertipe
// "verse" tidak diduplikasi (verseId yang sama tidak ditambah 2x);
// jenis lain (teks/pengumuman/kidung) boleh berulang (mis. pengumuman
// yang sama mau ditayangkan 2x di urutan berbeda).
function addItemToCollection(username, name, item) {
  // Setiap slide ayat menyimpan pilihan Notes-nya sendiri saat ditambahkan.
  if (item && item.type === "verse" && !item.notesPage && !item.notesPref) {
    const cb = document.getElementById("psQuickShowNotes"), studio = document.getElementById("presentStudio");
    const lang = document.getElementById("psQuickNotesLang"), only = document.getElementById("psQuickNotesOnly");
    item = Object.assign({}, item, { notesPref: { on: !!(studio && !studio.hidden && cb && cb.checked), lang: lang && lang.value === "eng" ? "eng" : "ind", only: !!(only && only.checked) } });
  }
  if (!item || !item.type) return null;
  const collections = loadCollections(username);
  const id = _getOrCreateCollectionByName(collections, name);
  if (!id) return null;
  const col = collections[id];
  // BARU (18 Sep 2026) -- item "verse" boleh punya `verseIds` (>1 id,
  // beberapa ayat digabung 1 slide, lihat addVerseGroupToCollection() di
  // bawah). Dedup HANYA berlaku untuk item ayat TUNGGAL lama (tanpa
  // verseIds) -- item gabungan TIDAK pernah dianggap duplikat walau
  // ayat pertamanya (verseId) kebetulan sama dengan item lain, supaya
  // operator tetap bisa menyusun ulang gabungan yang berbeda tanpa
  // ada yang diam-diam gagal ditambahkan.
  // v56 -- item multi-bahasa (`langs`) juga TIDAK dianggap duplikat ayat tunggal biasa (dan sebaliknya).
  // book233 -- kunci kesamaan item ayat tunggal: verseId + daftar bahasa (multi-bahasa) + halaman catatan kaki. Dengan begitu
  //   "Matius 5:3 IND" dan "Matius 5:3 IND+ENG" dan "Catatan Matius 5:3 (1/3)" adalah 3 item BERBEDA yang boleh ada bersamaan,
  //   tetapi item yang PERSIS SAMA tidak ditambah 2x (jadi ada 2 saja, bukan menumpuk). window.__colLastDup memberi tahu pemanggil
  //   (UI Studio) apakah penambahan terakhir ditolak karena sudah ada, supaya bisa diberi pesan yang jelas.
  const _sig = (it) => JSON.stringify([it.verseId, Array.isArray(it.langs) ? it.langs : null, it.notesPage ? [it.notesPage.i, it.notesPage.n, it.notesPage.lang] : null]);
  const isDupVerse = item.type === "verse" && !item.verseIds
    && col.items.some((it) => it.type === "verse" && !it.verseIds && _sig(it) === _sig(item));
  try { window.__colLastDup = !!isDupVerse; } catch (e) { /* abaikan */ }
  if (!isDupVerse) col.items.push(item);
  _migrateCollection(col); // hitung ulang verseIds turunan
  col.updatedAt = new Date().toISOString();
  saveCollections(username, collections);
  _pushCollectionRemote(username, id, col);
  return id;
}

// BARU (28 Agu 2026) -- buat kumpulan KOSONG secara langsung, tanpa
// perlu menambah 1 item dulu. Sebelumnya kumpulan HANYA bisa tercipta
// sebagai efek samping menambah item pertama (addItemToCollection() ->
// _getOrCreateCollectionByName()) lewat tab lain (Alkitab/Kidung/File/
// Pengumuman) -- tidak ada jalan untuk membuat kumpulan baru langsung
// dari tab "📚 Kumpulan Ayat" itu sendiri. Dipakai tombol "＋ Buat Baru"
// di panel Kumpulan Ayat Studio Presentasi (js/presentation-studio.js,
// wireCollectionNewButton()). Kalau nama yang sama SUDAH ada, TIDAK
// membuat duplikat -- balik id yang sudah ada itu (sama seperti
// addItemToCollection), supaya operator yang tidak sengaja mengetik
// nama yang sama tidak berakhir dengan 2 kumpulan kembar.
function createEmptyCollection(username, name) {
  const trimmed = (name || "").trim();
  if (!trimmed) return null;
  const collections = loadCollections(username);
  const id = _getOrCreateCollectionByName(collections, trimmed);
  if (!id) return null;
  const col = collections[id];
  // Sentuh updatedAt supaya kumpulan baru ini langsung naik ke paling
  // atas dropdown (diurutkan terbaru-dulu, lihat renderCollectionSelect()
  // di js/presentation-studio.js) -- sama seperti kumpulan yang baru
  // ditambahi item lewat jalur lama.
  col.updatedAt = new Date().toISOString();
  saveCollections(username, collections);
  _pushCollectionRemote(username, id, col);
  return id;
}

// Nama lama dipertahankan (dipakai handleAddToCollection() di js/app.js
// & tombol "➕ Daftar" cepat di js/presentation-studio.js) -- sekarang
// tinggal pembungkus tipis addItemToCollection().
function addVerseToCollection(username, name, verseId) {
  if (!verseId) return null;
  return addItemToCollection(username, name, { type: "verse", verseId });
}

// BARU (18 Sep 2026, permintaan operator "matius 1:1,2,3;yohanes 3:16
// jadi 1 slide isi 4 ayat, atau 2 slide isi 2 ayat, terserah operator") --
// gabungkan beberapa ayat (array verseId, URUTAN sesuai yang diketik/
// disusun operator) jadi 1 ITEM (= 1 slide) di Kumpulan Ayat, alih-alih
// 1 item per ayat seperti addVerseToCollection() di atas. `verseId`
// (tunggal) TETAP diisi (= verseIds[0]) supaya kode LAMA yang masih baca
// it.verseId langsung (dedup, remove/move by verseId, dst) tetap jalan
// tanpa berubah -- rendering gabungannya sendiri lihat
// combineVerseGroupForSlide() (js/app.js). Array 1 elemen otomatis sama
// persis dengan addVerseToCollection() biasa (verseIds tidak disertakan
// sama sekali kalau cuma 1, supaya item tetap format LAMA).
//
// BARU (v56, 15 Okt 2026, permintaan operator "➕ Daftar juga multi-bahasa")
// -- `opts` (opsional): { langs: ["rvind","rveng",...], eachRef: bool }.
// Kalau `langs` berisi >1 kode bahasa, item disimpan DENGAN daftar bahasa itu
// (`it.langs`, urutan = urutan tampil di slide) + `it.eachRef` (tulis nama
// ayat di atas tiap ayat). verseId/verseIds TETAP diisi dari bahasa PERTAMA
// (id ayat bahasa itu) supaya kode lama (dedup, hapus, pindah, hitung)
// tetap jalan; ayat bahasa lain dicari lagi lewat kitab+pasal+nomor ayat
// saat ditampilkan (lihat resolveMultiLangVerseItem_() di js/app.js).
// Tanpa `opts` / `langs` <2 = perilaku LAMA persis (1 bahasa). Item ikut
// tersinkron apa adanya lewat kolom ItemsJson -- Apps Script tidak diubah.
const BIBLE_VERSION_SHORT_LABELS = {
  ind: "ITB", rvind: "IND-RCV", eng: "ENG", rveng: "ENG-RCV",
  chs: "MDR", chssmp: "MDR-S", kjv: "KJV", jawa: "JAWA",
  chs_pinyin: "MDR-PINYIN", chssmp_pinyin: "MDR-S-PINYIN", // v60
};
function addVerseGroupToCollection(username, name, verseIds, opts) {
  const ids = (verseIds || []).filter(Boolean);
  if (!ids.length) return null;
  const langs = opts && Array.isArray(opts.langs) ? opts.langs.filter(Boolean) : [];
  if (langs.length > 1) {
    const item = { type: "verse", verseId: ids[0], langs: langs.slice(), eachRef: !(opts && opts.eachRef === false) };
    if (opts && typeof opts.ruby === "boolean") item.ruby = opts.ruby; // book169: Mandarin + Pinyin "nempel" per karakter
    if (ids.length > 1) item.verseIds = ids.slice();
    return addItemToCollection(username, name, item);
  }
  if (ids.length === 1) return addVerseToCollection(username, name, ids[0]);
  const gItem = { type: "verse", verseId: ids[0], verseIds: ids.slice() };
  if (opts && opts.eachRef === true) gItem.eachRef = true; // v56: gabungan 1 bahasa + nama ayat di atas tiap ayat
  return addItemToCollection(username, name, gItem);
}

function addTextToCollection(username, name, text) {
  const trimmed = (text || "").trim();
  if (!trimmed) return null;
  return addItemToCollection(username, name, { type: "text", text: trimmed });
}

function addAnnouncementToCollection(username, name, text, title) {
  const trimmed = (text || "").trim();
  if (!trimmed) return null;
  return addItemToCollection(username, name, { type: "announcement", text: trimmed, title: title || "" });
}

// BARU (4 Sep 2026) -- item Canva (roadmap ROADMAP-ai-presentation.md
// Bagian 3, tab "🔗 Link" Studio Presentasi). `embedUrl` SUDAH dalam
// bentuk resmi Canva "...view?embed" (dinormalisasi oleh
// normalizeCanvaLink() di js/presentation-studio.js SEBELUM disimpan --
// bukan link mentah apa pun yang ditempel operator) -- supaya kalau
// nanti item ini dibuka lagi dari Kumpulan Ayat, iframe-nya langsung
// jalan tanpa perlu menormalisasi ulang. `title` opsional, sekadar
// label tampilan di daftar Kumpulan Ayat (Canva tidak mengirim judul
// desainnya lewat link biasa).
function addCanvaToCollection(username, name, canvaItem) {
  if (!canvaItem || !canvaItem.embedUrl) return null;
  return addItemToCollection(username, name, {
    type: "canva",
    embedUrl: canvaItem.embedUrl,
    title: canvaItem.title || "",
  });
}

// BARU (4 Sep 2026) -- item SoundCloud (roadmap Bagian 4). `trackUrl`
// disimpan APA ADANYA (link biasa soundcloud.com/... atau on.soundcloud.com/...,
// TIDAK perlu dinormalisasi seperti Canva -- widget SoundCloud menerima
// link biasa langsung lewat parameter ?url=). `title` opsional, sekadar
// label tampilan.
function addSoundCloudToCollection(username, name, scItem) {
  if (!scItem || !scItem.trackUrl) return null;
  return addItemToCollection(username, name, {
    type: "soundcloud",
    trackUrl: scItem.trackUrl,
    title: scItem.title || "",
  });
}

// BARU (18 Sep 2026) -- item MP3/Audio (tab "🔗 Link" -> "🎵 MP3 / Audio",
// js/presentation-studio.js wireLinkTab()). `audioUrl` disimpan APA
// ADANYA (link MP3 langsung ATAU link Google Drive biasa) -- deteksi
// Drive vs link biasa dilakukan LAGI saat ditayangkan (present.html,
// kind==="mp3" / buildCollectionFsEmbed() js/app.js), pola sama seperti
// addSoundCloudToCollection() di atas.
function addMp3ToCollection(username, name, mp3Item) {
  if (!mp3Item || !mp3Item.audioUrl) return null;
  return addItemToCollection(username, name, {
    type: "mp3",
    audioUrl: mp3Item.audioUrl,
    title: mp3Item.title || "",
  });
}

// BARU (book190) -- item 🎬 Video Lokal (tab "🎬 Video Lokal" Studio Presentasi). Browser TIDAK boleh menyimpan
// isi/alamat berkas video di komputer ke dalam Kumpulan Ayat (localStorage), jadi yang disimpan HANYA NAMA berkasnya
// (`name`). Saat ditayangkan, Studio mencari berkas bernama itu di folder video yang terhubung / berkas yang dipilih
// sesi ini (lihat findLocalVideoFileByName_() di js/presentation-studio.js). Item ini hanya bisa tayang di komputer
// (dual layar) -- sama seperti tab Video Lokal-nya.
function addLocalVideoToCollection(username, name, lvItem) {
  if (!lvItem || !lvItem.name) return null;
  return addItemToCollection(username, name, {
    type: "localvideo",
    name: lvItem.name,
  });
}

// BARU (5 Sep 2026) -- item YouTube PORTABEL, dipakai tombol "🔗 Tambah
// Link" di panel Kumpulan Ayat BIASA (js/app.js, renderCollectionDetailInto())
// supaya bisa ditambahkan LANGSUNG dari HP tanpa perlu Studio Presentasi
// (yang disembunyikan total di layar sempit, lihat #presentStudioMobileHint
// di index.html). SENGAJA dibuat type BARU ("youtube_link"), BEDA dari
// video YouTube yang ditambahkan lewat tab "▶️ YouTube" Studio Presentasi
// (addMediaToCollection(), type:"media") -- yang itu cuma menyimpan
// REFERENSI ke Media Tersimpan (`mediaItemId`, lihat catatan panjang di
// addMediaToCollection() di bawah): id itu dibuat ULANG secara ACAK di
// SETIAP perangkat (_genMediaId(), lihat syncMediaFromDrive()), jadi kalau
// kumpulan berisi item begitu dibuka di perangkat/akun LAIN, `mediaItemId`-
// nya TIDAK akan pernah cocok -- videonya gagal tayang ("berkas tidak
// ditemukan"), walau baris kumpulannya sendiri berhasil ikut tersalin.
// Item "youtube_link" di sini TIDAK punya masalah itu: `embedUrl`
// disimpan LANGSUNG di dalam item (persis seperti "canva"/"soundcloud" di
// atas, bukan referensi) -- jadi otomatis ikut utuh & langsung bisa
// tayang, baik disinkron ke perangkat lain akun yang sama MAUPUN
// di-🔗Bagikan ke akun lain, tidak bergantung IndexedDB lokal sama sekali.
function addYoutubeLinkToCollection(username, name, ytItem) {
  if (!ytItem || !ytItem.embedUrl) return null;
  return addItemToCollection(username, name, {
    type: "youtube_link",
    embedUrl: ytItem.embedUrl,
    sourceUrl: ytItem.sourceUrl || "",
    title: ytItem.title || "",
  });
}

// `kidungItem`: { buku, kidungNo, title, bait: [{noBait,teks}], koorTeks }
// -- 1 panggilan = 1 SLIDE ditambahkan (lihat catatan bentuk item di
// atas). Dipanggil per-slide dari tab Kidung Studio Presentasi
// (js/presentation-studio.js, wireKidungTab()) -- untuk menambah 1 lagu
// penuh sekaligus (semua slide hasil pemecahan), tab itu cukup
// memanggil fungsi ini berkali-kali (1x per slide), tidak perlu bentuk
// data baru.
// BARU (9 Sep 2026, permintaan operator) -- item "🖥️ Mode Layar"
// (Welcome/Next Up) yang diselipkan ke Kumpulan Ayat, mis. operator
// taruh "Next Up" di antara ayat ke-4 & ke-5. SENGAJA TIDAK menyimpan
// `endAt` (target hitung mundur) -- jam target hari acara PERTAMA kali
// disimpan akan jadi BASI kalau kumpulan ini dipakai ulang di acara
// LAIN/hari lain (lihat filosofi reusable lintas acara). Kalau operator
// ingin hitung mundur untuk acara HARI INI, kirim langsung dari tab
// "🖥️ Mode & Peta" (tidak lewat Kumpulan Ayat) -- lihat wireModeScreenTab()
// di js/presentation-studio.js.
// BARU (9 Sep 2026) -- whitelist jenis yang valid, SAMA persis dengan
// key MODE_SCREEN_KIND_META (js/presentation-studio.js). Sengaja
// ditulis ulang di sini (bukan window.MODE_SCREEN_KIND_META langsung)
// supaya file ini tetap bisa berdiri sendiri kalaupun urutan <script>
// berubah -- lihat catatan window.MODE_SCREEN_KIND_META untuk daftar
// lengkap ikon/label per jenis (dipakai kindLabel di bawah & di
// js/app.js, collectionItemRef()).
// BARU (9 Sep 2026, sesi ke-9) -- "foto" (📸 Foto Bersama) ditambahkan,
// lihat MODE_SCREEN_KIND_META.foto (js/presentation-studio.js).
const MODE_SCREEN_VALID_KINDS = ["welcome", "nextup", "istirahat", "icebreaker", "olahraga", "renungan", "foto"];
function addModeScreenToCollection(username, name, msItem) {
  if (!msItem || !msItem.title) return null;
  return addItemToCollection(username, name, {
    type: "modescreen",
    kind: MODE_SCREEN_VALID_KINDS.includes(msItem.kind) ? msItem.kind : "welcome",
    title: msItem.title,
    subtitle: msItem.subtitle || "",
    bullets: Array.isArray(msItem.bullets) ? msItem.bullets.slice() : [],
    nextLabel: msItem.nextLabel || "", // BARU (9 Sep 2026) -- lihat catatan "Layar Istirahat Lengkap" di wireModeScreenTab()
  });
}

// BARU (9 Sep 2026, permintaan operator) -- item "🗺️ Peta" yang
// diselipkan ke Kumpulan Ayat. Menyimpan REFERENSI (`mapId`) ke Map
// Library (localStorage perangkat ini, lihat wireMapTab()), BUKAN
// salinan gambar/pin -- pola sama seperti item "media" (referensi ke
// Media Tersimpan). Konsekuensinya SAMA seperti item "media" juga: kalau
// kumpulan ini dibuka di perangkat LAIN yang Map Library-nya belum
// punya peta dengan id itu, item ini tidak akan tayang (lihat
// getStoredMapById(), js/presentation-studio.js) -- untuk sekarang
// dianggap cukup karena peta biasanya disiapkan & dipakai di perangkat
// operator yang sama. Rencana lanjut: sinkron Map Library ke Drive/Sheet
// seperti sync.js (belum dikerjakan, lihat ROADMAP-drive-sync.md).
function addMapToCollection(username, name, mapRef) {
  if (!mapRef || !mapRef.mapId) return null;
  return addItemToCollection(username, name, {
    type: "map",
    mapId: mapRef.mapId,
    mapName: mapRef.mapName || "",
  });
}

// BARU (18 Sep 2026 v3, permintaan operator "link mp3/youtube/mp4 kidung
// ikut kesimpan di Kumpulan Ayat, nempel di 1 syair tertentu") --
// `kidungItem.bgAudio` (opsional): { kind: "mp3"|"mp4"|"yt", url, label,
// autoplay }. SENGAJA nempel per-ITEM (= per-slide/syair, lihat catatan
// "1 panggilan = 1 SLIDE" di atas), BUKAN per-lagu -- jadi operator bisa
// pilih syair mana yang mau dikasih audio (mis. cuma bait 1 sebagai
// musik pembuka), sisanya (bila ada) tidak usah dibawa apa-apa sama
// sekali, sama persis pola "tidak perlu dilakukan apa-apa" utk kidung
// yang murni teks. Cara pakainya di Studio Presentasi: lihat
// `renderCollectionList()` (blok "🎧 Audio Latar" per baris, SEKARANG
// berlaku utk item APA SAJA, tidak cuma kidung -- lihat
// updateItemBgAudioInCollection() di bawah) & panel Audio Latar tab
// "🎵 Kidung" (js/presentation-studio.js) -- keduanya menulis field yang
// SAMA ini. Item lama (disimpan sebelum kolom ini ada) otomatis
// `bgAudio: null`, tidak ada error/baris aneh apa pun.
// BARU (18 Sep 2026, lanjutan) -- `autoplay: true` (dicentang lewat
// checkbox "▶️ Otomatis mainkan saat masuk slide") membuat
// sendGenericItemLive()/playlistGoTo() (js/presentation-studio.js)
// memutar audio ini SENDIRI begitu item ini jadi slide aktif (klik baris
// PERTAMA kali ATAU lewat panah/PageUp-Down/stylus presentasi) --
// operator tidak perlu menekan ▶ Play manual lagi. Default MATI (perilaku
// LAMA -- operator tetap tekan ▶ Play sendiri) kalau tidak diisi/item
// lama sebelum kolom ini ada.
function addKidungToCollection(username, name, kidungItem) {
  if (!kidungItem || !kidungItem.kidungNo) return null;
  return addItemToCollection(username, name, {
    type: "kidung",
    buku: kidungItem.buku || "Kidung",
    kidungNo: String(kidungItem.kidungNo),
    title: kidungItem.title || "",
    ikon: kidungItem.ikon || "",
    bait: Array.isArray(kidungItem.bait) ? kidungItem.bait.map((b) => ({ noBait: b.noBait, teks: b.teks })) : [],
    koorTeks: kidungItem.koorTeks || null,
    bgAudio: normalizeBgAudio(kidungItem.bgAudio), // (20 Sep 2026) satu penormal bersama, lihat normalizeBgAudio() di bawah
    // BARU (13 Sep 2026, permintaan operator) -- "Koor di tengah" (lihat
    // catatan panjang di splitKidungIntoSlides()/js/kidung.js) ikut
    // disimpan supaya kidung yang ditambahkan ke Kumpulan Ayat tetap
    // membawa pilihan tata letak koornya saat ditayangkan lagi nanti.
    koorMid: !!kidungItem.koorMid,
    // BARU (4 Sep 2026) -- ikut disimpan supaya kidung yang ditambahkan ke
    // Kumpulan Ayat tetap membawa baris kecil "Pengarang Birama (N Bait)"
    // saat nanti ditayangkan lagi dari Kumpulan Ayat (lihat kidungSubLine()
    // di js/presentation-studio.js). Item Kumpulan Ayat LAMA (disimpan
    // sebelum kolom ini ada) otomatis jatuh ke "" / 0 -- baris kecilnya
    // sekadar tidak muncul, tidak ada error apa pun.
    pengarang: kidungItem.pengarang || "",
    birama: kidungItem.birama || "",
    jumlahBait: kidungItem.jumlahBait || 0,
  });
}

// `mediaItem`: hasil loadMediaItems() (js/collections.js) -- SATU baris
// Media Tersimpan (PDF/gambar yang sudah diunggah lewat tab File Studio
// Presentasi). `pageIndex`: halaman mana dari `mediaItem.images` yang
// mau disimpan sebagai item ini (0 = halaman pertama).
//
// BARU (27 Agu 2026) -- SEBELUM INI, "➕ Daftar" di tab File Studio Presentasi
// cuma menyimpan berkas ke "🖼️ Media Tersimpan" (perpustakaan pribadi,
// TERPISAH dari Kumpulan Ayat) -- tidak ada jalan sama sekali untuk
// memasukkan PDF/gambar ke dalam Kumpulan Ayat (daftar tayang berurutan
// di kolom kiri), padahal Kidung & Alkitab sudah bisa langsung lewat
// addKidungToCollection()/addVerseToCollection(). Fungsi ini menutup
// celah itu, dipanggil dari renderMediaList() (js/presentation-studio.js).
//
// SENGAJA cuma menyimpan REFERENSI (mediaItemId + pageIndex), BUKAN
// menyalin data gambarnya (data-URL) langsung ke dalam kumpulan --
// gambar hasil render PDF bisa besar (ratusan KB per halaman), kalau
// disalin ke SETIAP kumpulan yang memakainya, localStorage (tempat
// Kumpulan Ayat disimpan) bisa cepat penuh. Konsekuensinya: kalau
// mediaItemId aslinya dihapus dari Media Tersimpan, item ini akan
// tampil "media tidak ditemukan" saat ditayangkan (lihat sendGenericItemLive
// di js/presentation-studio.js) -- itu risiko yang disengaja diambil demi
// hemat ruang, sama seperti item "verse" yang juga cuma simpan verseId,
// bukan salinan teks ayatnya.
function addMediaToCollection(username, name, mediaItem, pageIndex) {
  if (!mediaItem || !mediaItem.id) return null;
  return addItemToCollection(username, name, {
    type: "media",
    mediaItemId: mediaItem.id,
    name: mediaItem.name || mediaItem.sourceFileName || "Berkas",
    pageIndex: pageIndex || 0,
    pageCount: (mediaItem.images || []).length || 1,
    // BARU (Tahap 5 peta jalan Drive, ROADMAP-drive-sync.md) -- kalau
    // berkas ASLI item ini pernah disinkron ke Drive (Tahap 3, lihat
    // `driveFileId` di catatan bentuk item Media Tersimpan di atas),
    // id-nya ikut disimpan di sini juga (dikirim ke server lewat
    // ItemsJson saat pushCollection). SATU-SATUNYA gunanya: kalau
    // kumpulan ini nanti di-🔗Bagikan ke akun lain, shareCollectionToUser_()
    // di apps-script/Code.gs bisa MENYALIN berkas Drive-nya (makeCopy())
    // ke akun penerima, supaya file media ikut terbagikan, bukan cuma
    // teks referensinya. null kalau item ini belum pernah disinkron ke
    // Drive -- tetap dibagikan seperti biasa, cuma tanpa berkas medianya.
    driveFileId: mediaItem.driveFileId || null,
    // book261 -- item Media Tersimpan bertipe YOUTUBE: simpan juga alamat embed videonya DI DALAM item kumpulan. Dulu cuma nomor referensi
    // (mediaItemId) ke Media Tersimpan PENGIRIM; setelah 🔗Bagikan, penerima tidak punya nomor itu -> video tidak bisa tayang. Kini item membawa videonya sendiri.
    mediaType: mediaItem.type === "youtube" ? "youtube" : undefined,
    ytEmbeds: (mediaItem.type === "youtube" && Array.isArray(mediaItem.images) && mediaItem.images.length) ? mediaItem.images.slice() : undefined,
  });
}

// book261 -- SEBELUM dibagikan: isi alamat video YouTube ke item "media" lama yang belum membawanya (kumpulan yang dibuat sebelum perbaikan ini),
// simpan, dan kirim ke server (server membagikan salinan dari data di server). Mengembalikan jumlah item yang diperbarui.
async function embedYoutubeInCollectionItems_(username, id) {
  const cols = loadCollections(username); const col = cols[id];
  if (!col || !Array.isArray(col.items)) return 0;
  const need = col.items.filter((it) => it && it.type === "media" && it.mediaItemId && !it.ytEmbeds);
  if (!need.length || typeof loadMediaItems !== "function") return 0;
  let lib = []; try { lib = await loadMediaItems(username); } catch (e) { return 0; }
  let n = 0;
  need.forEach((it) => {
    const m = lib.find((x) => x.id === it.mediaItemId);
    if (m && m.type === "youtube" && Array.isArray(m.images) && m.images.length) { it.mediaType = "youtube"; it.ytEmbeds = m.images.slice(); n++; }
  });
  if (n) {
    saveCollections(username, cols);
    try { await Sync.pushCollection(username, id, cols[id]); } catch (e) { /* server tetap dibagikan dengan data terakhir yang ada */ }
  }
  return n;
}

// Hapus/pindah item berdasarkan INDEX di array items (bukan verseId --
// item teks/pengumuman/kidung tidak punya id unik alami). Dipakai oleh
// panel Kumpulan Ayat generik di js/app.js.
// BARU (18 Sep 2026, permintaan operator "kidung typo/kedobelan, mau
// dibenerin langsung dari app tanpa balik ke Sheet") -- ubah TEKS
// bait/koor 1 item kidung yang SUDAH tersimpan di Kumpulan Ayat (index
// sama seperti removeItemFromCollection/moveItemInCollection di bawah).
// SENGAJA cuma menyentuh SALINAN di kumpulan ini saja -- data ASLI di
// Sheet Kidung (js/kidung.js) TIDAK ikut berubah (app masih read-only
// terhadap Sheet itu, lihat catatan panjang di kidung.js), jadi kidung
// yang SAMA di kumpulan lain atau di menu 🎵 Kidung biasa TIDAK ikut
// berubah -- cocok untuk perbaikan cepat 1 acara ini saja; kalau
// typo-nya memang salah di sumbernya, tetap perlu dibenarkan juga di
// Sheet supaya tidak muncul lagi lain kali.
function updateKidungItemTextInCollection(username, id, index, updates) {
  const collections = loadCollections(username);
  const col = collections[id];
  if (!col || !col.items[index] || col.items[index].type !== "kidung") return false;
  const it = col.items[index];
  if (Array.isArray(updates && updates.bait)) it.bait = updates.bait.map((b) => ({ noBait: b.noBait, teks: b.teks }));
  if (updates && typeof updates.koorTeks !== "undefined") it.koorTeks = updates.koorTeks;
  _migrateCollection(col);
  col.updatedAt = new Date().toISOString();
  saveCollections(username, collections);
  _pushCollectionRemote(username, id, col);
  return true;
}

// BARU (18 Sep 2026, permintaan operator "kidung yang sudah punya mp3,
// ATAUPUN file PDF/gambar, minta bisa dilampiri lagu latar (mp3
// unggahan/link Drive, mp4 Drive, atau YouTube) + checklist otomatis
// mainkan begitu slide ini masuk lewat panah/stylus") -- SEBELUM ini,
// `bgAudio` cuma bisa dilampirkan ke item "kidung" lewat
// addKidungToCollection() (lihat di atas). Fungsi ini menggeneralkan
// hal itu supaya berlaku untuk ITEM APA SAJA di Kumpulan Ayat (verse/
// text/media/dst -- termasuk halaman PDF/gambar hasil unggahan File),
// dipakai tombol baru "🎧 Audio Latar" per baris di
// js/presentation-studio.js renderCollectionList(). `bgAudio` yang
// dikirim: null (hapus lampiran) ATAU { kind:"mp3"|"mp4"|"yt", url,
// label, autoplay }. `autoplay: true` itulah "checklist"-nya -- kalau
// dicentang, playlistGoTo()/sendGenericItemLive() (js/
// presentation-studio.js) otomatis memutar audio ini SETIAP kali item
// ini masuk jadi slide aktif (panah kiri/kanan, PageUp/PageDown, atau
// stylus/clicker presentasi yang meniru tombol itu) -- TIDAK perlu
// operator menekan ▶ Play manual lagi. Kind "mp4" numpang jalur audio
// SAMA PERSIS dengan "mp3" (elemen <audio> tersembunyi di present.html,
// lihat controlSharedBgAudio_() js/presentation-studio.js) -- video-nya
// sendiri TIDAK ditampilkan, cuma suaranya yang jalan sebagai latar,
// sama seperti mp3.
// DIUBAH (18 Sep 2026 v6, permintaan operator "YouTube latar per-slide,
// klik panah ke 2 baru mulai, lanjutkan ke slide berikut") -- 3 field
// baru (SEMUA opsional, cuma dipakai kalau kind==="yt", lihat
// openBgAudioDialog_() js/presentation-studio.js): `armStart` (perlu 1x
// klik panah lagi baru mulai, TIDAK otomatis), `continuePrev` (jangan
// mulai/hentikan apa pun -- biarkan audio dari slide sebelumnya terus
// main), `loopFile` (loop video ini terus-menerus alih-alih berhenti
// sesudah 1x). Item LAMA (disimpan sebelum field ini ada) otomatis jatuh
// ke false utk semuanya -- perilaku LAMA sama persis, tidak ada yang
// berubah. `continuePrev` SATU-SATUNYA alasan item ini boleh disimpan
// TANPA `url` sendiri (marker "lanjutkan" murni) -- makanya syaratnya
// `bgAudio.url || bgAudio.continuePrev`, bukan cuma `.url` seperti dulu.
// BARU (19 Sep 2026, permintaan operator "link SoundCloud latar belakang") --
// `kind` sekarang boleh "sc" (SoundCloud), diperlakukan seperti "yt": ikut
// pengaturan armStart/continuePrev/loopFile & alur "klik panah SEKALI LAGI
// baru mulai" (lihat handleBgForActiveItem_() js/presentation-studio.js).
// ------------------------------------------------------------
// BARU (20 Sep 2026, tahap 1-4 "Sumber audio") -- SATU penormal `bgAudio`
// untuk semua jalur simpan (dulu 2 salinan kembar). Bentuk yang disimpan:
//   { kind: "mp3"|"mp4"|"yt"|"sc"|"midi",
//     url, label,                          // url "upload:<id>" = berkas di pustaka audio perangkat (tahap 3)
//     source: "link"|"kidung"|"upload",    // asal pilihan (info/UI saja; default "link")
//     mediaId,                             // id berkas upload (kosong kalau bukan upload)
//     managed,                             // true = ikut aturan baru (lagu sama tidak putus, fade-out, lanjutkan)
//     autoplay, armStart, continuePrev,    // kapan mulai
//     loopFile, loopAll, extraUrls }       // ulang
// Mengembalikan null kalau tidak ada url DAN bukan "Lanjutkan".
// Data LAMA (tanpa source/mediaId/managed) tetap terbaca persis seperti dulu.
// ------------------------------------------------------------
function normalizeBgAudio(bg) {
  if (!bg || !(bg.url || bg.continuePrev)) return null;
  const k = bg.kind;
  const kind = k === "yt" ? "yt" : (k === "sc" ? "sc" : (k === "midi" ? "midi" : (k === "mp4" ? "mp4" : "mp3")));
  const source = bg.source === "kidung" || bg.source === "upload" ? bg.source : "link";
  return {
    kind,
    url: String(bg.url || ""), label: bg.label || "", autoplay: !!bg.autoplay,
    armStart: !!bg.armStart, continuePrev: !!bg.continuePrev, loopFile: !!bg.loopFile,
    loopAll: !!bg.loopAll, extraUrls: Array.isArray(bg.extraUrls) ? bg.extraUrls.map(String) : [],
    source, mediaId: bg.mediaId ? String(bg.mediaId) : "", managed: bg.managed === true,
  };
}

function updateItemBgAudioInCollection(username, id, index, bgAudio) {
  const collections = loadCollections(username);
  const col = collections[id];
  if (!col || !col.items[index]) return false;
  col.items[index].bgAudio = normalizeBgAudio(bgAudio);
  col.updatedAt = new Date().toISOString();
  saveCollections(username, collections);
  _pushCollectionRemote(username, id, col);
  return true;
}

// BARU (20 Sep 2026, tahap 2 & 5) -- simpan audio latar BANYAK item sekaligus
// dalam SATU kali tulis + SATU kali dorong ke awan (bukan N kali). `changes` =
// [{ index, bgAudio }] (bgAudio null = lepas). Mengembalikan jumlah item yang diubah.
function updateItemsBgAudioInCollection(username, id, changes) {
  const collections = loadCollections(username);
  const col = collections[id];
  if (!col || !Array.isArray(changes)) return 0;
  let n = 0;
  changes.forEach((c) => {
    if (c && Number.isInteger(c.index) && col.items[c.index]) {
      col.items[c.index].bgAudio = normalizeBgAudio(c.bgAudio);
      n++;
    }
  });
  if (!n) return 0;
  col.updatedAt = new Date().toISOString();
  saveCollections(username, collections);
  _pushCollectionRemote(username, id, col);
  return n;
}

function removeItemFromCollection(username, id, index) {
  const collections = loadCollections(username);
  const col = collections[id];
  if (!col || !col.items[index]) return false;
  col.items.splice(index, 1);
  _migrateCollection(col);
  col.updatedAt = new Date().toISOString();
  saveCollections(username, collections);
  _pushCollectionRemote(username, id, col);
  return true;
}

// BARU (17 Okt 2026, book173, permintaan operator) -- hapus SEKUMPULAN ayat dalam 1 kitab+pasal sekaligus
// (mis. salah memasukkan "Matius 3" 1 ayat/slide: dulu harus hapus 17 kali satu-satu). Mengembalikan jumlah item yang terhapus.
function removeVerseChapterGroupFromCollection(username, id, bookNumber, chapter) {
  const collections = loadCollections(username);
  const col = collections[id];
  if (!col) return 0;
  const before = col.items.length;
  col.items = col.items.filter((it) => {
    if (!it || it.type !== "verse") return true;
    const v = (typeof verseById !== "undefined" && it.verseId) ? verseById[it.verseId] : null;
    return !(v && v.bookNumber === bookNumber && v.chapter === chapter);
  });
  const n = before - col.items.length;
  if (!n) return 0;
  _migrateCollection(col);
  col.updatedAt = new Date().toISOString();
  saveCollections(username, collections);
  _pushCollectionRemote(username, id, col);
  return n;
}

// BARU (17 Okt 2026, book173) -- ubah judul/isi item "announcement" yang sudah ada di Kumpulan Ayat (salah ketik).
function updateAnnouncementInCollection(username, id, index, text, title) {
  const collections = loadCollections(username);
  const col = collections[id];
  const it = col && col.items[index];
  if (!it || it.type !== "announcement") return false;
  it.text = String(text || "").trim();
  it.title = String(title || "").trim();
  col.updatedAt = new Date().toISOString();
  saveCollections(username, collections);
  _pushCollectionRemote(username, id, col);
  return true;
}

// ======================================================================
// BARU (23 Nov 2026, permintaan operator) -- ⭐ FAVORIT & 🔗 TAUTAN antar slide di Kumpulan Ayat,
// supaya 1 orang bisa menjalankan ibadah dari 1 layar (Layar 2 / present.html atau Mode Layar
// Penuh) cukup dengan mengetuk tombol di layar: mis. slide Home punya tombol "Kidung" & "Pengumuman",
// slide kidung punya tombol "Kembali ke Home".
//   it.favName   = nama favorit slide ini (unik di 1 kumpulan), mis. "Home"
//   it.links     = [{ label, to }]  -- tombol yang tampil di layar saat slide ini tayang;
//                  `to` = favName slide tujuan (nama, BUKAN nomor urut, supaya tetap benar
//                  walau item dipindah-pindah)
//   col.favBar   = true -> SEMUA favorit tampil sebagai tombol di semua slide kumpulan ini
// ======================================================================
function _favKey(s) { return String(s == null ? "" : s).trim().toLowerCase(); }

// book221 -- BATAS & KATEGORI FAVORIT.
//   FAV_MAX = jumlah favorit maksimal per kumpulan (30). Pintasan keyboard ke-1..30 mengikuti URUTAN nomor slide (lihat
//   js/presentation-studio.js, cari "book221"). Mengganti batas: ubah angka ini (pintasan di js/presentation-studio.js
//   sudah disiapkan sampai 30; di atas itu tinggal pakai Ctrl+Alt+F = cari nama/nomor urut).
//   favCategoryOf() = sub-kategori favorit (dipakai tab kategori di bilah atas Studio & panel favorit Layar 2).
//   Otomatis dari jenis item; bisa ditimpa per item lewat it.favCat (dialog ⭐ Favorit -> "Kategori").
const FAV_MAX = 30;
const FAV_CATS = ["Kidung", "Alkitab", "Pengumuman", "Berkas", "Video", "Musik", "Teks", "Lainnya"];
// book222 -- WARNA per kategori favorit (dipakai chip & tab di Studio; present.html punya salinan sendiri, nilai HUE-nya sama).
//   [hue, faktor kejenuhan] -- kategori buatan sendiri (favCat) otomatis dapat warna dari nama.
const FAV_CAT_HUES = { Kidung: [220, 1], Alkitab: [130, 1], Pengumuman: [28, 1], Berkas: [270, 1], Video: [0, 1], Musik: [180, 1], Teks: [35, 0.22], Lainnya: [48, 0.9] };
function favCatColors(cat) {
  const e = FAV_CAT_HUES[cat];
  let h, k;
  if (e) { h = e[0]; k = e[1]; } else { let x = 0; for (const ch of String(cat || "")) x = (x * 31 + ch.charCodeAt(0)) % 360; h = x; k = 1; }
  const sat = (v) => Math.round(v * k);
  return { bd: "hsl(" + h + " " + sat(55) + "% 46%)", bg: "hsl(" + h + " " + sat(80) + "% 93%)", fg: "hsl(" + h + " " + sat(60) + "% 22%)", badge: "hsl(" + h + " " + sat(55) + "% 40%)" };
}
function favCategoryOf(it) {
  if (!it) return "Lainnya";
  const c = String(it.favCat == null ? "" : it.favCat).trim();
  if (c) return c.slice(0, 20);
  switch (it.type) {
    case "kidung": return "Kidung";
    case "verse": return "Alkitab";
    case "announcement": return "Pengumuman";
    case "image": case "media": case "canva": case "map": return "Berkas";
    case "youtube_link": case "localvideo": return "Video";
    case "soundcloud": return "Musik";
    case "text": return "Teks";
    default: return "Lainnya";
  }
}

function findFavIndex(items, name) {
  const k = _favKey(name);
  if (!k || !Array.isArray(items)) return -1;
  for (let i = 0; i < items.length; i++) if (items[i] && _favKey(items[i].favName) === k) return i;
  return -1;
}

// Tombol yang harus tampil saat items[idx] tayang -> [{ label, name, index }]
function resolveItemLinks(items, idx, favBar) {
  const out = [];
  if (!Array.isArray(items) || !items[idx]) return out;
  const seen = new Set();
  (items[idx].links || []).forEach((l) => {
    const ti = findFavIndex(items, l && l.to);
    if (ti < 0 || ti === idx || seen.has(ti)) return;
    seen.add(ti);
    out.push({ label: String((l.label || items[ti].favName) || "").trim(), name: items[ti].favName, index: ti, no: ti + 1 });
  });
  if (favBar) {
    // BARU (27 Nov 2026) -- bilah favorit di Layar 2 kini memuat SEMUA favorit (termasuk slide yang sedang tayang,
    // ditandai cur:true), berurutan sesuai nomor slide di Kumpulan Ayat, dan tiap tombol membawa nomor slidenya (no).
    out.length = 0; seen.clear(); // bilah favorit memakai NAMA favorit (bukan label tombol tautan khusus)
    let ord = 0; // book221: nomor URUT favorit (1..30) = urutan nomor slide; dipakai pintasan Ctrl+Alt+angka
    items.forEach((x, i) => {
      if (!x || !x.favName || seen.has(i)) return;
      seen.add(i);
      ord++;
      out.push({ label: x.favName, name: x.favName, index: i, no: i + 1, cur: i === idx, cat: favCategoryOf(x), ord });
    });
    out.sort((a, b) => a.index - b.index);
  }
  return out;
}

// 27 Nov 2026 -- parameter `move`: kalau nama sudah dipakai slide lain, TANPA move -> {ok:false, conflict:true, otherIndex}
// (UI lalu bertanya "pindahkan ke slide ini?"); DENGAN move=true -> nama dilepas dari slide lama & dipasang di slide ini.
// Tautan (it.links) memakai NAMA, jadi otomatis ikut menuju slide baru.
function setItemFavName(username, id, index, name, move) {
  const collections = loadCollections(username);
  const col = collections[id];
  const it = col && col.items[index];
  if (!it) return { ok: false, error: "Item tidak ditemukan." };
  const nm = String(name == null ? "" : name).replace(/\s+/g, " ").trim().slice(0, 40);
  if (nm && !it.favName) { // book221: tambah favorit BARU -> cek batas maksimal (mengganti nama / memindahkan tidak menambah jumlah)
    const other0 = findFavIndex(col.items, nm);
    const count = col.items.filter((x) => x && x.favName).length;
    if (other0 < 0 && count >= FAV_MAX) return { ok: false, max: true, error: "Favorit di kumpulan ini sudah " + count + " (maksimal " + FAV_MAX + "). Hapus satu favorit dulu, atau pindahkan nama favorit yang sudah ada ke slide ini." };
  }
  if (nm) {
    const other = findFavIndex(col.items, nm);
    if (other >= 0 && other !== index) {
      if (!move) return { ok: false, conflict: true, otherIndex: other, error: "Nama favorit \"" + nm + "\" sudah dipakai item no. " + (other + 1) + ". Pakai nama lain." };
      delete col.items[other].favName;
    }
    it.favName = nm;
  } else {
    delete it.favName;
  }
  col.updatedAt = new Date().toISOString();
  saveCollections(username, collections);
  _pushCollectionRemote(username, id, col);
  return { ok: true, name: nm };
}

// book221 -- kategori favorit manual per item ("" = otomatis dari jenis item).
function setItemFavCat(username, id, index, cat) {
  const collections = loadCollections(username);
  const col = collections[id];
  const it = col && col.items[index];
  if (!it) return false;
  const c = String(cat == null ? "" : cat).replace(/\s+/g, " ").trim().slice(0, 20);
  if (c) it.favCat = c; else delete it.favCat;
  col.updatedAt = new Date().toISOString();
  saveCollections(username, collections);
  _pushCollectionRemote(username, id, col);
  return true;
}

// BARU (27 Nov 2026) -- saklar "📺 Tampil di Layar 2" di bilah favorit atas panel Kumpulan Ayat.
function setCollectionFavHide(username, id, hide) {
  const collections = loadCollections(username);
  const col = collections[id];
  if (!col) return false;
  if (hide) { col.favHide = true; delete col.favBar; } else { delete col.favHide; col.favBar = true; }
  col.updatedAt = new Date().toISOString();
  saveCollections(username, collections);
  _pushCollectionRemote(username, id, col);
  return true;
}

function setItemLinks(username, id, index, links, favBar) {
  const collections = loadCollections(username);
  const col = collections[id];
  const it = col && col.items[index];
  if (!it) return false;
  const clean = [];
  (Array.isArray(links) ? links : []).forEach((l) => {
    const to = String(l && l.to != null ? l.to : "").replace(/\s+/g, " ").trim().slice(0, 40);
    if (!to) return;
    clean.push({ label: String(l.label || "").replace(/\s+/g, " ").trim().slice(0, 40), to });
  });
  if (clean.length) it.links = clean.slice(0, 12); else delete it.links;
  // 27 Nov 2026 -- bilah favorit kini MENYALA otomatis; yang disimpan adalah pilihan "sembunyikan" (col.favHide).
  if (favBar !== undefined && favBar !== null) { if (favBar) { col.favBar = true; delete col.favHide; } else { delete col.favBar; col.favHide = true; } }
  col.updatedAt = new Date().toISOString();
  saveCollections(username, collections);
  _pushCollectionRemote(username, id, col);
  return true;
}

// BARU (22 Nov 2026, permintaan operator "edit langsung di Kumpulan Ayat, jangan harus ubah di luar
// dulu lalu tambah lalu pindah lalu hapus yang lama") -- ubah teks bait/koor item "kidung" yang SUDAH
// ada di Kumpulan Ayat. Item kidung menyimpan SNAPSHOT teks (bait[] + koorTeks), jadi cukup menimpa
// snapshot itu; posisi item, audio latar, dsb. tidak berubah. baitTexts = array teks baru, urutannya
// sama dengan it.bait. koorTeks null = tidak diubah.
function updateKidungItemInCollection(username, id, index, baitTexts, koorTeks) {
  const collections = loadCollections(username);
  const col = collections[id];
  const it = col && col.items[index];
  if (!it || it.type !== "kidung") return false;
  if (Array.isArray(it.bait) && Array.isArray(baitTexts)) {
    it.bait.forEach((b, k) => { if (typeof baitTexts[k] === "string") b.teks = baitTexts[k].replace(/\r\n?/g, "\n").trim(); });
  }
  if (koorTeks !== null && koorTeks !== undefined && it.koorTeks) it.koorTeks = String(koorTeks).replace(/\r\n?/g, "\n").trim();
  col.updatedAt = new Date().toISOString();
  saveCollections(username, collections);
  _pushCollectionRemote(username, id, col);
  return true;
}

// BARU (22 Nov 2026) -- ubah teks tayang item "verse" di Kumpulan Ayat TANPA mengubah Alkitab-nya
// (hanya item ini). textOverride = teks yang ditayangkan; textOverrideSrc = bentuk suntingan (boleh
// memuat tanda [[1a]]) supaya dialog bisa dibuka lagi. display === null -> kembali ke teks asli Alkitab.
function updateVerseTextInCollection(username, id, index, display, src) {
  const collections = loadCollections(username);
  const col = collections[id];
  const it = col && col.items[index];
  if (!it || it.type !== "verse") return false;
  if (display === null || display === undefined) {
    delete it.textOverride;
    delete it.textOverrideSrc;
  } else {
    it.textOverride = String(display).replace(/\r\n?/g, "\n").trim();
    it.textOverrideSrc = String(src == null ? display : src).replace(/\r\n?/g, "\n").trim();
  }
  col.updatedAt = new Date().toISOString();
  saveCollections(username, collections);
  _pushCollectionRemote(username, id, col);
  return true;
}

// BARU (4 Sep 2026, permintaan operator) -- kidung yang ditambahkan lewat
// "➕ Semua" (addAllBtn, lihat wireKidungTab() di js/presentation-studio.js)
// tersimpan sebagai BANYAK item TERPISAH di kumpulan (1 item per bait/
// slide -- supaya bisa ditayangkan & dilangkahi 1 bait per 1 bait lewat
// panah/clicker, sama seperti ayat Alkitab biasa, lihat renderSlides() &
// sendGenericItemLive() di js/presentation-studio.js). Konsekuensinya:
// menghapus 1 kidung yang isinya mis. 10 bait berarti menekan "Hapus" 10
// KALI SATU PER SATU (laporan operator: "sampai pusing, terlalu banyak").
// Fungsi ini menghapus SEMUA item kidung yang buku & nomornya SAMA dalam
// 1 kumpulan sekaligus lewat SATU panggilan -- dipakai tombol baru
// "🗑️ Hapus Semua Bait Kidung Ini" (lihat js/presentation-studio.js
// renderCollectionList() & js/app.js buildCollectionItemRow()).
// Mengembalikan JUMLAH item yang terhapus (0 kalau tidak ada yang cocok /
// kumpulan tidak ditemukan) -- dipakai pemanggil utk pesan konfirmasi.
function removeKidungGroupFromCollection(username, id, buku, kidungNo) {
  const collections = loadCollections(username);
  const col = collections[id];
  if (!col || !Array.isArray(col.items)) return 0;
  const before = col.items.length;
  col.items = col.items.filter((it) => !(it && it.type === "kidung" && it.buku === buku && String(it.kidungNo) === String(kidungNo)));
  const removed = before - col.items.length;
  if (removed > 0) {
    _migrateCollection(col);
    col.updatedAt = new Date().toISOString();
    saveCollections(username, collections);
    _pushCollectionRemote(username, id, col);
  }
  return removed;
}

// BARU (12 Sep 2026, permintaan operator "hapus langsung seluruh isi
// PDF dari Kumpulan Ayat, dulu bisa sekarang tidak") -- item "media"
// (PDF/gambar) yang ditambahkan lewat "➕ Semua Halaman" (lihat catatan
// panjang di addMediaToCollection() di atas) tersimpan sebagai BANYAK
// item TERPISAH (1 per halaman) -- PERSIS seperti kidung "➕ Semua" di
// atas, sehingga menghapus SATU berkas PDF banyak-halaman berarti
// menekan "Hapus Item Ini" berkali-kali satu per satu (utk PDF 26
// halaman, 26 kali). Fungsi ini (meniru removeKidungGroupFromCollection()
// tepat di atas) menghapus SEMUA item media yang mediaItemId-nya SAMA
// dalam 1 kumpulan sekaligus lewat SATU panggilan -- dipakai tombol
// "🗑️ Hapus Semua Halaman Berkas Ini" (lihat js/presentation-studio.js
// renderCollectionList() & js/app.js buildCollectionItemRow()).
// Mengembalikan JUMLAH item yang terhapus (0 kalau tidak ada yang cocok /
// kumpulan tidak ditemukan) -- dipakai pemanggil utk pesan konfirmasi.
function removeMediaGroupFromCollection(username, id, mediaItemId) {
  const collections = loadCollections(username);
  const col = collections[id];
  if (!col || !Array.isArray(col.items)) return 0;
  const before = col.items.length;
  col.items = col.items.filter((it) => !(it && it.type === "media" && it.mediaItemId === mediaItemId));
  const removed = before - col.items.length;
  if (removed > 0) {
    _migrateCollection(col);
    col.updatedAt = new Date().toISOString();
    saveCollections(username, collections);
    _pushCollectionRemote(username, id, col);
  }
  return removed;
}

function moveItemInCollection(username, id, index, direction) {
  const collections = loadCollections(username);
  const col = collections[id];
  if (!col || !col.items[index]) return false;
  const newIndex = index + direction;
  if (newIndex < 0 || newIndex >= col.items.length) return false;
  const tmp = col.items[index];
  col.items[index] = col.items[newIndex];
  col.items[newIndex] = tmp;
  _migrateCollection(col);
  col.updatedAt = new Date().toISOString();
  saveCollections(username, collections);
  _pushCollectionRemote(username, id, col);
  return true;
}

// BARU -- pindah LANGSUNG ke posisi mana pun (bukan cuma naik/turun 1
// langkah lewat moveItemInCollection() di atas) -- dipakai tombol
// "⏮️ Awal" / "⏭️ Akhir" & kotak "Pindah ke urutan #..." di panel
// Kumpulan Ayat (js/app.js: buildCollectionItemRow()) MAUPUN kontrol
// urutan ringkas di Studio Presentasi (js/presentation-studio.js) --
// supaya menaruh 1 item ke awal/tengah/akhir daftar yang panjang tidak
// perlu klik ⬆️/⬇️ berkali-kali satu per satu.
function moveItemToPosition(username, id, index, newIndex) {
  const collections = loadCollections(username);
  const col = collections[id];
  if (!col || !col.items[index]) return false;
  const max = col.items.length - 1;
  const clamped = Math.max(0, Math.min(Number(newIndex) || 0, max));
  if (clamped === index) return false;
  const [moved] = col.items.splice(index, 1);
  col.items.splice(clamped, 0, moved);
  _migrateCollection(col);
  col.updatedAt = new Date().toISOString();
  saveCollections(username, collections);
  _pushCollectionRemote(username, id, col);
  return true;
}
// BARU (book198, permintaan operator) -- DUPLIKAT persis item di index, disisipkan TEPAT SESUDAHNYA. Mengembalikan index item baru (index + 1)
// atau -1 kalau gagal. Salinannya dalam (JSON) -- mengubah salah satunya tidak memengaruhi yang lain.
function duplicateItemInCollection(username, id, index) {
  const collections = loadCollections(username);
  const col = collections[id];
  if (!col || !col.items[index]) return -1;
  const copy = JSON.parse(JSON.stringify(col.items[index]));
  if (copy.addedAt) copy.addedAt = new Date().toISOString();
  delete copy.favName; // nama favorit harus unik -- salinan tidak ikut mewarisinya
  col.items.splice(index + 1, 0, copy);
  _migrateCollection(col);
  col.updatedAt = new Date().toISOString();
  saveCollections(username, collections);
  _pushCollectionRemote(username, id, col);
  return index + 1;
}
// book222 (permintaan operator) -- PINDAHKAN BANYAK ITEM SEKALIGUS: mis. pilih 12 nomor berurutan lalu pindahkan ke SEBELUM no. 6.
//   indices  = indeks 0-based item yang dipilih (urutan dalam kumpulan dipertahankan, tidak harus berurutan/berdekatan)
//   beforeNo = nomor (1-based) tujuan: blok ditaruh TEPAT SEBELUM item bernomor ini (nomor sebelum perpindahan);
//              total+1 (atau lebih) = paling akhir. Kalau nomor tujuan sendiri ikut terpilih, blok jatuh sebelum item
//              TERPILIH itu juga (hasilnya sama dengan menaruh di tempat itu).
//   Mengembalikan { ok, count, newStart } (newStart = indeks 0-based item pertama setelah dipindah) atau { ok:false, error, noop? }.
function moveItemsToPosition(username, id, indices, beforeNo) {
  const collections = loadCollections(username);
  const col = collections[id];
  if (!col || !Array.isArray(col.items)) return { ok: false, error: "Kumpulan tidak ditemukan." };
  const total = col.items.length;
  const idx = Array.from(new Set((indices || []).map(Number).filter((n) => Number.isInteger(n) && n >= 0 && n < total))).sort((a, b) => a - b);
  if (!idx.length) return { ok: false, error: "Belum ada item yang dipilih." };
  let target = Math.floor(Number(beforeNo));
  if (!(target >= 1)) return { ok: false, error: "Nomor tujuan tidak valid (isi 1 sampai " + (total + 1) + ")." };
  if (target > total + 1) target = total + 1;
  const t0 = target - 1; // indeks item yang akan berada SESUDAH blok (total = paling akhir)
  const selBefore = idx.filter((i) => i < t0).length;
  const insertAt = t0 - selBefore;
  const set = new Set(idx);
  const moved = idx.map((i) => col.items[i]);
  const rest = col.items.filter((_, i) => !set.has(i));
  rest.splice(insertAt, 0, ...moved);
  if (rest.every((x, i) => x === col.items[i])) return { ok: false, noop: true, error: "Urutan tidak berubah (item terpilih sudah berada di posisi itu)." };
  col.items = rest;
  _migrateCollection(col);
  col.updatedAt = new Date().toISOString();
  saveCollections(username, collections);
  _pushCollectionRemote(username, id, col);
  return { ok: true, count: moved.length, newStart: insertAt };
}
function moveItemToStart(username, id, index) {
  return moveItemToPosition(username, id, index, 0);
}
function moveItemToEnd(username, id, index) {
  const collections = loadCollections(username);
  const col = collections[id];
  if (!col || !col.items[index]) return false;
  return moveItemToPosition(username, id, index, col.items.length - 1);
}

// ---- Kompatibilitas lama (dipakai js/app.js versi sebelumnya) --------
// Sekarang tinggal pembungkus tipis di atas item bertipe "verse", dicari
// lewat verseId (dipertahankan kalau ada kode lain yang masih memanggil
// dengan cara lama).
function removeVerseFromCollection(username, id, verseId) {
  const collections = loadCollections(username);
  const col = collections[id];
  if (!col) return false;
  const index = col.items.findIndex((it) => it.type === "verse" && it.verseId === verseId);
  if (index === -1) return false;
  return removeItemFromCollection(username, id, index);
}

function moveVerseInCollection(username, id, verseId, direction) {
  const collections = loadCollections(username);
  const col = collections[id];
  if (!col) return false;
  const index = col.items.findIndex((it) => it.type === "verse" && it.verseId === verseId);
  if (index === -1) return false;
  return moveItemInCollection(username, id, index, direction);
}

function renameCollection(username, id, newName) {
  const trimmed = (newName || "").trim();
  if (!trimmed) return false;
  const collections = loadCollections(username);
  const col = collections[id];
  if (!col) return false;
  col.name = trimmed;
  col.updatedAt = new Date().toISOString();
  saveCollections(username, collections);
  _pushCollectionRemote(username, id, col);
  return true;
}

function deleteCollection(username, id) {
  const collections = loadCollections(username);
  if (!collections[id]) return false;
  delete collections[id];
  saveCollections(username, collections);
  if (typeof Sync !== "undefined") Sync.deleteCollectionRemote(username, id);
  return true;
}

// Teks siap-salin (📋 di panel Kumpulan Ayat) -- urut 1..N sesuai urutan
// kumpulan, SEMUA jenis item (bukan cuma ayat).
function buildCollectionShareText(col) {
  if (!col || !col.items || !col.items.length) return "";
  const lines = [];
  col.items.forEach((it, i) => {
    if (it.type === "verse") {
      const v = typeof verseById !== "undefined" ? verseById[it.verseId] : null;
      if (!v) return; // ayat tidak ada di bahasa saat ini -- dilewati, bukan gagal semua
      lines.push(`${i + 1}. ${v.bookName} ${v.chapter}:${v.verse}\n${v.text}`);
    } else if (it.type === "text") {
      lines.push(`${i + 1}. ${it.text}`);
    } else if (it.type === "announcement") {
      lines.push(`${i + 1}. 📢 ${it.title ? it.title + " — " : ""}${it.text}`);
    } else if (it.type === "kidung") {
      lines.push(`${i + 1}. 🎵 Kidung No. ${it.kidungNo}${it.title ? " — " + it.title : ""}`);
    } else if (it.type === "youtube_link") {
      lines.push(`${i + 1}. ▶️ YouTube${it.title ? " — " + it.title : ""}${it.sourceUrl ? "\n" + it.sourceUrl : ""}`);
    } else if (it.type === "canva") {
      lines.push(`${i + 1}. 🖼️ Canva${it.title ? " — " + it.title : ""}`);
    } else if (it.type === "soundcloud") {
      lines.push(`${i + 1}. 🎧 SoundCloud${it.title ? " — " + it.title : ""}${it.trackUrl ? "\n" + it.trackUrl : ""}`);
    } else if (it.type === "modescreen") {
      const meta = (typeof window !== "undefined" && window.MODE_SCREEN_KIND_META && window.MODE_SCREEN_KIND_META[it.kind]) || { icon: "🖥️", label: "Welcome" };
      lines.push(`${i + 1}. ${meta.icon} ${meta.label} — ${it.title || ""}${it.subtitle ? "\n" + it.subtitle : ""}`);
    } else if (it.type === "map") {
      lines.push(`${i + 1}. 🗺️ Peta${it.mapName ? " — " + it.mapName : ""}`);
    }
  });
  return lines.join("\n\n");
}

// ------------------------------------------------------------
// 🔗 BAGIKAN KUMPULAN KE PENGGUNA LAIN -- operator mengetik username
// tujuan, tekan "Bagikan" (js/app.js: handleShareCollection() / tab
// Kumpulan Ayat Studio: js/presentation-studio.js), kirim ke
// Sync.shareCollection() -> shareCollectionToUser_() di
// apps-script/Code.gs, yang MENYALIN (bukan memindah) semua item
// kumpulan itu jadi kumpulan baru milik akun tujuan. Ikut menyertakan
// TEMA Layar Proyeksi yang sedang dipakai pengirim SAAT INI (dibaca
// langsung dari localStorage, kuncinya harus SAMA PERSIS dengan
// THEME_KEY di js/presentation-studio.js -- disalin literalnya di sini
// supaya file ini tetap berdiri sendiri tanpa perlu presentation-
// studio.js dimuat) -- penerima TIDAK otomatis memakainya, cuma
// tersimpan sebagai info yang bisa mereka terapkan sendiri kalau mau.
// ------------------------------------------------------------
const STUDIO_THEME_KEY_FOR_SHARE_ = "bible_app_studio_theme_v1";

// book177 -- PEMILIH PENERIMA: daftar nama user (dari daftar pengguna yang sudah ada di perangkat) + kotak cari.
// Klik satu nama -> konfirmasi singkat -> langsung terkirim. Tidak perlu mengetik username (anti salah ketik).
// onPick(usernameTujuan) dipanggil setelah dikonfirmasi. Kalau daftar pengguna kosong, tersedia kotak ketik manual.
async function openShareTargetPicker_(colName, selfUsername, onPick) {
  if (typeof showSimpleDialog !== "function") {
    const t = prompt("Username tujuan:");
    if (t && t.trim()) onPick(t.trim());
    return;
  }
  let users = [];
  try { users = (typeof LocalDB !== "undefined" && LocalDB.getAllUsers) ? await LocalDB.getAllUsers() : []; } catch (e) { users = []; }
  const self = String(selfUsername || "").toLowerCase();
  users = (users || [])
    .filter((u) => u && u.username && String(u.username).toLowerCase() !== self)
    .map((u) => ({ username: String(u.username), name: String(u.displayName || u.username) }))
    .sort((a, b) => a.name.localeCompare(b.name, "id"));
  showSimpleDialog("🔗 Bagikan Kumpulan", (box) => {
    const hint = document.createElement("p");
    hint.className = "simple-dialog-hint";
    hint.textContent = `Pilih penerima untuk kumpulan "${colName}" (semua item + tema Layar Proyeksi Anda). Ketik di kotak cari, lalu KLIK namanya -- langsung dikirim sebagai permintaan yang harus mereka terima.`;
    box.appendChild(hint);
    const search = document.createElement("input");
    search.type = "text"; search.placeholder = "🔍 Cari nama atau username..."; search.style.cssText = "width:100%; margin-bottom:6px;";
    box.appendChild(search);
    const list = document.createElement("div");
    list.style.cssText = "max-height:320px; overflow:auto; border:1px solid rgba(128,128,128,.35); border-radius:8px; padding:4px;";
    box.appendChild(list);
    const countEl = document.createElement("div");
    countEl.style.cssText = "font-size:12px; opacity:.7; margin-top:4px;";
    box.appendChild(countEl);
    let picked = null;
    const manual = document.createElement("input");
    manual.type = "text"; manual.placeholder = "atau ketik username manual (kalau nama tidak ada di daftar)"; manual.style.cssText = "width:100%; margin-top:8px;";
    box.appendChild(manual);
    function pick(u) {
      if (!confirm(`Kirim kumpulan "${colName}" ke ${u.name} (@${u.username})?`)) return;
      picked = u.username;
      const ok = box.querySelector(".simple-dialog-actions .primary");
      if (ok) ok.click();
    }
    function render() {
      const q = search.value.trim().toLowerCase();
      const found = users.filter((u) => !q || u.name.toLowerCase().includes(q) || u.username.toLowerCase().includes(q));
      list.innerHTML = "";
      found.slice(0, 80).forEach((u) => {
        const b = document.createElement("button");
        b.type = "button"; b.className = "chip-btn";
        b.style.cssText = "display:flex; width:100%; justify-content:space-between; align-items:center; gap:8px; margin:2px 0; text-align:left;";
        const n = document.createElement("strong"); n.textContent = u.name;
        const un = document.createElement("small"); un.style.opacity = ".65"; un.textContent = "@" + u.username;
        b.appendChild(n); b.appendChild(un);
        b.addEventListener("click", () => pick(u));
        list.appendChild(b);
      });
      if (!found.length) list.textContent = users.length ? "Tidak ada nama yang cocok." : "Daftar pengguna belum tersedia di perangkat ini -- ketik username manual di bawah.";
      countEl.textContent = found.length > 80 ? `Menampilkan 80 dari ${found.length} -- ketik lebih spesifik untuk mempersempit.` : (users.length ? `${found.length} pengguna` : "");
    }
    search.addEventListener("input", render);
    render();
    setTimeout(() => search.focus(), 0);
    return () => {
      if (picked) return picked;
      const m = manual.value.trim();
      return m ? m : null;
    };
  }, (targetUsername) => { onPick(targetUsername); }, "Kirim ke username manual");
}

// book259 -- cegah kiriman GANDA: klik berulang / dialog yang terkirim lagi dalam 60 detik untuk kumpulan + tujuan yang sama tidak dikirim ulang.
const _shareRecent_ = {};
async function shareCollectionToUser(username, id, targetUsername) {
  if (typeof Sync === "undefined" || !Sync.enabled()) {
    return { ok: false, error: "Sinkronisasi ke server belum aktif." };
  }
  const target = String(targetUsername || "").trim().toLowerCase();
  if (!target) return { ok: false, error: "Username tujuan kosong." };
  const dupKey_ = String(username) + "|" + String(id) + "|" + target;
  if (_shareRecent_[dupKey_] && Date.now() - _shareRecent_[dupKey_] < 60000) {
    return { ok: false, error: "Kumpulan ini baru saja dikirim ke " + target + " (kurang dari 1 menit lalu) -- tidak dikirim ulang agar tidak dobel. Tunggu penerima menekan Terima/Tolak." };
  }
  _shareRecent_[dupKey_] = Date.now();
  let theme = null;
  try {
    const raw = localStorage.getItem(STUDIO_THEME_KEY_FOR_SHARE_);
    if (raw) theme = JSON.parse(raw);
  } catch (e) { /* diamkan -- berbagi tetap jalan tanpa tema */ }
  try { await embedYoutubeInCollectionItems_(username, id); } catch (e) { /* abaikan -- berbagi tetap jalan */ } // book261
  const shareRes_ = await Sync.shareCollection(username, id, target, theme);
  if (!shareRes_ || !shareRes_.ok) delete _shareRecent_[dupKey_]; // gagal -> boleh dicoba lagi
  return shareRes_;
}

// ------------------------------------------------------------
// BARU -- 🔔 KIRIMAN MENUNGGU PERSETUJUAN. Sebelumnya 🔗 Bagikan
// langsung menyalin kumpulan ke akun tujuan tanpa persetujuan; sekarang
// kumpulan itu disimpan server sebagai "pending" (lihat
// shareCollectionToUser_() di apps-script/Code.gs) sampai penerima
// menekan Terima/Tolak lewat 2 fungsi berikut.
// ------------------------------------------------------------
async function checkPendingCollectionShares(username) {
  if (typeof Sync === "undefined" || !Sync.enabled()) return [];
  return Sync.pullPendingShares(username);
}

async function respondToCollectionShare(username, id, action) {
  if (typeof Sync === "undefined" || !Sync.enabled()) {
    return { ok: false, error: "Sinkronisasi ke server belum aktif." };
  }
  const res = await Sync.respondShare(username, id, action);
  // Kalau diterima, tarik ulang Kumpulan Ayat dari server supaya kumpulan
  // yang baru saja "lolos" jadi normal itu langsung muncul di HP ini juga
  // (tidak perlu tunggu sinkron berkala berikutnya).
  if (res && res.ok && action === "accept") {
    try { await refreshCollectionsFromRemote(username); } catch (e) { /* diamkan, sinkron berkala akan menyusul */ }
  }
  return res;
}

// BARU -- "🎨 Terapkan tema kiriman": dipanggil dari tombol di panel
// Kumpulan Ayat (js/app.js) saat kumpulan yang sedang dilihat punya
// col.theme terisi (artinya kumpulan ini hasil BAGIKAN dari akun lain
// yang menyertakan tema Layar Proyeksi mereka, lihat
// shareCollectionToUser() di atas & shareCollectionToUser_() di
// apps-script/Code.gs). Sebelumnya tema itu cuma tersimpan sebagai
// data (lihat catatan di readCollections_()/refreshCollectionsFromRemote()
// di atas) tanpa ada cara menerapkannya -- sekarang tinggal delegasikan
// ke PresentationStudio.applySharedTheme() (js/presentation-studio.js),
// yang menimpa tema Layar Proyeksi milik PENERIMA dengan tema kiriman
// ini (aktif untuk Studio & Layar 2 penerima, TIDAK mengubah apa pun
// di akun pengirim).
function applyCollectionTheme(username, id) {
  const collections = loadCollections(username);
  const col = collections[id];
  if (!col || !col.theme) return { ok: false, error: "Kumpulan ini tidak membawa tema kiriman." };
  if (typeof PresentationStudio === "undefined" || !PresentationStudio.applySharedTheme) {
    return { ok: false, error: "Studio Presentasi belum siap." };
  }
  const applied = PresentationStudio.applySharedTheme(col.theme);
  return applied ? { ok: true } : { ok: false, error: "Format tema tidak valid." };
}

// Nama kumpulan yang PALING BARU dipakai (updatedAt/createdAt terbaru
// duluan) -- dipakai dialog "Simpan ke Kumpulan Ayat" (promptCollectionName()
// di js/presentation-studio.js) supaya operator tinggal klik, tidak perlu
// ketik ulang nama yang sudah ada.
function getRecentCollectionNames(username, limit) {
  const collections = loadCollections(username);
  const ids = Object.keys(collections).sort(
    (a, b) => new Date(collections[b].updatedAt || collections[b].createdAt || 0)
      - new Date(collections[a].updatedAt || collections[a].createdAt || 0)
  );
  return ids.slice(0, limit || 8).map((id) => collections[id].name);
}

// Tarik Kumpulan Ayat dari Google Sheet & gabung dengan yang lokal --
// per-kumpulan (per id), yang updatedAt-nya PALING BARU yang menang,
// dipanggil sekali diam-diam setelah login (lihat js/app.js startApp()).
// Mengembalikan true kalau ada perubahan (dipakai app.js untuk gambar
// ulang panel Kumpulan Ayat kalau sedang terbuka).
async function refreshCollectionsFromRemote(username) {
  if (typeof Sync === "undefined" || !Sync.enabled()) return false;
  const remote = await Sync.pullCollections(username);
  if (!remote || !Object.keys(remote).length) return false;
  const local = loadCollections(username);
  let changed = false;
  Object.keys(remote).forEach((id) => {
    const r = remote[id];
    const l = local[id];
    if (!l || new Date(r.updatedAt || 0) > new Date(l.updatedAt || 0)) {
      // BARU -- Sheet sekarang JUGA menyimpan "items" generik (kolom
      // ItemsJson, lihat readCollections_()/saveCollection_() di
      // apps-script/Code.gs) -- kalau ada isinya, itu yang dipakai APA
      // ADANYA (sudah lengkap, sudah termasuk ayat/kidung/teks/pengumuman
      // dalam urutan yang benar). Kalau kosong (baris LAMA dari sebelum
      // kolom ini ada, atau memang overflow lewat 50.000 karakter &
      // sengaja dikosongkan server -- lihat safeCellJson_()), jatuh ke
      // cara lama: rekonstruksi dari verseIds + pertahankan item non-ayat
      // LOKAL yang sudah ada (kalau ada), supaya tidak ada yang hilang
      // tertimpa versi Sheet yang kosong.
      // BARU -- "theme" (metadata tema Layar Proyeksi pengirim, lihat
      // shareCollectionToUser_() di apps-script/Code.gs) sekarang IKUT
      // disimpan lokal juga -- sebelumnya field ini dibuang begitu saja
      // di sini, jadi walau server sudah menyimpannya, penerima tidak
      // pernah punya cara mengaksesnya sama sekali. TIDAK diterapkan
      // otomatis (tetap perlu tombol "🎨 Terapkan tema kiriman" di
      // panel, lihat renderCollectionsPanel() di js/app.js).
      if (Array.isArray(r.items) && r.items.length) {
        local[id] = {
          name: r.name,
          items: r.items,
          verseIds: [],
          theme: r.theme || null,
          createdAt: r.createdAt || r.updatedAt || new Date().toISOString(),
          updatedAt: r.updatedAt || new Date().toISOString(),
        };
      } else {
        const keepNonVerseItems = (l && Array.isArray(l.items)) ? l.items.filter((it) => it.type !== "verse") : [];
        // book233 -- Apps Script lama (tanpa kolom ItemsJson) hanya menyimpan DAFTAR ID ayat, jadi bentuk item (multi-bahasa "langs",
        // gabungan "verseIds", halaman catatan kaki "notesPage") hilang dan 2 item dengan ayat sama (mis. IND dan IND+ENG) tampak seperti
        // 1 ayat biasa. Sekarang bentuk LOKAL dipertahankan selama semua id-nya masih ada di daftar server; id yang hanya ada di server
        // ditambahkan sebagai ayat biasa.
        const remoteCount = {};
        (r.verseIds || []).forEach((id) => { remoteCount[id] = (remoteCount[id] || 0) + 1; });
        const usedCount = {}, keptLocal = [];
        ((l && Array.isArray(l.items)) ? l.items : []).forEach((it) => {
          if (!it || it.type !== "verse") return;
          const ids = it.verseIds && it.verseIds.length ? it.verseIds : [it.verseId];
          if (ids.every((id) => (remoteCount[id] || 0) > (usedCount[id] || 0))) {
            keptLocal.push(it); ids.forEach((id) => { usedCount[id] = (usedCount[id] || 0) + 1; });
          }
        });
        const restRemote = [];
        (r.verseIds || []).forEach((id) => {
          if ((usedCount[id] || 0) > 0) { usedCount[id]--; return; }
          restRemote.push({ type: "verse", verseId: id });
        });
        const verseItems = keptLocal.concat(restRemote);
        local[id] = {
          name: r.name,
          items: verseItems.concat(keepNonVerseItems),
          verseIds: [],
          theme: r.theme || null,
          createdAt: r.createdAt || r.updatedAt || new Date().toISOString(),
          updatedAt: r.updatedAt || new Date().toISOString(),
        };
      }
      _migrateCollection(local[id]);
      changed = true;
    }
  });
  if (changed) saveCollections(username, local);
  return changed;
}

// ============================================================
//  BAGIAN B) MEDIA TERSIMPAN (Studio Presentasi)
// ============================================================
//  Lapisan tipis di atas LocalDB.putMediaItem/getMediaItemsByUsername/
//  deleteMediaItem (js/db.js, IndexedDB store "studioMedia") -- lokal
//  per perangkat saja, TIDAK disinkron ke Sheet (data-URL gambar/PDF-
//  jadi-gambar terlalu besar untuk itu -- lihat catatan STATUS di
//  js/presentation-studio.js poin 8).
//
//  Bentuk 1 item media (disimpan apa adanya di IndexedDB):
//    {
//      id, username, name,
//      images: [dataUrlOrEmbedUrl, ...],   // >1 = PDF multi-halaman /
//                                          // daftar video YouTube
//      sourceFileName: string,
//      type: "image" | "youtube",
//      videoLabels: [{ title, durationLabel }, ...] | null,  // khusus type "youtube"
//      createdAt, updatedAt: ISO string,
//      driveFileId: string | null,   // BARU (Tahap 3 peta jalan Drive,
//                                    // lihat ROADMAP-drive-sync.md) --
//                                    // terisi kalau operator mencentang
//                                    // "☁️ Sinkron ke akun" saat
//                                    // mengunggah DAN unggahan ke Drive
//                                    // berhasil (diisi belakangan, lihat
//                                    // catatan di addMediaItem() di
//                                    // bawah -- TIDAK memblokir
//                                    // penyimpanan lokal yang sudah
//                                    // terjadi duluan). null berarti
//                                    // belum/tidak disinkron -- item
//                                    // TETAP jalan seperti biasa (cuma
//                                    // lokal), sama seperti sebelum
//                                    // Tahap 3 ada.
//    }
// ============================================================

function _genMediaId() {
  return "media_" + Date.now() + "_" + Math.random().toString(36).slice(2, 8);
}

// `onSyncResult(ok, errorMessage)` -- BARU (27 Agu 2026), OPSIONAL --
// dipanggil belakangan (setelah addMediaItem() sendiri sudah selesai
// & mengembalikan id-nya) begitu upload ke Drive di latar belakang
// SELESAI, entah berhasil atau gagal. Sebelum ini, kalau "☁️ Sinkron
// ke akun" dicentang tapi upload gagal (mis. deployment Apps Script
// belum di-redeploy ulang setelah DriveApp ditambahkan, sehingga izin
// akses Drive belum disetujui -- kesalahan paling umum), pemanggil
// (presentation-studio.js) TIDAK PERNAH tahu -- "✅ Tersimpan" tetap
// muncul (itu benar, penyimpanan LOKAL memang berhasil) tapi tidak ada
// petunjuk sama sekali kenapa filenya tidak pernah muncul di folder
// "BookApp Media" di Drive. Callback ini TIDAK mengubah alur/hasil
// penyimpanan lokal sama sekali (tetap best-effort seperti sebelumnya,
// lihat catatan di bawah) -- cuma tambahan jalur untuk MELAPORKAN hasil
// akhirnya ke UI, supaya kegagalan tidak lagi diam-diam tak terlihat.
async function addMediaItem(username, name, images, sourceFileName, type, videoLabels, originalFileDataUrl, syncToDrive, onSyncResult) {
  const trimmedName = (name || "").trim();
  if (!trimmedName || !images || !images.length) return null;
  const now = new Date().toISOString();
  const item = {
    id: _genMediaId(),
    username: username || "guest",
    name: trimmedName,
    images: images.slice(),
    sourceFileName: sourceFileName || "",
    type: type || "image",
    videoLabels: videoLabels || null,
    createdAt: now,
    updatedAt: now,
    // BARU -- kalau ini PDF & operator mencentang "Simpan juga file PDF
    // asli" saat mengunggah (lihat wireFileTab() di
    // js/presentation-studio.js), berkas mentahnya (data-URL) disimpan di
    // sini SELAIN gambar hasil render per halaman -- supaya bisa diunduh
    // utuh sebagai .pdf, bukan cuma gambar. null kalau tidak dicentang
    // (perilaku lama, tidak boros ruang IndexedDB). Ini SELALU lokal per
    // perangkat (IndexedDB), tidak ikut tersinkron/dibagikan ke akun lain
    // -- sama seperti "images" lainnya.
    originalFile: originalFileDataUrl || null,
    driveFileId: null, // diisi belakangan kalau syncToDrive -- lihat di bawah
  };
  try {
    if (typeof LocalDB === "undefined") return null;
    await LocalDB.putMediaItem(item);
  } catch (e) {
    return null; // penyimpanan perangkat penuh / IndexedDB tidak tersedia
  }
  // BARU (Tahap 3) -- kalau dicentang "☁️ Sinkron ke akun", unggah SATU
  // berkas (originalFile PDF asli kalau ada, kalau tidak gambar pertama)
  // ke Drive di LATAR BELAKANG lewat Sync.uploadMedia() (js/sync.js) --
  // SENGAJA tidak di-`await` di sini supaya "✅ Tersimpan" (yang sudah
  // terjadi lewat penyimpanan lokal di atas) tidak menunggu upload besar
  // selesai dulu. Kalau berhasil, item yang SUDAH tersimpan itu ditimpa
  // ulang (put() dengan id sama = update) untuk menambahkan driveFileId.
  // Kalau offline/gagal, dibiarkan begitu saja -- item tetap 100% jalan
  // secara lokal, sama seperti sebelum Tahap 3 ada (lihat catatan
  // keamanan/fallback yang sama di js/sync.js pushCollection dkk).
  if (syncToDrive && typeof Sync !== "undefined" && typeof Sync.uploadMedia === "function") {
    const uploadSource = originalFileDataUrl || images[0] || null;
    if (!uploadSource) {
      if (typeof onSyncResult === "function") onSyncResult(false, "Tidak ada berkas untuk diunggah.");
    } else if (!Sync.enabled()) {
      // CONFIG.APPS_SCRIPT_URL belum diisi sama sekali -- beda dari
      // "gagal karena offline", jadi dilaporkan beda pesannya supaya
      // tidak membingungkan (pengguna tidak akan mengira internetnya
      // yang bermasalah, padahal memang belum dikonfigurasi). TIDAK
      // diantre (Tahap 7) -- mencoba lagi tidak akan pernah berhasil
      // selama CONFIG.APPS_SCRIPT_URL tetap kosong.
      if (typeof onSyncResult === "function") onSyncResult(false, "Sinkron belum dikonfigurasi (CONFIG.APPS_SCRIPT_URL kosong).");
    } else if (typeof navigator !== "undefined" && navigator.onLine === false) {
      // BARU (Tahap 7, ROADMAP-drive-sync.md) -- HP/komputer SEDANG
      // offline saat ini: jangan buang waktu mencoba fetch() yang sudah
      // pasti gagal (browser biasanya tetap menunggu timeout dulu) --
      // langsung diantre lewat queueMediaUpload() di bawah, dicoba lagi
      // otomatis nanti (lihat processMediaUploadQueue(), dipanggil saat
      // event "online" & saat Media Tersimpan dibuka lagi, lihat
      // wireMediaUploadQueueAutoRetry() di bawah). Penyimpanan LOKAL
      // (di atas) sudah 100% berhasil terlepas dari ini -- media tetap
      // bisa dipakai/ditayangkan seperti biasa di perangkat ini, cuma
      // salinan Drive-nya yang menyusul belakangan.
      queueMediaUpload(username, item.id, sourceFileName || trimmedName, uploadSource);
      if (typeof onSyncResult === "function") onSyncResult(false, "☁️ Sedang offline -- diantre, akan otomatis dicoba lagi saat online.");
    } else {
      Sync.uploadMedia(username, sourceFileName || trimmedName, uploadSource)
        .then((fileId) => {
          if (!fileId) {
            // BARU (Tahap 7) -- server menolak/tidak membalas (mis.
            // deployment belum di-redeploy ulang, ATAU jaringan sempat
            // putus di tengah jalan walau navigator.onLine masih true
            // saat awal dicoba) -- diantre juga supaya otomatis dicoba
            // lagi, alih-alih operator harus mengunggah ulang manual
            // dari awal begitu penyebabnya (mis. deployment) sudah
            // diperbaiki.
            queueMediaUpload(username, item.id, sourceFileName || trimmedName, uploadSource);
            if (typeof onSyncResult === "function") {
              onSyncResult(false, "Server menolak/tidak membalas fileId (cek deployment Apps Script sudah versi terbaru & izin akses Drive sudah disetujui) -- diantre untuk dicoba lagi otomatis.");
            }
            return;
          }
          if (typeof LocalDB !== "undefined") {
            item.driveFileId = fileId;
            item.updatedAt = new Date().toISOString();
            LocalDB.putMediaItem(item).catch(() => {});
          }
          if (typeof onSyncResult === "function") onSyncResult(true, null);
        })
        .catch((e) => {
          // BARU (Tahap 7) -- gagal jaringan di tengah jalan (mis.
          // sinyal hilang pas sedang mengunggah) -- diantre, sama
          // seperti 2 cabang gagal di atas.
          queueMediaUpload(username, item.id, sourceFileName || trimmedName, uploadSource);
          if (typeof onSyncResult === "function") onSyncResult(false, "Jaringan/permintaan gagal: " + String((e && e.message) || e) + " -- diantre untuk dicoba lagi otomatis.");
        });
    }
  }
  return item.id;
}

// ------------------------------------------------------------
// TAHAP 7 (ROADMAP-drive-sync.md) -- "Penanganan offline/gagal-kirim
// (antrean 'menunggu sinkron')". Sebelum ini, kalau unggahan ke Drive
// gagal (offline / server tidak terjangkau saat itu), item tersebut
// SELAMANYA tidak akan ikut ke Drive kecuali diunggah ULANG SECARA
// MANUAL dari awal (hapus dari Media Tersimpan, unggah lagi) -- tidak
// ada mekanisme coba-lagi otomatis sama sekali. Fungsi-fungsi di bawah
// menutup celah itu: entri antrean disimpan di IndexedDB (store
// "mediaUploadQueue", lihat js/db.js), dicoba lagi otomatis:
//   (a) begitu koneksi kembali online (event "online" di window), &
//   (b) setiap kali Media Tersimpan dibuka/disegarkan (renderMediaList(),
//       js/presentation-studio.js) -- jaring pengaman kalau event
//       "online" tidak sempat terpasang/terlewat (mis. app baru dibuka
//       lagi setelah offline).
// SELALU best-effort & tidak pernah memblokir apa pun -- kalau gagal
// lagi, entri tetap di antrean untuk dicoba lagi nanti, TIDAK
// menampilkan error yang mengganggu di tengah pemakaian normal.
// ------------------------------------------------------------

// 1 entri antrean = 1 percobaan unggah yang tertunda. `id` dibuat dari
// `mediaItemId` (bukan acak) SUPAYA idempotent -- kalau addMediaItem()
// gagal berkali-kali untuk item yang SAMA (mis. offline lama), entrinya
// cuma DITIMPA ulang (put() dengan id sama), tidak menumpuk jadi banyak
// salinan antrean untuk 1 item yang sama.
function _mediaQueueId(mediaItemId) { return "q_" + mediaItemId; }

async function queueMediaUpload(username, mediaItemId, fileName, dataUrl) {
  try {
    if (typeof LocalDB === "undefined") return false;
    const now = new Date().toISOString();
    await LocalDB.putQueuedMediaUpload({
      id: _mediaQueueId(mediaItemId),
      username: username || "guest",
      mediaItemId,
      fileName: fileName || "berkas",
      dataUrl,
      attempts: 0,
      queuedAt: now,
    });
    // Perbarui badge "⏳N" SEKETIKA (jangan menunggu renderMediaList()
    // berikutnya dibuka) -- lihat updateMediaQueueBadge() di
    // js/presentation-studio.js.
    if (typeof window.updateMediaQueueBadge === "function") window.updateMediaQueueBadge(username);
    return true;
  } catch (e) {
    return false; // penyimpanan penuh -- diamkan, item tetap jalan lokal
  }
}

// Dipanggil saat online lagi / Media Tersimpan dibuka -- mencoba SEMUA
// entri antrean milik `username` ini satu-per-satu (berurutan, BUKAN
// paralel, supaya tidak membanjiri Apps Script dengan banyak permintaan
// besar sekaligus kalau antreannya panjang). Mengembalikan jumlah yang
// BERHASIL disinkronkan (dipakai UI untuk menampilkan notifikasi
// singkat kalau > 0, lihat wireMediaUploadQueueAutoRetry() di bawah).
async function processMediaUploadQueue(username) {
  try {
    if (typeof Sync === "undefined" || !Sync.enabled() || typeof LocalDB === "undefined") return 0;
    if (typeof navigator !== "undefined" && navigator.onLine === false) return 0;
    const queue = await LocalDB.getQueuedMediaUploadsByUsername(username || "guest");
    if (!queue.length) return 0;
    let successCount = 0;
    for (const entry of queue) {
      try {
        const fileId = await Sync.uploadMedia(entry.username, entry.fileName, entry.dataUrl);
        if (!fileId) continue; // masih gagal -- biarkan di antrean, coba lagi lain kali
        // Berhasil -- perbarui item Media Tersimpan aslinya (kalau masih
        // ada -- operator mungkin sudah menghapusnya duluan sebelum
        // sempat tersinkron, itu bukan masalah, cukup buang entri
        // antreannya saja tanpa error) dengan driveFileId barunya.
        const item = await LocalDB.getMediaItem(entry.mediaItemId).catch(() => null);
        if (item) {
          item.driveFileId = fileId;
          item.updatedAt = new Date().toISOString();
          await LocalDB.putMediaItem(item).catch(() => {});
        }
        await LocalDB.deleteQueuedMediaUpload(entry.id).catch(() => {});
        successCount++;
      } catch (e) {
        // masih gagal (jaringan putus lagi di tengah antrean, dst) --
        // biarkan entri ini di antrean, lanjut ke entri berikutnya
        // (bukan langsung berhenti semua, siapa tahu sisanya berhasil).
      }
    }
    return successCount;
  } catch (e) {
    return 0;
  }
}

// Dipasang SEKALI saja (dipanggil dari app.js setelah login berhasil) --
// pasang listener "online" & langsung coba proses antrean sekali di
// awal (jaring pengaman kalau app dibuka sudah dalam keadaan online
// setelah sempat ditutup saat offline dengan antrean tertunda).
let _mediaQueueAutoRetryWired = false;
function wireMediaUploadQueueAutoRetry(username) {
  if (typeof window === "undefined") return;
  const tryNow = async () => {
    const n = await processMediaUploadQueue(username);
    if (typeof window.updateMediaQueueBadge === "function") window.updateMediaQueueBadge(username);
    if (n > 0 && typeof renderMediaList === "function") renderMediaList();
  };
  if (!_mediaQueueAutoRetryWired) {
    _mediaQueueAutoRetryWired = true;
    window.addEventListener("online", tryNow);
  }
  tryNow(); // coba sekali langsung juga, tidak menunggu event "online"
}

async function loadMediaItems(username) {
  try {
    if (typeof LocalDB === "undefined") return [];
    const items = await LocalDB.getMediaItemsByUsername(username || "guest");
    return (items || []).sort(
      (a, b) => new Date(b.updatedAt || b.createdAt || 0) - new Date(a.updatedAt || a.createdAt || 0)
    );
  } catch (e) {
    return [];
  }
}

// ------------------------------------------------------------
// TAHAP 4 (ROADMAP-drive-sync.md) -- "Tarik media dari Drive di
// perangkat lain". Dipanggil dari renderMediaList() (js/presentation-
// studio.js) SETIAP KALI panel "🖼️ Media Tersimpan" dibuka/disegarkan --
// membandingkan daftar file yang sudah ada di Drive milik akun ini
// (Sync.listMediaFiles(), metadata ringan saja) dengan `driveFileId`
// yang SUDAH dikenal secara lokal (IndexedDB perangkat ini). File Drive
// yang belum punya padanan lokal berarti diunggah dari PERANGKAT LAIN
// (mis. PDF disinkron dari komputer, sekarang dibuka lewat HP) --
// untuk itu dibuatkan item "stub" lokal (`images: []`, `driveOnly:
// true`) supaya MUNCUL di daftar Media Tersimpan perangkat ini juga,
// TAPI isi gambarnya belum diunduh sama sekali (hemat kuota HP, sesuai
// permintaan "baru diunduh saat mau ditayangkan, bukan auto-download
// semua sekaligus") -- baru benar-benar diunduh saat operator menekan
// tombol "☁️ Muat dari Drive" (loadDriveMediaOnDemand(), di
// js/presentation-studio.js).
//
// Best-effort & SEPENUHNYA aman dipanggil berulang kali: kalau offline/
// Sync belum dikonfigurasi, langsung kembali tanpa melakukan apa-apa
// (daftar lokal yang sudah ada tetap seperti biasa, sama seperti
// sebelum Tahap 4 ada). TIDAK PERNAH menghapus/menimpa item lokal yang
// sudah punya gambarnya sendiri -- hanya MENAMBAH stub untuk file yang
// benar-benar belum dikenal perangkat ini.
async function syncMediaFromDrive(username) {
  try {
    if (typeof Sync === "undefined" || !Sync.enabled() || typeof Sync.listMediaFiles !== "function") return false;
    if (typeof LocalDB === "undefined") return false;
    const remoteFiles = await Sync.listMediaFiles(username);
    if (!remoteFiles || !remoteFiles.length) return false;

    const localItems = await loadMediaItems(username);
    const knownFileIds = {};
    localItems.forEach((it) => { if (it.driveFileId) knownFileIds[it.driveFileId] = true; });

    const newOnes = remoteFiles.filter((f) => f.fileId && !knownFileIds[f.fileId]);
    if (!newOnes.length) return false;

    const now = new Date().toISOString();
    for (const f of newOnes) {
      const item = {
        id: _genMediaId(),
        username: username || "guest",
        name: f.name || "Berkas dari Drive",
        images: [], // BELUM diunduh -- lihat loadDriveMediaOnDemand()
        sourceFileName: f.name || "",
        type: "image", // ditentukan ulang saat diunduh (bisa jadi PDF)
        videoLabels: null,
        createdAt: f.createdAt || now,
        updatedAt: f.createdAt || now,
        originalFile: null,
        driveFileId: f.fileId,
        driveMimeType: f.mimeType || "",
        driveOnly: true, // BARU -- ditandai belum diunduh isinya sama sekali
      };
      await LocalDB.putMediaItem(item).catch(() => {});
    }
    return true;
  } catch (e) {
    return false; // offline / gagal -- daftar lokal tetap seperti biasa
  }
}

async function removeMediaItem(username, id) {
  try {
    if (typeof LocalDB === "undefined") return false;
    await LocalDB.deleteMediaItem(id);
    return true;
  } catch (e) {
    return false;
  }
}

// ------------------------------------------------------------
// BARU (27 Agu 2026) -- penghapusan PERMANEN dari Drive (bukan cuma
// menyembunyikan dari daftar lokal seperti removeMediaItem() di atas),
// dengan aturan yang diminta secara eksplisit: hanya pengunggah PERTAMA
// yang boleh menyetujui. Lihat catatan panjang di konstanta
// MEDIA_OWNERSHIP_SHEET/MEDIA_DELETE_REQUESTS_SHEET di
// apps-script/Code.gs untuk latar belakang lengkapnya. Fungsi-fungsi di
// sini murni membungkus Sync.* (js/sync.js) supaya UI (js/presentation-
// studio.js & js/app.js) tidak perlu tahu soal Sync langsung, pola sama
// seperti checkPendingCollectionShares()/respondToCollectionShare() di
// atas untuk 🔗 Bagikan Kumpulan Ayat.
// ------------------------------------------------------------

// "Siapa saja yang pakai file ini?" -- dipanggil SEBELUM dialog
// konfirmasi hapus ditampilkan, supaya operator melihat daftar pemakai
// dulu sebelum menekan "Ya, hapus" (permintaan eksplisit: "ada
// persetujuan apa yakin mau dihapus").
async function getMediaFileUsers(fileId) {
  if (typeof Sync === "undefined" || !Sync.enabled()) return { ok: false, users: [] };
  return Sync.mediaOwners(fileId);
}

// Mengajukan hapus permanen. Kalau `username` adalah pengunggah pertama,
// server langsung menghapusnya (res.deleted === true). Kalau bukan,
// server membuat permintaan tertunda (res.pending === true) yang harus
// disetujui `res.originalOwner` dulu (lihat checkPendingMediaDeleteRequests()
// di bawah, dicek saat pemilik pertama itu login).
async function requestDeleteMediaFromDrive(username, fileId, fileName, reason) {
  if (typeof Sync === "undefined" || !Sync.enabled()) {
    return { ok: false, error: "Sinkronisasi ke server belum aktif." };
  }
  return Sync.requestMediaDelete(username, fileId, fileName, reason);
}

// Dipanggil saat login (js/app.js, mirip checkPendingCollectionShares) --
// daftar permintaan hapus yang MENUNGGU keputusan `username` ini sebagai
// pemilik pertama.
async function checkPendingMediaDeleteRequests(username) {
  if (typeof Sync === "undefined" || !Sync.enabled()) return [];
  return Sync.pendingMediaDeleteRequests(username);
}

async function respondToMediaDeleteRequest(username, requestId, approve) {
  if (typeof Sync === "undefined" || !Sync.enabled()) {
    return { ok: false, error: "Sinkronisasi ke server belum aktif." };
  }
  return Sync.respondMediaDelete(username, requestId, approve);
}

// Buat/cabut link publik Drive untuk 1 file yang sudah tersinkron
// (`item.driveFileId`) -- lihat catatan keamanan panjang di
// setDriveFileSharingForUser_() (apps-script/Code.gs) & pemakaiannya di
// renderMediaList() (js/presentation-studio.js). `makePublic:true` =
// siapa saja yang punya link bisa buka LANGSUNG lewat browser tanpa
// login ke aplikasi; `makePublic:false` = kembalikan jadi privat.
async function setMediaPublicLink(username, fileId, makePublic) {
  if (typeof Sync === "undefined" || !Sync.enabled()) {
    return { ok: false, error: "Sinkronisasi ke server belum aktif." };
  }
  return Sync.setMediaPublicLink(username, fileId, makePublic);
}

// Nama item Media Tersimpan yang PALING BARU dipakai, sama pola seperti
// getRecentCollectionNames() di atas -- dipakai promptSaveName("media", ...)
// di js/presentation-studio.js.
async function getRecentMediaNames(username, limit) {
  const items = await loadMediaItems(username); // sudah terurut terbaru dulu
  const seen = {};
  const names = [];
  items.forEach((it) => {
    const n = (it.name || "").trim();
    if (!n || seen[n]) return;
    seen[n] = true;
    names.push(n);
  });
  return names.slice(0, limit || 8);
}

// ------------------------------------------------------------
// Migrasi Media Tersimpan LAMA (sebelum 20 Agu 2026, tersimpan di
// localStorage) -> IndexedDB (store "studioMedia", lihat js/db.js).
// Kunci localStorage lama TIDAK tercatat di kode yang tersisa (file ini
// sendiri yang hilang) -- beberapa kemungkinan nama kunci lama dicoba
// di sini secara aman (idempotent: kalau tidak ketemu, tidak melakukan
// apa-apa, tidak error). Kalau ternyata perangkat Anda masih punya Media
// Tersimpan lama yang tidak ikut termigrasi otomatis, kunci aslinya bisa
// dicari manual lewat DevTools -> Application -> Local Storage, lalu
// tambahkan ke daftar `LEGACY_MEDIA_KEYS` di bawah.
// ------------------------------------------------------------
const LEGACY_MEDIA_KEYS = [
  "bible_app_studio_media_v1",
  "bible_studio_media_v1",
  "presentation_studio_media_v1",
];

async function migrateLegacyMediaItemsIfNeeded() {
  if (typeof LocalDB === "undefined") return;
  for (const key of LEGACY_MEDIA_KEYS) {
    let raw;
    try {
      raw = localStorage.getItem(key);
    } catch (e) {
      continue;
    }
    if (!raw) continue;
    let legacy;
    try {
      legacy = JSON.parse(raw);
    } catch (e) {
      localStorage.removeItem(key);
      continue;
    }
    // Dua bentuk lama yang mungkin: array item langsung, ATAU objek
    // { username: [item, ...] } (dipisah per pengguna).
    const legacyItems = Array.isArray(legacy)
      ? legacy
      : Object.keys(legacy || {}).reduce((acc, u) => acc.concat((legacy[u] || []).map((it) => Object.assign({ username: u }, it))), []);
    for (const it of legacyItems) {
      if (!it || !it.images || !it.images.length) continue;
      const item = {
        id: it.id || _genMediaId(),
        username: it.username || "guest",
        name: it.name || "(tanpa nama)",
        images: it.images,
        sourceFileName: it.sourceFileName || "",
        type: it.type || "image",
        videoLabels: it.videoLabels || null,
        createdAt: it.createdAt || new Date().toISOString(),
        updatedAt: it.updatedAt || it.createdAt || new Date().toISOString(),
      };
      try { await LocalDB.putMediaItem(item); } catch (e) { /* lewati item ini, lanjut yang lain */ }
    }
    localStorage.removeItem(key); // sudah dipindah, jangan dobel lain kali
  }
}
