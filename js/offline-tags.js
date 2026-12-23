// =====================================================================
// js/offline-tags.js  (BARU book225) -- PEMBEDA OFFLINE di menu ⋮ dan ikon header (mode HP & komputer).
// Pasangan wireOfflineTabTags_() di js/presentation-studio.js (menu Studio, book224) -- tanda & warnanya SAMA:
//   ✅ = bisa dipakai TANPA internet (syarat: data Alkitab/Kidung pernah diunduh sekali)  ·  🟡 = sebagian  ·  🌐 = butuh internet.
// Tanda ditempel otomatis di akhir tulisan tombol (tidak perlu mengubah index.html) + keterangan saat kursor/tekan lama di atas tombol.
// ★ MENGUBAH PENILAIAN: edit tabel APP_OFFLINE_ di bawah (kunci = id tombol, isi = ["off"|"part"|"online", "keterangan"]).
//   Tombol yang tidak ada di tabel = tanpa tanda. Saat internet putus, tombol 🌐 dipudarkan otomatis (body.app-is-offline).
// =====================================================================
(function () {
  "use strict";
  if (window.__appOfflineTagsWired) return;
  window.__appOfflineTagsWired = true;

  const LV = {
    off: { icon: "✅", name: "Bisa offline", cls: "ps-off-yes" },
    part: { icon: "🟡", name: "Sebagian offline", cls: "ps-off-part" },
    online: { icon: "🌐", name: "Butuh internet", cls: "ps-off-net" },
  };

  const APP_OFFLINE_ = {
    // ---- menu ⋮ ----
    announcementBtn: ["part", "Pengumuman yang sudah pernah dimuat tetap terlihat. Pengumuman terbaru & menulis pengumuman butuh internet."],
    infoKamiBtn: ["off", "Info Kami tampil dari simpanan setelah pernah dibuka sekali."],
    syncAllBtn: ["online", "Mengunduh/menyinkronkan data dari Google Sheet -- butuh internet. Sesudah data ada di perangkat, TIDAK perlu ditekan lagi kecuali mau memperbarui."],
    notesMenuBtn: ["off", "Catatan tersimpan di perangkat; yang diubah saat offline dikirim otomatis ke server begitu internet kembali."],
    annoMenuBtn: ["off", "Penanda tersimpan di perangkat; perubahan saat offline dikirim otomatis begitu online."],
    collectionsMenuBtn: ["off", "Kumpulan Ayat tersimpan di perangkat; perubahan saat offline masuk antrean & dikirim otomatis. Baris YouTube tetap butuh internet."],
    kidungMenuBtn: ["off", "Kidung & Kidung Anak yang sudah diunduh bisa dibaca/dicari offline. Tombol video/lagu di dalamnya butuh internet."],
    lifeStudyMenuBtn: ["part", "Progres tersimpan di perangkat; isi pesan Life-Study hanya terbuka kalau sudah pernah dimuat."],
    curhatBtn: ["online", "Curhat dikirim & dibalas lewat server -- butuh internet."],
    aiChatBtn: ["online", "AI Chat memakai layanan AI di internet."],
    langCheckBtn: ["part", "Membandingkan ayat yang sudah diunduh bisa offline; mengirim hasil/usulan butuh internet."],
    gembalaanBtn: ["part", "Sesudah pernah dibuka online: daftar & catatan bisa dipakai offline, dikirim saat online. Memuat data baru & memilih gembala butuh internet."],
    monitorBtn: ["online", "Memantau pembacaan pengguna lain -- data langsung dari server."],
    logViewerBtn: ["online", "Log aktivitas dibaca dari server."],
    userManageBtn: ["online", "Kelola pengguna dibaca & disimpan di server."],
    bibleEditMenuBtn: ["online", "Riwayat edit ayat dibaca dari server."],
    revisiMenuBtn: ["online", "Usulan revisi dikirim & disetujui lewat server."],
    driveUsageBtn: ["online", "Pemakaian Drive dibaca dari server."],
    mediaLibraryBtn: ["part", "Daftar media tersimpan di perangkat & bisa dilihat offline. Memutar YouTube/SoundCloud/Drive butuh internet; MP3 bacaan yang sudah 💾 disimpan bisa diputar offline."],
    khiMenuBtn: ["off", "Kata-kata Hari Ini: yang sudah diunduh bisa dibaca offline. 'Perbarui sekarang' butuh internet."],
    khiAdminBtn: ["online", "Menambah kata-kata / tab baru langsung ke Google Sheet -- butuh internet & kunci admin."],
    audioOfflineBtn: ["off", "Mengelola audio bacaan yang sudah disimpan di perangkat ini."],
    sppnMenuBtn: ["part", "Sesudah disimpan sekali saat online, halaman SPPN bisa dibuka offline. Latar peta satelit/jalan & saklar aktif/nonaktif butuh internet."],
    // ---- ikon header ----
    ttsToggle: ["part", "Bacaan suara memakai suara bawaan HP/komputer -- offline hanya bila suara offline-nya terpasang di perangkat."],
    planToggle: ["off", "Rencana Baca & centangnya tersimpan di perangkat; centang saat offline dikirim otomatis begitu online."],
    kidungHeaderBtn: ["off", "Kidung yang sudah diunduh bisa dibaca offline."],
    headerStudioBtn: ["part", "Studio Presentasi bisa dibuka offline; tiap menu di dalamnya diberi tanda sendiri (✅ 🟡 🌐)."],
  };
  window.APP_OFFLINE_ = APP_OFFLINE_;

  function tag(btn, key) {
    const m = APP_OFFLINE_[key];
    const lv = m && LV[m[0]];
    if (!btn || !lv) return;
    if (btn.dataset.offline === m[0] && (btn.querySelector(":scope > .ps-off-tag") || btn.classList.contains("icon-btn"))) return;
    // Ikon header (.icon-btn): isinya sering ditulis ulang oleh app (▶️/⏸) -> tanda digambar lewat CSS ::after dari atribut data-offline, bukan elemen anak.
    if (!btn.classList.contains("icon-btn") && !btn.querySelector(":scope > .ps-off-tag")) {
      const t = document.createElement("span");
      t.className = "ps-off-tag " + lv.cls;
      t.textContent = lv.icon;
      t.setAttribute("aria-label", lv.name);
      btn.appendChild(t);
    }
    btn.dataset.offline = m[0];
    if (btn.dataset.offTitled === m[0]) return;
    btn.dataset.offTitled = m[0];
    const base = btn.getAttribute("title");
    btn.title = lv.icon + " " + lv.name + " — " + m[1] + (base && base.indexOf(lv.name) < 0 ? "\n" + base : "");
  }

  function applyAll() {
    Object.keys(APP_OFFLINE_).forEach((id) => tag(document.getElementById(id), id));
    const menu = document.getElementById("moreMenu");
    if (menu && !document.getElementById("appOffLegend")) {
      const lg = document.createElement("div");
      lg.id = "appOffLegend"; lg.className = "more-menu-item app-off-legend";
      lg.textContent = "✅ offline · 🟡 sebagian · 🌐 butuh internet";
      lg.title = "Tanda di nama menu: ✅ bisa dipakai tanpa internet · 🟡 sebagian bisa (tahan/arahkan ke menunya untuk keterangan) · 🌐 butuh internet. Alkitab/Kidung harus sudah pernah diunduh sekali.";
      const anchor = document.getElementById("syncStatus");
      if (anchor) anchor.insertAdjacentElement("afterend", lg); else menu.insertBefore(lg, menu.firstChild);
    }
  }
  function paintNet() { document.body.classList.toggle("app-is-offline", typeof navigator !== "undefined" && navigator.onLine === false); }

  function init() {
    applyAll(); paintNet();
    window.addEventListener("online", paintNet);
    window.addEventListener("offline", paintNet);
    // Tombol bertingkat level (hidden -> tampil) & menu yang dibuat belakangan: pasang ulang sesekali (murah, hanya tombol yang belum bertanda).
    let n = 0; const iv = setInterval(() => { applyAll(); if (++n >= 10) clearInterval(iv); }, 1500);
    const menu = document.getElementById("moreMenu");
    const tg = document.getElementById("menuToggle");
    if (tg) tg.addEventListener("click", applyAll);
    void menu;
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
